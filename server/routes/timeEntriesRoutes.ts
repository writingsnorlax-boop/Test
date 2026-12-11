/**
 * ============================================================================
 * FEATURE: Time Entries REST API Router (`server/routes/timeEntriesRoutes.ts`)
 * ============================================================================
 * What this feature is about:
 * Provides Express HTTP routes under `/api/entries` for reading, creating,
 * updating, and deleting daily time log entries stored in SQLite. Performs
 * strict request validation so malformed dates, blank tasks, or 0-minute
 * durations are rejected with clear 400 Bad Request errors.
 *
 * Different Use Cases:
 * 1. `GET /api/entries?date=YYYY-MM-DD`: Fetches all sessions for the chosen
 *    day so the Analytics panel and Session Log reflect persistent state.
 * 2. `POST /api/entries`: Saves completed Focus Timer sessions (`source: 'timer'`)
 *    and Manual Quick-Log entries (`source: 'manual'`) after validating that
 *    `durationMinutes` is at least 1.
 * 3. `PATCH /api/entries/:id`: Updates an existing entry's task description,
 *    category, timestamps, or duration.
 * 4. `DELETE /api/entries/:id`: Removes a mistakenly logged entry from SQLite.
 * ============================================================================
 */

import { Router, type Request, type Response } from 'express';
import { APP_CONFIG } from '../../config.ts';
import { timeLogDb } from '../database.ts';
import type { EntrySource } from '../../src/types/timeLog.ts';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoTimestamp(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) {
    return false;
  }
  const timestamp = Date.parse(value);
  return !Number.isNaN(timestamp);
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createTimeEntriesRouter(): Router {
  const router = Router();

  router.get('/entries/range', (req: Request, res: Response) => {
    const start = typeof req.query.start === 'string' ? req.query.start : '';
    const end = typeof req.query.end === 'string' ? req.query.end : '';

    if (!DATE_PATTERN.test(start) || !DATE_PATTERN.test(end)) {
      res.status(400).json({ error: 'Valid start and end dates (YYYY-MM-DD) are required.' });
      return;
    }

    if (start > end) {
      res.status(400).json({ error: 'Start date must be on or before end date.' });
      return;
    }

    try {
      const entries = timeLogDb.getEntriesByDateRange(start, end);
      res.json({ start, end, entries });
    } catch (error) {
      console.error('Failed to query time entries range:', error);
      res.status(500).json({ error: 'Failed to load weekly time entries.' });
    }
  });

  router.get('/entries', (req: Request, res: Response) => {
    const rawDate = typeof req.query.date === 'string' ? req.query.date : getTodayDateString();
    if (!DATE_PATTERN.test(rawDate)) {
      res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD.' });
      return;
    }

    try {
      const entries = timeLogDb.getEntriesByDate(rawDate);
      res.json({ date: rawDate, entries });
    } catch (error) {
      console.error('Failed to query time entries:', error);
      res.status(500).json({ error: 'Failed to load time entries.' });
    }
  });

  router.post('/entries', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Request body is required.' });
      return;
    }

    const entryDate = typeof body.entryDate === 'string' ? body.entryDate.trim() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const taskName = typeof body.taskName === 'string' ? body.taskName.trim() : '';
    const startTime = body.startTime;
    const endTime = body.endTime;
    const durationMinutes = Number(body.durationMinutes);
    const source: EntrySource = body.source === 'timer' ? 'timer' : 'manual';

    if (!DATE_PATTERN.test(entryDate)) {
      res.status(400).json({ error: 'A valid date (YYYY-MM-DD) is required.' });
      return;
    }

    if (!category) {
      res.status(400).json({ error: 'Category is required.' });
      return;
    }

    if (!taskName) {
      res.status(400).json({ error: 'Task description is required.' });
      return;
    }

    if (taskName.length > APP_CONFIG.validation.maxTaskLength) {
      res.status(400).json({
        error: `Task description cannot exceed ${APP_CONFIG.validation.maxTaskLength} characters.`,
      });
      return;
    }

    if (
      !Number.isInteger(durationMinutes) ||
      durationMinutes < APP_CONFIG.validation.minDurationMinutes ||
      durationMinutes > APP_CONFIG.validation.maxDurationMinutes
    ) {
      res.status(400).json({
        error: `Duration must be a whole number between ${APP_CONFIG.validation.minDurationMinutes} and ${APP_CONFIG.validation.maxDurationMinutes} minutes.`,
      });
      return;
    }

    if (!isValidIsoTimestamp(startTime) || !isValidIsoTimestamp(endTime)) {
      res.status(400).json({ error: 'Valid startTime and endTime ISO timestamps are required.' });
      return;
    }

    try {
      const created = timeLogDb.createEntry({
        entryDate,
        category,
        taskName,
        startTime,
        endTime,
        durationMinutes,
        source,
      });
      res.status(201).json({ entry: created });
    } catch (error) {
      console.error('Failed to create time entry:', error);
      res.status(500).json({ error: 'Failed to save time entry.' });
    }
  });

  router.patch('/entries/:id', (req: Request, res: Response) => {
    const id = req.params.id;
    const body = req.body as Record<string, unknown> | undefined;
    if (!id || !body || typeof body !== 'object') {
      res.status(400).json({ error: 'Valid entry ID and update payload are required.' });
      return;
    }

    const updates: {
      category?: string;
      taskName?: string;
      startTime?: string;
      endTime?: string;
      durationMinutes?: number;
    } = {};

    if (body.category !== undefined) {
      if (typeof body.category !== 'string' || !body.category.trim()) {
        res.status(400).json({ error: 'Category must be a non-empty string.' });
        return;
      }
      updates.category = body.category.trim();
    }

    if (body.taskName !== undefined) {
      if (typeof body.taskName !== 'string' || !body.taskName.trim()) {
        res.status(400).json({ error: 'Task description must be a non-empty string.' });
        return;
      }
      if (body.taskName.trim().length > APP_CONFIG.validation.maxTaskLength) {
        res.status(400).json({
          error: `Task description cannot exceed ${APP_CONFIG.validation.maxTaskLength} characters.`,
        });
        return;
      }
      updates.taskName = body.taskName.trim();
    }

    if (body.durationMinutes !== undefined) {
      const parsedDuration = Number(body.durationMinutes);
      if (
        !Number.isInteger(parsedDuration) ||
        parsedDuration < APP_CONFIG.validation.minDurationMinutes ||
        parsedDuration > APP_CONFIG.validation.maxDurationMinutes
      ) {
        res.status(400).json({
          error: `Duration must be between ${APP_CONFIG.validation.minDurationMinutes} and ${APP_CONFIG.validation.maxDurationMinutes} minutes.`,
        });
        return;
      }
      updates.durationMinutes = parsedDuration;
    }

    if (body.startTime !== undefined) {
      if (!isValidIsoTimestamp(body.startTime)) {
        res.status(400).json({ error: 'Invalid startTime timestamp.' });
        return;
      }
      updates.startTime = body.startTime;
    }

    if (body.endTime !== undefined) {
      if (!isValidIsoTimestamp(body.endTime)) {
        res.status(400).json({ error: 'Invalid endTime timestamp.' });
        return;
      }
      updates.endTime = body.endTime;
    }

    try {
      const updated = timeLogDb.updateEntry(id, updates);
      if (!updated) {
        res.status(404).json({ error: 'Time entry not found.' });
        return;
      }
      res.json({ entry: updated });
    } catch (error) {
      console.error('Failed to update time entry:', error);
      res.status(500).json({ error: 'Failed to update time entry.' });
    }
  });

  router.delete('/entries/:id', (req: Request, res: Response) => {
    const id = req.params.id;
    if (!id) {
      res.status(400).json({ error: 'Entry ID is required.' });
      return;
    }

    try {
      const deleted = timeLogDb.deleteEntry(id);
      if (!deleted) {
        res.status(404).json({ error: 'Time entry not found.' });
        return;
      }
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Failed to delete time entry:', error);
      res.status(500).json({ error: 'Failed to delete time entry.' });
    }
  });

  return router;
}
