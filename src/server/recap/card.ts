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
export interface ArchetypeStyle {
  /** Color band used on the Ship Card for this archetype. */
  bandColor: string;
  /** Background gradient secondary color for this archetype. */
  bandGradient: string;
}

export const ARCHETYPE_STYLES: Record<string, ArchetypeStyle> = {
  "The Builder": { bandColor: "#ffcf66", bandGradient: "#ff8a3d" },
  "The Collaborator": { bandColor: "#8cf5ff", bandGradient: "#06b6d4" },
  "The Polymath": { bandColor: "#c084fc", bandGradient: "#7c3aed" },
  "The Marathoner": { bandColor: "#34d399", bandGradient: "#10b981" },
  "The Explorer": { bandColor: "#fbbf24", bandGradient: "#d97706" },
  "The Pathfinder": { bandColor: "#67e8f9", bandGradient: "#0891b2" },
  "The Finisher": { bandColor: "#fca5a5", bandGradient: "#ef4444" },
  "The Night Shift": { bandColor: "#fef08a", bandGradient: "#ca8a04" },
  "The Steward": { bandColor: "#a5f3fc", bandGradient: "#0e7490" },
};

function archetypeStyle(archetype: string): ArchetypeStyle {
  return (
    ARCHETYPE_STYLES[archetype] ?? {
      bandColor: "#ffcf66",
      bandGradient: "#ff8a3d",
    }
  );
}

export function deriveArchetype(summary: ActivitySummary, year: number): ShipCard {
  void year;
  const byEventsPerActiveDay = summary.totalEvents / Math.max(summary.activeDays, 1);
  const hasCollaborators = summary.collaborators.length >= 2;
  const hasManyLanguages = summary.languages.length >= 4;
  const marathonerStreak = summary.longestStreak >= 14;
  const exploration = summary.topRepositories.length >= 3 && byEventsPerActiveDay < 3;
  const repositoriesStarted = summary.topRepositories.length >= 4;
  const establishedRepos =
    summary.topRepositories.length >= 1 &&
    summary.totalEvents / Math.max(summary.activeDays, 1) > 5;
  const lateActivity = summary.totalEvents > 0 && summary.activeDays > 0;

  let archetype = "The Builder";
  let title = "Deep focus, steady output.";
  let statement = "You put attention where it mattered and kept the work moving.";

  if (hasCollaborators) {
    archetype = "The Collaborator";
    title = "Better work, together.";
    statement = `You built alongside ${summary.collaborators.length} collaborators this year.`;
  } else if (hasManyLanguages && marathonerStreak) {
    archetype = "The Polymath";
    title = "Range became your advantage.";
    statement = "You moved across languages and ideas without losing the thread.";
  } else if (marathonerStreak) {
    archetype = "The Marathoner";
    title = "Momentum you built yourself.";
    statement = `Your longest run lasted ${summary.longestStreak} days.`;
  } else if (repositoriesStarted && exploration) {
    archetype = "The Pathfinder";
    title = "First steps into new territory.";
    statement = "You began several projects and followed them as far as the signal took you.";
  } else if (establishedRepos && exploration) {
    archetype = "The Finisher";
    title = "Progress on the things that matter.";
    statement = "You returned to the same projects and kept them moving.";
  } else if (exploration) {
    archetype = "The Explorer";
    title = "Curiosity left a trail.";
    statement = "You sampled widely and followed the interesting signals.";
  } else if (lateActivity) {
    archetype = "The Steward";
    title = "Keeping the work alive.";
    statement = "You tended to existing work through the year.";
  } else if (summary.totalEvents > 0) {
    archetype = "The Night Shift";
    title = "Building when others signed off.";
    statement = "Your signal kept glowing through quiet hours.";
  }

  return { cardCode: "", archetype, title, statement };
}

const escape = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderShipCard(recap: RecapPayload): CardRender {
  const archetype = deriveArchetype(recap.summary, recap.year);
  const title = archetype.title;
  const cardCode = makeCardCode(recap);
  const style = archetypeStyle(archetype.archetype);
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
      <stop offset="0" stop-color="${style.bandColor}" stop-opacity="0.8"/>
      <stop offset="1" stop-color="${style.bandGradient}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="band" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${style.bandColor}"/>
      <stop offset="1" stop-color="${style.bandGradient}"/>
    </linearGradient>
  </defs>
  <rect width="1000" height="620" rx="28" fill="url(#bg)"/>
  <rect width="1000" height="620" rx="28" fill="url(#glow)"/>
  <rect x="64" y="160" width="872" height="6" rx="3" fill="url(#band)" opacity="0.35"/>
  <text x="64" y="96" class="brand">SHIPLIGHT ${recap.year}</text>
  <text x="64" y="188" class="archetype">${escape(title)}</text>
  <text x="64" y="248" class="handle">@${escape(recap.githubLogin)}</text>
  ${factLines}
  <text x="64" y="580" class="code">${escape(cardCode)}</text>
  <style>
    .brand { fill: ${style.bandColor}; font: 700 24px Arial, sans-serif; letter-spacing: 0.18em; }
    .archetype { fill: #ffffff; font: 400 58px Georgia, serif; }
    .handle { fill: rgba(255,255,255,0.68); font: 400 26px Arial, sans-serif; }
    .fact { fill: rgba(255,255,255,0.82); font: 400 24px Arial, sans-serif; }
    .code { fill: rgba(255,255,255,0.55); font: 700 20px ui-monospace, monospace; letter-spacing: 0.1em; }
  </style>
</svg>`;
  return { svg, cardCode, archetype: archetype.archetype, title };
}
