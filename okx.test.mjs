import test from "node:test";
import assert from "node:assert/strict";
import { loadSpot } from "./okx.js";

const credentials = { key: "key", secret: "secret", passphrase: "pass", days: 7 };
const fill = (billId, ts = String(Date.now()), overrides = {}) => ({ billId, ts, fillTime: ts, instId: "BTC-USDT", side: "buy", fillSz: "0.01", fillPx: "65000.10", ...overrides });
const json = (data, code = "0") => new Response(JSON.stringify({ code, msg: "", data }), { status: 200 });

test("signs fixed-host requests, pages, filters dates and deduplicates fills", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  const inRange = Date.now() - 1000;
  globalThis.fetch = async (url, options) => {
    requests.push({ url: new URL(url), options });
    const page = requests.length === 1
      ? Array.from({ length: 100 }, (_, i) => fill(String(1000 - i), String(inRange + i)))
      : [fill("800", String(inRange - 8 * 86400000)), fill("901", String(inRange + 99))];
    return json(page);
  };
  try {
    const rows = await loadSpot(credentials);
    assert.equal(requests.length, 2);
    assert.equal(requests[0].url.origin, "https://www.okx.com");
    assert.equal(requests[0].url.pathname, "/api/v5/trade/fills-history");
    assert.equal(requests[0].url.searchParams.get("instType"), "SPOT");
    assert.equal(requests[0].url.searchParams.get("limit"), "100");
    assert.equal(requests[1].url.searchParams.get("after"), "901");
    assert.equal(requests[0].options.redirect, "error");
    assert.match(requests[0].options.headers["OK-ACCESS-SIGN"], /^[A-Za-z0-9+/]+=*$/);
    assert.equal(rows.length, 100);
    assert.equal(rows.at(-1).id, "901");
    assert.deepEqual(rows.at(-1), { id: "901", time: inRange + 99, pair: "BTC-USDT", side: "buy", qty: "0.01", price: "65000.10" });
  } finally { globalThis.fetch = originalFetch; }
});

test("validates inputs, API errors and malformed fills", async () => {
  await assert.rejects(loadSpot({ ...credentials, days: 90 }), RangeError);
  await assert.rejects(loadSpot({ ...credentials, secret: "" }), TypeError);
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => json([], "50100");
    await assert.rejects(loadSpot(credentials), /OKX API error/);
    globalThis.fetch = async () => json([fill("bad-id")]);
    await assert.rejects(loadSpot(credentials), /giao dịch không hợp lệ/);
    globalThis.fetch = async () => new Response("", { status: 429 });
    await assert.rejects(loadSpot(credentials), /HTTP 429/);
  } finally { globalThis.fetch = originalFetch; }
});

test("uses execution time, even when OKX generated the record on the next day", async () => {
  const originalFetch = globalThis.fetch;
  const midnight = Math.floor((Date.now() + 7 * 3600000) / 86400000) * 86400000 - 7 * 3600000 - 86400000;
  try {
    globalThis.fetch = async () => json([fill("10", String(midnight), { fillTime: String(midnight - 1) })]);
    assert.equal((await loadSpot(credentials))[0].time, midnight - 1);
    globalThis.fetch = async () => json([fill("10", String(midnight), { fillTime: "invalid" })]);
    await assert.rejects(loadSpot(credentials), /thời gian/);
  } finally { globalThis.fetch = originalFetch; }
});
