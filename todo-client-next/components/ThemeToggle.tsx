"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

const noop = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // 서버 렌더링 중에는 테마를 알 수 없으므로 마운트 후에만 아이콘 표시
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "라이트 모드로 전환" : "다크 모드로 전환"}
      className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-[10px] text-muted transition-colors hover:bg-subtle hover:text-fg"
    >
      {mounted ? (
        isDark ? (
          <Sun size={18} aria-hidden="true" />
        ) : (
          <Moon size={18} aria-hidden="true" />
        )
      ) : (
        <span className="size-[18px]" />
      )}
    </button>
  );
}
