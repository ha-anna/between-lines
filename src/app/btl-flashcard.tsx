import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { splitTarget, type Card } from "@/lib/btl-cards";
import "./btl-flashcard.css";

type Rating = "again" | "got-it";
type Gesture = { id: number; x: number; y: number; axis: "horizontal" | "vertical" | null };
type Props = { card: Card; onRate: (again: boolean) => void };

const exitDuration = 240;

export default function Flashcard({ card, onRate }: Props) {
  const [flipped, setFlipped] = useState(false);
  const [drag, setDrag] = useState(0);
  const [exit, setExit] = useState<Rating | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const rated = useRef(false);
  const exitTimer = useRef(0);
  const revealButton = useRef<HTMLButtonElement>(null);
  const answer = useRef<HTMLHeadingElement>(null);
  const phrase = splitTarget(card.sentence, card.target);

  useEffect(() => {
    revealButton.current?.focus({ preventScroll: true });
    return () => window.clearTimeout(exitTimer.current);
  }, []);

  useEffect(() => {
    if (flipped) answer.current?.focus({ preventScroll: true });
  }, [flipped]);

  function reveal() {
    if (!rated.current) setFlipped(true);
  }

  function rate(rating: Rating) {
    if (rated.current) return;
    rated.current = true;
    gesture.current = null;
    setExit(rating);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onRate(rating === "again");
    } else {
      exitTimer.current = window.setTimeout(() => onRate(rating === "again"), exitDuration);
    }
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || rated.current) return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: null };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (!start.axis && Math.max(Math.abs(x), Math.abs(y)) >= 10) {
      start.axis = Math.abs(x) > Math.abs(y) * 1.15 ? "horizontal" : "vertical";
    }
    if (start.axis === "horizontal") setDrag(x);
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    gesture.current = null;
    setDrag(0);
    if (event.type !== "pointerup") return;

    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    const threshold = Math.min(96, Math.max(52, event.currentTarget.clientWidth * 0.23));
    if (start.axis !== "vertical" && Math.abs(x) >= threshold && Math.abs(x) > Math.abs(y) * 1.15) {
      rate(x < 0 ? "again" : "got-it");
    } else if (!start.axis && Math.abs(x) < 10 && Math.abs(y) < 10) {
      reveal();
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    rate(event.key === "ArrowLeft" ? "again" : "got-it");
  }

  const direction = exit ?? (drag < 0 ? "again" : "got-it");
  const style = {
    "--card-drag": `${drag}px`,
    "--card-tilt": `${Math.max(-13, Math.min(13, drag / 12))}deg`,
    "--card-feedback": exit ? 1 : Math.min(1, Math.max(0, (Math.abs(drag) - 12) / 60)),
    "--card-exit-duration": `${exitDuration}ms`,
  } as CSSProperties;

  const sentence = phrase ? (
    <>{phrase.before}<mark>{phrase.target}</mark>{phrase.after}</>
  ) : card.sentence;

  return (
    <section className="flashcard-review" aria-label="Review flashcard" onKeyDown={onKeyDown}>
      <div className="flashcard-track">
        <div
          className="flashcard-swipe"
          data-dragging={drag !== 0 && !exit}
          data-exit={exit ?? undefined}
          data-rating={direction}
          data-flipped={flipped}
          style={style}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}
        >
          <div className="flashcard-paper" data-flipped={flipped}>
            <div className="flashcard-face flashcard-front" aria-hidden={flipped} inert={flipped}>
              <p className="flashcard-sentence" lang="ko">
                {phrase ? <>{phrase.before}<span className="flashcard-blank" aria-hidden="true" /><span className="sr-only"> blank </span>{phrase.after}</> : sentence}
              </p>
            </div>
            <div className="flashcard-face flashcard-back" aria-hidden={!flipped} inert={!flipped}>
              <p className="flashcard-context" lang="ko">{sentence}</p>
              <div className="flashcard-meaning">
                <h2 lang="ko" ref={answer} tabIndex={-1}>{card.expression}</h2>
                <p>{card.explanation}</p>
              </div>
            </div>
          </div>
          <span className="flashcard-feedback" aria-hidden="true">
            {direction === "again" ? "← Again" : "Got it →"}
          </span>
        </div>
      </div>
      <div className="flashcard-instructions">
        {flipped ? <p className="hint">Swipe to rate this card</p> : (
          <button className="flashcard-reveal" ref={revealButton} disabled={!!exit} onClick={reveal}>
            Turn over <span aria-hidden="true">↻</span>
          </button>
        )}
      </div>
      <div className="actions split flashcard-actions" aria-label="Rate this card" role="group">
        <button className="btn" disabled={!!exit} onClick={() => rate("again")}>
          <span aria-hidden="true">←</span> Again
        </button>
        <button className="btn primary" disabled={!!exit} onClick={() => rate("got-it")}>
          Got it <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
