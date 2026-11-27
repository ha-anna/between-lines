import { createHash } from "node:crypto";
import { columnName, columns, type Book, type Column, type Library } from "./btl-cards";

function stableId(parts: string[]) {
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 24);
}

export function parseSheet(values: unknown[][], source: Library["source"]): Library {
  const [heading, ...rows] = values;
  if (!heading) return { books: [], columns: [...columns], source };

  const order = heading.map(columnName);
  const positions = new Map<Column, number>();
  order.forEach((name, index) => {
    if (name && !positions.has(name)) positions.set(name, index);
  });
  const required = ["sentence", "expression", "explanation"] as const;
  if (required.some((name) => !positions.has(name)) ||
      (!positions.has("book_title") && !positions.has("book"))) {
    throw new Error("The Cards tab is missing required headers.");
  }

  const books = new Map<string, Book>();
  const cardIds = new Set<string>();

  for (const row of rows) {
    const cell = (name: Column) => {
      const index = positions.get(name);
      return index === undefined ? "" : String(row[index] ?? "").trim();
    };
    const title = cell("book_title") || cell("book");
    const author = cell("author");
    const sheetId = cell("book_id");
    const raw = cell("sentence");
    const expression = cell("expression");
    const explanation = cell("explanation");
    const section = cell("section");
    if (!title || !raw || !expression || !explanation) continue;

    const marked = [...raw.matchAll(/\[([^[\]]+)\]/g)];
    const sentence = raw.replace(/\[([^[\]]+)\]/g, "$1");
    const target = cell("target_text") || (marked.length === 1 ? marked[0][1] : "");
    const bookId = sheetId ? stableId(["book", sheetId]) : stableId(["title", title, author]);
    const id = cell("id");
    const index = cell("index");
    const key = id ? [bookId, "id", id]
      : index ? [bookId, "index", section, index]
      : [bookId, "text", section, sentence, expression];
    const cardId = stableId(key);
    if (cardIds.has(cardId)) continue;
    cardIds.add(cardId);

    const book = books.get(bookId) ?? { id: bookId, sheetId, title, author, cards: [] };
    book.cards.push({ id: cardId, sentence, target, expression, explanation, section, page: cell("page") });
    books.set(bookId, book);
  }

  return { books: [...books.values()], columns: order, source };
}
