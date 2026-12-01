// Hàm máy chủ (Vercel): AFFILIATE Affitor (chương trình 1415) — ghi LEAD và SALE từ máy chủ.
// Khoá API chỉ nằm ở biến môi trường, KHÔNG bao giờ đưa xuống trình duyệt, không ghi vào mã:
//   AFFITOR_API_KEY   = khoá chương trình (anh Phong tự dán ở Vercel → Settings → Environment Variables)
//   QUAN_TRI_MAT_KHAU = mật khẩu trang /ban-hang.html (anh tự đặt) — để ghi đơn PRO đã thu tiền
//   AFFITOR_API_BASE  = (tuỳ chọn) mặc định https://api.affitor.com
//
// GET  /api/affitor                       → {bat:true|false}
// POST /api/affitor {viec:"lead", ma, click_id}          → khách bấm "Nhắn Zalo mở PRO" (đến từ link partner)
// POST /api/affitor {viec:"sale", ma, so_tien, mat_khau} → anh ghi đơn PRO đã nhận tiền (VND)
// POST /api/affitor {viec:"kiem-tra", mat_khau}          → xem các cổng sẵn sàng của Affitor (không lộ khoá)
"use strict";

const API = (process.env.AFFITOR_API_BASE || "https://api.affitor.com").replace(/\/+$/, "");
const MA_HOP_LE = /^SP[A-Z0-9]{6}$/;
const lich = new Map(); // giới hạn lead theo IP: 10 lượt / 10 phút

function tra(res, code, obj) { res.statusCode = code; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.end(JSON.stringify(obj)); }
function docBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try { return JSON.parse(req.body || "{}"); } catch (e) { return {}; }
}
function conLuot(ip) {
  const now = Date.now(), ds = (lich.get(ip) || []).filter((t) => t > now - 600000);
  if (ds.length >= 10) return false; ds.push(now); lich.set(ip, ds); return true;
}
function dungMatKhau(nhap) {
  const crypto = require("crypto"), that = process.env.QUAN_TRI_MAT_KHAU || "";
  if (!that || typeof nhap !== "string") return false;
  const a = crypto.createHash("sha256").update(nhap).digest(), b = crypto.createHash("sha256").update(that).digest();
  return crypto.timingSafeEqual(a, b);
}
async function goiAffitor(duong, method, body) {
  const r = await fetch(API + duong, {
    method, headers: { Authorization: "Bearer " + process.env.AFFITOR_API_KEY, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { status: r.status, j };
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const bat = !!process.env.AFFITOR_API_KEY;
  if (req.method === "GET") return tra(res, 200, { bat });
  if (req.method !== "POST") return tra(res, 405, { loi: "chi-nhan-post" });
  if (!bat) return tra(res, 503, { loi: "chua-co-khoa-affitor" });
  const b = docBody(req), viec = b.viec;
  try {
    if (viec === "lead") {
      const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
      if (!conLuot(ip)) return tra(res, 429, { loi: "qua-nhieu-luot" });
      const ma = String(b.ma || ""), click = String(b.click_id || "");
      if (!MA_HOP_LE.test(ma) || !click || click.length > 120) return tra(res, 400, { loi: "thieu-ma-hoac-click" });
      const r = await goiAffitor("/api/v1/track/lead", "POST", { click_id: click, customer_key: ma });
      return tra(res, r.status < 300 ? 200 : 502, { ok: r.status < 300, status: r.status });
    }
    if (!dungMatKhau(b.mat_khau)) return tra(res, 401, { loi: "sai-mat-khau" });
    if (viec === "sale") {
      const ma = String(b.ma || "").trim().toUpperCase(), tien = Math.round(Number(b.so_tien));
      if (!MA_HOP_LE.test(ma)) return tra(res, 400, { loi: "ma-khach-khong-dung" });
      if (!(tien >= 1000 && tien <= 100000000)) return tra(res, 400, { loi: "so-tien-khong-dung" });
      const r = await goiAffitor("/api/v1/track/sale", "POST", {
        transaction_id: "studio-poster-pro-" + ma, customer_key: ma, amount_cents: tien, currency: "VND",
        sale_type: "payment", provider: "other",
      });
      const d = (r.j && (r.j.data || r.j)) || {};
      if (r.status === 409) return tra(res, 200, { ok: true, trung: true });
      if (r.status >= 300) return tra(res, 502, { ok: false, status: r.status, loi: (r.j && r.j.error && (r.j.error.code || r.j.error.message)) || "loi-affitor" });
      return tra(res, 200, { ok: true, attributed: d.attributed !== false });
    }
    if (viec === "kiem-tra") {
      const r = await goiAffitor("/api/v1/programs/me/readiness", "GET");
      if (r.status >= 300 || !r.j) return tra(res, 502, { ok: false, status: r.status });
      const g = r.j.gates || {}, cong = {};
      Object.keys(g).forEach((k) => { cong[k] = { status: g[k].status, next_action: g[k].next_action || null, detail: g[k].detail || null }; });
      return tra(res, 200, { ok: true, state: r.j.state, integration_verified: r.j.integration_verified, blocker: r.j.blocker, cong, counts_24h: r.j.counts_24h });
    }
    return tra(res, 400, { loi: "viec-khong-ro" });
  } catch (e) {
    return tra(res, 502, { loi: "khong-goi-duoc-affitor" });
  }
};
