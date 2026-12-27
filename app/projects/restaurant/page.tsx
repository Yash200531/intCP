import type { Metadata } from "next";
import { RestaurantProvider } from "@/lib/restaurant/store";
import { RestaurantApp } from "@/components/restaurant/RestaurantApp";
import "./restaurant.css";

export const metadata: Metadata = {
  title: "Spice Route Kitchen — Restaurant Demo (temporary)",
  description: "Temporary frontend demo of a restaurant POS: tables, orders, KOT kitchen board, billing and GST print, hosted under intCP/projects.",
  robots: { index: false, follow: false },
};

export default function RestaurantPage() {
  return (
    <RestaurantProvider>
      <RestaurantApp />
    </RestaurantProvider>
  );
}
