"use client";
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { DemoState, Role } from "./types";
import { seedState } from "./seed";
import { orderBalance } from "./money";

const KEY = "oak-loom-furniture-demo-v2";

interface Ctx {
  state: DemoState;
  ready: boolean;
  update: (fn: (s: DemoState) => DemoState, audit?: { action: string; detail: string }) => void;
  reset: () => void;
  setRole: (r: Role) => void;
  setOnline: (v: boolean) => void;
  selectOrder: (id: string) => void;
  selectedOrderId: string;
  setSelectedOrderId: (id: string) => void;
  goView: (v: string) => void;
  view: string;
  setView: (v: string) => void;
}
const Ctx = createContext<Ctx | null>(null);

function withAudit(s: DemoState, audit?: { action: string; detail: string }): DemoState {
  let next = s;
  if (!s.online) next = { ...next, pendingSync: next.pendingSync + 1 };
  // auto-resolve overdue alerts whose balance is now cleared
  const cleared = new Set(next.orders.filter((o) => orderBalance(o) === 0 && o.status !== "Cancelled").map((o) => o.id));
  next = {
    ...next,
    alerts: next.alerts.map((a) => {
      if (a.recordType === "order" && cleared.has(a.recordId) && a.title.toLowerCase().includes("overdue")) return { ...a, state: "resolved" as const };
      return a;
    }),
  };
  if (audit) {
    next = {
      ...next,
      audit: [{ id: "AU-" + Date.now(), timeLabel: "27 Dec 2026, just now", actor: next.role, action: audit.action, detail: audit.detail }, ...next.audit].slice(0, 60),
    };
  }
  return next;
}

export function FurnitureProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(() => seedState());
  const [ready, setReady] = useState(false);
  const [view, setView] = useState("dashboard");
  const [selectedOrderId, setSelectedOrderId] = useState("1043");
  const hydrated = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoState;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from localStorage (external store) on mount
        if (parsed && parsed.items && parsed.orders) setState(parsed);
      }
    } catch { /* seed stays */ }
    hydrated.current = true;
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !hydrated.current) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full/blocked: demo still works in-memory */ }
  }, [state, ready]);

  const value = useMemo
<Ctx>(() => ({
    state, ready,
    update: (fn, audit) => setState((s) => withAudit(fn(s), audit)),
    reset: () => { const fresh = seedState(); setState(fresh); setSelectedOrderId("1043"); setView("dashboard"); try { localStorage.setItem(KEY, JSON.stringify(fresh)); } catch {} },
    setRole: (r) => setState((s) => ({ ...s, role: r })),
    setOnline: (v) => setState((s) => ({ ...s, online: v, pendingSync: v ? 0 : s.pendingSync })),
    selectOrder: (id) => setSelectedOrderId(id),
    selectedOrderId, setSelectedOrderId,
    goView: (v) => setView(v), view, setView,
  }), [state, ready, view, selectedOrderId]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFurniture(): Ctx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useFurniture outside provider");
  return v;
}
