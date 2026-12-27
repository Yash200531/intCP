"use client";
import React from "react";
import { AlertTriangle, BellOff, Check, Clock, IndianRupee, Package, ShoppingBag, Wrench, ChevronRight } from "lucide-react";
import { useFurniture } from "@/lib/furniture/store";
import { inr, orderBalance, orderPaid, orderTax } from "@/lib/furniture/money";

export function Dashboard() {
  const { state, update, selectOrder, setView, setSelectedOrderId } = useFurniture();
  const orders = state.orders.filter((o) => o.status !== "Cancelled");
  const todaySales = orders.filter((o) => o.createdLabel === "27 Dec 2026").reduce((s, o) => s + orderTax(o).total, 0);
  const bookedToday = orders.filter((o) => o.status !== "Quote").reduce((s, o) => s + orderPaid(o), 0);
  const receivables = orders.reduce((s, o) => s + orderBalance(o), 0);
  const advancesHeld = orders.reduce((s, o) => s + orderPaid(o), 0);
  const inProdOut = orders.filter((o) => o.status === "In Production" || o.status === "Out for Delivery").length;
  const activeAlerts = state.alerts.filter((a) => a.state === "active").length;
  const buckets = [
    { label: "Current", amt: orders.filter((o) => o.ageDays <= 3 && orderBalance(o) > 0).reduce((s, o) => s + orderBalance(o), 0) },
    { label: "1–7d", amt: orders.filter((o) => o.ageDays >= 4 && o.ageDays <= 7 && orderBalance(o) > 0).reduce((s, o) => s + orderBalance(o), 0) },
    { label: "8–30d", amt: orders.filter((o) => o.ageDays >= 8 && o.ageDays <= 30 && orderBalance(o) > 0).reduce((s, o) => s + orderBalance(o), 0) },
    { label: "30d+ overdue", amt: orders.filter((o) => o.ageDays > 30 && orderBalance(o) > 0).reduce((s, o) => s + orderBalance(o), 0) },
  ];
  const maxB = Math.max(1, ...buckets.map((b) => b.amt));
  const showroomUnits = state.items.reduce((s, i) => s + i.stock.display, 0);
  const deadSkus = state.items.filter((i) => i.stock.slow);

  const openRecord = (a: (typeof state.alerts)[number]) => {
    if (a.recordType === "order" || a.recordType === "job") { selectOrder(a.recordId); setView(a.recordType === "job" ? "workshop" : "orders"); }
    else if (a.recordType === "print") { setSelectedOrderId("1042"); setView("print"); }
    else setView("floor");
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi icon={<ShoppingBag size={18} />} label="Today's Bookings / Sales" value={todaySales ? inr(todaySales) : "₹0 new today"} sub={`Collected so far ${inr(bookedToday)} across open orders`} />
        <Kpi icon={<IndianRupee size={18} />} label="Pending Advances & Receivables" value={inr(receivables)} sub={`${inr(advancesHeld)} already collected on open orders`} warn />
        <Kpi icon={<Package size={18} />} label="In Production / Out for Delivery" value={String(inProdOut)} sub="1 custom sofa in workshop · 1 tempo on road" />
        <Kpi icon={<AlertTriangle size={18} />} label="Active Alerts" value={String(activeAlerts)} sub="Needs attention today" danger />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="f-card p-4 lg:col-span-3" aria-label="Receivables aging">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">Receivables Aging</h3>
            <span className="f-badge bg-stone-100 text-stone-700">Showroom {showroomUnits} display units · Dead stock {deadSkus.length} SKUs{deadSkus.length ? ` (${deadSkus.map((i) => i.name.split("—")[0].trim()).join(", ")})` : ""}</span>
          </div>
          <div className="mt-4 space-y-3">
            {buckets.map((b) => (
              <div key={b.label} className="grid grid-cols-[110px_1fr_90px] items-center gap-3 text-[13px]">
                <span className="font-semibold text-stone-600">{b.label}</span>
                <div className="h-3 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-amber-600 transition-all" style={{ width: `${Math.max(3, (b.amt / maxB) * 100)}%` }} /></div>
                <span className="text-right font-bold">{inr(b.amt)}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-stone-500">Overdue bucket clears automatically when the OL-1047 balance is recorded in Orders.</p>
        </section>

        <section className="f-card p-4 lg:col-span-2" aria-label="Workshop and delivery pulse">
          <h3 className="flex items-center gap-2 font-bold"><Wrench size={16} className="text-amber-700" /> Workshop & Delivery Pulse</h3>
          <ul className="mt-3 space-y-2 text-[13px]">
            {state.orders.filter((o) => o.jobStage).map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 rounded-lg bg-stone-50 px-3 py-2">
                <span><b>{o.billNo}</b> · {o.jobStage}{o.jobStalled ? <span className="ml-2 f-badge bg-red-100 text-red-700">Stalled 3d</span> : null}</span>
                <button className="f-btn" onClick={() => { selectOrder(o.id); setView("workshop"); }}>Open <ChevronRight size={14} /></button>
              </li>
            ))}
            {!state.orders.some((o) => o.jobStage) ? <li className="text-stone-500">No active job cards.</li> : null}
          </ul>
        </section>
      </div>

      <section className="f-card p-4" aria-label="Smart alerts">
        <h3 className="font-bold">Smart Alerts</h3>
        <div className="mt-3 space-y-2">
          {state.alerts.map((a) => (
            <article key={a.id} className={`flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2.5 ${a.state === "resolved" ? "border-emerald-200 bg-emerald-50" : a.state === "snoozed" ? "border-stone-200 bg-stone-50 opacity-70" : a.level === "Critical" ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50"}`}>
              <span className={`f-badge ${a.state === "resolved" ? "bg-emerald-200 text-emerald-800" : a.level === "Critical" ? "bg-red-600 text-white" : "bg-amber-500 text-white"}`}>{a.state === "resolved" ? "Resolved" : a.level}</span>
              <div className="min-w-[220px] flex-1">
                <p className="text-[13.5px] font-bold">{a.title}</p>
                <p className="text-[12.5px] text-stone-600">{a.detail}</p>
              </div>
              {a.state === "active" ? (<>
                <button className="f-btn" onClick={() => update((s) => ({ ...s, alerts: s.alerts.map((x) => x.id === a.id ? { ...x, state: "acknowledged" as const } : x) }), { action: "Alert acknowledged", detail: a.title })}><Check size={14} /> Acknowledge</button>
                <button className="f-btn" onClick={() => update((s) => ({ ...s, alerts: s.alerts.map((x) => x.id === a.id ? { ...x, state: "snoozed" as const } : x) }), { action: "Alert snoozed", detail: a.title })}><Clock size={14} /> Snooze</button>
              </>) : a.state === "acknowledged" ? <span className="text-[12px] font-semibold text-stone-500">Acknowledged</span> : a.state === "snoozed" ? <span className="text-[12px] font-semibold text-stone-500 flex items-center gap-1"><BellOff size={13} /> Snoozed</span> : null}
              <button className="f-btn f-btn-dark" onClick={() => openRecord(a)}>Open Record</button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
function Kpi({ icon, label, value, sub, warn, danger }: { icon: React.ReactNode; label: string; value: string; sub: string; warn?: boolean; danger?: boolean }) {
  return (
    <div className={`f-card p-4 ${danger ? "border-red-200" : ""}`}>
      <div className="flex items-center gap-2 text-amber-800">{icon}<span className="text-[12px] font-bold uppercase tracking-wide text-stone-500">{label}</span></div>
      <p className={`mt-2 text-[22px] font-extrabold ${warn ? "text-red-700" : ""}`}>{value}</p>
      <p className="text-[12px] text-stone-500">{sub}</p>
    </div>
  );
}
