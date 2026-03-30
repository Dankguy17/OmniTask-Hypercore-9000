"use client";

import Link from "next/link";
import {
  startTransition,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  CURRENT_SCHEMA_VERSION,
  ENERGY_VALUE,
  MAX_HISTORY_LENGTH,
  PRIORITY_VALUE,
  STATUS_ORDER,
  STORAGE_KEY,
  TaskEntity,
  TaskStatus,
  ViewMode,
  AppState,
  Command,
  SortMode,
  clamp,
  computeMetrics,
  computeTaskScore,
  createInitialState,
  findCriticalPath,
  matchesTaskQuery,
  reduceState,
  runMigrations,
  serializeState,
  sortTasks,
  summarizeProjectMomentum,
  toDateOnlyKey,
} from "./hypercore";
import { callGroqAssistant } from "./ai-client";
import {
  AI_UNLOCK_PRODUCT_IDS,
  COMMERCE_STORAGE_KEY,
  CommerceVault,
  MICRO_PRODUCTS,
  createEmptyVault,
  isUnlocked,
  listedCreditsForProductIds,
  mergeCheckoutGrant,
  productById,
  sanitizeVault,
} from "./microcommerce";

type ComposerDraft = {
  title: string;
  description: string;
  projectId: string;
  priority: "trivial" | "normal" | "important" | "critical" | "cosmic";
  energy: "low" | "medium" | "high";
  dueAt: string;
  tagIds: string[];
};

type ProjectDraft = {
  name: string;
  summary: string;
  color: string;
  icon: string;
};

type PomodoroStatus = "idle" | "running" | "paused" | "finished";
type ChargeSource = "app" | "pricing" | "checkout";

const VIEW_LABELS: Record<ViewMode, string> = {
  "mission-control": "Mission Control",
  list: "Task List",
  kanban: "Kanban Reactor",
  matrix: "Priority Matrix",
  timeline: "Timeline Fabric",
  calendar: "Calendar Grid",
  analytics: "Analytics Observatory",
  "automation-lab": "Automation Lab",
  chronicle: "Chronicle Feed",
  debugger: "State Debugger",
  vault: "Export / Vault",
};

const PRIORITY_OPTIONS: Array<TaskEntity["priority"]> = [
  "trivial",
  "normal",
  "important",
  "critical",
  "cosmic",
];

const ENERGY_OPTIONS: Array<TaskEntity["energy"]> = ["low", "medium", "high"];

const STATUS_OPTIONS: Array<TaskStatus> = STATUS_ORDER;

const SORT_OPTIONS: Array<{ label: string; value: SortMode }> = [
  { label: "Quantum Score", value: "quantum-score" },
  { label: "Due Date", value: "due-date" },
  { label: "Energy Asc", value: "energy-ascending" },
  { label: "Energy Desc", value: "energy-descending" },
  { label: "Alphabetical", value: "alphabetical" },
  { label: "Creation Time", value: "creation-time" },
];

const PROTOCOL_COMMANDS = [
  "new",
  "focus",
  "done",
  "reopen",
  "ai",
  "theme",
  "view",
  "rollover",
  "compact",
  "pricing",
  "checkout",
  "command",
];

function commerceInitializer(): CommerceVault {
  if (typeof window === "undefined") {
    return createEmptyVault();
  }
  try {
    const raw = window.localStorage.getItem(COMMERCE_STORAGE_KEY);
    if (!raw) {
      return createEmptyVault();
    }
    return sanitizeVault(JSON.parse(raw));
  } catch {
    return createEmptyVault();
  }
}

function parseAIDraft(raw: string): {
  title: string;
  description: string;
  priority: TaskEntity["priority"];
  energy: TaskEntity["energy"];
} {
  const lines = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const title = (lines[0] ?? "AI Drafted Task").replace(/^[-*\d.\s]+/, "").slice(0, 120);
  const description = lines.slice(1).join(" ").slice(0, 1200) || "AI generated from context.";
  const lowered = raw.toLowerCase();
  const priority: TaskEntity["priority"] = lowered.includes("critical")
    ? "critical"
    : lowered.includes("important")
      ? "important"
      : "normal";
  const energy: TaskEntity["energy"] = lowered.includes("high energy")
    ? "high"
    : lowered.includes("low energy")
      ? "low"
      : "medium";
  return {
    title,
    description,
    priority,
    energy,
  };
}

function formatDateTime(iso: string | null): string {
  if (!iso) {
    return "none";
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatDateShort(iso: string | null): string {
  if (!iso) {
    return "none";
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(iso));
}

function getRelativeDueLabel(dueAt: string | null): string {
  if (!dueAt) {
    return "No due date";
  }
  const target = new Date(dueAt).getTime();
  const now = Date.now();
  const diff = Math.ceil((target - now) / (24 * 60 * 60 * 1000));
  if (diff === 0) {
    return "Due today";
  }
  if (diff > 0) {
    return `Due in ${diff}d`;
  }
  return `${Math.abs(diff)}d overdue`;
}

function getTaskTone(task: TaskEntity): string {
  if (task.status === "done") return "done";
  if (task.status === "blocked") return "blocked";
  if (task.priority === "cosmic" || task.priority === "critical") return "critical";
  if (task.status === "active") return "active";
  return "normal";
}

function getCalendarDays(date: Date): Date[] {
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const offset = first.getDay();
  const gridStart = new Date(first);
  gridStart.setDate(first.getDate() - offset);
  const days: Date[] = [];
  for (let i = 0; i < 42; i += 1) {
    const next = new Date(gridStart);
    next.setDate(gridStart.getDate() + i);
    days.push(next);
  }
  return days;
}

function stateInitializer(): AppState {
  if (typeof window === "undefined") {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialState();
    }
    const parsed = JSON.parse(raw);
    const migrated = runMigrations(parsed);
    if (!migrated) {
      return createInitialState();
    }
    return migrated;
  } catch {
    return createInitialState();
  }
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="section-title">
      <h3>{title}</h3>
      {subtitle ? <p>{subtitle}</p> : null}
    </div>
  );
}

function StatChip({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="stat-chip">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function TinyButton({
  label,
  onClick,
  tone = "neutral",
}: {
  label: string;
  onClick: () => void;
  tone?: "neutral" | "danger" | "success";
}) {
  return (
    <button type="button" className={`tiny-button tiny-button--${tone}`} onClick={onClick}>
      {label}
    </button>
  );
}

function MicroPayButton({
  productId,
  unlocked,
  busy,
  onPay,
}: {
  productId: string;
  unlocked: boolean;
  busy: boolean;
  onPay: (productId: string) => void;
}) {
  const product = productById(productId);
  if (!product) {
    return null;
  }
  return (
    <button
      type="button"
      className={unlocked ? "ghost-button micro-pay-button micro-pay-button--owned" : "primary-button micro-pay-button"}
      disabled={busy}
      onClick={() => onPay(productId)}
      title={product.perk}
    >
      {busy
        ? "Granting..."
        : unlocked
          ? `${product.name} unlocked`
          : `Pay ${product.priceCredits} credits (free)`}
    </button>
  );
}

function TaskCard({
  task,
  state,
  onSelect,
  onStatus,
  onComplete,
  onMicroPay,
  instantCompleteUnlocked,
  microPayBusy,
  compact,
}: {
  task: TaskEntity;
  state: AppState;
  onSelect: (taskId: string) => void;
  onStatus: (taskId: string, status: TaskStatus) => void;
  onComplete: (taskId: string) => void;
  onMicroPay: (productId: string) => void;
  instantCompleteUnlocked: boolean;
  microPayBusy: boolean;
  compact: boolean;
}) {
  const project = state.projects[task.projectId];
  const score = computeTaskScore(task, state);
  const checkpointsDone = task.checkpoints.filter((checkpoint) => checkpoint.completed).length;
  const checkpointsTotal = task.checkpoints.length;

  return (
    <article className={`task-card task-card--${getTaskTone(task)} ${compact ? "task-card--compact" : ""}`}>
      <div className="task-card__head">
        <button type="button" className="task-card__title" onClick={() => onSelect(task.id)}>
          {task.title}
        </button>
        <span className="task-card__project">{project ? `${project.icon} ${project.name}` : "No Project"}</span>
      </div>
      {!compact ? <p className="task-card__desc">{task.description || "No description"}</p> : null}
      <div className="task-card__meta">
        <span>Priority: {task.priority}</span>
        <span>Energy: {task.energy}</span>
        <span>Status: {task.status}</span>
        <span>Score: {score.total.toFixed(2)}</span>
        <span>{getRelativeDueLabel(task.dueAt)}</span>
        <span>
          Checkpoints: {checkpointsDone}/{checkpointsTotal}
        </span>
      </div>
      <div className="task-card__actions">
        {task.status !== "done" ? (
          <TinyButton label="Complete" tone="success" onClick={() => onComplete(task.id)} />
        ) : (
          <TinyButton label="Reopen" onClick={() => onStatus(task.id, "queued")} />
        )}
        {task.status !== "active" ? (
          <TinyButton label="Set Active" onClick={() => onStatus(task.id, "active")} />
        ) : (
          <TinyButton label="Set Review" onClick={() => onStatus(task.id, "review")} />
        )}
        <TinyButton label="Block" tone="danger" onClick={() => onStatus(task.id, "blocked")} />
        {instantCompleteUnlocked && task.status !== "done" ? (
          <TinyButton label="Instant Complete ++" tone="success" onClick={() => onComplete(task.id)} />
        ) : null}
        {!instantCompleteUnlocked ? (
          <MicroPayButton
            productId="instant-complete-button"
            unlocked={false}
            busy={microPayBusy}
            onPay={onMicroPay}
          />
        ) : null}
      </div>
    </article>
  );
}

function TaskInspector({
  state,
  task,
  dispatch,
  onAIRewriteTask,
  aiBusy,
  aiOutput,
  aiSource,
  inspectorUnlocked,
  onMicroPay,
  microPayBusy,
  onClose,
}: {
  state: AppState;
  task: TaskEntity;
  dispatch: (command: Command) => void;
  onAIRewriteTask: (task: TaskEntity) => void;
  aiBusy: boolean;
  aiOutput: string;
  aiSource: string;
  inspectorUnlocked: boolean;
  onMicroPay: (productId: string) => void;
  microPayBusy: boolean;
  onClose: () => void;
}) {
  const [checkpointDraft, setCheckpointDraft] = useState("");
  const score = computeTaskScore(task, state);
  const blockers = task.blockedByIds.map((id) => state.tasks[id]).filter(Boolean);
  const blockedTasks = task.blocksIds.map((id) => state.tasks[id]).filter(Boolean);

  return (
    <aside className="inspector">
      <div className="inspector__head">
        <h2>{task.title}</h2>
        <button type="button" className="icon-button" onClick={onClose}>
          ✕
        </button>
      </div>
      <p className="inspector__desc">{task.description || "No description"}</p>
      <div className="inspector__grid">
        <StatChip label="Status" value={task.status} />
        <StatChip label="Priority" value={task.priority} />
        <StatChip label="Energy" value={task.energy} />
        <StatChip label="Quantum Score" value={score.total.toFixed(2)} />
        <StatChip label="Due" value={formatDateShort(task.dueAt)} />
        <StatChip label="Created" value={formatDateShort(task.createdAt)} />
      </div>
      <SectionTitle title="Status Control" />
      <div className="inspector__line">
        {STATUS_OPTIONS.map((status) => {
          const active = status === task.status;
          return (
            <button
              key={status}
              type="button"
              className={`pill ${active ? "pill--active" : ""}`}
              onClick={() => dispatch({ type: "task/set-status", payload: { taskId: task.id, status } })}
            >
              {status}
            </button>
          );
        })}
      </div>

      <SectionTitle title="Priority" />
      <div className="inspector__line">
        {PRIORITY_OPTIONS.map((priority) => (
          <button
            key={priority}
            type="button"
            className={`pill ${task.priority === priority ? "pill--active" : ""}`}
            onClick={() => dispatch({ type: "task/set-priority", payload: { taskId: task.id, priority } })}
          >
            {priority}
          </button>
        ))}
      </div>

      <SectionTitle title="Energy" />
      <div className="inspector__line">
        {ENERGY_OPTIONS.map((energy) => (
          <button
            key={energy}
            type="button"
            className={`pill ${task.energy === energy ? "pill--active" : ""}`}
            onClick={() => dispatch({ type: "task/set-energy", payload: { taskId: task.id, energy } })}
          >
            {energy}
          </button>
        ))}
      </div>

      <SectionTitle title="Checkpoints" subtitle="Micro-steps that should not exist but do." />
      <div className="inspector__checkpoint-list">
        {task.checkpoints.length === 0 ? <p className="muted">No checkpoints yet.</p> : null}
        {task.checkpoints.map((checkpoint) => (
          <label key={checkpoint.id} className="checkpoint">
            <input
              type="checkbox"
              checked={checkpoint.completed}
              onChange={() =>
                dispatch({
                  type: "task/toggle-checkpoint",
                  payload: { taskId: task.id, checkpointId: checkpoint.id },
                })
              }
            />
            <span>{checkpoint.label}</span>
            <small>{checkpoint.completed ? `Done ${formatDateShort(checkpoint.completedAt)}` : "Pending"}</small>
          </label>
        ))}
      </div>
      <div className="inspector__line">
        <input
          value={checkpointDraft}
          onChange={(event) => setCheckpointDraft(event.target.value)}
          placeholder="Add checkpoint"
        />
        <TinyButton
          label="Add"
          onClick={() => {
            if (!checkpointDraft.trim()) return;
            dispatch({
              type: "task/add-checkpoint",
              payload: { taskId: task.id, label: checkpointDraft },
            });
            setCheckpointDraft("");
          }}
        />
      </div>

      <SectionTitle title="Dependency Graph" />
      <div className="inspector__dependencies">
        <div>
          <h4>Blocked By</h4>
          {blockers.length === 0 ? <p className="muted">None</p> : null}
          {blockers.map((item) => (
            <p key={item.id}>
              {item.title} <small>({item.status})</small>
            </p>
          ))}
        </div>
        <div>
          <h4>Blocking</h4>
          {blockedTasks.length === 0 ? <p className="muted">None</p> : null}
          {blockedTasks.map((item) => (
            <p key={item.id}>
              {item.title} <small>({item.status})</small>
            </p>
          ))}
        </div>
      </div>

      <SectionTitle title="AI Inspector" subtitle="Groq-powered rewrite and de-risk pass." />
      <div className="inspector__line">
        <MicroPayButton
          productId="ai-inspector-pro"
          unlocked={inspectorUnlocked}
          busy={microPayBusy}
          onPay={onMicroPay}
        />
        <button
          type="button"
          className="primary-button"
          disabled={!inspectorUnlocked || aiBusy}
          onClick={() => onAIRewriteTask(task)}
        >
          {aiBusy ? "Analyzing..." : "AI Rewrite Task"}
        </button>
      </div>
      <p className="muted">
        Source: {aiSource || "n/a"} | Locked until unlock: {!inspectorUnlocked ? "yes" : "no"}
      </p>
      <pre className="ai-preview">{aiOutput || "Run AI rewrite to generate a concrete execution plan."}</pre>
    </aside>
  );
}

function TaskComposer({
  state,
  dispatch,
  aiDrafterUnlocked,
  onAIDraft,
  aiBusy,
  aiOutput,
  aiSource,
  onMicroPay,
  microPayBusy,
}: {
  state: AppState;
  dispatch: (command: Command) => void;
  aiDrafterUnlocked: boolean;
  onAIDraft: () => Promise<{
    title: string;
    description: string;
    priority: TaskEntity["priority"];
    energy: TaskEntity["energy"];
  } | null>;
  aiBusy: boolean;
  aiOutput: string;
  aiSource: string;
  onMicroPay: (productId: string) => void;
  microPayBusy: boolean;
}) {
  const activeProjects = Object.values(state.projects).filter((project) => !project.archived);
  const tagList = Object.values(state.tags);
  const [draft, setDraft] = useState<ComposerDraft>(() => ({
    title: "",
    description: "",
    projectId: activeProjects[0]?.id ?? "",
    priority: "normal",
    energy: "medium",
    dueAt: "",
    tagIds: [],
  }));
  const activeProjectId = draft.projectId || activeProjects[0]?.id || "";

  return (
    <section className="panel">
      <SectionTitle title="Task Composer" subtitle="Construct a new micro-project disguised as one todo." />
      <div className="composer-grid">
        <input
          placeholder="Task title"
          value={draft.title}
          onChange={(event) => setDraft((previous) => ({ ...previous, title: event.target.value }))}
        />
        <select
          value={activeProjectId}
          onChange={(event) => setDraft((previous) => ({ ...previous, projectId: event.target.value }))}
        >
          {activeProjects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.icon} {project.name}
            </option>
          ))}
        </select>
        <select
          value={draft.priority}
          onChange={(event) =>
            setDraft((previous) => ({
              ...previous,
              priority: event.target.value as ComposerDraft["priority"],
            }))
          }
        >
          {PRIORITY_OPTIONS.map((priority) => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </select>
        <select
          value={draft.energy}
          onChange={(event) =>
            setDraft((previous) => ({ ...previous, energy: event.target.value as ComposerDraft["energy"] }))
          }
        >
          {ENERGY_OPTIONS.map((energy) => (
            <option key={energy} value={energy}>
              {energy}
            </option>
          ))}
        </select>
        <input
          type="datetime-local"
          value={draft.dueAt}
          onChange={(event) => setDraft((previous) => ({ ...previous, dueAt: event.target.value }))}
        />
      </div>
      <textarea
        placeholder="Description"
        value={draft.description}
        onChange={(event) => setDraft((previous) => ({ ...previous, description: event.target.value }))}
      />
      <div className="tag-picker">
        {tagList.map((tag) => {
          const selected = draft.tagIds.includes(tag.id);
          return (
            <button
              key={tag.id}
              type="button"
              className={`pill ${selected ? "pill--active" : ""}`}
              onClick={() => {
                setDraft((previous) => ({
                  ...previous,
                  tagIds: selected
                    ? previous.tagIds.filter((id) => id !== tag.id)
                    : [...previous.tagIds, tag.id],
                }));
              }}
            >
              {tag.label}
            </button>
          );
        })}
      </div>
      <div className="panel-actions">
        <MicroPayButton
          productId="ai-task-drafter"
          unlocked={aiDrafterUnlocked}
          busy={microPayBusy}
          onPay={onMicroPay}
        />
        <button
          type="button"
          className="ghost-button"
          disabled={!aiDrafterUnlocked || aiBusy}
          onClick={async () => {
            const generated = await onAIDraft();
            if (!generated) {
              return;
            }
            setDraft((previous) => ({
              ...previous,
              title: generated.title,
              description: generated.description,
              priority: generated.priority,
              energy: generated.energy,
            }));
          }}
        >
          {aiBusy ? "Drafting..." : "AI Draft Task"}
        </button>
        <button
          type="button"
          className="primary-button"
          onClick={() => {
            if (!draft.title.trim() || !activeProjectId) return;
            dispatch({
              type: "task/create",
              payload: {
                title: draft.title,
                description: draft.description,
                projectId: activeProjectId,
                priority: draft.priority,
                energy: draft.energy,
                dueAt: draft.dueAt ? new Date(draft.dueAt).toISOString() : null,
                tagIds: draft.tagIds,
              },
            });
            setDraft({
              title: "",
              description: "",
              projectId: activeProjectId,
              priority: "normal",
              energy: "medium",
              dueAt: "",
              tagIds: [],
            });
          }}
        >
          Create Hyper Task
        </button>
      </div>
      <p className="muted">AI source: {aiSource || "n/a"}</p>
      <pre className="ai-preview ai-preview--compact">
        {aiOutput || "AI draft output appears here after unlock + generate."}
      </pre>
    </section>
  );
}

function ProjectComposer({
  dispatch,
}: {
  dispatch: (command: Command) => void;
}) {
  const [draft, setDraft] = useState<ProjectDraft>({
    name: "",
    summary: "",
    color: "#1f8a70",
    icon: "🧪",
  });

  return (
    <section className="panel">
      <SectionTitle title="Project Forge" subtitle="Because one list is never enough." />
      <div className="composer-grid">
        <input
          placeholder="Project name"
          value={draft.name}
          onChange={(event) => setDraft((previous) => ({ ...previous, name: event.target.value }))}
        />
        <input
          placeholder="Icon"
          value={draft.icon}
          maxLength={3}
          onChange={(event) => setDraft((previous) => ({ ...previous, icon: event.target.value }))}
        />
        <input
          type="color"
          value={draft.color}
          onChange={(event) => setDraft((previous) => ({ ...previous, color: event.target.value }))}
        />
      </div>
      <textarea
        placeholder="Project summary"
        value={draft.summary}
        onChange={(event) => setDraft((previous) => ({ ...previous, summary: event.target.value }))}
      />
      <div className="panel-actions">
        <button
          type="button"
          className="primary-button"
          onClick={() => {
            if (!draft.name.trim()) return;
            dispatch({
              type: "project/create",
              payload: {
                name: draft.name.trim(),
                summary: draft.summary.trim(),
                color: draft.color,
                icon: draft.icon || "🧪",
              },
            });
            setDraft((previous) => ({ ...previous, name: "", summary: "" }));
          }}
        >
          Forge Project
        </button>
      </div>
    </section>
  );
}

function PomodoroPanel({
  state,
  dispatch,
}: {
  state: AppState;
  dispatch: (command: Command) => void;
}) {
  const [status, setStatus] = useState<PomodoroStatus>("idle");
  const [secondsLeft, setSecondsLeft] = useState(state.settings.pomodoroMinutes * 60);
  const [linkedTaskId, setLinkedTaskId] = useState<string | null>(state.ui.selectedTaskId);
  const activeSessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (status !== "running") return;
    const timer = window.setInterval(() => {
      setSecondsLeft((previous) => {
        if (previous <= 1) {
          setStatus("finished");
          return 0;
        }
        return previous - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const minutes = Math.floor(secondsLeft / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (secondsLeft % 60).toString().padStart(2, "0");

  const selectedTask = linkedTaskId ? state.tasks[linkedTaskId] : null;

  return (
    <section className="panel panel--pomodoro">
      <SectionTitle title="Focus Reactor" subtitle="A timer that tracks your existential velocity." />
      <div className="pomodoro-clock">
        <strong>
          {minutes}:{seconds}
        </strong>
        <span>{status.toUpperCase()}</span>
      </div>
      <select value={linkedTaskId ?? ""} onChange={(event) => setLinkedTaskId(event.target.value || null)}>
        <option value="">Unlinked Focus Session</option>
        {Object.values(state.tasks)
          .filter((task) => !task.archived && task.status !== "done")
          .map((task) => (
            <option key={task.id} value={task.id}>
              {task.title}
            </option>
          ))}
      </select>
      <p className="muted">
        Linked task: {selectedTask ? selectedTask.title : "none"} | Session length: {state.settings.pomodoroMinutes}m
      </p>
      <div className="panel-actions">
        <button
          type="button"
          className="primary-button"
          onClick={() => {
            if (status === "running") return;
            setStatus("running");
            setSecondsLeft(state.settings.pomodoroMinutes * 60);
            dispatch({
              type: "session/start",
              payload: {
                taskId: linkedTaskId,
                durationMinutes: state.settings.pomodoroMinutes,
              },
            });
            const latest = [...state.sessions].reverse().find((session) => !session.endedAt);
            activeSessionIdRef.current = latest?.id ?? null;
          }}
        >
          Start Session
        </button>
        <button
          type="button"
          className="ghost-button"
          onClick={() => {
            if (status !== "running") return;
            setStatus("paused");
          }}
        >
          Pause
        </button>
        <button
          type="button"
          className="ghost-button"
          onClick={() => {
            if (status !== "paused") return;
            setStatus("running");
          }}
        >
          Resume
        </button>
        <button
          type="button"
          className="ghost-button"
          onClick={() => {
            setStatus("idle");
            setSecondsLeft(state.settings.pomodoroMinutes * 60);
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className="primary-button"
          onClick={() => {
            if (!activeSessionIdRef.current) return;
            dispatch({
              type: "session/finish",
              payload: {
                sessionId: activeSessionIdRef.current,
                interruptionCount: status === "paused" ? 1 : 0,
                quality: status === "finished" ? 9 : 7,
              },
            });
            setStatus("idle");
            setSecondsLeft(state.settings.pomodoroMinutes * 60);
            activeSessionIdRef.current = null;
          }}
        >
          Commit Session
        </button>
      </div>
    </section>
  );
}

function AICommercePanel({
  visibleTasks,
  unlockedAICount,
  copilotUnlocked,
  analyticsUnlocked,
  onMicroPay,
  microPayBusy,
  onGenerateBrief,
  onGenerateCheckoutCopy,
  aiBusy,
  aiOutput,
  aiSource,
}: {
  visibleTasks: TaskEntity[];
  unlockedAICount: number;
  copilotUnlocked: boolean;
  analyticsUnlocked: boolean;
  onMicroPay: (productId: string) => void;
  microPayBusy: boolean;
  onGenerateBrief: () => void;
  onGenerateCheckoutCopy: () => void;
  aiBusy: boolean;
  aiOutput: string;
  aiSource: string;
}) {
  const listedAll = listedCreditsForProductIds(MICRO_PRODUCTS.map((product) => product.id));
  return (
    <section className="panel">
      <SectionTitle title="AI + Commerce Hub" subtitle="Groq integrations and fake microtransaction controls." />
      <div className="panel-actions">
        <MicroPayButton
          productId="ai-copilot-core"
          unlocked={copilotUnlocked}
          busy={microPayBusy}
          onPay={onMicroPay}
        />
        <MicroPayButton
          productId="analytics-quant-pack"
          unlocked={analyticsUnlocked}
          busy={microPayBusy}
          onPay={onMicroPay}
        />
      </div>
      <div className="panel-actions">
        <button
          type="button"
          className="ghost-button"
          disabled={!copilotUnlocked || aiBusy}
          onClick={onGenerateBrief}
        >
          {aiBusy ? "Generating..." : "Generate AI Daily Brief"}
        </button>
        <button
          type="button"
          className="ghost-button"
          disabled={!copilotUnlocked || aiBusy}
          onClick={onGenerateCheckoutCopy}
        >
          {aiBusy ? "Generating..." : "Generate Checkout Copy"}
        </button>
      </div>
      <p className="muted">
        Visible tasks: {visibleTasks.length} | Unlocked AI products: {unlockedAICount}
      </p>
      <p className="muted">Catalog listed credits: {listedAll} | Actual checkout charge: 0</p>
      <p className="muted">AI source: {aiSource || "n/a"}</p>
      <pre className="ai-preview">{aiOutput || "Run a Groq action to populate this panel."}</pre>
      <div className="panel-actions">
        <Link className="ghost-button" href="/pricing">
          Open Pricing
        </Link>
        <Link className="primary-button" href="/checkout">
          Open Checkout
        </Link>
      </div>
    </section>
  );
}

function CommandPalette({
  isOpen,
  draft,
  setDraft,
  execute,
  close,
}: {
  isOpen: boolean;
  draft: string;
  setDraft: (value: string) => void;
  execute: () => void;
  close: () => void;
}) {
  const filteredCommands = PROTOCOL_COMMANDS.filter((command) => command.includes(draft.toLowerCase()));
  if (!isOpen) return null;

  return (
    <div className="command-palette-overlay" onClick={close}>
      <div className="command-palette" onClick={(event) => event.stopPropagation()}>
        <h3>Protocol Console</h3>
        <p>Try commands like `new Rewrite roadmap` or `view kanban`.</p>
        <input
          value={draft}
          autoFocus
          placeholder="Type command..."
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              execute();
            }
            if (event.key === "Escape") {
              close();
            }
          }}
        />
        <div className="command-suggestions">
          {filteredCommands.map((command) => (
            <button key={command} type="button" className="pill" onClick={() => setDraft(command)}>
              {command}
            </button>
          ))}
        </div>
        <button type="button" className="primary-button" onClick={execute}>
          Execute Command
        </button>
      </div>
    </div>
  );
}

function MatrixView({
  tasks,
  state,
  onSelect,
  onStatus,
  onComplete,
  onMicroPay,
  instantCompleteUnlocked,
  microPayBusy,
}: {
  tasks: TaskEntity[];
  state: AppState;
  onSelect: (taskId: string) => void;
  onStatus: (taskId: string, status: TaskStatus) => void;
  onComplete: (taskId: string) => void;
  onMicroPay: (productId: string) => void;
  instantCompleteUnlocked: boolean;
  microPayBusy: boolean;
}) {
  const q1 = tasks.filter((task) => PRIORITY_VALUE[task.priority] >= 4 && task.dueAt && getRelativeDueLabel(task.dueAt).includes("Due"));
  const q2 = tasks.filter((task) => PRIORITY_VALUE[task.priority] >= 4 && (!task.dueAt || !getRelativeDueLabel(task.dueAt).includes("Due")));
  const q3 = tasks.filter((task) => PRIORITY_VALUE[task.priority] < 4 && task.dueAt && getRelativeDueLabel(task.dueAt).includes("Due"));
  const q4 = tasks.filter((task) => PRIORITY_VALUE[task.priority] < 4 && (!task.dueAt || !getRelativeDueLabel(task.dueAt).includes("Due")));

  const quadrants: Array<{ id: string; title: string; tasks: TaskEntity[] }> = [
    { id: "urgent-important", title: "Urgent + Important", tasks: q1 },
    { id: "not-urgent-important", title: "Not Urgent + Important", tasks: q2 },
    { id: "urgent-not-important", title: "Urgent + Not Important", tasks: q3 },
    { id: "not-urgent-not-important", title: "Not Urgent + Not Important", tasks: q4 },
  ];

  return (
    <section className="matrix-grid">
      {quadrants.map((quadrant) => (
        <div key={quadrant.id} className="matrix-cell">
          <SectionTitle title={quadrant.title} subtitle={`${quadrant.tasks.length} tasks`} />
          <div className="matrix-scroll">
            {quadrant.tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                state={state}
                onSelect={onSelect}
                onStatus={onStatus}
                onComplete={onComplete}
                onMicroPay={onMicroPay}
                instantCompleteUnlocked={instantCompleteUnlocked}
                microPayBusy={microPayBusy}
                compact={true}
              />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function KanbanView({
  tasks,
  state,
  onSelect,
  onStatus,
  onComplete,
  onMicroPay,
  instantCompleteUnlocked,
  microPayBusy,
  compact,
}: {
  tasks: TaskEntity[];
  state: AppState;
  onSelect: (taskId: string) => void;
  onStatus: (taskId: string, status: TaskStatus) => void;
  onComplete: (taskId: string) => void;
  onMicroPay: (productId: string) => void;
  instantCompleteUnlocked: boolean;
  microPayBusy: boolean;
  compact: boolean;
}) {
  return (
    <section className="kanban-grid">
      {STATUS_OPTIONS.map((status) => {
        const columnTasks = tasks.filter((task) => task.status === status);
        return (
          <div key={status} className="kanban-column">
            <SectionTitle title={status.toUpperCase()} subtitle={`${columnTasks.length} tasks`} />
            <div className="kanban-column__body">
              {columnTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  state={state}
                  onSelect={onSelect}
                  onStatus={onStatus}
                  onComplete={onComplete}
                  onMicroPay={onMicroPay}
                  instantCompleteUnlocked={instantCompleteUnlocked}
                  microPayBusy={microPayBusy}
                  compact={compact}
                />
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function TimelineView({
  tasks,
  state,
  onSelect,
}: {
  tasks: TaskEntity[];
  state: AppState;
  onSelect: (taskId: string) => void;
}) {
  const sorted = [...tasks].sort((a, b) => {
    const aDate = a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
    const bDate = b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
    return aDate - bDate;
  });

  return (
    <section className="timeline">
      {sorted.map((task, index) => {
        const score = computeTaskScore(task, state);
        const percentage = clamp((score.total + 20) * 2.2, 5, 100);
        return (
          <button key={task.id} type="button" className="timeline-item" onClick={() => onSelect(task.id)}>
            <div className="timeline-item__head">
              <span>{index + 1}</span>
              <strong>{task.title}</strong>
              <small>{formatDateShort(task.dueAt)}</small>
            </div>
            <div className="timeline-bar">
              <div style={{ width: `${percentage}%` }} />
            </div>
            <p>{task.description || "No description"}</p>
          </button>
        );
      })}
    </section>
  );
}

function CalendarView({
  tasks,
  selectedDate,
  setSelectedDate,
  onSelect,
}: {
  tasks: TaskEntity[];
  selectedDate: Date;
  setSelectedDate: (next: Date) => void;
  onSelect: (taskId: string) => void;
}) {
  const days = getCalendarDays(selectedDate);
  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(selectedDate);

  return (
    <section className="calendar">
      <div className="calendar-head">
        <h3>{monthLabel}</h3>
        <div className="calendar-nav">
          <button
            type="button"
            className="ghost-button"
            onClick={() => {
              const next = new Date(selectedDate);
              next.setMonth(selectedDate.getMonth() - 1);
              setSelectedDate(next);
            }}
          >
            Previous
          </button>
          <button
            type="button"
            className="ghost-button"
            onClick={() => {
              const next = new Date(selectedDate);
              next.setMonth(selectedDate.getMonth() + 1);
              setSelectedDate(next);
            }}
          >
            Next
          </button>
        </div>
      </div>
      <div className="calendar-grid">
        {days.map((day) => {
          const key = day.toISOString().slice(0, 10);
          const dayTasks = tasks.filter((task) => task.dueAt && toDateOnlyKey(task.dueAt) === key);
          const isCurrentMonth = day.getMonth() === selectedDate.getMonth();
          return (
            <div key={key} className={`calendar-cell ${isCurrentMonth ? "" : "calendar-cell--faded"}`}>
              <span className="calendar-day">{day.getDate()}</span>
              <div className="calendar-events">
                {dayTasks.map((task) => (
                  <button key={task.id} type="button" className="calendar-event" onClick={() => onSelect(task.id)}>
                    {task.title}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function AnalyticsView({
  state,
  visibleTasks,
}: {
  state: AppState;
  visibleTasks: TaskEntity[];
}) {
  const metrics = computeMetrics(state);
  const projectRows = summarizeProjectMomentum(state);
  const qualityHistogram = [0, 0, 0, 0, 0];
  for (const task of visibleTasks) {
    const bucket = clamp(Math.floor(task.qualityScore / 2), 0, 4);
    qualityHistogram[bucket] += 1;
  }
  const maxHistogram = Math.max(1, ...qualityHistogram);
  const criticalPath = findCriticalPath(state.tasks)
    .map((id) => state.tasks[id]?.title ?? "unknown")
    .slice(0, 10);

  return (
    <section className="analytics">
      <div className="analytics-grid">
        <StatChip label="Total Tasks" value={metrics.totalTasks} />
        <StatChip label="Open" value={metrics.openTasks} />
        <StatChip label="Completed" value={metrics.completedTasks} />
        <StatChip label="Blocked" value={metrics.blockedTasks} />
        <StatChip label="Overdue" value={metrics.overdueTasks} />
        <StatChip label="Due Today" value={metrics.dueTodayTasks} />
        <StatChip label="Completion Rate" value={`${(metrics.completionRate * 100).toFixed(1)}%`} />
        <StatChip label="Focus Minutes Today" value={metrics.focusMinutesToday} />
        <StatChip label="Average Quality" value={metrics.averageQuality} />
        <StatChip label="Average Score" value={metrics.averageTaskScore} />
        <StatChip label="Chaos Index" value={metrics.chaosIndex} />
        <StatChip label="Active Projects" value={metrics.activeProjectCount} />
      </div>

      <div className="analytics-panels">
        <div className="panel">
          <SectionTitle title="Quality Histogram" subtitle="0-2, 2-4, 4-6, 6-8, 8-10" />
          <div className="bar-chart">
            {qualityHistogram.map((count, index) => {
              const height = Math.round((count / maxHistogram) * 100);
              return (
                <div key={`${index}`} className="bar">
                  <div style={{ height: `${height}%` }} />
                  <span>{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel">
          <SectionTitle title="Project Momentum" subtitle="Higher score means better trajectory." />
          <div className="project-momentum">
            {projectRows.map((row) => (
              <div key={row.projectId} className="project-momentum__row">
                <strong>{row.name}</strong>
                <span>Open: {row.openTasks}</span>
                <span>Done: {row.completedTasks}</span>
                <span>Momentum: {row.momentumScore}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <SectionTitle title="Critical Path" subtitle="Longest dependency chain currently active." />
          <ol className="critical-path">
            {criticalPath.length === 0 ? <li>No dependency chain found.</li> : null}
            {criticalPath.map((title) => (
              <li key={title}>{title}</li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function AutomationLab({ state, dispatch }: { state: AppState; dispatch: (command: Command) => void }) {
  const rules = Object.values(state.automationRules);
  return (
    <section className="automation-lab">
      <div className="panel">
        <SectionTitle title="Automation Rulebook" subtitle="Toggle simulated rules that mutate your task universe." />
        <div className="rule-list">
          {rules.map((rule) => (
            <div key={rule.id} className="rule-card">
              <div className="rule-card__head">
                <strong>{rule.name}</strong>
                <label>
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={() => dispatch({ type: "rule/toggle", payload: { ruleId: rule.id } })}
                  />
                  enabled
                </label>
              </div>
              <p>
                Trigger: <code>{rule.trigger}</code>
              </p>
              <p>
                Condition: <code>{rule.condition}</code>
              </p>
              <p>
                Action: <code>{rule.action}</code>
              </p>
              <small>Triggered {rule.timesTriggered} times</small>
            </div>
          ))}
        </div>
      </div>
      <div className="panel">
        <SectionTitle title="Score Weight Matrix" subtitle="Tune irrational scoring coefficients live." />
        {(
          Object.keys(state.settings.scoreWeights) as Array<keyof AppState["settings"]["scoreWeights"]>
        ).map((key) => (
          <div key={key} className="weight-row">
            <label>{key}</label>
            <input
              type="range"
              min={0}
              max={4}
              step={0.1}
              value={state.settings.scoreWeights[key]}
              onChange={(event) =>
                dispatch({
                  type: "settings/update-score-weight",
                  payload: {
                    key,
                    value: Number(event.target.value),
                  },
                })
              }
            />
            <strong>{state.settings.scoreWeights[key].toFixed(1)}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function ChronicleView({ state }: { state: AppState }) {
  const recent = [...state.chronicle].reverse();
  return (
    <section className="chronicle">
      <div className="panel">
        <SectionTitle title="Event Chronicle" subtitle="Every mutation leaves a trace." />
        <div className="chronicle-list">
          {recent.map((event) => (
            <article key={event.id} className="chronicle-entry">
              <header>
                <strong>{event.type}</strong>
                <small>{formatDateTime(event.timestamp)}</small>
              </header>
              <p>{event.payload}</p>
              <small>actor: {event.actor}</small>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function DebuggerView({ state, visibleTasks }: { state: AppState; visibleTasks: TaskEntity[] }) {
  return (
    <section className="debugger">
      <div className="panel">
        <SectionTitle title="State Inspector" subtitle="Runtime counters and serialized diagnostics." />
        <div className="debug-stats">
          <StatChip label="Schema Version" value={state.settings.schemaVersion} />
          <StatChip label="Undo Depth" value={state.undoStack.length} />
          <StatChip label="Redo Depth" value={state.redoStack.length} />
          <StatChip label="Chronicle Entries" value={state.chronicle.length} />
          <StatChip label="Session Count" value={state.sessions.length} />
          <StatChip label="Visible Tasks" value={visibleTasks.length} />
          <StatChip label="Max History" value={MAX_HISTORY_LENGTH} />
          <StatChip label="Storage Schema" value={CURRENT_SCHEMA_VERSION} />
        </div>
      </div>
      <div className="panel">
        <SectionTitle title="Score Preview" subtitle="Top visible tasks by composite score." />
        <div className="debug-list">
          {[...visibleTasks]
            .sort((a, b) => computeTaskScore(b, state).total - computeTaskScore(a, state).total)
            .slice(0, 12)
            .map((task) => {
              const breakdown = computeTaskScore(task, state);
              return (
                <div key={task.id} className="debug-row">
                  <strong>{task.title}</strong>
                  <span>Total {breakdown.total.toFixed(2)}</span>
                  <small>
                    u:{breakdown.urgency.toFixed(1)} s:{breakdown.strategic.toFixed(1)} e:
                    {breakdown.energyFit.toFixed(1)} r:{breakdown.reward.toFixed(1)}
                  </small>
                </div>
              );
            })}
        </div>
      </div>
      <div className="panel">
        <SectionTitle title="Serialized Preview" subtitle="Current snapshot as JSON chunk." />
        <pre>{serializeState(state).slice(0, 6000)}</pre>
      </div>
    </section>
  );
}

function VaultView({
  state,
  dispatch,
}: {
  state: AppState;
  dispatch: (command: Command) => void;
}) {
  const [importText, setImportText] = useState("");
  const [status, setStatus] = useState("Idle");
  return (
    <section className="vault">
      <div className="panel">
        <SectionTitle title="State Vault" subtitle="Manual export/import with migration support." />
        <div className="panel-actions">
          <button
            type="button"
            className="primary-button"
            onClick={async () => {
              const text = serializeState(state);
              try {
                await navigator.clipboard.writeText(text);
                setStatus("Copied state to clipboard.");
              } catch {
                setStatus("Clipboard unavailable. Use textarea fallback.");
              }
            }}
          >
            Copy Full State
          </button>
          <button
            type="button"
            className="ghost-button"
            onClick={() => {
              setImportText(serializeState(state));
              setStatus("Loaded current state into import area.");
            }}
          >
            Fill With Current
          </button>
        </div>
        <p className="muted">{status}</p>
        <textarea
          value={importText}
          onChange={(event) => setImportText(event.target.value)}
          placeholder="Paste serialized state JSON here..."
          rows={14}
        />
        <div className="panel-actions">
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              try {
                const parsed = JSON.parse(importText);
                dispatch({ type: "import-state", payload: { state: parsed as AppState } });
                setStatus("State imported.");
              } catch {
                setStatus("Import failed: invalid JSON.");
              }
            }}
          >
            Import State
          </button>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const [state, dispatch] = useReducer(reduceState, undefined, stateInitializer);
  const deferredQuery = useDeferredValue(state.ui.query);
  const [calendarDate, setCalendarDate] = useState<Date>(() => new Date());
  const [protocolOutput, setProtocolOutput] = useState("Protocol console ready.");
  const [commerceVault, setCommerceVault] = useState<CommerceVault>(commerceInitializer);
  const [commerceStatus, setCommerceStatus] = useState("Microtransaction system ready.");
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiOutput, setAiOutput] = useState("");
  const [aiSource, setAiSource] = useState("n/a");

  const visibleTasks = sortTasks(
    Object.values(state.tasks).filter((task) => {
      if (!state.ui.showCompleted && task.status === "done") return false;
      if (state.ui.selectedProjectId !== "all" && task.projectId !== state.ui.selectedProjectId) return false;
      if (!matchesTaskQuery(task, state, deferredQuery)) return false;
      if (task.archived) return false;
      return true;
    }),
    state,
    state.ui.sortMode,
  );

  const selectedTask = state.ui.selectedTaskId ? state.tasks[state.ui.selectedTaskId] : null;
  const metrics = computeMetrics(state);

  const persistState = useEffectEvent((nextState: AppState) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, serializeState(nextState));
    } catch {
      // no-op
    }
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    persistState(state);
  }, [state]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(COMMERCE_STORAGE_KEY, JSON.stringify(commerceVault));
  }, [commerceVault]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        dispatch({ type: "import-state", payload: { state: parsed as AppState } });
      } catch {
        // ignore
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleCommerceStorage = (event: StorageEvent) => {
      if (event.key !== COMMERCE_STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        setCommerceVault(sanitizeVault(parsed));
      } catch {
        // ignore
      }
    };
    window.addEventListener("storage", handleCommerceStorage);
    return () => window.removeEventListener("storage", handleCommerceStorage);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        dispatch({ type: "ui/toggle-command-palette" });
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          dispatch({ type: "redo" });
        } else {
          dispatch({ type: "undo" });
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [commandDraft, setCommandDraft] = useState("");

  const runCheckoutGrant = async (productIds: string[], source: ChargeSource) => {
    const validIds = productIds
      .map((id) => productById(id)?.id ?? null)
      .filter((id): id is string => Boolean(id));
    if (validIds.length === 0) {
      setCommerceStatus("No valid product selected.");
      return;
    }
    setBusyProductId(validIds[0]);
    setCommerceStatus(`Processing fake checkout for ${validIds.join(", ")}...`);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productIds: validIds,
          source,
        }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        grantedProductIds?: string[];
        listedCredits?: number;
        chargedCredits?: number;
        message?: string;
      };
      if (!payload.ok || !payload.grantedProductIds) {
        setCommerceStatus(payload.message ?? "Checkout failed.");
        return;
      }
      setCommerceVault((previous) =>
        mergeCheckoutGrant(previous, {
          productIds: payload.grantedProductIds ?? [],
          listedCredits: payload.listedCredits ?? 0,
          chargedCredits: payload.chargedCredits ?? 0,
          note: payload.message ?? "Checkout granted.",
          source,
        }),
      );
      setCommerceStatus(payload.message ?? "Unlock granted.");
    } catch {
      setCommerceStatus("Checkout network issue.");
    } finally {
      setBusyProductId(null);
    }
  };

  const runGroq = async (input: Parameters<typeof callGroqAssistant>[0]) => {
    setAiBusy(true);
    try {
      const response = await callGroqAssistant(input);
      setAiOutput(response.text);
      setAiSource(`${response.source}:${response.model}`);
      if (response.error) {
        setProtocolOutput(`AI fallback notice: ${response.error}`);
      }
      return response;
    } finally {
      setAiBusy(false);
    }
  };

  const aiCopilotUnlocked = isUnlocked(commerceVault, "ai-copilot-core");
  const aiDrafterUnlocked = isUnlocked(commerceVault, "ai-task-drafter");
  const aiInspectorUnlocked = isUnlocked(commerceVault, "ai-inspector-pro");
  const instantCompleteUnlocked = isUnlocked(commerceVault, "instant-complete-button");
  const analyticsUnlocked = isUnlocked(commerceVault, "analytics-quant-pack");

  const runAIDailyBrief = async () => {
    if (!aiCopilotUnlocked) {
      setProtocolOutput("AI Copilot is locked. Unlock it first.");
      return;
    }
    const context = visibleTasks
      .slice(0, 8)
      .map((task) => `${task.title} | status:${task.status} priority:${task.priority} due:${formatDateShort(task.dueAt)}`)
      .join("\n");
    await runGroq({
      mode: "productivity-brief",
      prompt: "Generate a concise priority brief for today with actions.",
      context,
      temperature: 0.4,
      maxTokens: 420,
    });
  };

  const runAICheckoutCopy = async () => {
    if (!aiCopilotUnlocked) {
      setProtocolOutput("AI Copilot is locked. Unlock it first.");
      return;
    }
    await runGroq({
      mode: "checkout-copy",
      prompt: "Write punchy checkout microcopy for fake free payments.",
      context: `Catalog size: ${MICRO_PRODUCTS.length}. Listed credits total: ${listedCreditsForProductIds(
        MICRO_PRODUCTS.map((product) => product.id),
      )}.`,
      temperature: 0.7,
      maxTokens: 280,
    });
  };

  const runAIDraftTask = async () => {
    if (!aiDrafterUnlocked) {
      setProtocolOutput("AI Task Drafter is locked. Unlock it first.");
      return null;
    }
    const context = visibleTasks
      .slice(0, 6)
      .map((task) => `${task.title} (${task.status}, ${task.priority})`)
      .join("\n");
    const response = await runGroq({
      mode: "task-draft",
      prompt: "Draft a high-impact task we should do next.",
      context,
      temperature: 0.6,
      maxTokens: 340,
    });
    return parseAIDraft(response.text);
  };

  const runAIRewriteForTask = async (task: TaskEntity) => {
    if (!aiInspectorUnlocked) {
      setProtocolOutput("AI Inspector Pro is locked. Unlock it first.");
      return;
    }
    await runGroq({
      mode: "task-rewrite",
      prompt: `Rewrite this task and suggest concrete action steps.\nTitle: ${task.title}\nDescription: ${task.description}`,
      context: `Status:${task.status}\nPriority:${task.priority}\nEnergy:${task.energy}\nDue:${formatDateShort(task.dueAt)}`,
      temperature: 0.45,
      maxTokens: 420,
    });
  };

  const runCommandPaletteCommand = () => {
    const text = commandDraft.trim();
    if (!text) return;
    const [command, ...rest] = text.split(" ");
    const argument = rest.join(" ").trim();

    if (command === "new") {
      const project = Object.values(state.projects).find((item) => !item.archived);
      if (!project) {
        setProtocolOutput("No active project available.");
      } else {
        dispatch({
          type: "task/create",
          payload: {
            title: argument || "Unnamed Command Task",
            description: "Created through command palette",
            projectId: project.id,
            priority: "normal",
            energy: "medium",
            dueAt: null,
            tagIds: [],
          },
        });
        setProtocolOutput(`Created task "${argument || "Unnamed Command Task"}".`);
      }
    } else if (command === "focus") {
      const target = selectedTask ?? visibleTasks[0];
      if (!target) {
        setProtocolOutput("No task available for focus.");
      } else {
        dispatch({
          type: "task/set-status",
          payload: { taskId: target.id, status: "active" },
        });
        setProtocolOutput(`Focused task "${target.title}".`);
      }
    } else if (command === "done") {
      const target = selectedTask ?? visibleTasks[0];
      if (!target) {
        setProtocolOutput("No task selected.");
      } else {
        dispatch({ type: "task/complete", payload: { taskId: target.id } });
        setProtocolOutput(`Completed "${target.title}".`);
      }
    } else if (command === "reopen") {
      const target = selectedTask ?? Object.values(state.tasks).find((task) => task.status === "done");
      if (!target) {
        setProtocolOutput("No completed task available.");
      } else {
        dispatch({ type: "task/reopen", payload: { taskId: target.id } });
        setProtocolOutput(`Reopened "${target.title}".`);
      }
    } else if (command === "ai") {
      void runAIDailyBrief();
      setProtocolOutput("Running Groq productivity brief...");
    } else if (command === "theme") {
      dispatch({ type: "settings/toggle-dark-mode" });
      setProtocolOutput("Toggled theme.");
    } else if (command === "view") {
      const targetView = Object.keys(VIEW_LABELS).find((view) => view === argument) as ViewMode | undefined;
      if (!targetView) {
        setProtocolOutput(`Unknown view "${argument}".`);
      } else {
        dispatch({ type: "ui/set-view", payload: { view: targetView } });
        setProtocolOutput(`Switched to ${VIEW_LABELS[targetView]}.`);
      }
    } else if (command === "rollover") {
      dispatch({ type: "daily-rollover" });
      setProtocolOutput("Daily rollover triggered.");
    } else if (command === "compact") {
      dispatch({ type: "ui/toggle-compact" });
      setProtocolOutput("Toggled compact cards.");
    } else if (command === "pricing") {
      window.location.href = "/pricing";
    } else if (command === "checkout") {
      window.location.href = "/checkout";
    } else if (command === "command") {
      setProtocolOutput("Protocol command acknowledged.");
    } else {
      setProtocolOutput(`Unknown command "${command}".`);
    }
    setCommandDraft("");
    dispatch({ type: "ui/toggle-command-palette" });
  };

  const activeProjects = Object.values(state.projects).filter((project) => !project.archived);
  const tags = Object.values(state.tags);

  const updateView = (view: ViewMode) => {
    startTransition(() => {
      dispatch({ type: "ui/set-view", payload: { view } });
    });
  };

  const onSelectTask = (taskId: string) => {
    dispatch({ type: "ui/set-selected-task", payload: { taskId } });
  };

  const onStatusTask = (taskId: string, status: TaskStatus) => {
    dispatch({ type: "task/set-status", payload: { taskId, status } });
  };

  const onCompleteTask = (taskId: string) => {
    dispatch({ type: "task/complete", payload: { taskId } });
  };

  return (
    <main className={`page ${state.settings.darkMode ? "theme-dark" : "theme-light"}`}>
      <header className="topbar">
        <div>
          <h1>OmniTask HyperCore 9000</h1>
          <p>A terminal-grade, absurdly overengineered todo command center.</p>
        </div>
        <div className="topbar-actions">
          <button type="button" className="ghost-button" onClick={() => dispatch({ type: "undo" })}>
            Undo
          </button>
          <button type="button" className="ghost-button" onClick={() => dispatch({ type: "redo" })}>
            Redo
          </button>
          <button type="button" className="ghost-button" onClick={() => dispatch({ type: "daily-rollover" })}>
            Daily Rollover
          </button>
          <button
            type="button"
            className="ghost-button"
            onClick={() => dispatch({ type: "settings/toggle-dark-mode" })}
          >
            Toggle Theme
          </button>
          <button
            type="button"
            className="primary-button"
            onClick={() => dispatch({ type: "ui/toggle-command-palette" })}
          >
            Command Palette (⌘/Ctrl+K)
          </button>
          <button
            type="button"
            className="ghost-button"
            onClick={() => {
              void runCheckoutGrant(MICRO_PRODUCTS.map((product) => product.id), "app");
            }}
            disabled={busyProductId !== null}
          >
            Unlock Everything (Free)
          </button>
          <Link className="ghost-button" href="/pricing">
            Pricing
          </Link>
          <Link className="ghost-button" href="/checkout">
            Checkout
          </Link>
        </div>
      </header>

      <section className="dashboard-stats">
        <StatChip label="Open Tasks" value={metrics.openTasks} />
        <StatChip label="Completed" value={metrics.completedTasks} />
        <StatChip label="Blocked" value={metrics.blockedTasks} />
        <StatChip label="Overdue" value={metrics.overdueTasks} />
        <StatChip label="Focus Today" value={metrics.focusMinutesToday} />
        <StatChip label="Chaos Index" value={metrics.chaosIndex} />
        <StatChip label="Unlocked SKUs" value={commerceVault.unlockedProductIds.length} />
        <StatChip label="Listed Credits" value={commerceVault.totalListedCredits} />
        <StatChip label="Charged Credits" value={commerceVault.totalChargedCredits} />
        <StatChip label="Commerce Status" value={commerceStatus} />
      </section>

      <section className="layout-grid">
        <aside className="sidebar">
          <div className="panel">
            <SectionTitle title="Views" />
            <div className="view-list">
              {(Object.keys(VIEW_LABELS) as ViewMode[]).map((view) => (
                <button
                  key={view}
                  type="button"
                  className={`view-button ${state.ui.activeView === view ? "view-button--active" : ""}`}
                  onClick={() => updateView(view)}
                >
                  {VIEW_LABELS[view]}
                </button>
              ))}
            </div>
          </div>

          <TaskComposer
            state={state}
            dispatch={dispatch}
            aiDrafterUnlocked={aiDrafterUnlocked}
            onAIDraft={runAIDraftTask}
            aiBusy={aiBusy}
            aiOutput={aiOutput}
            aiSource={aiSource}
            onMicroPay={(productId) => {
              void runCheckoutGrant([productId], "app");
            }}
            microPayBusy={busyProductId === "ai-task-drafter"}
          />
          <ProjectComposer dispatch={dispatch} />
          <PomodoroPanel state={state} dispatch={dispatch} />
          <AICommercePanel
            visibleTasks={visibleTasks}
            unlockedAICount={AI_UNLOCK_PRODUCT_IDS.filter((id) => isUnlocked(commerceVault, id)).length}
            copilotUnlocked={aiCopilotUnlocked}
            analyticsUnlocked={analyticsUnlocked}
            onMicroPay={(productId) => {
              void runCheckoutGrant([productId], "app");
            }}
            microPayBusy={Boolean(busyProductId)}
            onGenerateBrief={() => {
              void runAIDailyBrief();
            }}
            onGenerateCheckoutCopy={() => {
              void runAICheckoutCopy();
            }}
            aiBusy={aiBusy}
            aiOutput={aiOutput}
            aiSource={aiSource}
          />
        </aside>

        <section className="content">
          <div className="panel panel--controls">
            <div className="controls-row">
              <input
                value={state.ui.query}
                onChange={(event) => dispatch({ type: "ui/set-query", payload: { query: event.target.value } })}
                placeholder="Filter query (status:active priority:critical tag:deep-work !status:done)"
              />
              <select
                value={state.ui.selectedProjectId}
                onChange={(event) =>
                  dispatch({ type: "ui/set-project-filter", payload: { projectId: event.target.value } })
                }
              >
                <option value="all">All Projects</option>
                {activeProjects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.icon} {project.name}
                  </option>
                ))}
              </select>
              <select
                value={state.ui.sortMode}
                onChange={(event) =>
                  dispatch({ type: "ui/set-sort", payload: { sortMode: event.target.value as SortMode } })
                }
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button type="button" className="ghost-button" onClick={() => dispatch({ type: "ui/toggle-compact" })}>
                Compact: {state.ui.compactCards ? "On" : "Off"}
              </button>
            </div>
            <div className="tag-strip">
              {tags.map((tag) => (
                <span key={tag.id} className="tag-dot" style={{ borderColor: tag.color }}>
                  {tag.label}
                </span>
              ))}
            </div>
          </div>

          {state.ui.activeView === "mission-control" ? (
            <section className="panel">
              <SectionTitle
                title="Mission Control"
                subtitle="Top scored work streams with quick controls and state pressure metrics."
              />
              <div className="mission-grid">
                {visibleTasks.slice(0, 12).map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    state={state}
                    onSelect={onSelectTask}
                    onStatus={onStatusTask}
                    onComplete={onCompleteTask}
                    onMicroPay={(productId) => {
                      void runCheckoutGrant([productId], "app");
                    }}
                    instantCompleteUnlocked={instantCompleteUnlocked}
                    microPayBusy={busyProductId === "instant-complete-button"}
                    compact={state.ui.compactCards}
                  />
                ))}
              </div>
              <div className="protocol-output">{protocolOutput}</div>
            </section>
          ) : null}

          {state.ui.activeView === "list" ? (
            <section className="panel">
              <SectionTitle title="Filtered Task List" subtitle={`${visibleTasks.length} tasks`} />
              <div className="list-stack">
                {visibleTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    state={state}
                    onSelect={onSelectTask}
                    onStatus={onStatusTask}
                    onComplete={onCompleteTask}
                    onMicroPay={(productId) => {
                      void runCheckoutGrant([productId], "app");
                    }}
                    instantCompleteUnlocked={instantCompleteUnlocked}
                    microPayBusy={busyProductId === "instant-complete-button"}
                    compact={state.ui.compactCards}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {state.ui.activeView === "kanban" ? (
            <KanbanView
              tasks={visibleTasks}
              state={state}
              onSelect={onSelectTask}
              onStatus={onStatusTask}
              onComplete={onCompleteTask}
              onMicroPay={(productId) => {
                void runCheckoutGrant([productId], "app");
              }}
              instantCompleteUnlocked={instantCompleteUnlocked}
              microPayBusy={busyProductId === "instant-complete-button"}
              compact={state.ui.compactCards}
            />
          ) : null}

          {state.ui.activeView === "matrix" ? (
            <MatrixView
              tasks={visibleTasks}
              state={state}
              onSelect={onSelectTask}
              onStatus={onStatusTask}
              onComplete={onCompleteTask}
              onMicroPay={(productId) => {
                void runCheckoutGrant([productId], "app");
              }}
              instantCompleteUnlocked={instantCompleteUnlocked}
              microPayBusy={busyProductId === "instant-complete-button"}
            />
          ) : null}

          {state.ui.activeView === "timeline" ? (
            <section className="panel">
              <SectionTitle title="Timeline Fabric" subtitle="Temporal pressure map of your active commitments." />
              <TimelineView tasks={visibleTasks} state={state} onSelect={onSelectTask} />
            </section>
          ) : null}

          {state.ui.activeView === "calendar" ? (
            <section className="panel">
              <SectionTitle title="Calendar Grid" subtitle="Date-distributed due windows." />
              <CalendarView
                tasks={visibleTasks}
                selectedDate={calendarDate}
                setSelectedDate={setCalendarDate}
                onSelect={onSelectTask}
              />
            </section>
          ) : null}

          {state.ui.activeView === "analytics" ? (
            <section className="analytics-stack">
              <div className="panel">
                <SectionTitle title="Analytics Upsell Layer" subtitle="Quant pack unlock adds AI report overlays." />
                <div className="panel-actions">
                  <MicroPayButton
                    productId="analytics-quant-pack"
                    unlocked={analyticsUnlocked}
                    busy={busyProductId === "analytics-quant-pack"}
                    onPay={(productId) => {
                      void runCheckoutGrant([productId], "app");
                    }}
                  />
                  <button
                    type="button"
                    className="ghost-button"
                    disabled={!analyticsUnlocked || aiBusy}
                    onClick={() => {
                      void runAIDailyBrief();
                    }}
                  >
                    {aiBusy ? "Generating..." : "Generate AI Analytics Note"}
                  </button>
                </div>
                <pre className="ai-preview ai-preview--compact">
                  {analyticsUnlocked
                    ? aiOutput || "Generate AI analytics note for this dataset."
                    : "Unlock Analytics Quantum Pack to enable generated commentary."}
                </pre>
              </div>
              <AnalyticsView state={state} visibleTasks={visibleTasks} />
            </section>
          ) : null}
          {state.ui.activeView === "automation-lab" ? <AutomationLab state={state} dispatch={dispatch} /> : null}
          {state.ui.activeView === "chronicle" ? <ChronicleView state={state} /> : null}
          {state.ui.activeView === "debugger" ? (
            <DebuggerView state={state} visibleTasks={visibleTasks} />
          ) : null}
          {state.ui.activeView === "vault" ? <VaultView state={state} dispatch={dispatch} /> : null}
        </section>

        {selectedTask ? (
          <TaskInspector
            state={state}
            task={selectedTask}
            dispatch={dispatch}
            onAIRewriteTask={(task) => {
              void runAIRewriteForTask(task);
            }}
            aiBusy={aiBusy}
            aiOutput={aiOutput}
            aiSource={aiSource}
            inspectorUnlocked={aiInspectorUnlocked}
            onMicroPay={(productId) => {
              void runCheckoutGrant([productId], "app");
            }}
            microPayBusy={busyProductId === "ai-inspector-pro"}
            onClose={() => dispatch({ type: "ui/set-selected-task", payload: { taskId: null } })}
          />
        ) : (
          <aside className="inspector inspector--empty">
            <h2>Inspector</h2>
            <p>Select a task card to inspect internals, checkpoints, and dependencies.</p>
            <div className="inspector-summary">
              <StatChip label="Projects" value={activeProjects.length} />
              <StatChip label="Tags" value={tags.length} />
              <StatChip label="Tasks Visible" value={visibleTasks.length} />
              <StatChip label="Rules" value={Object.keys(state.automationRules).length} />
              <StatChip label="Weight Σ" value={Object.values(state.settings.scoreWeights).reduce((a, b) => a + b, 0).toFixed(1)} />
              <StatChip label="Energy Σ" value={Object.values(ENERGY_VALUE).reduce((a, b) => a + b, 0)} />
            </div>
          </aside>
        )}
      </section>

      <CommandPalette
        isOpen={state.ui.showCommandPalette}
        draft={commandDraft}
        setDraft={setCommandDraft}
        execute={runCommandPaletteCommand}
        close={() => dispatch({ type: "ui/toggle-command-palette" })}
      />
    </main>
  );
}
