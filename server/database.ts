/**
 * ============================================================================
 * FEATURE: SQLite Persistence Layer (`server/database.ts`)
 * ============================================================================
 * What this feature is about:
 * Initializes and manages the local SQLite database using `better-sqlite3`.
 * Maintains both the `time_entries` relational table (with `CHECK(duration_minutes >= 1)`)
 * and the `categories` table (seeded with default categories including Sleep
 * and Workout target hours) and exposes parameterized CRUD operations.
 *
 * Different Use Cases:
 * 1. Daily & Weekly Log Retrieval: Queries logged sessions for a single date
 *    (`YYYY-MM-DD`) or across a 7-day date range (`BETWEEN start AND end`).
 * 2. Custom Category & Target Management: Supports adding custom categories,
 *    editing names (transactionally renaming linked entries in `time_entries`),
 *    updating colors, and setting/clearing daily target hours (e.g., Sleep
 *    8h, Workout 1h).
 * 3. Session Creation, Editing & Deletion: Persists Focus Timer and Manual
 *    Quick-Log entries safely using prepared statements.
 * ============================================================================
 */

import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORIES, getServerRuntimeConfig } from '../config.ts';
import type {
  CategoryItem,
  CreateCategoryInput,
  CreateTimeEntryInput,
  TimeEntry,
  UpdateCategoryInput,
  UpdateTimeEntryInput,
} from '../src/types/timeLog.ts';

interface TimeEntryRow {
  id: string;
  entry_date: string;
  category: string;
  task_name: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  source: 'timer' | 'manual';
  created_at: string;
}

interface CategoryRow {
  id: string;
  name: string;
  description: string;
  light_color: string;
  dark_color: string;
  target_hours: number | null;
  is_default: number;
  sort_order: number;
}

function mapRowToTimeEntry(row: TimeEntryRow): TimeEntry {
  return {
    id: row.id,
    entryDate: row.entry_date,
    category: row.category,
    taskName: row.task_name,
    startTime: row.start_time,
    endTime: row.end_time,
    durationMinutes: row.duration_minutes,
    source: row.source,
    createdAt: row.created_at,
  };
}

function mapRowToCategory(row: CategoryRow): CategoryItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    lightColor: row.light_color,
    darkColor: row.dark_color,
    targetHours: row.target_hours,
    isDefault: row.is_default === 1,
    sortOrder: row.sort_order,
  };
}

class TimeLogDatabase {
  private db: Database.Database;

  constructor(dbFilePath: string) {
    const resolvedPath = path.resolve(dbFilePath);
    const parentDir = path.dirname(resolvedPath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }

    this.db = new Database(resolvedPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.initializeSchema();
    this.seedDefaultCategories();
  }

  private initializeSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS time_entries (
        id TEXT PRIMARY KEY,
        entry_date TEXT NOT NULL,
        category TEXT NOT NULL,
        task_name TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        duration_minutes INTEGER NOT NULL CHECK(duration_minutes >= 1),
        source TEXT NOT NULL CHECK(source IN ('timer', 'manual')),
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_time_entries_date
        ON time_entries (entry_date, start_time);

      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE COLLATE NOCASE,
        description TEXT NOT NULL DEFAULT '',
        light_color TEXT NOT NULL,
        dark_color TEXT NOT NULL,
        target_hours REAL,
        is_default INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0
      );
    `);
  }

  private seedDefaultCategories(): void {
    const countRow = this.db
      .prepare<[], { total: number }>('SELECT COUNT(*) as total FROM categories')
      .get();

    if (countRow && countRow.total > 0) {
      return;
    }

    const insertStmt = this.db.prepare(`
      INSERT OR IGNORE INTO categories (
        id,
        name,
        description,
        light_color,
        dark_color,
        target_hours,
        is_default,
        sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `);

    const seedTransaction = this.db.transaction(() => {
      CATEGORIES.forEach((cat, index) => {
        insertStmt.run(
          cat.id,
          cat.label,
          cat.description,
          cat.lightColor,
          cat.darkColor,
          cat.defaultTargetHours,
          index,
        );
      });
    });

    seedTransaction();
  }

  public getCategories(): CategoryItem[] {
    const stmt = this.db.prepare<[], CategoryRow>(`
      SELECT
        id,
        name,
        description,
        light_color,
        dark_color,
        target_hours,
        is_default,
        sort_order
      FROM categories
      ORDER BY sort_order ASC, name ASC
    `);
    return stmt.all().map(mapRowToCategory);
  }

  public getCategoryById(id: string): CategoryItem | null {
    const stmt = this.db.prepare<[string], CategoryRow>(`
      SELECT
        id,
        name,
        description,
        light_color,
        dark_color,
        target_hours,
        is_default,
        sort_order
      FROM categories
      WHERE id = ?
    `);
    const row = stmt.get(id);
    return row ? mapRowToCategory(row) : null;
  }

  public getCategoryByName(name: string): CategoryItem | null {
    const stmt = this.db.prepare<[string], CategoryRow>(`
      SELECT
        id,
        name,
        description,
        light_color,
        dark_color,
        target_hours,
        is_default,
        sort_order
      FROM categories
      WHERE name = ? COLLATE NOCASE
    `);
    const row = stmt.get(name);
    return row ? mapRowToCategory(row) : null;
  }

  public createCategory(input: CreateCategoryInput): CategoryItem {
    const id = crypto.randomUUID();
    const maxOrderRow = this.db
      .prepare<[], { maxOrder: number | null }>('SELECT MAX(sort_order) as maxOrder FROM categories')
      .get();
    const nextSortOrder = (maxOrderRow?.maxOrder ?? 0) + 1;

    const stmt = this.db.prepare(`
      INSERT INTO categories (
        id,
        name,
        description,
        light_color,
        dark_color,
        target_hours,
        is_default,
        sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    `);

    stmt.run(
      id,
      input.name,
      input.description ?? '',
      input.lightColor,
      input.darkColor,
      input.targetHours ?? null,
      nextSortOrder,
    );

    return {
      id,
      name: input.name,
      description: input.description ?? '',
      lightColor: input.lightColor,
      darkColor: input.darkColor,
      targetHours: input.targetHours ?? null,
      isDefault: false,
      sortOrder: nextSortOrder,
    };
  }

  public updateCategory(id: string, updates: UpdateCategoryInput): CategoryItem | null {
    const existing = this.getCategoryById(id);
    if (!existing) {
      return null;
    }

    const nextName = updates.name ?? existing.name;
    const nextDescription = updates.description ?? existing.description;
    const nextLightColor = updates.lightColor ?? existing.lightColor;
    const nextDarkColor = updates.darkColor ?? existing.darkColor;
    const nextTargetHours =
      updates.targetHours !== undefined ? updates.targetHours : existing.targetHours;

    const updateTransaction = this.db.transaction(() => {
      const stmt = this.db.prepare(`
        UPDATE categories
        SET
          name = ?,
          description = ?,
          light_color = ?,
          dark_color = ?,
          target_hours = ?
        WHERE id = ?
      `);
      stmt.run(
        nextName,
        nextDescription,
        nextLightColor,
        nextDarkColor,
        nextTargetHours,
        id,
      );

      // Keep existing historical time entries synchronized when a category is renamed
      if (nextName !== existing.name) {
        this.db
          .prepare('UPDATE time_entries SET category = ? WHERE category = ?')
          .run(nextName, existing.name);
      }
    });

    updateTransaction();
    return this.getCategoryById(id);
  }

  public deleteCategory(id: string): { deleted: boolean; reason?: string } {
    const existing = this.getCategoryById(id);
    if (!existing) {
      return { deleted: false, reason: 'not_found' };
    }
    if (existing.isDefault) {
      return { deleted: false, reason: 'is_default' };
    }

    const usageRow = this.db
      .prepare<[string], { total: number }>(
        'SELECT COUNT(*) as total FROM time_entries WHERE category = ?',
      )
      .get(existing.name);

    if (usageRow && usageRow.total > 0) {
      return { deleted: false, reason: 'in_use' };
    }

    const result = this.db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    return { deleted: result.changes > 0 };
  }

  public getEntriesByDate(entryDate: string): TimeEntry[] {
    const stmt = this.db.prepare<[string], TimeEntryRow>(`
      SELECT
        id,
        entry_date,
        category,
        task_name,
        start_time,
        end_time,
        duration_minutes,
        source,
        created_at
      FROM time_entries
      WHERE entry_date = ?
      ORDER BY start_time ASC, created_at ASC
    `);
    return stmt.all(entryDate).map(mapRowToTimeEntry);
  }

  public getEntriesByDateRange(startDate: string, endDate: string): TimeEntry[] {
    const stmt = this.db.prepare<[string, string], TimeEntryRow>(`
      SELECT
        id,
        entry_date,
        category,
        task_name,
        start_time,
        end_time,
        duration_minutes,
        source,
        created_at
      FROM time_entries
      WHERE entry_date BETWEEN ? AND ?
      ORDER BY entry_date ASC, start_time ASC, created_at ASC
    `);
    return stmt.all(startDate, endDate).map(mapRowToTimeEntry);
  }

  public getEntryById(id: string): TimeEntry | null {
    const stmt = this.db.prepare<[string], TimeEntryRow>(`
      SELECT
        id,
        entry_date,
        category,
        task_name,
        start_time,
        end_time,
        duration_minutes,
        source,
        created_at
      FROM time_entries
      WHERE id = ?
    `);
    const row = stmt.get(id);
    return row ? mapRowToTimeEntry(row) : null;
  }

  public createEntry(input: CreateTimeEntryInput): TimeEntry {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    const stmt = this.db.prepare(`
      INSERT INTO time_entries (
        id,
        entry_date,
        category,
        task_name,
        start_time,
        end_time,
        duration_minutes,
        source,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      input.entryDate,
      input.category,
      input.taskName,
      input.startTime,
      input.endTime,
      input.durationMinutes,
      input.source,
      createdAt,
    );

    return {
      id,
      entryDate: input.entryDate,
      category: input.category,
      taskName: input.taskName,
      startTime: input.startTime,
      endTime: input.endTime,
      durationMinutes: input.durationMinutes,
      source: input.source,
      createdAt,
    };
  }

  public updateEntry(id: string, updates: UpdateTimeEntryInput): TimeEntry | null {
    const existing = this.getEntryById(id);
    if (!existing) {
      return null;
    }

    const nextCategory = updates.category ?? existing.category;
    const nextTaskName = updates.taskName ?? existing.taskName;
    const nextStartTime = updates.startTime ?? existing.startTime;
    const nextEndTime = updates.endTime ?? existing.endTime;
    const nextDuration = updates.durationMinutes ?? existing.durationMinutes;

    const stmt = this.db.prepare(`
      UPDATE time_entries
      SET
        category = ?,
        task_name = ?,
        start_time = ?,
        end_time = ?,
        duration_minutes = ?
      WHERE id = ?
    `);

    stmt.run(
      nextCategory,
      nextTaskName,
      nextStartTime,
      nextEndTime,
      nextDuration,
      id,
    );

    return this.getEntryById(id);
  }

  public deleteEntry(id: string): boolean {
    const stmt = this.db.prepare('DELETE FROM time_entries WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }
}

const runtimeConfig = getServerRuntimeConfig();
export const timeLogDb = new TimeLogDatabase(runtimeConfig.sqliteDbPath);
