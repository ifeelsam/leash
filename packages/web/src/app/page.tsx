"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Brand, Mark } from "@/components/Brand";

const fleet = (process.env.NEXT_PUBLIC_FLEET ?? "").split(",").map((s) => s.trim()).filter(Boolean);

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const go = (n: string) => n.trim() && router.push(`/agent/${encodeURIComponent(n.trim().toLowerCase())}`);
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col px-6 py-8">
      <header className="flex items-center justify-between"><Brand /><a className="text-sm text-dim hover:text-bone" href="https://github.com" target="_blank" rel="noreferrer">Docs</a></header>
      <section className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="rise mb-8 opacity-90"><Mark size={84} /></div>
        <h1 className="rise font-serif text-6xl italic leading-[1.02] tracking-tight sm:text-7xl">The chain holds the leash.</h1>
        <p className="rise mt-5 max-w-xl text-lg text-dim">Look up any AI agent by its ENS name. See what it did, what it was refused, and verify its reasoning against what the vault recorded.</p>
        <form onSubmit={(e) => { e.preventDefault(); go(name); }} className="rise mt-10 flex w-full max-w-xl gap-2">
          <input
            autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="agent.name.eth" spellCheck={false}
            className="min-w-0 flex-1 rounded-xl border border-line2 bg-panel px-5 py-4 font-mono text-lg text-bone outline-none transition focus:border-bone/60"
          />
          <button className="rounded-xl bg-bone px-6 py-4 font-semibold text-ink transition hover:bg-white">Look up</button>
        </form>
        {fleet.length > 0 && (
          <div className="rise mt-6 flex flex-wrap justify-center gap-2">
            {fleet.map((n) => (<button key={n} onClick={() => go(n)} className="rounded-full border border-line2 px-4 py-1.5 font-mono text-sm text-dim transition hover:border-bone/50 hover:text-bone">{n}</button>))}
          </div>
        )}
      </section>
    </main>
  );
}
