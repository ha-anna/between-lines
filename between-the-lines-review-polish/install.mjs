import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const root = resolve(process.argv[2] ?? ".");
const marker = "/* Between the Lines review polish */";
const pagePath = "src/app/between-the-lines.tsx";
const readingPath = "src/app/btl-reading.tsx";
const cssPath = "src/app/between-the-lines.css";

function replaceOnce(source, before, after, file) {
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  const needle = before.replaceAll("\n", newline);
  const replacement = after.replaceAll("\n", newline);
  const start = source.indexOf(needle);
  if (start === -1 || source.indexOf(needle, start + needle.length) !== -1) {
    throw new Error("Could not identify the original review block in " + file + ". Your files were left intact.");
  }
  return source.slice(0, start) + replacement + source.slice(start + needle.length);
}

const originalHeader = [
  '          <div className="review-head">',
  '            <h1 className="book-title" aria-label={book.title}>',
  '              <button className="review-title" aria-label="Exit review" title="Back to book" onClick={() => go("book")}>{book.title}</button>',
  '            </h1>',
  '            <p className="progress-label" aria-label={"Card " + (run.index + 1) + " of " + run.ids.length}>{run.index + 1} / {run.ids.length}</p>',
  '          </div>',
  '          <Reading key={current.id} card={current} mood={coverMood(book)} open={revealed} mask />',
  '          {pageLabel(current) && <p className="meta review-source">{pageLabel(current)}</p>}',
].join("\n");

const refinedHeader = [
  '          <div className="review-head">',
  '            <button className="review-exit" aria-label="Exit review" title="Back to book" onClick={() => go("book")}>',
  '              <span aria-hidden="true">←</span>',
  '            </button>',
  '            <div className="review-book">',
  '              <h1 className="review-book-title" title={book.title}>{book.title}</h1>',
  '              {pageLabel(current) && <p className="review-book-meta">{pageLabel(current)}</p>}',
  '            </div>',
  '            <p className="progress-label" aria-label={"Card " + (run.index + 1) + " of " + run.ids.length}>{run.index + 1} / {run.ids.length}</p>',
  '          </div>',
  '          <Reading key={current.id} card={current} mood={coverMood(book)} open={revealed} mask />',
].join("\n");

const originalBlank = '<><span className="blank" aria-hidden="true" /><span className="sr-only"> blank </span></>';
const refinedBlank = [
  '<>',
  '                <span className="blank" aria-hidden="true" style={{ width: blankWidth + "em" }} />',
  '                <span className="sr-only"> blank </span>',
  '              </>',
].join("\n");

async function install() {
  const [page, reading, css, styles] = await Promise.all([
    readFile(join(root, pagePath), "utf8"),
    readFile(join(root, readingPath), "utf8"),
    readFile(join(root, cssPath), "utf8"),
    readFile(new URL("./review.css", import.meta.url), "utf8"),
  ]);

  if (css.includes(marker)) {
    if (page.includes('className="review-book-title"') && reading.includes("blankWidth")) {
      console.log("Review polish is already installed.");
      return;
    }
    throw new Error("This looks like a partial installation. Your files were left intact.");
  }

  const nextPage = replaceOnce(page, originalHeader, refinedHeader, pagePath);
  const nextReading = replaceOnce(
    replaceOnce(
      reading,
      "  const phrase = splitTarget(card.sentence, card.target);",
      [
        "  const phrase = splitTarget(card.sentence, card.target);",
        "  const targetLength = phrase ? Array.from(phrase.target).length : 0;",
        "  const blankWidth = Math.min(4.25, Math.max(1.55, targetLength * 0.88 + 0.3));",
      ].join("\n"),
      readingPath,
    ),
    originalBlank,
    refinedBlank,
    readingPath,
  );

  const files = [
    { name: pagePath, original: page, updated: nextPage },
    { name: readingPath, original: reading, updated: nextReading },
    { name: cssPath, original: css, updated: css + "\n" + styles },
  ];
  const backup = await mkdtemp(join(tmpdir(), "between-the-lines-review-backup-"));
  for (const file of files) {
    const path = join(backup, file.name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, file.original);
  }

  const touched = [];
  try {
    for (const file of files) {
      touched.push(file);
      await writeFile(join(root, file.name), file.updated);
    }
  } catch (error) {
    for (const file of touched.reverse()) {
      try { await writeFile(join(root, file.name), file.original); }
      catch { console.error("Restore " + file.name + " from " + backup); }
    }
    throw error;
  }
  console.log("Installed review polish. Originals backed up at " + backup);
}

try {
  await install();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
