"use client";
import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Printer, Truck, Wrench } from "lucide-react";
import { useFurniture } from "@/lib/furniture/store";
import type { DeliveryStage, JobStage } from "@/lib/furniture/types";

const JOB_STAGES: JobStage[] = ["Cutting", "Carpentry / Assembly", "Upholstery / Polish", "Quality Check", "Ready"];
const DEL_STAGES: DeliveryStage[] = ["Unscheduled", "Tomorrow", "Out for Delivery", "Delivered & Installed"];

export function WorkshopView() {
  const { state, update, selectOrder, setView, selectedOrderId } = useFurniture();
  const [mode, setMode] = useState<"kanban" | "dispatch">("kanban");
  const [fabric, setFabric] = useState("");
  const [dims, setDims] = useState("");
  const [veh, setVeh] = useState("DL-1L 4827 · Tempo 17ft");
  const [driver, setDriver] = useState("");
  const [crew, setCrew] = useState("");
  const [cartons, setCartons] = useState("4 Cartons");
  const [arrival, setArrival] = useState("Tomorrow 11 AM – 1 PM");
  const [note, setNote] = useState("");

  const moveJob = (id: string, dir: 1 | -1) => update((s) => ({
    ...s, orders: s.orders.map((o) => {
      if (o.id !== id || !o.jobStage) return o;
      const idx = Math.min(JOB_STAGES.length - 1, Math.max(0, JOB_STAGES.indexOf(o.jobStage) + dir));
      const stage = JOB_STAGES[idx];
      return { ...o, jobStage: stage, jobStalled: false, status: stage === "Ready" && o.status === "In Production" ? "Ready in Godown" as const : o.status };
    }),
  }), { action: "Job card moved", detail: `Job card OL-${id} moved ${dir > 0 ? "forward" : "back"} on the workshop kanban` });

  const moveDelivery = (id: string, dir: 1 | -1) => update((s) => ({
    ...s, orders: s.orders.map((o) => {
      if (o.id !== id) return o;
      const cur = o.deliveryStage ?? "Unscheduled";
      const idx = Math.min(DEL_STAGES.length - 1, Math.max(0, DEL_STAGES.indexOf(cur) + dir));
      const stage = DEL_STAGES[idx];
      const status = stage === "Out for Delivery" ? "Out for Delivery" as const : stage === "Delivered & Installed" && o.status !== "Cancelled" ? (o.status === "Delivered & Paid" ? o.status : o.status) : o.status;
      return { ...o, deliveryStage: stage, status };
    }),
  }), { action: "Delivery moved", detail: `OL-${id} moved on the dispatch board` });

  const issueDelta = (id: string) => {
    if (!fabric && !dims) { setNote("Type a fabric or dimension change first — that becomes the delta slip."); return; }
    const slip = `REVISION / DELTA SLIP — ${fabric ? `Fabric → ${fabric}` : ""}${fabric && dims ? " · " : ""}${dims ? `Dimensions → ${dims}` : ""}`;
    update((s) => ({ ...s, orders: s.orders.map((o) => o.id === id ? { ...o, deltaSlip: slip, fabric: fabric || o.fabric, dimensions: dims || o.dimensions } : o) }), { action: "Delta job slip issued", detail: `OL-${id}: ${slip}` });
    setNote(`Delta slip issued for OL-${id} and highlighted on its job card. Open Print Center → Workshop Job Card Slip to see it exactly as the karigar gets it.`);
    setFabric(""); setDims("");
  };

  const assignDelivery = (id: string) => {
    update((s) => ({ ...s, orders: s.orders.map((o) => o.id === id ? { ...o, vehicle: veh, driver: driver || o.driver || "—", crew: crew || o.crew || "—", cartons, arrivalWindow: arrival, deliveryStage: o.deliveryStage === "Unscheduled" ? "Tomorrow" as const : o.deliveryStage } : o) }), { action: "Delivery assigned", detail: `OL-${id}: ${veh} · ${cartons} · ${arrival}` });
    setNote(`OL-${id} loaded: ${veh} · ${driver || "driver TBC"} · ${crew || "crew TBC"} · ${cartons} · ${arrival}.`);
  };

  const jobOrders = state.orders.filter((o) => o.jobStage || o.status === "In Production");
  const delOrders = state.orders.filter((o) => o.deliveryStage || o.status === "Out for Delivery" || o.status === "Ready in Godown" || o.status === "Delivered & Paid");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button className={`f-btn ${mode === "kanban" ? "f-btn-dark" : ""}`} onClick={() => setMode("kanban")}><Wrench size={15} /> Workshop Kanban (Job Cards)</button>
        <button className={`f-btn ${mode === "dispatch" ? "f-btn-dark" : ""}`} onClick={() => setMode("dispatch")}><Truck size={15} /> Delivery Dispatch Board</button>
        <span className="text-[12px] text-stone-500">KOT-for-furniture: no prices on karigar slips — specs only.</span>
      </div>
      {note ? <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-[13px] font-semibold text-emerald-800">{note}</p> : null}

      {mode === "kanban" ? (<>
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
          {JOB_STAGES.map((stage) => (
            <section key={stage} className="f-card min-h-[140px] p-3" aria-label={stage}>
              <h4 className="text-[12px] font-extrabold uppercase tracking-wide text-stone-500">{stage}</h4>
              <div className="mt-2 space-y-2">
                {jobOrders.filter((o) => o.jobStage === stage).map((o) => (
                  <article key={o.id} className={`rounded-xl border p-3 text-[12.5px] ${o.jobStalled ? "border-red-300 bg-red-50" : "border-stone-200 bg-white"}`}>
                    <p className="font-bold">OL-{o.id} {o.jobStalled ? <span className="f-badge bg-red-600 text-white">Stalled</span> : null}</p>
                    <p className="text-stone-600">{o.lines[0]?.name}</p>
                    <p className="text-stone-500">{o.fabric ?? ""} {o.dimensions ?? ""}</p>
                    {o.deltaSlip ? <p className="mt-1 rounded bg-amber-300 px-2 py-1 font-bold text-amber-950">{o.deltaSlip}</p> : null}
                    <div className="mt-2 flex gap-1">
                      <button className="f-btn !px-2 !py-1" aria-label={`Move OL-${o.id} back`} onClick={() => moveJob(o.id, -1)}><ArrowLeft size={13} /></button>
                      <button className="f-btn !px-2 !py-1" aria-label={`Move OL-${o.id} forward`} onClick={() => moveJob(o.id, 1)}><ArrowRight size={13} /></button>
                      <button className="f-btn !px-2 !py-1" onClick={() => { selectOrder(o.id); setView("print"); }}><Printer size={13} /> Slip</button>
                    </div>
                  </article>))}
                {!jobOrders.some((o) => o.jobStage === stage) ? <p className="text-[12px] text-stone-400">No cards</p> : null}
              </div>
            </section>))}
        </div>

        <section className="f-card p-4" aria-label="Delta job slip">
          <h3 className="font-bold">Edit a production order → Delta Job Slip</h3>
          <p className="text-[12.5px] text-stone-500">Pick the in-production order, change fabric / dimensions, and the workshop station gets a highlighted REVISION slip — Petpooja delta-KOT style.</p>
          <div className="mt-3 grid gap-2 md:grid-cols-[220px_1fr_1fr_auto]">
            <select className="f-select" id="delta-order" aria-label="Order for delta slip" defaultValue="1043">
              {state.orders.filter((o) => o.status === "In Production").map((o) => <option key={o.id} value={o.id}>OL-{o.id} · {o.lines[0]?.name}</option>)}
            </select>
            <input className="f-input" value={fabric} onChange={(e) => setFabric(e.target.value)} placeholder="New fabric, e.g. Mushroom Velvet" aria-label="New fabric" />
            <input className="f-input" value={dims} onChange={(e) => setDims(e.target.value)} placeholder="New dimensions, e.g. 200 × 95 × 85 cm" aria-label="New dimensions" />
            <button className="f-btn f-btn-primary" onClick={() => issueDelta((document.getElementById("delta-order") as HTMLSelectElement)?.value ?? selectedOrderId)}>Issue Delta Slip</button>
          </div>
        </section>
      </>) : (<>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {DEL_STAGES.map((stage) => (
            <section key={stage} className="f-card min-h-[140px] p-3" aria-label={stage}>
              <h4 className="text-[12px] font-extrabold uppercase tracking-wide text-stone-500">{stage}</h4>
              <div className="mt-2 space-y-2">
                {delOrders.filter((o) => (o.deliveryStage ?? "Unscheduled") === stage).map((o) => (
                  <article key={o.id} className="rounded-xl border border-stone-200 p-3 text-[12.5px]">
                    <p className="font-bold">OL-{o.id}</p>
                    <p className="text-stone-600">{o.lines[0]?.name} · {o.cartons ?? "—"}</p>
                    <p className="text-stone-500">{o.vehicle ?? "Vehicle unassigned"} {o.driver ? `· ${o.driver}` : ""}</p>
                    <p className="text-stone-500">{o.crew ?? ""} {o.arrivalWindow ?? ""}</p>
                    <div className="mt-2 flex gap-1">
                      <button className="f-btn !px-2 !py-1" aria-label={`Move OL-${o.id} back`} onClick={() => moveDelivery(o.id, -1)}><ArrowLeft size={13} /></button>
                      <button className="f-btn !px-2 !py-1" aria-label={`Move OL-${o.id} forward`} onClick={() => moveDelivery(o.id, 1)}><ArrowRight size={13} /></button>
                      <button className="f-btn !px-2 !py-1" onClick={() => { selectOrder(o.id); setView("print"); }}><Printer size={13} /> Challan</button>
                    </div>
                  </article>))}
                {!delOrders.some((o) => (o.deliveryStage ?? "Unscheduled") === stage) ? <p className="text-[12px] text-stone-400">Nothing here</p> : null}
              </div>
            </section>))}
        </div>
        <section className="f-card p-4" aria-label="Assign delivery">
          <h3 className="font-bold">Assign tempo, cartons, crew & arrival window</h3>
          <div className="mt-3 grid gap-2 md:grid-cols-3">
            <select className="f-select" id="del-order" aria-label="Order for delivery assignment">{delOrders.map((o) => <option key={o.id} value={o.id}>OL-{o.id} · {o.lines[0]?.name}</option>)}</select>
            <input className="f-input" value={veh} onChange={(e) => setVeh(e.target.value)} aria-label="Vehicle" />
            <input className="f-input" value={cartons} onChange={(e) => setCartons(e.target.value)} aria-label="Carton count" placeholder="e.g. 4 Cartons" />
            <input className="f-input" value={driver} onChange={(e) => setDriver(e.target.value)} placeholder="Driver name" aria-label="Driver name" />
            <input className="f-input" value={crew} onChange={(e) => setCrew(e.target.value)} placeholder="Installation crew" aria-label="Installation crew" />
            <input className="f-input" value={arrival} onChange={(e) => setArrival(e.target.value)} aria-label="Expected arrival" />
          </div>
          <button className="f-btn f-btn-primary mt-3" onClick={() => assignDelivery((document.getElementById("del-order") as HTMLSelectElement)?.value ?? selectedOrderId)}>Assign delivery slot</button>
        </section>
      </>)}
    </div>
  );
}
