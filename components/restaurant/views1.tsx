"use client";
import React, { useState } from "react";
import { BellRing, ChefHat, Clock3, IndianRupee, ReceiptText, UtensilsCrossed } from "lucide-react";
import { useRestaurant } from "@/lib/restaurant/store";
import { MENU, itemById } from "@/lib/restaurant/seed";
import { clock, inr, linesSubtotal, minsAgo, orderBalance, orderBill } from "@/lib/restaurant/money";
import type { Order } from "@/lib/restaurant/types";
import { Badge, EmptyNote, statusBadge } from "./shared";

export interface Alert { id: string; level: "Critical" | "Warning" | "Info"; title: string; detail: string; action?: () => void; actionLabel?: string }

export function computeAlerts(orders: Order[], failedPrints: number, goKitchen: () => void, goOrders: () => void, goPrint: () => void): Alert[] {
  const out: Alert[] = [];
  for (const o of orders) {
    if (o.status !== "Running" && o.status !== "Billing") continue;
    for (const l of o.lines) {
      if (l.status === "preparing" && l.sentAt && minsAgo(l.sentAt) >= 15)
        out.push({ id: `stall-${l.uid}`, level: "Critical", title: `KOT stalled · ${o.number}`, detail: `${l.name} ×${l.qty} has been preparing for ${minsAgo(l.sentAt)} min (${l.station}).`, action: goKitchen, actionLabel: "Open Kitchen" });
      if (l.status === "ready" && l.sentAt && minsAgo(l.sentAt) >= 18)
        out.push({ id: `ready-${l.uid}`, level: "Warning", title: `Ready but not served · ${o.number}`, detail: `${l.name} ×${l.qty} is ready for ${minsAgo(l.sentAt)} min.`, action: goKitchen, actionLabel: "Open Kitchen" });
    }
    if (o.status === "Billing" && minsAgo(o.createdAt) >= 60)
      out.push({ id: `bill-${o.id}`, level: "Warning", title: `Long unpaid bill · ${o.number}`, detail: `${o.customer} · balance ${inr(orderBalance(o))} · open ${minsAgo(o.createdAt)} min.`, action: goOrders, actionLabel: "Open Billing" });
  }
  const oos = MENU.filter((m) => !m.available);
  if (oos.length) out.push({ id: "oos", level: "Info", title: "Out of stock", detail: `${oos.map((m) => m.name).join(", ")} unavailable right now.` });
  if (failedPrints > 0) out.push({ id: "print", level: "Critical", title: "Failed print job", detail: `${failedPrints} print job(s) failed. Retry it from the Print Center.`, action: goPrint, actionLabel: "Open Print Center" });
  return out;
}

export function DashboardView({ goKitchen, goOrders, goPrint, goTables }: { goKitchen: () => void; goOrders: () => void; goPrint: () => void; goTables: () => void }) {
  const { state, role } = useRestaurant();
  const [acked, setAcked] = useState<Set<string>>(new Set());
  const [snoozed, setSnoozed] = useState<Set<string>>(new Set());
  const active = state.orders.filter((o) => o.status === "Running" || o.status === "Billing");
  const settledToday = state.orders.filter((o) => o.status === "Settled");
  const settledSum = settledToday.reduce((s, o) => s + orderBill(o).total, 0);
  const pipeline = active.reduce((s, o) => s + orderBalance(o), 0);
  const kotActive = active.reduce((s, o) => s + o.lines.filter((l) => l.sentAt && l.status !== "served").length, 0);
  const failedPrints = state.printJobs.filter((j) => j.state === "Failed").length;
  const alerts = computeAlerts(state.orders, failedPrints, goKitchen, goOrders, goPrint).filter((a) => !acked.has(a.id) && !snoozed.has(a.id));
  const byTender = (["Cash", "UPI", "Card"] as const).map((t) => ({ t, amt: settledToday.reduce((s, o) => s + o.payments.filter((p) => p.tender === t).reduce((a, p) => a + p.amountPaise, 0), 0) }));
  const tenderMax = Math.max(1, ...byTender.map((x) => x.amt));
  const occ = state.tables.filter((t) => t.status === "Occupied").length;
  const margin = role === "Owner" ? active.reduce((s, o) => s + linesSubtotal(o.lines) - o.lines.reduce((a, l) => a + itemById(l.itemId).costPaise * l.qty, 0), 0) : null;

  const cards = [
    { label: "Settled today", value: inr(settledSum), sub: `${settledToday.length} bill(s) closed`, icon: <IndianRupee size={18} /> },
    { label: "Pipeline (open bills)", value: inr(pipeline), sub: `${active.length} running order(s)`, icon: <ReceiptText size={18} /> },
    { label: "Kitchen live KOTs", value: String(kotActive), sub: "lines being prepared / ready", icon: <ChefHat size={18} /> },
    { label: "Tables occupied", value: `${occ}/${state.tables.length}`, sub: "tap Tables to seat or clear", icon: <UtensilsCrossed size={18} /> },
  ];
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12 }}>
        {cards.map((c) => (
          <div key={c.label} className="r-card" style={{ padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", color: "#718078" }}><span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".04em" }}>{c.label}</span>{c.icon}</div>
            <div style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>{c.value}</div>
            <div style={{ fontSize: 12.5, color: "#718078" }}>{c.sub}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 12 }}>
        <div className="r-card" style={{ padding: 16 }}>
          <h3 style={{ fontWeight: 800, fontSize: 15, marginBottom: 10 }}>Collections by tender (settled)</h3>
          {byTender.map(({ t, amt }) => (
            <div key={t} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}><span>{t}</span><span style={{ fontWeight: 700 }}>{inr(amt)}</span></div>
              <div style={{ height: 8, background: "#eef2ee", borderRadius: 99 }}><div style={{ height: 8, width: `${Math.round((amt / tenderMax) * 100)}%`, background: "#b91c1c", borderRadius: 99 }} /></div>
            </div>
          ))}
          {margin !== null ? <p style={{ fontSize: 12.5, color: "#5b6b60", marginTop: 8 }}>Open-order gross margin (Owner view): <b>{inr(margin)}</b></p> : null}
          <button className="r-btn" style={{ marginTop: 10 }} onClick={goTables}><UtensilsCrossed size={15} /> Open floor map</button>
        </div>
        <div className="r-card" style={{ padding: 16 }}>
          <h3 style={{ fontWeight: 800, fontSize: 15, marginBottom: 10, display: "flex", gap: 8, alignItems: "center" }}><BellRing size={16} /> Smart alerts <Badge text={String(alerts.length)} bg="#fee2e2" fg="#991b1b" /></h3>
          {alerts.length === 0 ? <p style={{ fontSize: 13, color: "#718078" }}>All clear — no stalled KOTs, long bills or print failures.</p> : alerts.map((a) => (
            <div key={a.id} style={{ border: "1px solid #eef2ee", borderRadius: 10, padding: "10px 12px", marginBottom: 8, display: "flex", gap: 10, justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}><b style={{ fontSize: 13.5 }}>{a.title}</b><Badge text={a.level} bg={a.level === "Critical" ? "#fee2e2" : a.level === "Warning" ? "#fef3c7" : "#e0e7ff"} fg={a.level === "Critical" ? "#991b1b" : a.level === "Warning" ? "#92400e" : "#3730a3"} /></div>
                <p style={{ fontSize: 12.5, color: "#5b6b60", marginTop: 2 }}>{a.detail}</p>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 5, flexShrink: 0 }}>
                {a.action ? <button className="r-btn" style={{ padding: "3px 9px", fontSize: 12 }} onClick={a.action}>{a.actionLabel}</button> : null}
                <button className="r-btn" style={{ padding: "3px 9px", fontSize: 12 }} onClick={() => setAcked(new Set([...acked, a.id]))}>Acknowledge</button>
                <button className="r-btn" style={{ padding: "3px 9px", fontSize: 12 }} onClick={() => setSnoozed(new Set([...snoozed, a.id]))}><Clock3 size={12} /> Snooze</button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="r-card" style={{ padding: 16 }}>
        <h3 style={{ fontWeight: 800, fontSize: 15, marginBottom: 10 }}>Live orders</h3>
        {active.length === 0 ? <EmptyNote text="No running orders right now." /> : (
          <div style={{ overflowX: "auto" }}><table className="r-table" style={{ width: "100%", minWidth: 640 }}>
            <thead><tr><th>Bill</th><th>Table / Type</th><th>Guest</th><th>Items</th><th>Balance</th><th>Since</th><th>Status</th></tr></thead>
            <tbody>{active.map((o) => (
              <tr key={o.id}><td><b>{o.number}</b></td><td>{o.tableId ?? o.type}</td><td>{o.customer}</td><td>{o.lines.reduce((s, l) => s + l.qty, 0)}</td><td><b>{inr(orderBalance(o))}</b></td><td>{clock(o.createdAt)}</td><td>{statusBadge(o.status)}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}
