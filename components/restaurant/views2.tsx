"use client";
import React, { useMemo, useState } from "react";
import { ChefHat, Minus, Plus, ReceiptText, Search, Send, Trash2, X } from "lucide-react";
import { useRestaurant } from "@/lib/restaurant/store";
import { CATEGORIES, MENU, RESTAURANT, SERVERS } from "@/lib/restaurant/seed";
import { fromRupees, inr, minsAgo, orderBalance, orderBill, orderPaid } from "@/lib/restaurant/money";
import type { MenuItem, Order, Tender } from "@/lib/restaurant/types";
import { UpiQr } from "@/components/furniture/UpiQr";
import { Badge, EmptyNote, PinModal, statusBadge } from "./shared";

type Variant = "Regular" | "Large" | "Mini";
const variantPrice = (item: MenuItem, v: Variant) =>
  v === "Large" ? Math.round((item.pricePaise * 3) / 2) : v === "Mini" ? Math.round((item.pricePaise * 4) / 5) : item.pricePaise;

export function BillSummary({ order }: { order: Order }) {
  const b = orderBill(order);
  const pair: Array<[string, string]> = [
    ["Subtotal", inr(b.gross)],
    ...(b.discount ? [["Discount " + order.discountPct + "%", "-" + inr(b.discount)] as [string, string]] : []),
    ...(b.service ? [["Service " + order.servicePct + "%", inr(b.service)] as [string, string]] : []),
    ["Taxable", inr(b.taxable)],
    ["CGST 2.5%", inr(b.cgst)],
    ["SGST 2.5%", inr(b.sgst)],
    ["Total", inr(b.total)],
    ["Paid", inr(orderPaid(order))],
    ["Balance due", inr(orderBalance(order))],
  ];
  return (
    <div>
      {pair.map(([k, v], i) => (
        <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "3px 0", fontWeight: i >= pair.length - 3 ? 800 : 400, borderTop: i === pair.length - 3 ? "1px solid #e3e8e4" : undefined }}>
          <span style={{ color: "#5b6b60" }}>{k}</span><span>{v}</span>
        </div>
      ))}
      <p style={{ fontSize: 11.5, color: "#718078", marginTop: 4 }}>GST {order.gstMode === "Inclusive" ? "included in menu prices" : "added exclusive"} · 5% split CGST/SGST</p>
    </div>
  );
}

export function PosView({ orderId, setOrderId, query, setQuery, goPrint }: {
  orderId: string | null; setOrderId: (id: string) => void; query: string; setQuery: (q: string) => void; goPrint: () => void;
}) {
  const r = useRestaurant();
  const { state, role } = r;
  const [cat, setCat] = useState("All");
  const [picking, setPicking] = useState<MenuItem | null>(null);
  const [variant, setVariant] = useState<Variant>("Regular");
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const [newType, setNewType] = useState<"Dine-In" | "Takeaway" | "Delivery">("Takeaway");
  const [newTable, setNewTable] = useState("");
  const [newCustomer, setNewCustomer] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newServer, setNewServer] = useState(SERVERS[0]);
  const [party, setParty] = useState("2");
  const [discInput, setDiscInput] = useState("");
  const [payTender, setPayTender] = useState<Tender>("UPI");
  const [payAmount, setPayAmount] = useState("");
  const [settleTender, setSettleTender] = useState<Tender>("UPI");
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingDisc, setPendingDisc] = useState<number | null>(null);

  const activeOrders = state.orders.filter((o) => o.status === "Running" || o.status === "Billing");
  const selected = state.orders.find((o) => o.id === orderId) ?? activeOrders[0] ?? null;
  const canBill = role === "Owner" || role === "Manager" || role === "Cashier";
  const freeTables = state.tables.filter((t) => t.status === "Free");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MENU.filter((m) => (cat === "All" || m.category === cat) && (!q || [m.name, m.code, m.station, m.category].join(" ").toLowerCase().includes(q)));
  }, [cat, query]);
  const newLines = selected ? selected.lines.filter((l) => l.status === "new").length : 0;

  const openPick = (m: MenuItem) => {
    if (!selected || (selected.status !== "Running" && selected.status !== "Billing")) { setMsg("Create or pick a running order first, then tap a dish."); return; }
    setPicking(m); setVariant("Regular"); setQty(1); setNote("");
  };
  const addToCart = () => {
    if (!picking || !selected) return;
    r.addLine(selected.id, picking.id, qty, variant, note.trim(), variantPrice(picking, variant));
    setMsg(`Added ${picking.name} (${variant}) x${qty} to ${selected.number}. Send KOT when ready.`);
    setPicking(null);
  };
  const createNew = () => {
    const tableId = newType === "Dine-In" ? (newTable || freeTables[0]?.id || null) : null;
    const o = r.createOrder(newType, tableId, newCustomer, newPhone, newServer);
    if (tableId) r.seatTable(tableId, Math.max(1, parseInt(party || "1", 10) || 1), o.id);
    setOrderId(o.id);
    setMsg(`Order ${o.number || "created"} open${tableId ? " on table " + tableId : ""}. Add dishes, then Send KOT.`);
    setNewCustomer(""); setNewPhone("");
  };
  const applyDiscount = () => {
    if (!selected) return;
    const pct = Math.min(50, Math.max(0, parseInt(discInput || "0", 10) || 0));
    if (pct > 10 && role !== "Owner") { setPendingDisc(pct); setPinOpen(true); return; }
    r.setDiscount(selected.id, pct); setMsg(`Discount set to ${pct}% on ${selected.number}.`);
  };
  const recordPay = () => {
    if (!selected || !canBill) return;
    const amt = fromRupees(payAmount || String(orderBalance(selected) / 100));
    if (!amt) { setMsg("Enter a payment amount above ₹0."); return; }
    r.recordPayment(selected.id, payTender, amt);
    setPayAmount(""); setMsg(`${payTender} payment of ${inr(amt)} recorded on ${selected.number}.`);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 390px", gap: 14, alignItems: "start" }} className="r-pos-grid">
      <div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10, alignItems: "center" }}>
          <div style={{ position: "relative", flex: "1 1 220px" }}>
            <Search size={15} style={{ position: "absolute", left: 9, top: 10, color: "#718078" }} />
            <input className="r-input" style={{ paddingLeft: 30 }} placeholder="Search dish, code or station…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          {["All", ...CATEGORIES].map((c) => (
            <button key={c} className={"r-chip" + (cat === c ? " active" : "")} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
        {msg ? <div className="r-card" style={{ padding: "9px 12px", marginBottom: 10, fontSize: 13, background: "#f0fdf4", borderColor: "#bbf7d0" }}>{msg}</div> : null}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(168px,1fr))", gap: 10 }}>
          {filtered.map((m) => (
            <button key={m.id} className="r-item" disabled={!m.available} onClick={() => openPick(m)}>
              <span style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 6 }}>
                <b style={{ fontSize: 13.5, lineHeight: 1.25 }}>{m.name}</b>
                <span title={m.veg ? "Veg" : "Non-veg"} style={{ width: 12, height: 12, border: `2px solid ${m.veg ? "#15803d" : "#b91c1c"}`, borderRadius: 3, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><span style={{ width: 5, height: 5, borderRadius: 99, background: m.veg ? "#15803d" : "#b91c1c" }} /></span>
              </span>
              <span style={{ display: "block", fontSize: 11.5, color: "#718078", marginTop: 3 }}>{m.desc}</span>
              <span style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 7 }}>
                <Badge text={m.station} bg="#f3f4f6" fg="#374151" />
                <Badge text={m.prepMins + " min"} bg="#fef3c7" fg="#92400e" />
                {m.popular ? <Badge text="Popular" bg="#fee2e2" fg="#991b1b" /> : null}
                {!m.available ? <Badge text="Out of stock" bg="#fee2e2" fg="#991b1b" /> : null}
              </span>
              <span style={{ display: "block", fontWeight: 800, marginTop: 8 }}>{inr(m.pricePaise)} <span style={{ fontWeight: 500, fontSize: 11, color: "#718078" }}>{m.code}{role === "Owner" ? " · cost " + inr(m.costPaise) : ""}</span></span>
            </button>
          ))}
        </div>
        {filtered.length === 0 ? <EmptyNote text="No dish matches that search in this category." /> : null}
      </div>

      <div style={{ display: "grid", gap: 12, position: "sticky", top: 12 }}>
        <div className="r-card" style={{ padding: 14 }}>
          <h3 style={{ fontWeight: 800, fontSize: 14, marginBottom: 8 }}>New order</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <select className="r-select" value={newType} onChange={(e) => setNewType(e.target.value as typeof newType)}>
              <option>Dine-In</option><option>Takeaway</option><option>Delivery</option>
            </select>
            <select className="r-select" value={newServer} onChange={(e) => setNewServer(e.target.value)}>
              {SERVERS.map((s) => <option key={s}>{s}</option>)}
            </select>
            {newType === "Dine-In" ? (
              <>
                <select className="r-select" value={newTable} onChange={(e) => setNewTable(e.target.value)}>
                  <option value="">Free table…</option>
                  {freeTables.map((t) => <option key={t.id} value={t.id}>{t.label} · {t.zone} · seats {t.capacity}</option>)}
                </select>
                <input className="r-input" type="number" min={1} value={party} onChange={(e) => setParty(e.target.value)} placeholder="Party size" />
              </>
            ) : null}
            <input className="r-input" style={{ gridColumn: "1 / -1" }} placeholder="Customer name (optional)" value={newCustomer} onChange={(e) => setNewCustomer(e.target.value)} />
            <input className="r-input" style={{ gridColumn: "1 / -1" }} placeholder="Phone (optional)" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
          </div>
          <button className="r-btn r-btn-dark" style={{ marginTop: 10, width: "100%", justifyContent: "center" }} onClick={createNew}>Create order</button>
        </div>

        <div className="r-card" style={{ padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <h3 style={{ fontWeight: 800, fontSize: 14 }}>Cart</h3>
            <select className="r-select" style={{ width: 170 }} value={selected?.id ?? ""} onChange={(e) => setOrderId(e.target.value)}>
              {activeOrders.length === 0 ? <option value="">No running order</option> : activeOrders.map((o) => <option key={o.id} value={o.id}>{o.number} · {o.tableId ?? o.type}</option>)}
            </select>
          </div>
          {!selected ? <p style={{ fontSize: 13, color: "#718078", marginTop: 8 }}>No running order. Create one above to start billing.</p> : (
            <>
              <p style={{ fontSize: 12.5, color: "#5b6b60", marginTop: 6 }}>{selected.number} · {selected.customer} · {selected.serverName} {statusBadge(selected.status)}</p>
              <div style={{ display: "grid", gap: 7, marginTop: 10, maxHeight: 300, overflowY: "auto" }}>
                {selected.lines.length === 0 ? <p style={{ fontSize: 13, color: "#718078" }}>Cart is empty — tap a dish on the left.</p> : selected.lines.map((l) => (
                  <div key={l.uid} style={{ display: "flex", justifyContent: "space-between", gap: 8, border: "1px solid #eef2ee", borderRadius: 10, padding: "8px 10px" }}>
                    <div style={{ minWidth: 0 }}>
                      <b style={{ fontSize: 13 }}>{l.name}</b> <span style={{ fontSize: 11.5, color: "#718078" }}>{l.variant}{l.delta ? " · REVISION" : ""}</span>
                      {l.note ? <div style={{ fontSize: 11.5, color: "#92600a" }}>“{l.note}”</div> : null}
                      <div style={{ marginTop: 3 }}>{statusBadge(l.status)}</div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 4, justifyContent: "flex-end" }}>
                        <button className="r-btn" style={{ padding: "2px 7px" }} aria-label="Decrease quantity" onClick={() => (l.qty <= 1 ? r.voidLine(selected.id, l.uid) : r.setLineQty(selected.id, l.uid, l.qty - 1))}><Minus size={12} /></button>
                        <b style={{ fontSize: 13, minWidth: 16, textAlign: "center" }}>{l.qty}</b>
                        <button className="r-btn" style={{ padding: "2px 7px" }} aria-label="Increase quantity" onClick={() => r.setLineQty(selected.id, l.uid, l.qty + 1)}><Plus size={12} /></button>
                        <button className="r-btn" style={{ padding: "2px 7px", color: "#b91c1c" }} aria-label="Void line" onClick={() => { r.voidLine(selected.id, l.uid); setMsg(`Voided ${l.name} from ${selected.number}.`); }}><Trash2 size={12} /></button>
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 4 }}>{inr(l.unitPaise * l.qty)}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 12 }}>
                <div>
                  <label style={{ fontSize: 11.5, color: "#718078" }}>Discount %</label>
                  <div style={{ display: "flex", gap: 5 }}><input className="r-input" type="number" min={0} max={50} placeholder={String(selected.discountPct)} value={discInput} onChange={(e) => setDiscInput(e.target.value)} /><button className="r-btn" onClick={applyDiscount}>Apply</button></div>
                  <p style={{ fontSize: 10.5, color: "#718078", marginTop: 3 }}>&gt;10% needs manager PIN</p>
                </div>
                <div>
                  <label style={{ fontSize: 11.5, color: "#718078" }}>Service %</label>
                  <select className="r-select" value={selected.servicePct} onChange={(e) => r.setService(selected.id, Number(e.target.value))}>
                    <option value={0}>0%</option><option value={5}>5%</option><option value={10}>10%</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11.5, color: "#718078" }}>GST mode</label>
                  <select className="r-select" value={selected.gstMode} onChange={(e) => r.setGstMode(selected.id, e.target.value as Order["gstMode"])}>
                    <option>Inclusive</option><option>Exclusive</option>
                  </select>
                </div>
              </div>
              <div style={{ marginTop: 10 }}><BillSummary order={selected} /></div>
              {orderBalance(selected) > 0 && selected.status !== "Settled" ? (
                <div style={{ display: "flex", justifyContent: "center", marginTop: 10 }}>
                  <UpiQr text={`upi://pay?pa=${RESTAURANT.upiId}&pn=${encodeURIComponent(RESTAURANT.name)}&am=${(orderBalance(selected) / 100).toFixed(2)}&cu=INR&tn=${selected.number}`} size={118} label="Demo QR preview — not a real payment QR" />
                </div>
              ) : null}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                <button className="r-btn r-btn-primary" disabled={newLines === 0} onClick={() => { r.sendKOT(selected.id); setMsg(`KOT sent for ${selected.number} — kitchen board updated.`); }}><Send size={14} /> Send KOT{newLines ? ` (${newLines})` : ""}</button>
                <button className="r-btn" onClick={() => { r.requestBill(selected.id); setMsg(`${selected.number} moved to Billing and bill slip queued.`); }}><ReceiptText size={14} /> Request bill</button>
                <button className="r-btn" onClick={() => { r.addPrintJob("Bill · 80mm thermal", selected.number); goPrint(); }}><ReceiptText size={14} /> Print bill</button>
              </div>
              <div style={{ borderTop: "1px solid #eef2ee", marginTop: 12, paddingTop: 12 }}>
                <b style={{ fontSize: 13 }}>Record payment</b>
                {!canBill ? <p style={{ fontSize: 12, color: "#92600a", marginTop: 4 }}>Waiters take orders and send KOTs — billing needs Cashier, Manager or Owner.</p> : (
                  <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                    <select className="r-select" style={{ width: 105 }} value={payTender} onChange={(e) => setPayTender(e.target.value as Tender)}><option>UPI</option><option>Cash</option><option>Card</option></select>
                    <input className="r-input" style={{ width: 110 }} inputMode="decimal" placeholder={String(orderBalance(selected) / 100)} value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
                    <button className="r-btn" onClick={recordPay}>Record</button>
                    <select className="r-select" style={{ width: 100 }} value={settleTender} onChange={(e) => setSettleTender(e.target.value as Tender)}><option>UPI</option><option>Cash</option><option>Card</option></select>
                    <button className="r-btn r-btn-green" disabled={orderBalance(selected) <= 0} onClick={() => { r.settle(selected.id, settleTender); setMsg(`${selected.number} settled. Table marked for cleaning.`); }}>Settle bill</button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {picking ? (
        <div className="r-modal">
          <div className="r-overlay" onClick={() => setPicking(null)} />
          <div className="r-modalbox">
            <button className="r-btn" style={{ position: "absolute", top: 10, right: 10, padding: "4px 8px" }} onClick={() => setPicking(null)} aria-label="Close"><X size={15} /></button>
            <h3 style={{ fontWeight: 800, fontSize: 17 }}>{picking.name}</h3>
            <p style={{ fontSize: 12.5, color: "#5b6b60", marginTop: 2 }}>{picking.code} · {picking.station} · {picking.prepMins} min · {picking.desc}</p>
            <label style={{ display: "block", fontSize: 12, color: "#718078", marginTop: 14 }}>Size</label>
            <select className="r-select" value={variant} onChange={(e) => setVariant(e.target.value as Variant)}>
              {(["Regular", "Large", "Mini"] as Variant[]).map((v) => <option key={v} value={v}>{v} — {inr(variantPrice(picking, v))}</option>)}
            </select>
            <label style={{ display: "block", fontSize: 12, color: "#718078", marginTop: 12 }}>Kitchen note</label>
            <input className="r-input" placeholder="e.g. less spicy, no onion…" value={note} onChange={(e) => setNote(e.target.value)} />
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button className="r-btn" aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={14} /></button>
                <b>{qty}</b>
                <button className="r-btn" aria-label="Increase quantity" onClick={() => setQty(qty + 1)}><Plus size={14} /></button>
              </div>
              <b>{inr(variantPrice(picking, variant) * qty)}</b>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <button className="r-btn r-btn-primary" style={{ flex: 1, justifyContent: "center" }} onClick={addToCart}>Add to cart</button>
              <button className="r-btn" onClick={() => setPicking(null)}>Cancel</button>
            </div>
          </div>
        </div>
      ) : null}
      <PinModal open={pinOpen} title={`Discount above 10% on ${selected?.number ?? "this bill"} needs a manager.`} onClose={() => setPinOpen(false)} onOk={() => { if (pendingDisc !== null && selected) { r.setDiscount(selected.id, pendingDisc); setMsg(`Discount ${pendingDisc}% applied to ${selected.number} after PIN.`); } setPendingDisc(null); }} />
    </div>
  );
}

export function TablesView({ goPos }: { goPos: (orderId: string) => void }) {
  const r = useRestaurant();
  const { state } = r;
  const [selId, setSelId] = useState<string | null>(null);
  const [party, setParty] = useState("2");
  const [server, setServer] = useState(SERVERS[0]);
  const [reserveText, setReserveText] = useState("");
  const [msg, setMsg] = useState("");
  const table = state.tables.find((t) => t.id === selId) ?? null;
  const zones = [...new Set(state.tables.map((t) => t.zone))];
  const orderOf = (id: string | null) => state.orders.find((o) => o.id === id) ?? null;

  const seat = () => {
    if (!table) return;
    const o = r.createOrder("Dine-In", table.id, `${table.label} guests`, "", server);
    r.seatTable(table.id, Math.max(1, parseInt(party || "1", 10) || 1), o.id);
    setSelId(null); goPos(o.id);
  };

  return (
    <div>
      {msg ? <div className="r-card" style={{ padding: "9px 12px", marginBottom: 10, fontSize: 13, background: "#f0fdf4", borderColor: "#bbf7d0" }}>{msg}</div> : null}
      {zones.map((zone) => (
        <div key={zone} style={{ marginBottom: 18 }}>
          <h3 style={{ fontWeight: 800, fontSize: 14, marginBottom: 9 }}>{zone}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 10 }}>
            {state.tables.filter((t) => t.zone === zone).map((t) => {
              const o = orderOf(t.orderId);
              const bg = t.status === "Occupied" ? "#fffbeb" : t.status === "Billing" ? "#fef2f2" : t.status === "Reserved" ? "#eef2ff" : t.status === "Cleaning" ? "#f3f4f6" : "#f0fdf4";
              return (
                <button key={t.id} className="r-item" style={{ background: bg, minHeight: 118 }} onClick={() => { setSelId(t.id); setReserveText(t.reservedFor || ""); setParty("2"); }}>
                  <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><b style={{ fontSize: 18 }}>{t.label}</b>{statusBadge(t.status)}</span>
                  <span style={{ display: "block", fontSize: 12, color: "#5b6b60", marginTop: 6 }}>Seats {t.capacity}{t.partySize ? ` · party of ${t.partySize}` : ""}</span>
                  <span style={{ display: "block", fontSize: 12, color: "#5b6b60" }}>{o ? `${o.number} · ${inr(orderBalance(o))} due` : t.reservedFor || "Tap to seat or reserve"}</span>
                  {t.seatedAt ? <span style={{ display: "block", fontSize: 11, color: "#718078", marginTop: 4 }}>Seated {minsAgo(t.seatedAt)} min ago</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {table ? (
        <>
          <div className="r-overlay" onClick={() => setSelId(null)} />
          <aside className="r-drawer" style={{ padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
              <div><h3 style={{ fontWeight: 800, fontSize: 19 }}>Table {table.label}</h3><p style={{ fontSize: 12.5, color: "#718078" }}>{table.zone} · seats {table.capacity}</p></div>
              <button className="r-btn" style={{ padding: "4px 8px" }} onClick={() => setSelId(null)} aria-label="Close"><X size={15} /></button>
            </div>
            <div style={{ marginTop: 10 }}>{statusBadge(table.status)}</div>
            {(() => { const o = orderOf(table.orderId); return o ? (
              <div className="r-card" style={{ padding: 13, marginTop: 14 }}>
                <b style={{ fontSize: 14 }}>{o.number}</b> <span style={{ fontSize: 12.5, color: "#5b6b60" }}>· {o.customer} · {o.lines.reduce((s, l) => s + l.qty, 0)} items</span>
                <div style={{ marginTop: 8 }}><BillSummary order={o} /></div>
                <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                  <button className="r-btn r-btn-primary" onClick={() => { setSelId(null); goPos(o.id); }}><ChefHat size={14} /> Open in POS</button>
                  <button className="r-btn" onClick={() => { r.requestBill(o.id); setMsg(`${o.number} moved to Billing.`); }}>Request bill</button>
                </div>
              </div>
            ) : null; })()}
            {table.reservedFor ? <div className="r-card" style={{ padding: 12, marginTop: 12, fontSize: 13 }}>Reservation: <b>{table.reservedFor}</b></div> : null}
            {table.status === "Cleaning" ? (
              <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
                <p style={{ fontSize: 13, color: "#5b6b60" }}>Table is being cleaned after the last bill.</p>
                <button className="r-btn r-btn-green" onClick={() => { r.freeTable(table.id, "Free"); setMsg(`Table ${table.label} is ready again.`); setSelId(null); }}>Mark table ready</button>
              </div>
            ) : null}
            {table.status === "Free" || table.status === "Reserved" ? (
              <div style={{ marginTop: 16, display: "grid", gap: 8 }}>
                <b style={{ fontSize: 13.5 }}>Seat guests</b>
                <input className="r-input" type="number" min={1} placeholder="Party size" value={party} onChange={(e) => setParty(e.target.value)} />
                <select className="r-select" value={server} onChange={(e) => setServer(e.target.value)}>{SERVERS.map((s) => <option key={s}>{s}</option>)}</select>
                <button className="r-btn r-btn-primary" onClick={seat}>Seat &amp; open order in POS</button>
                {table.status === "Reserved" ? <button className="r-btn" onClick={() => { r.freeTable(table.id, "Free"); setMsg(`Reservation on ${table.label} cleared.`); setSelId(null); }}>Clear reservation</button> : null}
              </div>
            ) : null}
            {table.status !== "Occupied" && table.status !== "Billing" ? (
              <div style={{ marginTop: 16, display: "grid", gap: 8 }}>
                <b style={{ fontSize: 13.5 }}>Reserve this table</b>
                <input className="r-input" placeholder="e.g. 7:30 PM · Priya S. · 4 guests" value={reserveText} onChange={(e) => setReserveText(e.target.value)} />
                <button className="r-btn" onClick={() => { if (!reserveText.trim()) { setMsg("Type a reservation note first."); return; } r.reserveTable(table.id, reserveText.trim()); setMsg(`${table.label} reserved: ${reserveText.trim()}`); setSelId(null); }}>Reserve table</button>
              </div>
            ) : (
              <div style={{ marginTop: 16 }}>
                <button className="r-btn" style={{ color: "#b91c1c" }} onClick={() => { r.freeTable(table.id, "Free"); setMsg(`Table ${table.label} freed without settling its bill.`); setSelId(null); }}>Free table without settling</button>
              </div>
            )}
          </aside>
        </>
      ) : null}
    </div>
  );
}
