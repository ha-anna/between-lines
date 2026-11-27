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

export async function loadLibrary(): Promise<Library> {
  const id = process.env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim();
  const email = process.env.GOOGLE_SHEETS_CLIENT_EMAIL?.trim();
  const key = process.env.GOOGLE_SHEETS_PRIVATE_KEY?.trim();

  if (!id && !email && !key) return parseSheet(sampleRows.map((row) => [...row]), "sample");
  if (!id || !email || !key) throw new Error("Google Sheets configuration is incomplete.");

  const client = new JWT({
    email,
    key: key.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });
  const resource = encodeURIComponent(id) + "/values/" + encodeURIComponent("Cards!A:Z");
  const url = "https://sheets.googleapis.com/v4/spreadsheets/" + resource;
  const { data } = await client.request<{ values?: unknown[][] }>({ url, timeout: 10_000 });
  return parseSheet(data.values ?? [], "sheet");
}
