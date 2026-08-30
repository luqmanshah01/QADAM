import type { Metadata } from "next";

import { ShopPageView } from "@/components/shop/shop-page-view";
import { getAllProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "All products",
  description: "Every imported shoe and garment we carry, delivered across Pakistan with Cash on Delivery.",
};

/** /shop — everything we sell, in one grid. */
export default async function ShopPage(props: PageProps<"/shop">) {
  const searchParams = await props.searchParams;

  return (
    <ShopPageView
      title="All products"
      description="Everything we carry, from leather derbies to cotton kurtas. Cash on Delivery nationwide, free over Rs 3,000."
      products={await getAllProducts()}
      searchParams={searchParams}
    />
  );
}
