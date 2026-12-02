export type Step = "upload" | "map" | "classify" | "dashboard";

type Props = {
  step: Step;
  available?: Record<Step, boolean> | undefined;
  onStepChange?: ((step: Step) => void) | undefined;
  fileLabel?: string | null | undefined;
  onReset?: (() => void) | undefined;
  onLeaveSample?: (() => void) | undefined;
};

const STEPS = [
  { key: "upload", label: "Upload" },
  { key: "map", label: "Map" },
  { key: "classify", label: "Classify" },
  { key: "dashboard", label: "Dashboard" },
] as const;

export function SiteHeader({
  step,
  available,
  onStepChange,
  fileLabel,
  onReset,
  onLeaveSample,
}: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-5 sm:gap-8 sm:px-8">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-md bg-terracotta font-display text-sm font-semibold text-card">
            V
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">
            VoiceOfCustomer
          </span>
          <span className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            AI
          </span>
        </div>
        <nav className="ml-2 hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          {STEPS.map((s) => {
            const enabled = (available?.[s.key] ?? false) && Boolean(onStepChange);
            const active = s.key === step;
            return (
              <button
                key={s.key}
                type="button"
                disabled={!enabled}
                onClick={() => onStepChange?.(s.key)}
                className={`transition-colors ${
                  active ? "font-medium text-ink" : ""
                } ${
                  enabled
                    ? "cursor-pointer hover:text-ink"
                    : "cursor-default opacity-50"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {fileLabel ? (
            <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
              {fileLabel}
            </span>
          ) : null}
          {onLeaveSample ? (
            <button
              type="button"
              onClick={onLeaveSample}
              className="rounded-md border border-line px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-terracotta hover:text-terracotta sm:text-sm"
            >
              Back to upload
            </button>
          ) : null}
          {onReset ? (
            <button
              onClick={onReset}
              className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-paper transition-opacity hover:opacity-90"
            >
              New upload
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
