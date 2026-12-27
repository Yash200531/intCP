"use client";
import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Download, MessageCircle, Printer } from "lucide-react";
import { useFurniture } from "@/lib/furniture/store";
import { inr, orderBalance, orderPaid, orderTax } from "@/lib/furniture/money";
import { StatusBadge, billPath, copyText, whatsappReminder } from "./shared";
import { UpiQr } from "./UpiQr";

export function BillPortal({ id }: { id: string }) {
  const { state, ready, update } = useFurniture();
  const [note, setNote] = useState("");
  const [changeText, setChangeText] = useState("");
  const [showChange, setShowChange] = useState(false);
  const order = state.orders.find((o) => o.id === id);
  if (!ready) return <main className="furn mx-auto max-w-xl p-6 text-sm text-stone-500">Loading your bill…</main>;
  if (!order) return (
    <main className="furn mx-auto max-w-xl p-6">
      <h1 className="text-xl font-extrabold">Bill not found</h1>
      <p className="mt-2 text-sm text-stone-600">OL-{id} is not in this demo’s data. It may have been reset — open the demo app and pick a live bill.</p>
      <Link className="f-btn f-btn-primary mt-4" href="/projects"><ArrowLeft size={15} /> Back to Oak & Loom demo</Link>
    </main>);
  const cust = state.customers.find((c) => c.id === order.customerId);
  const tax = orderTax(order);
  const balance = orderBalance(order);
  const isQuote = order.status === "Quote";

  const approve = () => {
    update((s) => ({ ...s, orders: s.orders.map((o) => o.id === id ? { ...o, status: "Advance Booked" as const, expiresLabel: undefined, milestones: o.milestones.map((m, i) => i === 0 ? { ...m, dueLabel: "Pay 30% advance to confirm" } : m) } : o), alerts: s.alerts.map((a) => a.recordId === id && a.title.includes("Quote") ? { ...a, state: "resolved" as const } : a) }), { action: "Quote approved online", detail: `OL-${id} approved by customer on the bill portal` });
    setNote("Thank you — quotation approved. It now shows as Advance Booked in the Oak & Loom app. Pay the 30% advance below to confirm stock reservation.");
  };
  const requestChange = () => {
    if (!changeText.trim()) { setNote("Write what you would like changed first."); return; }
    update((s) => ({ ...s, orders: s.orders.map((o) => o.id === id ? { ...o, changeRequest: changeText } : o) }), { action: "Change requested online", detail: `OL-${id}: ${changeText}` });
    setNote("Change request sent to the Oak & Loom team — it is saved on this bill in the main app and the audit log.");
    setShowChange(false);
  };
  const payBalance = () => {
    if (balance <= 0) { setNote("Nothing is due on this bill — it is fully settled."); return; }
    const amt = balance;
    update((s) => ({
      ...s,
      orders: s.orders.map((o) => {
        if (o.id !== id) return o;
        const payments = [...o.payments, { id: `P-${id}-online`, dateLabel: "27 Dec 2026", method: "UPI" as const, amountPaise: amt, note: "Paid via online bill portal (simulated UPI)" }];
        const status = o.status === "Overdue Balance" || o.deliveryStage === "Delivered & Installed" ? "Delivered & Paid" as const : o.status === "Quote" ? "Advance Booked" as const : o.status;
        return { ...o, payments, status, milestones: o.milestones.map((m) => ({ ...m, done: true })) };
      }),
    }), { action: "Paid online (simulated UPI)", detail: `OL-${id}: ${inr(amt)} paid from the customer bill portal — balance now ₹0` });
    setNote(`Payment done (demo): ${inr(amt)} via UPI. Balance is now ₹0 and the main app has reconciled instantly — check Orders or the A4 invoice in Print Center.`);
  };
  const copyLink = async () => { const ok = await copyText(window.location.href); setNote(ok ? "Share link copied — anyone with it opens this exact bill." : "Copy blocked by the browser — copy the URL from the address bar."); };
  const copyWa = async () => { const ok = await copyText(whatsappReminder(cust?.name ?? "Customer", order.billNo, inr(balance), order.id)); setNote(ok ? "WhatsApp message copied with your name, bill number, balance and this link." : "Copy blocked by the browser."); };

  return (
    <main className="furn min-h-screen bg-[#faf9f7] px-4 py-6">
      <div className="mx-auto max-w-xl">
        <Link href="/projects" className="f-btn mb-4"><ArrowLeft size={15} /> Oak & Loom demo app</Link>
        <article className="f-card overflow-hidden">
          <header className="bg-stone-900 px-5 py-5 text-white">
            <p className="text-lg font-extrabold">Oak &amp; Loom Furnishings</p>
            <p className="text-[12px] text-stone-300">GSTIN 07AAKCO1234F1Z5 · New Delhi · Demo bill portal</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="f-badge bg-white/15 text-white">{order.billNo}</span>
              <StatusBadge s={order.status} />
              <span className="text-[12px] text-stone-300">{order.createdLabel}</span>
            </div>
          </header>
          <div className="px-5 py-4">
            <p className="text-[13px] text-stone-600">Billed to <b className="text-stone-900">{cust?.name}</b> ({cust?.kind}{cust?.gstin ? ` · GSTIN ${cust.gstin}` : ""}) · {cust?.city}</p>
            {order.expiresLabel ? <p className="mt-1 text-[12.5px] font-semibold text-amber-700">{order.expiresLabel}</p> : null}
            {order.changeRequest ? <p className="mt-2 rounded-lg bg-sky-50 px-3 py-2 text-[12.5px]"><b>Your change request:</b> {order.changeRequest}</p> : null}

            <ul className="mt-4 space-y-3">
              {order.lines.map((l, i) => (
                <li key={i} className="rounded-xl bg-stone-50 p-3 text-[13px]">
                  <p className="font-bold">{l.name} ×{l.qty}</p>
                  <p className="text-stone-600">{l.variant}</p>
                  <p className="text-stone-500">{l.details}</p>
                  <p className="mt-1 flex gap-1.5"><span className="f-badge bg-white text-stone-600 ring-1 ring-stone-200">{state.items.find((x) => x.sku === l.sku)?.warranty ?? "Warranty as per item card"}</span>
                  <span className="f-badge bg-white text-stone-600 ring-1 ring-stone-200">HSN {l.sku.includes("SOF") ? "9401" : "9403"}</span></p>
                  <p className="mt-1 font-semibold">{inr(Math.round(l.unitPaise * l.qty * (100 - l.discountPct) / 100))}{l.discountPct ? <span className="text-[11px] text-stone-400"> (MRP {inr(l.unitPaise * l.qty)}, −{l.discountPct}%)</span> : null}</p>
                </li>))}
            </ul>

            <div className="mt-4 space-y-1 border-t border-stone-100 pt-3 text-[13px]">
              <p className="flex justify-between"><span>Taxable value</span><span>{inr(tax.taxable)}</span></p>
              <p className="flex justify-between"><span>CGST 9%</span><span>{inr(tax.cgst)}</span></p>
              <p className="flex justify-between"><span>SGST 9%</span><span>{inr(tax.sgst)}</span></p>
              <p className="flex justify-between font-bold"><span>Total</span><span>{inr(tax.total)}</span></p>
              <p className="flex justify-between text-stone-500"><span>Paid so far</span><span>{inr(orderPaid(order))}</span></p>
              <p className="flex justify-between text-[16px] font-extrabold"><span>Balance due</span><span className={balance ? "text-red-700" : "text-emerald-700"}>{inr(balance)}</span></p>
            </div>

            <h3 className="mt-4 font-bold">Payment timeline</h3>
            <ol className="mt-2 space-y-1.5 text-[13px]">
              {order.milestones.map((m) => (
                <li key={m.label} className="flex items-center gap-2">
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${m.done ? "bg-emerald-600 text-white" : "bg-stone-200 text-stone-500"}`}>{m.done ? <Check size={12} /> : "•"}</span>
                  <span className={m.done ? "text-stone-500 line-through" : ""}>{m.label} — {m.dueLabel}</span>
                </li>))}
            </ol>

            {balance > 0 ? (
              <div className="mt-4 flex items-start gap-4 rounded-2xl bg-stone-50 p-4">
                <UpiQr text={`upi://pay?pa=oakloom@okbank&pn=Oak%20and%20Loom&am=${balance / 100}&cu=INR`} label={`Balance ${inr(balance)}`} size={128} />
                <div>
                  <p className="text-[13px] font-semibold">Scan (demo QR) or tap below to simulate instant UPI reconciliation.</p>
                  <button className="f-btn f-btn-primary mt-2" onClick={payBalance}>Pay Balance via UPI — {inr(balance)}</button>
                  <p className="mt-1 text-[11.5px] text-stone-400">Simulated for the demo: no real money moves, the app ledger updates instantly.</p>
                </div>
              </div>) : <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-[13px] font-bold text-emerald-800">Fully paid — thank you! Balance ₹0.00.</p>}

            {isQuote ? (
              <div className="mt-4 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4">
                <p className="font-bold">This quotation is waiting for you</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button className="f-btn f-btn-primary" onClick={approve}>Approve Quotation</button>
                  <button className="f-btn" onClick={() => setShowChange((v) => !v)}>Request Change</button>
                </div>
                {showChange ? (
                  <div className="mt-2">
                    <textarea className="f-input" rows={3} value={changeText} onChange={(e) => setChangeText(e.target.value)} placeholder="e.g. Please switch to Mushroom Velvet and 200cm width" aria-label="Change request" />
                    <button className="f-btn f-btn-dark mt-2" onClick={requestChange}>Send change request</button>
                  </div>) : null}
              </div>) : null}

            {note ? <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[13px] font-semibold text-emerald-800">{note}</p> : null}

            <div className="mt-4 flex flex-wrap gap-2">
              <button className="f-btn" onClick={() => window.print()}><Printer size={15} /> Print / Save PDF</button>
              <button className="f-btn" onClick={copyLink}><Copy size={15} /> Copy Share Link</button>
              <button className="f-btn" onClick={copyWa}><MessageCircle size={15} /> Copy WhatsApp Message</button>
              <a className="f-btn" href={`mailto:?subject=${encodeURIComponent("Oak & Loom bill " + order.billNo)}&body=${encodeURIComponent((typeof window !== "undefined" ? window.location.origin : "") + billPath(order.id))}`}><Download size={15} /> Share by email</a>
            </div>
            <p className="mt-3 text-[11.5px] text-stone-400">This is a frontend demo bill. In the live product this page is where customers approve quotes, track milestones and pay balances — no app login needed.</p>
          </div>
        </article>
      </div>
    </main>
  );
}
