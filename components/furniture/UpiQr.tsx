"use client";
import React, { useMemo } from "react";

export function UpiQr({ text, size = 132, label }: { text: string; size?: number; label?: string }) {
  const cells = useMemo(() => {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; };
    const n = 21, out: boolean[] = [];
    const finder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (finder(x, y)) {
        const lx = x >= n - 7 ? x - (n - 7) : x, ly = y >= n - 7 ? y - (n - 7) : y;
        out.push(lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4));
      } else out.push(rnd() > 0.52);
    }
    return out;
  }, [text]);
  const n = 21, cell = size / n;
  return (
    <figure className="inline-flex flex-col items-center gap-1">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`UPI QR preview for ${label ?? text}`} className="rounded-md border border-stone-300 bg-white p-1">
        {cells.map((on, i) => on ? <rect key={i} x={(i % n) * cell} y={Math.floor(i / n) * cell} width={cell} height={cell} fill="#1c1917" /> : null)}
      </svg>
      {label ? <figcaption className="text-center text-[11px] font-medium text-stone-600">{label}</figcaption> : null}
    </figure>
  );
}
