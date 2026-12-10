// The warehouse database and the types the pipeline passes around. You don't need to change this
// file. The database lives in memory (node:sqlite), so every test starts from an empty warehouse.
import { DatabaseSync } from "node:sqlite";

/** An order that passed every rule, normalised, ready to load. */
export type Order = {
  order_id: string;
  customer_email: string;
  /** YYYY-MM-DD */
  order_date: string;
  currency: "GBP" | "EUR" | "USD";
  amount_cents: number;
  status: "placed" | "paid" | "shipped" | "cancelled";
};

/** One record as extracted, before any checks. `position` counts from 1 within its source. */
export type Candidate =
  | { source: "csv"; position: number; record: Record<string, string> }
  | { source: "json"; position: number; record: unknown };

/** What transform makes of one candidate. */
export type Transformed =
  | { ok: true; source: Candidate["source"]; position: number; order: Order }
  | {
      ok: false;
      source: Candidate["source"];
      position: number;
      /** The order_id as sent (trimmed) when it's a non-empty string, otherwise null. */
      order_id: string | null;
      reasons: string[];
    };

/** What one run did. inserted + updated + unchanged counts distinct order ids. */
export type LoadResult = { inserted: number; updated: number; unchanged: number; rejected: number };

export const SCHEMA = `
CREATE TABLE orders (
  order_id       TEXT PRIMARY KEY,
  customer_email TEXT NOT NULL,
  order_date     TEXT NOT NULL,
  currency       TEXT NOT NULL CHECK (currency IN ('GBP', 'EUR', 'USD')),
  amount_cents   INTEGER NOT NULL CHECK (amount_cents >= 0),
  status         TEXT NOT NULL CHECK (status IN ('placed', 'paid', 'shipped', 'cancelled')),
  loaded_at      TEXT NOT NULL
) STRICT;

CREATE TABLE rejects (
  batch_id TEXT NOT NULL,
  source   TEXT NOT NULL CHECK (source IN ('csv', 'json')),
  position INTEGER NOT NULL,
  order_id TEXT,
  reasons  TEXT NOT NULL,
  PRIMARY KEY (batch_id, source, position)
) STRICT;
`;

/** A fresh, empty warehouse in memory. */
export function openWarehouse(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  return db;
}

export type Row = Record<string, string | number | null>;

/** Every row of a table as plain objects, in primary-key order. Handy in tests. */
export function dump(db: DatabaseSync, table: "orders" | "rejects"): Row[] {
  const order = table === "orders" ? "order_id" : "batch_id, source, position";
  return db
    .prepare(`SELECT * FROM ${table} ORDER BY ${order}`)
    .all()
    .map((row) => ({ ...row }) as Row);
}
