import assert from "node:assert/strict";
import { decodeTripFeed } from "../js/realtime.js";

// Minimal valid GTFS-realtime FeedMessage with ONLY FeedHeader.timestamp = 1700000000
// Field 1 (FeedHeader, wire type 2 -> tag 0x0a), length 6:
//   Sub-field 3 (timestamp, wire type 0 -> tag 0x18), varint(1700000000)
const sampleBytes = new Uint8Array([
  0x0a, 0x06,
  0x18, 0x80, 0xe2, 0xcf, 0xaa, 0x06,
]);

const { timestamp, trips } = decodeTripFeed(sampleBytes, new Map());

assert.equal(timestamp, 1700000000, "FeedHeader.timestamp should be parsed from field 3");
assert.equal(trips.size, 0, "Empty feed should return 0 trips");

console.log("PASS: decodeTripFeed parses FeedHeader.timestamp accurately");