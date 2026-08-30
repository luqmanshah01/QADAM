import type { Category } from "@/lib/types";

/**
 * SIZE CHARTS
 *
 * Wrong size is the single biggest cause of returns in online clothing, and in
 * a Cash-on-Delivery shop a return costs the delivery out, the delivery back,
 * and the sale. A clear chart before the order is cheaper than any of that.
 *
 * Shoes are listed with foot length in centimetres on purpose: EU/UK/US
 * numbering varies between brands, but a measured foot does not. Telling a
 * customer to measure their foot is the only advice that actually works.
 */

export type SizeRow = { label: string; values: string[] };

export type SizeChart = {
  title: string;
  columns: string[];
  rows: SizeRow[];
  howTo: string[];
};

const SHOE_CHART: SizeChart = {
  title: "Shoe sizes",
  columns: ["EU", "UK", "US", "Foot length"],
  rows: [
    { label: "39", values: ["39", "6", "6.5", "24.5 cm"] },
    { label: "40", values: ["40", "6.5", "7.5", "25.0 cm"] },
    { label: "41", values: ["41", "7.5", "8", "26.0 cm"] },
    { label: "42", values: ["42", "8", "9", "26.5 cm"] },
    { label: "43", values: ["43", "9", "10", "27.5 cm"] },
    { label: "44", values: ["44", "10", "11", "28.5 cm"] },
  ],
  howTo: [
    "Stand on a sheet of paper with your heel against a wall.",
    "Mark the paper at the tip of your longest toe, then measure heel to mark.",
    "Measure in the evening — feet swell slightly during the day.",
    "If you land between two sizes, take the larger one.",
  ],
};

const CLOTHING_CHART: SizeChart = {
  title: "Clothing sizes",
  columns: ["Size", "Chest", "Length", "Shoulder"],
  rows: [
    { label: "S", values: ["S", "38 in", "27 in", "17 in"] },
    { label: "M", values: ["M", "40 in", "28 in", "18 in"] },
    { label: "L", values: ["L", "42 in", "29 in", "19 in"] },
    { label: "XL", values: ["XL", "44 in", "30 in", "20 in"] },
  ],
  howTo: [
    "Chest: measure around the fullest part, keeping the tape level.",
    "Length: measure from the highest point of the shoulder straight down.",
    "Easiest check: measure a shirt you already own and like, then match it.",
    "Our tees are cut oversized — take one size down for a regular fit.",
  ],
};

export function sizeChartFor(category: Category): SizeChart {
  return category === "shoes" ? SHOE_CHART : CLOTHING_CHART;
}
