"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Order, OrderLine, Payment, RestState, Table } from "./types";
import { seedState, itemById } from "./seed";
import { orderBalance, orderBill } from "./money";

const KEY = "spice-route-restaurant-demo-v1";
const nid = () => Math.random().toString(36).slice(2, 9);

interface Ctx {
  state: RestState;
  role: string;
  setRole: (r: string) => void;
  online: boolean;
  setOnline: (v: boolean) => void;
  queued: number;
  log: (action: string, detail: string) => void;
  addLine: (orderId: string, itemId: string, qty: number, variant: string, note: string, unitPaise: number) => void;
  setLineQty: (orderId: string, uid: string, qty: number) => void;
  voidLine: (orderId: string, uid: string) => void;
  sendKOT: (orderId: string) => void;
  setLineStatus: (orderId: string, uid: string, status: OrderLine["status"]) => void;
  setDiscount: (orderId: string, pct: number) => void;
  setService: (orderId: string, pct: number) => void;
  setGstMode: (orderId: string, mode: Order["gstMode"]) => void;
  createOrder: (type: Order["type"], tableId: string | null, customer: string, phone: string, serverName: string) => Order;
  requestBill: (orderId: string) => void;
  recordPayment: (orderId: string, tender: Payment["tender"], amountPaise: number) => void;
  settle: (orderId: string, tender: Payment["tender"]) => void;
  cancelOrder: (orderId: string) => void;
  seatTable: (tableId: string, party: number, orderId: string) => void;
  freeTable: (tableId: string, next: Table["status"]) => void;
  reserveTable: (tableId: string, text: string) => void;
  addPrintJob: (kind: string, ref: string) => void;
  retryJob: (id: string) => void;
  reprintJob: (id: string) => void;
  resetDemo: () => void;
}

const RestCtx = createContext<Ctx | null>(null);

export function RestaurantProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<RestState>(() => seedState());
  const [role, setRole] = useState("Owner");
  const [online, setOnlineState] = useState(true);
  const [queued, setQueued] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from localStorage (external store) on mount
      if (raw) setState(JSON.parse(raw) as RestState);
    } catch { /* seed stays */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ } }
  }, [state, loaded]);

  const setOnline = useCallback((v: boolean) => {
    setOnlineState(v);
    if (v) setQueued((q) => (q > 0 ? 0 : q));
  }, []);

  const touch = useCallback(() => { if (!online) setQueued((q) => q + 1); }, [online]);

  const log = useCallback((action: string, detail: string) => {
    setState((s) => ({ ...s, audit: [{ id: nid(), at: Date.now(), actor: role, action, detail }, ...s.audit].slice(0, 80) }));
  }, [role]);

  const patchOrder = useCallback((orderId: string, fn: (o: Order) => Order) => {
    setState((s) => ({ ...s, orders: s.orders.map((o) => (o.id === orderId ? fn(o) : o)) }));
    touch();
  }, [touch]);

  const addLine: Ctx["addLine"] = (orderId, itemId, qty, variant, note, unitPaise) => {
    const m = itemById(itemId);
    patchOrder(orderId, (o) => ({
      ...o,
      lines: [...o.lines, { uid: nid(), itemId, name: m.name, variant, unitPaise, qty, note, station: m.station, status: "new" as const, sentAt: null, delta: o.kotSentAt !== null }],
    }));
  };

  const setLineQty: Ctx["setLineQty"] = (orderId, uid, qty) => {
    patchOrder(orderId, (o) => ({ ...o, lines: o.lines.map((l) => (l.uid === uid && qty > 0 ? { ...l, qty, delta: l.sentAt !== null ? true : o.kotSentAt !== null } : l)) }));
  };

  const voidLine: Ctx["voidLine"] = (orderId, uid) => {
    patchOrder(orderId, (o) => ({ ...o, lines: o.lines.filter((l) => l.uid !== uid) }));
    log("Void line", `${orderId} line removed`);
  };

  const sendKOT: Ctx["sendKOT"] = (orderId) => {
    const now = Date.now();
    let stations: string[] = [];
    let ref = "";
    setState((s) => {
      const o = s.orders.find((x) => x.id === orderId);
      if (!o) return s;
      const fresh = o.lines.filter((l) => l.status === "new");
      if (!fresh.length) return s;
      stations = [...new Set(fresh.map((l) => l.station))];
      ref = o.number;
      const updated: Order = { ...o, kotSentAt: o.kotSentAt ?? now, lines: o.lines.map((l) => (l.status === "new" ? { ...l, status: "preparing" as const, sentAt: now, delta: o.kotSentAt !== null } : l)) };
      return { ...s, orders: s.orders.map((x) => (x.id === orderId ? updated : x)), printJobs: [{ id: nid(), kind: `KOT slip · ${stations.join(", ")}`, ref: o.number, state: online ? "Printed" as const : "Queued" as const, copies: 1, at: now }, ...s.printJobs] };
    });
    if (ref) log("KOT sent", `${ref} → ${stations.join(", ")}`);
  };

  const setLineStatus: Ctx["setLineStatus"] = (orderId, uid, status) =>
    patchOrder(orderId, (o) => ({ ...o, lines: o.lines.map((l) => (l.uid === uid ? { ...l, status } : l)) }));

  const setDiscount: Ctx["setDiscount"] = (orderId, pct) => { patchOrder(orderId, (o) => ({ ...o, discountPct: pct })); log("Discount", `${orderId} ${pct}%`); };
  const setService: Ctx["setService"] = (orderId, pct) => patchOrder(orderId, (o) => ({ ...o, servicePct: pct }));
  const setGstMode: Ctx["setGstMode"] = (orderId, mode) => patchOrder(orderId, (o) => ({ ...o, gstMode: mode }));

  const createOrder: Ctx["createOrder"] = (type, tableId, customer, phone, serverName) => {
    const id = nid();
    const number = "";
    setState((s) => {
      const num = `SR-${s.seq}`;
      const o: Order = { id, number: num, type, tableId, customer: customer.trim() || "Walk-in guest", phone: phone.trim() || "—", lines: [], discountPct: 0, servicePct: type === "Dine-In" ? 5 : 0, gstMode: "Inclusive", status: "Running", createdAt: Date.now(), kotSentAt: null, payments: [], settledAt: null, serverName };
      return { ...s, seq: s.seq + 1, orders: [o, ...s.orders] };
    });
    touch();
    return { id, number, type, tableId, customer, phone, lines: [], discountPct: 0, servicePct: type === "Dine-In" ? 5 : 0, gstMode: "Inclusive", status: "Running", createdAt: Date.now(), kotSentAt: null, payments: [], settledAt: null, serverName } as Order;
  };

  const requestBill: Ctx["requestBill"] = (orderId) => {
    patchOrder(orderId, (o) => ({ ...o, status: "Billing" }));
    setState((s) => {
      const o = s.orders.find((x) => x.id === orderId);
      return o ? { ...s, printJobs: [{ id: nid(), kind: "Bill · 80mm thermal", ref: o.number, state: online ? "Printed" : "Queued", copies: 1, at: Date.now() }, ...s.printJobs] } : s;
    });
  };

  const recordPayment: Ctx["recordPayment"] = (orderId, tender, amountPaise) => {
    patchOrder(orderId, (o) => ({ ...o, payments: [...o.payments, { id: nid(), tender, amountPaise, at: Date.now(), by: role }] }));
    log("Payment", `${orderId} ${tender} recorded`);
  };

  const settle: Ctx["settle"] = (orderId, tender) => {
    setState((s) => {
      const o = s.orders.find((x) => x.id === orderId);
      if (!o) return s;
      const bal = orderBalance(o);
      const settled: Order = { ...o, status: "Settled", settledAt: Date.now(), payments: bal > 0 ? [...o.payments, { id: nid(), tender, amountPaise: bal, at: Date.now(), by: role }] : o.payments };
      return {
        ...s,
        orders: s.orders.map((x) => (x.id === orderId ? settled : x)),
        tables: s.tables.map((t) => (t.id === o.tableId ? { ...t, status: "Cleaning" as const, orderId: null, partySize: 0, seatedAt: null } : t)),
        printJobs: [{ id: nid(), kind: "Bill · 80mm thermal", ref: o.number, state: online ? "Printed" : "Queued", copies: 1, at: Date.now() }, ...s.printJobs],
        audit: [{ id: nid(), at: Date.now(), actor: role, action: "Settle", detail: `${o.number} settled · ${orderBill(o).total} paise` }, ...s.audit],
      };
    });
    touch();
  };

  const cancelOrder: Ctx["cancelOrder"] = (orderId) => {
    setState((s) => {
      const o = s.orders.find((x) => x.id === orderId);
      if (!o) return s;
      return {
        ...s,
        orders: s.orders.map((x) => (x.id === orderId ? { ...x, status: "Cancelled" as const } : x)),
        tables: s.tables.map((t) => (t.id === o.tableId ? { ...t, status: "Cleaning" as const, orderId: null, partySize: 0, seatedAt: null } : t)),
        audit: [{ id: nid(), at: Date.now(), actor: role, action: "Cancel order", detail: o.number }, ...s.audit],
      };
    });
    touch();
  };

  const seatTable: Ctx["seatTable"] = (tableId, party, orderId) =>
    setState((s) => ({ ...s, tables: s.tables.map((t) => (t.id === tableId ? { ...t, status: "Occupied" as const, orderId, partySize: party, seatedAt: Date.now(), reservedFor: "" } : t)) }));

  const freeTable: Ctx["freeTable"] = (tableId, next) =>
    setState((s) => ({ ...s, tables: s.tables.map((t) => (t.id === tableId ? { ...t, status: next, orderId: next === "Occupied" ? t.orderId : null, partySize: next === "Occupied" ? t.partySize : 0, seatedAt: next === "Occupied" ? t.seatedAt : null, reservedFor: "" } : t)) }));

  const reserveTable: Ctx["reserveTable"] = (tableId, text) =>
    setState((s) => ({ ...s, tables: s.tables.map((t) => (t.id === tableId ? { ...t, status: "Reserved" as const, reservedFor: text, orderId: null, partySize: 0, seatedAt: null } : t)) }));

  const addPrintJob: Ctx["addPrintJob"] = (kind, ref) =>
    setState((s) => ({ ...s, printJobs: [{ id: nid(), kind, ref, state: online ? "Printed" : "Queued", copies: 1, at: Date.now() }, ...s.printJobs] }));

  const retryJob: Ctx["retryJob"] = (id) => {
    log("Print retry", id);
    setState((s) => ({ ...s, printJobs: s.printJobs.map((j) => (j.id === id ? { ...j, state: "Queued" as const } : j)) }));
    setTimeout(() => setState((s) => ({ ...s, printJobs: s.printJobs.map((j) => (j.id === id ? { ...j, state: "Printed" as const, copies: Math.max(1, j.copies), at: Date.now() } : j)) })), 900);
  };

  const reprintJob: Ctx["reprintJob"] = (id) => {
    log("Reprint", id);
    setState((s) => ({ ...s, printJobs: s.printJobs.map((j) => (j.id === id ? { ...j, state: "Printed" as const, copies: j.copies + 1, at: Date.now() } : j)) }));
  };

  const resetDemo: Ctx["resetDemo"] = () => { setQueued(0); setState(seedState()); try { localStorage.removeItem(KEY); } catch { /* ignore */ } };

  const value: Ctx = useMemo(() => ({
    state, role, setRole, online, setOnline, queued,
    log, addLine, setLineQty, voidLine, sendKOT, setLineStatus, setDiscount, setService, setGstMode,
    createOrder, requestBill, recordPayment, settle, cancelOrder, seatTable, freeTable, reserveTable,
    addPrintJob, retryJob, reprintJob, resetDemo,
  }), [state, role, online, queued, setOnline, log, addLine, setLineQty, voidLine, sendKOT, setLineStatus, setDiscount, setService, setGstMode, createOrder, requestBill, recordPayment, settle, cancelOrder, seatTable, freeTable, reserveTable, addPrintJob, retryJob, reprintJob, resetDemo]);

  return <RestCtx.Provider value={value}>{children}</RestCtx.Provider>;
}

export function useRestaurant(): Ctx {
  const c = useContext(RestCtx);
  if (!c) throw new Error("useRestaurant outside provider");
  return c;
}
