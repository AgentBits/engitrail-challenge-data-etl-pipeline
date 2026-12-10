// Extract: read both sources into candidates. Rules are in the README.
import { parseCsv } from "./csv.ts";
import type { Candidate } from "./warehouse.ts";

/**
 * Reads the CSV export (with the parseCsv helper) and the JSON feed into candidates: every CSV
 * row first, then every feed item, each with its source and its position (from 1).
 * Throws when the feed isn't valid JSON or has no `orders` array.
 */
export function extract(csv: string, feed: string): Candidate[] {
  // Hint: parseCsv(csv) already gives one object per row. JSON.parse throws on bad JSON: catch it
  // and throw your own Error with the README's message. Array.isArray checks for the orders array.
  void parseCsv;
  throw new Error("extract isn't built yet");
}
