"use client";
import React, { useState } from "react";
import { Printer, RotateCw } from "lucide-react";
import { useFurniture } from "@/lib/furniture/store";
import { inr, orderBalance, orderPaid, orderTax } from "@/lib/furniture/money";
import { UpiQr } from "./UpiQr";

const TEMPLATES = [
  "80mm Thermal Advance Receipt",
  "Workshop Job Card Slip (80mm)",
  "A4 GST Tax Invoice",
  "A4 Delivery Challan",
  "Packing / Carton List",
  "E-Way Bill Readiness Preview",
] as const;

export function PrintView() {
  const { state, update, selectedOrderId, selectOrder } = useFurniture();
  const [template, setTemplate] = useState<(typeof TEMPLATES)[number]>("A4 GST Tax Invoice");
  const [duplicate, setDuplicate] = useState(false);
  const [note, setNote] = useState("");
  const order = state.orders.find((o) => o.id === selectedOrderId) ?? state.orders[0];
  const cust = state.customers.find((c) => c.id === order.customerId);

  const queuePrint = () => {
    const jobId = "PQ-" + Date.now();
    update((s) => ({ ...s, printQueue: [{ id: jobId, orderId: order.id, template, state: "Printed", duplicate, timeLabel: "27 Dec 2026, just now" }, ...s.printQueue], orders: s.orders.map((o) => o.id === order.id && template === "A4 GST Tax Invoice" ? { ...o, invoiceGenerated: true } : o) }), { action: "Printed", detail: `${template} · OL-${order.id}${duplicate ? " (DUPLICATE reprint)" : ""}` });
    setNote(`Queued & printed: ${template} for OL-${order.id}${duplicate ? " with DUPLICATE stamp" : ""}. Use the browser Print button for a real paper/PDF copy of the preview below.`);
  };

  const retry = (jobId: string) => {
    update((s) => ({ ...s, printQueue: s.printQueue.map((j) => j.id === jobId ? { ...j, state: "Queued" as const } : j) }), { action: "Print retry started", detail: `Job ${jobId} Failed → Queued` });
    setNote("Retry queued — watch the queue: Failed → Queued → Printed.");
    window.setTimeout(() => {
      update((s) => ({ ...s, printQueue: s.printQueue.map((j) => j.id === jobId ? { ...j, state: "Printed" as const, timeLabel: "27 Dec 2026, just now" } : j), alerts: s.alerts.map((a) => a.recordType === "print" && a.recordId === jobId ? { ...a, state: "resolved" as const } : a) }), { action: "Print retry succeeded", detail: `Job ${jobId} Queued → Printed` });
    }, 1200);
  };
  const reprint = (jobId: string) => {
    update((s) => ({ ...s, printQueue: s.printQueue.map((j) => j.id === jobId ? { ...j, duplicate: true, state: "Printed" as const } : j) }), { action: "Reprint (DUPLICATE)", detail: `Job ${jobId} reprinted with DUPLICATE stamp` });
    const job = state.printQueue.find((j) => j.id === jobId);
    if (job) { selectOrder(job.orderId); setTemplate(job.template as (typeof TEMPLATES)[number]); }
    setDuplicate(true);
    setNote("Reprinted — the preview now carries a red DUPLICATE stamp, exactly like a counter reprint.");
  };

  const tax = orderTax(order);
  const narrow = template.includes("Thermal") || template.includes("Workshop Job");

  return (
    <div className="space-y-4">
      {note ? <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-[13px] font-semibold text-emerald-800">{note}</p> : null}
      <div className="flex flex-wrap gap-2">
        <select className="f-select !w-[240px]" value={selectedOrderId} onChange={(e) => selectOrder(e.target.value)} aria-label="Order for printing">
          {state.orders.map((o) => <option key={o.id} value={o.id}>OL-{o.id} · {state.customers.find((c) => c.id === o.customerId)?.name}</option>)}
        </select>
        {TEMPLATES.map((t) => <button key={t} className={`f-btn ${template === t ? "f-btn-dark" : ""}`} onClick={() => setTemplate(t)}>{t}</button>)}
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="f-btn f-btn-primary" onClick={queuePrint}><Printer size={15} /> Queue this print</button>
        <button className="f-btn" onClick={() => window.print()}><Printer size={15} /> Print / Save PDF (preview below)</button>
        <label className="flex items-center gap-1.5 text-[13px] font-semibold"><input type="checkbox" checked={duplicate} onChange={(e) => setDuplicate(e.target.checked)} /> DUPLICATE stamp</label>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-stone-200/60 p-4">
        <div className={`print-sheet mx-auto p-6 text-[13px] leading-relaxed shadow-xl ${narrow ? "max-w-[340px]" : "max-w-[760px]"}`} aria-label={`${template} preview`}>
          {duplicate ? <p className="mb-3 text-center"><span className="dup-stamp">DUPLICATE</span></p> : null}
          {template === "80mm Thermal Advance Receipt" ? (<>
            <p className="text-center text-base font-extrabold">OAK & LOOM FURNISHINGS</p>
            <p className="text-center text-[11px]">GSTIN 07AAKCO1234F1Z5 · New Delhi<br />ADVANCE RECEIPT · {order.billNo}</p>
            <hr className="my-2 border-dashed" />
            <p>Customer: {cust?.name}<br />Date: 27 Dec 2026</p>
            {order.lines.map((l, i) => <p key={i} className="flex justify-between"><span>{l.name} ×{l.qty}</span><span>{inr(l.unitPaise * l.qty)}</span></p>)}
            <hr className="my-2 border-dashed" />
            <p className="flex justify-between"><span>Bill total</span><b>{inr(tax.total)}</b></p>
            <p className="flex justify-between"><span>Advance / paid</span><span>{inr(orderPaid(order))}</span></p>
            <p className="flex justify-between font-bold"><span>Balance due</span><span>{inr(orderBalance(order))}</span></p>
            <div className="mt-2 text-center"><UpiQr text={`upi://pay?pa=oakloom@okbank&am=${orderBalance(order) / 100}&cu=INR`} size={96} label="Scan to pay balance" /></div>
            <p className="text-center text-[11px]">Thank you — Oak & Loom</p>
          </>) : template === "Workshop Job Card Slip (80mm)" ? (<>
            <p className="text-center text-base font-extrabold">WORKSHOP JOB CARD</p>
            <p className="text-center text-[11px]">No prices on this slip · OL-{order.id}</p>
            <hr className="my-2" />
            {order.deltaSlip ? <p className="mb-2 bg-amber-300 px-2 py-1 font-extrabold">{order.deltaSlip}</p> : null}
            <p><b>Stage:</b> {order.jobStage ?? "—"} {order.jobStalled ? "· STALLED — update karigar" : ""}</p>
            {order.lines.map((l, i) => <div key={i} className="mt-1"><p><b>{l.name}</b></p><p>Variant: {l.variant}</p><p>Specs: {l.details}</p><p>Qty: {l.qty} · {l.cartons ?? ""}</p></div>)}
            {order.fabric ? <p className="mt-1"><b>Fabric:</b> {order.fabric}</p> : null}
            {order.dimensions ? <p><b>Dimensions:</b> {order.dimensions}</p> : null}
            <p className="mt-2"><b>Deadline:</b> 31 Dec 2026</p>
            <p className="text-[11px] text-stone-500">Karigar sign: __________ · QC sign: __________</p>
          </>) : template === "A4 GST Tax Invoice" ? (<>
            <div className="flex items-start justify-between">
              <div><p className="text-lg font-extrabold">OAK & LOOM FURNISHINGS</p><p className="text-[11.5px]">GSTIN 07AAKCO1234F1Z5 · New Delhi · help@oakloom.example<br />Tax Invoice {order.invoiceGenerated ? order.billNo + "-INV" : order.billNo} · 27 Dec 2026</p></div>
              <span className="f-badge bg-stone-100 text-stone-700">{order.status}</span>
            </div>
            <p className="mt-2">Billed to: <b>{cust?.name}</b> {cust?.gstin ? `· GSTIN ${cust.gstin}` : "· B2C"} · {cust?.city}</p>
            <table className="mt-3 w-full text-[12.5px]"><thead><tr className="border-b text-left"><th className="py-1">Item</th><th>HSN</th><th>Qty</th><th>Rate</th><th>Disc</th><th>Amount</th></tr></thead>
            <tbody>{order.lines.map((l, i) => <tr key={i} className="border-b"><td className="py-1">{l.name}<br /><span className="text-stone-500">{l.variant} · {l.details}</span></td><td>{l.sku.includes("SOF") ? "9401" : "9403"}</td><td>{l.qty}</td><td>{inr(l.unitPaise)}</td><td>{l.discountPct}%</td><td>{inr(Math.round(l.unitPaise * l.qty * (100 - l.discountPct) / 100))}</td></tr>)}</tbody></table>
            <div className="ml-auto mt-3 w-[280px] space-y-0.5 text-[12.5px]">
              <p className="flex justify-between"><span>Taxable value</span><span>{inr(tax.taxable)}</span></p>
              <p className="flex justify-between"><span>CGST 9%</span><span>{inr(tax.cgst)}</span></p>
              <p className="flex justify-between"><span>SGST 9%</span><span>{inr(tax.sgst)}</span></p>
              <p className="flex justify-between font-extrabold"><span>Invoice total</span><span>{inr(tax.total)}</span></p>
              <p className="flex justify-between"><span>Less: payments received</span><span>−{inr(orderPaid(order))}</span></p>
              <p className="flex justify-between font-extrabold text-[14px]"><span>Balance due</span><span>{inr(orderBalance(order))}</span></p>
            </div>
            <p className="mt-3 text-[11.5px] text-stone-500">Warranty as per item cards. Signature: ______________________ (for Oak & Loom)</p>
          </>) : template === "A4 Delivery Challan" ? (<>
            <p className="text-lg font-extrabold">DELIVERY CHALLAN</p>
            <p className="text-[12px]">Challan {order.billNo}-DC · 27 Dec 2026 · Dispatch-safe copy — carry with goods</p>
            <p className="mt-2">Deliver to: <b>{cust?.name}</b>, {cust?.city} · Phone {cust?.phone}</p>
            <p>Vehicle: <b>{order.vehicle ?? "Unassigned — assign in Workshop → Dispatch"}</b> · Driver: {order.driver ?? "—"} · Crew: {order.crew ?? "—"}</p>
            <p>Expected arrival: {order.arrivalWindow ?? "—"} · Cartons: {order.cartons ?? order.lines.map((l) => l.cartons).filter(Boolean).join(", ") ?? "—"}</p>
            <ul className="mt-2 list-disc pl-5">{order.lines.map((l, i) => <li key={i}>{l.name} ×{l.qty} — {l.variant} · {l.details}</li>)}</ul>
            <p className="mt-3 text-[12px]">Collect on delivery: <b>{inr(orderBalance(order))}</b> · Receiver sign: ______________</p>
          </>) : template === "Packing / Carton List" ? (<>
            <p className="text-lg font-extrabold">PACKING / CARTON LIST</p>
            <p className="text-[12px]">OL-{order.id} · For movers & fitters — tick each carton as loaded</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {order.lines.flatMap((l) => (l.cartons ? l.cartons.split(",").map((c) => `${l.name} — ${c.trim()}`) : [`${l.name} ×${l.qty}`])) .map((c, i) => <li key={i}><label className="flex items-center gap-2"><input type="checkbox" /> {c}</label></li>)}
            </ol>
            <p className="mt-2 text-[12px]">Total cartons: {order.cartons ?? "as listed"} · Checked by: __________</p>
          </>) : (<>
            <p className="text-lg font-extrabold">E-WAY BILL READINESS PREVIEW</p>
            <p className="dup-stamp mt-1 text-center">DEMO PREVIEW — Not filed with NIC</p>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-stone-100 p-3 text-[11.5px]">{JSON.stringify({
              ewayBillNo: "DEMO-NOT-FILED",
              seller: "Oak & Loom Furnishings · GSTIN 07AAKCO1234F1Z5 (New Delhi)",
              buyer: `${cust?.name}${cust?.gstin ? " · " + cust.gstin : ""} (${cust?.city})`,
              invoice: order.billNo, invoiceValuePaise: tax.total,
              thresholdAbove50000: tax.total > 5000000,
              message: tax.total > 5000000 ? "Value exceeds ₹50,000 — e-way bill would be required before dispatch in a live GST setup." : "Value is ₹50,000 or below — e-way bill threshold not triggered in this demo.",
              vehicleNo: order.vehicle ?? "Unassigned", distanceKm: 18, items: order.lines.map((l) => ({ name: l.name, qty: l.qty, hsn: l.sku.includes("SOF") ? "9401" : "9403" })),
            }, null, 2)}</pre>
          </>)}
        </div>
      </div>

      <section className="f-card p-4" aria-label="Print queue">
        <h3 className="font-bold">Print Queue</h3>
        <table className="f-table mt-2 w-full min-w-[640px]">
          <thead><tr><th>Job</th><th>Order</th><th>Template</th><th>State</th><th>Time</th><th>Actions</th></tr></thead>
          <tbody>{state.printQueue.map((j) => (
            <tr key={j.id}>
              <td className="font-semibold">{j.id}{j.duplicate ? <span className="dup-stamp ml-2 !px-1.5 !py-0 text-[10px]">DUPLICATE</span> : null}</td>
              <td>OL-{j.orderId}</td><td>{j.template}</td>
              <td><span className={`f-badge ${j.state === "Printed" ? "bg-emerald-100 text-emerald-800" : j.state === "Failed" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>{j.state}</span></td>
              <td>{j.timeLabel}</td>
              <td className="space-x-1">
                {j.state === "Failed" ? <button className="f-btn" onClick={() => retry(j.id)}><RotateCw size={13} /> Retry</button> : null}
                {j.state === "Printed" ? <button className="f-btn" onClick={() => reprint(j.id)}>Reprint</button> : null}
              </td>
            </tr>))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
