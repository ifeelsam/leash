"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SearchForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) router.push(`/agent/${encodeURIComponent(name.trim().toLowerCase())}`); }} className="flex w-full max-w-xl gap-2">
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="agent.name.eth" spellCheck={false}
        className="min-w-0 flex-1 rounded-xl border border-line2 bg-panel px-5 py-4 font-mono text-lg text-bone outline-none transition focus:border-bone/60" />
      <button className="rounded-xl bg-bone px-6 py-4 font-semibold text-ink transition hover:bg-white">Look up</button>
    </form>
  );
}
