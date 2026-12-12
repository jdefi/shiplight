import type { ActivitySummary, RecapPayload } from "@shared/recap";

export interface CardRender {
  svg: string;
  cardCode: string;
  archetype: string;
  title: string;
}

export interface ShipCard {
  cardCode: string;
  archetype: string;
  title: string;
  statement: string;
}

export function makeCardCode(recap: RecapPayload): string {
  const source = `${recap.recapId}:${recap.githubLogin}:${recap.year}`;
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, "0");
  return `SL-${recap.year}-${hex}`;
}

/** Deterministic archetype selection; AI may explain but not choose. */
export function deriveArchetype(summary: ActivitySummary, year: number): ShipCard {
  void year;
  const byEventsPerActiveDay = summary.totalEvents / Math.max(summary.activeDays, 1);
  let archetype = "The Builder";
  let title = "Deep focus, steady output.";
  let statement = "You put attention where it mattered and kept the work moving.";

  if (summary.collaborators.length >= 2) {
    archetype = "The Collaborator";
    title = "Better work, together.";
    statement = `You built alongside ${summary.collaborators.length} collaborators this year.`;
  } else if (summary.languages.length >= 4) {
    archetype = "The Polymath";
    title = "Range became your advantage.";
    statement = "You moved across languages and ideas without losing the thread.";
  } else if (summary.longestStreak >= 14) {
    archetype = "The Marathoner";
    title = "Momentum you built yourself.";
    statement = `Your longest run lasted ${summary.longestStreak} days.`;
  } else if (summary.topRepositories.length >= 3 && byEventsPerActiveDay < 3) {
    archetype = "The Explorer";
    title = "Curiosity left a trail.";
    statement = "You sampled widely and followed the interesting signals.";
  }

  return { cardCode: "", archetype, title, statement };
}

const escape = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderShipCard(recap: RecapPayload): CardRender {
  const archetype = deriveArchetype(recap.summary, recap.year);
  const title = archetype.title;
  const cardCode = makeCardCode(recap);
  const facts = [
    `${recap.summary.activeDays} active days`,
    `${recap.summary.longestStreak}-day longest streak`,
    `${recap.summary.totalEvents} verified events`,
  ];
  const factLines = facts
    .map(
      (fact, index) => `<text x="64" y="${430 + index * 44}" class="fact">${escape(fact)}</text>`,
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="620" viewBox="0 0 1000 620" role="img" aria-label="Shiplight Ship Card for ${escape(recap.githubLogin)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#151a2d"/>
      <stop offset="1" stop-color="#2b1c3d"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.82" cy="0.22" r="0.5">
      <stop offset="0" stop-color="#ffcf66" stop-opacity="0.8"/>
      <stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1000" height="620" rx="28" fill="url(#bg)"/>
  <rect width="1000" height="620" rx="28" fill="url(#glow)"/>
  <text x="64" y="96" class="brand">SHIPLIGHT ${recap.year}</text>
  <text x="64" y="188" class="archetype">${escape(title)}</text>
  <text x="64" y="248" class="handle">@${escape(recap.githubLogin)}</text>
  ${factLines}
  <text x="64" y="580" class="code">${escape(cardCode)}</text>
  <style>
    .brand { fill: #ffcf66; font: 700 24px Arial, sans-serif; letter-spacing: 0.18em; }
    .archetype { fill: #ffffff; font: 400 58px Georgia, serif; }
    .handle { fill: rgba(255,255,255,0.68); font: 400 26px Arial, sans-serif; }
    .fact { fill: rgba(255,255,255,0.82); font: 400 24px Arial, sans-serif; }
    .code { fill: rgba(255,255,255,0.55); font: 700 20px ui-monospace, monospace; letter-spacing: 0.1em; }
  </style>
</svg>`;
  return { svg, cardCode, archetype: archetype.archetype, title };
}
