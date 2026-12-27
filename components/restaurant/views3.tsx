"use client";
import React, { useState } from "react";
import { ChefHat, Printer, RotateCcw, Send, X } from "lucide-react";
import { useRestaurant } from "@/lib/restaurant/store";
import { RESTAURANT } from "@/lib/restaurant/seed";
import { clock, fromRupees, inr, minsAgo, orderBalance, orderBill, orderPaid } from "@/lib/restaurant/money";
import type { LineStatus, Order, Tender } from "@/lib/restaurant/types";
import { UpiQr } from "@/components/furniture/UpiQr";
import { Badge, EmptyNote, PinModal, copyText, statusBadge } from "./shared";
import { BillSummary } from "./views2";

const lineColumns: Array<{ status: LineStatus; label: string; next?: LineStatus; nextLabel?: string }> = [
  { status: "new", label: "New KOT", next: "preparing", nextLabel: "Start preparing" },
  { status: "preparing", label: "Preparing", next: "ready", nextLabel: "Mark ready" },
  { status: "ready", label: "Ready to serve", next: "served", nextLabel: "Mark served" },
  { status: "served", label: "Served" },
];

export function KitchenView() {
  const r = useRestaurant();
  const { state } = r;
  const [station, setStation] = useState("All");
  const [msg, setMsg] = useState("");
  const live = state.orders.filter((o) => o.status === "Running" || o.status === "Billing");
  const stations = ["All", ...new Set(live.flatMap((o) => o.lines.map((l) => l.station)))];
  const entries = live.flatMap((o) => o.lines.filter((l) => station === "All" || l.station === station).map((l) => ({ o, l })));
  const pendingKots = live.filter((o) => o.lines.some((l) => l.status === "new")).length;

  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
        {stations.map((s) => <button key={s} className={"r-chip" + (station === s ? " active" : "")} onClick={() => setStation(s)}>{s}</button>)}
        <button className="r-btn r-btn-primary" style={{ marginLeft: "auto" }} disabled={pendingKots === 0} onClick={() => { live.forEach((o) => r.sendKOT(o.id)); setMsg(`Sent ${pendingKots} pending KOT(s) to their stations.`); }}>
          <Send size={14} /> Send all pending KOTs{pendingKots ? ` (${pendingKots})` : ""}
        </button>
      </div>
      {msg ? <div className="r-card" style={{ padding: "9px 12px", marginBottom: 10, fontSize: 13, background: "#f0fdf4", borderColor: "#bbf7d0" }}>{msg}</div> : null}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 12, alignItems: "start" }}>
        {lineColumns.map((col) => {
          const rows = entries.filter((e) => e.l.status === col.status);
          return (
            <div key={col.status}>
              <h3 style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 8, display: "flex", gap: 7, alignItems: "center" }}><ChefHat size={15} /> {col.label} <Badge text={String(rows.length)} bg="#f3f4f6" fg="#374151" /></h3>
              <div style={{ display: "grid", gap: 8 }}>
                {rows.length === 0 ? <p style={{ fontSize: 12.5, color: "#9aa79e" }}>Nothing here.</p> : rows.map(({ o, l }) => {
                  const mins = minsAgo(l.sentAt ?? o.createdAt);
                  const late = col.status === "preparing" && mins >= 15;
                  return (
                    <div key={l.uid} className="r-card" style={{ padding: 11, borderColor: l.delta ? "#fca5a5" : undefined, background: l.delta ? "#fff7f7" : undefined }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                        <b style={{ fontSize: 13.5 }}>{l.name} ×{l.qty}</b>
                        <Badge text={l.station} bg="#fef3c7" fg="#92400e" />
                      </div>
                      <p style={{ fontSize: 12, color: "#5b6b60", marginTop: 3 }}>{o.number} · {o.tableId ?? o.type} · {l.variant} · {mins} min</p>
                      {l.note ? <p style={{ fontSize: 12, color: "#92600a", marginTop: 3 }}>“{l.note}”</p> : null}
                      <div style={{ display: "flex", gap: 5, marginTop: 6, flexWrap: "wrap" }}>
                        {l.delta ? <Badge text="REVISION / DELTA" bg="#fee2e2" fg="#991b1b" /> : null}
                        {late ? <Badge text={`Stalled ${mins} min`} bg="#fee2e2" fg="#991b1b" /> : null}
                        {statusBadge(l.status)}
                      </div>
                      {col.next ? <button className="r-btn r-btn-dark" style={{ marginTop: 9, width: "100%", justifyContent: "center" }} onClick={() => { r.setLineStatus(o.id, l.uid, col.next as LineStatus); setMsg(`${l.name} on ${o.number} → ${col.next}.`); }}>{col.nextLabel}</button> : null}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {entries.length === 0 ? <EmptyNote text="No live kitchen tickets for this station right now." /> : null}
    </div>
  );
}

export function OrdersView({ query, setQuery, goPrint }: { query: string; setQuery: (q: string) => void; goPrint: () => void }) {
  const r = useRestaurant();
  const { state, role } = r;
  const [filter, setFilter] = useState("All");
  const [selId, setSelId] = useState<string | null>(null);
  const [payTender, setPayTender] = useState<Tender>("UPI");
  const [payAmount, setPayAmount] = useState("");
  const [settleTender, setSettleTender] = useState<Tender>("UPI");
  const [reason, setReason] = useState("");
  const [pinOpen, setPinOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const canBill = role === "Owner" || role === "Manager" || role === "Cashier";
  const selected = state.orders.find((o) => o.id === selId) ?? null;


  const rows = state.orders.filter((o) => {
    const q = query.trim().toLowerCase();
    const hit = !q || [o.number, o.customer, o.phone, o.tableId ?? "", o.type].join(" ").toLowerCase().includes(q);
    return hit && (filter === "All" || o.status === filter);
  });
  const doCancel = () => {
    if (!selected) return;
    r.log("Cancel order", `${selected.number}${reason.trim() ? ": " + reason.trim() : ""}`);
    r.cancelOrder(selected.id);
    setMsg(`${selected.number} cancelled and logged in the audit trail.`);
  };
  const copyReminder = async (o: Order) => {
    const text = `Hello ${o.customer}, your bill ${o.number} at ${RESTAURANT.name} has ${inr(orderBalance(o))} due. Please pay via UPI (${RESTAURANT.upiId}) or at the counter. Thank you!`;
    setMsg((await copyText(text)) ? `Payment reminder for ${o.number} copied — paste it into WhatsApp.` : "Copy failed in this browser — select the text manually.");
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
        <input className="r-input" style={{ flex: "1 1 200px" }} placeholder="Search bill #, guest, phone or table…" value={query} onChange={(e) => setQuery(e.target.value)} />
        {["All", "Running", "Billing", "Settled", "Cancelled"].map((f) => <button key={f} className={"r-chip" + (filter === f ? " active" : "")} onClick={() => setFilter(f)}>{f}</button>)}
      </div>
      {msg ? <div className="r-card" style={{ padding: "9px 12px", marginBottom: 10, fontSize: 13, background: "#f0fdf4", borderColor: "#bbf7d0" }}>{msg}</div> : null}
      <div className="r-card" style={{ padding: 8, overflowX: "auto" }}>
        <table className="r-table" style={{ width: "100%", minWidth: 760 }}>
          <thead><tr><th>Bill</th><th>Table / Type</th><th>Guest</th><th>Items</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td><b>{o.number}</b><div style={{ fontSize: 11, color: "#718078" }}>{clock(o.createdAt)} · {o.serverName}</div></td>
                <td>{o.tableId ?? o.type}</td><td>{o.customer}<div style={{ fontSize: 11, color: "#718078" }}>{o.phone}</div></td>
                <td>{o.lines.reduce((s, l) => s + l.qty, 0)}</td>
                <td>{inr(orderBill(o).total)}</td><td>{inr(orderPaid(o))}</td>
                <td><b style={{ color: orderBalance(o) > 0 ? "#b91c1c" : "#15803d" }}>{inr(orderBalance(o))}</b></td>
                <td>{statusBadge(o.status)}</td>
                <td><button className="r-btn" style={{ padding: "4px 10px" }} onClick={() => { setSelId(o.id); setPayAmount(""); setReason(""); }}>Open</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <p style={{ padding: 16, fontSize: 13, color: "#718078" }}>No bills match.</p> : null}
      </div>

      {selected ? (
        <>
          <div className="r-overlay" onClick={() => setSelId(null)} />
          <aside className="r-drawer" style={{ padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
              <div><h3 style={{ fontWeight: 800, fontSize: 19 }}>{selected.number}</h3><p style={{ fontSize: 12.5, color: "#718078" }}>{selected.type}{selected.tableId ? " · Table " + selected.tableId : ""} · {selected.customer} · {clock(selected.createdAt)}</p></div>
              <button className="r-btn" style={{ padding: "4px 8px" }} onClick={() => setSelId(null)} aria-label="Close"><X size={15} /></button>
            </div>
            <div style={{ marginTop: 8 }}>{statusBadge(selected.status)}</div>
            <h4 style={{ fontWeight: 800, fontSize: 13.5, marginTop: 16, marginBottom: 6 }}>Items</h4>
            {selected.lines.map((l) => (
              <div key={l.uid} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "5px 0", borderBottom: "1px solid #f3f4f6" }}>
                <span>{l.name} ×{l.qty} <span style={{ color: "#718078" }}>({l.variant})</span>{l.delta ? " · REVISION" : ""}</span><span>{inr(l.unitPaise * l.qty)}</span>
              </div>
            ))}
            <div style={{ marginTop: 10 }}><BillSummary order={selected} /></div>
            <h4 style={{ fontWeight: 800, fontSize: 13.5, marginTop: 16, marginBottom: 6 }}>Payments</h4>
            {selected.payments.length === 0 ? <p style={{ fontSize: 12.5, color: "#718078" }}>No payments yet.</p> : selected.payments.map((p) => (
              <div key={p.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "4px 0" }}><span>{p.tender} · {clock(p.at)} · by {p.by}</span><b>{inr(p.amountPaise)}</b></div>
            ))}
            {selected.status !== "Settled" && selected.status !== "Cancelled" && orderBalance(selected) > 0 ? (
              <div style={{ marginTop: 16, display: "grid", gap: 8 }}>
                <b style={{ fontSize: 13.5 }}>Collect payment</b>
                {!canBill ? <p style={{ fontSize: 12.5, color: "#92600a" }}>Waiter role can take orders and send KOTs — switch to Cashier, Manager or Owner to take payment.</p> : (
                  <>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <select className="r-select" style={{ width: 105 }} value={payTender} onChange={(e) => setPayTender(e.target.value as Tender)}><option>UPI</option><option>Cash</option><option>Card</option></select>
                      <input className="r-input" style={{ width: 120 }} inputMode="decimal" placeholder={String(orderBalance(selected) / 100)} value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
                      <button className="r-btn" onClick={() => { const amt = fromRupees(payAmount || String(orderBalance(selected) / 100)); if (!amt) { setMsg("Enter an amount above ₹0."); return; } r.recordPayment(selected.id, payTender, amt); setPayAmount(""); setMsg(`${payTender} ${inr(amt)} recorded on ${selected.number}.`); }}>Record payment</button>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <select className="r-select" style={{ width: 105 }} value={settleTender} onChange={(e) => setSettleTender(e.target.value as Tender)}><option>UPI</option><option>Cash</option><option>Card</option></select>
                      <button className="r-btn r-btn-green" onClick={() => { r.settle(selected.id, settleTender); setMsg(`${selected.number} settled in full.`); }}>Settle full balance</button>
                    </div>
                  </>
                )}
              </div>
            ) : null}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
              {selected.status === "Running" ? <button className="r-btn" onClick={() => r.requestBill(selected.id)}>Request bill</button> : null}
              {selected.lines.some((l) => l.status === "new") ? <button className="r-btn" onClick={() => { r.sendKOT(selected.id); setMsg(`KOT sent for ${selected.number}.`); }}>Send KOT</button> : null}
              <button className="r-btn" onClick={() => { r.addPrintJob("Bill · 80mm thermal", selected.number); goPrint(); }}><Printer size={14} /> Print bill</button>
              {orderBalance(selected) > 0 && selected.status !== "Cancelled" ? <button className="r-btn" onClick={() => copyReminder(selected)}>Copy payment reminder</button> : null}
            </div>
            {selected.status !== "Settled" && selected.status !== "Cancelled" ? (
              <div style={{ marginTop: 18, borderTop: "1px solid #eef2ee", paddingTop: 14, display: "grid", gap: 8 }}>
                <b style={{ fontSize: 13.5, color: "#b91c1c" }}>Cancel this order</b>
                <input className="r-input" placeholder="Cancellation reason (goes to audit log)" value={reason} onChange={(e) => setReason(e.target.value)} />
                <button className="r-btn" style={{ color: "#b91c1c", justifyContent: "center" }} onClick={() => (role === "Owner" ? doCancel() : setPinOpen(true))}>Cancel order</button>
              </div>
            ) : null}
          </aside>
          <PinModal open={pinOpen} title="Cancelling a live order needs a manager PIN." onClose={() => setPinOpen(false)} onOk={doCancel} />
        </>
      ) : null}
    </div>
  );
}

type Template = "bill" | "kot" | "thermal";

function BillSheet({ o, dup }: { o: Order; dup: boolean }) {
  const b = orderBill(o);
  return (
    <div className="print-sheet" style={{ padding: "26px 30px", maxWidth: 760, margin: "0 auto", fontSize: 13 }}>
      {dup ? <div style={{ textAlign: "right" }}><span className="dup-stamp">DUPLICATE</span></div> : null}
      <h2 style={{ fontSize: 22, fontWeight: 800, textAlign: "center" }}>{RESTAURANT.name}</h2>
      <p style={{ textAlign: "center", color: "#555", fontSize: 12 }}>{RESTAURANT.address} · {RESTAURANT.phone}<br />GSTIN {RESTAURANT.gstin} · FSSAI {RESTAURANT.fssai}</p>
      <hr style={{ margin: "12px 0" }} />
      <p><b>Bill {o.number}</b> · {o.type}{o.tableId ? " · Table " + o.tableId : ""} · {new Date(o.createdAt).toLocaleString("en-IN")}<br />Guest: {o.customer} · Served by {o.serverName} · Status: {o.status}</p>
      <table style={{ width: "100%", marginTop: 12, borderCollapse: "collapse" }}>
        <thead><tr>{["Item", "Qty", "Rate", "Amount"].map((h) => <th key={h} style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "5px 4px" }}>{h}</th>)}</tr></thead>
        <tbody>{o.lines.map((l) => <tr key={l.uid}><td style={{ padding: "5px 4px" }}>{l.name} <span style={{ color: "#777" }}>({l.variant})</span></td><td style={{ padding: "5px 4px" }}>{l.qty}</td><td style={{ padding: "5px 4px" }}>{inr(l.unitPaise)}</td><td style={{ padding: "5px 4px" }}>{inr(l.unitPaise * l.qty)}</td></tr>)}</tbody>
      </table>
      <div style={{ marginLeft: "auto", width: 260, marginTop: 10 }}>
        {[["Subtotal", inr(b.gross)], ...(b.discount ? [["Discount", "-" + inr(b.discount)] as [string, string]] : []), ...(b.service ? [["Service", inr(b.service)] as [string, string]] : []), ["Taxable", inr(b.taxable)], ["CGST 2.5%", inr(b.cgst)], ["SGST 2.5%", inr(b.sgst)], ["Total", inr(b.total)], ["Paid", inr(orderPaid(o))], ["Balance due", inr(orderBalance(o))]].map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}><span>{k}</span><b>{v}</b></div>
        ))}
      </div>
      {orderBalance(o) > 0 ? <div style={{ display: "flex", justifyContent: "center", marginTop: 14 }}><UpiQr text={`upi://pay?pa=${RESTAURANT.upiId}&pn=${encodeURIComponent(RESTAURANT.name)}&am=${(orderBalance(o) / 100).toFixed(2)}&cu=INR&tn=${o.number}`} size={110} label="Demo QR preview" /></div> : null}
      <p style={{ textAlign: "center", color: "#555", marginTop: 14, fontSize: 12 }}>Thank you for dining with us. · Temporary frontend demo — not a tax invoice.</p>
    </div>
  );
}

function KotSheet({ o, dup }: { o: Order; dup: boolean }) {
  const stations = [...new Set(o.lines.map((l) => l.station))];
  return (
    <div className="print-sheet" style={{ padding: "24px 28px", maxWidth: 560, margin: "0 auto", fontSize: 13 }}>
      {dup ? <div style={{ textAlign: "right" }}><span className="dup-stamp">DUPLICATE</span></div> : null}
      <h2 style={{ fontSize: 19, fontWeight: 800, textAlign: "center" }}>KITCHEN ORDER TICKET</h2>
      <p style={{ textAlign: "center", fontSize: 14, fontWeight: 700 }}>{o.number} · {o.tableId ?? o.type} · {o.customer}</p>
      <p style={{ textAlign: "center", color: "#555", fontSize: 12 }}>Sent {o.kotSentAt ? clock(o.kotSentAt) : "not sent yet"} · Server {o.serverName} · No prices on kitchen slips</p>
      <hr style={{ margin: "10px 0" }} />
      {stations.map((s) => (
        <div key={s} style={{ marginBottom: 12 }}>
          <h3 style={{ fontWeight: 800, borderBottom: "1px dashed #999", paddingBottom: 4 }}>{s.toUpperCase()}</h3>
          {o.lines.filter((l) => l.station === s).map((l) => (
            <p key={l.uid} style={{ padding: "4px 0", background: l.delta ? "#fef2f2" : undefined }}>{l.qty} × {l.name} <span style={{ color: "#666" }}>({l.variant})</span>{l.note ? <> — <b>{l.note}</b></> : null}{l.delta ? <> <b style={{ color: "#b91c1c" }}>REVISION</b></> : null} <span style={{ float: "right" }}>{statusBadge(l.status)}</span></p>
          ))}
        </div>
      ))}
    </div>
  );
}

function ThermalSheet({ o, dup }: { o: Order; dup: boolean }) {
  const b = orderBill(o);
  return (
    <div className="print-sheet" style={{ padding: "16px 14px", width: 300, margin: "0 auto", fontSize: 12, fontFamily: "ui-monospace, monospace" }}>
      {dup ? <div style={{ textAlign: "right" }}><span className="dup-stamp">DUPLICATE</span></div> : null}
      <h2 style={{ fontSize: 16, fontWeight: 800, textAlign: "center" }}>{RESTAURANT.name}</h2>
      <p style={{ textAlign: "center" }}>GSTIN {RESTAURANT.gstin}</p>
      <p style={{ borderTop: "1px dashed #999", borderBottom: "1px dashed #999", padding: "5px 0" }}>{o.number} · {o.tableId ?? o.type}<br />{new Date(o.createdAt).toLocaleString("en-IN")}</p>
      {o.lines.map((l) => <div key={l.uid} style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}><span>{l.qty}× {l.name}</span><span>{inr(l.unitPaise * l.qty)}</span></div>)}
      <div style={{ borderTop: "1px dashed #999", marginTop: 6, paddingTop: 6 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}><span>Subtotal</span><span>{inr(b.gross)}</span></div>
        {b.discount ? <div style={{ display: "flex", justifyContent: "space-between" }}><span>Discount</span><span>-{inr(b.discount)}</span></div> : null}
        {b.service ? <div style={{ display: "flex", justifyContent: "space-between" }}><span>Service</span><span>{inr(b.service)}</span></div> : null}
        <div style={{ display: "flex", justifyContent: "space-between" }}><span>CGST+SGST</span><span>{inr(b.gst)}</span></div>
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800 }}><span>TOTAL</span><span>{inr(b.total)}</span></div>
        <div style={{ display: "flex", justifyContent: "space-between" }}><span>Paid</span><span>{inr(orderPaid(o))}</span></div>
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800 }}><span>BALANCE</span><span>{inr(orderBalance(o))}</span></div>
      </div>
      {orderBalance(o) > 0 ? <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}><UpiQr text={`upi://pay?pa=${RESTAURANT.upiId}&pn=${encodeURIComponent(RESTAURANT.name)}&am=${(orderBalance(o) / 100).toFixed(2)}&cu=INR&tn=${o.number}`} size={84} label="Demo QR preview" /></div> : null}
      <p style={{ textAlign: "center", marginTop: 8 }}>Thank you! · Demo only</p>
    </div>
  );
}

export function PrintView() {
  const r = useRestaurant();
  const { state } = r;
  const [tpl, setTpl] = useState<Template>("bill");
  const [orderId, setOrderId] = useState("");
  const selected = state.orders.find((o) => o.id === orderId) ?? state.orders.find((o) => o.status === "Settled") ?? state.orders[0] ?? null;
  const dup = selected ? state.printJobs.some((j) => j.ref === selected.number && j.copies > 1) : false;

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="r-card" style={{ padding: 14 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {(["bill", "kot", "thermal"] as Template[]).map((t) => (
            <button key={t} className={"r-chip" + (tpl === t ? " active" : "")} onClick={() => setTpl(t)}>{t === "bill" ? "GST Bill (A4)" : t === "kot" ? "KOT Slip (kitchen)" : "Thermal 80mm"}</button>
          ))}
          <select className="r-select" style={{ width: 220, marginLeft: "auto" }} value={selected?.id ?? ""} onChange={(e) => setOrderId(e.target.value)}>
            {state.orders.map((o) => <option key={o.id} value={o.id}>{o.number} · {o.customer} · {o.status}</option>)}
          </select>
          <button className="r-btn r-btn-primary" disabled={!selected} onClick={() => { if (selected) r.addPrintJob(tpl === "kot" ? "KOT slip" : "Bill · 80mm thermal", selected.number); window.print(); }}><Printer size={14} /> Print preview</button>
        </div>
        <p style={{ fontSize: 12, color: "#718078", marginTop: 8 }}>Preview below prints on its own sheet. KOT slips never show prices. Reprinting a job stamps DUPLICATE on the sheet.</p>
      </div>
      <div style={{ background: "#eef2ee", borderRadius: 14, padding: 18 }}>
        {!selected ? <EmptyNote text="No orders yet — create one from POS Billing." /> : tpl === "bill" ? <BillSheet o={selected} dup={dup} /> : tpl === "kot" ? <KotSheet o={selected} dup={dup} /> : <ThermalSheet o={selected} dup={dup} />}
      </div>
      <div className="r-card" style={{ padding: 14 }}>
        <h3 style={{ fontWeight: 800, fontSize: 15, marginBottom: 10 }}>Print queue</h3>
        <div style={{ overflowX: "auto" }}><table className="r-table" style={{ width: "100%", minWidth: 620 }}>
          <thead><tr><th>Job</th><th>Ref</th><th>State</th><th>Copies</th><th>Time</th><th>Actions</th></tr></thead>
          <tbody>{state.printJobs.map((j) => (
            <tr key={j.id}><td>{j.kind}</td><td><b>{j.ref}</b></td><td>{statusBadge(j.state)}</td><td>{j.copies}{j.copies > 1 ? " · DUPLICATE" : ""}</td><td>{clock(j.at)}</td>
              <td><div style={{ display: "flex", gap: 6 }}>
                {j.state === "Failed" ? <button className="r-btn" style={{ padding: "3px 10px" }} onClick={() => r.retryJob(j.id)}><RotateCcw size={12} /> Retry</button> : null}
                {j.state === "Printed" ? <button className="r-btn" style={{ padding: "3px 10px" }} onClick={() => r.reprintJob(j.id)}><Printer size={12} /> Reprint</button> : null}
                {j.state === "Queued" ? <span style={{ fontSize: 12, color: "#718078" }}>Waiting for printer…</span> : null}
              </div></td></tr>
          ))}</tbody>
        </table></div>
        {state.printJobs.length === 0 ? <p style={{ fontSize: 13, color: "#718078", padding: "8px 0" }}>No print jobs yet.</p> : null}
      </div>
      <div className="r-card" style={{ padding: 14 }}>
        <h3 style={{ fontWeight: 800, fontSize: 15, marginBottom: 8 }}>Audit log</h3>
        {state.audit.length === 0 ? <p style={{ fontSize: 13, color: "#718078" }}>Nothing logged yet.</p> : state.audit.slice(0, 14).map((a) => (
          <div key={a.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12.5, padding: "5px 0", borderBottom: "1px solid #f3f4f6" }}>
            <span><b>{a.action}</b> · {a.detail} <span style={{ color: "#718078" }}>({a.actor})</span></span><span style={{ color: "#718078", flexShrink: 0 }}>{clock(a.at)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
