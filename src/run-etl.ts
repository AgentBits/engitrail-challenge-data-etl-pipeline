// Try the pipeline by hand: npm run etl
import { runPipeline, sampleBatch } from "./pipeline.ts";
import { dump, openWarehouse } from "./warehouse.ts";

const db = openWarehouse();
const clock = () => new Date("2026-03-10T06:00:00.000Z");
console.log("first run: ", runPipeline(db, sampleBatch(), clock));
console.log("second run:", runPipeline(db, sampleBatch(), clock));
console.table(dump(db, "orders"));
console.table(dump(db, "rejects"));
