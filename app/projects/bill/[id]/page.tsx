import type { Metadata } from "next";
import { FurnitureProvider } from "@/lib/furniture/store";
import { BillPortal } from "@/components/furniture/BillPortal";
import "../../furniture.css";

export const metadata: Metadata = {
  title: "Your Oak & Loom Bill",
  description: "View your Oak & Loom Furnishings bill, approve a quotation or pay the balance (demo).",
  robots: { index: false, follow: false },
};

export default async function BillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <FurnitureProvider>
      <BillPortal id={id} />
    </FurnitureProvider>
  );
}
