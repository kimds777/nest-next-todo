import { Check, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";

export interface Todo {
  id: number;
  title: string;
  completed: boolean;
  createdAt?: string;
}

interface TodoItemProps {
  todo: Todo;
  isEditing: boolean;
  editTitle: string;
  onEditTitleChange: (value: string) => void;
  onToggle: () => void;
  onStartEdit: () => void;
  onRemove: () => void;
  onSave: () => void;
  onCancel: () => void;
}

const formatDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString("ko-KR", {
        month: "long",
        day: "numeric",
      })
    : "";

export function TodoItem({
  todo,
  isEditing,
  editTitle,
  onEditTitleChange,
  onToggle,
  onStartEdit,
  onRemove,
  onSave,
  onCancel,
}: TodoItemProps) {
  return (
    <li className="flex min-h-[60px] items-center gap-3.5 border-t border-line py-2 pr-3 pl-[18px] first:border-t-0">
      {/* 완료 체크 */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={todo.completed ? "완료 취소" : "완료로 표시"}
        aria-pressed={todo.completed}
        className={cn(
          "grid size-6 shrink-0 cursor-pointer place-items-center rounded-full border-[1.8px] transition-colors",
          todo.completed
            ? "border-accent bg-accent text-on-accent"
            : "border-line-strong hover:border-accent",
        )}
      >
        {todo.completed && (
          <Check size={14} strokeWidth={3} aria-hidden="true" />
        )}
      </button>

      {isEditing ? (
        /* 수정 모드 */
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave();
          }}
          className="flex min-w-0 flex-1 flex-wrap gap-2"
        >
          <label htmlFor={`edit-${todo.id}`} className="sr-only">
            할 일 수정
          </label>
          <input
            id={`edit-${todo.id}`}
            autoFocus
            value={editTitle}
            onChange={(e) => onEditTitleChange(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && onCancel()}
            className="h-10 min-w-0 flex-[1_1_200px] rounded-[9px] border-[1.5px] border-accent bg-canvas px-3 text-[15px] outline-none"
          />
          <div className="flex gap-1.5">
            <button
              type="submit"
              className="h-10 cursor-pointer rounded-[9px] bg-accent px-3.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
            >
              저장
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="h-10 cursor-pointer rounded-[9px] border border-line px-3.5 text-sm transition-colors hover:bg-subtle"
            >
              취소
            </button>
          </div>
        </form>
      ) : (
        /* 보기 모드 */
        <>
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "break-words",
                todo.completed && "text-muted line-through",
              )}
            >
              {todo.title}
            </p>
            {todo.createdAt && (
              <p className="text-xs text-muted">{formatDate(todo.createdAt)}</p>
            )}
          </div>
          <div className="flex gap-0.5">
            <button
              type="button"
              onClick={onStartEdit}
              aria-label="수정"
              className="grid size-11 cursor-pointer place-items-center rounded-[10px] text-muted transition-colors hover:bg-subtle hover:text-fg"
            >
              <Pencil size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onRemove}
              aria-label="삭제"
              className="grid size-11 cursor-pointer place-items-center rounded-[10px] text-muted transition-colors hover:bg-subtle hover:text-red-600 dark:hover:text-red-400"
            >
              <Trash2 size={18} aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </li>
  );
}
