"use client";

import { isCardStored, removeCard, saveCard, type StoredCard } from "@/lib/cardCollection";

interface CardRowProps {
  card: StoredCard;
}

export function CardRow({ card }: CardRowProps) {
  const stored = isCardStored(card.cardCode);

  return (
    <div className="card-row">
      <span className="card-row-title">{card.title}</span>
      <span className="card-row-archetype">{card.archetype}</span>
      <span className="card-row-year">{card.year}</span>
      <button
        type="button"
        className="button"
        onClick={() => {
          if (stored) {
            removeCard(card.cardCode);
          } else {
            saveCard(card);
          }
        }}
        aria-pressed={stored}
      >
        {stored ? "Remove from my cards" : "Add to my cards"}
      </button>
    </div>
  );
}
