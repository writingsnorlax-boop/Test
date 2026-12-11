# Daily Time & Focus Log — Design & Feature Specification

## 1. Overview
**Daily Time & Focus Log** is a responsive full-stack web application designed to record daily time spent across customizable categories, run live focus sessions with automatic logging, capture offline activities manually, track daily target hours for Sleep and Workouts, and compare trends across both Daily and 7-Day Weekly views.

- **Visual Theme**: Gold, Blue, and White palette with synchronized Light and Dark modes (defaulting to Dark Mode).
- **Persistence**: Local SQLite relational database (`better-sqlite3`) served via Express REST API (`/api/entries` and `/api/categories`), preserving every logged session, custom category, and target hours goal across reloads and server restarts.
- **Typography**: `Plus Jakarta Sans` (display headings), `DM Sans` (body and controls), and `JetBrains Mono` (tabular numerals for clocks, durations, targets, and timestamps).

---

## 2. Core Features

### A. Header & Global Controls (`src/components/HeaderBar.tsx`)
- **App Title**: Displays **"Daily Time & Focus Log"** (English) or **"每日时间与专注记录"** (Chinese) cleanly in the top bar.
- **Date Selector**: Defaults to today's local calendar date (`YYYY-MM-DD`). Includes previous-day / next-day stepping controls, a native date picker, localized friendly date indicator, and a quick "Today" shortcut when viewing historical or future dates.
- **Chinese / English Language Toggle**: One-click button in both mobile and desktop header controls (`中文` / `EN`) switching the entire UI between English and Simplified Chinese while preserving canonical category keys and syncing `<html lang="...">` and `localStorage`.
- **Light / Dark Mode Toggle**: Defaults to Dark Mode, switches `.dark` on `document.documentElement`, persists preference in `localStorage`, and avoids flash-of-unstyled-theme via an inline `<head>` bootstrap script in `index.html`.
- **Export CSV Button**: Exports the currently viewed day's logged sessions into an RFC-4180 compliant `.csv` file (`daily-time-log-YYYY-MM-DD.csv`) with UTF-8 BOM compatibility and formula-injection sanitization.

### B. Interactive Focus Timer Card (`src/components/FocusTimerCard.tsx` & `src/hooks/useFocusTimer.ts`)
- **Dynamic Category Selector**: Dropdown menu populated from SQLite (`Work`, `Learning`, `Workout`, `Sleep`, `Recreation`, `Personal`, plus any user-created categories), paired with a `"Manage"` quick action.
- **Task Name Input**: Text field for the specific task or focus objective.
- **Mode Switcher (Tabs)**:
  - **Count-Up Stopwatch**: Tracks open-ended sessions from `00:00` upward.
  - **Countdown Timer**: Supports Pomodoro (`25m`), quick presets (`15m`, `45m`, `60m`), or any custom minute duration (`1–480` minutes), displaying a visual progress bar and remaining time.
- **Web Audio Chime (`src/utils/audioChime.ts`)**: Plays a warm dual-harmonic chime synthesized via the Web Audio API when a Countdown Timer finishes, accompanied by a confirmation toast.
- **Transport Controls**: Start/Resume, Pause, End & Log (saves elapsed minutes, start/end timestamps, category, and task note while preventing 0-minute entries), and Reset.

### C. Manual Quick-Log Form (`src/components/ManualQuickLogForm.tsx`)
- Logs offline or past activities with Category, Task Description, Date, Start Time, and Duration (minutes) plus `"Add Entry"`.
- Enforces strict validation rejecting `0` or negative minutes and blank task descriptions.

### D. Custom Categories & Target Hours Manager (`src/components/CategoryManagerModal.tsx`)
- **Add New Categories**: Create custom categories with unique names, optional descriptions, curated Gold/Blue/Slate color swatches, and optional daily target hours.
- **Edit Existing Categories**: Rename categories (atomically updating all historical records in `time_entries`), edit descriptions, switch theme colors, and update or clear daily target hours.
- **Delete Custom Categories**: Safely delete unused custom categories while preserving core categories and categories with active logs.

### E. Daily Target Hours Progress Bars (`src/components/TargetProgressBars.tsx`)
- Tracks daily goal progress prominently for **Sleep** (default `8h/day`) and **Workout** (default `1h/day`), plus any other category with an assigned target.
- Displays logged hours vs. target hours, percentage attainment, an accessible progress bar, and a `"Target met"` label when the goal is reached.
- Supports quick inline target hours editing directly on each bar as well as via `"Edit Targets"`.

### F. Daily Analytics & Session Log (`src/components/DailyAnalyticsPanel.tsx` & `src/components/TimeLogList.tsx`)
- **KPI Summary Strip**: Total Logged Time, Logged Sessions (Timer vs. Manual), Top Category, and Daily Focus Goal %.
- **Category Breakdown Donut Chart** & **Hourly Activity Distribution Bar Chart**: Responsive SVG charts colored dynamically using each category's configured Light/Dark palette.
- **Daily Session Ledger**: Searchable, filterable chronological session list supporting inline editing and deletion.

### G. Weekly View Tab — Last 7 Days Comparison (`src/components/WeeklyAnalyticsPanel.tsx`)
- Segmented view tabs (**Daily View** | **Weekly View (7 Days)**) let users switch between single-day detail and a 7-day rolling comparison (`selectedDate - 6 days` through `selectedDate`).
- **7-Day KPIs**: 7-Day Total, Daily Average, Sleep 7-Day Average vs. Target, and Workout 7-Day Total & active days out of 7.
- **7-Day Stacked Bar Chart**: Interactive stacked columns comparing daily totals and category mix across the last 7 days; clicking any day bar opens that day in Daily View.
- **7-Day Category Comparison Table**: Compares each category's 7-day total, daily average, share `%`, and target attainment `%`.

---

## 3. Architecture & File Breakdown

| File | Responsibility |
| :--- | :--- |
| `config.ts` | Centralized configuration, seed categories, default Sleep/Workout targets, color swatches, timer defaults, and server runtime config |
| `server.ts` | Express server on port 3000 integrating Vite middleware (dev) or static bundle (prod) and API routers |
| `server/database.ts` | SQLite (`better-sqlite3`) schema (`time_entries`, `categories`), default category seeding, range queries, and transactional updates |
| `server/routes/timeEntriesRoutes.ts` | REST endpoints (`GET /api/entries`, `GET /api/entries/range`, `POST /api/entries`, `PATCH /api/entries/:id`, `DELETE /api/entries/:id`) |
| `server/routes/categoriesRoutes.ts` | REST endpoints (`GET /api/categories`, `POST /api/categories`, `PATCH /api/categories/:id`, `DELETE /api/categories/:id`) |
| `src/types/timeLog.ts` | Shared TypeScript types for entries, categories, target hours, timer state, daily/weekly analytics, and toasts |
| `src/utils/timeFormatting.ts` | Date/time formatting, duration arithmetic, and timestamp construction |
| `src/utils/audioChime.ts` | Web Audio API harmonic chime synthesizer for countdown completion |
| `src/utils/csvExport.ts` | Client-side CSV serializer and file download helper |
| `src/services/timeLogApi.ts` | Typed `fetch` wrapper for `/api/entries` and `/api/entries/range` endpoints |
| `src/services/categoriesApi.ts` | Typed `fetch` wrapper for `/api/categories` endpoints |
| `src/i18n/translations.ts` | Bilingual (`en` / `zh`) UI dictionary and default category name/description display helpers |
| `src/hooks/useLanguage.ts` | Chinese / English language state, `localStorage` persistence, and `<html lang>` sync |
| `src/hooks/useTheme.ts` | Light/Dark theme persistence and DOM class toggle |
| `src/hooks/useToast.ts` | Toast notification queue and auto-dismiss timer |
| `src/hooks/useFocusTimer.ts` | Stopwatch & Countdown engine with drift-free wall-clock timing |
| `src/components/HeaderBar.tsx` | Top navigation bar with title, date selector, Chinese/English toggle, theme toggle, and CSV export |
| `src/components/FocusTimerCard.tsx` | Interactive focus timer UI with dynamic categories, mode tabs, presets, and transport controls |
| `src/components/ManualQuickLogForm.tsx` | Offline quick-log form with dynamic categories and strict >0 minute validation |
| `src/components/CategoryManagerModal.tsx` | Modal for adding/editing categories, colors, and daily target hours |
| `src/components/TargetProgressBars.tsx` | Progress bars for Sleep, Workout, and custom daily target hours |
| `src/components/DailyAnalyticsPanel.tsx` | Daily KPIs, Gold & Blue Donut Chart, and Hourly Activity Bar Chart |
| `src/components/WeeklyAnalyticsPanel.tsx` | 7-Day comparison KPIs, stacked bar chart, and category comparison table |
| `src/components/TimeLogList.tsx` | Daily ledger with category filters, search, inline edit, and delete |
| `src/components/ToastContainer.tsx` | Floating toast notifications |
| `src/App.tsx` | Root application container wiring state, SQLite APIs, Daily/Weekly view tabs, and responsive grid |

---

## 4. Database Schema (SQLite)

### Table: `categories`

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Category identifier |
| `name` | `TEXT` | `NOT NULL UNIQUE COLLATE NOCASE` | Display name |
| `description` | `TEXT` | `NOT NULL DEFAULT ''` | Optional category note |
| `light_color` | `TEXT` | `NOT NULL` | Hex color in light mode |
| `dark_color` | `TEXT` | `NOT NULL` | Hex color in dark mode |
| `target_hours` | `REAL` | Nullable | Optional daily target hours (e.g., `8` for Sleep, `1` for Workout) |
| `is_default` | `INTEGER` | `NOT NULL DEFAULT 0` | `1` for seeded categories, `0` for custom |
| `sort_order` | `INTEGER` | `NOT NULL DEFAULT 0` | Display ordering |

### Table: `time_entries`

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | UUID identifier for the entry |
| `entry_date` | `TEXT` | `NOT NULL` | Calendar date (`YYYY-MM-DD`) |
| `category` | `TEXT` | `NOT NULL` | Activity category name |
| `task_name` | `TEXT` | `NOT NULL` | Specific task description |
| `start_time` | `TEXT` | `NOT NULL` | ISO-8601 start timestamp |
| `end_time` | `TEXT` | `NOT NULL` | ISO-8601 end timestamp |
| `duration_minutes` | `INTEGER` | `NOT NULL CHECK(duration_minutes >= 1)` | Duration in whole minutes (strictly >= 1) |
| `source` | `TEXT` | `NOT NULL CHECK(source IN ('timer', 'manual'))` | Origin of the entry |
| `created_at` | `TEXT` | `NOT NULL` | Creation timestamp |
