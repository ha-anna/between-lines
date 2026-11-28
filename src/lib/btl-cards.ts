export type Card = {
  id: string;
  sentence: string;
  target: string;
  expression: string;
  explanation: string;
  page: string;
  section: string;
};

export type Book = {
  id: string;
  sheetId: string;
  title: string;
  author: string;
  cards: Card[];
};

export type Draft = {
  id: string;
  bookId: string;
  title: string;
  author: string;
  sentence: string;
  target: string;
  expression: string;
  explanation: string;
  page: string;
  section: string;
};

export const columns = [
  "index", "sentence", "expression", "explanation",
  "section", "page", "book_title", "author",
] as const;

const extraColumns = ["id", "book_id", "book", "target_text"] as const;
export type Column = (typeof columns)[number] | (typeof extraColumns)[number];
export type Library = {
  books: Book[];
  columns: (Column | null)[];
  source: "sample" | "sheet";
  issues?: string[];
};

const knownColumns = new Set<string>([...columns, ...extraColumns]);

export function columnName(value: unknown): Column | null {
  const name = String(value).trim().toLowerCase();
  return knownColumns.has(name) ? (name as Column) : null;
}

export function coverMood(book: Pick<Book, "id" | "title">) {
  // Keep the three preview books in the same colors as the approved mockup.
  if (book.title === "Small Moments") return "mist";
  if (book.title === "Notes from the City") return "apricot";
  if (book.title === "Korean Grammar Notebook") return "orchid";

  let hash = 0;
  for (const character of book.id) {
    hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0;
  }
  return ["mist", "apricot", "orchid"][hash % 3];
}

export function splitTarget(sentence: string, target: string) {
  if (!target) return null;
  const first = sentence.indexOf(target);
  if (first < 0 || sentence.lastIndexOf(target) !== first) return null;
  return { before: sentence.slice(0, first), target, after: sentence.slice(first + target.length) };
}

export function sheetRow(draft: Draft, order: Library["columns"]) {
  const phrase = splitTarget(draft.sentence, draft.target);
  const sentence = phrase && !order.includes("target_text")
    ? phrase.before + "[" + phrase.target + "]" + phrase.after
    : draft.sentence;
  const values: Record<Column, string> = {
    id: draft.id,
    index: draft.id,
    book: draft.title,
    book_title: draft.title,
    book_id: draft.bookId,
    author: draft.author,
    sentence,
    expression: draft.expression,
    explanation: draft.explanation,
    target_text: phrase?.target ?? "",
    section: draft.section,
    page: draft.page,
  };
  return order.map((name) => {
    const value = name ? values[name].replace(/[\t\r\n]+/g, " ").trim() : "";
    return /^[=+\-@]/.test(value) ? "'" + value : value;
  }).join("\t");
}

export const sampleDraft: Draft = {
  id: "",
  bookId: "",
  title: "Small Moments",
  author: "",
  sentence: "친구가 무사히 도착했다는 연락을 받고 마음이 놓였다.",
  target: "마음이 놓였다",
  expression: "마음이 놓이다",
  explanation: "To feel relieved after worrying.",
  page: "",
  section: "",
};
