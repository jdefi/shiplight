export interface StoredCard {
  cardCode: string;
  shareSlug: string;
  title: string;
  archetype: string;
  year: number;
  login: string;
  createdAt: string;
}

/** Key under which the stored cards live in localStorage. */
const STORAGE_KEY = "shiplight-cards";

/** Load stored cards from localStorage (best‑effort; returns [] if unavailable). */
export function loadStoredCards(): StoredCard[] {
  if (typeof window === "undefined") return [];
  try {
    const data = window.localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

/** Save a card to localStorage (best‑effort; silently fails if quota exceeded). */
export function saveCard(card: StoredCard): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadStoredCards();
    // Avoid duplicates – key off cardCode
    const alreadyExists = existing.some((c) => c.cardCode === card.cardCode);
    if (!alreadyExists) {
      const updated = [...existing, { ...card, createdAt: new Date().toISOString() }];
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    }
  } catch {
    // best‑eﬀort only
  }
}

/** Remove a card from localStorage by cardCode. */
export function removeCard(cardCode: string): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadStoredCards();
    const filtered = existing.filter((c) => c.cardCode !== cardCode);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch {
    // best‑eﬀort only
  }
}

/** Returns true if a card with this cardCode is stored locally. */
export function isCardStored(cardCode: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return loadStoredCards().some((c) => c.cardCode === cardCode);
  } catch {
    return false;
  }
}
