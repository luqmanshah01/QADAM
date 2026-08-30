-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_OrderItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderId" TEXT NOT NULL,
    "productId" TEXT,
    "variantId" TEXT,
    "titleAtPurchase" TEXT NOT NULL,
    "sizeAtPurchase" TEXT NOT NULL,
    "colourAtPurchase" TEXT NOT NULL,
    "imageAtPurchase" TEXT NOT NULL,
    "priceAtPurchase" INTEGER NOT NULL,
    "costAtPurchase" INTEGER NOT NULL DEFAULT 0,
    "quantity" INTEGER NOT NULL,
    CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "OrderItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_OrderItem" ("colourAtPurchase", "id", "imageAtPurchase", "orderId", "priceAtPurchase", "productId", "quantity", "sizeAtPurchase", "titleAtPurchase", "variantId") SELECT "colourAtPurchase", "id", "imageAtPurchase", "orderId", "priceAtPurchase", "productId", "quantity", "sizeAtPurchase", "titleAtPurchase", "variantId" FROM "OrderItem";
DROP TABLE "OrderItem";
ALTER TABLE "new_OrderItem" RENAME TO "OrderItem";
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
