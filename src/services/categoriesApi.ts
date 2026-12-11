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

import { CATEGORIES } from '../../config.ts';
import type {
  CategoryItem,
  CreateCategoryInput,
  UpdateCategoryInput,
} from '../types/timeLog.ts';
import { readStoredEntries, writeStoredEntries } from './timeLogApi.ts';

const CATEGORIES_STORAGE_KEY = 'daily_time_focus_categories_v1';

function buildDefaultCategories(): CategoryItem[] {
  return CATEGORIES.map((cat, idx) => ({
    id: cat.id,
    name: cat.label,
    description: cat.description,
    lightColor: cat.lightColor,
    darkColor: cat.darkColor,
    targetHours: cat.defaultTargetHours,
    isDefault: true,
    sortOrder: idx,
  }));
}

function readStoredCategories(): CategoryItem[] {
  try {
    const raw = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (!raw) {
      const defaults = buildDefaultCategories();
      writeStoredCategories(defaults);
      return defaults;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    const defaults = buildDefaultCategories();
    writeStoredCategories(defaults);
    return defaults;
  } catch {
    return buildDefaultCategories();
  }
}

function writeStoredCategories(categories: CategoryItem[]): void {
  localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
}

function generateCategoryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `cat_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function fetchCategories(): Promise<CategoryItem[]> {
  const categories = readStoredCategories();
  return [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function createCategory(
  input: CreateCategoryInput,
): Promise<CategoryItem> {
  const categories = readStoredCategories();
  const trimmedName = input.name.trim();

  if (!trimmedName) {
    throw new Error('Category name is required.');
  }
  if (
    categories.some(
      (cat) => cat.name.toLowerCase() === trimmedName.toLowerCase(),
    )
  ) {
    throw new Error(`Category "${trimmedName}" already exists.`);
  }

  const maxOrder = categories.reduce(
    (max, cat) => Math.max(max, cat.sortOrder),
    -1,
  );

  const newCategory: CategoryItem = {
    id: generateCategoryId(),
    name: trimmedName,
    description: input.description?.trim() || '',
    lightColor: input.lightColor,
    darkColor: input.darkColor,
    targetHours: input.targetHours ?? null,
    isDefault: false,
    sortOrder: maxOrder + 1,
  };

  categories.push(newCategory);
  writeStoredCategories(categories);
  return newCategory;
}

export async function updateCategory(
  id: string,
  updates: UpdateCategoryInput,
): Promise<CategoryItem> {
  const categories = readStoredCategories();
  const index = categories.findIndex((cat) => cat.id === id);

  if (index === -1) {
    throw new Error('Category not found.');
  }

  const existing = categories[index];
  const nextName =
    updates.name !== undefined ? updates.name.trim() : existing.name;

  if (!nextName) {
    throw new Error('Category name cannot be empty.');
  }

  if (
    nextName.toLowerCase() !== existing.name.toLowerCase() &&
    categories.some(
      (cat) =>
        cat.id !== id && cat.name.toLowerCase() === nextName.toLowerCase(),
    )
  ) {
    throw new Error(`Category "${nextName}" already exists.`);
  }

  const updatedCategory: CategoryItem = {
    ...existing,
    name: nextName,
    description:
      updates.description !== undefined
        ? updates.description.trim()
        : existing.description,
    lightColor: updates.lightColor ?? existing.lightColor,
    darkColor: updates.darkColor ?? existing.darkColor,
    targetHours:
      updates.targetHours !== undefined
        ? updates.targetHours
        : existing.targetHours,
  };

  categories[index] = updatedCategory;
  writeStoredCategories(categories);

  // 如果修改了分类名称，同步更新历史记录中的分类名
  if (existing.name !== nextName) {
    const entries = readStoredEntries();
    let hasChanged = false;
    const updatedEntries = entries.map((entry) => {
      if (entry.category === existing.name) {
        hasChanged = true;
        return { ...entry, category: nextName };
      }
      return entry;
    });
    if (hasChanged) {
      writeStoredEntries(updatedEntries);
    }
  }

  return updatedCategory;
}

export async function deleteCategory(id: string): Promise<void> {
  const categories = readStoredCategories();
  const filtered = categories.filter((cat) => cat.id !== id);
  writeStoredCategories(filtered);
}

