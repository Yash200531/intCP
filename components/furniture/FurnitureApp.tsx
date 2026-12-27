"use client";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Armchair, Bell, ClipboardList, LayoutGrid, LayoutDashboard, Printer, RotateCcw, Search, Settings as SettingsIcon, ShoppingCart, Wifi, WifiOff, Wrench, X } from "lucide-react";
import { useFurniture } from "@/lib/furniture/store";
import { inr, orderBalance, commissionFor } from "@/lib/furniture/money";
import type { CartLine, Role } from "@/lib/furniture/types";
import { Dashboard } from "./Dashboard";
import { PosView } from "./PosView";
import { FloorView } from "./FloorView";
import { WorkshopView } from "./WorkshopView";
import { OrdersView } from "./OrdersView";
import { PrintView } from "./PrintView";
import { billPath } from "./shared";

const VIEWS = [
  { id: "dashboard", label: "Command Dashboard", icon: LayoutDashboard },
  { id: "pos", label: "Showroom Billing (POS)", icon: ShoppingCart },
  { id: "floor", label: "Floor & Godown Bays", icon: LayoutGrid },
  { id: "workshop", label: "Workshop & Delivery", icon: Wrench },
  { id: "orders", label: "Orders & Khata Ledger", icon: ClipboardList },
  { id: "print", label: "Print Center & Studio", icon: Printer },
] as const;

export function FurnitureApp() {
  const { state, ready, update, reset, setRole, setOnline, view, setView, selectOrder, selectedOrderId } = useFurniture();
  const [bellOpen, setBellOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(true);
  const [resetArmed, setResetArmed] = useState(false);
  const [search, setSearch] = useState("");
  const [presetCart, setPresetCart] = useState<CartLine[] | null>(null);
  const [posKey, setPosKey] = useState(0);
  const [tourNote, setTourNote] = useState("");

  const activeAlerts = state.alerts.filter((a) => a.state === "active").length;
  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const out: { kind: string; label: string; go: () => void }[] = [];
    state.items.filter((i) => `${i.name} ${i.sku} ${i.hsn}`.toLowerCase().includes(q)).slice(0, 4).forEach((i) => out.push({ kind: "Item", label: `${i.name} · ${i.sku}`, go: () => setView(q.includes("sofa") ? "pos" : "floor") }));
    state.orders.filter((o) => `${o.billNo} ${o.id}`.includes(q) || state.customers.find((c) => c.id === o.customerId)?.name.toLowerCase().includes(q)).slice(0, 4).forEach((o) => out.push({ kind: "Order", label: `${o.billNo} · ${o.status}`, go: () => { selectOrder(o.id); setView("orders"); } }));
    state.customers.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 3).forEach((c) => out.push({ kind: "Customer", label: c.name, go: () => setView("orders") }));
    return out;
  }, [search, state, selectOrder, setView]);

  const flow1 = () => {
    const sofa = state.items.find((i) => i.sku === "OL-SOF-301");
    if (!sofa) return;
    setPresetCart([{ key: "tour1", sku: sofa.sku, name: sofa.name + " (Custom)", variant: "3-Seater 210cm · Teak Legs · Emerald Velvet", details: "Custom 210×95×85 cm · deeper seat", qty: 1, unitPaise: sofa.mrpPaise, discountPct: 5, deliveryFeePaise: 49900, warranty: sofa.warranty, leadDays: 14, cartons: sofa.cartons }]);
    setPosKey((k) => k + 1);
    setView("pos");
    setTourNote("Flow 1 ready: the custom velvet sofa is in the cart. Tap Save Quotation, then Open Online Bill to approve it as the customer.");
  };
  const flow2 = () => {
    selectOrder("1043"); setView("workshop");
    update((s) => ({ ...s, orders: s.orders.map((o) => o.id === "1043" ? { ...o, deltaSlip: "REVISION / DELTA SLIP — Fabric → Mushroom Velvet · Dimensions → 200 × 95 × 85 cm", fabric: "Mushroom Velvet", dimensions: "200 × 95 × 85 cm", jobStalled: false } : o), alerts: s.alerts.map((a) => a.recordId === "1043" && a.title.includes("stalled") ? { ...a, state: "resolved" as const } : a) }), { action: "Delta job slip issued (tour)", detail: "OL-1043 fabric → Mushroom Velvet, dimensions revised" });
    setTourNote("Flow 2 done: OL-1043 got a highlighted delta slip and its stalled alert cleared. See it on the kanban card, and in Print Center’s Job Card Slip.");
  };
  const flow3 = () => {
    const o = state.orders.find((x) => x.id === "1047");
    if (!o) return;
    const bal = orderBalance(o);
    if (bal <= 0) { setTourNote("OL-1047 is already fully paid (balance ₹0) — its overdue alert is resolved. The A4 invoice in Print Center should show ₹0.00 due."); selectOrder("1047"); setView("print"); return; }
    update((s) => ({ ...s, orders: s.orders.map((x) => x.id === "1047" ? { ...x, status: "Delivered & Paid" as const, invoiceGenerated: true, payments: [...x.payments, { id: "P-1047-tour", dateLabel: "27 Dec 2026", method: "UPI" as const, amountPaise: bal, note: "Collected via guided tour" }], milestones: x.milestones.map((m) => ({ ...m, done: true })) } : x) }), { action: "Overdue balance collected (tour)", detail: `OL-1047: ${inr(bal)} via UPI — alert resolved` });
    selectOrder("1047"); setView("print");
    setTourNote(`Flow 3 done: collected ${inr(bal)} on OL-1047. The overdue alert auto-resolved and the A4 GST invoice now shows Balance Due ₹0.00.`);
  };

  const commissions = state.executives.map((e) => {
    const settled = state.orders.filter((o) => o.executiveId === e.id && (o.status === "Delivered & Paid" || orderBalance(o) === 0) && o.status !== "Cancelled");
    return { e, total: settled.reduce((s, o) => s + commissionFor(o, e.commissionPct), 0), count: settled.length };
  });

  return (
    <div className="furn min-h-screen bg-[#faf9f7]">
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 flex-col border-r border-stone-200 bg-white/70 p-3 md:flex" aria-label="Demo navigation">
          <div className="flex items-center gap-2 px-2 py-2"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-700 text-white"><Armchair size={19} /></span><div><p className="text-[14px] font-extrabold leading-tight">Oak &amp; Loom</p><p className="text-[11px] text-stone-500">Furniture Showroom &amp; Workshop · Demo</p></div></div>
          <nav className="mt-3 space-y-1">
            {VIEWS.map((v) => { const Icon = v.icon; return (
              <button key={v.id} className={`f-navbtn ${view === v.id ? "active" : ""}`} onClick={() => setView(v.id)} aria-current={view === v.id ? "page" : undefined}>
                <Icon size={17} /> {v.label}
                {v.id === "dashboard" && activeAlerts ? <span className="ml-auto f-badge bg-red-600 text-white">{activeAlerts}</span> : null}
              </button>); })}
          </nav>
          <div className="mt-auto space-y-2 rounded-xl bg-stone-100 p-3 text-[12px] text-stone-600">
            <p><b>Temporary demo</b> hosted at <code>/projects</code> on intCP. Main intCP site untouched. Data lives only in this browser (localStorage).</p>
            <Link className="font-bold text-amber-800 underline" href="/">← Back to intCP home</Link>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur">
            <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 sm:px-5">
              <span className="flex items-center gap-2 md:hidden"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-700 text-white"><Armchair size={16} /></span><b className="text-[14px]">Oak &amp; Loom Demo</b></span>
              <div className="relative min-w-[170px] flex-1 sm:max-w-[320px]">
                <Search size={15} className="pointer-events-none absolute left-2.5 top-2.5 text-stone-400" />
                <input className="f-input !pl-8" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Global search…" aria-label="Global search" />
                {results.length ? (
                  <div className="absolute left-0 right-0 top-[110%] z-50 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xl">
                    {results.map((r, i) => <button key={i} className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] hover:bg-amber-50" onClick={() => { r.go(); setSearch(""); }}><span className="f-badge bg-stone-100 text-stone-600">{r.kind}</span>{r.label}</button>)}
                  </div>) : null}
              </div>
              <button className={`f-btn ${state.online ? "" : "!border-red-300 !bg-red-50 !text-red-700"}`} onClick={() => setOnline(!state.online)} aria-pressed={!state.online}>
                {state.online ? <><Wifi size={15} className="text-emerald-600" /> Online</> : <><WifiOff size={15} /> Offline · {state.pendingSync} queued</>}
              </button>
              <label className="flex items-center gap-1.5 text-[12.5px] font-semibold text-stone-600">Role
                <select className="f-select !w-auto" value={state.role} onChange={(e) => setRole(e.target.value as Role)} aria-label="Role switcher">
                  {["Owner", "Store Manager", "Sales Executive", "Dispatch / Karigar"].map((r) => <option key={r}>{r}</option>)}
                </select>
              </label>
              <button className="f-btn relative" onClick={() => setBellOpen(true)} aria-label={`Notifications, ${activeAlerts} active alerts`}><Bell size={16} />{activeAlerts ? <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{activeAlerts}</span> : null}</button>
              <button className="f-btn" onClick={() => setSettingsOpen(true)}><SettingsIcon size={15} /> Settings</button>
              <button className={`f-btn ${resetArmed ? "!border-red-400 !bg-red-600 !text-white" : ""}`} onClick={() => { if (resetArmed) { reset(); setResetArmed(false); setTourNote("Demo data reset to the seeded 7 orders."); } else setResetArmed(true); }}>
                <RotateCcw size={15} /> {resetArmed ? "Tap again to confirm reset" : "Reset Demo"}
              </button>
            </div>
            <nav className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden" aria-label="Demo views mobile">
              {VIEWS.map((v) => { const Icon = v.icon; return <button key={v.id} className={`f-btn shrink-0 ${view === v.id ? "f-btn-dark" : ""}`} onClick={() => setView(v.id)}><Icon size={14} /> {v.label.split(" ")[0]}</button>; })}
            </nav>
          </header>

          <main className="mx-auto max-w-[1280px] px-3 py-4 sm:px-5">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h1 className="text-[22px] font-extrabold">{VIEWS.find((v) => v.id === view)?.label}</h1>
                <p className="text-[12.5px] text-stone-500">Oak &amp; Loom Furnishings · ₹ INR · 18% GST (9% CGST + 9% SGST) · HSN 9401/9403/9404 · Role: <b>{state.role}</b> · Manager PIN demo <b>1234</b></p>
              </div>
              <div className="flex gap-2">
                <button className="f-btn" onClick={() => setAuditOpen(true)}>Audit &amp; Commission</button>
                <button className="f-btn" onClick={() => setTourOpen((v) => !v)}>Demo Tour {tourOpen ? "▾" : "▸"}</button>
              </div>
            </div>

            {tourOpen ? (
              <section className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-4" aria-label="Guided demo tour">
                <div className="flex items-start justify-between gap-2">
                  <div><h2 className="font-extrabold text-amber-950">Guided Demo Tour — 3 presenter flows</h2>
                  <p className="text-[12.5px] text-amber-900">One click each. Everything updates the shared demo data instantly.</p></div>
                  <button onClick={() => setTourOpen(false)} aria-label="Dismiss tour"><X size={17} /></button>
                </div>
                <div className="mt-3 grid gap-2 md:grid-cols-3">
                  <button className="f-btn justify-start !bg-white" onClick={flow1}><b>1.</b> New Custom Sofa Quote → Online Approval</button>
                  <button className="f-btn justify-start !bg-white" onClick={flow2}><b>2.</b> Edit Order → Issue Delta Workshop Slip</button>
                  <button className="f-btn justify-start !bg-white" onClick={flow3}><b>3.</b> Collect Overdue Balance → Invoice ₹0.00</button>
                </div>
                {tourNote ? <p role="status" className="mt-2 rounded-lg bg-white px-3 py-2 text-[12.5px] font-semibold text-stone-700">{tourNote}</p> : null}
              </section>) : null}

            {!ready ? <p className="text-sm text-stone-500">Loading demo data…</p> : (<>
              {view === "dashboard" && <Dashboard />}
              {view === "pos" && <PosView key={posKey} presetCart={presetCart} consumePreset={() => setPresetCart(null)} />}
              {view === "floor" && <FloorView />}
              {view === "workshop" && <WorkshopView />}
              {view === "orders" && <OrdersView />}
              {view === "print" && <PrintView />}
            </>)}
            <p className="mt-6 text-center text-[11.5px] text-stone-400">Frontend-only demo for showing the furniture (and later restaurant) concept. No real billing, payments or GST filing. · <Link className="underline" href={`/projects/bill/${selectedOrderId}`}>Customer bill example OL-{selectedOrderId}</Link></p>
          </main>
        </div>
      </div>

      {bellOpen ? (
        <div className="furn"><div className="f-overlay" onClick={() => setBellOpen(false)} />
          <aside className="f-drawer p-5" aria-label="Notifications">
            <div className="flex items-center justify-between"><h3 className="font-extrabold">Notifications</h3><button onClick={() => setBellOpen(false)} aria-label="Close notifications"><X /></button></div>
            <div className="mt-3 space-y-2">
              {state.alerts.map((a) => (
                <button key={a.id} className="w-full rounded-xl border border-stone-200 p-3 text-left hover:bg-amber-50" onClick={() => { selectOrder(a.recordType === "item" ? selectedOrderId : a.recordId); setView(a.recordType === "job" ? "workshop" : a.recordType === "print" ? "print" : a.recordType === "item" ? "floor" : "orders"); setBellOpen(false); }}>
                  <span className={`f-badge ${a.level === "Critical" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>{a.level} · {a.state}</span>
                  <p className="mt-1 text-[13px] font-bold">{a.title}</p><p className="text-[12px] text-stone-500">{a.detail}</p>
                </button>))}
            </div>
          </aside>
        </div>) : null}

      {auditOpen ? (
        <div className="furn"><div className="f-overlay" onClick={() => setAuditOpen(false)} />
          <aside className="f-drawer p-5" aria-label="Audit log and commissions">
            <div className="flex items-center justify-between"><h3 className="font-extrabold">Audit Log &amp; Sales Commission</h3><button onClick={() => setAuditOpen(false)} aria-label="Close audit drawer"><X /></button></div>
            <h4 className="mt-4 font-bold">Commission from settled orders</h4>
            <ul className="mt-2 space-y-1.5 text-[13px]">
              {commissions.map(({ e, total, count }) => <li key={e.id} className="flex justify-between rounded-lg bg-stone-50 px-3 py-2"><span><b>{e.name}</b> ({e.commissionPct}%) · {count} settled</span><b>{inr(total)}</b></li>)}
            </ul>
            <h4 className="mt-4 font-bold">Audit trail (PIN overrides · reprints · edits · cancellations)</h4>
            <ul className="mt-2 space-y-2 text-[12.5px]">
              {state.audit.map((a) => <li key={a.id} className="rounded-lg border border-stone-100 p-2.5"><p><b>{a.action}</b> <span className="text-stone-400">· {a.timeLabel} · {a.actor}</span></p><p className="text-stone-600">{a.detail}</p></li>)}
            </ul>
          </aside>
        </div>) : null}

      {settingsOpen ? (
        <div className="furn"><div className="f-modal"><div className="f-overlay" onClick={() => setSettingsOpen(false)} />
          <div className="f-modalbox relative">
            <button className="absolute right-3 top-3 text-stone-400" onClick={() => setSettingsOpen(false)} aria-label="Close settings"><X size={18} /></button>
            <h3 className="font-extrabold">Settings &amp; Reports</h3>
            <div className="mt-3 space-y-3 text-[13px]">
              <p>Shop: <b>Oak &amp; Loom Furnishings</b> · GSTIN 07AAKCO1234F1Z5 · Furniture Mode (default)<br />GST: 18% split 9% CGST + 9% SGST · Money stored in paise (integers) everywhere.</p>
              <details className="rounded-xl bg-stone-50 p-3">
                <summary className="cursor-pointer font-bold">Compare: Restaurant Table / KOT mapping (read-only)</summary>
                <p className="mt-2 text-stone-600">Same engine, different floor language: Showroom Bays → Dining Tables · Workshop Job Cards → KOT stations (Tandoor / Continental / Bar) · Delta Slip → Delta KOT add-on · Godown stock → Pantry stock · Milestone advances → Running bill / split bill. Furniture stays the primary demo — this note is the only restaurant surface, by design.</p>
              </details>
              <div className="flex flex-wrap gap-2">
                <button className="f-btn" onClick={() => { setSettingsOpen(false); setAuditOpen(true); }}>Open Audit &amp; Commission drawer</button>
                <Link className="f-btn" href={billPath(selectedOrderId)}>Record a customer bill payment (portal)</Link>
                <button className="f-btn" onClick={() => { setSettingsOpen(false); setView("print"); }}>Reports → Print documents</button>
              </div>
              <p className="text-[12px] text-stone-500">Demo PIN: <b>1234</b>. Roles: Owner sees cost prices &amp; commission; Sales/Dispatch have guarded actions in Billing, Orders and Workshop.</p>
            </div>
          </div>
        </div></div>) : null}
    </div>
  );
}
