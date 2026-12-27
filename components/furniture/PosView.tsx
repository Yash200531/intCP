"use client";
import React, { useState } from "react";
import Link from "next/link";
import { FileText, IndianRupee, Package, Printer, ShoppingCart, Wrench, X } from "lucide-react";
import { useFurniture } from "@/lib/furniture/store";
import { inr, fromRupees } from "@/lib/furniture/money";
import type { CartLine, CatalogItem, Order, OrderStatus, PayMethod } from "@/lib/furniture/types";
import { UpiQr } from "./UpiQr";
import { usePinGate, billPath } from "./shared";

type Mode = "milestone" | "split";
export function PosView({ presetCart, consumePreset }: { presetCart: CartLine[] | null; consumePreset: () => void }) {
  const { state, update, selectOrder, setView } = useFurniture();
  const { gate, modal } = usePinGate();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [showBundles, setShowBundles] = useState(false);
  // preset cart from the guided tour arrives via a fresh mount (key change in the shell)
  const [cart, setCart] = useState<CartLine[]>(() => presetCart ?? []);
  void consumePreset;
  const [picking, setPicking] = useState<CatalogItem | null>(null);
  const [customerId, setCustomerId] = useState(state.customers[0].id);
  const [execId, setExecId] = useState(state.executives[0].id);
  const [gstMode, setGstMode] = useState<"Inclusive" | "Exclusive">("Inclusive");
  const [mode, setMode] = useState<Mode>("milestone");
  const [split, setSplit] = useState({ Cash: "", UPI: "", Card: "", "Bank Transfer": "" });
  const [newCust, setNewCust] = useState("");
  const [msg, setMsg] = useState("");
  const [lastBill, setLastBill] = useState("");

  const cats = ["All", ...Array.from(new Set(state.items.map((i) => i.category)))];
  const filtered = state.items.filter((i) =>
    (cat === "All" || i.category === cat) &&
    (!query || `${i.name} ${i.sku} ${i.hsn} ${i.barcode}`.toLowerCase().includes(query.toLowerCase())));

  const subtotal = cart.reduce((s, l) => s + Math.round((l.unitPaise * l.qty * (100 - l.discountPct)) / 100), 0);
  const delivery = cart.reduce((s, l) => s + l.deliveryFeePaise, 0);
  const gstAmt = gstMode === "Exclusive" ? Math.round(((subtotal + delivery) * 18) / 100) : 0;
  const total = subtotal + delivery + gstAmt;
  const advance30 = Math.round(total * 0.3);
  const splitTotalPaise = (Object.values(split) as string[]).reduce((s, v) => s + fromRupees(v), 0);
  const exec = state.executives.find((e) => e.id === execId);
  const commission = exec ? Math.round((total * exec.commissionPct) / 100) : 0;
  const customer = state.customers.find((c) => c.id === customerId);
  const maxDiscount = cart.reduce((m, l) => Math.max(m, l.discountPct), 0);

  const addLine = (l: Omit<CartLine, "key">) => setCart((c) => [...c, { ...l, key: Math.random().toString(36).slice(2) }]);

  const createOrder = (status: OrderStatus, opts: { withAdvance?: boolean; withJob?: boolean; invoice?: boolean }) => {
    if (!cart.length) { setMsg("Add at least one item first."); return; }
    if (state.role === "Dispatch / Karigar") { setMsg("Dispatch / Karigar role cannot create bills — switch role in the top bar."); return; }
    let cid = customerId;
    const doCreate = (newCustomerName?: string) => {
      const id = String(state.seq + 1);
      const execNow = execId;
      const lines = cart.map((l) => ({ sku: l.sku, name: l.name, variant: l.variant, details: l.details, qty: l.qty, unitPaise: l.unitPaise, discountPct: l.discountPct, cartons: l.cartons }));
      const payments: Order["payments"] = [];
      if (opts.withAdvance) {
        if (mode === "split" && splitTotalPaise > 0) {
          (Object.entries(split) as [string, string][]).forEach(([m, v], idx) => { const amt = fromRupees(v); if (amt > 0) payments.push({ id: `P-${id}-${idx}`, dateLabel: "27 Dec 2026", method: m as PayMethod, amountPaise: amt, note: "Split tender at booking" }); });
        } else {
          payments.push({ id: `P-${id}-TX`, dateLabel: "27 Dec 2026", method: "UPI", amountPaise: advance30, note: "30% booking advance" });
        }
      }
      const allLines = delivery > 0 ? [...lines, { sku: "DELIVERY", name: "Delivery & installation", variant: "Showroom delivery", details: "Charged at billing", qty: 1, unitPaise: delivery, discountPct: 0 }] : lines;
      const order: Order = {
        id, billNo: `OL-${id}`, customerId: cid, status,
        lines: allLines,
        gstMode, b2b: customer?.kind === "B2B", executiveId: execNow, payments,
        milestones: [
          { label: "Booking advance (30%)", pct: 30, dueLabel: opts.withAdvance ? "Paid 27 Dec" : "On approval", done: !!opts.withAdvance },
          { label: "Before dispatch (50%)", pct: 50, dueLabel: "Dispatch eve", done: false },
          { label: "On delivery (20%)", pct: 20, dueLabel: "Delivery day", done: false },
        ],
        createdLabel: "27 Dec 2026", ageDays: 0,
        expiresLabel: status === "Quote" ? "Expires 29 Dec 2026, 3:00 PM (48h)" : undefined,
        jobStage: opts.withJob ? "Cutting" : undefined, invoiceGenerated: !!opts.invoice,
        cartons: lines.map((l) => l.cartons).filter(Boolean).join(" · "),
      };
      // delivery fee folded as a note line discount-safe: keep total via an extra decor-free line is messy; store in milestones note
      update((s) => {
        let customers = s.customers;
        if (newCustomerName) { cid = "CU-" + id; customers = [...customers, { id: cid, name: newCustomerName, phone: "—", kind: "B2C", city: "New Delhi" }]; order.customerId = cid; }
        const items = s.items.map((it) => {
          const line = lines.find((l) => l.sku === it.sku);
          if (!line || !opts.withAdvance) return it;
          const fromGodown = Math.min(line.qty, it.stock.godown);
          const fromDisplay = Math.min(line.qty - fromGodown, it.stock.display);
          return { ...it, stock: { ...it.stock, godown: it.stock.godown - fromGodown, display: it.stock.display - fromDisplay, reserved: it.stock.reserved + fromGodown + fromDisplay } };
        });
        return { ...s, seq: s.seq + 1, customers, items, orders: [order, ...s.orders] };
      }, { action: opts.invoice ? "Tax invoice generated" : opts.withJob ? "Job card raised" : status === "Quote" ? "Quotation saved" : "Order booked with advance", detail: `${order.billNo} · ${inr(total)}${opts.withAdvance ? ` · advance ${inr(payments.reduce((a, p) => a + p.amountPaise, 0))}` : ""}` });
      setLastBill(id); selectOrder(id);
      setMsg(opts.withJob ? `${order.billNo} created — Job Card raised at Cutting station.` : opts.invoice ? `${order.billNo} created and GST invoice queued in Print Center.` : `${order.billNo} created. Online bill is live at /projects/bill/${id}.`);
      setCart([]);
    };
    if (newCust.trim()) doCreate(newCust.trim());
    else doCreate();
  };

  const createGuarded = (status: OrderStatus, opts: { withAdvance?: boolean; withJob?: boolean; invoice?: boolean }, label: string) => {
    if (maxDiscount > 10) gate(`${label} needs approval because a line discount is ${maxDiscount}% (above the 10% guard). Enter the demo Manager PIN 1234 to continue.`, () => createOrder(status, opts));
    else createOrder(status, opts);
  };

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1fr_380px]">
      <section className="f-card p-4">
        <div className="flex flex-wrap gap-2">
          <input className="f-input min-w-[200px] flex-1" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name / SKU / HSN / barcode…" aria-label="Search catalog" />
          <button className={`f-btn ${showBundles ? "f-btn-primary" : ""}`} onClick={() => setShowBundles((v) => !v)}><Package size={15} /> Bundles</button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Categories">
          {cats.map((c) => <button key={c} role="tab" aria-selected={cat === c} className={`f-btn ${cat === c ? "f-btn-dark" : ""}`} onClick={() => setCat(c)}>{c}</button>)}
        </div>

        {showBundles ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {state.bundles.map((b) => (
              <article key={b.id} className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <h4 className="font-bold">{b.name}</h4>
                <ul className="mt-1 list-disc pl-4 text-[12.5px] text-stone-600">{b.includes.map((x) => <li key={x}>{x}</li>)}</ul>
                <p className="mt-2 text-[12px] text-stone-500">{b.cartons}</p>
                <p className="mt-2 text-lg font-extrabold">{inr(b.pricePaise)} <span className="text-[12px] font-semibold text-stone-400 line-through">{inr(b.mrpPaise)}</span></p>
                <button className="f-btn f-btn-primary mt-2" onClick={() => addLine({ sku: b.id, name: b.name, variant: "Bundle", details: b.cartons, qty: 1, unitPaise: b.pricePaise, discountPct: 0, deliveryFeePaise: 0, warranty: "Bundle warranty as per items", leadDays: 10, cartons: b.cartons })}>Add bundle to cart</button>
              </article>
            ))}
          </div>
        ) : null}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {filtered.map((i) => { const atp = i.stock.display + i.stock.godown; return (
            <article key={i.sku} className="rounded-xl border border-stone-200 p-3 hover:border-amber-400">
              <div className="flex items-start justify-between gap-2">
                <div><h4 className="text-[14px] font-bold leading-tight">{i.name}</h4><p className="text-[11.5px] text-stone-500">{i.sku} · HSN {i.hsn} · {i.roomTag}</p></div>
                {atp <= i.stock.reorder ? <span className="f-badge bg-red-100 text-red-700">Low stock</span> : <span className="f-badge bg-emerald-100 text-emerald-800">ATP {atp}</span>}
              </div>
              <p className="mt-2 text-[12px] text-stone-600">Display: {i.stock.display} · Godown: {i.stock.godown} · Reserved: {i.stock.reserved} · In production: {i.stock.production} · Made-to-order: {i.leadDays}d</p>
              <p className="mt-1 text-[12px] text-stone-500">{i.warranty}</p>
              <div className="mt-2 flex items-center justify-between">
                <span className="font-extrabold">{inr(i.mrpPaise)}{state.role === "Owner" ? <span className="ml-2 text-[11px] font-semibold text-stone-400">cost {inr(i.costPaise)}</span> : null}</span>
                <button className="f-btn f-btn-primary" onClick={() => setPicking(i)}>Choose variant</button>
              </div>
            </article>); })}
          {!filtered.length ? <p className="text-[13px] text-stone-500">No items match that search.</p> : null}
        </div>
      </section>

      <aside className="f-card sticky top-4 p-4" aria-label="Cart">
        <h3 className="flex items-center gap-2 font-bold"><ShoppingCart size={17} className="text-amber-700" /> Cart · {cart.length} line(s)</h3>
        {cart.length === 0 ? <p className="mt-2 text-[13px] text-stone-500">Tap “Choose variant” on an item to start a 3-click bill.</p> : (
          <ul className="mt-3 space-y-2">
            {cart.map((l) => (
              <li key={l.key} className="rounded-lg bg-stone-50 p-2.5 text-[12.5px]">
                <div className="flex justify-between gap-2"><b>{l.name}</b><button aria-label={`Remove ${l.name}`} onClick={() => setCart(cart.filter((x) => x.key !== l.key))}><X size={14} /></button></div>
                <p className="text-stone-500">{l.variant} · {l.details}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span>{inr(l.unitPaise)} ×</span>
                  <input type="number" min={1} value={l.qty} aria-label="Quantity" className="f-input !w-16 !py-1" onChange={(e) => setCart(cart.map((x) => x.key === l.key ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x))} />
                  <label className="flex items-center gap-1">Disc %
                    <input type="number" min={0} max={50} value={l.discountPct} aria-label="Discount percent" className="f-input !w-16 !py-1" onChange={(e) => { const v = Number(e.target.value) || 0; if (v > 10) gate(`Discount ${v}% on ${l.name} is above the 10% guard. Manager PIN required.`, () => setCart(cart.map((x) => x.key === l.key ? { ...x, discountPct: v } : x))); else setCart(cart.map((x) => x.key === l.key ? { ...x, discountPct: v } : x)); }} />
                  </label>
                </div>
                <p className="text-[11.5px] text-stone-500">{l.warranty} · delivery {inr(l.deliveryFeePaise)}</p>
              </li>))}
          </ul>)}

        <div className="mt-3 space-y-2 text-[12.5px]">
          <label className="block font-semibold text-stone-600">Customer
            <select className="f-select mt-1" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>{state.customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.kind})</option>)}</select>
          </label>
          <input className="f-input" value={newCust} onChange={(e) => setNewCust(e.target.value)} placeholder="Or type a new customer name…" aria-label="New customer name" />
          <label className="block font-semibold text-stone-600">Sales Executive (commission {exec?.commissionPct}%)
            <select className="f-select mt-1" value={execId} onChange={(e) => setExecId(e.target.value)}>{state.executives.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          </label>
          <div className="flex gap-2">
            <label className="flex flex-1 items-center gap-1.5"><input type="radio" name="gstmode" checked={gstMode === "Inclusive"} onChange={() => setGstMode("Inclusive")} /> GST Inclusive B2C</label>
            <label className="flex flex-1 items-center gap-1.5"><input type="radio" name="gstmode" checked={gstMode === "Exclusive"} onChange={() => setGstMode("Exclusive")} /> Exclusive B2B GSTIN</label>
          </div>
          {customer?.kind === "B2B" ? <p className="text-[11.5px] text-stone-500">GSTIN {customer.gstin} · credit limit {customer.creditLimitPaise ? inr(customer.creditLimitPaise) : "—"}</p> : null}
        </div>

        <div className="mt-3 border-t border-stone-100 pt-3 text-[13px]">
          <div className="flex gap-2">
            <button className={`f-btn flex-1 ${mode === "milestone" ? "f-btn-dark" : ""}`} onClick={() => setMode("milestone")}>Milestones 30/50/20</button>
            <button className={`f-btn flex-1 ${mode === "split" ? "f-btn-dark" : ""}`} onClick={() => setMode("split")}>Split Tender</button>
          </div>
          {mode === "milestone" ? <p className="mt-2 text-stone-600">Booking advance today: <b>{inr(advance30)}</b> · before dispatch {inr(Math.round(total * 0.5))} · on delivery {inr(Math.max(0, total - advance30 - Math.round(total * 0.5)))}</p> : (
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["Cash", "UPI", "Card", "Bank Transfer"] as (keyof typeof split)[]).map((m) => (
                <label key={m} className="text-[11.5px] font-semibold text-stone-600">{m} (₹)
                  <input className="f-input mt-0.5" inputMode="decimal" value={split[m]} onChange={(e) => setSplit({ ...split, [m]: e.target.value })} placeholder="0" aria-label={`${m} amount`} />
                </label>))}
              <p className="col-span-2 text-[12px]">Split entered: <b>{inr(splitTotalPaise)}</b> of {inr(total)}{splitTotalPaise > 0 && splitTotalPaise !== total ? " — booking will record the entered tenders" : ""}</p>
            </div>)}
        </div>

        <div className="mt-3 space-y-1 border-t border-stone-100 pt-3 text-[13px]">
          <p className="flex justify-between"><span>Subtotal (after discount)</span><b>{inr(subtotal)}</b></p>
          <p className="flex justify-between"><span>Delivery</span><span>{inr(delivery)}</span></p>
          <p className="flex justify-between"><span>GST 18% {gstMode === "Exclusive" ? "(added)" : "(included)"}</span><span>{gstMode === "Exclusive" ? inr(gstAmt) : "incl."}</span></p>
          <p className="flex justify-between text-[15px] font-extrabold"><span>Total payable</span><span>{inr(total)}</span></p>
          {state.role === "Owner" || state.role === "Store Manager" ? <p className="flex justify-between text-[12px] text-stone-500"><span>Commission estimate ({exec?.name})</span><span>{inr(commission)}</span></p> : null}
        </div>

        <div className="mt-3 flex items-start gap-3 rounded-xl bg-stone-50 p-3">
          <UpiQr text={`upi://pay?pa=oakloom@okbank&pn=Oak%20and%20Loom&am=${(mode === "milestone" ? advance30 : splitTotalPaise || total) / 100}&cu=INR`} size={104} label={mode === "milestone" ? `Advance ${inr(advance30)}` : `Payable ${inr(splitTotalPaise || total)}`} />
          <p className="text-[11.5px] text-stone-500">Dynamic UPI QR preview (demo). Amount updates live with milestones / split tender. Mock QR — not scannable to a bank.</p>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className="f-btn" onClick={() => createGuarded("Quote", {}, "Save quotation")}><FileText size={15} /> Save Quotation</button>
          <button className="f-btn f-btn-primary" onClick={() => createGuarded("Advance Booked", { withAdvance: true }, "Book with advance")}><IndianRupee size={15} /> Book + Advance</button>
          <button className="f-btn" onClick={() => createGuarded("In Production", { withJob: true, withAdvance: mode === "milestone" }, "Raise job card")}><Wrench size={15} /> Raise Job Card</button>
          <button className="f-btn" onClick={() => createGuarded("Advance Booked", { withAdvance: true, invoice: true }, "Generate tax invoice")}><Printer size={15} /> Tax Invoice</button>
        </div>
        {lastBill ? <Link className="f-btn f-btn-dark mt-2 w-full justify-center" href={billPath(lastBill)}>Open Online Bill {lastBill}</Link> : null}
        {msg ? <p role="status" className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-[12.5px] font-semibold text-emerald-800">{msg}</p> : null}
        <button className="mt-2 text-[12px] font-semibold text-amber-800 underline" onClick={() => { setView("orders"); }}>See it in Orders & Khata →</button>
      </aside>

      {picking ? <VariantPicker item={picking} onClose={() => setPicking(null)} gate={gate} onAdd={(l) => { addLine(l); setPicking(null); setMsg(`${l.name} added to cart.`); }} /> : null}
      {modal}
    </div>
  );
}

function VariantPicker({ item, onClose, gate, onAdd }: { item: CatalogItem; onClose: () => void; gate: (r: string, run: () => void) => void; onAdd: (l: Omit<CartLine, "key">) => void }) {
  const { state, update } = useFurniture();
  const [size, setSize] = useState(item.variants.size[0]);
  const [finish, setFinish] = useState(item.variants.finish[0]);
  const [fabric, setFabric] = useState(item.variants.fabric[0]);
  const [dims, setDims] = useState("");
  const [fee, setFee] = useState("499");
  const [mrp, setMrp] = useState(String(item.mrpPaise / 100));
  const isOwner = state.role === "Owner";
  const applyMrp = () => {
    const v = fromRupees(mrp);
    if (!v) return;
    gate(`Editing base MRP for ${item.name} needs Manager PIN.`, () => update((s) => ({ ...s, items: s.items.map((i) => i.sku === item.sku ? { ...i, mrpPaise: v } : i) }), { action: "MRP edited (PIN)", detail: `${item.sku} MRP set to ${inr(v)}` }));
  };
  return (
    <div className="f-modal" role="dialog" aria-modal="true" aria-label="Variant picker">
      <div className="f-overlay" onClick={onClose} />
      <div className="f-modalbox relative max-h-[90dvh] overflow-y-auto">
        <button className="absolute right-3 top-3 text-stone-400" onClick={onClose} aria-label="Close picker"><X size={18} /></button>
        <h3 className="font-bold">{item.name}</h3>
        <p className="text-[12px] text-stone-500">{item.sku} · HSN {item.hsn} · {item.leadDays} day lead · {item.warranty}</p>
        <div className="mt-3 space-y-3 text-[13px]">
          <Sel label="Size" value={size} set={setSize} opts={item.variants.size} />
          <Sel label="Wood / finish" value={finish} set={setFinish} opts={item.variants.finish} />
          <Sel label="Fabric / colour" value={fabric} set={setFabric} opts={item.variants.fabric} />
          <label className="block font-semibold text-stone-600">Custom dimensions note
            <input className="f-input mt-1" value={dims} onChange={(e) => setDims(e.target.value)} placeholder="e.g. L210 × W95 × H85 cm, deeper seat" />
          </label>
          <label className="block font-semibold text-stone-600">Delivery / installation fee (₹)
            <input className="f-input mt-1" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} />
          </label>
          {isOwner ? (
            <label className="block font-semibold text-stone-600">Base MRP (₹) — Owner only, PIN to edit
              <span className="mt-1 flex gap-2"><input className="f-input" inputMode="decimal" value={mrp} onChange={(e) => setMrp(e.target.value)} />
              <button type="button" className="f-btn" onClick={applyMrp}>Apply MRP</button></span>
              <span className="text-[11px] font-normal text-stone-400">Cost price {inr(item.costPaise)} (Owner view only)</span>
            </label>) : <p className="text-[12px] text-stone-500">MRP {inr(item.mrpPaise)} · cost hidden for your role.</p>}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button className="f-btn" onClick={onClose}>Cancel</button>
          <button className="f-btn f-btn-primary" onClick={() => onAdd({ sku: item.sku, name: item.name, variant: `${size} · ${finish} · ${fabric}`, details: dims || item.roomTag, qty: 1, unitPaise: item.mrpPaise, discountPct: 0, deliveryFeePaise: fromRupees(fee), warranty: item.warranty, leadDays: item.leadDays, cartons: item.cartons })}>Add to cart</button>
        </div>
      </div>
    </div>
  );
}
function Sel({ label, value, set, opts }: { label: string; value: string; set: (v: string) => void; opts: string[] }) {
  return <label className="block font-semibold text-stone-600">{label}
    <select className="f-select mt-1" value={value} onChange={(e) => set(e.target.value)}>{opts.map((o) => <option key={o}>{o}</option>)}</select></label>;
}
