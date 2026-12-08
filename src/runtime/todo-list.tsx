import { useState, type CSSProperties, type JSX } from "react";
import { CanvasChevron } from "./card";
import { useHostTheme } from "./host";

export type TodoStatus = "pending" | "in_progress" | "completed" | "cancelled";

export interface TodoItem {
  readonly id: string;
  readonly content: string;
  readonly status: TodoStatus;
}

export type TodoListProps = {
  todos?: readonly TodoItem[];
  dimmedTodoIds?: ReadonlySet<string>;
  onTodoClick?: (todo: TodoItem) => void;
  style?: CSSProperties;
};

function StatusIcon({ status }: { status: TodoStatus }) {
  const theme = useHostTheme();
  const color =
    status === "completed"
      ? theme.chart.palette.green
      : status === "in_progress"
        ? theme.accent.primary
        : status === "cancelled"
          ? theme.text.quaternary
          : theme.text.tertiary;
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ flex: "0 0 auto", display: "block" }}>
      <circle cx="8" cy="8" r="6" fill="none" stroke={color} strokeWidth="1.4" />
      {status === "completed" ? (
        <path d="M5 8.2 L7.1 10.2 L11 6" fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
      ) : null}
      {status === "in_progress" ? <path d="M8 4.5 A3.5 3.5 0 0 1 11.5 8" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" /> : null}
      {status === "cancelled" ? <path d="M5.2 8 H10.8" stroke={color} strokeWidth="1.4" strokeLinecap="round" /> : null}
    </svg>
  );
}

export function TodoList({ todos, dimmedTodoIds, onTodoClick, style }: TodoListProps): JSX.Element | null {
  const theme = useHostTheme();
  if (!todos) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", minWidth: 0, ...style }}>
      {todos.map((todo) => {
        const dimmed = dimmedTodoIds?.has(todo.id) || todo.status === "cancelled";
        return (
          <button
            key={todo.id}
            type="button"
            onClick={() => onTodoClick?.(todo)}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 8,
              width: "100%",
              textAlign: "left",
              border: "none",
              background: "transparent",
              color: theme.text.primary,
              padding: "6px 4px",
              cursor: "pointer",
              opacity: dimmed ? 0.45 : 1,
              font: "inherit",
              fontSize: 14,
              lineHeight: "20px",
            }}
          >
            <StatusIcon status={todo.status} />
            <span
              style={{
                textDecoration: todo.status === "cancelled" ? "line-through" : "none",
                whiteSpace: "pre-wrap",
              }}
            >
              {todo.content}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export type TodoListCardProps = {
  todos?: readonly TodoItem[];
  dimmedTodoIds?: ReadonlySet<string>;
  defaultExpanded?: boolean;
  onTodoClick?: (todo: TodoItem) => void;
  style?: CSSProperties;
};

export function TodoListCard({
  todos,
  dimmedTodoIds,
  defaultExpanded = false,
  onTodoClick,
  style,
}: TodoListCardProps): JSX.Element | null {
  const theme = useHostTheme();
  const [open, setOpen] = useState(defaultExpanded);
  if (!todos) return null;
  const done = todos.filter((todo) => todo.status === "completed").length;
  return (
    <section
      style={{
        border: `1px solid ${theme.stroke.tertiary}`,
        borderRadius: theme.radius.lg,
        background: theme.bg.elevated,
        minWidth: 0,
        ...style,
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: 8,
          minHeight: 32,
          padding: "0 12px",
          border: "none",
          background: "transparent",
          color: theme.text.primary,
          cursor: "pointer",
          font: "inherit",
          fontSize: 13,
          textAlign: "left",
        }}
      >
        <CanvasChevron expanded={open} />
        <span>
          {done} / {todos.length} Done
        </span>
      </button>
      {open ? (
        <div style={{ padding: "0 8px 8px" }}>
          <TodoList todos={todos} dimmedTodoIds={dimmedTodoIds} onTodoClick={onTodoClick} />
        </div>
      ) : null}
    </section>
  );
}
