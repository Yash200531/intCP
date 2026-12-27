import type { Order, OrderLine } from "./types";

export const inr = (paise: number): string =>
  "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: paise % 100 === 0 ? 0 : 2 }).format(paise / 100);

export const fromRupees = (v: string): number => {
  const n = Math.round(Number(String(v).replace(/[^0-9.]/g, "")) * 100);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function orderSubtotal(lines: OrderLine[]): number {
  return lines.reduce((s, l) => s + Math.round((l.unitPaise * l.qty * (100 - l.discountPct)) / 100), 0);
}

export function orderTax(order: Order) {
  const sub = orderSubtotal(order.lines);
  if (order.gstMode === "Exclusive") {
    const gst = Math.round((sub * 18) / 100);
    const cgst = Math.floor(gst / 2);
    return { taxable: sub, cgst, sgst: gst - cgst, gst, total: sub + gst };
  }
  const taxable = Math.round((sub * 100) / 118);
  const gst = sub - taxable;
  const cgst = Math.floor(gst / 2);
  return { taxable, cgst, sgst: gst - cgst, gst, total: sub };
}

export const orderPaid = (o: Order) => o.payments.reduce((s, p) => s + p.amountPaise, 0);
export const orderBalance = (o: Order) => Math.max(0, orderTax(o).total - orderPaid(o));
export const orderDiscountPct = (o: Order) => {
  const gross = o.lines.reduce((s, l) => s + l.unitPaise * l.qty, 0);
  if (!gross) return 0;
  return Math.round(((gross - orderSubtotal(o.lines)) / gross) * 1000) / 10;
};
export const commissionFor = (o: Order, pct: number) => Math.round((orderTax(o).total * pct) / 100);
