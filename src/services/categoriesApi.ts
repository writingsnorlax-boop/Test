/**
 * ============================================================================
 * FEATURE: Categories & Targets REST Client (`src/services/categoriesApi.ts`)
 * ============================================================================
 * What this feature is about:
 * Handles all frontend HTTP requests to `/api/categories` for loading,
 * creating, editing, and deleting user-managed categories and their daily
 * target hours (such as Sleep and Workout targets) stored in SQLite.
 *
 * Different Use Cases:
 * 1. Initial Workspace Load: Fetches all categories so dropdowns, charts,
 *    and target progress bars stay synchronized with SQLite.
 * 2. Custom Category Creation & Editing: Persists new categories, color
 *    swatches, renames (propagating to historical entries), and target hours.
 * ============================================================================
 */

import { APP_CONFIG } from '../../config.ts';
import type {
  CategoryItem,
  CreateCategoryInput,
  UpdateCategoryInput,
} from '../types/timeLog.ts';

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(payload.error || `Request failed with status ${response.status}`);
  }
  return payload;
}

export async function fetchCategories(): Promise<CategoryItem[]> {
  const response = await fetch(`${APP_CONFIG.apiBasePath}/categories`);
  const data = await parseJsonResponse<{ categories: CategoryItem[] }>(response);
  return data.categories;
}

export async function createCategory(
  input: CreateCategoryInput,
): Promise<CategoryItem> {
  const response = await fetch(`${APP_CONFIG.apiBasePath}/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await parseJsonResponse<{ category: CategoryItem }>(response);
  return data.category;
}

export async function updateCategory(
  id: string,
  updates: UpdateCategoryInput,
): Promise<CategoryItem> {
  const response = await fetch(
    `${APP_CONFIG.apiBasePath}/categories/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    },
  );
  const data = await parseJsonResponse<{ category: CategoryItem }>(response);
  return data.category;
}

export async function deleteCategory(id: string): Promise<void> {
  const response = await fetch(
    `${APP_CONFIG.apiBasePath}/categories/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
  );
  await parseJsonResponse<{ deleted: boolean }>(response);
}
