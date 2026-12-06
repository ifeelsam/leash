import { interpolate, useCurrentFrame } from "remotion";
import { REAL, DEMO } from "../data";
import { C, F, OUT, ramp } from "../theme";
import { Mark } from "./Logo";
import { Cursor, Dot, Pill } from "./bits";

export type Row = {
  id: string;
  at: number; // frame the row appears
  kind: "ok" | "warn" | "bad";
  title: string;
  sub: string;
  tx?: string;
  time: string;
  /** warn → ok at this frame (owner approved) */
  resolveAt?: number;
  /** frame the cursor presses Approve (queued rows) */
  approveAt?: number;
  /** row shows "proposing…" until this frame, then reveals */
  revealAt?: number;
};

const COL = { ok: C.ok, warn: C.warn, bad: C.bad };
const LABEL = { ok: "Executed", warn: "Queued", bad: "Rejected" };
export const ROW_H = 112;
const FEED_TOP = 188; // y of first row inside window body (for cursor targeting)

const Meter: React.FC<{ spent: number; cap: number; reserved?: number }> = ({ spent, cap }) => (
  <div style={{ height: 10, borderRadius: 99, background: "rgba(255,255,255,.07)", overflow: "hidden" }}>
    <div style={{ width: `${Math.min(100, (spent / cap) * 100)}%`, height: "100%", borderRadius: 99, background: `linear-gradient(90deg, ${C.ok}, ${C.ok}cc)`, boxShadow: `0 0 18px ${C.ok}88` }} />
  </div>
);

const Icon: React.FC<{ kind: Row["kind"]; size?: number }> = ({ kind, size = 46 }) => {
  const c = COL[kind];
  return (
    <div style={{ width: size, height: size, borderRadius: 14, background: `${c}18`, border: `1.5px solid ${c}55`, display: "grid", placeItems: "center" }}>
      <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        {kind === "ok" && <path d="M5 12.5 L10 17.5 L19 7" />}
        {kind === "warn" && <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5 V12 L15 14" /></>}
        {kind === "bad" && <path d="M6 6 L18 18 M18 6 L6 18" />}
      </svg>
    </div>
  );
};

export const Dashboard: React.FC<{
  rows: Row[];
  spent: (f: number) => number;
  balance: (f: number) => number;
  cursor?: { x: number; y: number; press: number } | null;
  flash?: number; // 0..1 red edge pulse
}> = ({ rows, spent, balance, cursor, flash = 0 }) => {
  const f = useCurrentFrame();
  const vis = rows.filter((r) => f >= r.at).sort((a, b) => b.at - a.at);
  const s = spent(f);
  const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
  return (
    <div style={{ position: "relative", width: 1500, height: 794, borderRadius: 20, background: C.panel, border: `1px solid ${C.line2}`, overflow: "hidden", boxShadow: `0 50px 140px rgba(0,0,0,.7), 0 0 ${flash * 160}px ${C.bad}${Math.round(flash * 120).toString(16).padStart(2, "0")}`, fontFamily: F.sans, color: C.bone }}>
      {/* top bar */}
      <div style={{ height: 76, display: "flex", alignItems: "center", gap: 18, padding: "0 28px", borderBottom: `1px solid ${C.line}`, background: C.panel2 }}>
        <Mark size={34} />
        <span style={{ fontWeight: 600, fontSize: 26, letterSpacing: -1 }}>leash</span>
        <div style={{ marginLeft: 36, display: "flex", alignItems: "center", gap: 12, padding: "9px 18px", borderRadius: 12, background: "rgba(255,255,255,.05)", border: `1px solid ${C.line2}`, fontFamily: F.mono, fontSize: 20 }}>
          {DEMO.ens}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.ok} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5 L10 17.5 L19 7" /></svg>
        </div>
        <div style={{ flex: 1 }} />
        <Pill color={C.bone} size={17}>Tachi Signet</Pill>
        <Pill color={C.dim} size={17} fill={false}>Hedera testnet</Pill>
        <Pill color={C.ok} size={17}><Dot color={C.ok} size={9} /> owner 0x0c03…0904</Pill>
      </div>
      <div style={{ display: "flex", height: 794 - 76 }}>
        {/* left rail */}
        <div style={{ width: 440, padding: 28, borderRight: `1px solid ${C.line}`, display: "flex", flexDirection: "column", gap: 26 }}>
          <div>
            <div style={{ fontFamily: F.mono, fontSize: 15, color: C.dim, letterSpacing: 1.4 }}>SPENT TODAY · tUSD</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 12, margin: "10px 0 16px" }}>
              <span style={{ fontSize: 60, fontWeight: 600, letterSpacing: -2.5, fontVariantNumeric: "tabular-nums" }}>{fmt(s)}</span>
              <span style={{ fontSize: 24, color: C.dim }}>/ {REAL.limits.dailyCap}</span>
            </div>
            <Meter spent={s} cap={2000} />
          </div>
          <div>
            <div style={{ fontFamily: F.mono, fontSize: 15, color: C.dim, letterSpacing: 1.4, marginBottom: 12 }}>VAULT BALANCE</div>
            <div style={{ fontSize: 38, fontWeight: 500, letterSpacing: -1.2, fontVariantNumeric: "tabular-nums" }}>{fmt(balance(f))} <span style={{ color: C.dim, fontSize: 22 }}>tUSD</span></div>
          </div>
          <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 22 }}>
            <div style={{ fontFamily: F.mono, fontSize: 15, color: C.dim, letterSpacing: 1.4, marginBottom: 14 }}>POLICY · FROM THE VAULT</div>
            {[
              ["max per trade", `${REAL.limits.maxPerTx}`],
              ["daily cap", `${REAL.limits.dailyCap}`],
              ["approval above", `${REAL.limits.approvalThreshold}`],
              ["max slippage", "1.00%"],
              ["tokens", "tUSD · tBTC"],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", fontSize: 20 }}>
                <span style={{ color: C.dim }}>{k}</span>
                <span style={{ fontFamily: F.mono }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
        {/* feed */}
        <div style={{ flex: 1, padding: "28px 32px", position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
            <span style={{ fontSize: 28, fontWeight: 600, letterSpacing: -0.8 }}>Activity</span>
            <Pill color={C.dim} size={15} fill={false}>live · from vault events</Pill>
          </div>
          {vis.map((r) => {
            const p = ramp(f, r.at, 26);
            const resolved = r.resolveAt !== undefined && f >= r.resolveAt;
            const kind: Row["kind"] = resolved ? "ok" : r.kind;
            const pending = r.revealAt !== undefined && f < r.revealAt;
            const col = pending ? C.dim : COL[kind];
            const flashK = r.resolveAt !== undefined ? ramp(f, r.resolveAt, 18) * (1 - ramp(f, r.resolveAt + 18, 30)) : 0;
            return (
              <div key={r.id} style={{ height: ROW_H * p, overflow: "hidden", opacity: p }}>
                <div style={{ height: ROW_H - 12, marginBottom: 12, borderRadius: 16, padding: "0 22px", display: "flex", alignItems: "center", gap: 20, background: `linear-gradient(90deg, ${col}${pending ? "10" : "14"}, rgba(255,255,255,.025) 45%)`, border: `1px solid ${col}${Math.round(40 + flashK * 120).toString(16)}`, boxShadow: flashK ? `0 0 ${50 * flashK}px ${col}66` : "none" }}>
                  {pending ? <div style={{ width: 46, height: 46, borderRadius: 14, border: `2px solid ${C.dim2}`, borderTopColor: C.bone, transform: `rotate(${f * 14}deg)` }} /> : <Icon kind={kind} />}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 24, fontWeight: 500, letterSpacing: -0.4 }}>{r.title}</div>
                    <div style={{ fontFamily: F.mono, fontSize: 17.5, color: pending ? C.dim : kind === "bad" ? "#ff9b9b" : C.dim, marginTop: 5, whiteSpace: "nowrap" }}>{pending ? "proposing onchain…" : r.sub}</div>
                  </div>
                  {r.kind === "warn" && !resolved && (
                    <div style={{ display: "flex", gap: 10 }}>
                      <div style={{ padding: "10px 22px", borderRadius: 11, background: f >= (r.approveAt ?? 1e9) - 3 ? C.ok : C.bone, color: C.ink, fontWeight: 600, fontSize: 20 }}>Approve</div>
                      <div style={{ padding: "10px 22px", borderRadius: 11, border: `1.5px solid ${C.line2}`, color: C.dim, fontWeight: 500, fontSize: 20 }}>Deny</div>
                    </div>
                  )}
                  <div style={{ textAlign: "right" }}>
                    <Pill color={pending ? C.dim : COL[kind]} size={17}>{pending ? "Pending" : LABEL[kind]}</Pill>
                    <div style={{ fontFamily: F.mono, fontSize: 15, color: C.dim2, marginTop: 8 }}>{pending ? "" : `${r.time}${r.tx ? ` · ${r.tx.slice(0, 8)}…` : ""}`}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {cursor && <Cursor x={cursor.x} y={cursor.y} press={cursor.press} />}
    </div>
  );
};

/** cursor path helper: interpolate between waypoints [frame, x, y] */
export const path = (f: number, pts: [number, number, number][]) => ({
  x: interpolate(f, pts.map((p) => p[0]), pts.map((p) => p[1]), { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: OUT }),
  y: interpolate(f, pts.map((p) => p[0]), pts.map((p) => p[2]), { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: OUT }),
});
export { FEED_TOP };
