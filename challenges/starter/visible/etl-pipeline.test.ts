import { expect, it } from "vitest";
import { runPipeline, sampleBatch } from "../../../src/pipeline";
import { transform } from "../../../src/transform";
import { dump, openWarehouse } from "../../../src/warehouse";

const clock = () => new Date("2026-03-10T06:00:00.000Z");

it("loads the six good orders of the sample batch and rejects six records", () => {
  const db = openWarehouse();
  expect(runPipeline(db, sampleBatch(), clock)).toEqual({
    inserted: 6,
    updated: 0,
    unchanged: 0,
    rejected: 6,
  });
  expect(dump(db, "orders").map((o) => [o.order_id, o.amount_cents, o.status])).toEqual([
    ["ORD-1001", 2450, "paid"],
    ["ORD-1002", 999, "paid"],
    ["ORD-1005", 12000, "cancelled"],
    ["ORD-1007", 29, "paid"],
    ["ORD-2001", 4599, "paid"],
    ["ORD-2002", 1250, "placed"],
  ]);
});

it("a second run of the same batch changes nothing", () => {
  const db = openWarehouse();
  runPipeline(db, sampleBatch(), clock);
  const before = [dump(db, "orders"), dump(db, "rejects")];
  expect(runPipeline(db, sampleBatch(), clock)).toEqual({
    inserted: 0,
    updated: 0,
    unchanged: 6,
    rejected: 6,
  });
  expect([dump(db, "orders"), dump(db, "rejects")]).toEqual(before);
});

it("transform rejects a CSV row with every reason, in order", () => {
  const result = transform(
    {
      source: "csv",
      position: 5,
      record: {
        order_id: "",
        customer_email: "eve@example",
        order_date: "2026-03-04",
        currency: "JPY",
        amount: "5.00",
        status: "paid",
      },
    },
    "2026-03-10",
  );
  expect(result).toEqual({
    ok: false,
    source: "csv",
    position: 5,
    order_id: null,
    reasons: ["order_id is missing", "customer_email is not valid", "currency is not supported"],
  });
});
