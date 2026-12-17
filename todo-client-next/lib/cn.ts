// 조건부 className을 합치는 작은 헬퍼 (clsx 대체)
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}
