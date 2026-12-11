/**
 * ============================================================================
 * FEATURE: Categories & Target Hours REST API (`server/routes/categoriesRoutes.ts`)
 * ============================================================================
 * What this feature is about:
 * Provides Express REST endpoints under `/api/categories` for listing, creating,
 * editing, and deleting activity categories and their daily target hours
 * (such as Sleep 8h and Workout 1h) persisted in SQLite.
 *
 * Different Use Cases:
 * 1. `GET /api/categories`: Loads all default and user-created categories with
 *    theme colors and daily target hours.
 * 2. `POST /api/categories`: Creates a new custom category after validating
 *    unique name, hex colors, and optional target hours (0–24h).
 * 3. `PATCH /api/categories/:id`: Edits a category's name (updating linked
 *    sessions atomically), description, color swatch, or daily target hours.
 * 4. `DELETE /api/categories/:id`: Safely removes an unused custom category.
 * ============================================================================
 */

import { Router, type Request, type Response } from 'express';
import { APP_CONFIG } from '../../config.ts';
import { timeLogDb } from '../database.ts';

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

function parseTargetHours(value: unknown): { valid: boolean; value: number | null } {
  if (value === null || value === undefined || value === '') {
    return { valid: true, value: null };
  }
  const num = Number(value);
  if (
    !Number.isFinite(num) ||
    num <= 0 ||
    num > APP_CONFIG.validation.maxTargetHours
  ) {
    return { valid: false, value: null };
  }
  return { valid: true, value: Math.round(num * 100) / 100 };
}

export function createCategoriesRouter(): Router {
  const router = Router();

  router.get('/categories', (_req: Request, res: Response) => {
    try {
      const categories = timeLogDb.getCategories();
      res.json({ categories });
    } catch (error) {
      console.error('Failed to fetch categories:', error);
      res.status(500).json({ error: 'Failed to load categories.' });
    }
  });

  router.post('/categories', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Request body is required.' });
      return;
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const description =
      typeof body.description === 'string' ? body.description.trim() : '';
    const lightColor =
      typeof body.lightColor === 'string' ? body.lightColor.trim() : '#1D4ED8';
    const darkColor =
      typeof body.darkColor === 'string' ? body.darkColor.trim() : '#3B82F6';
    const parsedTarget = parseTargetHours(body.targetHours);

    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    if (name.length > APP_CONFIG.validation.maxCategoryNameLength) {
      res.status(400).json({
        error: `Category name cannot exceed ${APP_CONFIG.validation.maxCategoryNameLength} characters.`,
      });
      return;
    }
    if (name.toLowerCase() === 'all') {
      res.status(400).json({ error: '"All" is reserved for filtering.' });
      return;
    }
    if (timeLogDb.getCategoryByName(name)) {
      res.status(409).json({ error: `Category "${name}" already exists.` });
      return;
    }
    if (!HEX_COLOR_PATTERN.test(lightColor) || !HEX_COLOR_PATTERN.test(darkColor)) {
      res.status(400).json({ error: 'Valid 6-digit hex colors are required.' });
      return;
    }
    if (!parsedTarget.valid) {
      res.status(400).json({
        error: `Target hours must be greater than 0 and at most ${APP_CONFIG.validation.maxTargetHours} hours.`,
      });
      return;
    }

    try {
      const category = timeLogDb.createCategory({
        name,
        description,
        lightColor,
        darkColor,
        targetHours: parsedTarget.value,
      });
      res.status(201).json({ category });
    } catch (error) {
      console.error('Failed to create category:', error);
      res.status(500).json({ error: 'Failed to create category.' });
    }
  });

  router.patch('/categories/:id', (req: Request, res: Response) => {
    const id = req.params.id;
    const body = req.body as Record<string, unknown> | undefined;
    if (!id || !body || typeof body !== 'object') {
      res.status(400).json({ error: 'Valid category ID and payload are required.' });
      return;
    }

    const existing = timeLogDb.getCategoryById(id);
    if (!existing) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }

    const updates: {
      name?: string;
      description?: string;
      lightColor?: string;
      darkColor?: string;
      targetHours?: number | null;
    } = {};

    if (body.name !== undefined) {
      const nextName = typeof body.name === 'string' ? body.name.trim() : '';
      if (!nextName) {
        res.status(400).json({ error: 'Category name cannot be empty.' });
        return;
      }
      if (nextName.length > APP_CONFIG.validation.maxCategoryNameLength) {
        res.status(400).json({
          error: `Category name cannot exceed ${APP_CONFIG.validation.maxCategoryNameLength} characters.`,
        });
        return;
      }
      if (nextName.toLowerCase() === 'all') {
        res.status(400).json({ error: '"All" is reserved for filtering.' });
        return;
      }
      const duplicate = timeLogDb.getCategoryByName(nextName);
      if (duplicate && duplicate.id !== id) {
        res.status(409).json({ error: `Category "${nextName}" already exists.` });
        return;
      }
      updates.name = nextName;
    }

    if (body.description !== undefined) {
      updates.description =
        typeof body.description === 'string' ? body.description.trim() : '';
    }

    if (body.lightColor !== undefined) {
      if (typeof body.lightColor !== 'string' || !HEX_COLOR_PATTERN.test(body.lightColor)) {
        res.status(400).json({ error: 'Invalid lightColor hex value.' });
        return;
      }
      updates.lightColor = body.lightColor;
    }

    if (body.darkColor !== undefined) {
      if (typeof body.darkColor !== 'string' || !HEX_COLOR_PATTERN.test(body.darkColor)) {
        res.status(400).json({ error: 'Invalid darkColor hex value.' });
        return;
      }
      updates.darkColor = body.darkColor;
    }

    if (body.targetHours !== undefined) {
      const parsedTarget = parseTargetHours(body.targetHours);
      if (!parsedTarget.valid) {
        res.status(400).json({
          error: `Target hours must be greater than 0 and at most ${APP_CONFIG.validation.maxTargetHours} hours.`,
        });
        return;
      }
      updates.targetHours = parsedTarget.value;
    }

    try {
      const updated = timeLogDb.updateCategory(id, updates);
      res.json({ category: updated });
    } catch (error) {
      console.error('Failed to update category:', error);
      res.status(500).json({ error: 'Failed to update category.' });
    }
  });

  router.delete('/categories/:id', (req: Request, res: Response) => {
    const id = req.params.id;
    if (!id) {
      res.status(400).json({ error: 'Category ID is required.' });
      return;
    }

    try {
      const outcome = timeLogDb.deleteCategory(id);
      if (!outcome.deleted) {
        if (outcome.reason === 'not_found') {
          res.status(404).json({ error: 'Category not found.' });
          return;
        }
        if (outcome.reason === 'is_default') {
          res.status(400).json({
            error: 'Core categories cannot be deleted, though you can edit them anytime.',
          });
          return;
        }
        if (outcome.reason === 'in_use') {
          res.status(409).json({
            error: 'Cannot delete a category that has logged sessions. Rename it instead.',
          });
          return;
        }
      }
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Failed to delete category:', error);
      res.status(500).json({ error: 'Failed to delete category.' });
    }
  });

  return router;
}
