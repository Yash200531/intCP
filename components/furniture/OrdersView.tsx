"use client";
import React, { useState } from "react";
import Link from "next/link";
import { Check, Copy, MessageCircle, Printer, X } from "lucide-react";
import { useFurniture } from "@/lib/furniture/store";
import { inr, fromRupees, orderBalance, orderPaid, orderTax } from "@/lib/furniture/money";
import type { PayMethod } from "@/lib/furniture/types";
import { StatusBadge, usePinGate, copyText, billPath, whatsappReminder } from "./shared";
import { UpiQr } from "./UpiQr";

const FILTERS = ["All", "Quote", "Advance Booked", "In Production", "Partially Paid", "Overdue", "Paid", "Cancelled"];
export function OrdersView() {
  const { state, update, selectedOrderId, selectOrder, setView } = useFurniture();
  const { gate, modal } = usePinGate();
  const [filter, setFilter] = useState("All");
  const [khataId, setKhataId] = useState<string | null>(null);
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [payAmt, setPayAmt] = useState("");
  const [payMethod, setPayMethod] = useState<PayMethod>("UPI");
  const [cancelReason, setCancelReason] = useState("");
  const [refundMode, setRefundMode] = useState<"retain" | "refund">("retain");
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);

  // Drawer opens explicitly (Open button, or app code selecting an order) and
  // closes fully: selectedOrderId alone never reopens it after an explicit close.
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [prevSelectedId, setPrevSelectedId] = useState(selectedOrderId);
  if (prevSelectedId !== selectedOrderId) {
    setPrevSelectedId(selectedOrderId);
    if (selectedOrderId) setDrawerOpen(true);
  }
  const closeDrawer = () => { setDrawerOpen(false); setDrawerId(null); };
  const activeDrawerId = drawerOpen ? (drawerId ?? selectedOrderId) : null;
  const drawerOrder = state.orders.find((o) => o.id === activeDrawerId);

  const matchFilter = (o: (typeof state.orders)[number]) => {
    if (filter === "All") return true;
    if (filter === "Partially Paid") return orderBalance(o) > 0 && orderPaid(o) > 0 && o.status !== "Cancelled" && o.status !== "Quote";
    if (filter === "Overdue") return o.status === "Overdue Balance";
    if (filter === "Paid") return o.status === "Delivered & Paid" || (orderBalance(o) === 0 && o.status !== "Cancelled" && o.status !== "Quote");
    return o.status === filter;
  };
  const rows = state.orders.filter(matchFilter);
  const khataCustomer = state.customers.find((c) => c.id === khataId);

  const recordPayment = (orderId: string) => {
    const amt = fromRupees(payAmt);
    const o = state.orders.find((x) => x.id === orderId);
    if (!o || amt <= 0) { setNote("Enter a payment amount in ₹ first."); return; }
    if (state.role === "Dispatch / Karigar") { setNote("Dispatch / Karigar cannot record payments — switch role to Owner / Manager / Sales."); return; }
    const newPaidAmt = orderPaid(o) + amt;
    const total = orderTax(o).total;
    update((s) => ({
      ...s,
      orders: s.orders.map((x) => {
        if (x.id !== orderId) return x;
        const payments = [...x.payments, { id: `P-${orderId}-${Date.now()}`, dateLabel: "27 Dec 2026", method: payMethod, amountPaise: amt, note: "Recorded in Orders" }];
        const bal = Math.max(0, total - newPaidAmt);
        let status = x.status;
        if (bal === 0 && x.status !== "Cancelled") status = x.deliveryStage === "Delivered & Installed" || x.status === "Delivered & Paid" || x.status === "Overdue Balance" ? "Delivered & Paid" as const : x.status === "Quote" ? "Advance Booked" as const : x.status;
        if (x.status === "Overdue Balance" && bal === 0) status = "Delivered & Paid";
        const milestones = x.milestones.map((m, idx) => idx === x.milestones.length - 1 && bal === 0 ? { ...m, done: true } : m);
        return { ...x, payments, status, milestones };
      }),
    }), { action: "Payment recorded", detail: `OL-${orderId}: ${inr(amt)} via ${payMethod} · balance now ${inr(Math.max(0, total - newPaidAmt))}` });
    setPayAmt("");
    setNote(`Payment ${inr(amt)} (${payMethod}) recorded on OL-${orderId}. Balance now ${inr(Math.max(0, total - newPaidAmt))}${Math.max(0, total - newPaidAmt) === 0 ? " — bill fully settled, overdue alert cleared." : "."}`);
  };

  const cancelOrder = (orderId: string) => {
    if (!cancelReason.trim()) { setNote("A cancellation simulation needs a mandatory reason — type it in the drawer first."); return; }
    const doCancel = () => update((s) => ({
      ...s,
      orders: s.orders.map((o) => o.id === orderId ? { ...o, status: "Cancelled" as const, cancelReason, retainedFeePaise: refundMode === "retain" ? Math.round(orderTax(o).total * 0.1) : 0 } : o),
      items: s.items.map((it) => {
        const line = s.orders.find((o) => o.id === orderId)?.lines.find((l) => l.sku === it.sku);
        if (!line) return it;
        return { ...it, stock: { ...it.stock, reserved: Math.max(0, it.stock.reserved - line.qty), godown: it.stock.godown + line.qty } };
      }),
    }), { action: "Order cancelled (simulation)", detail: `OL-${orderId}: ${cancelReason} · ${refundMode === "retain" ? "10% booking fee retained" : "advance refund simulated"}` });
    const o = state.orders.find((x) => x.id === orderId);
    if (o && (o.status === "Advance Booked" || o.status === "In Production" || o.status === "Ready in Godown")) gate(`Cancelling a booked order (OL-${orderId}) needs Manager PIN.`, doCancel); else doCancel();
    setNote(`OL-${orderId} cancelled in simulation. Reason logged to the audit trail${refundMode === "retain" ? " · 10% booking fee retained" : " · advance marked for refund"}. Reserved stock released to Godown.`);
    setCancelReason("");
  };

  const copyReminder = async (o: (typeof state.orders)[number]) => {
    const cust = state.customers.find((c) => c.id === o.customerId);
    const ok = await copyText(whatsappReminder(cust?.name ?? "Customer", o.billNo, inr(orderBalance(o)), o.id));
    setCopied(ok);
    setNote(ok ? `WhatsApp payment reminder copied for ${cust?.name} — ${o.billNo}, balance ${inr(orderBalance(o))}, with the ${billPath(o.id)} link.` : "Copy was blocked by the browser — use the bill page Copy WhatsApp button instead.");
  };

  return (
    <div className="space-y-4">
      {note ? <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-[13px] font-semibold text-emerald-800">{note}</p> : null}
      <section className="f-card p-4" aria-label="Khata ledger">
        <h3 className="font-bold">Udhaar / Khata Ledger — tap a customer</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {state.customers.map((c) => {
            const mine = state.orders.filter((o) => o.customerId === c.id && o.status !== "Cancelled");
            const life = mine.reduce((s, o) => s + orderTax(o).total, 0);
            const pending = mine.reduce((s, o) => s + orderBalance(o), 0);
            const pct = c.creditLimitPaise ? Math.min(100, Math.round((pending / c.creditLimitPaise) * 100)) : 0;
            return (
              <button key={c.id} onClick={() => setKhataId(khataId === c.id ? null : c.id)} className={`rounded-xl border p-3 text-left ${khataId === c.id ? "border-amber-500 bg-amber-50" : "border-stone-200"}`}>
                <p className="text-[13px] font-bold">{c.name} <span className="f-badge bg-stone-100 text-stone-600">{c.kind}</span></p>
                <p className="text-[12px] text-stone-500">Lifetime {inr(life)} · Pending {inr(pending)}</p>
                {c.creditLimitPaise ? (<><div className="mt-2 h-2 rounded-full bg-stone-100"><div className="h-full rounded-full bg-red-500" style={{ width: `${pct}%` }} /></div><p className="text-[11px] text-stone-500">Credit {inr(pending)} / {inr(c.creditLimitPaise)}</p></>) : null}
              </button>);
          })}
        </div>
        {khataCustomer ? <div className="mt-3 rounded-xl bg-stone-50 p-3 text-[13px]">
          <b>{khataCustomer.name}</b> · {khataCustomer.phone} · {khataCustomer.city}{khataCustomer.gstin ? ` · GSTIN ${khataCustomer.gstin}` : ""}
          <ul className="mt-1 list-disc pl-5">{state.orders.filter((o) => o.customerId === khataCustomer.id).map((o) => <li key={o.id}>OL-{o.id} · {o.lines[0]?.name} · {o.status} · balance {inr(orderBalance(o))}</li>)}</ul>
        </div> : null}
      </section>

      <section className="f-card p-4">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Order filters">
          {FILTERS.map((f) => <button key={f} role="tab" aria-selected={filter === f} className={`f-btn ${filter === f ? "f-btn-dark" : ""}`} onClick={() => setFilter(f)}>{f}</button>)}
        </div>
        <div className="overflow-x-auto">
          <table className="f-table mt-2 w-full min-w-[760px]">
            <thead><tr><th>Bill</th><th>Customer</th><th>Items</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((o) => { const cust = state.customers.find((c) => c.id === o.customerId); const bal = orderBalance(o); return (
                <tr key={o.id}>
                  <td className="font-bold">{o.billNo}</td>
                  <td>{cust?.name}<br /><span className="text-[11px] text-stone-400">{cust?.kind}</span></td>
                  <td>{o.lines[0]?.name}{o.lines.length > 1 ? ` +${o.lines.length - 1} more` : ""}</td>
                  <td>{inr(orderTax(o).total)}</td><td>{inr(orderPaid(o))}</td>
                  <td className={bal > 0 && o.status === "Overdue Balance" ? "font-extrabold text-red-600" : "font-semibold"}>{inr(bal)}</td>
                  <td><StatusBadge s={o.status} /></td>
                  <td><button className="f-btn" onClick={() => { selectOrder(o.id); setDrawerId(o.id); setDrawerOpen(true); }}>Open drawer</button></td>
                </tr>); })}
              {!rows.length ? <tr><td colSpan={8} className="text-stone-500">No orders in this filter yet.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>

      {drawerOrder ? (
        <div className="f-overlay" onClick={closeDrawer}>
          <aside className="f-drawer p-5" onClick={(e) => e.stopPropagation()} aria-label={`Order ${drawerOrder.billNo} drawer`}>
            <div className="flex items-start justify-between">
              <div><h3 className="text-lg font-extrabold">{drawerOrder.billNo}</h3><p className="text-[13px] text-stone-500">{state.customers.find((c) => c.id === drawerOrder.customerId)?.name} · <StatusBadge s={drawerOrder.status} /></p></div>
              <button onClick={closeDrawer} aria-label="Close drawer"><X /></button>
            </div>
            <div className="mt-3 space-y-1 text-[13px]">
              {drawerOrder.lines.map((l, i) => <p key={i}><b>{l.name}</b> ×{l.qty} — {l.variant} · {inr(l.unitPaise)}{l.discountPct ? ` (−${l.discountPct}%)` : ""}<br /><span className="text-stone-500">{l.details}</span></p>)}
              <p className="pt-1">Total {inr(orderTax(drawerOrder).total)} · Paid {inr(orderPaid(drawerOrder))} · <b>Balance {inr(orderBalance(drawerOrder))}</b></p>
              {drawerOrder.deltaSlip ? <p className="rounded bg-amber-300 px-2 py-1 font-bold">{drawerOrder.deltaSlip}</p> : null}
              {drawerOrder.cancelReason ? <p className="rounded bg-stone-100 px-2 py-1">Cancelled: {drawerOrder.cancelReason}{drawerOrder.retainedFeePaise ? ` · retained fee ${inr(drawerOrder.retainedFeePaise)}` : " · advance refund simulated"}</p> : null}
            </div>

            <h4 className="mt-4 font-bold">Milestone tracker</h4>
            <ol className="mt-2 space-y-1.5 text-[13px]">
              {drawerOrder.milestones.map((m) => (
                <li key={m.label} className="flex items-center gap-2">
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${m.done ? "bg-emerald-600 text-white" : "bg-stone-200 text-stone-500"}`}>{m.done ? <Check size={12} /> : "•"}</span>
                  <span className={m.dueLabel.includes("OVERDUE") ? "font-bold text-red-600" : m.done ? "text-stone-500 line-through" : ""}>{m.label} — {m.dueLabel}</span>
                </li>))}
            </ol>

            <h4 className="mt-4 font-bold">Payment history (append-only)</h4>
            <ul className="mt-1 space-y-1 text-[13px]">
              {drawerOrder.payments.map((p) => <li key={p.id} className="flex justify-between rounded bg-stone-50 px-2 py-1.5"><span>{p.dateLabel} · {p.method} · {p.note}</span><b>{inr(p.amountPaise)}</b></li>)}
              {!drawerOrder.payments.length ? <li className="text-stone-400">No payments yet.</li> : null}
            </ul>

            {drawerOrder.status !== "Cancelled" && orderBalance(drawerOrder) > 0 ? (
              <div className="mt-4 rounded-xl border border-stone-200 p-3">
                <h4 className="font-bold">Record a payment</h4>
                <div className="mt-2 grid grid-cols-[1fr_140px] gap-2">
                  <input className="f-input" inputMode="decimal" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} placeholder="Amount ₹" aria-label="Payment amount" />
                  <select className="f-select" value={payMethod} onChange={(e) => setPayMethod(e.target.value as PayMethod)} aria-label="Payment method">
                    {["Cash", "UPI", "Card", "Bank Transfer", "In-House EMI"].map((m) => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button className="f-btn f-btn-primary" onClick={() => recordPayment(drawerOrder.id)}>Record payment</button>
                  <button className="f-btn" onClick={() => setPayAmt(String(orderBalance(drawerOrder) / 100))}>Full balance</button>
                  <UpiQr text={`upi://pay?pa=oakloom@okbank&pn=Oak%20and%20Loom&am=${orderBalance(drawerOrder) / 100}&cu=INR`} size={64} />
                </div>
              </div>) : null}

            <div className="mt-4 grid gap-2">
              <button className="f-btn justify-center" onClick={() => copyReminder(drawerOrder)}><MessageCircle size={15} /> {copied ? "Reminder copied ✓" : "Copy WhatsApp payment reminder"}</button>
              <Link className="f-btn f-btn-dark justify-center" href={billPath(drawerOrder.id)} onClick={closeDrawer}>Open customer bill /{billPath(drawerOrder.id).replace("/projects/", "")}</Link>
              <button className="f-btn justify-center" onClick={() => { selectOrder(drawerOrder.id); setView("print"); closeDrawer(); }}><Printer size={15} /> Print Center</button>
            </div>

            {drawerOrder.status !== "Cancelled" ? (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3">
                <h4 className="font-bold text-red-800">Cancel / Refund simulation</h4>
                <input className="f-input mt-2" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Mandatory reason, e.g. Customer shifted home" aria-label="Cancellation reason" />
                <div className="mt-2 flex gap-3 text-[13px]">
                  <label><input type="radio" checked={refundMode === "retain"} onChange={() => setRefundMode("retain")} /> Retain 10% booking fee</label>
                  <label><input type="radio" checked={refundMode === "refund"} onChange={() => setRefundMode("refund")} /> Refund advance</label>
                </div>
                <button className="f-btn mt-2 !border-red-300 !text-red-700" onClick={() => cancelOrder(drawerOrder.id)}>Cancel this order (simulation)</button>
                <p className="mt-1 text-[11.5px] text-red-600">Booked orders ask for Manager PIN 1234. Reason + outcome go to the audit trail.</p>
              </div>) : null}
            <p className="mt-3 flex items-center gap-1 text-[11.5px] text-stone-400"><Copy size={12} /> Bill link: {billPath(drawerOrder.id)}</p>
          </aside>
        </div>) : null}
      {modal}
    </div>
  );
}
