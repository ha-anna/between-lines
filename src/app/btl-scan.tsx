"use client";

import Image from "next/image";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { coverMood, sampleDraft, sheetRow, splitTarget, type Book, type Draft, type Library } from "@/lib/btl-cards";
import Reading from "./btl-reading";

type Props = { books: Book[]; columns: Library["columns"]; activeBook?: Book; onStage: (showTabs: boolean) => void };

export default function Scan({ books, columns, activeBook, onStage }: Props) {
  const [stage, setStage] = useState<"scan" | "edit" | "result">("scan");
  const [photo, setPhoto] = useState("");
  const [draft, setDraft] = useState<Draft>(sampleDraft);
  const [selectedBook, selectBook] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [copiedRow, setCopiedRow] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const camera = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const photoUrl = useRef("");

  useEffect(() => () => {
    if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
  }, []);

  const existing = books.find((book) => book.id === selectedBook);

  function go(next: typeof stage) {
    setStage(next);
    onStage(next === "scan");
    setError("");
    window.scrollTo(0, 0);
  }

  function selectPhoto(file?: File) {
    if (!file) return;
    if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
    photoUrl.current = URL.createObjectURL(file);
    setPhoto(photoUrl.current);
  }

  function start(example: boolean) {
    const book = example
      ? books.find((item) => item.title === sampleDraft.title)
      : activeBook;
    setDraft({
      id: String(Date.now()),
      bookId: book?.sheetId ?? "",
      title: book?.title ?? (example ? sampleDraft.title : ""),
      author: book?.author ?? "",
      sentence: example ? sampleDraft.sentence : "",
      target: example ? sampleDraft.target : "",
      expression: example ? sampleDraft.expression : "",
      explanation: example ? sampleDraft.explanation : "",
      page: "",
      section: "",
    });
    selectBook(book?.id ?? "");
    setCopiedRow("");
    setOpen(false);
    go(example ? "result" : "edit");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const get = (name: string) => String(fields.get(name) ?? "").trim();
    const next: Draft = {
      id: draft.id,
      bookId: existing?.sheetId ?? (columns.includes("book_id") ? "book-" + draft.id : ""),
      title: existing?.title ?? get("title"),
      author: existing?.author ?? get("author"),
      sentence: get("sentence"),
      target: get("target"),
      expression: get("expression"),
      explanation: get("explanation"),
      page: get("page"),
      section: get("section"),
    };
    if (!next.title || !next.sentence || !next.expression || !next.explanation) {
      setError("Fill in the book, sentence, expression, and explanation.");
      return;
    }
    if (next.target && !splitTarget(next.sentence, next.target)) {
      setError("Enter the exact text to highlight. It should appear once in the sentence.");
      return;
    }
    setDraft(next);
    setCopiedRow("");
    setOpen(false);
    go("result");
  }

  async function copy() {
    const row = sheetRow(draft, columns);
    setCopiedRow(row);
    try {
      await navigator.clipboard.writeText(row);
      setCopyMessage("Copied. Paste into the first column of a new row in Cards.");
    } catch {
      setCopyMessage("Select and copy the row below.");
    }
  }

  if (stage === "scan") {
    return (
      <>
        <h1>Scan</h1>
        <div className="scan-field">
          {photo ? <Image src={photo} alt="Selected page" width={640} height={360} unoptimized style={{ height: "auto" }} /> : (
            <div className="scan-sheet" lang="ko" aria-hidden="true">
              <span>창밖을 내다보니</span><span className="scan-line">{sampleDraft.sentence}</span><span>어느새 해가 저물고 있었다.</span>
            </div>
          )}
          <span className="scan-guides" aria-hidden="true" />
        </div>
        <p className="hint scan-note">{photo ? "Photo selected. Enter the sentence to create a card." : "Choose a photo or enter a sentence."}</p>
          <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(event) => selectPhoto(event.target.files?.[0])} />
          <input ref={picker} type="file" accept="image/*" hidden onChange={(event) => selectPhoto(event.target.files?.[0])} />
        <div className="scan-actions">
          <div className="photo-options">
            <button className="btn" onClick={() => camera.current?.click()}>Take photo</button>
            <button className="btn" onClick={() => picker.current?.click()}>Choose photo</button>
          </div>
          <button className="btn primary" onClick={() => start(false)}>Enter text</button>
          <button className="quiet" onClick={() => start(true)}>Use example</button>
        </div>
      </>
    );
  }

  if (stage === "edit") {
    return (
      <>
        <button className="back" onClick={() => go(draft.sentence ? "result" : "scan")}>← {draft.sentence ? "Results" : "Scan"}</button>
        <h1>Edit card</h1>
        <form className="result-edit" onSubmit={submit}>
          {books.length > 0 && <div className="form-field">
            <label htmlFor="scan-book">Book</label>
            <select id="scan-book" value={selectedBook} onChange={(event) => selectBook(event.target.value)}>
              <option value="">New book</option>
              {books.map((book) => (
                <option key={book.id} value={book.id}>{book.title}{book.author ? " · " + book.author : ""}</option>
              ))}
            </select>
          </div>}
          {!existing && <>
            <label>Book title<input name="title" defaultValue={draft.title} required /></label>
            <label>Author<input name="author" defaultValue={draft.author} /></label>
          </>}
          <label>Sentence<textarea name="sentence" lang="ko" defaultValue={draft.sentence} rows={3} required /></label>
          <label>Phrase to highlight<span className="hint">Optional. Use the exact phrase as it appears in the sentence.</span>
            <input name="target" lang="ko" defaultValue={draft.target} />
          </label>
          <label>Expression<input name="expression" lang="ko" defaultValue={draft.expression} required /></label>
          <label>Explanation<textarea name="explanation" defaultValue={draft.explanation} rows={3} required /></label>
          <label>Section<input name="section" defaultValue={draft.section} /></label>
          <label>Page<input name="page" defaultValue={draft.page} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn primary">View result</button>
        </form>
      </>
    );
  }

  return (
    <>
      <div className="review-head">
        <button className="back" onClick={() => go("scan")}>← Scan</button>
        <button className="quiet" onClick={() => go("edit")}>Edit</button>
      </div>
      <h1>Results</h1>
      <p className="meta">{draft.title}</p>
      <Reading card={draft} mood={coverMood(existing ?? { id: draft.bookId || draft.title, title: draft.title })}
        open={open} reveal={() => setOpen(true)} />
      {copiedRow && <div className="export">
        <label htmlFor="sheet-row">Card row</label>
        <textarea id="sheet-row" rows={3} value={copiedRow} readOnly />
        <p className="hint" role="status">{copyMessage}</p>
      </div>}
      <div className="actions">
        {open ? <button className="btn primary" onClick={() => void copy()}>Copy for Google Sheets</button>
          : <button className="btn primary" onClick={() => setOpen(true)}>Reveal meaning</button>}
      </div>
    </>
  );
}
