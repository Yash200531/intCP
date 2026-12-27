import type { Metadata } from "next";
import { FurnitureProvider } from "@/lib/furniture/store";
import { FurnitureApp } from "@/components/furniture/FurnitureApp";
import "./furniture.css";

export const metadata: Metadata = {
  title: "Oak & Loom — Furniture Showroom Demo (temporary)",
  description: "Temporary frontend demo of a furniture showroom billing, workshop and delivery system, hosted under intCP/projects.",
  robots: { index: false, follow: false },
};

export default function ProjectsPage() {
  return (
    <FurnitureProvider>
      <FurnitureApp />
    </FurnitureProvider>
  );
}
