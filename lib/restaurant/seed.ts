import type { MenuItem, Order, OrderLine, PrintJob, RestState, Table } from "./types";

const rs = (n: number) => n * 100;
const now = Date.now();
const min = (n: number) => now - n * 60000;

export const RESTAURANT = {
  name: "Spice Route Kitchen",
  tagline: "Multi-cuisine dine-in · takeaway · delivery",
  gstin: "29ABCDE1234F1Z5",
  fssai: "11225999000147",
  address: "14, MG Road, Bengaluru 560001",
  phone: "+91 80 4155 2200",
  upiId: "spiceroute@okhdfcbank",
};

export const CATEGORIES = ["Starters", "Mains", "Breads & Rice", "Chinese", "Beverages", "Desserts"];

export const MENU: MenuItem[] = [
  { id: "m1", name: "Paneer Tikka Angara", code: "ST-01", category: "Starters", pricePaise: rs(299), costPaise: rs(132), veg: true, station: "Tandoor", prepMins: 12, available: true, popular: true, desc: "Charred cottage cheese, smoked spices" },
  { id: "m2", name: "Chicken 65", code: "ST-02", category: "Starters", pricePaise: rs(279), costPaise: rs(118), veg: false, station: "Fryer", prepMins: 10, available: true, popular: true, desc: "Curry-leaf tossed, lemon squeeze" },
  { id: "m3", name: "Crispy Corn Salt & Pepper", code: "ST-03", category: "Starters", pricePaise: rs(219), costPaise: rs(74), veg: true, station: "Fryer", prepMins: 8, available: true, desc: "Golden kernels, cracked pepper" },
  { id: "m4", name: "Butter Chicken", code: "MN-01", category: "Mains", pricePaise: rs(349), costPaise: rs(151), veg: false, station: "Main", prepMins: 16, available: true, popular: true, desc: "Tomato-makhani, kasuri methi" },
  { id: "m5", name: "Dal Makhani", code: "MN-02", category: "Mains", pricePaise: rs(249), costPaise: rs(88), veg: true, station: "Main", prepMins: 14, available: true, desc: "Overnight black dal, white butter" },
  { id: "m6", name: "Masala Dosa", code: "MN-03", category: "Mains", pricePaise: rs(179), costPaise: rs(61), veg: true, station: "Main", prepMins: 9, available: true, desc: "Crisp dosa, spiced potato, chutney & sambar" },
  { id: "m7", name: "Mutton Rogan Josh", code: "MN-04", category: "Mains", pricePaise: rs(449), costPaise: rs(213), veg: false, station: "Main", prepMins: 18, available: true, desc: "Kashmiri chilli gravy, tender mutton" },
  { id: "m8", name: "Butter Naan", code: "BR-01", category: "Breads & Rice", pricePaise: rs(69), costPaise: rs(24), veg: true, station: "Tandoor", prepMins: 5, available: true, desc: "Tandoor-baked, butter brush" },
  { id: "m9", name: "Jeera Rice", code: "BR-02", category: "Breads & Rice", pricePaise: rs(169), costPaise: rs(58), veg: true, station: "Main", prepMins: 7, available: true, desc: "Basmati, ghee-tempered jeera" },
  { id: "m10", name: "Hakka Noodles Veg", code: "CH-01", category: "Chinese", pricePaise: rs(229), costPaise: rs(79), veg: true, station: "Chinese", prepMins: 11, available: true, desc: "Wok-tossed, burnt garlic" },
  { id: "m11", name: "Gobi Manchurian", code: "CH-02", category: "Chinese", pricePaise: rs(209), costPaise: rs(71), veg: true, station: "Chinese", prepMins: 10, available: false, desc: "Currently out of stock" },
  { id: "m12", name: "Cold Coffee", code: "BV-01", category: "Beverages", pricePaise: rs(149), costPaise: rs(52), veg: true, station: "Bar", prepMins: 4, available: true, desc: "Blended with vanilla scoop" },
  { id: "m13", name: "Fresh Lime Soda", code: "BV-02", category: "Beverages", pricePaise: rs(99), costPaise: rs(28), veg: true, station: "Bar", prepMins: 3, available: true, desc: "Sweet / salted / masala" },
  { id: "m14", name: "Gulab Jamun (2 pc)", code: "DS-01", category: "Desserts", pricePaise: rs(129), costPaise: rs(41), veg: true, station: "Dessert", prepMins: 4, available: true, desc: "Warm, rabri drizzle" },
];

export const SERVERS = ["Aarav", "Meera", "Kabir"];
export const itemById = (id: string) => MENU.find((m) => m.id === id) ?? MENU[0];

let uidN = 100;
const line = (itemId: string, qty: number, status: OrderLine["status"], sentMinAgo: number | null, note = "", delta = false, variant = "Regular"): OrderLine => {
  const m = itemById(itemId);
  return { uid: `l${++uidN}`, itemId, name: m.name, variant, unitPaise: m.pricePaise, qty, note, station: m.station, status, sentAt: sentMinAgo === null ? null : min(sentMinAgo), delta };
};

export function seedState(): RestState {
  const tables: Table[] = [
    { id: "T1", label: "T1", zone: "Main Hall", capacity: 4, status: "Occupied", orderId: "o1", partySize: 4, seatedAt: min(38), reservedFor: "" },
    { id: "T2", label: "T2", zone: "Main Hall", capacity: 2, status: "Free", orderId: null, partySize: 0, seatedAt: null, reservedFor: "" },
    { id: "T3", label: "T3", zone: "Main Hall", capacity: 6, status: "Occupied", orderId: "o2", partySize: 6, seatedAt: min(52), reservedFor: "" },
    { id: "T4", label: "T4", zone: "Main Hall", capacity: 4, status: "Billing", orderId: "o3", partySize: 2, seatedAt: min(71), reservedFor: "" },
    { id: "T5", label: "T5", zone: "Main Hall", capacity: 4, status: "Reserved", orderId: null, partySize: 0, seatedAt: null, reservedFor: "7:30 PM · Priya S. · 4 guests" },
    { id: "T6", label: "T6", zone: "Main Hall", capacity: 2, status: "Cleaning", orderId: null, partySize: 0, seatedAt: null, reservedFor: "" },
    { id: "P1", label: "P1", zone: "Patio", capacity: 4, status: "Free", orderId: null, partySize: 0, seatedAt: null, reservedFor: "" },
    { id: "P2", label: "P2", zone: "Patio", capacity: 2, status: "Occupied", orderId: "o4", partySize: 2, seatedAt: min(24), reservedFor: "" },
    { id: "V1", label: "V1", zone: "Family VIP", capacity: 8, status: "Free", orderId: null, partySize: 0, seatedAt: null, reservedFor: "" },
    { id: "V2", label: "V2", zone: "Family VIP", capacity: 6, status: "Reserved", orderId: null, partySize: 0, seatedAt: null, reservedFor: "8:00 PM · Office dinner · 6 guests" },
  ];

  const orders: Order[] = [
    {
      id: "o1", number: "SR-1041", type: "Dine-In", tableId: "T1", customer: "Rahul Verma", phone: "98XXXXX210",
      lines: [line("m1", 1, "preparing", 12), line("m8", 2, "ready", 9), line("m4", 1, "preparing", 12, "Less spicy"), line("m12", 2, "served", 20)],
      discountPct: 0, servicePct: 5, gstMode: "Inclusive", status: "Running", createdAt: min(38), kotSentAt: min(12), payments: [], settledAt: null, serverName: "Aarav",
    },
    {
      id: "o2", number: "SR-1042", type: "Dine-In", tableId: "T3", customer: "Family of 6", phone: "—",
      lines: [line("m2", 2, "ready", 18), line("m5", 1, "new", 2, "No cream on top"), line("m7", 1, "new", 2), line("m9", 3, "new", 2), line("m14", 2, "new", 2)],
      discountPct: 10, servicePct: 5, gstMode: "Inclusive", status: "Running", createdAt: min(52), kotSentAt: min(18), payments: [], settledAt: null, serverName: "Meera",
    },
    {
      id: "o3", number: "SR-1043", type: "Dine-In", tableId: "T4", customer: "Ananya Rao", phone: "97XXXXX844",
      lines: [line("m6", 1, "served", 65), line("m13", 1, "served", 65), line("m3", 1, "served", 60)],
      discountPct: 0, servicePct: 5, gstMode: "Inclusive", status: "Billing", createdAt: min(71), kotSentAt: min(65), payments: [{ id: "p1", tender: "UPI", amountPaise: rs(100), at: min(10), by: "Cashier" }], settledAt: null, serverName: "Kabir",
    },
    {
      id: "o4", number: "SR-1044", type: "Dine-In", tableId: "P2", customer: "Sneha & Karthik", phone: "n/a",
      lines: [line("m10", 1, "preparing", 6), line("m12", 1, "ready", 5)],
      discountPct: 0, servicePct: 0, gstMode: "Inclusive", status: "Running", createdAt: min(24), kotSentAt: min(6), payments: [], settledAt: null, serverName: "Aarav",
    },
    {
      id: "o5", number: "SR-1045", type: "Takeaway", tableId: null, customer: "Walk-in · Priya", phone: "90XXXXX117",
      lines: [line("m4", 1, "ready", 22), line("m8", 4, "ready", 22), line("m14", 1, "ready", 22)],
      discountPct: 0, servicePct: 0, gstMode: "Inclusive", status: "Running", createdAt: min(31), kotSentAt: min(22), payments: [], settledAt: null, serverName: "Meera",
    },
    {
      id: "o6", number: "SR-1040", type: "Takeaway", tableId: null, customer: "Office lunch · bulk", phone: "88XXXXX402",
      lines: [line("m5", 4, "served", 140), line("m9", 4, "served", 140), line("m8", 8, "served", 140)],
      discountPct: 0, servicePct: 0, gstMode: "Exclusive", status: "Settled", createdAt: min(150), kotSentAt: min(140),
      payments: [{ id: "p2", tender: "Card", amountPaise: rs(2486), at: min(95), by: "Cashier" }], settledAt: min(95), serverName: "Kabir",
    },
  ];

  const printJobs: PrintJob[] = [
    { id: "j1", kind: "KOT slip · Tandoor", ref: "SR-1041", state: "Printed", copies: 1, at: min(12) },
    { id: "j2", kind: "Bill · 80mm thermal", ref: "SR-1040", state: "Printed", copies: 1, at: min(95) },
    { id: "j3", kind: "KOT slip · Chinese", ref: "SR-1044", state: "Failed", copies: 0, at: min(6) },
  ];

  return { orders, tables, printJobs, audit: [{ id: "a1", at: min(95), actor: "Cashier", action: "Settle", detail: "SR-1040 settled by Card" }], seq: 1047 };
}
