export type Role = "Owner" | "Store Manager" | "Sales Executive" | "Dispatch / Karigar";
export type OrderStatus =
  | "Quote"
  | "Advance Booked"
  | "In Production"
  | "Ready in Godown"
  | "Out for Delivery"
  | "Delivered & Paid"
  | "Overdue Balance"
  | "Cancelled";
export type JobStage = "Cutting" | "Carpentry / Assembly" | "Upholstery / Polish" | "Quality Check" | "Ready";
export type DeliveryStage = "Unscheduled" | "Tomorrow" | "Out for Delivery" | "Delivered & Installed";
export type PayMethod = "Cash" | "UPI" | "Card" | "Bank Transfer" | "In-House EMI";

export interface StockSplit { display: number; godown: number; reserved: number; production: number; reorder: number; slow?: boolean }
export interface CatalogItem {
  sku: string; name: string; category: string; hsn: string; barcode: string;
  costPaise: number; mrpPaise: number; warranty: string; leadDays: number;
  roomTag: string; variants: { size: string[]; finish: string[]; fabric: string[] };
  stock: StockSplit; cartons?: string;
}
export interface Bundle { id: string; name: string; pricePaise: number; includes: string[]; cartons: string; mrpPaise: number }
export interface Executive { id: string; name: string; initials: string; commissionPct: number }
export interface Customer { id: string; name: string; phone: string; kind: "B2C" | "B2B"; gstin?: string; creditLimitPaise?: number; city: string }
export interface OrderLine { sku: string; name: string; variant: string; details: string; qty: number; unitPaise: number; discountPct: number; cartons?: string }
export interface Payment { id: string; dateLabel: string; method: PayMethod; amountPaise: number; note: string }
export interface Milestone { label: string; pct: number; dueLabel: string; done: boolean }
export interface Order {
  id: string; billNo: string; customerId: string; status: OrderStatus;
  lines: OrderLine[]; gstMode: "Inclusive" | "Exclusive"; b2b: boolean;
  executiveId: string; payments: Payment[]; milestones: Milestone[];
  createdLabel: string; ageDays: number; expiresLabel?: string;
  jobStage?: JobStage; jobStalled?: boolean; deltaSlip?: string;
  deliveryStage?: DeliveryStage; vehicle?: string; driver?: string; crew?: string; cartons?: string; arrivalWindow?: string;
  invoiceGenerated?: boolean; changeRequest?: string; cancelReason?: string; retainedFeePaise?: number;
  fabric?: string; dimensions?: string;
}
export interface DemoAlert { id: string; level: "Critical" | "Warning" | "Info"; title: string; detail: string; recordType: "order" | "item" | "job" | "print"; recordId: string; state: "active" | "acknowledged" | "snoozed" | "resolved" }
export interface PrintJob { id: string; orderId: string; template: string; state: "Printed" | "Failed" | "Queued"; duplicate?: boolean; timeLabel: string }
export interface AuditEntry { id: string; timeLabel: string; actor: string; action: string; detail: string }
export interface Bay { id: string; zone: string; label: string; sku: string; status: string; customerName?: string; orderId?: string; clearance?: boolean }
export interface DemoState {
  items: CatalogItem[]; bundles: Bundle[]; executives: Executive[]; customers: Customer[];
  orders: Order[]; alerts: DemoAlert[]; printQueue: PrintJob[]; audit: AuditEntry[]; bays: Bay[];
  role: Role; online: boolean; pendingSync: number; seq: number;
}
export interface CartLine { key: string; sku: string; name: string; variant: string; details: string; qty: number; unitPaise: number; discountPct: number; deliveryFeePaise: number; warranty: string; leadDays: number; cartons?: string }
