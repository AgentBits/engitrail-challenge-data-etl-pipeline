// Transform: check and normalise one candidate. Every rule and reason is in the README.
import type { Candidate, Transformed } from "./warehouse.ts";

/**
 * Turns one candidate into a normalised order, or a reject with every reason in the README's
 * order. `today` (YYYY-MM-DD, UTC) comes from the injected clock: an order dated after it is
 * in the future.
 */
export function transform(candidate: Candidate, today: string): Transformed {
  // Hint: first pull the six raw values out of the record (the CSV and the feed name them
  // differently), then check each field with a small function that returns either a value or a
  // reason. Collect every reason before deciding. Money is integer cents: never parse it with
  // parseFloat (0.29 * 100 is 28.999999999999996).
  throw new Error("transform isn't built yet");
}
