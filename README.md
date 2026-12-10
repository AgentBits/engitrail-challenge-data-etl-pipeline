# EngiTrail data challenge: An order pipeline you can run twice

A practice challenge from the [EngiTrail](https://engitrail.com) data track. Level: **Intermediate**.
Interview type: **coding**.

## The problem

A small shop sells on its own website and on a marketplace. Every night two files arrive: the
website's orders as a CSV export (`data/orders.csv`) and the marketplace's orders as a JSON feed
(`data/orders-feed.json`). Until now someone pasted both into a spreadsheet. Last week the job was
run twice by mistake and the finance report counted every order twice; the week before, it stopped
halfway and left half a night's orders behind. Bad rows were simply deleted, so nobody could say
which orders were missing or why.

Build the pipeline that loads them into the warehouse (an SQLite database, `src/warehouse.ts`):

| File               | What you build                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------- |
| `src/extract.ts`   | `extract(csv, feed)`: both sources as candidates, each with its `source` and `position`.          |
| `src/transform.ts` | `transform(candidate, today)`: a normalised `Order`, or a reject with every reason.               |
| `src/load.ts`      | `load(db, batchId, transformed, clock)`: upserts and rejects in one transaction, with the counts. |

`src/pipeline.ts` already wires them together (`runPipeline(db, batch, clock)`), `src/csv.ts` is a
CSV parser you can use as it is, and `npm run etl` runs the sample batch twice and prints the tables.

### Extract

- CSV: `parseCsv(csv)` gives one object per row, keyed by the header (`order_id`, `customer_email`,
  `order_date`, `currency`, `amount`, `status`). A ragged row makes it throw; let that error through.
- Feed: `JSON.parse(feed)`. Not valid JSON: throw `feed is not valid JSON`. Not an object with an
  `orders` array: throw `feed has no orders array`. Each item is kept as it is, whatever it is.
- Candidates: every CSV row first, then every feed item, in file order. `position` counts from 1
  within each source (CSV row 1 is the first row after the header).

### Transform

The feed names things differently. Read the six values like this:

| Field            | CSV column       | Feed item            |
| ---------------- | ---------------- | -------------------- |
| `order_id`       | `order_id`       | `id`                 |
| `customer_email` | `customer_email` | `customer.email`     |
| `order_date`     | `order_date`     | `placed_at`          |
| `currency`       | `currency`       | `total.currency`     |
| amount           | `amount`         | `total.amount_cents` |
| `status`         | `status`         | `status`             |

A value is **missing** when it's absent, `null`, or text that is empty after trimming (a feed item
whose `customer` is `null` has a missing email). Then each field is checked, in this order, with
exactly this wording:

| Field            | Rule (after trimming text)                                                                                                                                                                                                                                                                                                   | Reasons                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `order_id`       | Text, upper-cased, `ORD-` then 4 to 8 digits: `ord-1002` becomes `ORD-1002`.                                                                                                                                                                                                                                                 | `order_id is missing` / `order_id is not valid`                                     |
| `customer_email` | Text, lower-cased. Exactly one `@` with something before it, no whitespace, and a domain with at least one dot and no empty part.                                                                                                                                                                                            | `customer_email is missing` / `customer_email is not valid`                         |
| `order_date`     | CSV: `YYYY-MM-DD`, a date that exists. Feed: a timestamp `YYYY-MM-DDTHH:MM:SS`, optional `.` and 1-3 digits, then `Z` or an offset `+HH:MM` / `-HH:MM` (hours up to 14); the order's date is its **UTC** date, so `2026-03-08T00:30:00+01:00` is `2026-03-07`. A date after `today` (the clock's UTC date) is in the future. | `order_date is missing` / `order_date is not valid` / `order_date is in the future` |
| `currency`       | Text, upper-cased: `GBP`, `EUR` or `USD`.                                                                                                                                                                                                                                                                                    | `currency is missing` / `currency is not supported`                                 |
| amount           | Stored as `amount_cents`, an integer. CSV: whole units with up to 2 decimals and nothing else (`12`, `12.5`, `12.50`; not `1,200.00`, `-3`, `12.345`): `12.5` is 1250. Feed: `amount_cents` must already be a whole number of 0 or more (a JSON number, not text). 0 is allowed.                                             | `amount is missing` / `amount is not valid`                                         |
| `status`         | Text, lower-cased: `placed`, `paid`, `shipped` or `cancelled`.                                                                                                                                                                                                                                                               | `status is missing` / `status is not valid`                                         |

A record with any reason is rejected with **every** reason, in that order. A feed item that isn't
an object (a string, a number, an array, `null`) is rejected with the single reason
`record is not an object`. A reject's `order_id` is the record's order id trimmed, as sent (not
upper-cased), when it is a non-empty string; otherwise `null`.

### Load

All in **one transaction**. If anything fails (any error at all), roll it back and throw the error:
the warehouse must look exactly as it did before the run.

1. **Rejects:** delete the rows of this `batchId` from `rejects`, then insert one row per rejected
   record: `batch_id`, `source`, `position`, `order_id` and `reasons` joined with `"; "`. Re-running
   a batch replaces its rejects; other batches' rejects stay.
2. **Orders:** if an `order_id` appears more than once among the good records of a run, the **last**
   one wins (CSV rows come before feed items). Then for each order id:
   - not in `orders`: insert it, with `loaded_at` set to `clock().toISOString()`: **inserted**;
   - in `orders` with all five other fields equal: leave the row exactly as it is, `loaded_at`
     included: **unchanged**;
   - in `orders` with any field different: update the fields and set `loaded_at` to the clock's time:
     **updated**.
3. Orders that aren't in this batch stay as they are: the pipeline never deletes orders.
4. Return `{ inserted, updated, unchanged, rejected }`. The first three count distinct order ids;
   `rejected` counts reject rows.

So a re-run of the same batch, at any later time, changes nothing: same rows, same `loaded_at`, same
rejects.

## Constraints

- Work in `src/extract.ts`, `src/transform.ts` and `src/load.ts`. Don't change the other files in
  `src/`, the schema, or the exported names and types.
- Use the `clock` you're given; never read the real clock (`new Date()` with no argument,
  `Date.now()`).
- Money is integer cents all the way: don't turn `amount` into cents with `parseFloat` or `* 100`.
- Use plain TypeScript and Node's built-in `node:sqlite`: no extra packages.
- Don't write answers in for particular values: EngiTrail checks the rules with other batches.

## Done means

- Every record ends up as an order or a reject; rejects carry every reason, in the stated order and
  wording.
- CSV and feed records are normalised to the same order shape, amounts in exact cents and feed dates
  as UTC dates.
- Running the same batch twice leaves the same rows and the same counts; a changed order is updated
  and an unchanged one isn't touched.
- A failure partway through a load leaves no part of the batch behind.
- The starter tests and the template's own tests pass, and `npm run typecheck` is clean.

## Getting started

New to this? You need [Node.js](https://nodejs.org) 22.18 or newer. Then:

```sh
npm ci
npm test            # the starter tests fail until you build the pipeline
npm run typecheck
npm run etl         # run the sample batch twice and print the tables
```

1. On GitHub, click **Use this template** to make your own copy of this repository.
2. In EngiTrail, open the challenge and connect your copy.
3. Plan your approach on the challenge's Plan board, then build it on the branch EngiTrail
   creates and open a pull request.

When you submit, EngiTrail runs these tests plus extra checks of the same rules on the commit you
submit. Their code isn't shown, so build to the rules above rather than to the tests.
