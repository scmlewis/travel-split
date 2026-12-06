import { describe, it, expect } from "vitest";
import { encodeTripToHash, decodeTripFromHash } from "../shareUtils";
import type { Group } from "../types";

describe("shareUtils", () => {
  it("encodes and decodes a trip round-trip via URL hash", async () => {
    const trip: Group = {
      id: "trip-1",
      name: "Kyoto Autumn",
      baseCurrency: "JPY",
      members: [
        { id: "m1", name: "Alice" },
        { id: "m2", name: "Bob" },
      ],
      expenses: [
        {
          id: "e1",
          title: "Ramen",
          payerId: "m1",
          totalAmount: 2400,
          currency: "JPY",
          exchangeRate: 1,
          shares: [
            { memberId: "m1", amount: 1200, splitType: "equal" },
            { memberId: "m2", amount: 1200, splitType: "equal" },
          ],
          createdAt: 1700000000000,
          date: "2026-11-01",
        },
      ],
      paidSettlements: {},
      repayments: [{ id: "r1", from: "m2", to: "m1", amount: 500, date: "2026-11-02" }],
    };

    const hash = await encodeTripToHash(trip);
    expect(hash.startsWith("#share=")).toBe(true);

    const decoded = await decodeTripFromHash(hash);
    expect(decoded).toEqual(trip);
  });

  it("returns null for invalid or empty hashes", async () => {
    expect(await decodeTripFromHash("")).toBeNull();
    expect(await decodeTripFromHash("#other=abc")).toBeNull();
    expect(await decodeTripFromHash("#share=not-valid-base64!!!")).toBeNull();
  });
});
