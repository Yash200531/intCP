"use client";
import React, { useState } from "react";
import { ArrowRightLeft, Bookmark, ChevronRight, Tag, X } from "lucide-react";
import { useFurniture } from "@/lib/furniture/store";
import { inr } from "@/lib/furniture/money";
import { usePinGate } from "./shared";

const zoneColor: Record<string, string> = {
  "Display Available": "border-emerald-300 bg-emerald-50",
  "Low Stock": "border-red-300 bg-red-50",
  "Custom Build": "border-violet-300 bg-violet-50",
  "Ready for Dispatch": "border-teal-300 bg-teal-50",
};
export function FloorView() {
  const { state, update, selectOrder, setView } = useFurniture();
  const { gate, modal } = usePinGate();
  const [openBayId, setOpenBayId] = useState<string | null>(null);
  const bay = state.bays.find((b) => b.id === openBayId) ?? null;
  const item = bay ? state.items.find((i) => i.sku === bay.sku) : undefined;
  const zones = Array.from(new Set(state.bays.map((b) => b.zone)));

  const reserve = () => {
    if (!bay || !item) return;
    const doIt = () => update((s) => {
      const items = s.items.map((i) => i.sku === bay.sku ? { ...i, stock: { ...i.stock, godown: Math.max(0, i.stock.godown - 1), reserved: i.stock.reserved + 1 } } : i);
      const bays = s.bays.map((b) => b.id === bay.id ? { ...b, status: "Reserved (Walk-in Hold)", customerName: "Walk-in customer" } : b);
      return { ...s, items, bays };
    }, { action: "Bay reserved", detail: `${bay.label} reserved — 1 unit moved Godown → Reserved` });
    if (bay.status.startsWith("Reserved")) gate(`Changing the customer on a reserved bay (${bay.label}) needs Manager PIN.`, doIt); else doIt();
  };
  const transfer = (dir: "toDisplay" | "toGodown") => {
    if (!bay) return;
    update((s) => ({ ...s, items: s.items.map((i) => i.sku === bay.sku ? { ...i, stock: { ...i.stock, display: i.stock.display + (dir === "toDisplay" ? 1 : -1), godown: i.stock.godown + (dir === "toDisplay" ? -1 : 1) } } : i) }), { action: "Stock transferred", detail: `${bay.label}: ${dir === "toDisplay" ? "Godown → Showroom" : "Showroom → Godown"}` });
  };
  const toggleClearance = () => {
    if (!bay) return;
    update((s) => ({ ...s, bays: s.bays.map((b) => b.id === bay.id ? { ...b, clearance: !b.clearance } : b) }), { action: bay.clearance ? "Clearance tag removed" : "Clearance tagged", detail: `${bay.label} floor-piece clearance ${bay.clearance ? "off" : "on"}` });
  };

  return (
    <div className="space-y-5">
      <p className="text-[13px] text-stone-500">Petpooja table-map, for furniture: tap a bay to reserve, transfer, tag clearance, or jump to its order. ATP updates live in Billing.</p>
      {zones.map((z) => (
        <section key={z}>
          <h3 className="mb-2 text-[13px] font-extrabold uppercase tracking-wide text-stone-500">{z}</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {state.bays.filter((b) => b.zone === z).map((b) => {
              const it = state.items.find((i) => i.sku === b.sku);
              const cls = b.clearance ? "border-amber-400 bg-amber-50" : (zoneColor[b.status] ?? (b.status.startsWith("Reserved") ? "border-sky-300 bg-sky-50" : "border-stone-200 bg-white"));
              return (
                <button key={b.id} onClick={() => setOpenBayId(b.id)} className={`rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md ${cls}`} aria-label={`Bay ${b.label}`}>
                  <p className="font-bold">{b.label}</p>
                  <p className="text-[12px] text-stone-600">{it?.name}</p>
                  <p className="mt-1 text-[12px] font-semibold">{b.status}{b.clearance ? " · Clearance" : ""}</p>
                  <p className="text-[12px] text-stone-500">{it ? `${inr(it.mrpPaise)} · Display ${it.stock.display} · Godown ${it.stock.godown} · Reserved ${it.stock.reserved}` : ""}</p>
                </button>);
            })}
          </div>
        </section>
      ))}

      {bay ? (
        <div className="f-overlay" onClick={() => setOpenBayId(null)}>
          <aside className="f-drawer p-5" onClick={(e) => e.stopPropagation()} aria-label="Bay details">
            <div className="flex items-start justify-between"><div><h3 className="text-lg font-extrabold">{bay.label}</h3><p className="text-[13px] text-stone-500">{bay.zone} · {bay.status}</p></div>
            <button onClick={() => setOpenBayId(null)} aria-label="Close bay"><X /></button></div>
            {item ? <div className="f-card mt-4 p-3 text-[13px] space-y-1">
              <p><b>{item.name}</b> · {item.sku} · HSN {item.hsn}</p>
              <p>MRP {inr(item.mrpPaise)} · Warranty {item.warranty}</p>
              <p>Display {item.stock.display} · Godown {item.stock.godown} · Reserved {item.stock.reserved} · In production {item.stock.production} · ATP {item.stock.display + item.stock.godown}</p>
            </div> : null}
            <div className="mt-4 grid gap-2">
              <button className="f-btn f-btn-primary justify-center" onClick={reserve}><Bookmark size={15} /> Reserve 1 unit (Godown → Reserved)</button>
              <button className="f-btn justify-center" onClick={() => transfer("toDisplay")}><ArrowRightLeft size={15} /> Transfer Godown → Showroom</button>
              <button className="f-btn justify-center" onClick={() => transfer("toGodown")}><ArrowRightLeft size={15} /> Transfer Showroom → Godown</button>
              <button className={`f-btn justify-center ${bay.clearance ? "f-btn-dark" : ""}`} onClick={toggleClearance}><Tag size={15} /> {bay.clearance ? "Remove clearance tag" : "Tag floor-piece clearance"}</button>
              {bay.orderId ? <button className="f-btn f-btn-dark justify-center" onClick={() => { selectOrder(bay.orderId!); setView("orders"); setOpenBayId(null); }}>Open linked order OL-{bay.orderId} <ChevronRight size={15} /></button> : <p className="text-center text-[12px] text-stone-400">No linked order yet — reserve above, then book it in Billing.</p>}
            </div>
            <p className="mt-3 text-[12px] text-stone-500">Changing a bay that is already reserved asks for the Manager PIN (demo 1234), just like the billing discount guard.</p>
          </aside>
        </div>) : null}
      {modal}
    </div>
  );
}
