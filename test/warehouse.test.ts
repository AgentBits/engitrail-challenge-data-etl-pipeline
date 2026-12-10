import { expect, it } from "vitest";
import { sampleBatch } from "../src/pipeline";
import { dump, openWarehouse } from "../src/warehouse";

it("opens an empty warehouse with the orders and rejects tables", () => {
  const db = openWarehouse();
  expect(dump(db, "orders")).toEqual([]);
  expect(dump(db, "rejects")).toEqual([]);
});

it("the sample batch has 8 CSV rows and a feed of 5 items, with made-up emails", () => {
  const { csv, feed } = sampleBatch();
  expect(csv.trim().split("\n")).toHaveLength(9);
  expect(JSON.parse(feed).orders).toHaveLength(5);
  for (const email of csv.match(/[^\s,]+@[^\s,]+/g) ?? [])
    expect(email.toLowerCase()).toMatch(/@example(\.com)?$/);
});
