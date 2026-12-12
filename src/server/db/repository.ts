import { getDatabase } from "@netlify/database";
import type {
  ActivitySummary,
  RecapErrorCode,
  RecapPayload,
  RecapStatus,
  StoryBeat,
} from "@shared/recap";
import { randomUUID } from "node:crypto";

export interface RecapRecord {
  recapId: string;
  login: string;
  year: number;
  status: RecapStatus;
  summary: ActivitySummary;
  headline: string | null;
  narrative: string | null;
  beats: StoryBeat[];
  shareSlug: string;
  errorCode: RecapErrorCode | null;
  createdAt: string;
  completedAt: string | null;
}

export interface RecapRepository {
  find(login: string, year: number): Promise<RecapRecord | null>;
  getBySlug(slug: string): Promise<RecapRecord | null>;
  create(input: { login: string; year: number }): Promise<RecapRecord>;
  saveGenerated(record: RecapRecord): Promise<RecapRecord>;
  markFailed(recapId: string, code: RecapErrorCode): Promise<void>;
}

export function makeShareSlug(recapId: string): string {
  return recapId.replace(/-/g, "").slice(0, 12);
}

export function emptySummary(): ActivitySummary {
  return {
    totalEvents: 0,
    activeDays: 0,
    currentStreak: 0,
    longestStreak: 0,
    peakDay: null,
    activeMonths: 0,
    topRepositories: [],
    languages: [],
    collaborators: [],
  };
}

export function toRecapPayload(record: RecapRecord): RecapPayload {
  return {
    recapId: record.recapId,
    shareSlug: record.shareSlug,
    githubLogin: record.login,
    year: record.year,
    status: record.status,
    headline: record.headline,
    narrative: record.narrative,
    summary: record.summary,
    beats: record.beats,
    error: record.errorCode
      ? { code: record.errorCode, message: "Recap generation failed.", retryable: true }
      : null,
  };
}

export class InMemoryRecapRepository implements RecapRepository {
  private readonly records = new Map<string, RecapRecord>();

  async find(login: string, year: number): Promise<RecapRecord | null> {
    return this.records.get(`${login.toLowerCase()}:${year}`) ?? null;
  }

  async getBySlug(slug: string): Promise<RecapRecord | null> {
    return [...this.records.values()].find((record) => record.shareSlug === slug) ?? null;
  }

  async create(input: { login: string; year: number }): Promise<RecapRecord> {
    const login = input.login.toLowerCase();
    const recapId = randomUUID();
    const record: RecapRecord = {
      recapId,
      login,
      year: input.year,
      status: "processing",
      summary: emptySummary(),
      headline: null,
      narrative: null,
      beats: [],
      shareSlug: makeShareSlug(recapId),
      errorCode: null,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    this.records.set(`${login}:${input.year}`, record);
    return record;
  }

  async saveGenerated(record: RecapRecord): Promise<RecapRecord> {
    this.records.set(`${record.login}:${record.year}`, record);
    return record;
  }

  async markFailed(recapId: string, code: RecapErrorCode): Promise<void> {
    for (const record of this.records.values()) {
      if (record.recapId === recapId) {
        record.status = "failed";
        record.errorCode = code;
      }
    }
  }
}

interface RecapRow {
  id: string;
  year: number;
  status: string;
  summary: ActivitySummary;
  headline: string | null;
  narrative: string | null;
  share_slug: string;
  error_code: string | null;
  created_at: string | Date;
  completed_at: string | Date | null;
  github_login: string;
}

const iso = (value: string | Date | null): string | null =>
  value === null
    ? null
    : value instanceof Date
      ? value.toISOString()
      : new Date(value).toISOString();

export class PostgresRecapRepository implements RecapRepository {
  private readonly db: ReturnType<typeof getDatabase>;

  constructor() {
    this.db = getDatabase();
  }

  private mapRow(row: RecapRow): RecapRecord {
    return {
      recapId: row.id,
      login: row.github_login,
      year: row.year,
      status: (row.status as RecapStatus) ?? "failed",
      summary: { ...emptySummary(), ...row.summary },
      headline: row.headline,
      narrative: row.narrative,
      beats: [],
      shareSlug: row.share_slug,
      errorCode: (row.error_code as RecapErrorCode | null) ?? null,
      createdAt: iso(row.created_at) ?? new Date().toISOString(),
      completedAt: iso(row.completed_at),
    };
  }

  async find(login: string, year: number): Promise<RecapRecord | null> {
    const rows = await this.db.sql<RecapRow>`
      select r.id, r.year, r.status, r.summary, r.headline, r.narrative, r.share_slug,
             r.error_code, r.created_at, r.completed_at, p.github_login
      from recaps r join profiles p on p.id = r.profile_id
      where p.github_login = ${login.toLowerCase()} and r.year = ${year}
      limit 1`;
    return rows.length > 0 ? this.mapRow(rows[0]) : null;
  }

  async getBySlug(slug: string): Promise<RecapRecord | null> {
    const rows = await this.db.sql<RecapRow>`
      select r.id, r.year, r.status, r.summary, r.headline, r.narrative, r.share_slug,
             r.error_code, r.created_at, r.completed_at, p.github_login
      from recaps r join profiles p on p.id = r.profile_id
      where r.share_slug = ${slug}
      limit 1`;
    if (rows.length === 0) return null;
    const record = this.mapRow(rows[0]);
    record.beats = await this.db.sql<StoryBeat>`
      select chapter, title, body, facts from story_beats
      where recap_id = ${record.recapId} order by display_order asc`;
    return record;
  }

  async create(input: { login: string; year: number }): Promise<RecapRecord> {
    const login = input.login.toLowerCase();
    const profileRows = await this.db.sql<{ id: string }>`
      insert into profiles (github_login) values (${login})
      on conflict (github_login) do update set updated_at = now()
      returning id`;
    const profileId = profileRows[0].id;
    const existing = await this.db.sql<{ id: string; share_slug: string }>`
      select id, share_slug from recaps
      where profile_id = ${profileId} and year = ${input.year} limit 1`;
    if (existing.length > 0) {
      return {
        recapId: existing[0].id,
        login,
        year: input.year,
        status: "processing",
        summary: emptySummary(),
        headline: null,
        narrative: null,
        beats: [],
        shareSlug: existing[0].share_slug,
        errorCode: null,
        createdAt: new Date().toISOString(),
        completedAt: null,
      };
    }
    const recapId = randomUUID();
    const shareSlug = makeShareSlug(recapId);
    await this.db.sql`
      insert into recaps (id, profile_id, year, status, share_slug)
      values (${recapId}, ${profileId}, ${input.year}, 'processing', ${shareSlug})`;
    return {
      recapId,
      login,
      year: input.year,
      status: "processing",
      summary: emptySummary(),
      headline: null,
      narrative: null,
      beats: [],
      shareSlug,
      errorCode: null,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
  }

  async saveGenerated(record: RecapRecord): Promise<RecapRecord> {
    const client = await this.db.pool.connect();
    try {
      await client.query("begin");
      await client.query(
        `update recaps set status = $1, summary = $2, headline = $3, narrative = $4,
         completed_at = now(), error_code = null where id = $5`,
        [
          record.status,
          JSON.stringify(record.summary),
          record.headline,
          record.narrative,
          record.recapId,
        ],
      );
      await client.query("delete from story_beats where recap_id = $1", [record.recapId]);
      for (const [index, beat] of record.beats.entries()) {
        await client.query(
          `insert into story_beats (recap_id, chapter, title, body, facts, display_order)
           values ($1, $2, $3, $4, $5, $6)`,
          [record.recapId, beat.chapter, beat.title, beat.body, JSON.stringify(beat.facts), index],
        );
      }
      await client.query(
        `insert into activity_stats (profile_id, year, metrics, calculation_version)
         select p.id, $1, $2, 2 from profiles p where p.github_login = $3
         on conflict (profile_id, year) do update
           set metrics = excluded.metrics, calculation_version = 2, calculated_at = now()`,
        [record.year, JSON.stringify(record.summary), record.login],
      );
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
    return record;
  }

  async markFailed(recapId: string, code: RecapErrorCode): Promise<void> {
    await this.db.sql`
      update recaps set status = 'failed', error_code = ${code} where id = ${recapId}`;
  }
}

export function getRecapRepository(): RecapRepository {
  return new PostgresRecapRepository();
}
