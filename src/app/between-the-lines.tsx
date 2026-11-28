"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { columns, coverMood, type Book, type Card, type Library } from "@/lib/btl-cards";
import { signOut } from "./login/actions";
import Reading from "./btl-reading";
import Flashcard from "./btl-flashcard";
import Scan from "./btl-scan";
import { defaults, readLocal, readPreferences, writeLocal, type Preferences } from "./btl-preferences";

type Screen = "books" | "book" | "card" | "review" | "summary" | "scan" | "settings" | "install";
type Run = { ids: string[]; index: number; again: string[] };
type Progress = { lastBookId: string; books: Record<string, Run> };

const emptyProgress: Progress = { lastBookId: "", books: {} };
const tabs = [["books", "Books"], ["scan", "Scan"], ["settings", "Settings"]] as const;

function count(n: number) {
  return n + (n === 1 ? " card" : " cards");
}

function readProgress(): Progress {
  const saved = readLocal<Partial<Progress>>("btl-progress", {});
  const books: Progress["books"] = {};
  for (const [id, run] of Object.entries(saved.books ?? {})) {
    if (!/^[a-f0-9]{24}$/.test(id) || !run ||
      !Array.isArray(run.ids) || !run.ids.every((card) => typeof card === "string") ||
      !Array.isArray(run.again) || !run.again.every((card) => typeof card === "string") ||
      !Number.isInteger(run.index) || run.index < 0 || run.index >= run.ids.length) continue;
    books[id] = run;
  }
  return { lastBookId: typeof saved.lastBookId === "string" ? saved.lastBookId : "", books };
}

function pageLabel(card: Card) {
  return [card.section, card.page ? "p. " + card.page : ""].filter(Boolean).join(" · ");
}

export default function BetweenTheLines() {
  const [library, setLibrary] = useState<Library | null>(null);
  const [load, setLoad] = useState<"loading" | "ready" | "error">("loading");
  const [loadError, setLoadError] = useState("");
  const [screen, setScreen] = useState<Screen>("books");
  const [bookId, setBookId] = useState("");
  const [cardId, setCardId] = useState("");
  const [preferences, setPreferences] = useState(defaults);
  const [progress, setProgress] = useState(emptyProgress);
  const [summary, setSummary] = useState<Run | null>(null);
  const [scanTabs, setScanTabs] = useState(true);
  const request = useRef<AbortController | null>(null);
  const main = useRef<HTMLElement>(null);

  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoad("loading");
    try {
      const response = await fetch("/api/cards", { cache: "no-store", signal: controller.signal });
      if (controller.signal.aborted) return;
      if (response.status === 401) {
        window.location.replace("/login");
        return;
      }
      if (!response.ok) {
        const problem = await response.json().catch(() => null) as { error?: unknown } | null;
        if (!controller.signal.aborted) {
          setLoadError(typeof problem?.error === "string" ? problem.error : "Couldn’t load cards.");
          setLoad("error");
        }
        return;
      }
      const result: Library = await response.json();
      if (!controller.signal.aborted) {
        setLibrary(result);
        setLoad("ready");
      }
    } catch {
      if (!controller.signal.aborted) {
        setLoadError("Couldn’t load cards. Check that the app server is running and try again.");
        setLoad("error");
      }
    }
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setProgress(readProgress());
      setPreferences(readPreferences());
      void refresh();
    });
    return () => {
      cancelAnimationFrame(frame);
      request.current?.abort();
    };
  }, [refresh]);

  const books = library?.books ?? [];
  const book = books.find((item) => item.id === bookId);
  const card = book?.cards.find((item) => item.id === cardId);
  const run = progress.books[bookId];
  const current = run && book?.cards.find((item) => item.id === run.ids[run.index]);
  const featured = books.find((item) => item.id === progress.lastBookId) ?? books[0];
  const otherBooks = books.filter((item) => item.id !== featured?.id);
  const invalidView = (["book", "card", "review", "summary"].includes(screen) && !book) ||
    (screen === "card" && !card) || (screen === "review" && !current);
  const view = invalidView ? "books" : screen;

  useEffect(() => {
    if (view !== "review") main.current?.focus({ preventScroll: true });
  }, [view]);

  function go(next: Screen) {
    if (next === "scan") setScanTabs(true);
    setScreen(next);
    window.scrollTo(0, 0);
  }

  function remember(id: string, next: Run | null) {
    const books = { ...progress.books };
    if (next) books[id] = next;
    else delete books[id];
    const updated = { lastBookId: id, books };
    setProgress(updated);
    writeLocal("btl-progress", updated);
  }

  function changePreferences(next: Preferences) {
    setPreferences(next);
    writeLocal("btl-prefs", next);
  }

  function showBook(next: Book) {
    setBookId(next.id);
    go("book");
  }

  function pendingIds(next: Book, saved?: Run) {
    const available = new Set(next.cards.map((item) => item.id));
    return saved?.ids.slice(saved.index).filter((id) => available.has(id)) ?? [];
  }

  function start(next: Book, retry?: string[]) {
    const saved = retry ? undefined : progress.books[next.id];
    const remaining = pendingIds(next, saved);
    let session: Run;
    if (saved && remaining.length) {
      session = { ...saved, ids: [...saved.ids.slice(0, saved.index), ...remaining] };
    } else {
      const available = next.cards.map((item) => item.id);
      const ids = retry ? retry.filter((id) => available.includes(id)) : available;
      if (!retry && preferences.order === "shuffle") {
        for (let index = ids.length - 1; index > 0; index--) {
          const other = Math.floor(Math.random() * (index + 1));
          [ids[index], ids[other]] = [ids[other], ids[index]];
        }
      }
      const cap = retry || preferences.length === "all" ? ids.length : Number(preferences.length);
      session = { ids: ids.slice(0, cap), index: 0, again: [] };
    }
    if (!session.ids.length) return;
    setBookId(next.id);
    remember(next.id, session);
    go("review");
  }

  function rate(again: boolean) {
    if (!book || !run || !current) return;
    const nextRun = { ...run, index: run.index + 1, again: again ? [...run.again, current.id] : run.again };
    if (nextRun.index === nextRun.ids.length) {
      setSummary(nextRun);
      remember(book.id, null);
      go("summary");
    } else {
      remember(book.id, nextRun);
      window.scrollTo(0, 0);
    }
  }

  const back = (label: string, to: Screen) => (
    <button className="back" onClick={() => go(to)}><span aria-hidden="true">←</span> {label}</button>
  );
  const currentTab = view === "scan" ? "scan" : view === "settings" || view === "install" ? "settings" : "books";
  const showTabs = ["books", "book", "settings"].includes(view) || (view === "scan" && scanTabs);

  return (
    <div id="app">
      {view !== "review" && <header className="top">
        <button className="wordmark" onClick={() => go("books")}>
          <span>Between the <em>Lines</em></span>
        </button>
      </header>}

      <main ref={main} tabIndex={-1} className={view === "review" ? "review" : view === "scan" && !scanTabs ? "review results" : undefined}>
        {view === "books" && <>
          <div className="headline">
            <h1>Books</h1>
            <button type="button" className="books-refresh" disabled={load === "loading"} onClick={() => void refresh()}>
              <span aria-hidden="true">↻</span>
              {load === "loading" ? "Refreshing…" : "Refresh cards"}
            </button>
          </div>

          {load === "loading" && !library && <p className="state-box" role="status">Loading cards…</p>}
          {load === "error" && <div className="notice" role="status">
            <p>{loadError}{featured && " Showing the last loaded cards."}</p>
            <button className="quiet" onClick={() => void refresh()}>Retry</button>
          </div>}
          {load === "ready" && !!library?.issues?.length && <div className="notice" role="status">
            <p>{library.issues.join(" ")}</p>
          </div>}
          {load === "ready" && !featured && <section className="state-box">
            <h2>No cards yet</h2><p>Add a card to your flashcard spreadsheet, then refresh here.</p>
          </section>}

          {featured && <>
            <section className="feature cover-surface" data-mood={coverMood(featured)} aria-label="Featured book">
              <div>
                {pendingIds(featured, progress.books[featured.id]).length > 0 && <p className="eyebrow feature-progress">In progress</p>}
                <h2><button className="feature-title" onClick={() => showBook(featured)}>{featured.title}</button></h2>
                <p className="meta">
                  {[featured.author, count(featured.cards.length)].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="feature-bottom">
                <button className="btn" onClick={() => start(featured)}>
                  {pendingIds(featured, progress.books[featured.id]).length ? "Resume review" : "Review cards"}
                </button>
              </div>
            </section>

            {otherBooks.length > 0 && <section className="section books-shelf">
              <h2 className="sr-only">More books</h2>
              <div className="book-grid">{otherBooks.map((item) => (
                <button className="book-tile cover-surface" data-mood={coverMood(item)} key={item.id} onClick={() => showBook(item)}>
                  <span className="book-tile-swatch cover-surface" aria-hidden="true" />
                  <span className="book-tile-copy">
                    <strong>{item.title}</strong>
                    <span className="meta">
                      {[item.author, count(item.cards.length)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </button>
              ))}</div>
            </section>}
          </>}
        </>}

        {view === "book" && book && <>
          {back("Books", "books")}
          <div className="book-heading">
            <div className="book-swatch cover-surface" data-mood={coverMood(book)} aria-hidden="true" />
            <div>
              <h1 className="book-title">{book.title}</h1>
              <p className="meta">{[book.author, count(book.cards.length)].filter(Boolean).join(" · ")}</p>
            </div>
          </div>
          <button className="btn primary wide" onClick={() => start(book)}>
            {pendingIds(book, progress.books[book.id]).length ? "Resume review" : "Start review"}
          </button>
          <section className="section"><h2>Cards</h2>{book.cards.map((item) => (
            <button className="card-row" key={item.id} onClick={() => { setCardId(item.id); go("card"); }}>
              <span className="row-text">
                <strong lang="ko">{item.expression}</strong><span className="meta" lang="ko">{item.sentence}</span>
              </span>
              {item.page ? <span className="meta">p. {item.page}</span> : <span className="arrow" aria-hidden="true">→</span>}
            </button>
          ))}</section>
        </>}

        {view === "card" && book && card && (
          <article className="card-detail">
            <header className="card-detail-header">
              {back("Back to book", "book")}
              <div className="card-detail-context">
                <h1 className="card-detail-book-title">{book.title}</h1>
                {pageLabel(card) && <p className="meta card-detail-source">{pageLabel(card)}</p>}
              </div>
            </header>
            <Reading card={card} mood={coverMood(book)} open />
          </article>
        )}

        {view === "review" && book && run && current && <>
          <div className="review-head">
            <button className="review-exit" aria-label="Exit review" title="Back to book" onClick={() => go("book")}>
              <span aria-hidden="true">←</span>
            </button>
            <div className="review-book">
              <h1 className="review-book-title" title={book.title}>{book.title}</h1>
              {pageLabel(current) && <p className="review-book-meta">{pageLabel(current)}</p>}
            </div>
            <p className="progress-label" aria-label={"Card " + (run.index + 1) + " of " + run.ids.length}>{run.index + 1} / {run.ids.length}</p>
          </div>
          <Flashcard key={current.id} card={current} onRate={rate} />
        </>}

        {view === "summary" && book && summary && <>
          {back("Back to book", "book")}
          <h1>Review complete</h1>
          <div className="summary">
            <div><strong>{summary.ids.length - summary.again.length}</strong>Got it</div>
            <div><strong>{summary.again.length}</strong>Marked Again</div>
          </div>
          <div className="flow">
            {summary.again.some((id) => book.cards.some((item) => item.id === id)) &&
              <button className="btn primary" onClick={() => start(book, summary.again)}>Review missed cards</button>}
            <button className="btn" onClick={() => go("books")}>Back to books</button>
          </div>
        </>}

        {view === "scan" && <Scan books={books} columns={library?.columns ?? [...columns]} activeBook={book} onStage={setScanTabs} />}

        {view === "settings" && <>
          <h1>Settings</h1>
          <div className="settings">
            <label className="setting-row">Cards per session
              <select value={preferences.length} onChange={(e) => changePreferences({ ...preferences, length: e.target.value as Preferences["length"] })}>
                {(["5", "10", "20", "all"] as const).map((n) => <option value={n} key={n}>{n === "all" ? "All" : n}</option>)}
              </select>
            </label>
            <label className="setting-row">Card order
              <select value={preferences.order} onChange={(e) => changePreferences({ ...preferences, order: e.target.value === "shuffle" ? "shuffle" : "sheet" })}>
                <option value="sheet">Spreadsheet order</option><option value="shuffle">Shuffle</option>
              </select>
            </label>
            <button className="setting-row" onClick={() => go("install")}>Install on your phone <span aria-hidden="true">→</span></button>
            <p className="setting-row">Card source <span className="hint">
              {library?.source === "sample" ? "Sample cards" : library?.source === "sheet" ? "Private Google Sheets" : "Waiting for cards"}
            </span></p>
          </div>
          <form action={signOut} className="sign-out"><button className="btn">Sign out</button></form>
        </>}

        {view === "install" && <>
          {back("Settings", "settings")}
          <h1>Install on your phone</h1>
          <section className="install-group"><h2>iPhone</h2><p>In Safari, open Share and tap Add to Home Screen. Turn on Open as Web App if shown, then tap Add.</p></section>
          <section className="install-group"><h2>Android</h2><p>In Chrome, open the browser menu and look for Install or Add to Home screen.</p></section>
        </>}
      </main>

      {showTabs && <nav className="bottom" aria-label="Main navigation">{tabs.map(([id, label]) => (
        <button key={id} aria-current={currentTab === id ? "page" : undefined} onClick={() => go(id)}>{label}</button>
      ))}</nav>}
    </div>
  );
}
