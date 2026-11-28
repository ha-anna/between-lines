"use client";

import { useEffect, useId, useRef } from "react";
import { splitTarget, type Card } from "@/lib/btl-cards";

type Props = {
  card: Pick<Card, "sentence" | "target" | "expression" | "explanation">;
  mood: string;
  open: boolean;
  mask?: boolean;
  reveal?: () => void;
};

export default function Reading({ card, mood, open, mask, reveal }: Props) {
  const meaningId = useId();
  const phrase = splitTarget(card.sentence, card.target);
  const targetLength = phrase ? Array.from(phrase.target).length : 0;
  const blankWidth = Math.min(4.25, Math.max(1.55, targetLength * 0.88 + 0.3));
  const answer = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(open);

  useEffect(() => {
    if (open && !wasOpen.current) answer.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  return (
    <div className="reading-area" data-mood={mood}>
      <p className="prompt" lang="ko">
        {phrase ? (
          <>
            {phrase.before}
            {mask && !open ? (
              <>
                <span className="blank" aria-hidden="true" style={{ width: blankWidth + "em" }} />
                <span className="sr-only"> blank </span>
              </>
            ) : reveal && !open ? (
              <button type="button" className="phrase-button" onClick={reveal} aria-controls={meaningId} aria-expanded={false}>
                {phrase.target}
              </button>
            ) : <mark>{phrase.target}</mark>}
            {phrase.after}
          </>
        ) : card.sentence}
      </p>
      <section id={meaningId} className="opening" data-open={open} aria-hidden={!open} inert={!open} aria-label="Meaning">
        <div className="opening-clip">
          <div className="answer" ref={answer} tabIndex={-1}>
            <h2 lang="ko">{card.expression}</h2>
            <p>{card.explanation}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
