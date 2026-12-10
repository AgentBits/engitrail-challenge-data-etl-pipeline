// Load: upsert the good orders and record the rejects, all in one transaction.
import type { DatabaseSync } from "node:sqlite";
import type { LoadResult, Transformed } from "./warehouse.ts";

/**
 * Loads one batch into the warehouse: replaces this batch's rejects, inserts new orders, updates
 * changed ones and leaves identical ones alone. All or nothing: on any error, roll back and throw.
 */
export function load(
  db: DatabaseSync,
  batchId: string,
  transformed: Transformed[],
  clock: () => Date,
): LoadResult {
  // Hint: db.exec("BEGIN"), then your writes, then db.exec("COMMIT"); in a catch, run
  // db.exec("ROLLBACK") and throw the error again. Use db.prepare(sql).get/run with ? parameters.
  // A Map from order_id to order keeps the last record for each id.
  throw new Error("load isn't built yet");
}
