import { cn } from "@/lib/cn";

export type Filter = "all" | "true" | "false";

const TABS: { value: Filter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "true", label: "완료" },
  { value: "false", label: "미완료" },
];

interface FilterTabsProps {
  value: Filter;
  onChange: (value: Filter) => void;
  /** segmented: 데스크톱 툴바용, underline: 모바일 목록 상단용 */
  variant: "segmented" | "underline";
  className?: string;
}

export function FilterTabs({
  value,
  onChange,
  variant,
  className,
}: FilterTabsProps) {
  if (variant === "underline") {
    return (
      <div
        role="tablist"
        aria-label="완료 상태"
        className={cn("grid grid-cols-3 border-b border-line", className)}
      >
        {TABS.map((tab) => {
          const active = value === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.value)}
              className={cn(
                "-mb-px h-12 cursor-pointer border-b-2 text-[15px] transition-colors",
                active
                  ? "border-accent font-semibold text-accent"
                  : "border-transparent font-medium text-muted hover:text-fg",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label="완료 상태"
      className={cn("flex gap-0.5 rounded-[11px] bg-subtle p-1", className)}
    >
      {TABS.map((tab) => {
        const active = value === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              "h-[34px] min-w-16 cursor-pointer rounded-lg px-3.5 text-sm transition-colors",
              active
                ? "bg-tab-on font-semibold text-fg shadow-sm dark:shadow-none"
                : "font-medium text-muted hover:text-fg",
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
