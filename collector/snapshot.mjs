import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { decodeTripFeed } from "../js/realtime.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = path.join(ROOT, "collector", "data");
const TRANSIT_PATH = path.join(ROOT, "data", "transit.json");

const FEED_BASE = "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/";
const TARGET_FEEDS = ["nyct%2Fgtfs", "nyct%2Fgtfs-ace"];

async function run() {
  const transit = JSON.parse(fs.readFileSync(TRANSIT_PATH, "utf8"));
  const stopIndex = new Map(transit.stops.id.map((id, s) => [id, s]));
  const stopIds = transit.stops.id;

  const fetchedAt = new Date();
  const dateKey = fetchedAt.toISOString().slice(0, 10);
  const outFile = path.join(DATA_DIR, `${dateKey}.csv`);

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const writeHeader = !fs.existsSync(outFile);
  const rows = [];
  if (writeHeader) {
    rows.push("fetched_at,feed_timestamp,feed_id,route_id,trip_id,stop_id,predicted_time");
  }

  for (const feedId of TARGET_FEEDS) {
    const res = await fetch(FEED_BASE + feedId, { cache: "no-store" });
    if (!res.ok) {
      console.error(`Failed ${feedId}: HTTP ${res.status}`);
      continue;
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    const { timestamp, trips } = decodeTripFeed(bytes, stopIndex);
    const feedTsIso = timestamp ? new Date(timestamp * 1000).toISOString() : "";

    for (const trip of trips.values()) {
      for (const stop of trip.stops) {
        const stopCode = stopIds[stop.stop] ?? "";
        const predIso = new Date(stop.time).toISOString();
        rows.push(
          `${fetchedAt.toISOString()},${feedTsIso},${decodeURIComponent(feedId)},${trip.route},${trip.id},${stopCode},${predIso}`
        );
      }
    }
    console.log(`${decodeURIComponent(feedId)}: ${trips.size} active trips`);
  }

  fs.appendFileSync(outFile, rows.join("\n") + "\n", "utf8");
  console.log(`Appended ${rows.length - (writeHeader ? 1 : 0)} rows to ${path.relative(ROOT, outFile)}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});