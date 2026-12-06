export const COLORS = { Executed: "#3ddc97", Approved: "#3ddc97", Queued: "#ffb224", Rejected: "#ff5252", Denied: "#8c919b" } as const;

export const Pill = ({ color = "#8c919b", children }: { color?: string; children: React.ReactNode }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 font-mono text-[13px]" style={{ color, borderColor: `${color}55`, background: `${color}18` }}>{children}</span>
);

export const Card = ({ title, right, children, className = "" }: { title?: string; right?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={`rounded-2xl border border-line2 bg-panel/80 p-6 backdrop-blur ${className}`}>
    {title && <div className="mb-4 flex items-center justify-between"><h2 className="font-mono text-[12px] uppercase tracking-[0.18em] text-dim">{title}</h2>{right}</div>}
    {children}
  </section>
);

export const Spinner = () => <span className="spin inline-block h-4 w-4 rounded-full border-2 border-dim2 border-t-bone" />;

export const short = (s: string, a = 6, b = 4) => (s.length > a + b + 2 ? `${s.slice(0, a + 2)}…${s.slice(-b)}` : s);

export const ago = (t: number) => {
  const d = Math.max(0, Math.floor(Date.now() / 1000) - t);
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d / 60)}m ago`;
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`;
  return `${Math.floor(d / 86400)}d ago`;
};
