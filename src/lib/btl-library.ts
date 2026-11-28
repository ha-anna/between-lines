import "server-only";
import { JWT } from "google-auth-library";
import { columns, sampleDraft, type Library } from "./btl-cards";
import { parseSheet } from "./btl-sheet-data";

const sampleRows = [
  columns,
  ["0", "친구가 무사히 도착했다는 연락을 받고 [마음이 놓였다].", sampleDraft.expression,
    sampleDraft.explanation, "", "12", sampleDraft.title, ""],
  ["1", "창밖을 내다보니 [어느새] 해가 저물고 있었다.", "어느새",
    "Before you know it. Time has passed without the speaker noticing.", "", "14", sampleDraft.title, ""],
  ["2", "[하필] 집을 나서자마자 비가 쏟아졌다.", "하필",
    "Of all times. Often used when the timing is inconvenient.", "", "15", sampleDraft.title, ""],
  ["0", "골목 끝에 [다다르자] 작은 책방이 보였다.", "다다르다",
    "To reach or arrive at a place.", "", "8", "Notes from the City", ""],
  ["1", "길을 걷다 보니 낯익은 간판이 [눈에 띄었다].", "눈에 띄다",
    "To catch someone's eye or stand out.", "", "12", "Notes from the City", ""],
  ["0", "글을 소리 내어 [읽고 나서야] 어색한 부분을 알아챘다.", "-고 나서야",
    "Only after doing something.", "", "", "Korean Grammar Notebook", ""],
];

export class LibraryLoadError extends Error {}

function requestIssue(error: unknown) {
  const response = error && typeof error === "object" && "response" in error ? error.response : null;
  const status = response && typeof response === "object" && "status" in response ? response.status : null;
  switch (status) {
    case 401: return "Google rejected the service account credentials.";
    case 403: return "Check that the file is shared with the service account as a Viewer and that the Sheets API is enabled.";
    case 404: return "Check the spreadsheet ID and that the file is shared with the service account.";
    case 400: return "Check the spreadsheet ID and the tab the app reads.";
    case 429: return "Google Sheets is rate-limiting requests. Try refreshing in a moment.";
    default: return "Google Sheets could not be reached. Try refreshing in a moment.";
  }
}

export async function loadLibrary(): Promise<Library> {
  const ids = [...new Set(
    (process.env.GOOGLE_SHEETS_SPREADSHEET_IDS ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean),
  )];

  const legacyId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim();
  const email = process.env.GOOGLE_SHEETS_CLIENT_EMAIL?.trim();
  const key = process.env.GOOGLE_SHEETS_PRIVATE_KEY?.trim();

  const sources = ids.length
    ? ids.map((id) => ({ id, range: "A:Z" }))
    : legacyId
      ? [{ id: legacyId, range: "Cards!A:Z" }]
      : [];

  if (!sources.length && !email && !key) {
    return parseSheet(sampleRows.map((row) => [...row]), "sample");
  }
  if (!sources.length || !email || !key) {
    throw new LibraryLoadError("Check the spreadsheet IDs, service account email, and private key in the server environment.");
  }

  const client = new JWT({
    email,
    key: key.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });

  const results = await Promise.allSettled(
    sources.map(async ({ id, range }) => {
      const url =
        `https://sheets.googleapis.com/v4/spreadsheets/` +
        `${encodeURIComponent(id)}/values/${encodeURIComponent(range)}`;
      const { data } = await client.request<{ values?: unknown[][] }>({
        url,
        timeout: 10_000,
      }).catch((error: unknown) => {
        throw new LibraryLoadError(requestIssue(error));
      });

      try {
        return parseSheet(data.values ?? [], "sheet");
      } catch {
        throw new LibraryLoadError("The flashcard tab needs headers for sentence, expression, explanation, and book_title (or book).");
      }
    }),
  );

  const libraries: Library[] = [];
  const issues: string[] = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      libraries.push(result.value);
    } else {
      const detail = result.reason instanceof LibraryLoadError ? result.reason.message : "The spreadsheet could not be read.";
      issues.push(`Spreadsheet ${index + 1}: ${detail}`);
    }
  });
  if (!libraries.length) throw new LibraryLoadError(issues.join(" "));

  const books = new Map<string, Library["books"][number]>();
  const seenCards = new Set<string>();

  for (const library of libraries) {
    for (const book of library.books) {
      const existing = books.get(book.id) ?? { ...book, cards: [] };
      for (const card of book.cards) {
        if (seenCards.has(card.id)) continue;
        seenCards.add(card.id);
        existing.cards.push(card);
      }
      books.set(book.id, existing);
    }
  }

  return {
    books: [...books.values()],
    columns: libraries[0]?.columns ?? [...columns],
    source: "sheet",
    ...(issues.length ? { issues } : {}),
  };
}
