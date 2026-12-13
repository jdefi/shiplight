"use client";

import { useState } from "react";
import { loadStoredCards, type StoredCard } from "@/lib/cardCollection";
import { CardRow } from "./CardRow";

export default function CardsPage() {
  const [cards] = useState<StoredCard[]>(() => loadStoredCards());

  return (
    <main id="main-content" className="content">
      <h1>Your Ship Cards</h1>
      <div className="card-list">
        {cards.length === 0 && <p className="eyebrow">No cards yet.</p>}
        {cards.map((c) => (
          <CardRow key={c.cardCode} card={c} />
        ))}
      </div>
    </main>
  );
}
