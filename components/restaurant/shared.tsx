"use client";
import React, { useState } from "react";
import { X } from "lucide-react";

export async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); return true;
    } catch { return false; }
  }
}

export function Badge({ text, bg, fg }: { text: string; bg: string; fg: string }) {
  return <span className="r-badge" style={{ background: bg, color: fg }}>{text}</span>;
}

export function statusBadge(status: string) {
  const map: Record<string, [string, string]> = {
    Free: ["#dcfce7", "#166534"], Occupied: ["#fef3c7", "#92400e"], Billing: ["#fee2e2", "#991b1b"],
    Reserved: ["#e0e7ff", "#3730a3"], Cleaning: ["#f3f4f6", "#4b5563"],
    Running: ["#fef3c7", "#92400e"], Settled: ["#dcfce7", "#166534"], Cancelled: ["#f3f4f6", "#6b7280"],
    new: ["#dbeafe", "#1e40af"], preparing: ["#fef3c7", "#92400e"], ready: ["#dcfce7", "#166534"], served: ["#f3f4f6", "#6b7280"],
    Printed: ["#dcfce7", "#166534"], Queued: ["#fef3c7", "#92400e"], Failed: ["#fee2e2", "#991b1b"],
  };
  const [bg, fg] = map[status] ?? ["#f3f4f6", "#374151"];
  return <Badge text={status} bg={bg} fg={fg} />;
}

export function PinModal({ open, title, onClose, onOk }: { open: boolean; title: string; onClose: () => void; onOk: () => void }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  if (!open) return null;
  const submit = () => {
    if (pin === "1234") { setPin(""); setErr(""); onOk(); onClose(); }
    else setErr("Wrong PIN — demo manager PIN is 1234.");
  };
  return (
    <div className="r-modal">
      <div className="r-overlay" onClick={onClose} />
      <div className="r-modalbox" style={{ width: "min(360px,100%)", position: "relative" }}>
        <button className="r-btn" style={{ position: "absolute", top: 10, right: 10, padding: "4px 8px" }} onClick={onClose} aria-label="Close"><X size={15} /></button>
        <h3 style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>Manager PIN required</h3>
        <p style={{ fontSize: 13, color: "#5b6b60", marginBottom: 12 }}>{title}</p>
        <input className="r-input" type="password" inputMode="numeric" placeholder="Enter PIN (demo: 1234)" value={pin} onChange={(e) => setPin(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} autoFocus />
        {err ? <p style={{ color: "#b91c1c", fontSize: 12.5, marginTop: 8 }}>{err}</p> : null}
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <button className="r-btn r-btn-primary" onClick={submit} style={{ flex: 1, justifyContent: "center" }}>Continue</button>
          <button className="r-btn" onClick={() => { setPin(""); setErr(""); onClose(); }}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

export function EmptyNote({ text }: { text: string }) {
  return <div className="r-card" style={{ padding: 22, textAlign: "center", color: "#718078", fontSize: 13.5 }}>{text}</div>;
}
