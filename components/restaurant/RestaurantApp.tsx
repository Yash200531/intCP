"use client";
import React, { useState } from "react";
import { BellRing, ChefHat, LayoutDashboard, Printer, ReceiptText, RotateCcw, Search, SquareKanban, UtensilsCrossed, Wifi, WifiOff } from "lucide-react";
import { useRestaurant } from "@/lib/restaurant/store";
import { SERVERS } from "@/lib/restaurant/seed";
import { DashboardView, computeAlerts } from "./views1";
import { PosView, TablesView } from "./views2";
import { KitchenView, OrdersView, PrintView } from "./views3";
import { Badge } from "./shared";

type View = "dashboard" | "pos" | "tables" | "kitchen" | "orders" | "print";

const TITLES: Record<View, [string, string]> = {
  dashboard: ["Command Dashboard", "Today at a glance — money, kitchen load and anything that needs you."],
  pos: ["POS Billing", "Tap dishes, send the KOT, then settle split or full — three clicks and done."],
  tables: ["Floor Map", "Seat, reserve or clear tables across Main Hall, Patio and the family VIP nook."],
  kitchen: ["Kitchen KOT Board", "Every ticket by station — new, preparing, ready and served. Revisions flash red."],
  orders: ["Orders & Bills", "Search any bill, collect payments, cancel with a reason, or copy a reminder."],
  print: ["Print Center", "GST bill, kitchen slip and thermal receipt previews, plus the job queue and audit log."],
};

export function RestaurantApp() {
  const r = useRestaurant();
  const { state, role, setRole, online, setOnline, queued } = r;
  const [view, setView] = useState<View>("dashboard");
  const [posOrderId, setPosOrderId] = useState<string | null>(null);
  const [posQuery, setPosQuery] = useState("");
  const [ordersQuery, setOrdersQuery] = useState("");
  const [search, setSearch] = useState("");
  const [tourOff, setTourOff] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const failedPrints = state.printJobs.filter((j) => j.state === "Failed").length;
  const newKot = state.orders.filter((o) => o.status === "Running" || o.status === "Billing").reduce((s, o) => s + o.lines.filter((l) => l.status === "new").length, 0);
  const billingCount = state.orders.filter((o) => o.status === "Billing").length;
  const alerts = computeAlerts(state.orders, failedPrints, () => setView("kitchen"), () => setView("orders"), () => setView("print")).length;

  const nav: Array<{ id: View; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: "dashboard", label: "Command Dashboard", icon: <LayoutDashboard size={17} />, badge: alerts || undefined },
    { id: "pos", label: "POS Billing", icon: <ReceiptText size={17} /> },
    { id: "tables", label: "Floor Map", icon: <UtensilsCrossed size={17} /> },
    { id: "kitchen", label: "Kitchen KOT", icon: <ChefHat size={17} />, badge: newKot || undefined },
    { id: "orders", label: "Orders & Bills", icon: <SquareKanban size={17} />, badge: billingCount || undefined },
    { id: "print", label: "Print Center", icon: <Printer size={17} />, badge: failedPrints || undefined },
  ];

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    if (!q) return;
    const hit = state.orders.find((o) => [o.number, o.customer, o.phone, o.tableId ?? ""].join(" ").toLowerCase().includes(q.toLowerCase()));
    if (hit) { setOrdersQuery(q); setView("orders"); }
    else { setPosQuery(q); setView("pos"); }
  };

  const tourOrder = () => {
    const o = r.createOrder("Takeaway", null, "Tour guest", "", SERVERS[1]);
    setPosOrderId(o.id); setView("pos");
  };
  const tourBill = () => { setOrdersQuery("SR-1043"); setView("orders"); };

  return (
    <div className="rest" style={{ background: "var(--r-bg)", minHeight: "100dvh" }}>
      <div className="r-layout">
        <aside className="r-side">
          <div style={{ padding: "16px 16px 10px" }}>
            <div style={{ fontWeight: 900, fontSize: 17 }}>Spice Route Kitchen</div>
            <div style={{ fontSize: 11.5, color: "#718078" }}>Restaurant POS demo · temporary</div>
          </div>
          <nav style={{ padding: "0 10px", display: "grid", gap: 3 }}>
            {nav.map((n) => (
              <button key={n.id} className={"r-navbtn" + (view === n.id ? " active" : "")} onClick={() => setView(n.id)}>
                {n.icon}<span style={{ flex: 1 }}>{n.label}</span>
                {n.badge ? <Badge text={String(n.badge)} bg="#fee2e2" fg="#991b1b" /> : null}
              </button>
            ))}
          </nav>
          <div style={{ padding: "14px 16px", fontSize: 11.5, color: "#718078", lineHeight: 1.5 }}>
            Temporary demo hosted under <b>/projects</b> on intCP. Data lives only in this browser (localStorage).
            <div style={{ marginTop: 8 }}><a href="/projects" style={{ color: "#b91c1c", fontWeight: 700 }}>← Back to furniture demo</a></div>
          </div>
        </aside>

        <div style={{ minWidth: 0 }}>
          <header style={{ position: "sticky", top: 0, zIndex: 40, background: "rgba(250,250,247,.92)", backdropFilter: "blur(8px)", borderBottom: "1px solid var(--r-line)", padding: "10px 16px", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <form onSubmit={submitSearch} style={{ position: "relative", flex: "1 1 210px", maxWidth: 360 }}>
              <Search size={15} style={{ position: "absolute", left: 9, top: 10, color: "#718078" }} />
              <input className="r-input" style={{ paddingLeft: 30 }} placeholder="Search bill #, guest, table or dish…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </form>
            <button className="r-btn" onClick={() => setOnline(!online)} title="Simulate offline mode — changes queue up and sync when back online">
              {online ? <Wifi size={14} /> : <WifiOff size={14} />} {online ? "Online" : "Offline"}
              {!online && queued > 0 ? <Badge text={queued + " queued"} bg="#fef3c7" fg="#92400e" /> : null}
            </button>
            <label style={{ fontSize: 12.5, color: "#5b6b60", display: "flex", alignItems: "center", gap: 6 }}>Role
              <select className="r-select" style={{ width: 135 }} value={role} onChange={(e) => setRole(e.target.value)}>
                <option>Owner</option><option>Manager</option><option>Cashier</option><option>Waiter</option>
              </select>
            </label>
            <button className="r-btn" onClick={() => setView("dashboard")} aria-label="Open smart alerts">{alerts ? "" : ""}<BellRing size={15} />{alerts ? <Badge text={String(alerts)} bg="#fee2e2" fg="#991b1b" /> : null}</button>
            <button className="r-btn" onClick={() => setResetOpen(true)}><RotateCcw size={14} /> Reset Demo</button>
          </header>

          <main style={{ padding: 16, maxWidth: 1440, margin: "0 auto" }}>
            <h1 style={{ fontSize: 22, fontWeight: 900 }}>{TITLES[view][0]}</h1>
            <p style={{ fontSize: 13, color: "#718078", margin: "3px 0 14px" }}>{TITLES[view][1]}</p>

            {view === "dashboard" && !tourOff ? (
              <div className="r-card" style={{ padding: 14, marginBottom: 14, background: "#fffbeb", borderColor: "#fde68a" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "start" }}>
                  <div>
                    <b style={{ fontSize: 14 }}>Guided demo tour — 3 presenter flows</b>
                    <p style={{ fontSize: 12.5, color: "#5b6b60" }}>One click each. Everything updates the shared demo data instantly.</p>
                  </div>
                  <button className="r-btn" style={{ padding: "3px 9px" }} onClick={() => setTourOff(true)}>Dismiss</button>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                  <button className="r-btn r-btn-dark" onClick={tourOrder}>1 · New takeaway order → POS</button>
                  <button className="r-btn r-btn-dark" onClick={() => setView("kitchen")}>2 · Advance a KOT in the kitchen</button>
                  <button className="r-btn r-btn-dark" onClick={tourBill}>3 · Collect SR-1043 balance</button>
                </div>
              </div>
            ) : null}

            {view === "dashboard" ? <DashboardView goKitchen={() => setView("kitchen")} goOrders={() => setView("orders")} goPrint={() => setView("print")} goTables={() => setView("tables")} /> : null}
            {view === "pos" ? <PosView orderId={posOrderId} setOrderId={setPosOrderId} query={posQuery} setQuery={setPosQuery} goPrint={() => setView("print")} /> : null}
            {view === "tables" ? <TablesView goPos={(id) => { setPosOrderId(id); setView("pos"); }} /> : null}
            {view === "kitchen" ? <KitchenView /> : null}
            {view === "orders" ? <OrdersView query={ordersQuery} setQuery={setOrdersQuery} goPrint={() => setView("print")} /> : null}
            {view === "print" ? <PrintView /> : null}
          </main>
        </div>
      </div>

      {resetOpen ? (
        <div className="r-modal">
          <div className="r-overlay" onClick={() => setResetOpen(false)} />
          <div className="r-modalbox" style={{ width: "min(400px,100%)" }}>
            <h3 style={{ fontWeight: 800, fontSize: 16, marginBottom: 6 }}>Reset demo data?</h3>
            <p style={{ fontSize: 13, color: "#5b6b60" }}>This restores the seeded tables, orders and print queue exactly as first loaded. Anything you changed in this browser will be lost.</p>
            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <button className="r-btn r-btn-primary" style={{ flex: 1, justifyContent: "center" }} onClick={() => { r.resetDemo(); setResetOpen(false); setPosOrderId(null); setView("dashboard"); }}>Reset demo</button>
              <button className="r-btn" onClick={() => setResetOpen(false)}>Cancel</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
