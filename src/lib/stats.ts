import { db } from "@/lib/db";

/**
 * SHOP PERFORMANCE
 *
 * The figures a Cash-on-Delivery dropshipping shop actually runs on, which are
 * not the ones a normal dashboard shows.
 *
 * Two in particular:
 *
 *   RTO rate — the share of settled orders that were refused or returned. On
 *   COD this is the single biggest cost: each one pays the delivery out, the
 *   delivery back, and collects nothing. Above roughly 25%, most Pakistani COD
 *   shops lose money regardless of margin.
 *
 *   Profit on DELIVERED orders only — never on orders placed. A refused order
 *   earned nothing but still cost two deliveries, so counting placed orders as
 *   revenue flatters the picture badly.
 */

export type Stats = Awaited<ReturnType<typeof getStats>>;

export async function getStats(days: number) {
  const window = Math.min(365, Math.max(1, days));
  const since = new Date(Date.now() - window * 24 * 60 * 60 * 1000);

  const orders = await db.order.findMany({
    where: { placedAt: { gte: since } },
    include: { items: true },
  });

  const delivered = orders.filter((o) => o.status === "delivered");
  const lost = orders.filter((o) => o.status === "cancelled" || o.status === "returned");
  const open = orders.filter((o) => !["delivered", "cancelled", "returned"].includes(o.status));

  const revenue = delivered.reduce((sum, o) => sum + o.total, 0);
  const pending = open.reduce((sum, o) => sum + o.total, 0);

  /*
    Cost of goods from what each item cost on the day it sold. Orders placed
    before cost tracking existed hold 0, so they are counted separately rather
    than silently inflating profit.
  */
  let cogs = 0;
  let itemsWithoutCost = 0;

  for (const order of delivered) {
    for (const item of order.items) {
      if (item.costAtPurchase === 0) itemsWithoutCost += 1;
      cogs += item.costAtPurchase * item.quantity;
    }
  }

  const grossProfit = revenue - cogs;

  /*
    What refused parcels cost. The stock comes back, so only the delivery is
    lost — counted twice per failed order, out and back. A rough but honest floor.
  */
  const wastedDelivery = lost.reduce((sum, o) => sum + o.deliveryCharge * 2, 0);

  const byStatus = orders.reduce<Record<string, number>>((acc, o) => {
    acc[o.status] = (acc[o.status] ?? 0) + 1;
    return acc;
  }, {});

  // Best sellers by units actually delivered, not units ordered.
  const tally = new Map<string, { title: string; units: number; revenue: number; profit: number }>();

  for (const order of delivered) {
    for (const item of order.items) {
      const key = item.productId ?? item.titleAtPurchase;
      const entry = tally.get(key) ?? { title: item.titleAtPurchase, units: 0, revenue: 0, profit: 0 };
      entry.units += item.quantity;
      entry.revenue += item.priceAtPurchase * item.quantity;
      entry.profit += (item.priceAtPurchase - item.costAtPurchase) * item.quantity;
      tally.set(key, entry);
    }
  }

  // One entry per day across the whole window, including days with no orders,
  // so the chart shows real gaps rather than compressing them away.
  const daily: { date: string; orders: number; revenue: number }[] = [];
  const counts = new Map<string, { orders: number; revenue: number }>();

  for (const order of orders) {
    const key = order.placedAt.toISOString().slice(0, 10);
    const entry = counts.get(key) ?? { orders: 0, revenue: 0 };
    entry.orders += 1;
    if (order.status === "delivered") entry.revenue += order.total;
    counts.set(key, entry);
  }

  for (let i = window - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    daily.push({ date, ...(counts.get(date) ?? { orders: 0, revenue: 0 }) });
  }

  const cities = orders.reduce<Record<string, number>>((acc, o) => {
    acc[o.city] = (acc[o.city] ?? 0) + 1;
    return acc;
  }, {});

  const settled = delivered.length + lost.length;

  return {
    days: window,
    orders: {
      total: orders.length,
      delivered: delivered.length,
      lost: lost.length,
      open: open.length,
      byStatus,
    },
    money: {
      revenue,
      pending,
      cogs,
      grossProfit,
      wastedDelivery,
      netAfterWaste: grossProfit - wastedDelivery,
      averageOrderValue: delivered.length ? Math.round(revenue / delivered.length) : 0,
      itemsWithoutCost,
    },
    /*
      Measured against SETTLED orders — delivered plus lost — not every order
      placed. Orders still in transit have neither succeeded nor failed, and
      counting them as successes makes the rate look better than it is. Null
      until there is enough settled data to mean anything.
    */
    rtoRate: settled >= 5 ? Math.round((lost.length / settled) * 100) : null,
    settledOrders: settled,
    verifiedShare: orders.length
      ? Math.round((orders.filter((o) => o.isVerified).length / orders.length) * 100)
      : 0,
    topProducts: [...tally.values()].sort((a, b) => b.units - a.units).slice(0, 8),
    daily,
    topCities: Object.entries(cities)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([city, count]) => ({ city, count })),
  };
}
