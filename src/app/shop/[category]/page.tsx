import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ShopPageView } from "@/components/shop/shop-page-view";
import { getProductsByCategory } from "@/lib/catalog";
import type { Category } from "@/lib/types";

/**
 * /shop/shoes and /shop/clothes
 *
 * These are the pages Facebook and TikTok ads should point at. An ad for boots
 * that lands on the homepage makes the customer hunt for the product; one that
 * lands here shows them a wall of boots immediately.
 */

const CATEGORIES: Record<Category, { title: string; description: string }> = {
  shoes: {
    title: "Shoes",
    description:
      "Leather derbies, boots, loafers, chappals and everyday sneakers in sizes 39 to 44. Try them on when the rider arrives — pay only if you keep them.",
  },
  clothes: {
    title: "Clothes",
    description:
      "Tees, kurtas, shirts, hoodies and denim in S to XL. Measurements listed on every product, so you order the right size the first time.",
  },
};

function isCategory(value: string): value is Category {
  return value === "shoes" || value === "clothes";
}

/** Builds both category pages ahead of time instead of on every request. */
export function generateStaticParams() {
  return Object.keys(CATEGORIES).map((category) => ({ category }));
}

export async function generateMetadata(
  props: PageProps<"/shop/[category]">,
): Promise<Metadata> {
  const { category } = await props.params;
  if (!isCategory(category)) return { title: "Not found" };

  return {
    title: CATEGORIES[category].title,
    description: CATEGORIES[category].description,
  };
}

export default async function CategoryPage(props: PageProps<"/shop/[category]">) {
  const { category } = await props.params;
  const searchParams = await props.searchParams;

  // Anything other than shoes or clothes is not a real page.
  if (!isCategory(category)) notFound();

  const meta = CATEGORIES[category];

  return (
    <ShopPageView
      title={meta.title}
      description={meta.description}
      products={await getProductsByCategory(category)}
      searchParams={searchParams}
    />
  );
}
