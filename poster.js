/* Studio Poster Sản Phẩm — bộ vẽ 10 poster đồng bộ (Canvas, 0 tín dụng).
   Dàn trang theo Skill poster-san-pham: 10 vai trò, mỗi tấm khác bố cục / góc máy / họ nền,
   cùng một bảng màu + kiểu ánh sáng. CHỈ in chữ người dùng nhập — ô trống thì không in. */
(function () {
  "use strict";
  var SANS = '"Be Vietnam Pro","Segoe UI",Arial,sans-serif';
  var SERIF = '"Playfair Display",Georgia,serif';
  var W = 1080;

  /* ---------- màu ---------- */
  function hexRgb(h) { h = h.replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgbHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) { var d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l];
  }
  function hsl(h, s, l, a) { h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
    return "hsla(" + h.toFixed(1) + "," + (s * 100).toFixed(1) + "%," + (l * 100).toFixed(1) + "%," + (a == null ? 1 : a) + ")"; }
  /* Phong cách thiết kế (designer): chỉnh bảng màu, kiểu chữ tiêu đề, độ hạt phim, viền tối góc */
  var PHONG = {
    "tu-nhien": { ten: "Natural fresh", s: 1, lb: .48, ld: .3, gold: "#E9C46A", sun: "#FFD23F", vig: .1, grain: .05,
      ai: "Style: natural and fresh, soft daylight, gentle saturation, clean organic feel." },
    "sang-trong": { ten: "Luxury", s: .72, lb: .36, ld: .2, gold: "#D9B45B", sun: "#E8CB7A", vig: .28, grain: .08, serif: 1,
      ai: "Style: luxury editorial, deep rich tones, warm gold accents, low-key dramatic lighting, refined restraint." },
    "tre-trung": { ten: "Youthful", s: 1.25, lb: .52, ld: .32, gold: "#FFC93C", sun: "#FFD23F", vig: 0, grain: .03,
      ai: "Style: youthful and energetic, vivid saturated color blocking, bright high-key light, playful dynamic angles." },
    "toi-gian": { ten: "Minimal", s: .5, lb: .46, ld: .28, gold: "#E6DCCB", sun: "#F4EFE6", vig: 0, grain: .04, nhe: 1,
      ai: "Style: minimal and airy, muted soft palette, lots of negative space, soft diffused light, very few props." }
  };
  var PC = PHONG["tu-nhien"];
  function bangMau(hex, pc) {
    var T = PHONG[pc] || PC || PHONG["tu-nhien"];
    var c = hexRgb(hex), x = rgbHsl(c[0], c[1], c[2]), h = x[0], s = Math.max(.35, Math.min(.85, x[1])) * T.s;
    s = Math.max(.12, Math.min(.95, s)); if (x[1] < .08) s = .08; // màu xám: giữ trung tính
    return {
      h: h, s: s, hex: hex,
      base: hsl(h, s, T.lb), dark: hsl(h, s * .9, T.ld), deep: hsl(h, s * .75, T.ld * .45),
      light: hsl(h, s * .55, .85), pale: hsl(h, s * .4, .95), mid: hsl(h, s * .7, .66),
      ink: hsl(h, Math.min(.4, s), .13), accent: hsl(h + 180, .75, .6), gold: T.gold, sun: T.sun,
      a: function (l, a, ds) { return hsl(h, s * (ds || 1), l, a); }
    };
  }

  /* ---------- tiện ích ---------- */
  function rand(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function F(w, s, fam) { return w + " " + Math.round(s) + "px " + fam; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function tachTu(ctx, text, maxW) {
    var words = String(text).trim().split(/\s+/), lines = [], cur = "";
    for (var i = 0; i < words.length; i++) { var t = cur ? cur + " " + words[i] : words[i];
      if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = words[i]; } }
    if (cur) lines.push(cur); return lines;
  }
  /* Chia dòng cân đối: thu hẹp bề rộng tới mức nhỏ nhất vẫn giữ đúng số dòng (tránh 1 chữ mồ côi). */
  function canBang(ctx, text, maxW, n) {
    if (n < 2) return tachTu(ctx, text, maxW);
    var lo = maxW * .4, hi = maxW;
    for (var k = 0; k < 12; k++) { var mid = (lo + hi) / 2, ls = tachTu(ctx, text, mid);
      if (ls.length <= n && ls.every(function (l) { return ctx.measureText(l).width <= mid; })) hi = mid; else lo = mid; }
    return tachTu(ctx, text, hi);
  }
  /* Tìm cỡ chữ lớn nhất để text vừa maxW trong tối đa maxLines dòng. */
  function vua(ctx, text, o) {
    var s = o.max, lines;
    for (; s >= o.min; s -= 2) { ctx.font = F(o.w, s, o.fam); lines = tachTu(ctx, text, o.maxW);
      if (lines.length <= o.lines && lines.every(function (l) { return ctx.measureText(l).width <= o.maxW; })) return { s: s, lines: canBang(ctx, text, o.maxW, lines.length) }; }
    s = o.min; ctx.font = F(o.w, s, o.fam); lines = tachTu(ctx, text, o.maxW);
    if (lines.length > o.lines) { lines = lines.slice(0, o.lines); lines[o.lines - 1] = lines[o.lines - 1].replace(/\s*\S*$/, "") + "…"; }
    return { s: s, lines: lines };
  }
  /* Vẽ khối chữ; y = mép trên khối. Trả về y mép dưới. Khoảng dòng theo cỡ chữ (chừa dấu tiếng Việt). */
  function khoi(ctx, text, x, y, o) {
    if (!text) return y;
    if (PC.serif && o.fam === SANS && o.w >= 800) o = Object.assign({}, o, { fam: SERIF, w: 700 });
    else if (PC.nhe && o.w >= 800) o = Object.assign({}, o, { w: 700 });
    var r = vua(ctx, o.upper ? String(text).toUpperCase() : text, o), lh = r.s * (o.lh || (o.upper ? 1.3 : 1.28));
    ctx.font = F(o.w, r.s, o.fam); ctx.fillStyle = o.color; ctx.textAlign = o.align || "left"; ctx.textBaseline = "alphabetic";
    if (o.spacing && "letterSpacing" in ctx) ctx.letterSpacing = o.spacing + "px";
    var by = y + r.s * 1.0;
    r.lines.forEach(function (l, i) { ctx.fillText(l, x, by + i * lh); });
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    return y + r.s * 1.0 + (r.lines.length - 1) * lh + r.s * .32;
  }
  function vienTron(ctx, x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
  function bongSan(ctx, cx, y, w, alpha, dep) {
    ctx.save(); ctx.translate(cx, y); ctx.scale(1, dep || .16);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2); g.addColorStop(0, "rgba(0,0,0," + alpha + ")"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  function iconDienThoai(ctx, x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24); ctx.fillStyle = color;
    ctx.fill(new Path2D("M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"));
    ctx.restore();
  }
  function iconTick(ctx, x, y, r, fill) {
    vienTron(ctx, x, y, r, fill); ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = r * .22; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(x - r * .42, y + r * .02); ctx.lineTo(x - r * .1, y + r * .34); ctx.lineTo(x + r * .45, y - r * .3); ctx.stroke(); ctx.restore();
  }
  /* Viên thuốc chữ (giá, liên hệ). Trả về bề rộng. */
  function vien(ctx, text, cx, cy, o) {
    ctx.font = F(o.w || 800, o.s, o.fam || SANS);
    var icon = o.icon ? o.s * 1.05 : 0, tw = ctx.measureText(text).width, pad = o.s * .9, w = tw + pad * 2 + (icon ? icon + o.s * .35 : 0), h = o.s * 2.05;
    if (o.maxW && w > o.maxW) { var k = o.maxW / w; return vien(ctx, text, cx, cy, Object.assign({}, o, { s: o.s * k, maxW: 0 })); }
    var x = o.align === "left" ? cx : o.align === "right" ? cx - w : cx - w / 2;
    ctx.save(); if (o.shadow) { ctx.shadowColor = "rgba(0,0,0,.22)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; }
    rr(ctx, x, cy - h / 2, w, h, h / 2); ctx.fillStyle = o.bg; ctx.fill(); ctx.restore();
    if (o.ring) { rr(ctx, x, cy - h / 2, w, h, h / 2); ctx.strokeStyle = o.ring; ctx.lineWidth = 3; ctx.stroke(); }
    var tx = x + pad;
    if (icon) { iconDienThoai(ctx, tx, cy - icon / 2, icon, o.color); tx += icon + o.s * .35; }
    ctx.fillStyle = o.color; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(text, tx, cy + o.s * .04);
    ctx.textBaseline = "alphabetic"; return w;
  }

  /* ---------- sản phẩm ---------- */
  /* P = {img (canvas đã cắt sát), cutout (true nếu nền trong suốt), scale} */
  function kichThuoc(P, maxW, maxH) { var k = Math.min(maxW / P.img.width, maxH / P.img.height) * (P.scale || 1); return { w: P.img.width * k, h: P.img.height * k }; }
  function veSP(ctx, P, o) {
    var d = kichThuoc(P, o.maxW, o.maxH), x = -d.w / 2, y = -d.h;
    ctx.save(); ctx.translate(o.cx, o.bottom); if (o.rot) ctx.rotate(o.rot * Math.PI / 180);
    if (o.floor !== false && P.cutout) { bongSan(ctx, 0, 0, d.w * 1.15, o.floorA || .38); bongSan(ctx, 0, -1, d.w * .72, (o.floorA || .38) * .85, .07); }
    if (o.reflect && P.cutout) {
      var t = document.createElement("canvas"); t.width = Math.ceil(d.w); t.height = Math.ceil(d.h * .32);
      var tc = t.getContext("2d"); tc.translate(0, d.h); tc.scale(1, -1); tc.drawImage(P.img, 0, 0, d.w, d.h); tc.setTransform(1, 0, 0, 1, 0, 0);
      tc.globalCompositeOperation = "destination-in"; var g = tc.createLinearGradient(0, 0, 0, t.height);
      g.addColorStop(0, "rgba(0,0,0,.22)"); g.addColorStop(1, "rgba(0,0,0,0)"); tc.fillStyle = g; tc.fillRect(0, 0, t.width, t.height);
      ctx.drawImage(t, x, 2);
    }
    ctx.shadowColor = "rgba(0,0,0," + (o.shA == null ? .28 : o.shA) + ")"; ctx.shadowBlur = o.shB || 46; ctx.shadowOffsetY = o.shY == null ? 22 : o.shY;
    if (P.cutout) ctx.drawImage(P.img, x, y, d.w, d.h);
    else { var b = 14; rr(ctx, x - b, y - b, d.w + 2 * b, d.h + 2 * b, 26); ctx.fillStyle = "#fff"; ctx.fill(); ctx.shadowColor = "transparent";
      ctx.save(); rr(ctx, x, y, d.w, d.h, 16); ctx.clip(); ctx.drawImage(P.img, x, y, d.w, d.h); ctx.restore(); }
    ctx.restore(); return { x: o.cx - d.w / 2, y: o.bottom - d.h, w: d.w, h: d.h };
  }

  /* ---------- nền dùng chung ---------- */
  function nenDoc(ctx, H, c1, c2) { var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  function hat(ctx, H, seed, n, color, maxA) { var r = rand(seed); ctx.save(); for (var i = 0; i < n; i++) { ctx.globalAlpha = r() * maxA; ctx.fillStyle = color; ctx.fillRect(r() * W, r() * H, 2, 2); } ctx.restore(); }
  function chanLienHe(ctx, D, M, cx, cy, o) {
    if (!D.lienHe) return; o = o || {};
    vien(ctx, D.lienHe, cx, cy, { s: o.s || 26, bg: o.bg || "rgba(255,255,255,.92)", color: o.color || M.ink, icon: true, w: 700, maxW: o.maxW || 900, align: o.align, shadow: o.shadow });
  }

  /* ================= 10 BỐ CỤC ================= */
  var L = [];

  // 1. Thương hiệu chủ lực — studio sáng, sản phẩm to giữa, chữ trên, giá dưới
  L.push({ ten: "Thương hiệu chủ lực", ma: "thuong-hieu", ve: function (ctx, H, P, D, M) {
    nenDoc(ctx, H, M.pale, M.light);
    vienTron(ctx, W / 2, H * .56, Math.min(W * .4, H * .32), M.a(.75, .55, .8));
    ctx.save(); ctx.globalAlpha = .5; vienTron(ctx, W / 2, H * .56, Math.min(W * .47, H * .38), M.a(.9, .5, .5)); ctx.restore();
    var y = khoi(ctx, D.ten, W / 2, H * .055, { w: 900, fam: SANS, max: 96, min: 46, maxW: 920, lines: 2, color: M.ink, align: "center" });
    y = khoi(ctx, D.slogan, W / 2, y + 4, { w: 500, fam: SANS, max: 40, min: 26, maxW: 860, lines: 2, color: M.a(.3, .9), align: "center" });
    var bottom = H * (D.gia || D.lienHe ? .835 : .9);
    veSP(ctx, P, { cx: W / 2, bottom: bottom, maxW: 640, maxH: bottom - y - 40 });
    if (D.gia) vien(ctx, D.gia, W / 2, H * .9, { s: 44, bg: M.base, color: "#fff", shadow: 1, maxW: 800 });
    chanLienHe(ctx, D, M, W / 2, D.gia ? H * .962 : H * .93, { s: 24, bg: "transparent", color: M.dark });
  } });

  // 2. Studio cao cấp — nền tối, đèn rọi, sàn phản chiếu, chữ serif vàng
  L.push({ ten: "Studio cao cấp", ma: "studio-cao-cap", ve: function (ctx, H, P, D, M) {
    var g = ctx.createRadialGradient(W / 2, H * .3, 40, W / 2, H * .45, H * .8); g.addColorStop(0, M.a(.32, 1, .9)); g.addColorStop(1, M.a(.06, 1, .7));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var fy = H * .74, f = ctx.createLinearGradient(0, fy, 0, H); f.addColorStop(0, M.a(.2, 1, .8)); f.addColorStop(1, M.a(.03, 1, .6)); ctx.fillStyle = f; ctx.fillRect(0, fy, W, H - fy);
    var hl = ctx.createLinearGradient(0, 0, W, 0); hl.addColorStop(0, "rgba(255,255,255,0)"); hl.addColorStop(.5, "rgba(255,255,255,.25)"); hl.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = hl; ctx.fillRect(0, fy, W, 2);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; var sp = ctx.createRadialGradient(W / 2, H * .38, 0, W / 2, H * .38, H * .42);
    sp.addColorStop(0, "rgba(255,240,215,.22)"); sp.addColorStop(1, "rgba(255,240,215,0)"); ctx.fillStyle = sp; ctx.fillRect(0, 0, W, H); ctx.restore();
    var y = H * .05;
    y = khoi(ctx, D.slogan, W / 2, y, { w: 600, fam: SANS, max: 28, min: 20, maxW: 860, lines: 1, color: M.gold, align: "center", upper: 1, spacing: 5 });
    y = khoi(ctx, D.ten, W / 2, y + 8, { w: 700, fam: SERIF, max: 88, min: 44, maxW: 900, lines: 2, color: "#fff", align: "center" });
    veSP(ctx, P, { cx: W / 2, bottom: fy, maxW: 560, maxH: fy - y - 50, reflect: 1, floorA: .55, shA: .5 });
    var py = H * .87;
    if (D.gia) { ctx.strokeStyle = M.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2 - 330, py); ctx.lineTo(W / 2 - 200, py); ctx.moveTo(W / 2 + 200, py); ctx.lineTo(W / 2 + 330, py); ctx.stroke();
      khoi(ctx, D.gia, W / 2, py - 36, { w: 700, fam: SERIF, max: 56, min: 30, maxW: 380, lines: 1, color: M.gold, align: "center" }); }
    chanLienHe(ctx, D, M, W / 2, H * .945, { s: 24, bg: "rgba(255,255,255,.1)", color: "#fff" });
  } });

  // 3. Câu chuyện chất liệu — giấy xé chia đôi, sản phẩm nghiêng vắt qua mép giấy
  L.push({ ten: "Câu chuyện chất liệu", ma: "chat-lieu", ve: function (ctx, H, P, D, M) {
    ctx.fillStyle = M.dark; ctx.fillRect(0, 0, W, H);
    var r = rand(3), edge = H * .5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, edge - 70);
    for (var x = W; x >= 0; x -= 18) ctx.lineTo(x, edge - 70 + (W - x) * .14 + (r() - .5) * 22);
    ctx.closePath(); ctx.fillStyle = "#FBF6EC"; ctx.save(); ctx.shadowColor = "rgba(0,0,0,.3)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; ctx.fill(); ctx.restore();
    ctx.save(); ctx.clip(); hat(ctx, H, 7, 2500, M.dark, .12);
    ctx.strokeStyle = M.a(.45, .35); ctx.lineWidth = 3;
    for (var i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(W * .86, H * .1, 60 + i * 46, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    var y = khoi(ctx, D.ten, 70, H * .06, { w: 900, fam: SERIF, max: 92, min: 46, maxW: 600, lines: 3, color: M.ink });
    khoi(ctx, D.slogan, 72, y + 6, { w: 500, fam: SANS, max: 34, min: 24, maxW: 560, lines: 2, color: M.a(.32, .9) });
    veSP(ctx, P, { cx: W * .7, bottom: H * .9, maxW: 470, maxH: H * .66, rot: -7, floorA: .5 });
    var by = H * .64;
    [D.li1, D.li2, D.li3].filter(Boolean).forEach(function (t) { iconTick(ctx, 92, by + 2, 18, M.gold);
      by = khoi(ctx, t, 126, by - 22, { w: 600, fam: SANS, max: 30, min: 22, maxW: 400, lines: 2, color: "#fff" }) + 30; });
    if (D.gia) khoi(ctx, D.gia, 70, Math.max(by, H * .8), { w: 700, fam: SERIF, max: 62, min: 34, maxW: 440, lines: 1, color: M.gold });
    chanLienHe(ctx, D, M, 70, H * .95, { s: 24, align: "left", maxW: 520 });
  } });

  // 4. Góc kệ trưng bày — vòm kiến trúc, nắng xiên qua cửa sổ, kệ ngang
  L.push({ ten: "Góc kệ trưng bày", ma: "goc-ke", ve: function (ctx, H, P, D, M) {
    nenDoc(ctx, H, M.a(.9, 1, .45), M.a(.82, 1, .5));
    var ax = W * .2, aw = W * .6, ay = H * .1, ab = H * .75;
    ctx.beginPath(); ctx.moveTo(ax, ab); ctx.lineTo(ax, ay + aw / 2); ctx.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0); ctx.lineTo(ax + aw, ab); ctx.closePath();
    var ag = ctx.createLinearGradient(0, ay, 0, ab); ag.addColorStop(0, M.a(.78, 1, .7)); ag.addColorStop(1, M.a(.68, 1, .75)); ctx.fillStyle = ag; ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = "soft-light"; ctx.fillStyle = "rgba(255,255,255,.55)";
    for (var i = 0; i < 4; i++) { ctx.beginPath(); var sx = W * (.05 + i * .16); ctx.moveTo(sx, 0); ctx.lineTo(sx + 90, 0); ctx.lineTo(sx + 90 + H * .55, H * .75); ctx.lineTo(sx + H * .55, H * .75); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    var sy = H * .75; ctx.fillStyle = M.a(.94, 1, .3); ctx.fillRect(0, sy - 6, W, 14); ctx.fillStyle = M.a(.7, 1, .45); ctx.fillRect(0, sy + 8, W, H * .05);
    ctx.fillStyle = M.deep; ctx.fillRect(0, sy + 8 + H * .05, W, H);
    // lọ gốm trang trí (phụ, thấp hơn sản phẩm)
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.18)"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
    vienTron(ctx, W * .17, sy - 62, 62, M.a(.97, 1, .2)); rr(ctx, W * .82, sy - 170, 84, 170, 40); ctx.fillStyle = M.mid; ctx.fill(); ctx.restore();
    veSP(ctx, P, { cx: W / 2, bottom: sy, maxW: 480, maxH: H * .5 });
    var ty = sy + 8 + H * .05 + H * .02;
    var y = khoi(ctx, D.ten, 64, ty, { w: 800, fam: SANS, max: 64, min: 32, maxW: D.gia ? 600 : 950, lines: 1, color: "#fff" });
    khoi(ctx, D.slogan, 66, y, { w: 400, fam: SANS, max: 30, min: 20, maxW: D.gia ? 600 : 950, lines: 1, color: "rgba(255,255,255,.75)" });
    if (D.gia) vien(ctx, D.gia, W - 64, ty + (H - ty) / 2 - 6, { s: 38, bg: M.gold, color: M.ink, align: "right", maxW: 340 });
    if (D.lienHe) chanLienHe(ctx, D, M, W - 40, H * .05, { s: 22, align: "right", maxW: 600 });
  } });

  // 5. Chiến dịch màu mạnh — nền bão hoà, chữ khổng lồ chìm, tem giá tròn
  L.push({ ten: "Chiến dịch màu mạnh", ma: "mau-manh", ve: function (ctx, H, P, D, M) {
    var g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, M.a(.52, 1, 1.1)); g.addColorStop(1, M.a(.38, 1, 1.1)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (D.ten) { ctx.save(); ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.font = F(900, H * .2, SANS); ctx.textAlign = "center";
      var t = D.ten.toUpperCase(); for (var i = 0; i < 4; i++) ctx.fillText(t, W / 2 + (i % 2 ? -140 : 140), H * (.3 + i * .2)); ctx.restore(); }
    var y = khoi(ctx, D.slogan, W / 2, H * .05, { w: 800, fam: SANS, max: 60, min: 32, maxW: 900, lines: 2, color: "#fff", align: "center", upper: 1 });
    var nameY = H * .84, s = veSP(ctx, P, { cx: W / 2, bottom: nameY - 20, maxW: 600, maxH: nameY - 20 - y - 50, shA: .4 });
    if (D.gia) { var cx = Math.min(W - 150, s.x + s.w + 70), cy = s.y + 110; ctx.save(); ctx.translate(cx, cy); ctx.rotate(-.18);
      ctx.shadowColor = "rgba(0,0,0,.25)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10; vienTron(ctx, 0, 0, 120, M.sun); ctx.shadowColor = "transparent";
      var r = vua(ctx, D.gia, { w: 900, fam: SANS, max: 48, min: 22, maxW: 190, lines: 2 }); ctx.font = F(900, r.s, SANS); ctx.fillStyle = M.ink; ctx.textAlign = "center";
      r.lines.forEach(function (l, i) { ctx.fillText(l, 0, r.s * .36 + (i - (r.lines.length - 1) / 2) * r.s * 1.15); }); ctx.restore(); }
    khoi(ctx, D.ten, W / 2, nameY, { w: 900, fam: SANS, max: 64, min: 32, maxW: 940, lines: 1, color: "#fff", align: "center" });
    chanLienHe(ctx, D, M, W / 2, H * .955, { s: 24 });
  } });

  // 6. Chuyển động — tia sáng toả, hạt bay, sản phẩm nghiêng lơ lửng
  L.push({ ten: "Chuyển động năng lượng", ma: "chuyen-dong", ve: function (ctx, H, P, D, M) {
    var cx = W / 2, cy = H * .54, g = ctx.createRadialGradient(cx, cy, 20, cx, cy, H * .75); g.addColorStop(0, M.a(.62, 1, 1)); g.addColorStop(1, M.a(.16, 1, .9));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = "rgba(255,255,255,.07)";
    for (var i = 0; i < 18; i++) { ctx.rotate(Math.PI * 2 / 18); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(H, -60); ctx.lineTo(H, 60); ctx.closePath(); ctx.fill(); } ctx.restore();
    var r = rand(6); ctx.save(); ctx.lineCap = "round";
    for (i = 0; i < 16; i++) { var x = r() * W, y = r() * H, l = 80 + r() * 160; ctx.strokeStyle = "rgba(255,255,255," + (.08 + r() * .22) + ")"; ctx.lineWidth = 2 + r() * 5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y - l * .45); ctx.stroke(); } ctx.restore();
    for (i = 0; i < 26; i++) { var d = r(), px = r() * W, py = r() * H; if (Math.abs(px - cx) < 220 && Math.abs(py - cy) < 300) continue;
      ctx.save(); ctx.globalAlpha = .25 + d * .6; if (d < .4) ctx.filter = "blur(3px)"; vienTron(ctx, px, py, 6 + d * 22, i % 3 ? "rgba(255,255,255,.9)" : M.sun); ctx.restore(); }
    ctx.save(); ctx.transform(1, 0, -.16, 1, 0, 0);
    var y2 = khoi(ctx, D.ten, 90, H * .045, { w: 900, fam: SANS, max: 88, min: 44, maxW: 900, lines: 2, color: "#fff", upper: 1 });
    y2 = khoi(ctx, D.slogan, 96, y2 + 2, { w: 600, fam: SANS, max: 34, min: 22, maxW: 880, lines: 2, color: M.a(.92, 1, .6) }); ctx.restore();
    var mh = Math.min(H * .56, H * .84 - y2 - 20), dd = kichThuoc(P, 520, mh);
    veSP(ctx, P, { cx: cx, bottom: Math.max(y2 + 30 + dd.h, cy + dd.h / 2), maxW: 520, maxH: mh, rot: 9, floor: false, shA: .45, shY: 40, shB: 60 });
    if (D.gia) vien(ctx, D.gia, W - 60, H * .9, { s: 42, bg: M.sun, color: M.ink, align: "right", shadow: 1, maxW: 520 });
    chanLienHe(ctx, D, M, 60, H * .9, { s: 24, align: "left", maxW: D.gia ? 420 : 900 });
  } });

  // 7. Soi chi tiết — vòng tròn phóng to phần trên sản phẩm + sản phẩm nhỏ toàn thân
  L.push({ ten: "Soi chi tiết", ma: "chi-tiet", ve: function (ctx, H, P, D, M) {
    nenDoc(ctx, H, "#fff", M.pale);
    var R = Math.min(W * .36, H * .26), cx = W * .58, cy = H * .045 + R + 10;
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.18)"; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20; vienTron(ctx, cx, cy, R + 14, "#fff"); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = M.light; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    var im = P.img, sw = im.width, sh = Math.min(im.height, im.width * 1.05), sy0 = Math.max(0, Math.min(im.height - sh, im.height * .6 - sh / 2)), k = (R * 2) / Math.min(sw, sh) * 1.08;
    ctx.drawImage(im, 0, sy0, sw, sh, cx - sw * k / 2, cy - sh * k / 2, sw * k, sh * k); ctx.restore();
    ctx.strokeStyle = M.base; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, R + 14, 0, Math.PI * 2); ctx.stroke();
    var sb = H * .9, ped = 46; ctx.save(); ctx.translate(W * .2, sb); ctx.scale(1, .3); vienTron(ctx, 0, 0, 150, M.light); ctx.restore();
    var s = veSP(ctx, P, { cx: W * .2, bottom: sb - 6, maxW: 260, maxH: H * .36 });
    ctx.save(); ctx.setLineDash([10, 10]); ctx.strokeStyle = M.mid; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x + s.w * .7, s.y + s.h * .3); ctx.lineTo(cx - R * .8, cy + R * .62); ctx.stroke(); ctx.restore();
    vienTron(ctx, s.x + s.w * .7, s.y + s.h * .3, 9, M.base);
    var tx = W * .42, y = Math.max(cy + R + 50, H * .58);
    y = khoi(ctx, D.ten, tx, y, { w: 900, fam: SERIF, max: 70, min: 36, maxW: W - tx - 60, lines: H < 1200 ? 1 : 2, color: M.ink });
    y = khoi(ctx, D.slogan, tx, y + 4, { w: 500, fam: SANS, max: 30, min: 22, maxW: W - tx - 60, lines: 2, color: M.a(.35, .9) });
    if (D.gia) vien(ctx, D.gia, tx, y + 42, { s: 36, bg: M.base, color: "#fff", align: "left", maxW: W - tx - 60 });
    chanLienHe(ctx, D, M, tx, H * .955, { s: 22, align: "left", bg: "transparent", color: M.dark, maxW: W - tx - 40 });
  } });

  // 8. Chia đôi biên tập — hai khối màu dọc, tên chạy dọc khổng lồ, sản phẩm đè lên đường chia
  L.push({ ten: "Chia đôi biên tập", ma: "chia-doi", ve: function (ctx, H, P, D, M) {
    var sx = W * .42; ctx.fillStyle = M.base; ctx.fillRect(0, 0, sx, H); ctx.fillStyle = M.pale; ctx.fillRect(sx, 0, W - sx, H); hat(ctx, H, 11, 3000, M.dark, .1);
    if (D.ten) { ctx.save(); ctx.translate(sx * .5, H / 2); ctx.rotate(-Math.PI / 2);
      var r = vua(ctx, D.ten.toUpperCase(), { w: 900, fam: SANS, max: Math.min(sx * .34, 220), min: 40, maxW: H * .88, lines: 2 });
      ctx.font = F(900, r.s, SANS); ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.textAlign = "center";
      r.lines.forEach(function (l, i) { ctx.fillText(l, 0, r.s * .36 + (i - (r.lines.length - 1) / 2) * r.s * 1.3); }); ctx.restore(); }
    ctx.save(); ctx.globalAlpha = .5; for (var i = 0; i < 3; i++) { ctx.save(); ctx.translate(W - 40, H * (.3 + i * .1)); ctx.rotate(-.6 - i * .3); ctx.scale(1, .38);
      vienTron(ctx, 0, 0, 70, M.mid); ctx.restore(); } ctx.restore();
    var y = khoi(ctx, D.slogan, W - 60, H * .06, { w: 700, fam: SANS, max: 40, min: 24, maxW: W - sx - 110, lines: 3, color: M.ink, align: "right" });
    veSP(ctx, P, { cx: sx + 150, bottom: H * .82, maxW: 500, maxH: H * .82 - Math.max(y, H * .12) - 30 });
    if (D.gia) khoi(ctx, D.gia, W - 60, H * .83, { w: 700, fam: SERIF, max: 64, min: 32, maxW: W - sx - 160, lines: 1, color: M.dark, align: "right" });
    chanLienHe(ctx, D, M, W - 60, H * .95, { s: 22, align: "right", bg: M.dark, color: "#fff", maxW: W - sx - 60 });
  } });

  // 9. Bảng lợi ích — tiêu đề trên, 3 lợi ích bên trái, sản phẩm trên bục bên phải, dải giá dưới
  L.push({ ten: "Bảng lợi ích", ma: "loi-ich", ve: function (ctx, H, P, D, M) {
    nenDoc(ctx, H, "#fff", M.pale);
    var y = khoi(ctx, D.ten, W / 2, H * .05, { w: 900, fam: SANS, max: 80, min: 40, maxW: 940, lines: 2, color: M.ink, align: "center" });
    y = khoi(ctx, D.slogan, W / 2, y + 2, { w: 500, fam: SANS, max: 34, min: 22, maxW: 900, lines: 2, color: M.a(.38, .9), align: "center" });
    var ds = [D.li1, D.li2, D.li3].filter(Boolean), band = H * .86, coLI = ds.length > 0;
    var pcx = coLI ? W * .72 : W / 2, pb = band - H * .06;
    ctx.save(); ctx.translate(pcx, pb); var pw = coLI ? 210 : 260;
    ctx.fillStyle = M.light; ctx.fillRect(-pw, 0, pw * 2, H * .05); ctx.scale(1, .22); vienTron(ctx, 0, 0, pw, M.a(.9, 1, .5)); ctx.restore();
    veSP(ctx, P, { cx: pcx, bottom: pb + 4, maxW: coLI ? 420 : 560, maxH: pb - y - 40, floorA: .3 });
    var by = y + 40, gap = (pb - by) / Math.max(ds.length, 1);
    ds.forEach(function (t, i) { var yy = by + i * gap; iconTick(ctx, 100, yy + 30, 28, M.base);
      khoi(ctx, t, 146, yy, { w: 700, fam: SANS, max: 36, min: 24, maxW: 380, lines: 3, color: M.ink }); });
    ctx.fillStyle = M.base; ctx.fillRect(0, band, W, H - band);
    var my = band + (H - band) / 2;
    if (D.gia) { ctx.font = F(900, 10, SANS); var r = vua(ctx, D.gia, { w: 900, fam: SANS, max: 60, min: 30, maxW: D.lienHe ? 440 : 900, lines: 1 });
      ctx.font = F(900, r.s, SANS); ctx.fillStyle = "#fff"; ctx.textAlign = D.lienHe ? "left" : "center"; ctx.textBaseline = "middle"; ctx.fillText(r.lines[0], D.lienHe ? 64 : W / 2, my); ctx.textBaseline = "alphabetic"; }
    if (D.lienHe) chanLienHe(ctx, D, M, D.gia ? W - 60 : W / 2, my, { s: 26, align: D.gia ? "right" : undefined, maxW: D.gia ? 500 : 900 });
  } });

  // 10. Bìa bán hàng — vòng tròn trắng giữa, câu móc trên, tem giá sao, dải kêu gọi dưới
  L.push({ ten: "Bìa bán hàng", ma: "bia-ban-hang", ve: function (ctx, H, P, D, M) {
    var g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, M.base); g.addColorStop(1, M.dark); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = .12; for (var i = 0; i < 12; i++) { ctx.fillStyle = "#fff"; ctx.fillRect(i * 100 - 40, 0, 28, H); } ctx.restore();
    var y = khoi(ctx, D.slogan, W / 2, H * .04, { w: 900, fam: SANS, max: 66, min: 34, maxW: 940, lines: 2, color: "#fff", align: "center", upper: 1 });
    var bot = H * (D.lienHe ? .82 : .9), R = Math.min(W * .4, (bot - y - 90) / 2), cx = W / 2, cy = (y + 30 + bot - 30) / 2;
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.3)"; ctx.shadowBlur = 40; vienTron(ctx, cx, cy, R, "#fff"); ctx.restore();
    ctx.save(); ctx.setLineDash([4, 14]); ctx.lineCap = "round"; ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, R + 26, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    var nameH = D.ten ? 90 : 0;
    veSP(ctx, P, { cx: cx, bottom: cy + R * .62, maxW: R * 1.25, maxH: R * 1.35, floorA: .3 });
    if (D.ten) { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
      khoi(ctx, D.ten, cx, cy + R * .64, { w: 900, fam: SANS, max: 46, min: 20, maxW: R * 1.12, lines: 1, color: M.ink, align: "center" }); ctx.restore(); }
    if (D.gia) { var sx = cx + R * .72, sy = cy - R * .78; ctx.save(); ctx.translate(sx, sy); ctx.rotate(.12); ctx.shadowColor = "rgba(0,0,0,.25)"; ctx.shadowBlur = 20;
      ctx.beginPath(); for (i = 0; i < 32; i++) { var a = i * Math.PI / 16, rr2 = i % 2 ? 112 : 130; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.closePath(); ctx.fillStyle = M.sun; ctx.fill();
      ctx.shadowColor = "transparent"; var r = vua(ctx, D.gia, { w: 900, fam: SANS, max: 44, min: 20, maxW: 180, lines: 2 }); ctx.font = F(900, r.s, SANS); ctx.fillStyle = M.ink; ctx.textAlign = "center";
      r.lines.forEach(function (l, j) { ctx.fillText(l, 0, r.s * .36 + (j - (r.lines.length - 1) / 2) * r.s * 1.1); }); ctx.restore(); }
    if (D.lienHe) { var by = H * .865, bh = H * .085; rr(ctx, 60, by, W - 120, bh, bh / 2); ctx.fillStyle = "#fff"; ctx.fill();
      vien(ctx, D.lienHe, W / 2, by + bh / 2, { s: 32, bg: "#fff", color: M.dark, icon: true, maxW: W - 160 }); }
  } });

  /* ---------- câu lệnh AI theo Skill (tiếng Anh, giữ nguyên thuật ngữ) ---------- */
  var VAI_AI = [
    "Brand hero: clean signature composition, full product dominant, centered, soft high-key seamless studio with a large soft circular backdrop, eye-level camera, 50mm lens feel.",
    "Premium studio: dark seamless set, single overhead spotlight, glossy reflective floor with a soft mirror reflection, gentle rim light, controlled highlights, eye-level slightly low camera.",
    "Material story: cream tactile paper torn-edge reveal over a deep tone field, product tilted about 7 degrees crossing the boundary, subtle line-art circles, warm directional light. Only use props that are objectively appropriate to the category; no invented ingredients.",
    "Lifestyle context: architectural set with a soft plaster arch, warm window light casting diagonal projected shadows, product standing on a shelf, small neutral ceramic vases as secondary props.",
    "Bold color campaign: saturated seamless background derived from the product palette, punchy hard key light, crisp shadow, high-impact scroll-stopping color blocking, centered product slightly below middle.",
    "Motion concept: radial light burst background, product suspended and tilted about 9 degrees with a believable suspension cue, motion streaks and soft floating particles with depth-of-field, energetic but physically coherent.",
    "Detail spotlight: macro close-up emphasizing the real packaging finish, cap and texture, shallow depth of field, side light grazing the surface; keep label text exactly as in the reference.",
    "Split editorial: two-tone vertical split field, product overlapping the split line, minimal abstract leaf shapes, soft paper texture, front light, editorial magazine feel.",
    "Feature layout: product on a simple cylindrical pedestal on the right third, clean light gradient background, generous empty negative space on the left for later copy (keep it empty).",
    "Social-commerce cover: product centered inside a large clean white circle on a saturated brand-color field, bold yet uncluttered, ample empty space at top and bottom for later copy (keep it empty)."
  ];
  var KHOA_SP = "STRICT PRODUCT REFERENCE LOCK: preserve the exact product identity, silhouette, proportions, color, material, texture, finish, packaging, logo, label, visible typography, accessories, and quantity from the reference image. Change only the background, supporting props, composition, camera viewpoint, and lighting. NO NEW TEXT: no added words, letters, numbers, slogans, price, badge, watermark, logo, pseudo-text, or decorative typography anywhere. Do not rewrite or replace existing label text. No duplicate product, no altered packaging, no invented parts, no warped geometry, no floating objects, no mismatched shadows, and no props covering the product.";
  function cauLenh(i, M, khoTen, pc) {
    return "Create a professional commercial product poster photograph using the attached product image as the direct visual reference.\n" +
      "Concept " + (i + 1) + "/10 — " + VAI_AI[i] + "\n" + ((PHONG[pc] || PHONG["tu-nhien"]).ai) + "\n" +
      "Campaign system: one unified palette built around " + M.hex + " (hue " + Math.round(M.h) + "), with soft tints and a deep shade of the same hue; one consistent soft-key lighting signature across the set. " +
      "Realistic contact shadows, accurate reflections, coherent perspective and scale, crisp label edges, clean masking without halos. Aspect ratio " + khoTen + ".\n" + KHOA_SP;
  }

  /* ---------- vẽ một poster ---------- */
  var hatPhim = null;
  function hoanThien(ctx, H) {
    if (PC.vig) { var g = ctx.createRadialGradient(W / 2, H * .46, Math.min(W, H) * .42, W / 2, H / 2, Math.hypot(W, H) * .62);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0," + PC.vig + ")"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (PC.grain) {
      if (!hatPhim) { hatPhim = document.createElement("canvas"); hatPhim.width = hatPhim.height = 256; var t = hatPhim.getContext("2d"), d = t.createImageData(256, 256), r = rand(42);
        for (var q = 0; q < d.data.length; q += 4) { var v = 128 + (r() - .5) * 200; d.data[q] = d.data[q + 1] = d.data[q + 2] = v; d.data[q + 3] = 255; } t.putImageData(d, 0, 0); }
      ctx.save(); ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = PC.grain; ctx.fillStyle = ctx.createPattern(hatPhim, "repeat"); ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  }
  function ve(canvas, i, H, P, D, mauHex, pc) {
    canvas.width = W; canvas.height = H; PC = PHONG[pc] || PHONG["tu-nhien"];
    var ctx = canvas.getContext("2d"), M = bangMau(mauHex, pc);
    ctx.save(); L[i].ve(ctx, H, P, D, M); ctx.restore();
    ctx.save(); hoanThien(ctx, H); ctx.restore();
    return canvas;
  }

  window.Poster = { BO_CUC: L, ve: ve, bangMau: bangMau, cauLenh: cauLenh, W: W, PHONG: PHONG };
})();
