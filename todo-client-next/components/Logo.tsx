export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <svg
        width="30"
        height="30"
        viewBox="0 0 30 30"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="30" height="30" rx="9" className="fill-accent" />
        <path
          d="M9 15.5l4 4 8-9"
          fill="none"
          className="stroke-on-accent"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-lg font-bold tracking-tight">Doit</span>
    </div>
  );
}
