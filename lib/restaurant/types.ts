export type Role = "Owner" | "Manager" | "Cashier" | "Waiter";
export type LineStatus = "new" | "preparing" | "ready" | "served";
export type OrderType = "Dine-In" | "Takeaway" | "Delivery";
export type OrderStatus = "Running" | "Billing" | "Settled" | "Cancelled";
export type TableStatus = "Free" | "Occupied" | "Billing" | "Reserved" | "Cleaning";
export type Tender = "Cash" | "UPI" | "Card";

export interface MenuItem {
  id: string;
  name: string;
  code: string;
  category: string;
  pricePaise: number;
  costPaise: number;
  veg: boolean;
  station: string;
  prepMins: number;
  available: boolean;
  popular?: boolean;
  desc: string;
}

export interface OrderLine {
  uid: string;
  itemId: string;
  name: string;
  variant: string;
  unitPaise: number;
  qty: number;
  note: string;
  station: string;
  status: LineStatus;
  sentAt: number | null;
  delta: boolean;
}

export interface Payment {
  id: string;
  tender: Tender;
  amountPaise: number;
  at: number;
  by: string;
}

export interface Order {
  id: string;
  number: string;
  type: OrderType;
  tableId: string | null;
  customer: string;
  phone: string;
  lines: OrderLine[];
  discountPct: number;
  servicePct: number;
  gstMode: "Inclusive" | "Exclusive";
  status: OrderStatus;
  createdAt: number;
  kotSentAt: number | null;
  payments: Payment[];
  settledAt: number | null;
  serverName: string;
}

export interface Table {
  id: string;
  label: string;
  zone: string;
  capacity: number;
  status: TableStatus;
  orderId: string | null;
  partySize: number;
  seatedAt: number | null;
  reservedFor: string;
}

export interface PrintJob {
  id: string;
  kind: string;
  ref: string;
  state: "Queued" | "Printed" | "Failed";
  copies: number;
  at: number;
}

export interface AuditEntry {
  id: string;
  at: number;
  actor: string;
  action: string;
  detail: string;
}

export interface RestState {
  orders: Order[];
  tables: Table[];
  printJobs: PrintJob[];
  audit: AuditEntry[];
  seq: number;
}
