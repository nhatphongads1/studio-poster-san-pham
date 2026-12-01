// Chạy thử trên máy (giống Vercel): phục vụ trang tĩnh + /api/tao-anh-ai, đọc biến từ file .env (nếu có).
// Dùng: node may-chu-thu.js   rồi mở http://127.0.0.1:5183
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const GOC = __dirname, CONG = Number(process.argv[2]) || 5183;
try {
  for (const dong of fs.readFileSync(path.join(GOC, ".env"), "utf8").split(/\r?\n/)) {
    const m = dong.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch (e) { /* chưa có .env: app vẫn chạy, Dựng cảnh AI ở trạng thái tắt */ }
const taoAnhAI = require("./api/tao-anh-ai.js");
const affitor = require("./api/affitor.js");
const LOAI = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml",
  ".ttf": "font/ttf", ".woff2": "font/woff2", ".json": "application/json" };
http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  if (url === "/api/tao-anh-ai" || url === "/api/affitor") {
    const xuLy = url === "/api/affitor" ? affitor : taoAnhAI;
    let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { req.body = b; xuLy(req, res); });
    return;
  }
  const p = path.normalize(path.join(GOC, url.endsWith("/") ? url + "index.html" : url));
  if (!p.startsWith(GOC) || /[\/]\.(env|git|claude)/.test(p.slice(GOC.length))) { res.statusCode = 403; return res.end("Cấm"); }
  fs.readFile(p, (err, data) => {
    if (err) { res.statusCode = 404; return res.end("Không có"); }
    res.setHeader("Content-Type", LOAI[path.extname(p).toLowerCase()] || "application/octet-stream");
    res.end(data);
  });
}).listen(CONG, "127.0.0.1", () => {
  console.log("Studio Poster San Pham: http://127.0.0.1:" + CONG + (process.env.BAT_ANH_AI === "1" ? "  (Dung canh AI: BAT)" : "  (Dung canh AI: TAT)"));
});
