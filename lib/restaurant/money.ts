import type { Order, OrderLine } from "./types";

export const inr = (paise: number): string =>
  "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: paise % 100 === 0 ? 0 : 2 }).format(paise / 100);

export const fromRupees = (v: string): number => {
  const n = Math.round(Number(String(v).replace(/[^0-9.]/g, "")) * 100);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export const GST_PCT = 5;

export function linesSubtotal(lines: OrderLine[]): number {
  return lines.reduce((s, l) => s + l.unitPaise * l.qty, 0);
}

export function orderBill(o: Order) {
  const gross = linesSubtotal(o.lines);
  const discount = Math.round((gross * o.discountPct) / 100);
  const afterDisc = gross - discount;
  const service = Math.round((afterDisc * o.servicePct) / 100);
  const base = afterDisc + service;
  if (o.gstMode === "Exclusive") {
    const gst = Math.round((base * GST_PCT) / 100);
    const cgst = Math.floor(gst / 2);
    return { gross, discount, service, taxable: base, cgst, sgst: gst - cgst, gst, total: base + gst };
  }
  const taxable = Math.round((base * 100) / (100 + GST_PCT));
  const gst = base - taxable;
  const cgst = Math.floor(gst / 2);
  return { gross, discount, service, taxable, cgst, sgst: gst - cgst, gst, total: base };
}

export const orderPaid = (o: Order) => o.payments.reduce((s, p) => s + p.amountPaise, 0);
export const orderBalance = (o: Order) => Math.max(0, orderBill(o).total - orderPaid(o));
export const orderMargin = (o: Order) => {
  const gross = linesSubtotal(o.lines);
  return gross;
};
export const minsAgo = (t: number) => Math.max(0, Math.floor((Date.now() - t) / 60000));
export const clock = (t: number) => new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
