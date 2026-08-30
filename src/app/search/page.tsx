import type { Metadata } from "next";
import { Suspense } from "react";

import { SearchView } from "@/components/shop/search-view";

export const metadata: Metadata = {
  title: "Search",
  description: "Search our imported shoes and clothing.",
};

export default function SearchPage() {
  return (
    // useSearchParams needs a Suspense boundary around it.
    <Suspense fallback={null}>
      <SearchView />
    </Suspense>
  );
}
