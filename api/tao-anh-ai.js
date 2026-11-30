// Hàm máy chủ (Vercel): DỰNG CẢNH AI cho poster bằng Gemini (tạo ảnh có tham chiếu sản phẩm).
// TỐN PHÍ mỗi ảnh → mặc định TẮT. Chỉ bật khi anh Phong duyệt: đặt biến môi trường
//   BAT_ANH_AI=1  và  GEMINI_API_KEY=<khoá>   (khoá chỉ nằm ở biến môi trường, không ghi vào mã).
// GET  /api/tao-anh-ai  → {bat:true|false}
// POST /api/tao-anh-ai  {anh:dataURL png, lenh:"câu lệnh", kho:"4:5"} → {anh:dataURL}
"use strict";

const MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
const GIOI_HAN_IP = 3;     // lượt / 10 phút / người dùng
const GIOI_HAN_TONG = 20;  // lượt / 10 phút cả app
const lich = { tong: [], ip: new Map() };

function batChua() { return process.env.BAT_ANH_AI === "1" && !!process.env.GEMINI_API_KEY; }
function conLuot(ip) {
  const now = Date.now(), cu = now - 600000;
  lich.tong = lich.tong.filter((t) => t > cu);
  const ds = (lich.ip.get(ip) || []).filter((t) => t > cu);
  if (lich.tong.length >= GIOI_HAN_TONG || ds.length >= GIOI_HAN_IP) return false;
  lich.tong.push(now); ds.push(now); lich.ip.set(ip, ds); return true;
}
function tra(res, code, obj) { res.statusCode = code; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.end(JSON.stringify(obj)); }

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return tra(res, 200, { bat: batChua() });
  if (req.method !== "POST") return tra(res, 405, { loi: "chi-nhan-post" });
  if (!batChua()) return tra(res, 503, { loi: "chua-bat" });
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  if (!conLuot(ip)) return tra(res, 429, { loi: "qua-nhieu-luot" });
  try {
    const body = typeof req.body === "object" && req.body ? req.body : JSON.parse(req.body || "{}");
    const m = String(body.anh || "").match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!m || m[2].length > 4_000_000) return tra(res, 400, { loi: "anh-khong-hop-le" });
    const lenh = String(body.lenh || "").slice(0, 4000);
    const kho = ["4:5", "1:1", "9:16"].includes(body.kho) ? body.kho : "4:5";
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ inline_data: { mime_type: m[1], data: m[2] } }, { text: lenh }] }],
        generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: kho } },
      }),
      signal: AbortSignal.timeout(55000),
    });
    if (!r.ok) return tra(res, 502, { loi: "ai-" + r.status });
    const j = await r.json();
    const p = (j?.candidates?.[0]?.content?.parts || []).find((x) => x.inlineData || x.inline_data);
    const d = p && (p.inlineData || p.inline_data);
    if (!d) return tra(res, 502, { loi: "ai-khong-tra-anh" });
    return tra(res, 200, { anh: `data:${d.mimeType || d.mime_type || "image/png"};base64,${d.data}` });
  } catch (e) {
    return tra(res, 502, { loi: "ai-loi" });
  }
};
