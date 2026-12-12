import type { ActivityEvent, IngestedProfile, IngestionState } from "@shared/recap";

/**
 * Persistence contract for ingestion. The SQL implementation (backed by
 * Netlify Database) will implement the same interface; the in-memory version
 * is used for tests and local development.
 *
 * Idempotency guarantee: upsertEvents must dedupe on (source, externalId),
 * matching the unique constraint in the database migration.
 */
export interface IngestionRepository {
  upsertProfile(profile: IngestedProfile): Promise<IngestedProfile>;
  upsertEvents(login: string, events: ActivityEvent[]): Promise<number>;
  countEvents(login: string, year: number): Promise<number>;
  getState(login: string, year: number): Promise<IngestionState | null>;
  saveState(state: IngestionState): Promise<void>;
}

function stateKey(state: IngestionState): string {
  return `${state.login}:${state.year}`;
}

export class InMemoryIngestionRepository implements IngestionRepository {
  private readonly profiles = new Map<string, IngestedProfile>();
  private readonly events = new Map<string, Map<string, ActivityEvent>>();
  private readonly states = new Map<string, IngestionState>();

  async upsertProfile(profile: IngestedProfile): Promise<IngestedProfile> {
    const key = profile.login.toLowerCase();
    const existing = this.profiles.get(key);
    const merged: IngestedProfile = { ...existing, ...profile, login: key };
    this.profiles.set(key, merged);
    return merged;
  }

  async upsertEvents(login: string, events: ActivityEvent[]): Promise<number> {
    const key = login.toLowerCase();
    const bucket = this.events.get(key) ?? new Map<string, ActivityEvent>();
    let inserted = 0;
    for (const event of events) {
      const eventKey = `${event.source}:${event.externalId}`;
      if (!bucket.has(eventKey)) inserted += 1;
      bucket.set(eventKey, event);
    }
    this.events.set(key, bucket);
    return inserted;
  }

  async countEvents(login: string, year: number): Promise<number> {
    const bucket = this.events.get(login.toLowerCase());
    if (!bucket) return 0;
    let count = 0;
    for (const event of bucket.values()) {
      if (new Date(event.occurredAt).getUTCFullYear() === year) count += 1;
    }
    return count;
  }

  async getState(login: string, year: number): Promise<IngestionState | null> {
    return this.states.get(`${login.toLowerCase()}:${year}`) ?? null;
  }

  async saveState(state: IngestionState): Promise<void> {
    this.states.set(stateKey(state), { ...state, login: state.login.toLowerCase() });
  }

  /** Test/utility access to the normalized events for one profile-year. */
  async listEvents(login: string, year: number): Promise<ActivityEvent[]> {
    const bucket = this.events.get(login.toLowerCase());
    if (!bucket) return [];
    return [...bucket.values()].filter(
      (event) => new Date(event.occurredAt).getUTCFullYear() === year,
    );
  }
}
