// Runs one batch: extract -> transform -> load. Already wired up; you don't need to change this
// file. Your work is in extract.ts, transform.ts and load.ts.
import { readFileSync } from "node:fs";
import type { DatabaseSync } from "node:sqlite";
import { extract } from "./extract.ts";
import { load } from "./load.ts";
import { transform } from "./transform.ts";
import type { LoadResult } from "./warehouse.ts";

export type Batch = { batchId: string; csv: string; feed: string };

/** Loads one batch. `clock` gives the current time: never read the real clock in the rules. */
export function runPipeline(db: DatabaseSync, batch: Batch, clock: () => Date): LoadResult {
  const today = clock().toISOString().slice(0, 10);
  const transformed = extract(batch.csv, batch.feed).map((c) => transform(c, today));
  return load(db, batch.batchId, transformed, clock);
}

/** The sample batch in data/: the shop's CSV export and the marketplace's JSON feed. */
export function sampleBatch(batchId = "2026-03-10"): Batch {
  const read = (file: string) => readFileSync(new URL(`../data/${file}`, import.meta.url), "utf8");
  return { batchId, csv: read("orders.csv"), feed: read("orders-feed.json") };
}
