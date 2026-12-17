const API_URL = "https://www.okx.com";
const PATH = "/api/v5/trade/fills-history";
const PAGE_SIZE = 100;

const base64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));

async function sign(secret, message) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
}

export async function loadSpot({ key, secret, passphrase, days, signal }) {
  if (![key, secret, passphrase].every((value) => typeof value === "string" && value.length > 0)) throw new TypeError("Cần nhập đủ API key, secret và passphrase.");
  if (!Number.isInteger(days) || days < 1 || days > 89) throw new RangeError("days phải là số nguyên từ 1 đến 89.");

  const end = Date.now();
  const begin = end - days * 86400000;
  const rows = new Map();
  let after;

  for (;;) {
    const params = new URLSearchParams({ instType: "SPOT", begin: String(begin), end: String(end), limit: String(PAGE_SIZE) });
    if (after) params.set("after", after);
    const requestPath = `${PATH}?${params}`;
    const timestamp = new Date().toISOString();
    const signature = await sign(secret, `${timestamp}GET${requestPath}`);
    const response = await fetch(`${API_URL}${requestPath}`, {
      method: "GET",
      redirect: "error", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.any([AbortSignal.timeout(30000), ...(signal ? [signal] : [])]),
      headers: { "OK-ACCESS-KEY": key, "OK-ACCESS-SIGN": signature, "OK-ACCESS-TIMESTAMP": timestamp, "OK-ACCESS-PASSPHRASE": passphrase, "Content-Type": "application/json" },
    });
    if (!response.ok) throw new Error(`OKX HTTP ${response.status}`);
    const payload = await response.json();
    if (!payload || payload.code !== "0" || !Array.isArray(payload.data)) throw new Error(`OKX API error: ${/^\d+$/.test(payload?.code) ? payload.code : "phản hồi không hợp lệ"}`);
    const page = payload.data;
    for (const fill of page) {
      if (typeof fill.billId !== "string" || !/^\d+$/.test(fill.billId) || !/^\d+$/.test(fill.ts) || !/^[A-Z0-9]+-[A-Z0-9]+$/.test(fill.instId) || !["buy", "sell"].includes(fill.side) || !/^\d+(?:\.\d+)?$/.test(fill.fillSz) || !/^\d+(?:\.\d+)?$/.test(fill.fillPx)) throw new Error("OKX trả về giao dịch không hợp lệ.");
      const time = Number(fill.fillTime);
      if (!/^\d{13}$/.test(fill.fillTime) || !Number.isSafeInteger(time)) throw new Error("OKX trả về thời gian không hợp lệ.");
      if (time >= begin && time <= end) rows.set(fill.billId, { id: fill.billId, time, pair: fill.instId, side: fill.side, qty: fill.fillSz, price: fill.fillPx });
    }
    if (page.length < PAGE_SIZE) break;
    const next = page.at(-1)?.billId;
    if (!next || (after && BigInt(next) >= BigInt(after))) throw new Error("OKX phân trang không tiến triển.");
    after = next;
    await new Promise((resolve) => setTimeout(resolve, 210));
  }

  return [...rows.values()].sort((a, b) => a.time - b.time || a.id.localeCompare(b.id));
}
