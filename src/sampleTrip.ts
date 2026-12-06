import type { Group } from "./types";
import { generateId } from "./types";

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

export function createSampleTrip(): Group {
  const mayaId = generateId();
  const kenjiId = generateId();
  const elenaId = generateId();
  const leoId = generateId();
  const now = Date.now();

  return {
    id: generateId(),
    name: "Kyoto Autumn",
    baseCurrency: "HKD",
    budget: 14000,
    members: [
      { id: mayaId, name: "Maya", paymentApp: "paypal", paymentHandle: "maya.chen" },
      { id: kenjiId, name: "Kenji", paymentApp: "venmo", paymentHandle: "@kenji-t" },
      { id: elenaId, name: "Elena" },
      { id: leoId, name: "Leo" },
    ],
    expenses: [
      {
        id: generateId(),
        title: "Hoshinoya Ryokan (3 nights)",
        payerId: mayaId,
        payers: [
          { memberId: mayaId, amount: 72000 },
          { memberId: kenjiId, amount: 36000 },
        ],
        totalAmount: 108000,
        currency: "JPY",
        exchangeRate: 0.052,
        shares: [
          { memberId: mayaId, amount: 27000, splitType: "equal" },
          { memberId: kenjiId, amount: 27000, splitType: "equal" },
          { memberId: elenaId, amount: 27000, splitType: "equal" },
          { memberId: leoId, amount: 27000, splitType: "equal" },
        ],
        createdAt: now - 3600_000 * 72,
        date: daysAgo(3),
        categories: ["accommodation"],
        notes: "Deposit split 2:1 between Maya & Kenji",
      },
      {
        id: generateId(),
        title: "Haruka Express Tickets",
        payerId: kenjiId,
        totalAmount: 11200,
        currency: "JPY",
        exchangeRate: 0.052,
        shares: [
          { memberId: mayaId, amount: 2800, splitType: "equal" },
          { memberId: kenjiId, amount: 2800, splitType: "equal" },
          { memberId: elenaId, amount: 2800, splitType: "equal" },
          { memberId: leoId, amount: 2800, splitType: "equal" },
        ],
        createdAt: now - 3600_000 * 68,
        date: daysAgo(3),
        categories: ["transport"],
      },
      {
        id: generateId(),
        title: "Pontocho Kaiseki Dinner",
        payerId: elenaId,
        totalAmount: 36800,
        currency: "JPY",
        exchangeRate: 0.052,
        shares: [
          { memberId: mayaId, amount: 9200, splitType: "equal" },
          { memberId: kenjiId, amount: 9200, splitType: "equal" },
          { memberId: elenaId, amount: 9200, splitType: "equal" },
          { memberId: leoId, amount: 9200, splitType: "equal" },
        ],
        createdAt: now - 3600_000 * 50,
        date: daysAgo(2),
        categories: ["food"],
        notes: "Riverside tatami room + sake flight",
      },
      {
        id: generateId(),
        title: "Arashiyama Bamboo & Boat",
        payerId: leoId,
        totalAmount: 9600,
        currency: "JPY",
        exchangeRate: 0.052,
        shares: [
          { memberId: mayaId, amount: 3200, splitType: "equal" },
          { memberId: elenaId, amount: 3200, splitType: "equal" },
          { memberId: leoId, amount: 3200, splitType: "equal" },
        ],
        createdAt: now - 3600_000 * 44,
        date: daysAgo(2),
        categories: ["activities"],
        notes: "Kenji stayed back for coffee walk",
      },
      {
        id: generateId(),
        title: "Week-long eSIM & Pocket WiFi",
        payerId: mayaId,
        totalAmount: 420,
        currency: "HKD",
        exchangeRate: 1,
        shares: [
          { memberId: mayaId, amount: 105, splitType: "equal" },
          { memberId: kenjiId, amount: 105, splitType: "equal" },
          { memberId: elenaId, amount: 105, splitType: "equal" },
          { memberId: leoId, amount: 105, splitType: "equal" },
        ],
        createdAt: now - 3600_000 * 30,
        date: daysAgo(1),
        categories: ["utilities"],
      },
      {
        id: generateId(),
        title: "Nishiki Market Street Food",
        payerId: kenjiId,
        totalAmount: 8400,
        currency: "JPY",
        exchangeRate: 0.052,
        shares: [
          { memberId: mayaId, amount: 2100, splitType: "equal" },
          { memberId: kenjiId, amount: 2100, splitType: "equal" },
          { memberId: elenaId, amount: 2100, splitType: "equal" },
          { memberId: leoId, amount: 2100, splitType: "equal" },
        ],
        createdAt: now - 3600_000 * 24,
        date: daysAgo(1),
        categories: ["food"],
      },
      {
        id: generateId(),
        title: "Uji Matcha & Ceramic Cups",
        payerId: elenaId,
        totalAmount: 14500,
        currency: "JPY",
        exchangeRate: 0.052,
        shares: [
          { memberId: mayaId, amount: 7250, splitType: "percentage", splitValue: 50 },
          { memberId: elenaId, amount: 7250, splitType: "percentage", splitValue: 50 },
        ],
        createdAt: now - 3600_000 * 8,
        date: daysAgo(0),
        categories: ["shopping"],
      },
      {
        id: generateId(),
        title: "Gion Izakaya Farewell",
        payerId: mayaId,
        totalAmount: 22400,
        currency: "JPY",
        exchangeRate: 0.052,
        shares: [
          { memberId: mayaId, amount: 5600, splitType: "equal" },
          { memberId: kenjiId, amount: 5600, splitType: "equal" },
          { memberId: elenaId, amount: 5600, splitType: "equal" },
          { memberId: leoId, amount: 5600, splitType: "equal" },
        ],
        createdAt: now - 3600_000 * 2,
        date: daysAgo(0),
        categories: ["food"],
      },
    ],
    paidSettlements: {},
    repayments: [
      {
        id: generateId(),
        from: leoId,
        to: mayaId,
        amount: 600,
        date: daysAgo(1),
        note: "Partial transfer via FPS",
      },
    ],
  };
}
