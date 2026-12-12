import type { ActivityEvent, ActivitySummary, StoryBeat } from "@shared/recap";

const dayKey = (event: ActivityEvent): string => event.occurredAt.slice(0, 10);

/**
 * Calculate every displayed statistic deterministically from typed events.
 * No network, no randomness, no model involvement.
 */
export function analyzeEvents(events: ActivityEvent[]): ActivitySummary {
  const sorted = [...events].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  const days = new Set(sorted.map(dayKey));
  const months = new Set(sorted.map((event) => event.occurredAt.slice(0, 7)));

  const dayList = [...days].sort();
  let longestStreak = 0;
  let currentRun = 0;
  let previous: number | null = null;
  for (const day of dayList) {
    const timestamp = Date.parse(`${day}T00:00:00Z`);
    currentRun = previous !== null && timestamp - previous === 86_400_000 ? currentRun + 1 : 1;
    longestStreak = Math.max(longestStreak, currentRun);
    previous = timestamp;
  }
  const today = new Date().toISOString().slice(0, 10);
  const lastDay = dayList.at(-1) ?? null;
  let currentStreak = 0;
  if (lastDay) {
    let cursor = Date.parse(`${lastDay}T00:00:00Z`);
    const todayStamp = Date.parse(`${today}T00:00:00Z`);
    if (todayStamp - cursor <= 86_400_000 * 2) {
      currentStreak = 1;
      for (let index = dayList.length - 2; index >= 0; index -= 1) {
        const previousStamp = Date.parse(`${dayList[index]}T00:00:00Z`);
        if (cursor - previousStamp === 86_400_000) {
          currentStreak += 1;
          cursor = previousStamp;
        } else break;
      }
    }
  }

  const byDay = new Map<string, number>();
  for (const event of sorted) byDay.set(dayKey(event), (byDay.get(dayKey(event)) ?? 0) + 1);
  const peakDay =
    [...byDay.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;

  const repoCounts = new Map<string, number>();
  const languageCounts = new Map<string, number>();
  const collaborators = new Set<string>();
  for (const event of sorted) {
    if (event.repoName) repoCounts.set(event.repoName, (repoCounts.get(event.repoName) ?? 0) + 1);
    for (const name of event.collaborators) collaborators.add(name);
    const language = event.metadata.language;
    if (typeof language === "string" && language.length > 0) {
      languageCounts.set(language, (languageCounts.get(language) ?? 0) + 1);
    }
  }
  const languageTotal = [...languageCounts.values()].reduce((sum, count) => sum + count, 0);
  const languages = [...languageCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({
      name,
      percentage: languageTotal > 0 ? Math.round((count / languageTotal) * 1000) / 10 : 0,
    }));

  return {
    totalEvents: sorted.length,
    activeDays: days.size,
    currentStreak,
    longestStreak,
    peakDay,
    activeMonths: months.size,
    topRepositories: [...repoCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5)
      .map(([name]) => name),
    languages,
    collaborators: [...collaborators].sort(),
  };
}

/** Honest zero-state for sparse profiles. */
export function fallbackBeats(summary: ActivitySummary, login: string, year: number): StoryBeat[] {
  const first = summary.totalEvents > 0 ? "The First Spark" : "A Quiet Signal";
  const beats: StoryBeat[] = [
    {
      chapter: first,
      title: summary.totalEvents > 0 ? `Where ${year} began` : "No public signal yet",
      body:
        summary.totalEvents > 0
          ? `${summary.totalEvents} verified public events in ${year}.`
          : `${login} has no public GitHub activity recorded for ${year}.`,
      facts: { totalEvents: summary.totalEvents },
    },
    {
      chapter: "Your Rhythm",
      title: `${summary.activeDays} active days`,
      body:
        summary.activeDays > 0
          ? `Longest streak: ${summary.longestStreak} days. Peak day: ${summary.peakDay}.`
          : "There is no rhythm to measure yet.",
      facts: { activeDays: summary.activeDays, longestStreak: summary.longestStreak },
    },
  ];
  if (summary.topRepositories.length > 0) {
    beats.push({
      chapter: "The Work That Stayed",
      title: summary.topRepositories[0],
      body: `Most active repository: ${summary.topRepositories[0]}.`,
      facts: { topRepositories: summary.topRepositories.join(", ") },
    });
  }
  return beats;
}
