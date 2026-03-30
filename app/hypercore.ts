export type TaskStatus =
  | "backlog"
  | "queued"
  | "ready"
  | "active"
  | "blocked"
  | "review"
  | "done"
  | "archived";

export type PriorityBand = "trivial" | "normal" | "important" | "critical" | "cosmic";
export type EnergyBand = "low" | "medium" | "high";
export type ViewMode =
  | "mission-control"
  | "list"
  | "kanban"
  | "matrix"
  | "timeline"
  | "calendar"
  | "analytics"
  | "automation-lab"
  | "chronicle"
  | "debugger"
  | "vault";

export type SortMode =
  | "quantum-score"
  | "due-date"
  | "energy-ascending"
  | "energy-descending"
  | "alphabetical"
  | "creation-time";

export interface Checkpoint {
  id: string;
  label: string;
  completed: boolean;
  createdAt: string;
  completedAt: string | null;
}

export interface DependencyLink {
  fromTaskId: string;
  toTaskId: string;
  confidence: number;
  rationale: string;
}

export interface TaskRecurrence {
  enabled: boolean;
  cadenceDays: number;
  carryOverStrategy: "skip" | "duplicate" | "reschedule";
  lastExpandedAt: string | null;
}

export interface TaskEntity {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: PriorityBand;
  energy: EnergyBand;
  createdAt: string;
  updatedAt: string;
  dueAt: string | null;
  startAt: string | null;
  completedAt: string | null;
  estimateMinutes: number;
  actualMinutes: number;
  focusStreak: number;
  qualityScore: number;
  projectId: string;
  parentId: string | null;
  childIds: string[];
  blockedByIds: string[];
  blocksIds: string[];
  tagIds: string[];
  checkpoints: Checkpoint[];
  recurrence: TaskRecurrence;
  riskLevel: number;
  noveltyIndex: number;
  cognitiveLoad: number;
  rewardPoints: number;
  archived: boolean;
}

export interface ProjectEntity {
  id: string;
  name: string;
  summary: string;
  color: string;
  icon: string;
  createdAt: string;
  updatedAt: string;
  velocityTarget: number;
  wipLimit: number;
  strategicWeight: number;
  archived: boolean;
}

export interface TagEntity {
  id: string;
  label: string;
  color: string;
  scoreModifier: number;
}

export interface RitualEntity {
  id: string;
  name: string;
  scheduleHint: string;
  reward: number;
  durationMinutes: number;
  taskIds: string[];
  enabled: boolean;
}

export interface FocusSession {
  id: string;
  taskId: string | null;
  startedAt: string;
  endedAt: string | null;
  durationMinutes: number;
  interruptionCount: number;
  quality: number;
}

export interface Achievement {
  id: string;
  label: string;
  description: string;
  unlockedAt: string | null;
  progress: number;
  target: number;
}

export interface ChronicleEvent {
  id: string;
  timestamp: string;
  actor: string;
  type: string;
  payload: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  trigger: "daily-rollover" | "task-completed" | "stale-task" | "focus-session";
  condition: string;
  action: string;
  timesTriggered: number;
}

export interface ScoreWeights {
  urgency: number;
  strategic: number;
  energyFit: number;
  risk: number;
  novelty: number;
  reward: number;
  blockagePenalty: number;
}

export interface UiState {
  activeView: ViewMode;
  selectedTaskId: string | null;
  selectedProjectId: string | "all";
  query: string;
  showCommandPalette: boolean;
  showCompleted: boolean;
  sortMode: SortMode;
  compactCards: boolean;
  inspectionMode: "none" | "score" | "dependency" | "history";
  debugExpanded: boolean;
  commandDraft: string;
}

export interface SettingsState {
  schemaVersion: number;
  timezone: string;
  darkMode: boolean;
  autoSchedule: boolean;
  pomodoroMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  dailyFocusTarget: number;
  scoreWeights: ScoreWeights;
}

export interface AppState {
  tasks: Record<string, TaskEntity>;
  projects: Record<string, ProjectEntity>;
  tags: Record<string, TagEntity>;
  rituals: Record<string, RitualEntity>;
  sessions: FocusSession[];
  achievements: Record<string, Achievement>;
  chronicle: ChronicleEvent[];
  automationRules: Record<string, AutomationRule>;
  undoStack: AppStateSnapshot[];
  redoStack: AppStateSnapshot[];
  ui: UiState;
  settings: SettingsState;
}

export interface AppStateSnapshot {
  tasks: Record<string, TaskEntity>;
  projects: Record<string, ProjectEntity>;
  tags: Record<string, TagEntity>;
  rituals: Record<string, RitualEntity>;
  sessions: FocusSession[];
  achievements: Record<string, Achievement>;
  chronicle: ChronicleEvent[];
  automationRules: Record<string, AutomationRule>;
}

export interface MetricsSummary {
  totalTasks: number;
  openTasks: number;
  completedTasks: number;
  blockedTasks: number;
  overdueTasks: number;
  dueTodayTasks: number;
  activeProjectCount: number;
  completionRate: number;
  averageQuality: number;
  focusMinutesToday: number;
  averageTaskScore: number;
  chaosIndex: number;
}

export interface TaskScoreBreakdown {
  total: number;
  urgency: number;
  strategic: number;
  energyFit: number;
  riskPenalty: number;
  novelty: number;
  reward: number;
  blockagePenalty: number;
}

export type Command =
  | {
      type: "task/create";
      payload: {
        title: string;
        description: string;
        projectId: string;
        priority: PriorityBand;
        energy: EnergyBand;
        dueAt: string | null;
        tagIds: string[];
      };
    }
  | { type: "task/update-title"; payload: { taskId: string; title: string } }
  | { type: "task/update-description"; payload: { taskId: string; description: string } }
  | { type: "task/toggle-checkpoint"; payload: { taskId: string; checkpointId: string } }
  | { type: "task/add-checkpoint"; payload: { taskId: string; label: string } }
  | { type: "task/set-status"; payload: { taskId: string; status: TaskStatus } }
  | { type: "task/set-priority"; payload: { taskId: string; priority: PriorityBand } }
  | { type: "task/set-energy"; payload: { taskId: string; energy: EnergyBand } }
  | { type: "task/set-due-date"; payload: { taskId: string; dueAt: string | null } }
  | { type: "task/toggle-archive"; payload: { taskId: string } }
  | { type: "task/link-dependency"; payload: { fromTaskId: string; toTaskId: string } }
  | { type: "task/unlink-dependency"; payload: { fromTaskId: string; toTaskId: string } }
  | { type: "task/log-focus-minutes"; payload: { taskId: string; minutes: number } }
  | { type: "task/complete"; payload: { taskId: string } }
  | { type: "task/reopen"; payload: { taskId: string } }
  | { type: "project/create"; payload: { name: string; summary: string; color: string; icon: string } }
  | { type: "project/update"; payload: { projectId: string; name: string; summary: string } }
  | { type: "project/archive"; payload: { projectId: string } }
  | { type: "tag/create"; payload: { label: string; color: string; scoreModifier: number } }
  | { type: "rule/toggle"; payload: { ruleId: string } }
  | { type: "ui/set-view"; payload: { view: ViewMode } }
  | { type: "ui/set-query"; payload: { query: string } }
  | { type: "ui/set-project-filter"; payload: { projectId: string | "all" } }
  | { type: "ui/set-selected-task"; payload: { taskId: string | null } }
  | { type: "ui/set-sort"; payload: { sortMode: SortMode } }
  | { type: "ui/toggle-compact" }
  | { type: "ui/toggle-command-palette" }
  | { type: "settings/toggle-dark-mode" }
  | { type: "settings/update-score-weight"; payload: { key: keyof ScoreWeights; value: number } }
  | {
      type: "session/start";
      payload: { taskId: string | null; durationMinutes: number };
    }
  | { type: "session/finish"; payload: { sessionId: string; interruptionCount: number; quality: number } }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "daily-rollover" }
  | { type: "import-state"; payload: { state: AppState } };

export const STORAGE_KEY = "omnitask-hypercore-state-v3";
export const CURRENT_SCHEMA_VERSION = 3;
export const MAX_HISTORY_LENGTH = 80;

export const STATUS_ORDER: TaskStatus[] = [
  "backlog",
  "queued",
  "ready",
  "active",
  "blocked",
  "review",
  "done",
  "archived",
];

export const PRIORITY_VALUE: Record<PriorityBand, number> = {
  trivial: 1,
  normal: 2,
  important: 3,
  critical: 4,
  cosmic: 5,
};

export const ENERGY_VALUE: Record<EnergyBand, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

export const STATUS_VALUE: Record<TaskStatus, number> = {
  backlog: 1,
  queued: 2,
  ready: 3,
  active: 4,
  blocked: 0,
  review: 3,
  done: 5,
  archived: -1,
};

const DEFAULT_SCORE_WEIGHTS: ScoreWeights = {
  urgency: 1.4,
  strategic: 1.1,
  energyFit: 0.9,
  risk: 1.2,
  novelty: 0.4,
  reward: 0.8,
  blockagePenalty: 1.5,
};

const DEFAULT_SETTINGS: SettingsState = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  timezone: "America/Los_Angeles",
  darkMode: false,
  autoSchedule: true,
  pomodoroMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  dailyFocusTarget: 180,
  scoreWeights: DEFAULT_SCORE_WEIGHTS,
};

const DEFAULT_UI: UiState = {
  activeView: "mission-control",
  selectedTaskId: null,
  selectedProjectId: "all",
  query: "",
  showCommandPalette: false,
  showCompleted: true,
  sortMode: "quantum-score",
  compactCards: false,
  inspectionMode: "none",
  debugExpanded: false,
  commandDraft: "",
};

const ISO_DAY = 24 * 60 * 60 * 1000;

export function createId(prefix: string): string {
  const token = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${token}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function toDateOnlyKey(value: string): string {
  return value.slice(0, 10);
}

export function safeNumber(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

export function clamp(value: number, min: number, max: number): number {
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}

export function computeMinutesFromIso(startIso: string, endIso: string): number {
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  return Math.max(0, Math.floor(ms / 60000));
}

export function getDaysUntil(dateIso: string | null): number | null {
  if (!dateIso) {
    return null;
  }
  const now = Date.now();
  const then = new Date(dateIso).getTime();
  return Math.ceil((then - now) / ISO_DAY);
}

export function deepCloneSnapshot(state: AppState): AppStateSnapshot {
  return {
    tasks: structuredClone(state.tasks),
    projects: structuredClone(state.projects),
    tags: structuredClone(state.tags),
    rituals: structuredClone(state.rituals),
    sessions: structuredClone(state.sessions),
    achievements: structuredClone(state.achievements),
    chronicle: structuredClone(state.chronicle),
    automationRules: structuredClone(state.automationRules),
  };
}

export function applySnapshot(state: AppState, snapshot: AppStateSnapshot): AppState {
  return {
    ...state,
    tasks: structuredClone(snapshot.tasks),
    projects: structuredClone(snapshot.projects),
    tags: structuredClone(snapshot.tags),
    rituals: structuredClone(snapshot.rituals),
    sessions: structuredClone(snapshot.sessions),
    achievements: structuredClone(snapshot.achievements),
    chronicle: structuredClone(snapshot.chronicle),
    automationRules: structuredClone(snapshot.automationRules),
  };
}

export function withHistory(state: AppState): AppState {
  const snapshot = deepCloneSnapshot(state);
  const nextUndo = [...state.undoStack, snapshot].slice(-MAX_HISTORY_LENGTH);
  return {
    ...state,
    undoStack: nextUndo,
    redoStack: [],
  };
}

export function pushChronicle(
  chronicle: ChronicleEvent[],
  type: string,
  payload: string,
  actor = "system",
): ChronicleEvent[] {
  const entry: ChronicleEvent = {
    id: createId("evt"),
    timestamp: nowIso(),
    actor,
    type,
    payload,
  };
  return [...chronicle, entry].slice(-400);
}

export function computeTaskScore(
  task: TaskEntity,
  state: AppState,
  weights: ScoreWeights = state.settings.scoreWeights,
): TaskScoreBreakdown {
  const daysUntil = getDaysUntil(task.dueAt);
  const urgencyBase = daysUntil === null ? 3 : clamp(12 - daysUntil, -8, 16);
  const urgency = urgencyBase * weights.urgency;

  const project = state.projects[task.projectId];
  const strategicBase = project ? project.strategicWeight : 1;
  const strategic = strategicBase * PRIORITY_VALUE[task.priority] * weights.strategic;

  const energyFitBase = 4 - Math.abs(ENERGY_VALUE[task.energy] - 2);
  const energyFit = energyFitBase * weights.energyFit;

  const riskPenalty = task.riskLevel * weights.risk;
  const novelty = task.noveltyIndex * weights.novelty;
  const reward = task.rewardPoints * 0.25 * weights.reward;

  const blockedCount = task.blockedByIds.filter((id) => {
    const blocker = state.tasks[id];
    return blocker && blocker.status !== "done" && !blocker.archived;
  }).length;
  const blockagePenalty = blockedCount * weights.blockagePenalty;

  const total = urgency + strategic + energyFit + novelty + reward - riskPenalty - blockagePenalty;
  return {
    total,
    urgency,
    strategic,
    energyFit,
    riskPenalty,
    novelty,
    reward,
    blockagePenalty,
  };
}

export function computeChaosIndex(state: AppState): number {
  const tasks = Object.values(state.tasks).filter((task) => !task.archived);
  if (tasks.length === 0) {
    return 0;
  }
  let sum = 0;
  for (const task of tasks) {
    const blockedWeight = task.blockedByIds.length * 2;
    const overdueWeight = getDaysUntil(task.dueAt) !== null && getDaysUntil(task.dueAt)! < 0 ? 4 : 0;
    const statusWeight = task.status === "blocked" ? 3 : task.status === "active" ? -1 : 1;
    sum += blockedWeight + overdueWeight + statusWeight + task.cognitiveLoad;
  }
  return Number((sum / tasks.length).toFixed(2));
}

export function computeMetrics(state: AppState): MetricsSummary {
  const taskList = Object.values(state.tasks).filter((task) => !task.archived);
  const openTasks = taskList.filter((task) => task.status !== "done").length;
  const completedTasks = taskList.filter((task) => task.status === "done").length;
  const blockedTasks = taskList.filter((task) => task.status === "blocked").length;
  const overdueTasks = taskList.filter((task) => {
    const days = getDaysUntil(task.dueAt);
    return days !== null && days < 0 && task.status !== "done";
  }).length;
  const dueTodayTasks = taskList.filter((task) => {
    const days = getDaysUntil(task.dueAt);
    return days === 0;
  }).length;
  const completionRate = taskList.length === 0 ? 0 : completedTasks / taskList.length;
  const averageQuality =
    taskList.length === 0
      ? 0
      : taskList.reduce((sum, task) => {
          return sum + task.qualityScore;
        }, 0) / taskList.length;

  const todayKey = toDateOnlyKey(nowIso());
  const focusMinutesToday = state.sessions.reduce((sum, session) => {
    if (toDateOnlyKey(session.startedAt) === todayKey) {
      return sum + session.durationMinutes;
    }
    return sum;
  }, 0);

  const averageTaskScore =
    taskList.length === 0
      ? 0
      : taskList.reduce((sum, task) => {
          const score = computeTaskScore(task, state).total;
          return sum + score;
        }, 0) / taskList.length;

  const activeProjectCount = Object.values(state.projects).filter((project) => !project.archived).length;

  return {
    totalTasks: taskList.length,
    openTasks,
    completedTasks,
    blockedTasks,
    overdueTasks,
    dueTodayTasks,
    activeProjectCount,
    completionRate,
    averageQuality: Number(averageQuality.toFixed(2)),
    focusMinutesToday,
    averageTaskScore: Number(averageTaskScore.toFixed(2)),
    chaosIndex: computeChaosIndex(state),
  };
}

export interface FilterToken {
  key: string;
  value: string;
  negated: boolean;
}

export function parseQuery(query: string): { tokens: FilterToken[]; freeText: string[] } {
  const parts = query
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const tokens: FilterToken[] = [];
  const freeText: string[] = [];

  for (const part of parts) {
    const negated = part.startsWith("!");
    const normalized = negated ? part.slice(1) : part;
    const [key, value] = normalized.split(":");
    if (key && value) {
      tokens.push({
        key: key.toLowerCase(),
        value: value.toLowerCase(),
        negated,
      });
    } else {
      freeText.push(normalized.toLowerCase());
    }
  }
  return { tokens, freeText };
}

export function matchesTaskQuery(task: TaskEntity, state: AppState, query: string): boolean {
  if (!query.trim()) {
    return true;
  }
  const { tokens, freeText } = parseQuery(query);
  const project = state.projects[task.projectId];
  const title = task.title.toLowerCase();
  const description = task.description.toLowerCase();
  const tagLabels = task.tagIds
    .map((tagId) => state.tags[tagId]?.label.toLowerCase() ?? "")
    .filter(Boolean);

  for (const token of tokens) {
    let matches = false;
    if (token.key === "status") {
      matches = task.status === token.value;
    }
    if (token.key === "priority") {
      matches = task.priority === token.value;
    }
    if (token.key === "energy") {
      matches = task.energy === token.value;
    }
    if (token.key === "project") {
      matches = project ? project.name.toLowerCase().includes(token.value) : false;
    }
    if (token.key === "tag") {
      matches = tagLabels.some((label) => label.includes(token.value));
    }
    if (token.key === "overdue") {
      const overdue = getDaysUntil(task.dueAt) !== null && getDaysUntil(task.dueAt)! < 0;
      matches = token.value === "true" ? overdue : !overdue;
    }
    if (token.key === "done") {
      matches = token.value === "true" ? task.status === "done" : task.status !== "done";
    }
    if (token.negated ? matches : !matches) {
      return false;
    }
  }

  for (const text of freeText) {
    const matches =
      title.includes(text) || description.includes(text) || tagLabels.some((label) => label.includes(text));
    if (!matches) {
      return false;
    }
  }
  return true;
}

export function sortTasks(tasks: TaskEntity[], state: AppState, mode: SortMode): TaskEntity[] {
  const sorted = [...tasks];
  sorted.sort((a, b) => {
    if (mode === "quantum-score") {
      return computeTaskScore(b, state).total - computeTaskScore(a, state).total;
    }
    if (mode === "due-date") {
      const aDue = a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
      const bDue = b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
      return aDue - bDue;
    }
    if (mode === "energy-ascending") {
      return ENERGY_VALUE[a.energy] - ENERGY_VALUE[b.energy];
    }
    if (mode === "energy-descending") {
      return ENERGY_VALUE[b.energy] - ENERGY_VALUE[a.energy];
    }
    if (mode === "alphabetical") {
      return a.title.localeCompare(b.title);
    }
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
  return sorted;
}

export function buildDependencyLinks(tasks: Record<string, TaskEntity>): DependencyLink[] {
  const links: DependencyLink[] = [];
  for (const task of Object.values(tasks)) {
    for (const dependencyId of task.blockedByIds) {
      if (!tasks[dependencyId]) {
        continue;
      }
      links.push({
        fromTaskId: dependencyId,
        toTaskId: task.id,
        confidence: clamp(0.5 + task.riskLevel / 10, 0.2, 0.95),
        rationale: "Derived from explicit blocker relation",
      });
    }
  }
  return links;
}

export function findCriticalPath(tasks: Record<string, TaskEntity>): string[] {
  const links = buildDependencyLinks(tasks);
  const incoming = new Map<string, number>();
  const outgoing = new Map<string, string[]>();
  const allIds = Object.keys(tasks);

  for (const id of allIds) {
    incoming.set(id, 0);
    outgoing.set(id, []);
  }
  for (const link of links) {
    incoming.set(link.toTaskId, (incoming.get(link.toTaskId) ?? 0) + 1);
    outgoing.set(link.fromTaskId, [...(outgoing.get(link.fromTaskId) ?? []), link.toTaskId]);
  }

  const queue = allIds.filter((id) => (incoming.get(id) ?? 0) === 0);
  const order: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    order.push(current);
    for (const next of outgoing.get(current) ?? []) {
      const updated = (incoming.get(next) ?? 1) - 1;
      incoming.set(next, updated);
      if (updated === 0) {
        queue.push(next);
      }
    }
  }

  if (order.length !== allIds.length) {
    return allIds.slice(0, 8);
  }

  const distance = new Map<string, number>();
  const parent = new Map<string, string | null>();
  for (const id of order) {
    distance.set(id, 0);
    parent.set(id, null);
  }

  for (const id of order) {
    const currentDist = distance.get(id) ?? 0;
    for (const next of outgoing.get(id) ?? []) {
      const nextDist = currentDist + 1;
      if (nextDist > (distance.get(next) ?? 0)) {
        distance.set(next, nextDist);
        parent.set(next, id);
      }
    }
  }

  let tail: string | null = null;
  let maxDist = -1;
  for (const [id, dist] of distance.entries()) {
    if (dist > maxDist) {
      maxDist = dist;
      tail = id;
    }
  }

  if (!tail) {
    return [];
  }

  const path: string[] = [];
  let cursor: string | null = tail;
  while (cursor) {
    path.push(cursor);
    cursor = parent.get(cursor) ?? null;
  }
  return path.reverse();
}

export function summarizeProjectMomentum(state: AppState): Array<{
  projectId: string;
  name: string;
  openTasks: number;
  completedTasks: number;
  momentumScore: number;
}> {
  const rows: Array<{
    projectId: string;
    name: string;
    openTasks: number;
    completedTasks: number;
    momentumScore: number;
  }> = [];

  for (const project of Object.values(state.projects)) {
    if (project.archived) {
      continue;
    }
    const tasks = Object.values(state.tasks).filter((task) => task.projectId === project.id && !task.archived);
    const openTasks = tasks.filter((task) => task.status !== "done").length;
    const completedTasks = tasks.filter((task) => task.status === "done").length;
    const totalScore = tasks.reduce((sum, task) => sum + computeTaskScore(task, state).total, 0);
    const momentumScore =
      tasks.length === 0
        ? 0
        : Number(
            (
              (completedTasks * 2 + totalScore / tasks.length + project.velocityTarget / 6 - openTasks / 4) /
              3
            ).toFixed(2),
          );
    rows.push({
      projectId: project.id,
      name: project.name,
      openTasks,
      completedTasks,
      momentumScore,
    });
  }

  rows.sort((a, b) => b.momentumScore - a.momentumScore);
  return rows;
}

export function normalizeTask(task: TaskEntity): TaskEntity {
  return {
    ...task,
    checkpoints: task.checkpoints.map((checkpoint) => ({
      ...checkpoint,
      completed: Boolean(checkpoint.completed),
      completedAt: checkpoint.completed ? checkpoint.completedAt ?? task.updatedAt : null,
    })),
    estimateMinutes: clamp(safeNumber(task.estimateMinutes, 30), 5, 600),
    actualMinutes: clamp(safeNumber(task.actualMinutes, 0), 0, 20000),
    qualityScore: clamp(safeNumber(task.qualityScore, 5), 0, 10),
    riskLevel: clamp(safeNumber(task.riskLevel, 3), 0, 10),
    noveltyIndex: clamp(safeNumber(task.noveltyIndex, 3), 0, 10),
    cognitiveLoad: clamp(safeNumber(task.cognitiveLoad, 3), 0, 10),
    rewardPoints: clamp(safeNumber(task.rewardPoints, 10), 0, 1000),
  };
}

export function runMigrations(raw: unknown): AppState | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const candidate = raw as Partial<AppState>;
  if (!candidate.settings || !candidate.tasks || !candidate.projects || !candidate.tags) {
    return null;
  }

  const schemaVersion = safeNumber(candidate.settings.schemaVersion ?? 1, 1);
  const migratedSettings: SettingsState = {
    ...DEFAULT_SETTINGS,
    ...candidate.settings,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    scoreWeights: {
      ...DEFAULT_SCORE_WEIGHTS,
      ...(candidate.settings.scoreWeights ?? {}),
    },
  };

  const migratedTasks: Record<string, TaskEntity> = {};
  for (const [taskId, task] of Object.entries(candidate.tasks ?? {})) {
    const base = task as TaskEntity;
    migratedTasks[taskId] = normalizeTask({
      ...base,
      recurrence: {
        enabled: base.recurrence?.enabled ?? false,
        cadenceDays: base.recurrence?.cadenceDays ?? 7,
        carryOverStrategy: base.recurrence?.carryOverStrategy ?? "duplicate",
        lastExpandedAt: base.recurrence?.lastExpandedAt ?? null,
      },
      archived: base.archived ?? base.status === "archived",
      childIds: base.childIds ?? [],
      blockedByIds: base.blockedByIds ?? [],
      blocksIds: base.blocksIds ?? [],
      tagIds: base.tagIds ?? [],
      checkpoints: base.checkpoints ?? [],
      updatedAt: base.updatedAt ?? base.createdAt ?? nowIso(),
      createdAt: base.createdAt ?? nowIso(),
      focusStreak: safeNumber(base.focusStreak, 0),
      parentId: base.parentId ?? null,
      completedAt: base.completedAt ?? null,
      dueAt: base.dueAt ?? null,
      startAt: base.startAt ?? null,
      status: base.status ?? "backlog",
      title: base.title ?? "Untitled task",
      description: base.description ?? "",
      priority: base.priority ?? "normal",
      energy: base.energy ?? "medium",
      projectId: base.projectId,
      id: base.id ?? taskId,
    });
  }

  const migrated: AppState = {
    tasks: migratedTasks,
    projects: structuredClone((candidate.projects as Record<string, ProjectEntity>) ?? {}),
    tags: structuredClone((candidate.tags as Record<string, TagEntity>) ?? {}),
    rituals: structuredClone((candidate.rituals as Record<string, RitualEntity>) ?? {}),
    sessions: structuredClone((candidate.sessions as FocusSession[]) ?? []),
    achievements: structuredClone((candidate.achievements as Record<string, Achievement>) ?? {}),
    chronicle: structuredClone((candidate.chronicle as ChronicleEvent[]) ?? []),
    automationRules: structuredClone((candidate.automationRules as Record<string, AutomationRule>) ?? {}),
    undoStack: [],
    redoStack: [],
    ui: {
      ...DEFAULT_UI,
      ...(candidate.ui ?? {}),
      showCommandPalette: false,
    },
    settings: migratedSettings,
  };

  if (schemaVersion < 3) {
    migrated.settings.autoSchedule = true;
    migrated.chronicle = pushChronicle(
      migrated.chronicle,
      "migration",
      `State migrated from schema v${schemaVersion} to v${CURRENT_SCHEMA_VERSION}`,
    );
  }
  return migrated;
}

export function serializeState(state: AppState): string {
  return JSON.stringify({
    ...state,
    undoStack: [],
    redoStack: [],
    ui: {
      ...state.ui,
      showCommandPalette: false,
      commandDraft: "",
    },
  });
}

export function applyRecurringTasks(state: AppState): AppState {
  let next = state;
  for (const task of Object.values(state.tasks)) {
    if (!task.recurrence.enabled || task.status !== "done" || task.archived) {
      continue;
    }
    if (!task.completedAt) {
      continue;
    }
    const completedAt = new Date(task.completedAt).getTime();
    const cadenceMs = task.recurrence.cadenceDays * ISO_DAY;
    const nextTime = completedAt + cadenceMs;
    if (Date.now() < nextTime) {
      continue;
    }
    if (task.recurrence.lastExpandedAt && new Date(task.recurrence.lastExpandedAt).getTime() > completedAt) {
      continue;
    }

    const newTaskId = createId("task");
    const duplicated: TaskEntity = {
      ...task,
      id: newTaskId,
      title: `${task.title} (Recurring)`,
      status: "queued",
      completedAt: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      actualMinutes: 0,
      focusStreak: 0,
      checkpoints: task.checkpoints.map((checkpoint) => ({
        ...checkpoint,
        id: createId("chk"),
        completed: false,
        completedAt: null,
      })),
      recurrence: {
        ...task.recurrence,
        lastExpandedAt: nowIso(),
      },
    };

    next = withHistory(next);
    next = {
      ...next,
      tasks: {
        ...next.tasks,
        [newTaskId]: duplicated,
        [task.id]: {
          ...next.tasks[task.id],
          recurrence: {
            ...next.tasks[task.id].recurrence,
            lastExpandedAt: nowIso(),
          },
        },
      },
      chronicle: pushChronicle(next.chronicle, "recurrence", `Expanded recurring task: ${task.title}`),
    };
  }
  return next;
}

export function tryUnlockAchievements(state: AppState): AppState {
  const nextAchievements = structuredClone(state.achievements);
  const completedCount = Object.values(state.tasks).filter((task) => task.status === "done").length;
  const focusMinutes = state.sessions.reduce((sum, session) => sum + session.durationMinutes, 0);
  const openCount = Object.values(state.tasks).filter((task) => task.status !== "done" && !task.archived).length;

  const tracker: Array<{ id: string; progress: number }> = [
    { id: "first-blood", progress: completedCount },
    { id: "deep-work-500", progress: focusMinutes },
    { id: "entropy-master", progress: openCount < 10 ? 1 : 0 },
  ];

  for (const item of tracker) {
    const achievement = nextAchievements[item.id];
    if (!achievement) {
      continue;
    }
    achievement.progress = item.progress;
    if (!achievement.unlockedAt && item.progress >= achievement.target) {
      achievement.unlockedAt = nowIso();
    }
  }

  return {
    ...state,
    achievements: nextAchievements,
  };
}

function linkDependencyTasks(tasks: Record<string, TaskEntity>, fromTaskId: string, toTaskId: string): Record<string, TaskEntity> {
  const from = tasks[fromTaskId];
  const to = tasks[toTaskId];
  if (!from || !to || fromTaskId === toTaskId) {
    return tasks;
  }
  const fromUpdated: TaskEntity = {
    ...from,
    blocksIds: Array.from(new Set([...from.blocksIds, toTaskId])),
    updatedAt: nowIso(),
  };
  const toUpdated: TaskEntity = {
    ...to,
    blockedByIds: Array.from(new Set([...to.blockedByIds, fromTaskId])),
    updatedAt: nowIso(),
    status: to.status === "done" ? "done" : "blocked",
  };
  return {
    ...tasks,
    [fromTaskId]: fromUpdated,
    [toTaskId]: toUpdated,
  };
}

function unlinkDependencyTasks(tasks: Record<string, TaskEntity>, fromTaskId: string, toTaskId: string): Record<string, TaskEntity> {
  const from = tasks[fromTaskId];
  const to = tasks[toTaskId];
  if (!from || !to) {
    return tasks;
  }
  const nextToBlockedBy = to.blockedByIds.filter((id) => id !== fromTaskId);
  const toStatus = to.status === "blocked" && nextToBlockedBy.length === 0 ? "ready" : to.status;

  return {
    ...tasks,
    [fromTaskId]: {
      ...from,
      blocksIds: from.blocksIds.filter((id) => id !== toTaskId),
      updatedAt: nowIso(),
    },
    [toTaskId]: {
      ...to,
      blockedByIds: nextToBlockedBy,
      status: toStatus,
      updatedAt: nowIso(),
    },
  };
}

export function reduceState(state: AppState, command: Command): AppState {
  if (command.type === "undo") {
    const last = state.undoStack[state.undoStack.length - 1];
    if (!last) {
      return state;
    }
    const currentSnapshot = deepCloneSnapshot(state);
    return {
      ...applySnapshot(state, last),
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack, currentSnapshot].slice(-MAX_HISTORY_LENGTH),
      chronicle: pushChronicle(state.chronicle, "history", "Undo executed"),
    };
  }

  if (command.type === "redo") {
    const last = state.redoStack[state.redoStack.length - 1];
    if (!last) {
      return state;
    }
    const currentSnapshot = deepCloneSnapshot(state);
    return {
      ...applySnapshot(state, last),
      undoStack: [...state.undoStack, currentSnapshot].slice(-MAX_HISTORY_LENGTH),
      redoStack: state.redoStack.slice(0, -1),
      chronicle: pushChronicle(state.chronicle, "history", "Redo executed"),
    };
  }

  if (command.type === "import-state") {
    const imported = runMigrations(command.payload.state);
    if (!imported) {
      return state;
    }
    return {
      ...imported,
      chronicle: pushChronicle(imported.chronicle, "import", "State imported"),
    };
  }

  let nextState = withHistory(state);

  switch (command.type) {
    case "task/create": {
      const id = createId("task");
      const now = nowIso();
      const task: TaskEntity = {
        id,
        title: command.payload.title.trim() || "Untitled Task",
        description: command.payload.description.trim(),
        status: "queued",
        priority: command.payload.priority,
        energy: command.payload.energy,
        createdAt: now,
        updatedAt: now,
        dueAt: command.payload.dueAt,
        startAt: null,
        completedAt: null,
        estimateMinutes: 30,
        actualMinutes: 0,
        focusStreak: 0,
        qualityScore: 5,
        projectId: command.payload.projectId,
        parentId: null,
        childIds: [],
        blockedByIds: [],
        blocksIds: [],
        tagIds: command.payload.tagIds,
        checkpoints: [],
        recurrence: {
          enabled: false,
          cadenceDays: 7,
          carryOverStrategy: "duplicate",
          lastExpandedAt: null,
        },
        riskLevel: 3,
        noveltyIndex: 3,
        cognitiveLoad: 3,
        rewardPoints: 20,
        archived: false,
      };
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [id]: task,
        },
        ui: {
          ...nextState.ui,
          selectedTaskId: id,
        },
        chronicle: pushChronicle(nextState.chronicle, "task", `Created task "${task.title}"`, "user"),
      };
      break;
    }
    case "task/update-title": {
      const task = nextState.tasks[command.payload.taskId];
      if (!task) {
        return state;
      }
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [task.id]: {
            ...task,
            title: command.payload.title,
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "task/update-description": {
      const task = nextState.tasks[command.payload.taskId];
      if (!task) {
        return state;
      }
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [task.id]: {
            ...task,
            description: command.payload.description,
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "task/toggle-checkpoint": {
      const task = nextState.tasks[command.payload.taskId];
      if (!task) {
        return state;
      }
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [task.id]: {
            ...task,
            checkpoints: task.checkpoints.map((checkpoint) => {
              if (checkpoint.id !== command.payload.checkpointId) {
                return checkpoint;
              }
              const completed = !checkpoint.completed;
              return {
                ...checkpoint,
                completed,
                completedAt: completed ? nowIso() : null,
              };
            }),
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "task/add-checkpoint": {
      const task = nextState.tasks[command.payload.taskId];
      if (!task || !command.payload.label.trim()) {
        return state;
      }
      const checkpoint: Checkpoint = {
        id: createId("chk"),
        label: command.payload.label.trim(),
        completed: false,
        createdAt: nowIso(),
        completedAt: null,
      };
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [task.id]: {
            ...task,
            checkpoints: [...task.checkpoints, checkpoint],
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "task/set-status": {
      const task = nextState.tasks[command.payload.taskId];
      if (!task) {
        return state;
      }
      const status = command.payload.status;
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [task.id]: {
            ...task,
            status,
            completedAt: status === "done" ? nowIso() : null,
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "task/set-priority": {
      const task = nextState.tasks[command.payload.taskId];
      if (!task) {
        return state;
      }
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [task.id]: {
            ...task,
            priority: command.payload.priority,
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "task/set-energy": {
      const task = nextState.tasks[command.payload.taskId];
      if (!task) {
        return state;
      }
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [task.id]: {
            ...task,
            energy: command.payload.energy,
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "task/set-due-date": {
      const task = nextState.tasks[command.payload.taskId];
      if (!task) {
        return state;
      }
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [task.id]: {
            ...task,
            dueAt: command.payload.dueAt,
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "task/toggle-archive": {
      const task = nextState.tasks[command.payload.taskId];
      if (!task) {
        return state;
      }
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [task.id]: {
            ...task,
            archived: !task.archived,
            status: !task.archived ? "archived" : "queued",
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "task/link-dependency": {
      nextState = {
        ...nextState,
        tasks: linkDependencyTasks(
          nextState.tasks,
          command.payload.fromTaskId,
          command.payload.toTaskId,
        ),
      };
      break;
    }
    case "task/unlink-dependency": {
      nextState = {
        ...nextState,
        tasks: unlinkDependencyTasks(
          nextState.tasks,
          command.payload.fromTaskId,
          command.payload.toTaskId,
        ),
      };
      break;
    }
    case "task/log-focus-minutes": {
      const task = nextState.tasks[command.payload.taskId];
      if (!task) {
        return state;
      }
      const minutes = clamp(command.payload.minutes, 1, 240);
      const qualityBoost = clamp(minutes / 60, 0, 2);
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [task.id]: {
            ...task,
            actualMinutes: task.actualMinutes + minutes,
            focusStreak: task.focusStreak + 1,
            qualityScore: clamp(task.qualityScore + qualityBoost, 0, 10),
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "task/complete": {
      const task = nextState.tasks[command.payload.taskId];
      if (!task) {
        return state;
      }
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [task.id]: {
            ...task,
            status: "done",
            completedAt: nowIso(),
            updatedAt: nowIso(),
            rewardPoints: task.rewardPoints + 5,
          },
        },
        chronicle: pushChronicle(nextState.chronicle, "task", `Completed "${task.title}"`, "user"),
      };
      break;
    }
    case "task/reopen": {
      const task = nextState.tasks[command.payload.taskId];
      if (!task) {
        return state;
      }
      nextState = {
        ...nextState,
        tasks: {
          ...nextState.tasks,
          [task.id]: {
            ...task,
            status: "queued",
            completedAt: null,
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "project/create": {
      const id = createId("prj");
      const now = nowIso();
      const project: ProjectEntity = {
        id,
        name: command.payload.name.trim() || "Untitled Project",
        summary: command.payload.summary.trim(),
        color: command.payload.color,
        icon: command.payload.icon,
        createdAt: now,
        updatedAt: now,
        velocityTarget: 12,
        wipLimit: 8,
        strategicWeight: 3,
        archived: false,
      };
      nextState = {
        ...nextState,
        projects: {
          ...nextState.projects,
          [id]: project,
        },
        chronicle: pushChronicle(nextState.chronicle, "project", `Created project "${project.name}"`, "user"),
      };
      break;
    }
    case "project/update": {
      const project = nextState.projects[command.payload.projectId];
      if (!project) {
        return state;
      }
      nextState = {
        ...nextState,
        projects: {
          ...nextState.projects,
          [project.id]: {
            ...project,
            name: command.payload.name,
            summary: command.payload.summary,
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "project/archive": {
      const project = nextState.projects[command.payload.projectId];
      if (!project) {
        return state;
      }
      nextState = {
        ...nextState,
        projects: {
          ...nextState.projects,
          [project.id]: {
            ...project,
            archived: true,
            updatedAt: nowIso(),
          },
        },
      };
      break;
    }
    case "tag/create": {
      const id = createId("tag");
      const tag: TagEntity = {
        id,
        label: command.payload.label.trim() || "untitled",
        color: command.payload.color,
        scoreModifier: command.payload.scoreModifier,
      };
      nextState = {
        ...nextState,
        tags: {
          ...nextState.tags,
          [id]: tag,
        },
      };
      break;
    }
    case "rule/toggle": {
      const rule = nextState.automationRules[command.payload.ruleId];
      if (!rule) {
        return state;
      }
      nextState = {
        ...nextState,
        automationRules: {
          ...nextState.automationRules,
          [rule.id]: {
            ...rule,
            enabled: !rule.enabled,
          },
        },
      };
      break;
    }
    case "ui/set-view": {
      nextState = {
        ...nextState,
        ui: {
          ...nextState.ui,
          activeView: command.payload.view,
        },
      };
      break;
    }
    case "ui/set-query": {
      nextState = {
        ...nextState,
        ui: {
          ...nextState.ui,
          query: command.payload.query,
        },
      };
      break;
    }
    case "ui/set-project-filter": {
      nextState = {
        ...nextState,
        ui: {
          ...nextState.ui,
          selectedProjectId: command.payload.projectId,
        },
      };
      break;
    }
    case "ui/set-selected-task": {
      nextState = {
        ...nextState,
        ui: {
          ...nextState.ui,
          selectedTaskId: command.payload.taskId,
        },
      };
      break;
    }
    case "ui/set-sort": {
      nextState = {
        ...nextState,
        ui: {
          ...nextState.ui,
          sortMode: command.payload.sortMode,
        },
      };
      break;
    }
    case "ui/toggle-compact": {
      nextState = {
        ...nextState,
        ui: {
          ...nextState.ui,
          compactCards: !nextState.ui.compactCards,
        },
      };
      break;
    }
    case "ui/toggle-command-palette": {
      nextState = {
        ...nextState,
        ui: {
          ...nextState.ui,
          showCommandPalette: !nextState.ui.showCommandPalette,
        },
      };
      break;
    }
    case "settings/toggle-dark-mode": {
      nextState = {
        ...nextState,
        settings: {
          ...nextState.settings,
          darkMode: !nextState.settings.darkMode,
        },
      };
      break;
    }
    case "settings/update-score-weight": {
      nextState = {
        ...nextState,
        settings: {
          ...nextState.settings,
          scoreWeights: {
            ...nextState.settings.scoreWeights,
            [command.payload.key]: clamp(command.payload.value, 0, 4),
          },
        },
      };
      break;
    }
    case "session/start": {
      const session: FocusSession = {
        id: createId("session"),
        taskId: command.payload.taskId,
        startedAt: nowIso(),
        endedAt: null,
        durationMinutes: command.payload.durationMinutes,
        interruptionCount: 0,
        quality: 0,
      };
      nextState = {
        ...nextState,
        sessions: [...nextState.sessions, session],
        chronicle: pushChronicle(nextState.chronicle, "session", "Focus session started", "user"),
      };
      break;
    }
    case "session/finish": {
      const session = nextState.sessions.find((item) => item.id === command.payload.sessionId);
      if (!session || session.endedAt) {
        return state;
      }
      const endedAt = nowIso();
      const realizedMinutes = computeMinutesFromIso(session.startedAt, endedAt);
      const finishedSession: FocusSession = {
        ...session,
        endedAt,
        durationMinutes: realizedMinutes || session.durationMinutes,
        interruptionCount: command.payload.interruptionCount,
        quality: clamp(command.payload.quality, 0, 10),
      };

      const sessions = nextState.sessions.map((item) => (item.id === finishedSession.id ? finishedSession : item));
      const taskId = finishedSession.taskId;
      const task = taskId ? nextState.tasks[taskId] : null;
      let tasks = nextState.tasks;
      if (task) {
        tasks = {
          ...tasks,
          [task.id]: {
            ...task,
            actualMinutes: task.actualMinutes + finishedSession.durationMinutes,
            focusStreak: task.focusStreak + 1,
            updatedAt: nowIso(),
          },
        };
      }
      nextState = {
        ...nextState,
        sessions,
        tasks,
        chronicle: pushChronicle(nextState.chronicle, "session", "Focus session finished", "user"),
      };
      break;
    }
    case "daily-rollover": {
      let tasks = nextState.tasks;
      for (const task of Object.values(nextState.tasks)) {
        if (task.status === "active" && task.actualMinutes > task.estimateMinutes) {
          tasks = {
            ...tasks,
            [task.id]: {
              ...task,
              riskLevel: clamp(task.riskLevel + 1, 0, 10),
              updatedAt: nowIso(),
            },
          };
        }
      }
      nextState = {
        ...nextState,
        tasks,
        chronicle: pushChronicle(nextState.chronicle, "system", "Daily rollover executed"),
      };
      nextState = applyRecurringTasks(nextState);
      break;
    }
  }

  nextState = tryUnlockAchievements(nextState);
  return nextState;
}

const BASE_PROJECTS: Array<{ name: string; summary: string; color: string; icon: string; strategicWeight: number }> = [
  {
    name: "Planetary Product",
    summary: "Ship features that appear impossible but eventually work.",
    color: "#1f8a70",
    icon: "🛰️",
    strategicWeight: 5,
  },
  {
    name: "Body Maintenance",
    summary: "Move, hydrate, sleep, repeat, and pretend this is optional.",
    color: "#f2a541",
    icon: "🏃",
    strategicWeight: 4,
  },
  {
    name: "Intellectual Debt",
    summary: "Unread articles, half-started books, and technical rabbit holes.",
    color: "#4f5d75",
    icon: "📚",
    strategicWeight: 3,
  },
  {
    name: "Ops Bureaucracy",
    summary: "Receipts, invoices, planning docs, and unreasonably complex spreadsheets.",
    color: "#ef476f",
    icon: "🧾",
    strategicWeight: 3,
  },
  {
    name: "Art & Side Quests",
    summary: "Creative experiments and small weird ideas.",
    color: "#7b2cbf",
    icon: "🎨",
    strategicWeight: 2,
  },
];

const BASE_TAGS: Array<{ label: string; color: string; scoreModifier: number }> = [
  { label: "deep-work", color: "#33415c", scoreModifier: 1.3 },
  { label: "quick-win", color: "#2ec4b6", scoreModifier: 0.9 },
  { label: "maintenance", color: "#ff9f1c", scoreModifier: 0.6 },
  { label: "high-risk", color: "#d62828", scoreModifier: 1.6 },
  { label: "long-term", color: "#560bad", scoreModifier: 1.2 },
  { label: "health", color: "#2a9d8f", scoreModifier: 1.1 },
  { label: "creative", color: "#8338ec", scoreModifier: 1.0 },
  { label: "admin", color: "#6c757d", scoreModifier: 0.4 },
  { label: "team", color: "#3a86ff", scoreModifier: 1.1 },
  { label: "solo", color: "#ff006e", scoreModifier: 0.8 },
];

const TASK_LIBRARY: Array<{
  title: string;
  description: string;
  priority: PriorityBand;
  energy: EnergyBand;
  estimateMinutes: number;
  riskLevel: number;
  noveltyIndex: number;
  cognitiveLoad: number;
  rewardPoints: number;
  status: TaskStatus;
  dueInDays: number;
}> = [
  {
    title: "Refactor the alerting pipeline to reduce false positives",
    description: "Audit every rule, define confidence gates, and build roll-forward strategy.",
    priority: "critical",
    energy: "high",
    estimateMinutes: 180,
    riskLevel: 7,
    noveltyIndex: 6,
    cognitiveLoad: 8,
    rewardPoints: 90,
    status: "active",
    dueInDays: 1,
  },
  {
    title: "Create quarterly roadmap anti-fragility appendix",
    description: "Document what breaks first under stress and how we recover.",
    priority: "important",
    energy: "medium",
    estimateMinutes: 120,
    riskLevel: 5,
    noveltyIndex: 7,
    cognitiveLoad: 7,
    rewardPoints: 70,
    status: "ready",
    dueInDays: 3,
  },
  {
    title: "Rebuild the standing desk cable management fortress",
    description: "Label every wire and remove six mystery adapters.",
    priority: "normal",
    energy: "low",
    estimateMinutes: 45,
    riskLevel: 2,
    noveltyIndex: 2,
    cognitiveLoad: 3,
    rewardPoints: 25,
    status: "queued",
    dueInDays: 5,
  },
  {
    title: "Schedule annual health screening and lab panel",
    description: "Confirm fasting instructions and insurance preauthorization.",
    priority: "important",
    energy: "low",
    estimateMinutes: 30,
    riskLevel: 4,
    noveltyIndex: 1,
    cognitiveLoad: 2,
    rewardPoints: 35,
    status: "queued",
    dueInDays: 9,
  },
  {
    title: "Publish impossible-to-understand architecture memo v6",
    description: "Every section must include sequence diagrams and rollback notes.",
    priority: "cosmic",
    energy: "high",
    estimateMinutes: 210,
    riskLevel: 8,
    noveltyIndex: 8,
    cognitiveLoad: 9,
    rewardPoints: 120,
    status: "backlog",
    dueInDays: 6,
  },
  {
    title: "Practice piano scales with metronome protocol",
    description: "Run 12 keys at 90 bpm then cool down improvisation.",
    priority: "normal",
    energy: "medium",
    estimateMinutes: 40,
    riskLevel: 1,
    noveltyIndex: 4,
    cognitiveLoad: 4,
    rewardPoints: 28,
    status: "ready",
    dueInDays: 2,
  },
  {
    title: "Implement analytics export with redaction guardrails",
    description: "CSV generation plus field-level anonymization toggles.",
    priority: "critical",
    energy: "high",
    estimateMinutes: 160,
    riskLevel: 7,
    noveltyIndex: 5,
    cognitiveLoad: 8,
    rewardPoints: 92,
    status: "blocked",
    dueInDays: 0,
  },
  {
    title: "Migrate finance receipts to sovereign archive",
    description: "Digitize last quarter and map to tax categories.",
    priority: "important",
    energy: "medium",
    estimateMinutes: 90,
    riskLevel: 3,
    noveltyIndex: 3,
    cognitiveLoad: 5,
    rewardPoints: 48,
    status: "queued",
    dueInDays: 4,
  },
  {
    title: "Run sunday prep ritual for meals and workouts",
    description: "Prep protein, vegetables, and calendar slots for sessions.",
    priority: "important",
    energy: "low",
    estimateMinutes: 75,
    riskLevel: 2,
    noveltyIndex: 2,
    cognitiveLoad: 3,
    rewardPoints: 40,
    status: "ready",
    dueInDays: 1,
  },
  {
    title: "Draft long-term reading map with topic rotations",
    description: "Balance systems design, psychology, and writing.",
    priority: "normal",
    energy: "medium",
    estimateMinutes: 55,
    riskLevel: 2,
    noveltyIndex: 5,
    cognitiveLoad: 4,
    rewardPoints: 33,
    status: "backlog",
    dueInDays: 8,
  },
  {
    title: "Repair broken home automation scene graph",
    description: "Kitchen lights should stop pretending it is midnight.",
    priority: "normal",
    energy: "high",
    estimateMinutes: 70,
    riskLevel: 4,
    noveltyIndex: 6,
    cognitiveLoad: 5,
    rewardPoints: 39,
    status: "queued",
    dueInDays: 2,
  },
  {
    title: "Rehearse speaking notes for engineering all-hands",
    description: "Keep it concise, include one controversial chart.",
    priority: "important",
    energy: "high",
    estimateMinutes: 95,
    riskLevel: 5,
    noveltyIndex: 4,
    cognitiveLoad: 6,
    rewardPoints: 56,
    status: "review",
    dueInDays: 2,
  },
  {
    title: "Automate stale-task escalation with anomaly trigger",
    description: "If idle for 6 days, reroute to chaos queue.",
    priority: "critical",
    energy: "high",
    estimateMinutes: 140,
    riskLevel: 6,
    noveltyIndex: 7,
    cognitiveLoad: 7,
    rewardPoints: 85,
    status: "active",
    dueInDays: 1,
  },
  {
    title: "Design absurdly detailed plant watering ledger",
    description: "Hydration history, humidity notes, tiny bar charts.",
    priority: "trivial",
    energy: "low",
    estimateMinutes: 35,
    riskLevel: 1,
    noveltyIndex: 5,
    cognitiveLoad: 2,
    rewardPoints: 18,
    status: "queued",
    dueInDays: 10,
  },
  {
    title: "Clean inbox until thread count is under 40",
    description: "Archive noise and schedule follow-ups immediately.",
    priority: "important",
    energy: "medium",
    estimateMinutes: 60,
    riskLevel: 3,
    noveltyIndex: 1,
    cognitiveLoad: 4,
    rewardPoints: 29,
    status: "queued",
    dueInDays: 0,
  },
];

export function createInitialState(): AppState {
  const now = Date.now();

  const projects: Record<string, ProjectEntity> = {};
  const projectIds: string[] = [];
  for (const base of BASE_PROJECTS) {
    const id = createId("prj");
    projects[id] = {
      id,
      name: base.name,
      summary: base.summary,
      color: base.color,
      icon: base.icon,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      velocityTarget: 10 + Math.floor(Math.random() * 8),
      wipLimit: 6 + Math.floor(Math.random() * 4),
      strategicWeight: base.strategicWeight,
      archived: false,
    };
    projectIds.push(id);
  }

  const tags: Record<string, TagEntity> = {};
  const tagIds: string[] = [];
  for (const base of BASE_TAGS) {
    const id = createId("tag");
    tags[id] = {
      id,
      label: base.label,
      color: base.color,
      scoreModifier: base.scoreModifier,
    };
    tagIds.push(id);
  }

  const tasks: Record<string, TaskEntity> = {};
  const taskIds: string[] = [];
  for (let index = 0; index < TASK_LIBRARY.length; index += 1) {
    const base = TASK_LIBRARY[index];
    const id = createId("task");
    const createdAt = new Date(now - (index + 1) * 60 * 60 * 1000).toISOString();
    const dueAt = new Date(now + base.dueInDays * ISO_DAY).toISOString();
    const selectedTags = [tagIds[index % tagIds.length], tagIds[(index * 2) % tagIds.length]];
    tasks[id] = {
      id,
      title: base.title,
      description: base.description,
      status: base.status,
      priority: base.priority,
      energy: base.energy,
      createdAt,
      updatedAt: createdAt,
      dueAt,
      startAt: null,
      completedAt: base.status === "done" ? createdAt : null,
      estimateMinutes: base.estimateMinutes,
      actualMinutes: Math.floor(base.estimateMinutes * (0.3 + (index % 3) * 0.25)),
      focusStreak: index % 6,
      qualityScore: clamp(4 + (index % 5), 0, 10),
      projectId: projectIds[index % projectIds.length],
      parentId: null,
      childIds: [],
      blockedByIds: [],
      blocksIds: [],
      tagIds: selectedTags,
      checkpoints: [
        {
          id: createId("chk"),
          label: "Define concrete outcome",
          completed: index % 2 === 0,
          createdAt,
          completedAt: index % 2 === 0 ? createdAt : null,
        },
        {
          id: createId("chk"),
          label: "Complete execution window",
          completed: false,
          createdAt,
          completedAt: null,
        },
      ],
      recurrence: {
        enabled: index % 7 === 0,
        cadenceDays: 7 + (index % 3),
        carryOverStrategy: "duplicate",
        lastExpandedAt: null,
      },
      riskLevel: base.riskLevel,
      noveltyIndex: base.noveltyIndex,
      cognitiveLoad: base.cognitiveLoad,
      rewardPoints: base.rewardPoints,
      archived: false,
    };
    taskIds.push(id);
  }

  if (taskIds.length > 4) {
    const a = taskIds[1];
    const b = taskIds[6];
    const c = taskIds[9];
    tasks[a].blocksIds = [b];
    tasks[b].blockedByIds = [a];
    tasks[b].status = "blocked";
    tasks[b].blocksIds = [c];
    tasks[c].blockedByIds = [b];
  }

  const rituals: Record<string, RitualEntity> = {
    "ritual-morning-sync": {
      id: "ritual-morning-sync",
      name: "Morning Strategic Sync",
      scheduleHint: "Weekdays 08:10",
      reward: 14,
      durationMinutes: 20,
      taskIds: taskIds.slice(0, 3),
      enabled: true,
    },
    "ritual-deep-dive": {
      id: "ritual-deep-dive",
      name: "Deep Dive Block",
      scheduleHint: "Weekdays 13:30",
      reward: 22,
      durationMinutes: 90,
      taskIds: taskIds.slice(3, 7),
      enabled: true,
    },
    "ritual-retro": {
      id: "ritual-retro",
      name: "Daily Retro",
      scheduleHint: "Daily 18:00",
      reward: 10,
      durationMinutes: 15,
      taskIds: taskIds.slice(7, 10),
      enabled: true,
    },
  };

  const achievements: Record<string, Achievement> = {
    "first-blood": {
      id: "first-blood",
      label: "First Blood",
      description: "Complete your first task.",
      unlockedAt: null,
      progress: 0,
      target: 1,
    },
    "deep-work-500": {
      id: "deep-work-500",
      label: "Monastic 500",
      description: "Accumulate 500 focus minutes.",
      unlockedAt: null,
      progress: 0,
      target: 500,
    },
    "entropy-master": {
      id: "entropy-master",
      label: "Entropy Master",
      description: "Keep fewer than 10 open tasks.",
      unlockedAt: null,
      progress: 0,
      target: 1,
    },
  };

  const automationRules: Record<string, AutomationRule> = {
    "rule-stale-escalation": {
      id: "rule-stale-escalation",
      name: "Stale Task Escalation",
      enabled: true,
      trigger: "stale-task",
      condition: "task.updatedAt > 6 days",
      action: "increase riskLevel by 1 and set status to ready",
      timesTriggered: 0,
    },
    "rule-focus-reward": {
      id: "rule-focus-reward",
      name: "Focus Reward Multiplier",
      enabled: true,
      trigger: "focus-session",
      condition: "session.quality >= 8",
      action: "rewardPoints += 10",
      timesTriggered: 0,
    },
    "rule-rollover-recurrence": {
      id: "rule-rollover-recurrence",
      name: "Daily Recurrence Expansion",
      enabled: true,
      trigger: "daily-rollover",
      condition: "recurrence.enabled === true",
      action: "spawn recurring duplicates when due",
      timesTriggered: 0,
    },
  };

  const initialState: AppState = {
    tasks,
    projects,
    tags,
    rituals,
    sessions: [],
    achievements,
    chronicle: [
      {
        id: createId("evt"),
        timestamp: nowIso(),
        actor: "system",
        type: "bootstrap",
        payload: "OmniTask HyperCore initialized",
      },
    ],
    automationRules,
    undoStack: [],
    redoStack: [],
    ui: DEFAULT_UI,
    settings: DEFAULT_SETTINGS,
  };

  return tryUnlockAchievements(initialState);
}
