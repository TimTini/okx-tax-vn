import { loadSpot } from './okx.js';

const byId = (id) => document.getElementById(id);
const state = { trades: [], rates: new Map(), source: '' };
const taxStart = Date.parse('2026-07-01T00:00:00+07:00');
const fmt = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 8 });
const money = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

// Decimal multiplication stays exact until the final display conversion.
function multiply(a, b) {
  const parts = [String(a), String(b)].map((v) => {
    if (!/^\d+(?:\.\d+)?$/.test(v)) throw new Error('Số thập phân không hợp lệ');
    const [whole, fraction = ''] = v.split('.');
    return [BigInt(whole + fraction), fraction.length];
  });
  const raw = String(parts[0][0] * parts[1][0]);
  const scale = parts[0][1] + parts[1][1];
  const padded = raw.padStart(scale + 1, '0');
  return scale ? `${padded.slice(0, -scale)}.${padded.slice(-scale)}` : padded;
}
function addDecimal(a, b) {
  const values = [a, b].map(v => { const [whole, fraction = ''] = String(v).split('.'); return [BigInt(whole + fraction), fraction.length]; });
  const scale = Math.max(...values.map(v => v[1]));
  const total = values.reduce((n, [v, s]) => n + v * 10n ** BigInt(scale - s), 0n);
  const padded = String(total).padStart(scale + 1, '0');
  return scale ? `${padded.slice(0, -scale)}.${padded.slice(-scale)}` : padded;
}
function perThousand(value) {
  const [whole, fraction = ''] = String(value).split('.');
  const scale = fraction.length + 3;
  const digits = `${whole}${fraction}`.padStart(scale + 1, '0');
  return `${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}
function number(value) { return Number(value || 0); }
function esc(value) { return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function pairParts(pair) { const [base, quote] = String(pair).split('-'); return [base, quote]; }
function validTrade(t) {
  return t && typeof t.id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(t.id) && Number.isSafeInteger(t.time) && t.time >= 1e12 && t.time < 1e13 && t.qty?.length <= 48 && t.price?.length <= 48 && /^[A-Z0-9]{1,20}-[A-Z0-9]{1,20}$/.test(t.pair) && ['buy', 'sell'].includes(t.side) && /^\d+(?:\.\d+)?$/.test(String(t.qty)) && Number(t.qty) > 0 && /^\d+(?:\.\d+)?$/.test(String(t.price)) && Number(t.price) > 0;
}
function setTrades(trades, source) {
  if (!trades.every(validTrade)) throw new Error('Giao dịch không hợp lệ.');
  if (new Set(trades.map(t => t.id)).size !== trades.length) throw new Error('Trùng ID giao dịch. Kiểm tra lại file CSV.');
  byId('period').value = 'all';
  state.rates.clear();
  if (source === 'dữ liệu mẫu') {
    state.rates.set('USDT', '26000');
    state.rates.set('BTC', '1560000000');
  }
  state.trades = trades.map(t => ({ ...t, id: String(t.id), time: Number(t.time), qty: String(t.qty), price: String(t.price) })).sort((a, b) => b.time - a.time);
  state.source = source;
  const quotes = new Set(state.trades.map(t => pairParts(t.pair)[1]));
  for (const quote of quotes) if (!state.rates.has(quote)) state.rates.set(quote, '');
  render();
}
function eligible(t) { return t.time >= taxStart; }
function estimate(t) {
  if (!eligible(t)) return null;
  const rate = state.rates.get(pairParts(t.pair)[1]);
  if (!rate || rate.length > 40 || !/^\d+(?:\.\d+)?$/.test(rate) || Number(rate) <= 0) return null;
  return perThousand(multiply(multiply(t.qty, t.price), rate));
}
function updateTax(trades) {
  let sum = '0', count = 0;
  const missing = new Set(), taxByAsset = new Map();
  for (const t of trades) {
    if (!eligible(t)) continue;
    const tax = estimate(t);
    if (tax === null) missing.add(pairParts(t.pair)[1]);
    else {
      const [base, quote] = pairParts(t.pair);
      const asset = t.side === 'buy' ? quote : base;
      taxByAsset.set(asset, addDecimal(taxByAsset.get(asset) || '0', tax));
      sum = addDecimal(sum, tax);
      count++;
    }
  }
  for (const cell of document.querySelectorAll('[data-tax-asset]')) {
    const tax = taxByAsset.get(cell.dataset.taxAsset);
    cell.textContent = tax ? money.format(tax) + ' ₫' : '—';
  }
  byId('tax-total').textContent = count ? money.format(sum) + ' ₫' : '—';
  byId('coverage').textContent = missing.size ? 'Thiếu tỷ giá ' + [...missing].join(', ') + ' · Chưa tính đủ' :
    trades.length ? 'Đã tính ' + count + '/' + trades.length + ' giao dịch từ 01/07/2026' : '0,1% giá trị chuyển nhượng';
}
function dateText(ms) { return new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(ms); }
function filteredTrades() {
  const p = byId('period').value;
  if (p === 'all') return state.trades;
  const cutoff = Date.now() - Number(p) * 86400000;
  return state.trades.filter(t => t.time >= cutoff);
}
function render() {
  const trades = filteredTrades();
  byId('trade-count').textContent = fmt.format(trades.length);
  byId('data-status').textContent = state.trades.length ? `${state.trades.length} giao dịch · ${state.source}` : 'Chưa có giao dịch';
  byId('export').disabled = !trades.length;
  byId('clear').disabled = !state.trades.length;
  const received = new Map(), transferred = new Map();
  for (const t of trades) {
    const [base, quote] = pairParts(t.pair);
    const assetIn = t.side === 'buy' ? base : quote;
    const assetOut = t.side === 'buy' ? quote : base;
    const amountIn = t.side === 'buy' ? t.qty : multiply(t.qty, t.price);
    const amountOut = t.side === 'buy' ? multiply(t.qty, t.price) : t.qty;
    received.set(assetIn, (received.get(assetIn) || 0) + number(amountIn));
    transferred.set(assetOut, (transferred.get(assetOut) || 0) + number(amountOut));
  }
  byId('received-total').textContent = [...received].map(([a, v]) => `${fmt.format(v)} ${a}`).join(' · ') || '—';
  byId('table-footer').textContent = `Hiển thị ${Math.min(trades.length,100)}/${trades.length} giao dịch · Xuất CSV để xem chi tiết thuế`;
  byId('trade-rows').innerHTML = trades.length ? trades.slice(0, 100).map(t => `<tr><td>${dateText(t.time)}</td><td class="pair">${esc(t.pair)}</td><td class="side ${t.side}">${t.side === 'buy' ? 'Mua' : 'Bán'}</td><td class="num qty">${esc(t.qty)} ${esc(pairParts(t.pair)[0])}</td><td class="num price">${esc(t.price)} ${esc(pairParts(t.pair)[1])}</td><td class="num value">${esc(multiply(t.qty, t.price))} ${esc(pairParts(t.pair)[1])}</td></tr>`).join('') : '<tr><td colspan="6" class="empty"><span class="empty-icon">⌁</span><strong>Chưa có dữ liệu giao dịch</strong><span>Nhập CSV hoặc chọn Xem dữ liệu mẫu để bắt đầu.</span></td></tr>';
  byId('asset-list').innerHTML = [...new Set([...transferred.keys(), ...received.keys()])].map(a => `<div class="asset-row"><span class="asset-name">${esc(a)}</span><span class="asset-direction"><span class="sell">−${fmt.format(transferred.get(a) || 0)}</span> / <span class="buy">+${fmt.format(received.get(a) || 0)}</span></span><span class="asset-amount" data-tax-asset="${esc(a)}" title="Thuế ước tính"></span></div>`).join('') || '<div class="asset-empty">Các đồng coin sẽ hiển thị tại đây.</div>';
  updateTax(trades);
  byId('rate-fields').innerHTML = [...new Set(state.trades.map(t => pairParts(t.pair)[1]))].map(q => `<div class="rate-row"><label for="rate-${esc(q)}">1 ${esc(q)} <small>→ VND</small></label><input id="rate-${esc(q)}" data-quote="${esc(q)}" inputmode="decimal" value="${esc(state.rates.get(q) || '')}" placeholder="Nhập tỷ giá"></div>`).join('') || '<div class="rate-empty">Nhập giao dịch để thêm tỷ giá.</div>';
  byId('rate-fields').querySelectorAll('input').forEach(input => input.addEventListener('input', () => { state.rates.set(input.dataset.quote, input.value.trim()); updateTax(trades); }));
}
function toast(message) { const el = byId('toast'); el.textContent = message; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 3000); }
function csvCell(v) { return `"${String(v).replace(/"/g, '""')}"`; }
function parseCSV(text) {
  const rows = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/).map(line => { const out = []; let cell = '', quoted = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (c === '"' && quoted && line[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = !quoted; else if (c === ',' && !quoted) { out.push(cell); cell = ''; } else cell += c; } out.push(cell); return out; });
  const head = rows.shift()?.map(v => v.trim().toLowerCase());
  if (!head || ['id', 'time', 'pair', 'side', 'qty', 'price'].some(k => !head.includes(k))) throw new Error('CSV cần các cột id,time,pair,side,qty,price.');
  return rows.filter(r => r.some(Boolean)).map(r => Object.fromEntries(head.map((k, i) => [k, r[i]]))).map(t => ({ ...t, time: Number(t.time) }));
}
function download(name, content) { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' })); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }

const offline = location.protocol === 'file:';
for (const id of ['open-api', 'open-api-hero']) {
  const button = byId(id);
  if (offline) button.onclick = () => byId('api-dialog').showModal();
  else {
    button.textContent = id === 'open-api' ? 'Tải bản HTML ↓' : 'Tải bản kết nối OKX ↓';
    button.onclick = async () => {
      button.disabled = true;
      try {
        const res = await fetch('./okx-local.txt', { cache: 'no-store', redirect: 'error' });
        if (!res.ok) throw new Error();
        const bytes = await res.arrayBuffer();
        const hash = await crypto.subtle.digest('SHA-256', bytes);
        const hex = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
        if (hex !== document.querySelector('meta[name=client-hash]')?.content) throw new Error();
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([bytes], {type:'text/html'}));
        link.download = 'okx-local.html';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        toast('Mở file vừa tải để kết nối OKX trên máy.');
      } catch {
        toast('Tải hoặc kiểm tra SHA-256 thất bại. Hãy tải lại trang.');
      } finally { button.disabled = false; }
    };
  }
}
byId('period').onchange = render;
byId('demo').onclick = () => setTrades([
  { id: 'demo-1', time: Date.parse('2026-07-12T09:30:00+07:00'), pair: 'BTC-USDT', side: 'buy', qty: '0.015', price: '60000' },
  { id: 'demo-2', time: Date.parse('2026-07-14T14:05:00+07:00'), pair: 'ETH-USDT', side: 'buy', qty: '0.35', price: '3200' },
  { id: 'demo-3', time: Date.parse('2026-06-22T11:00:00+07:00'), pair: 'BTC-USDT', side: 'sell', qty: '0.004', price: '58000' },
  { id: 'demo-4', time: Date.parse('2026-07-17T17:20:00+07:00'), pair: 'ETH-BTC', side: 'sell', qty: '0.12', price: '0.052' },
], 'dữ liệu mẫu');
byId('csv-file').onchange = async e => { try { const rows = parseCSV(await e.target.files[0].text()); if (!rows.length || rows.some(t => !validTrade(t))) throw new Error('Có dòng giao dịch không hợp lệ. Thời gian phải là epoch mili giây; side là buy hoặc sell.'); setTrades(rows, 'CSV'); toast(`Đã nhập ${rows.length} giao dịch.`); } catch (err) { toast(err.message); } finally { e.target.value = ''; } };
byId('export').onclick = () => download('okx-spot.csv', ['id,time,pair,side,qty,price,tax_vnd', ...filteredTrades().map(t => [t.id, t.time, t.pair, t.side, t.qty, t.price, estimate(t) ?? ''].map(csvCell).join(','))].join('\r\n'));
byId('clear').onclick = () => { state.trades = []; state.rates.clear(); state.source = ''; render(); toast('Đã xóa dữ liệu trong phiên.'); };
if (!offline) byId('api-dialog').remove();
else {
let request;
byId('api-dialog').addEventListener('close', () => { request?.abort(); byId('api-form').reset(); byId('api-error').textContent = ''; });
byId('api-form').onsubmit = async e => {
  e.preventDefault();
  const submit = e.submitter || byId('api-form').querySelector('button');
  if (submit.disabled) return;
  submit.disabled = true;
  request = new AbortController();
  const data = new FormData(e.currentTarget), credentials = Object.fromEntries(['key', 'secret', 'passphrase'].map(k => [k, data.get(k)]));
  byId('api-error').textContent = 'Đang đọc dữ liệu spot…';
  try { const trades = await loadSpot({ ...credentials, signal: request.signal, days: Number(data.get('days')) }); if (request.signal.aborted) return; setTrades(trades, 'OKX'); byId('api-dialog').close(); toast(`Đã tải ${trades.length} giao dịch spot.`); }
  catch (err) { if (request.signal.aborted) return; byId('api-error').textContent = err.message || 'Không thể tải dữ liệu từ OKX.'; }
  finally { request = null; submit.disabled = false; byId('api-form').reset(); credentials.key = credentials.secret = credentials.passphrase = ''; }
};
}
render();
