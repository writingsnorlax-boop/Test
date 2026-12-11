/**
 * ============================================================================
 * FEATURE: Category & Daily Target Hours Manager (`src/components/CategoryManagerModal.tsx`)
 * ============================================================================
 * What this feature is about:
 * Provides a dedicated modal workspace for creating custom categories, editing
 * existing category names/descriptions/colors, deleting unused custom
 * categories, and configuring daily target hours (e.g., 8h for Sleep, 1h for
 * Workout, or custom targets for any category) with full English and Chinese
 * localization.
 *
 * Different Use Cases:
 * 1. Add Custom Category: User creates a new category with a chosen Gold/Blue
 *    swatch and optional daily target.
 * 2. Edit Existing Category: User renames a category or changes its chart color.
 * 3. Configure Sleep & Workout Targets: Adjusts daily hour goals for Sleep,
 *    Workout, or any category and reflects updates immediately on progress bars.
 * ============================================================================
 */

import { AlertCircle, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { APP_CONFIG, CATEGORY_COLOR_PALETTE } from '../../config.ts';
import {
  getDisplayCategoryDescription,
  getDisplayCategoryName,
  type Translations,
} from '../i18n/translations.ts';
import type {
  CategoryItem,
  CreateCategoryInput,
  LanguageCode,
  UpdateCategoryInput,
} from '../types/timeLog.ts';

interface CategoryManagerModalProps {
  isOpen: boolean;
  isDark: boolean;
  language: LanguageCode;
  t: Translations;
  categories: CategoryItem[];
  onClose: () => void;
  onCreateCategory: (input: CreateCategoryInput) => Promise<void>;
  onUpdateCategory: (id: string, updates: UpdateCategoryInput) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

export function CategoryManagerModal({
  isOpen,
  isDark,
  language,
  t,
  categories,
  onClose,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
}: CategoryManagerModalProps) {
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newTargetHours, setNewTargetHours] = useState('');
  const [newSwatchId, setNewSwatchId] = useState<string>(CATEGORY_COLOR_PALETTE[0].id);
  const [formError, setFormError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editTargetHours, setEditTargetHours] = useState('');
  const [editLightColor, setEditLightColor] = useState('#1D4ED8');
  const [editDarkColor, setEditDarkColor] = useState('#3B82F6');
  const [editError, setEditError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleCreateSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const trimmed = newName.trim();
    if (!trimmed) {
      setFormError(t.categoryModal.errNameRequired);
      return;
    }

    let parsedTarget: number | null = null;
    if (newTargetHours.trim() !== '') {
      const num = Number(newTargetHours);
      if (
        !Number.isFinite(num) ||
        num <= 0 ||
        num > APP_CONFIG.validation.maxTargetHours
      ) {
        setFormError(
          t.categoryModal.errTargetRange(APP_CONFIG.validation.maxTargetHours),
        );
        return;
      }
      parsedTarget = Math.round(num * 100) / 100;
    }

    const swatch =
      CATEGORY_COLOR_PALETTE.find((item) => item.id === newSwatchId) ??
      CATEGORY_COLOR_PALETTE[0];

    setIsCreating(true);
    try {
      await onCreateCategory({
        name: trimmed,
        description: newDescription.trim(),
        lightColor: swatch.lightColor,
        darkColor: swatch.darkColor,
        targetHours: parsedTarget,
      });
      setNewName('');
      setNewDescription('');
      setNewTargetHours('');
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : t.categoryModal.errUnableCreate,
      );
    } finally {
      setIsCreating(false);
    }
  };

  const beginEdit = (cat: CategoryItem) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditDescription(cat.description);
    setEditTargetHours(cat.targetHours !== null ? String(cat.targetHours) : '');
    setEditLightColor(cat.lightColor);
    setEditDarkColor(cat.darkColor);
    setEditError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditError(null);
  };

  const saveEdit = async (cat: CategoryItem) => {
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError(t.categoryModal.errNameEmpty);
      return;
    }

    let parsedTarget: number | null = null;
    if (editTargetHours.trim() !== '') {
      const num = Number(editTargetHours);
      if (
        !Number.isFinite(num) ||
        num <= 0 ||
        num > APP_CONFIG.validation.maxTargetHours
      ) {
        setEditError(
          t.categoryModal.errTargetRange(APP_CONFIG.validation.maxTargetHours),
        );
        return;
      }
      parsedTarget = Math.round(num * 100) / 100;
    }

    setBusyId(cat.id);
    try {
      await onUpdateCategory(cat.id, {
        name: trimmed,
        description: editDescription.trim(),
        lightColor: editLightColor,
        darkColor: editDarkColor,
        targetHours: parsedTarget,
      });
      setEditingId(null);
      setEditError(null);
    } catch (error) {
      setEditError(
        error instanceof Error ? error.message : t.categoryModal.errUnableUpdate,
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (cat: CategoryItem) => {
    setBusyId(cat.id);
    setEditError(null);
    try {
      await onDeleteCategory(cat.id);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : t.categoryModal.errUnableDelete,
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-manager-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-[#243656] dark:bg-[#111B2E]"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6 dark:border-[#1E2E4A]">
          <div>
            <h2
              id="category-manager-title"
              className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              {t.categoryModal.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.categoryModal.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.categoryModal.closeAria}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#1E2E4A] dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* Add New Category Form */}
          <form onSubmit={handleCreateSubmit} noValidate className="space-y-4 border-b border-slate-100 pb-6 dark:border-[#1E2E4A]">
            <h3 className="font-display text-sm font-semibold text-[#1E3A8A] dark:text-[#FBBF24]">
              {t.categoryModal.addHeading}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label
                  htmlFor="new-cat-name"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t.categoryModal.nameLabel}
                </label>
                <input
                  id="new-cat-name"
                  type="text"
                  maxLength={APP_CONFIG.validation.maxCategoryNameLength}
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={t.categoryModal.namePlaceholder}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="new-cat-desc"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t.categoryModal.descLabel}
                </label>
                <input
                  id="new-cat-desc"
                  type="text"
                  maxLength={100}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder={t.categoryModal.descPlaceholder}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="new-cat-target"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t.categoryModal.targetLabel}
                </label>
                <input
                  id="new-cat-target"
                  type="number"
                  step="0.25"
                  min="0.25"
                  max={APP_CONFIG.validation.maxTargetHours}
                  value={newTargetHours}
                  onChange={(e) => setNewTargetHours(e.target.value)}
                  placeholder={t.categoryModal.targetOptional}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t.categoryModal.colorLabel}
                </span>
                {CATEGORY_COLOR_PALETTE.map((swatch) => {
                  const selected = newSwatchId === swatch.id;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => setNewSwatchId(swatch.id)}
                      aria-label={swatch.label}
                      title={swatch.label}
                      className={`flex h-7 w-7 items-center justify-center rounded-full transition-transform ${
                        selected
                          ? 'scale-110 ring-2 ring-[#1D4ED8] ring-offset-2 dark:ring-[#FBBF24] dark:ring-offset-[#111B2E]'
                          : 'hover:scale-105'
                      }`}
                      style={{
                        backgroundColor: isDark ? swatch.darkColor : swatch.lightColor,
                      }}
                    >
                      {selected && <Check className="h-3.5 w-3.5 text-white" />}
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={isCreating}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap dark:bg-[#F59E0B] dark:text-[#09101D] dark:hover:bg-[#FBBF24]"
              >
                <Plus className="h-4 w-4" />
                <span>{isCreating ? t.categoryModal.addingButton : t.categoryModal.addButton}</span>
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
          </form>

          {/* Existing Categories List */}
          <div>
            <h3 className="mb-3 font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {t.categoryModal.existingHeading(categories.length)}
            </h3>

            <div className="divide-y divide-slate-100 dark:divide-[#1E2E4A]">
              {categories.map((cat) => {
                const isEditing = editingId === cat.id;
                const isBusy = busyId === cat.id;
                const displayName = getDisplayCategoryName(cat.name, language);
                const displayDesc = getDisplayCategoryDescription(cat.description, language);

                if (isEditing) {
                  return (
                    <div key={cat.id} className="space-y-3 py-3.5">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-5">
                          <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                            {t.categoryModal.editName}
                          </label>
                          <input
                            type="text"
                            maxLength={APP_CONFIG.validation.maxCategoryNameLength}
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                            {t.categoryModal.editDesc}
                          </label>
                          <input
                            type="text"
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                            {t.categoryModal.editTarget}
                          </label>
                          <input
                            type="number"
                            step="0.25"
                            min="0.25"
                            max={APP_CONFIG.validation.maxTargetHours}
                            value={editTargetHours}
                            onChange={(e) => setEditTargetHours(e.target.value)}
                            placeholder={t.categoryModal.editTargetPlaceholder}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs tabular-nums text-slate-900 dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {CATEGORY_COLOR_PALETTE.map((swatch) => {
                            const selected =
                              editLightColor.toLowerCase() === swatch.lightColor.toLowerCase();
                            return (
                              <button
                                key={swatch.id}
                                type="button"
                                onClick={() => {
                                  setEditLightColor(swatch.lightColor);
                                  setEditDarkColor(swatch.darkColor);
                                }}
                                aria-label={swatch.label}
                                className={`flex h-6 w-6 items-center justify-center rounded-full ${
                                  selected
                                    ? 'ring-2 ring-[#1D4ED8] ring-offset-1 dark:ring-[#FBBF24] dark:ring-offset-[#111B2E]'
                                    : ''
                                }`}
                                style={{
                                  backgroundColor: isDark
                                    ? swatch.darkColor
                                    : swatch.lightColor,
                                }}
                              >
                                {selected && <Check className="h-3 w-3 text-white" />}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={cancelEdit}
                            disabled={isBusy}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-[#243656] dark:text-slate-300 dark:hover:bg-[#192844]"
                          >
                            {t.categoryModal.cancel}
                          </button>
                          <button
                            type="button"
                            onClick={() => void saveEdit(cat)}
                            disabled={isBusy}
                            className="inline-flex h-8 items-center gap-1 rounded-md bg-[#1D4ED8] px-3 text-xs font-semibold text-white hover:bg-[#1E40AF] dark:bg-[#F59E0B] dark:text-[#09101D]"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{t.categoryModal.save}</span>
                          </button>
                        </div>
                      </div>

                      {editError && (
                        <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                          {editError}
                        </p>
                      )}
                    </div>
                  );
                }

                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 rounded-sm"
                        style={{
                          backgroundColor: isDark ? cat.darkColor : cat.lightColor,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 text-sm">
                          <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            {displayName}
                          </span>
                          {cat.targetHours !== null && (
                            <>
                              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                                ·
                              </span>
                              <span className="font-mono text-xs font-semibold text-[#D97706] tabular-nums dark:text-[#FBBF24]">
                                {t.categoryModal.targetPerDay(cat.targetHours)}
                              </span>
                            </>
                          )}
                        </div>
                        {displayDesc && (
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {displayDesc}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => beginEdit(cat)}
                        disabled={isBusy}
                        aria-label={`Edit ${displayName}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#1D4ED8] dark:hover:bg-[#192844] dark:hover:text-[#60A5FA]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {!cat.isDefault && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(cat)}
                          disabled={isBusy}
                          aria-label={`Delete ${displayName}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
