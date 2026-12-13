"use client";

import { isCardStored, saveCard, removeCard, type StoredCard } from "@/lib/cardCollection";

interface CardButtonProps {
  card: StoredCard;
}

export function AddToCardsButton({ card }: CardButtonProps) {
  const stored = isCardStored(card.cardCode);

  return (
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
  );
}
