"use client";
import React, { useState } from "react";
import { Lock, X } from "lucide-react";

export const statusColor: Record<string, string> = {
  "Quote": "bg-amber-100 text-amber-800",
  "Advance Booked": "bg-sky-100 text-sky-800",
  "In Production": "bg-violet-100 text-violet-800",
  "Ready in Godown": "bg-teal-100 text-teal-800",
  "Out for Delivery": "bg-orange-100 text-orange-800",
  "Delivered & Paid": "bg-emerald-100 text-emerald-800",
  "Overdue Balance": "bg-red-100 text-red-800",
  "Cancelled": "bg-stone-200 text-stone-600",
};
export function StatusBadge({ s }: { s: string }) {
  return <span className={`f-badge ${statusColor[s] ?? "bg-stone-100 text-stone-700"}`}>{s}</span>;
}

export function usePinGate() {
  const [pending, setPending] = useState<null | { reason: string; run: () => void }>(null);
  const gate = (reason: string, run: () => void) => setPending({ reason, run });
  const modal = pending ? (
    <PinModal reason={pending.reason} onCancel={() => setPending(null)} onOk={() => { const r = pending.run; setPending(null); r(); }} />
  ) : null;
  return { gate, modal };
}

export function PinModal({ reason, onOk, onCancel }: { reason: string; onOk: () => void; onCancel: () => void }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const submit = () => { if (pin === "1234") onOk(); else { setErr("Wrong PIN — demo Manager PIN is 1234."); setPin(""); } };
  return (
    <div className="f-modal" role="dialog" aria-modal="true" aria-label="Manager PIN">
      <div className="f-overlay" onClick={onCancel} />
      <div className="f-modalbox relative">
        <button className="absolute right-3 top-3 text-stone-400 hover:text-stone-700" onClick={onCancel} aria-label="Close"><X size={18} /></button>
        <div className="flex items-center gap-2 text-amber-800"><Lock size={18} /><h3 className="text-base font-bold text-stone-900">Manager PIN required</h3></div>
        <p className="mt-2 text-[13px] text-stone-600">{reason}</p>
        <label className="mt-4 block text-[12px] font-semibold text-stone-600">Enter Manager PIN (demo: 1234)
          <input autoFocus type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} className="f-input mt-1" placeholder="••••" aria-label="Manager PIN" />
        </label>
        {err ? <p className="mt-2 text-[12px] font-semibold text-red-600">{err}</p> : null}
        <div className="mt-4 flex justify-end gap-2">
          <button className="f-btn" onClick={onCancel}>Cancel</button>
          <button className="f-btn f-btn-primary" onClick={submit}>Verify PIN</button>
        </div>
      </div>
    </div>
  );
}

export function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}
function fallbackCopy(text: string): boolean {
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
    return true;
  } catch { return false; }
}
export const billPath = (id: string) => `/projects/bill/${id}`;
export function whatsappReminder(name: string, billNo: string, balance: string, id: string) {
  const link = typeof window !== "undefined" ? `${window.location.origin}/projects/bill/${id}` : `/projects/bill/${id}`;
  return `Hello ${name}, this is Oak & Loom Furnishings. Your bill ${billNo} has ${balance} pending. You can view it and pay here: ${link}`;
}
