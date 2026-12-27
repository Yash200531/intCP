import type { DemoState } from "./types";

const R = (n: number) => n * 100; // rupees -> paise for seed readability

export function seedState(): DemoState {
  return {
    role: "Owner",
    online: true,
    pendingSync: 0,
    seq: 1048,
    items: [
      { sku: "OL-SOF-301", name: "Aurelia 3-Seater Velvet Sofa", category: "Sofas", hsn: "9401", barcode: "890100301", costPaise: R(38500), mrpPaise: R(68999), warranty: "5 years frame · 2 years fabric", leadDays: 14, roomTag: "Living", variants: { size: ["3-Seater 210cm", "2-Seater 160cm", "L-Shape 260cm"], finish: ["Teak Legs", "Walnut Legs"], fabric: ["Emerald Velvet", "Ivory Bouclé", "Charcoal Linen"] }, stock: { display: 1, godown: 2, reserved: 0, production: 1, reorder: 2 }, cartons: "2 Cartons" },
      { sku: "OL-SOF-302", name: "Nordic 2-Seater Fabric Sofa", category: "Sofas", hsn: "9401", barcode: "890100302", costPaise: R(22400), mrpPaise: R(42999), warranty: "3 years", leadDays: 7, roomTag: "Living", variants: { size: ["2-Seater"], finish: ["Oak Legs"], fabric: ["Beige Linen", "Slate Grey"] }, stock: { display: 2, godown: 5, reserved: 1, production: 0, reorder: 2 }, cartons: "1 Carton" },
      { sku: "OL-BED-201", name: "Teak Queen Bed with Storage", category: "Beds", hsn: "9403", barcode: "890100201", costPaise: R(31200), mrpPaise: R(58999), warranty: "7 years frame", leadDays: 10, roomTag: "Bedroom", variants: { size: ["Queen 60×84", "King 72×84"], finish: ["Natural Teak", "Walnut Stain"], fabric: ["—"] }, stock: { display: 1, godown: 3, reserved: 1, production: 0, reorder: 2 }, cartons: "3 Cartons" },
      { sku: "OL-BED-202", name: "Upolstered King Bed — Hudson", category: "Beds", hsn: "9403", barcode: "890100202", costPaise: R(35800), mrpPaise: R(64999), warranty: "5 years", leadDays: 12, roomTag: "Bedroom", variants: { size: ["King"], finish: ["Ivory Bouclé Headboard"], fabric: ["Ivory Bouclé", "Mushroom Velvet"] }, stock: { display: 1, godown: 1, reserved: 0, production: 2, reorder: 1 }, cartons: "3 Cartons" },
      { sku: "OL-DIN-401", name: "Teak 6-Seater Dining Set", category: "Dining", hsn: "9403", barcode: "890100401", costPaise: R(28900), mrpPaise: R(54999), warranty: "5 years", leadDays: 9, roomTag: "Dining", variants: { size: ["6-Seater"], finish: ["Natural Teak", "Honey Stain"], fabric: ["Cane Back", "Upholstered"] }, stock: { display: 1, godown: 0, reserved: 1, production: 0, reorder: 3 }, cartons: "4 Cartons" },
      { sku: "OL-DIN-402", name: "Marble-Top 4-Seater Dining", category: "Dining", hsn: "9403", barcode: "890100402", costPaise: R(24500), mrpPaise: R(45999), warranty: "3 years", leadDays: 8, roomTag: "Dining", variants: { size: ["4-Seater"], finish: ["Italian Marble"], fabric: ["Velvet Seats"] }, stock: { display: 1, godown: 4, reserved: 0, production: 0, reorder: 2 }, cartons: "3 Cartons" },
      { sku: "OL-WARD-501", name: "3-Door Wardrobe with Mirror", category: "Wardrobes", hsn: "9403", barcode: "890100501", costPaise: R(27100), mrpPaise: R(51999), warranty: "5 years", leadDays: 11, roomTag: "Bedroom", variants: { size: ["3-Door 6ft"], finish: ["Teak", "Walnut"], fabric: ["—"] }, stock: { display: 1, godown: 2, reserved: 0, production: 1, reorder: 2 }, cartons: "2 Cartons" },
      { sku: "OL-WARD-502", name: "Sliding Wardrobe — 6ft Matte", category: "Wardrobes", hsn: "9403", barcode: "890100502", costPaise: R(33800), mrpPaise: R(62999), warranty: "5 years", leadDays: 13, roomTag: "Bedroom", variants: { size: ["6ft Sliding"], finish: ["Matte White", "Oak"], fabric: ["—"] }, stock: { display: 0, godown: 1, reserved: 0, production: 0, reorder: 1, slow: true }, cartons: "2 Cartons" },
      { sku: "OL-OFF-601", name: "Ergonomic Work Chair — Forma", category: "Office", hsn: "9401", barcode: "890100601", costPaise: R(9800), mrpPaise: R(18999), warranty: "2 years", leadDays: 3, roomTag: "Office", variants: { size: ["High-Back"], finish: ["Black Mesh"], fabric: ["Mesh", "Fabric"] }, stock: { display: 3, godown: 12, reserved: 0, production: 0, reorder: 5 }, cartons: "1 Carton" },
      { sku: "OL-OFF-602", name: "Standing Desk 120×60", category: "Office", hsn: "9403", barcode: "890100602", costPaise: R(16400), mrpPaise: R(31999), warranty: "3 years motor · 5 frame", leadDays: 6, roomTag: "Office", variants: { size: ["120×60", "140×70"], finish: ["Oak Top", "Walnut Top"], fabric: ["—"] }, stock: { display: 1, godown: 6, reserved: 1, production: 0, reorder: 3 }, cartons: "2 Cartons" },
      { sku: "OL-DEC-701", name: "Arc Floor Lamp — Brass", category: "Decor", hsn: "9405", barcode: "890100701", costPaise: R(4200), mrpPaise: R(8999), warranty: "1 year", leadDays: 2, roomTag: "Living", variants: { size: ["Standard"], finish: ["Brushed Brass"], fabric: ["Linen Shade"] }, stock: { display: 4, godown: 9, reserved: 0, production: 0, reorder: 4 }, cartons: "1 Carton" },
      { sku: "OL-DEC-702", name: "Handloom Wool Rug 8×10", category: "Decor", hsn: "5701", barcode: "890100702", costPaise: R(7600), mrpPaise: R(14999), warranty: "2 years", leadDays: 5, roomTag: "Living", variants: { size: ["8×10", "6×9"], finish: ["Ivory", "Terracotta"], fabric: ["New-Zealand Wool"] }, stock: { display: 2, godown: 0, reserved: 0, production: 0, reorder: 4, slow: true }, cartons: "1 Carton" },
    ],
    bundles: [
      { id: "BND-ROYAL", name: "Royal 3+1+1 Sofa Set", pricePaise: R(89999), mrpPaise: R(124997), includes: ["Aurelia 3-Seater Velvet Sofa ×1", "Nordic 2-Seater Fabric Sofa ×1", "Nordic 1-Seater Chair ×1"], cartons: "4 Cartons · C1 Sofa frames, C2 Cushions, C3 Accent chair, C4 Legs & hardware" },
      { id: "BND-TEAK", name: "Teak Queen Bedroom Combo", pricePaise: R(104999), mrpPaise: R(138997), includes: ["Teak Queen Bed with Storage ×1", "3-Door Wardrobe with Mirror ×1", "Arc Floor Lamp ×1"], cartons: "6 Cartons · C1–C2 Bed frame, C3 Wardrobe, C4 Mattress base, C5 Lamp, C6 Hardware" },
    ],
    executives: [
      { id: "EX-1", name: "Priya Nair", initials: "PN", commissionPct: 2 },
      { id: "EX-2", name: "Rohan Kapoor", initials: "RK", commissionPct: 2 },
      { id: "EX-3", name: "Sneha Pillai", initials: "SP", commissionPct: 1.5 },
    ],
    customers: [
      { id: "CU-1", name: "Priya Sharma", phone: "9811042208", kind: "B2C", city: "New Delhi" },
      { id: "CU-2", name: "Ravi Verma", phone: "9899054312", kind: "B2C", city: "Gurugram" },
      { id: "CU-3", name: "Anjali Gupta", phone: "9818672014", kind: "B2C", city: "Noida" },
      { id: "CU-4", name: "Studio Arna Interiors", phone: "9811099887", kind: "B2B", gstin: "07AAKCS4821F1Z5", creditLimitPaise: R(500000), city: "New Delhi" },
      { id: "CU-5", name: "Kabir Shah", phone: "9818065543", kind: "B2C", city: "Faridabad" },
    ],
    orders: [
      {
        id: "1041", billNo: "OL-1041", customerId: "CU-1", status: "Quote",
        lines: [{ sku: "OL-SOF-302", name: "Nordic 2-Seater Fabric Sofa", variant: "2-Seater · Oak Legs · Beige Linen", details: "Living room set", qty: 1, unitPaise: R(42999), discountPct: 5 }],
        gstMode: "Inclusive", b2b: false, executiveId: "EX-1", payments: [],
        milestones: [{ label: "Booking advance (30%)", pct: 30, dueLabel: "On approval", done: false }, { label: "Before dispatch (50%)", pct: 50, dueLabel: "Dispatch eve", done: false }, { label: "On delivery (20%)", pct: 20, dueLabel: "Delivery day", done: false }],
        createdLabel: "26 Dec 2026", ageDays: 1, expiresLabel: "Expires 28 Dec 2026, 3:00 PM (48h)",
      },
      {
        id: "1042", billNo: "OL-1042", customerId: "CU-4", status: "Advance Booked",
        lines: [
          { sku: "OL-BED-201", name: "Teak Queen Bed with Storage", variant: "Queen 60×84 · Natural Teak", details: "Project GG-2, flat 1402", qty: 1, unitPaise: R(58999), discountPct: 8 },
          { sku: "OL-OFF-602", name: "Standing Desk 120×60", variant: "120×60 · Oak Top", details: "Home-office nook", qty: 1, unitPaise: R(31999), discountPct: 5 },
        ],
        gstMode: "Exclusive", b2b: true, executiveId: "EX-2",
        payments: [{ id: "P-1042-1", dateLabel: "24 Dec 2026", method: "UPI", amountPaise: R(29976), note: "30% booking advance" }],
        milestones: [{ label: "Booking advance (30%)", pct: 30, dueLabel: "Paid 24 Dec", done: true }, { label: "Before dispatch (50%)", pct: 50, dueLabel: "3 Jan 2027", done: false }, { label: "On delivery (20%)", pct: 20, dueLabel: "Delivery day", done: false }],
        createdLabel: "24 Dec 2026", ageDays: 3,
      },
      {
        id: "1043", billNo: "OL-1043", customerId: "CU-3", status: "In Production",
        lines: [{ sku: "OL-SOF-301", name: "Aurelia 3-Seater Velvet Sofa (Custom)", variant: "3-Seater 210cm · Teak Legs · Emerald Velvet", details: "Custom L×W×H 210×95×85 cm · deeper seat 62cm", qty: 1, unitPaise: R(68999), discountPct: 0 }],
        gstMode: "Inclusive", b2b: false, executiveId: "EX-3",
        payments: [{ id: "P-1043-1", dateLabel: "20 Dec 2026", method: "UPI", amountPaise: R(20699), note: "30% booking advance — rounded receipt" }],
        milestones: [{ label: "Booking advance (30%)", pct: 30, dueLabel: "Paid 20 Dec", done: true }, { label: "Before dispatch (50%)", pct: 50, dueLabel: "1 Jan 2027", done: false }, { label: "On delivery (20%)", pct: 20, dueLabel: "Delivery day", done: false }],
        createdLabel: "20 Dec 2026", ageDays: 7, jobStage: "Upholstery / Polish", jobStalled: true, fabric: "Emerald Velvet", dimensions: "210 × 95 × 85 cm",
      },
      {
        id: "1044", billNo: "OL-1044", customerId: "CU-2", status: "Ready in Godown",
        lines: [{ sku: "BND-TEAK", name: "Teak Queen Bedroom Combo", variant: "Bundle", details: "Bed + Wardrobe + Lamp", qty: 1, unitPaise: R(104999), discountPct: 0, cartons: "6 Cartons" }],
        gstMode: "Inclusive", b2b: false, executiveId: "EX-1",
        payments: [{ id: "P-1044-1", dateLabel: "18 Dec 2026", method: "Bank Transfer", amountPaise: R(31500), note: "30% booking advance" }],
        milestones: [{ label: "Booking advance (30%)", pct: 30, dueLabel: "Paid 18 Dec", done: true }, { label: "Before dispatch (50%)", pct: 50, dueLabel: "28 Dec 2026 — tomorrow", done: false }, { label: "On delivery (20%)", pct: 20, dueLabel: "Delivery day", done: false }],
        createdLabel: "18 Dec 2026", ageDays: 9, jobStage: "Ready", deliveryStage: "Tomorrow", vehicle: "DL-1L 4827 · Tempo 17ft", driver: "Mohd. Salim", crew: "Ramesh + Imran", cartons: "6 Cartons", arrivalWindow: "Tomorrow 11 AM – 1 PM",
      },
      {
        id: "1045", billNo: "OL-1045", customerId: "CU-4", status: "Out for Delivery",
        lines: [{ sku: "OL-DIN-401", name: "Teak 6-Seater Dining Set", variant: "6-Seater · Natural Teak · Cane Back", details: "Studio Arna, Green Park project", qty: 1, unitPaise: R(54999), discountPct: 10 }],
        gstMode: "Exclusive", b2b: true, executiveId: "EX-2",
        payments: [
          { id: "P-1045-1", dateLabel: "15 Dec 2026", method: "Bank Transfer", amountPaise: R(17446), note: "30% booking" },
          { id: "P-1045-2", dateLabel: "26 Dec 2026", method: "UPI", amountPaise: R(29074), note: "50% pre-dispatch milestone" },
        ],
        milestones: [{ label: "Booking advance (30%)", pct: 30, dueLabel: "Paid 15 Dec", done: true }, { label: "Before dispatch (50%)", pct: 50, dueLabel: "Paid 26 Dec", done: true }, { label: "Collect on delivery (20%)", pct: 20, dueLabel: "Today — on delivery", done: false }],
        createdLabel: "15 Dec 2026", ageDays: 12, deliveryStage: "Out for Delivery", vehicle: "DL-1L 5091 · Tempo 14ft", driver: "Deepak Yadav", crew: "Suresh + crew of 2", cartons: "4 Cartons", arrivalWindow: "Today 2 – 4 PM",
      },
      {
        id: "1046", billNo: "OL-1046", customerId: "CU-2", status: "Delivered & Paid",
        lines: [{ sku: "OL-SOF-301", name: "Aurelia 3-Seater Velvet Sofa", variant: "3-Seater · Walnut Legs · Ivory Bouclé", details: "Delivered 10 Dec", qty: 1, unitPaise: R(68999), discountPct: 7 }],
        gstMode: "Inclusive", b2b: false, executiveId: "EX-3",
        payments: [
          { id: "P-1046-1", dateLabel: "2 Dec 2026", method: "UPI", amountPaise: R(20000), note: "Booking advance (part)" },
          { id: "P-1046-2", dateLabel: "9 Dec 2026", method: "Cash", amountPaise: R(19269), note: "Pre-dispatch balance" },
          { id: "P-1046-3", dateLabel: "10 Dec 2026", method: "Card", amountPaise: R(25000), note: "On delivery — card" },
        ],
        milestones: [{ label: "Booking advance (30%)", pct: 30, dueLabel: "Paid 2 Dec", done: true }, { label: "Before dispatch (50%)", pct: 50, dueLabel: "Paid 9 Dec", done: true }, { label: "On delivery (20%)", pct: 20, dueLabel: "Paid 10 Dec", done: true }],
        createdLabel: "2 Dec 2026", ageDays: 25, deliveryStage: "Delivered & Installed", invoiceGenerated: true,
      },
      {
        id: "1047", billNo: "OL-1047", customerId: "CU-5", status: "Overdue Balance",
        lines: [{ sku: "OL-WARD-501", name: "3-Door Wardrobe with Mirror", variant: "3-Door 6ft · Walnut", details: "Delivered 20 Dec · balance promised 23 Dec", qty: 1, unitPaise: R(51999), discountPct: 5 }],
        gstMode: "Inclusive", b2b: false, executiveId: "EX-1",
        payments: [{ id: "P-1047-1", dateLabel: "12 Dec 2026", method: "UPI", amountPaise: R(30000), note: "Advance + pre-dispatch" }],
        milestones: [{ label: "Booking advance (30%)", pct: 30, dueLabel: "Paid 12 Dec", done: true }, { label: "Before dispatch (50%)", pct: 50, dueLabel: "Paid 20 Dec (part)", done: true }, { label: "Balance on delivery", pct: 20, dueLabel: "Was due 23 Dec — OVERDUE", done: false }],
        createdLabel: "12 Dec 2026", ageDays: 15, deliveryStage: "Delivered & Installed",
      },
    ],
    alerts: [
      { id: "AL-1", level: "Critical", title: "Overdue balance — OL-1047 Kabir Shah", detail: "Wardrobe delivered 20 Dec. Balance was due 23 Dec. Collect to clear this alert.", recordType: "order", recordId: "1047", state: "active" },
      { id: "AL-2", level: "Warning", title: "Delivery tomorrow — OL-1044", detail: "Teak Queen Bedroom Combo. 50% pre-dispatch milestone still pending — collect before loading.", recordType: "order", recordId: "1044", state: "active" },
      { id: "AL-3", level: "Warning", title: "Low stock — Teak 6-Seater Dining", detail: "Godown 0 · Display 1 · Reserved 1. Below reorder threshold (3). Raise a purchase indent.", recordType: "item", recordId: "OL-DIN-401", state: "active" },
      { id: "AL-4", level: "Critical", title: "Workshop job stalled — OL-1043", detail: "Custom velvet sofa stuck at Upholstery / Polish for 3 days. Karigar update needed.", recordType: "job", recordId: "1043", state: "active" },
      { id: "AL-5", level: "Warning", title: "Print job failed — Thermal receipt", detail: "80mm advance receipt for OL-1042 failed at the counter printer. Retry from Print Center.", recordType: "print", recordId: "PQ-3", state: "active" },
    ],
    printQueue: [
      { id: "PQ-1", orderId: "1046", template: "A4 GST Tax Invoice", state: "Printed", timeLabel: "10 Dec, 12:40 PM" },
      { id: "PQ-2", orderId: "1043", template: "Workshop Job Card Slip (80mm)", state: "Printed", timeLabel: "21 Dec, 10:05 AM" },
      { id: "PQ-3", orderId: "1042", template: "80mm Thermal Advance Receipt", state: "Failed", timeLabel: "24 Dec, 4:18 PM" },
    ],
    audit: [
      { id: "AU-1", timeLabel: "24 Dec, 4:20 PM", actor: "Owner", action: "Print failed", detail: "80mm thermal receipt (OL-1042) failed — queued for retry." },
      { id: "AU-2", timeLabel: "24 Dec, 11:02 AM", actor: "Store Manager", action: "PIN override", detail: "10% discount approved on OL-1045 dining set (PIN verified)." },
      { id: "AU-3", timeLabel: "10 Dec, 12:40 PM", actor: "Owner", action: "Invoice printed", detail: "A4 GST Tax Invoice for OL-1046 printed." },
    ],
    bays: [
      { id: "BAY-G1", zone: "Ground Floor Living", label: "G-01 · Aurelia Sofa", sku: "OL-SOF-301", status: "Display Available" },
      { id: "BAY-G2", zone: "Ground Floor Living", label: "G-02 · Nordic Sofa", sku: "OL-SOF-302", status: "Reserved (Studio Arna Interiors)", customerName: "Studio Arna Interiors", orderId: "1042" },
      { id: "BAY-F1", zone: "First Floor Bedroom", label: "F-01 · Teak Queen Bed", sku: "OL-BED-201", status: "Display Available" },
      { id: "BAY-F2", zone: "First Floor Bedroom", label: "F-02 · Teak Dining 6-Seater", sku: "OL-DIN-401", status: "Low Stock", orderId: "1045" },
      { id: "BAY-R1", zone: "Godown Rack A", label: "Rack A-04 · Bedroom Combo", sku: "OL-BED-201", status: "Ready for Dispatch", orderId: "1044" },
      { id: "BAY-R2", zone: "Godown Rack A", label: "Rack A-07 · Wardrobes", sku: "OL-WARD-501", status: "Hold / Quote", orderId: "1041" },
      { id: "BAY-R3", zone: "Godown Rack B", label: "Rack B-02 · Desks & Chairs", sku: "OL-OFF-602", status: "Reserved (Studio Arna Interiors)", customerName: "Studio Arna Interiors", orderId: "1042" },
      { id: "BAY-W1", zone: "Workshop Bay", label: "Bay W-1 · Custom Velvet Sofa", sku: "OL-SOF-301", status: "Custom Build", orderId: "1043" },
    ],
  };
}
