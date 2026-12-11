/**
 * ============================================================================
 * FEATURE: Bilingual English & Chinese Dictionary (`src/i18n/translations.ts`)
 * ============================================================================
 * What this feature is about:
 * Centralizes all user-facing text strings in English (`en`) and Simplified
 * Chinese (`zh`) for the Daily Time & Focus Log application. Also translates
 * default seeded category names and descriptions while preserving underlying
 * storage keys so logged entries and filters remain consistent across language
 * switches.
 *
 * Different Use Cases:
 * 1. Instant UI Switching: Updates headers, buttons, timer controls, forms,
 *    charts, tables, modals, and toast confirmations immediately when the user
 *    toggles between English and Chinese.
 * 2. Default Category Localization: Maps built-in categories (Work, Learning,
 *    Workout, Sleep, Recreation, Personal) to Chinese equivalents (`工作`, `学习`,
 *    `运动`, `睡眠`, `娱乐`, `个人`) while leaving custom user-defined names
 *    untouched.
 * ============================================================================
 */

import type { LanguageCode } from '../types/timeLog.ts';

export interface Translations {
  appName: string;
  header: {
    prevDay: string;
    nextDay: string;
    selectDate: string;
    today: string;
    yesterday: string;
    tomorrow: string;
    lightMode: string;
    darkMode: string;
    switchToLight: string;
    switchToDark: string;
    exportCsv: string;
    languageToggleLabel: string;
    languageButtonText: string;
  };
  timer: {
    heading: string;
    subheading: string;
    countdownTab: string;
    stopwatchTab: string;
    categoryLabel: string;
    manage: string;
    taskNameLabel: string;
    taskPlaceholder: (displayCat: string) => string;
    durationPrefix: string;
    minUnit: string;
    testChime: string;
    testChimeTitle: string;
    activeStartedAt: (time: string) => string;
    sessionRunning: string;
    pausedElapsed: (clock: string) => string;
    readyCountdown: (mins: number) => string;
    readyStopwatch: string;
    start: string;
    resume: string;
    pause: string;
    endAndLog: string;
    saving: string;
    reset: string;
    focusSessionFallback: (displayCat: string) => string;
  };
  manual: {
    heading: string;
    subheading: string;
    categoryLabel: string;
    manage: string;
    durationLabel: string;
    durationPlaceholder: string;
    taskLabel: string;
    taskPlaceholder: string;
    dateLabel: string;
    startTimeLabel: string;
    addEntry: string;
    addingEntry: string;
    errTaskRequired: string;
    errZeroMinutes: string;
    errMaxDuration: (max: number) => string;
    errDateRequired: string;
    errUnableSave: string;
  };
  tabs: {
    dailyView: string;
    weeklyView: string;
    categoriesAndTargets: string;
  };
  targets: {
    heading: string;
    subheading: string;
    editTargets: string;
    emptyTitle: string;
    setTargetHours: string;
    targetMet: string;
    hourUnit: string;
    clickToAdjust: string;
    saveTarget: string;
    cancelEdit: string;
  };
  dailyAnalytics: {
    heading: string;
    subheading: string;
    targetBenchmark: (hours: number) => string;
    totalLoggedTime: string;
    minutesTotal: (mins: number) => string;
    loggedSessions: string;
    timerVsManual: (timer: number, manual: number) => string;
    topCategory: string;
    noEntriesYet: string;
    dailyFocusGoal: string;
    ofDailyTarget: (hours: number) => string;
    emptyTitle: string;
    emptyHint: string;
    categoryBreakdown: string;
    activeCount: (count: number) => string;
    totalLabel: string;
    hourlyDistribution: string;
    hourLoggedSummary: (hourLabel: string, mins: number) => string;
    hoverHourHint: string;
  };
  weeklyAnalytics: {
    heading: string;
    subheading: string;
    total7Day: string;
    sessionsLogged: (count: number) => string;
    dailyAverage: string;
    perDayOver7: string;
    sleepAvg: string;
    vsDailyTarget: (hours: number) => string;
    workouts7Day: string;
    daysActive: (days: number) => string;
    dailyTotalsComparison: string;
    clickDayHint: string;
    categoryComparisonTitle: string;
    emptyWindow: string;
    colCategory: string;
    colTotal: string;
    colDailyAvg: string;
    colShare: string;
    colTargetAvg: string;
    perDaySuffix: string;
    ofTarget: (pct: number, hours: number) => string;
  };
  sessionLog: {
    heading: string;
    entriesCount: (shown: number, total: number, date: string) => string;
    searchPlaceholder: string;
    searchAria: string;
    allFilter: string;
    emptyDateTitle: (date: string) => string;
    emptySearchTitle: string;
    emptyDateHint: string;
    emptySearchHint: string;
    logFirstEntry: string;
    focusTimerSource: string;
    manualLogSource: string;
    minSuffix: string;
    editCategory: string;
    editTask: string;
    editStart: string;
    editMinutes: string;
    cancel: string;
    save: string;
    errTaskEmpty: string;
    errMinDuration: string;
    errMaxDuration: (max: number) => string;
    errUpdateFailed: string;
  };
  categoryModal: {
    title: string;
    subtitle: string;
    closeAria: string;
    addHeading: string;
    nameLabel: string;
    namePlaceholder: string;
    descLabel: string;
    descPlaceholder: string;
    targetLabel: string;
    targetOptional: string;
    colorLabel: string;
    addButton: string;
    addingButton: string;
    existingHeading: (count: number) => string;
    targetPerDay: (hours: number) => string;
    editName: string;
    editDesc: string;
    editTarget: string;
    editTargetPlaceholder: string;
    cancel: string;
    save: string;
    errNameRequired: string;
    errNameEmpty: string;
    errTargetRange: (max: number) => string;
    errUnableCreate: string;
    errUnableUpdate: string;
    errUnableDelete: string;
  };
  toasts: {
    loadLogsErrorTitle: string;
    loadLogsErrorDefault: string;
    loadWeeklyErrorTitle: string;
    loadWeeklyErrorDefault: string;
    countdownCompleteTitle: string;
    sessionLoggedTitle: string;
    loggedSummary: (cat: string, task: string, dur: string) => string;
    savedToDateSummary: (cat: string, task: string, dur: string, date: string) => string;
    unableLogTitle: string;
    zeroSecondTimerError: string;
    entryUpdatedTitle: string;
    entryRemovedTitle: string;
    entryRemovedDesc: (task: string) => string;
    entryRemovedGeneric: string;
    categoryAddedTitle: string;
    categoryAddedDesc: (name: string) => string;
    categoryUpdatedTitle: string;
    categoryUpdatedDesc: (name: string) => string;
    categoryRemovedTitle: string;
    categoryRemovedDesc: (name: string) => string;
    categoryRemovedGeneric: string;
    nothingExportTitle: string;
    nothingExportDesc: (date: string) => string;
    csvExportedTitle: string;
    csvExportedDesc: (filename: string, count: number) => string;
    retry: string;
  };
  units: {
    hourShort: string;
    minShort: string;
  };
}

const EN_TRANSLATIONS: Translations = {
  appName: 'Daily Time & Focus Log',
  header: {
    prevDay: 'Previous day',
    nextDay: 'Next day',
    selectDate: 'Select log date',
    today: 'Today',
    yesterday: 'Yesterday',
    tomorrow: 'Tomorrow',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    switchToLight: 'Switch to Light Mode',
    switchToDark: 'Switch to Dark Mode',
    exportCsv: 'Export CSV',
    languageToggleLabel: 'Switch language to Chinese',
    languageButtonText: '中文',
  },
  timer: {
    heading: 'Focus Timer',
    subheading: 'Track live sessions and automatically log time when ended.',
    countdownTab: 'Countdown Timer',
    stopwatchTab: 'Count-Up Stopwatch',
    categoryLabel: 'Category',
    manage: 'Manage',
    taskNameLabel: 'Specific Task Name',
    taskPlaceholder: (displayCat) => `What are you focusing on? (e.g., ${displayCat} sprint)`,
    durationPrefix: 'Duration:',
    minUnit: 'min',
    testChime: 'Test Chime',
    testChimeTitle: 'Preview completion chime',
    activeStartedAt: (time) => `Active session started at ${time}`,
    sessionRunning: 'Session running',
    pausedElapsed: (clock) => `Paused · ${clock} elapsed`,
    readyCountdown: (mins) => `Ready for ${mins}-minute countdown`,
    readyStopwatch: 'Ready for open-ended stopwatch',
    start: 'Start',
    resume: 'Resume',
    pause: 'Pause',
    endAndLog: 'End & Log',
    saving: 'Saving...',
    reset: 'Reset',
    focusSessionFallback: (displayCat) => `${displayCat} Focus Session`,
  },
  manual: {
    heading: 'Manual Quick-Log',
    subheading: 'Record offline workouts, sleep, meetings, or past sessions.',
    categoryLabel: 'Category',
    manage: 'Manage',
    durationLabel: 'Duration (minutes)',
    durationPlaceholder: 'e.g., 45',
    taskLabel: 'Task Description',
    taskPlaceholder: 'e.g., Morning run, System design reading, Client sync',
    dateLabel: 'Date',
    startTimeLabel: 'Start Time',
    addEntry: 'Add Entry',
    addingEntry: 'Adding Entry...',
    errTaskRequired: 'Please enter a task description before adding an entry.',
    errZeroMinutes: 'Duration must be at least 1 minute. 0-minute entries are not allowed.',
    errMaxDuration: (max) => `Duration cannot exceed ${max} minutes (24 hours) per entry.`,
    errDateRequired: 'Please choose a valid date.',
    errUnableSave: 'Unable to save entry.',
  },
  tabs: {
    dailyView: 'Daily View',
    weeklyView: 'Weekly View (7 Days)',
    categoriesAndTargets: 'Categories & Targets',
  },
  targets: {
    heading: 'Daily Target Hours',
    subheading: 'Track daily goals for Sleep, Workout, and custom target categories.',
    editTargets: 'Edit Targets',
    emptyTitle: 'No daily category targets are active right now.',
    setTargetHours: 'Set Target Hours',
    targetMet: 'Target met',
    hourUnit: 'h',
    clickToAdjust: 'Click to adjust target hours',
    saveTarget: 'Save target hours',
    cancelEdit: 'Cancel editing target',
  },
  dailyAnalytics: {
    heading: 'Daily Analytics',
    subheading: 'Category distribution and hourly activity for the selected date.',
    targetBenchmark: (hours) => `Target benchmark: ${hours}h logged`,
    totalLoggedTime: 'Total Logged Time',
    minutesTotal: (mins) => `${mins} minutes total`,
    loggedSessions: 'Logged Sessions',
    timerVsManual: (timer, manual) => `${timer} timer · ${manual} manual`,
    topCategory: 'Top Category',
    noEntriesYet: 'No entries yet',
    dailyFocusGoal: 'Daily Focus Goal',
    ofDailyTarget: (hours) => `of ${hours}h daily target`,
    emptyTitle: 'Charts will populate automatically once you log your first session for this date.',
    emptyHint: 'Start the Focus Timer or use Manual Quick-Log to record time.',
    categoryBreakdown: 'Category Breakdown',
    activeCount: (count) => `${count} active`,
    totalLabel: 'Total',
    hourlyDistribution: 'Hourly Activity Distribution',
    hourLoggedSummary: (hourLabel, mins) => `${hourLabel}:00 · ${mins}m logged`,
    hoverHourHint: 'Hover bar to inspect hour',
  },
  weeklyAnalytics: {
    heading: 'Last 7 Days Comparison',
    subheading: 'Daily consistency, category balance, and target averages across 7 days.',
    total7Day: '7-Day Total',
    sessionsLogged: (count) => `${count} sessions logged`,
    dailyAverage: 'Daily Average',
    perDayOver7: 'per day over 7 days',
    sleepAvg: 'Sleep 7-Day Avg',
    vsDailyTarget: (hours) => `vs ${hours}h daily target`,
    workouts7Day: 'Workouts (7 Days)',
    daysActive: (days) => `${days}/7 days active`,
    dailyTotalsComparison: 'Daily Totals Comparison',
    clickDayHint: 'Click any bar to open that day',
    categoryComparisonTitle: '7-Day Category Comparison',
    emptyWindow: 'No sessions recorded in this 7-day window yet.',
    colCategory: 'Category',
    colTotal: '7-Day Total',
    colDailyAvg: 'Daily Avg',
    colShare: 'Share',
    colTargetAvg: 'Target Avg',
    perDaySuffix: '/d',
    ofTarget: (pct, hours) => `${pct}% of ${hours}h`,
  },
  sessionLog: {
    heading: 'Daily Session Log',
    entriesCount: (shown, total, date) => `${shown} of ${total} entries shown for ${date}`,
    searchPlaceholder: 'Search tasks...',
    searchAria: 'Search logged tasks',
    allFilter: 'All',
    emptyDateTitle: (date) => `No sessions logged for ${date}`,
    emptySearchTitle: 'No matching entries found',
    emptyDateHint: 'Start the Focus Timer above or log an offline activity manually to build your daily breakdown.',
    emptySearchHint: 'Try clearing the search query or switching back to the All categories filter.',
    logFirstEntry: 'Log First Entry',
    focusTimerSource: 'Focus Timer',
    manualLogSource: 'Manual Log',
    minSuffix: 'min',
    editCategory: 'Category',
    editTask: 'Task',
    editStart: 'Start',
    editMinutes: 'Minutes',
    cancel: 'Cancel',
    save: 'Save',
    errTaskEmpty: 'Task description cannot be empty.',
    errMinDuration: 'Duration must be at least 1 minute.',
    errMaxDuration: (max) => `Duration cannot exceed ${max} minutes.`,
    errUpdateFailed: 'Failed to update entry.',
  },
  categoryModal: {
    title: 'Manage Categories & Daily Targets',
    subtitle: 'Add custom categories, rename existing ones, or set daily target hours (e.g., Sleep, Workout).',
    closeAria: 'Close category manager',
    addHeading: 'Add New Category',
    nameLabel: 'Category Name',
    namePlaceholder: 'e.g., Reading, Side Project',
    descLabel: 'Description (optional)',
    descPlaceholder: 'Short note',
    targetLabel: 'Daily Target (hrs)',
    targetOptional: 'Optional',
    colorLabel: 'Color:',
    addButton: 'Add Category',
    addingButton: 'Adding...',
    existingHeading: (count) => `Existing Categories (${count})`,
    targetPerDay: (hours) => `${hours}h/day target`,
    editName: 'Name',
    editDesc: 'Description',
    editTarget: 'Daily Target (hrs)',
    editTargetPlaceholder: 'None',
    cancel: 'Cancel',
    save: 'Save',
    errNameRequired: 'Category name is required.',
    errNameEmpty: 'Category name cannot be empty.',
    errTargetRange: (max) => `Target hours must be between 0.1 and ${max} hours (or leave blank).`,
    errUnableCreate: 'Unable to create category.',
    errUnableUpdate: 'Unable to update category.',
    errUnableDelete: 'Unable to delete category.',
  },
  toasts: {
    loadLogsErrorTitle: 'Could not load logs',
    loadLogsErrorDefault: 'Unable to load daily time logs.',
    loadWeeklyErrorTitle: 'Could not load weekly comparison',
    loadWeeklyErrorDefault: 'Unable to load 7-day comparison.',
    countdownCompleteTitle: 'Focus countdown complete',
    sessionLoggedTitle: 'Session logged',
    loggedSummary: (cat, task, dur) => `Logged ${cat} · ${task} (${dur})`,
    savedToDateSummary: (cat, task, dur, date) => `${cat} · ${task} (${dur}) saved to ${date}.`,
    unableLogTitle: 'Unable to log session',
    zeroSecondTimerError: 'Start the timer before logging — 0-minute entries cannot be saved.',
    entryUpdatedTitle: 'Entry updated',
    entryRemovedTitle: 'Entry removed',
    entryRemovedDesc: (task) => `Removed "${task}".`,
    entryRemovedGeneric: 'Session deleted from log.',
    categoryAddedTitle: 'Category added',
    categoryAddedDesc: (name) => `"${name}" is now available.`,
    categoryUpdatedTitle: 'Category updated',
    categoryUpdatedDesc: (name) => `Saved changes for "${name}".`,
    categoryRemovedTitle: 'Category removed',
    categoryRemovedDesc: (name) => `Removed "${name}".`,
    categoryRemovedGeneric: 'Category deleted.',
    nothingExportTitle: 'Nothing to export',
    nothingExportDesc: (date) => `No logged sessions found for ${date}.`,
    csvExportedTitle: 'CSV exported',
    csvExportedDesc: (filename, count) => `Downloaded ${filename} (${count} entries).`,
    retry: 'Retry',
  },
  units: {
    hourShort: 'h',
    minShort: 'm',
  },
};

const ZH_TRANSLATIONS: Translations = {
  appName: '每日时间与专注记录',
  header: {
    prevDay: '前一天',
    nextDay: '后一天',
    selectDate: '选择日期',
    today: '今天',
    yesterday: '昨天',
    tomorrow: '明天',
    lightMode: '浅色模式',
    darkMode: '深色模式',
    switchToLight: '切换到浅色模式',
    switchToDark: '切换到深色模式',
    exportCsv: '导出 CSV',
    languageToggleLabel: '切换语言为英文',
    languageButtonText: 'EN',
  },
  timer: {
    heading: '专注计时器',
    subheading: '实时记录专注时段，结束时自动保存至时间日志。',
    countdownTab: '倒计时',
    stopwatchTab: '正计时',
    categoryLabel: '分类',
    manage: '管理',
    taskNameLabel: '具体任务名称',
    taskPlaceholder: (displayCat) => `当前专注于什么？（例如：${displayCat}冲刺）`,
    durationPrefix: '时长：',
    minUnit: '分钟',
    testChime: '试听提示音',
    testChimeTitle: '试听完成提示音',
    activeStartedAt: (time) => `进行中 · 开始于 ${time}`,
    sessionRunning: '计时进行中',
    pausedElapsed: (clock) => `已暂停 · 已用时 ${clock}`,
    readyCountdown: (mins) => `已就绪 · ${mins} 分钟倒计时`,
    readyStopwatch: '已就绪 · 自由正计时模式',
    start: '开始',
    resume: '继续',
    pause: '暂停',
    endAndLog: '结束并记录',
    saving: '保存中...',
    reset: '重置',
    focusSessionFallback: (displayCat) => `${displayCat} 专注时段`,
  },
  manual: {
    heading: '手动快速记录',
    subheading: '补录线下运动、睡眠、会议或过往活动时间。',
    categoryLabel: '分类',
    manage: '管理',
    durationLabel: '时长（分钟）',
    durationPlaceholder: '例如：45',
    taskLabel: '任务描述',
    taskPlaceholder: '例如：晨跑、阅读系统设计、团队同步',
    dateLabel: '日期',
    startTimeLabel: '开始时间',
    addEntry: '添加记录',
    addingEntry: '添加中...',
    errTaskRequired: '请先输入任务描述后再添加记录。',
    errZeroMinutes: '时长必须至少为 1 分钟，不允许保存 0 分钟记录。',
    errMaxDuration: (max) => `单条记录时长不能超过 ${max} 分钟（24 小时）。`,
    errDateRequired: '请选择有效日期。',
    errUnableSave: '无法保存记录。',
  },
  tabs: {
    dailyView: '每日视图',
    weeklyView: '每周视图（近7天）',
    categoriesAndTargets: '分类与目标',
  },
  targets: {
    heading: '每日目标时长',
    subheading: '追踪睡眠、运动及自定义分类的每日目标进度。',
    editTargets: '编辑目标',
    emptyTitle: '当前暂无启用的每日目标分类。',
    setTargetHours: '设置目标时长',
    targetMet: '已达标',
    hourUnit: '小时',
    clickToAdjust: '点击调整目标时长',
    saveTarget: '保存目标时长',
    cancelEdit: '取消编辑目标',
  },
  dailyAnalytics: {
    heading: '每日统计分析',
    subheading: '所选日期的分类占比与每小时时间分布。',
    targetBenchmark: (hours) => `每日专注基准：${hours} 小时`,
    totalLoggedTime: '当日总时长',
    minutesTotal: (mins) => `共 ${mins} 分钟`,
    loggedSessions: '记录次数',
    timerVsManual: (timer, manual) => `计时 ${timer} 次 · 手动 ${manual} 次`,
    topCategory: '最高占比分类',
    noEntriesYet: '暂无记录',
    dailyFocusGoal: '每日目标完成度',
    ofDailyTarget: (hours) => `目标 ${hours} 小时`,
    emptyTitle: '在当前日期添加第一条记录后，统计图表将自动展示。',
    emptyHint: '可启动上方专注计时器或使用手动快速记录。',
    categoryBreakdown: '分类时间占比',
    activeCount: (count) => `${count} 个活跃分类`,
    totalLabel: '总计',
    hourlyDistribution: '24 小时分布图',
    hourLoggedSummary: (hourLabel, mins) => `${hourLabel}:00 · 已记录 ${mins} 分钟`,
    hoverHourHint: '悬停柱状图查看该时段',
  },
  weeklyAnalytics: {
    heading: '近 7 天对比分析',
    subheading: '对比最近 7 天的每日总时长、分类平衡与目标均值。',
    total7Day: '7 天总时长',
    sessionsLogged: (count) => `共 ${count} 条记录`,
    dailyAverage: '日均时长',
    perDayOver7: '近 7 天平均每日',
    sleepAvg: '7 天日均睡眠',
    vsDailyTarget: (hours) => `每日目标 ${hours} 小时`,
    workouts7Day: '近 7 天运动',
    daysActive: (days) => `活跃 ${days}/7 天`,
    dailyTotalsComparison: '每日总时长对比',
    clickDayHint: '点击任意柱状图可跳转至当天',
    categoryComparisonTitle: '近 7 天分类对比表',
    emptyWindow: '最近 7 天内暂无记录。',
    colCategory: '分类',
    colTotal: '7 天总计',
    colDailyAvg: '日均',
    colShare: '占比',
    colTargetAvg: '目标达成',
    perDaySuffix: '/天',
    ofTarget: (pct, hours) => `达标 ${pct}%（目标 ${hours}h）`,
  },
  sessionLog: {
    heading: '每日记录明细',
    entriesCount: (shown, total, date) => `${date} · 显示 ${shown} / ${total} 条记录`,
    searchPlaceholder: '搜索任务...',
    searchAria: '搜索已记录的任务',
    allFilter: '全部',
    emptyDateTitle: (date) => `${date} 暂无记录`,
    emptySearchTitle: '未找到匹配的记录',
    emptyDateHint: '启动专注计时器或手动添加离线活动即可开始记录您的一天。',
    emptySearchHint: '请尝试清空搜索关键词或切换回“全部”分类筛选。',
    logFirstEntry: '记录第一条',
    focusTimerSource: '专注计时',
    manualLogSource: '手动记录',
    minSuffix: '分钟',
    editCategory: '分类',
    editTask: '任务',
    editStart: '开始',
    editMinutes: '分钟数',
    cancel: '取消',
    save: '保存',
    errTaskEmpty: '任务描述不能为空。',
    errMinDuration: '时长必须至少为 1 分钟。',
    errMaxDuration: (max) => `单条记录不能超过 ${max} 分钟。`,
    errUpdateFailed: '更新记录失败。',
  },
  categoryModal: {
    title: '管理分类与每日目标',
    subtitle: '添加自定义分类、重命名现有分类，或为睡眠、运动等设置每日目标小时数。',
    closeAria: '关闭分类管理弹窗',
    addHeading: '添加新分类',
    nameLabel: '分类名称',
    namePlaceholder: '例如：阅读、副业项目',
    descLabel: '描述（可选）',
    descPlaceholder: '简短说明',
    targetLabel: '每日目标（小时）',
    targetOptional: '可选',
    colorLabel: '颜色：',
    addButton: '添加分类',
    addingButton: '添加中...',
    existingHeading: (count) => `现有分类（${count}）`,
    targetPerDay: (hours) => `每日目标 ${hours} 小时`,
    editName: '名称',
    editDesc: '描述',
    editTarget: '每日目标（小时）',
    editTargetPlaceholder: '无',
    cancel: '取消',
    save: '保存',
    errNameRequired: '请输入分类名称。',
    errNameEmpty: '分类名称不能为空。',
    errTargetRange: (max) => `目标时长必须在 0.1 到 ${max} 小时之间（或留空）。`,
    errUnableCreate: '无法创建分类。',
    errUnableUpdate: '无法更新分类。',
    errUnableDelete: '无法删除分类。',
  },
  toasts: {
    loadLogsErrorTitle: '加载记录失败',
    loadLogsErrorDefault: '无法加载每日时间记录。',
    loadWeeklyErrorTitle: '加载周对比失败',
    loadWeeklyErrorDefault: '无法加载近 7 天记录。',
    countdownCompleteTitle: '专注倒计时已完成',
    sessionLoggedTitle: '记录已保存',
    loggedSummary: (cat, task, dur) => `已记录 ${cat} · ${task}（${dur}）`,
    savedToDateSummary: (cat, task, dur, date) => `${cat} · ${task}（${dur}）已保存至 ${date}。`,
    unableLogTitle: '无法记录',
    zeroSecondTimerError: '请先启动计时器再保存——不允许记录 0 分钟会话。',
    entryUpdatedTitle: '记录已更新',
    entryRemovedTitle: '记录已删除',
    entryRemovedDesc: (task) => `已移除“${task}”。`,
    entryRemovedGeneric: '已从日志中删除该记录。',
    categoryAddedTitle: '分类已添加',
    categoryAddedDesc: (name) => `分类“${name}”已可用。`,
    categoryUpdatedTitle: '分类已更新',
    categoryUpdatedDesc: (name) => `已保存“${name}”的更改。`,
    categoryRemovedTitle: '分类已删除',
    categoryRemovedDesc: (name) => `已删除“${name}”。`,
    categoryRemovedGeneric: '分类已删除。',
    nothingExportTitle: '暂无可导出数据',
    nothingExportDesc: (date) => `${date} 暂无已记录的数据。`,
    csvExportedTitle: 'CSV 导出成功',
    csvExportedDesc: (filename, count) => `已下载 ${filename}（共 ${count} 条记录）。`,
    retry: '重试',
  },
  units: {
    hourShort: '小时',
    minShort: '分钟',
  },
};

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: EN_TRANSLATIONS,
  zh: ZH_TRANSLATIONS,
};

const DEFAULT_CATEGORY_ZH_NAMES: Record<string, string> = {
  Work: '工作',
  Learning: '学习',
  Workout: '运动',
  Sleep: '睡眠',
  Recreation: '娱乐',
  Personal: '个人',
};

const DEFAULT_CATEGORY_ZH_DESC: Record<string, string> = {
  'Deep work, meetings, engineering, and core projects': '深度工作、会议、研发与核心项目',
  'Reading, courses, research, and skill practice': '阅读、课程、研究与技能练习',
  'Strength training, cardio, mobility, and sports': '力量训练、有氧运动、拉伸与球类活动',
  'Overnight rest and recovery naps': '夜间睡眠与日间小憩恢复',
  'Hobbies, social time, entertainment, and recharge': '兴趣爱好、社交聚会、休闲娱乐与放松',
  'Errands, meals, household routines, and planning': '日常事务、三餐、家务与规划',
};

export function getDisplayCategoryName(
  rawName: string,
  language: LanguageCode,
): string {
  if (language === 'zh') {
    return DEFAULT_CATEGORY_ZH_NAMES[rawName] ?? rawName;
  }
  return rawName;
}

export function getDisplayCategoryDescription(
  rawDescription: string,
  language: LanguageCode,
): string {
  if (language === 'zh') {
    return DEFAULT_CATEGORY_ZH_DESC[rawDescription] ?? rawDescription;
  }
  return rawDescription;
}
