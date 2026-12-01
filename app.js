/* Studio Poster Sản Phẩm — điều khiển giao diện. */
(function () {
  "use strict";
  var MO_KHOA_PRO = false;      // true = mở hết: tải đủ 10 tấm + .zip
  var SO_TAM_MIEN_PHI = 3;      // bản Thường tải được 3 tấm đầu
  var ZALO = "https://zalo.me/0793576831";
  var KHOA = "studio-poster-v1", KHOA_ANH = "studio-poster-v1-anh";
  var KHO = [{ k: "4:5", H: 1350, sub: "Facebook" }, { k: "1:1", H: 1080, sub: "Vuông" }, { k: "9:16", H: 1920, sub: "TikTok · Story" }];
  var MAU = ["#1E5BD8", "#0E9F6E", "#E11D48", "#F59E0B", "#7C3AED", "#B45309", "#0F766E", "#EC4899", "#334155"];
  var O = ["ten", "slogan", "gia", "lienHe", "li1", "li2", "li3"];
  var MAU_THU = { ten: "Serum Dưỡng Ẩm Hoa Cúc", slogan: "Da mềm mịn, rạng rỡ mỗi sáng", gia: "199.000đ", lienHe: "Inbox Fanpage để đặt hàng",
    li1: "Chiết xuất hoa cúc dịu nhẹ", li2: "Thấm nhanh, không bết dính", li3: "Dùng được cho da nhạy cảm" };

  var $ = function (id) { return document.getElementById(id); };
  var S = { mau: "auto", kho: "4:5", co: 100, nen: "ai", pc: "tu-nhien", d: {} };
  var goc = null, SP = null, mauTuDong = "#1E5BD8", daTao = false, the = [];

  function doc() { try { var v = JSON.parse(localStorage.getItem(KHOA) || "null"); if (v) Object.assign(S, v); } catch (e) {} }
  function ghi() { try { localStorage.setItem(KHOA, JSON.stringify(S)); } catch (e) {} }
  function toast(t) { var el = $("toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove("show"); }, 2600); }

  /* ---------- xử lý ảnh: nền trong suốt / AI tách nền / xoá nền trắng nhanh, khử viền, làm nét, cắt sát, lấy màu ---------- */
  function mauVien(p, w, h) {
    var vien = [], i, j; for (i = 0; i < w; i += 2) { vien.push(i, i + (h - 1) * w); } for (j = 0; j < h; j += 2) { vien.push(j * w, j * w + w - 1); }
    var r = 0, g = 0, b = 0, n = 0; vien.forEach(function (q) { if (p[q * 4 + 3] < 16) return; r += p[q * 4]; g += p[q * 4 + 1]; b += p[q * 4 + 2]; n++; });
    return { vien: vien, trong: 1 - n / vien.length, r: n ? r / n : 255, g: n ? g / n : 255, b: n ? b / n : 255 };
  }
  function laTrongSuot(img) {
    var c = document.createElement("canvas"), k = Math.min(1, 300 / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    c.width = Math.max(1, Math.round((img.naturalWidth || img.width) * k)); c.height = Math.max(1, Math.round((img.naturalHeight || img.height) * k));
    var x = c.getContext("2d"); x.drawImage(img, 0, 0, c.width, c.height);
    try { return mauVien(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height).trong > .2; } catch (e) { return false; }
  }
  /* che: "nhanh" = xoá nền trắng/đơn sắc bằng loang màu; "giu" = giữ nền; "san" = ảnh AI đã tách; nen = màu nền gốc (khử viền) */
  function xuLy(img, che, nen) {
    var max = 1400, k = Math.min(1, max / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    var w = Math.round((img.naturalWidth || img.width) * k), h = Math.round((img.naturalHeight || img.height) * k);
    var c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d"); x.drawImage(img, 0, 0, w, h);
    var data; try { data = x.getImageData(0, 0, w, h); } catch (e) { return { img: c, cutout: true, mau: null }; }
    var p = data.data, q, qx, mv = mauVien(p, w, h), vien = mv.vien, cutout = mv.trong > .2;
    if (!cutout && che === "nhanh") {
      var r = mv.r, g = mv.g, b = mv.b, kn = function (q) { var dr = p[q * 4] - r, dg = p[q * 4 + 1] - g, db = p[q * 4 + 2] - b; return Math.sqrt(dr * dr + dg * dg + db * db); };
      var gan = vien.filter(function (q) { return kn(q) < 40; }).length / vien.length;
      if (gan > .82) {
        var tol = 46, seen = new Uint8Array(w * h), st = vien.filter(function (q) { return kn(q) < tol; });
        st.forEach(function (q) { seen[q] = 1; });
        while (st.length) { q = st.pop(); qx = q % w; p[q * 4 + 3] = 0;
          var nb = [qx > 0 ? q - 1 : -1, qx < w - 1 ? q + 1 : -1, q - w, q + w];
          for (var n = 0; n < 4; n++) { var z = nb[n]; if (z < 0 || z >= w * h || seen[z]) continue; seen[z] = 1; if (kn(z) < tol) st.push(z); } }
        for (q = 0; q < w * h; q++) { if (!p[q * 4 + 3]) continue; qx = q % w;
          if ((qx > 0 && !p[(q - 1) * 4 + 3]) || (qx < w - 1 && !p[(q + 1) * 4 + 3]) || (q >= w && !p[(q - w) * 4 + 3]) || (q + w < w * h && !p[(q + w) * 4 + 3])) {
            var d0 = kn(q); if (d0 < tol * 2.2) p[q * 4 + 3] = Math.round(255 * Math.max(.25, (d0 - tol) / (tol * 1.2))); } }
        nen = { r: r, g: g, b: b }; cutout = true;
      }
    }
    if (cutout) {
      // khử viền: điểm bán trong suốt còn lẫn màu nền cũ → tách màu nền ra; dọn hạt mờ lẻ
      for (q = 0; q < w * h; q++) { var a = p[q * 4 + 3];
        if (a < 14) { p[q * 4 + 3] = 0; continue; } if (a > 244) { p[q * 4 + 3] = 255; continue; }
        if (nen) { var al = a / 255; for (var ch = 0; ch < 3; ch++) { var bg = ch === 0 ? nen.r : ch === 1 ? nen.g : nen.b;
          p[q * 4 + ch] = Math.max(0, Math.min(255, Math.round((p[q * 4 + ch] - bg * (1 - al)) / al))); } } }
      x.putImageData(data, 0, 0);
    }
    var x0 = w, y0 = h, x1 = 0, y1 = 0, i, j;
    if (cutout) { for (j = 0; j < h; j++) for (i = 0; i < w; i++) if (p[(j * w + i) * 4 + 3] > 16) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; } }
    if (!cutout || x1 <= x0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
    var o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext("2d").drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    var net = lamNet(o);
    return { img: net || o, cutout: cutout, net: !!net, mau: layMau(p, w, h, cutout) };
  }
  /* Ảnh nhỏ (cạnh dài < 1000px): phóng từng bước mượt + làm nét viền (unsharp mask) — theo Skill tăng chất lượng, chạy trên máy */
  function lamNet(src) {
    var dai = Math.max(src.width, src.height); if (dai >= 1000) return null;
    var dich = Math.min(3, 1300 / dai), cur = src, kc = 1;
    while (kc < dich - .01) { var b = Math.min(2, dich / kc), n = document.createElement("canvas");
      n.width = Math.round(cur.width * b); n.height = Math.round(cur.height * b); var nx = n.getContext("2d");
      nx.imageSmoothingEnabled = true; nx.imageSmoothingQuality = "high"; nx.drawImage(cur, 0, 0, n.width, n.height); cur = n; kc *= b; }
    try {
      var w = cur.width, h = cur.height, cx = cur.getContext("2d"), d = cx.getImageData(0, 0, w, h);
      var m = document.createElement("canvas"); m.width = w; m.height = h; var mx = m.getContext("2d"); mx.filter = "blur(1.4px)"; mx.drawImage(cur, 0, 0);
      var bl = mx.getImageData(0, 0, w, h).data, p = d.data, amt = .7;
      for (var q = 0; q < p.length; q += 4) { if (p[q + 3] < 8) continue;
        for (var c = 0; c < 3; c++) { var v = p[q + c] + (p[q + c] - bl[q + c]) * amt; p[q + c] = v < 0 ? 0 : v > 255 ? 255 : v; } }
      cx.putImageData(d, 0, 0);
    } catch (e) {}
    return cur;
  }
  function layMau(p, w, h, cutout) {
    var bin = new Array(24).fill(0), sum = []; for (var b = 0; b < 24; b++) sum.push([0, 0, 0, 0]);
    for (var q = 0; q < w * h; q += 3) { var a = p[q * 4 + 3]; if (cutout ? a < 200 : false) continue;
      if (!cutout) { var qx = q % w, qy = (q / w) | 0; if (qx < w * .15 || qx > w * .85 || qy < h * .15 || qy > h * .85) continue; }
      var r = p[q * 4], g = p[q * 4 + 1], bl = p[q * 4 + 2], mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), l = (mx + mn) / 510, s = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255));
      if (s < .25 || l < .12 || l > .9) continue;
      var hh = 0, d = mx - mn; hh = mx === r ? ((g - bl) / d + 6) % 6 : mx === g ? (bl - r) / d + 2 : (r - g) / d + 4;
      var k = Math.floor(hh * 4) % 24; bin[k] += s; sum[k][0] += r * s; sum[k][1] += g * s; sum[k][2] += bl * s; sum[k][3] += s; }
    var best = bin.indexOf(Math.max.apply(null, bin)); if (bin[best] < 30) return null;
    var t = sum[best]; return "#" + [t[0] / t[3], t[1] / t[3], t[2] / t[3]].map(function (v) { return ("0" + Math.round(v).toString(16)).slice(-2); }).join("");
  }

  function napAnh(src, ten, luu, xong) {
    var im = new Image();
    im.onload = function () {
      goc = im; anhAI = null; nenGoc = null; phien++; xuLyLai(); $("fileName").textContent = ten || "san-pham.png";
      $("dropEmpty").hidden = true; $("dropFilled").hidden = false; if (xong) xong();
      if (luu) { try { var c = document.createElement("canvas"), k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight));
        c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        localStorage.setItem(KHOA_ANH, JSON.stringify({ ten: ten, src: c.toDataURL("image/png") })); } catch (e) {} }
    };
    im.onerror = function () { toast("Không đọc được ảnh này, anh/chị thử ảnh JPG hoặc PNG khác nhé."); };
    im.src = src;
  }
  /* ---------- AI tách nền ngay trên máy (IMG.LY, mô hình ISNet) — miễn phí, ảnh không rời máy ---------- */
  var anhAI = null, nenGoc = null, phien = 0, moAI = null;
  function napMoAI() { if (!moAI) moAI = import("https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm").catch(function (e) { moAI = null; throw e; }); return moAI; }
  function datNhan(text, kieu) { var tag = $("modeTag"); tag.textContent = text; tag.className = "mode-tag" + (kieu ? " " + kieu : ""); }
  function chayAI() {
    var ma = phien, img = goc;
    var c = document.createElement("canvas"), k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); var cx = c.getContext("2d"); cx.drawImage(img, 0, 0, c.width, c.height);
    try { var mv = mauVien(cx.getImageData(0, 0, c.width, c.height).data, c.width, c.height); nenGoc = { r: mv.r, g: mv.g, b: mv.b }; } catch (e) {}
    anhAI = "dang"; datNhan("AI đang tách nền…", "dang");
    $("nenHint").textContent = "Lần đầu máy tải bộ não AI (~40MB, khoảng 20–40 giây); các lần sau rất nhanh. Trong lúc chờ, poster dùng bản tách nhanh.";
    c.toBlob(function (blob) {
      napMoAI().then(function (m) {
        return m.removeBackground(blob, { model: "isnet_fp16", output: { format: "image/png" },
          progress: function (khoa, xong, tong) { if (ma === phien && tong) datNhan("AI đang tách nền… " + Math.min(99, Math.round(xong / tong * 100)) + "%", "dang"); } });
      }).then(function (kq) {
        if (ma !== phien) return; var a = new Image();
        a.onload = function () { if (ma !== phien) return; anhAI = a; $("nenHint").textContent = "AI tách nền chạy ngay trên máy, miễn phí — ảnh không gửi lên mạng."; xuLyLai(); toast("AI đã tách nền xong ✓"); };
        a.src = URL.createObjectURL(kq);
      }).catch(function () {
        if (ma !== phien) return; anhAI = "loi"; $("nenHint").textContent = "Máy chưa chạy được AI (mất mạng hoặc trình duyệt cũ) — đang dùng cách Nhanh."; xuLyLai();
      });
    }, "image/png");
  }
  function xuLyLai() {
    if (!goc) return; var r, trong = laTrongSuot(goc), coAI = anhAI && typeof anhAI === "object";
    if (!trong && S.nen === "ai" && coAI) r = xuLy(anhAI, "san", nenGoc);
    else r = xuLy(goc, S.nen === "giu" ? "giu" : "nhanh");
    SP = { img: r.img, cutout: r.cutout, scale: S.co / 100 };
    if (r.mau) mauTuDong = r.mau; $("thumb").src = r.img.toDataURL("image/png");
    var them = r.net ? " · đã làm nét" : "";
    if (trong) datNhan("Ảnh đã tách nền sẵn ✓" + them);
    else if (S.nen === "ai" && !anhAI) chayAI();
    else if (S.nen === "ai" && coAI) datNhan("AI đã tách nền ✓" + them);
    else if (S.nen === "ai" && anhAI === "dang") datNhan("AI đang tách nền…", "dang");
    else datNhan(r.cutout ? "Đã tách nền nhanh ✓" + them : "Ảnh có nền – đặt trong khung" + them, r.cutout ? "" : "anh");
    if (trong || (S.nen === "ai" && coAI)) $("nenHint").textContent = "AI tách nền chạy ngay trên máy, miễn phí — ảnh không gửi lên mạng.";
    if (S.nen !== "ai") $("nenHint").textContent = S.nen === "giu" ? "Giữ nguyên nền ảnh, đặt sản phẩm trong khung ảnh." : "Xoá nhanh nền trắng / nền một màu (hợp với ảnh nền trơn).";
    veMau(); veLai();
  }
  var CHE_NEN = [{ k: "ai", t: "✨ AI tách nền", sub: "Sạch nhất" }, { k: "nhanh", t: "Nhanh", sub: "Nền trắng trơn" }, { k: "giu", t: "Giữ nền", sub: "Ảnh trong khung" }];
  function veNen() {
    var box = $("cheDoNen"); box.innerHTML = "";
    CHE_NEN.forEach(function (f) { var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", S.nen === f.k);
      b.innerHTML = f.t + "<small>" + f.sub + "</small>"; b.onclick = function () { if (S.nen === f.k) return; S.nen = f.k; ghi(); veNen(); xuLyLai(); }; box.appendChild(b); });
  }
  var PHONG_CACH = [{ k: "tu-nhien", t: "Tự nhiên", sub: "Tươi, cân bằng" }, { k: "sang-trong", t: "Sang trọng", sub: "Serif, ánh vàng" },
    { k: "tre-trung", t: "Trẻ trung", sub: "Rực, năng động" }, { k: "toi-gian", t: "Tối giản", sub: "Nhẹ, thoáng" }];
  function vePC() {
    var box = $("phongCach"); box.innerHTML = "";
    PHONG_CACH.forEach(function (f) { var b = document.createElement("button"); b.type = "button"; b.className = "pc pc-" + f.k; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", S.pc === f.k);
      b.innerHTML = "<b>" + f.t + "</b><small>" + f.sub + "</small>"; b.onclick = function () { S.pc = f.k; ghi(); vePC(); veLai(); }; box.appendChild(b); });
  }

  /* ---------- màu & khổ ---------- */
  function mauDung() { return S.mau === "auto" ? mauTuDong : S.mau; }
  function veMau() {
    var box = $("swatches"); box.innerHTML = "";
    var au = document.createElement("button"); au.type = "button"; au.className = "sw sw-auto"; au.textContent = "Tự lấy"; au.title = "Tự lấy màu từ ảnh sản phẩm";
    au.style.boxShadow = "inset 0 0 0 30px " + mauTuDong; au.setAttribute("role", "radio"); au.setAttribute("aria-checked", S.mau === "auto");
    au.onclick = function () { S.mau = "auto"; doiMau(); }; box.appendChild(au);
    MAU.forEach(function (m) { var b = document.createElement("button"); b.type = "button"; b.className = "sw"; b.style.background = m; b.title = m;
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", S.mau === m); b.onclick = function () { S.mau = m; doiMau(); }; box.appendChild(b); });
    var cu = document.createElement("label"); cu.className = "sw sw-custom"; cu.title = "Chọn màu khác";
    var inp = document.createElement("input"); inp.type = "color"; inp.value = mauDung(); inp.oninput = function () { S.mau = inp.value; doiMau(true); };
    cu.appendChild(inp); box.appendChild(cu);
    $("mauHint").textContent = S.mau === "auto" ? "Tự lấy màu từ ảnh sản phẩm: " + mauTuDong.toUpperCase() : "Màu đang dùng: " + mauDung().toUpperCase();
  }
  function doiMau(giuO) { ghi(); if (!giuO) veMau(); else $("mauHint").textContent = "Màu đang dùng: " + mauDung().toUpperCase(); veLai(); }
  function veKho() {
    var box = $("formats"); box.innerHTML = "";
    KHO.forEach(function (f) { var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", S.kho === f.k);
      b.innerHTML = f.k + "<small>" + f.sub + "</small>"; b.onclick = function () { S.kho = f.k; ghi(); veKho(); veLai(); }; box.appendChild(b); });
  }
  function H() { return (KHO.filter(function (f) { return f.k === S.kho; })[0] || KHO[0]).H; }

  /* ---------- tạo & vẽ ---------- */
  function choFont() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var ds = ['900 40px "Be Vietnam Pro"', '800 40px "Be Vietnam Pro"', '700 40px "Be Vietnam Pro"', '600 40px "Be Vietnam Pro"', '500 40px "Be Vietnam Pro"', '700 40px "Playfair Display"', '900 40px "Playfair Display"'];
    return Promise.race([Promise.all(ds.map(function (f) { return document.fonts.load(f, "Ấộữ"); })), new Promise(function (r) { setTimeout(r, 3500); })]);
  }
  function taoBo() {
    if (!SP) { toast("Anh/chị tải ảnh sản phẩm trước nhé (hoặc bấm Dùng thử sản phẩm mẫu)."); $("drop").scrollIntoView({ behavior: "smooth" }); return; }
    var nut = $("btnCreate"); nut.disabled = true;
    choFont().then(function () {
      var box = $("results"); box.innerHTML = ""; the = [];
      Poster.BO_CUC.forEach(function (bc, i) {
        var el = $("cardTpl").content.firstElementChild.cloneNode(true);
        el.querySelector(".so").textContent = i + 1; el.querySelector(".ten-vai").textContent = bc.ten;
        var dl = el.querySelector(".btn-dl"); if (!MO_KHOA_PRO && i >= SO_TAM_MIEN_PHI) dl.innerHTML = '🔒 Tải PNG <span class="pro">PRO</span>';
        dl.onclick = function () { taiMot(i); }; el.querySelector(".btn-ai").onclick = function () { dungAI(i); };
        box.appendChild(el); the.push({ el: el, cv: el.querySelector("canvas") });
      });
      daTao = true; veLai(true); $("emptyState").hidden = true; $("btnZip").hidden = false;
      $("btnZip").innerHTML = MO_KHOA_PRO ? "⬇ Tải cả bộ 10 tấm (.zip)" : '⬇ Tải cả bộ 10 tấm (.zip) <span class="pro">PRO</span>';
      $("stageSub").innerHTML = "Sửa chữ, đổi màu, đổi khổ ở bên trái — cả 10 poster tự cập nhật.";
      nut.disabled = false; if (innerWidth < 900) box.scrollIntoView({ behavior: "smooth" });
    });
  }
  var hen = 0;
  function veLai(ngay) {
    if (!daTao || !SP) return; clearTimeout(hen);
    var lam = function () { SP.scale = S.co / 100; the.forEach(function (t, i) { Poster.ve(t.cv, i, H(), SP, S.d, mauDung(), S.pc); }); };
    if (ngay) lam(); else hen = setTimeout(lam, 120);
  }

  /* ---------- tải về ---------- */
  function tenFile(i) { return "poster-" + ("0" + (i + 1)).slice(-2) + "-" + Poster.BO_CUC[i].ma + "-" + S.kho.replace(":", "x") + ".png"; }
  function luuBlob(blob, ten) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = ten; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  function sauTai() { if (window.hienGopY) window.hienGopY(); if (window.moiVaoNhom) window.moiVaoNhom(); }
  function taiMot(i) {
    if (!MO_KHOA_PRO && i >= SO_TAM_MIEN_PHI) return hopPro("Tải poster " + (i + 1));
    the[i].cv.toBlob(function (b) { luuBlob(b, tenFile(i)); toast("Đã tải poster " + (i + 1) + "."); sauTai(); }, "image/png");
  }
  function taiZip() {
    if (!MO_KHOA_PRO) return hopPro("Tải cả bộ .zip");
    if (!window.JSZip) return toast("Chưa tải xong công cụ nén, anh/chị chờ vài giây rồi bấm lại nhé.");
    var z = new JSZip(), xong = 0; toast("Đang nén 10 poster…");
    the.forEach(function (t, i) { t.cv.toBlob(function (b) { z.file(tenFile(i), b); if (++xong === 10)
      z.generateAsync({ type: "blob" }).then(function (blob) { luuBlob(blob, "bo-10-poster-" + S.kho.replace(":", "x") + ".zip"); toast("Đã tải cả bộ 10 poster."); sauTai(); }); }, "image/png"); });
  }

  /* ---------- hộp thoại ---------- */
  function hop(html) {
    var nen = document.createElement("div"); nen.className = "modal-nen"; nen.innerHTML = '<div class="modal" role="dialog">' + html + "</div>";
    nen.onclick = function (e) { if (e.target === nen || e.target.classList.contains("dong")) nen.remove(); };
    document.body.appendChild(nen); return nen;
  }
  /* ---------- Affiliate Affitor: mã khách cố định trên máy + ghi lead khi bấm Nhắn Zalo ---------- */
  var KHOA_MA = "studio-poster-ma-khach";
  function maKhach() {
    var ma = null; try { ma = localStorage.getItem(KHOA_MA); } catch (e) {}
    if (!/^SP[A-Z0-9]{6}$/.test(ma || "")) { var cs = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", a = new Uint32Array(6); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 1e9; });
      ma = "SP"; for (var i = 0; i < 6; i++) ma += cs[a[i] % cs.length]; try { localStorage.setItem(KHOA_MA, ma); } catch (e) {} }
    return ma;
  }
  function clickAffitor() {
    try { if (window.affitor && typeof window.affitor.getClickId === "function") { var c = window.affitor.getClickId(); if (c) return c; } } catch (e) {}
    var m = document.cookie.match(/(?:^|;\s*)affitor_click_id=([^;]+)/); return m ? decodeURIComponent(m[1]) : null;
  }
  var daGhiLead = false;
  function ghiLead() {
    var click = clickAffitor(); if (!click || daGhiLead) return; daGhiLead = true; var ma = maKhach();
    try { if (window.affitor && typeof window.affitor.signup === "function") window.affitor.signup(ma); } catch (e) {}
    if (location.protocol !== "file:") fetch("api/affitor", { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({ viec: "lead", ma: ma, click_id: click }) }).catch(function () {});
  }
  function hopPro(viec) {
    var ma = maKhach();
    var n = hop("<h3>🔒 " + viec + " là tính năng PRO</h3><p>Bản Thường: xem đủ 10 poster, tải miễn phí 3 tấm đầu.</p>" +
      "<ul><li>Tải đủ 10 poster + cả bộ .zip</li><li>Dựng cảnh AI như ảnh chụp thật</li><li>Đủ 3 khổ 4:5 · 1:1 · 9:16</li></ul>" +
      '<p><b>Bản PRO: 99K</b> — nhắn Zalo cho Phong để mở khoá, gửi kèm <b>mã khách</b> của bạn:</p>' +
      '<div class="ma-khach"><span>Mã khách</span><b>' + ma + '</b><button class="ghost small chep-ma" type="button">📋 Chép mã</button></div>' +
      '<div class="nut-hang"><a class="primary small btn-zalo" href="' + ZALO + '" target="_blank" rel="noopener">Nhắn Zalo mở PRO</a>' +
      '<button class="ghost small dong" type="button">Để sau</button></div>');
    n.querySelector(".btn-zalo").addEventListener("click", ghiLead);
    n.querySelector(".chep-ma").onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(ma) : Promise.reject()).then(function () { toast("Đã chép mã khách " + ma + "."); }, function () { toast("Mã khách của bạn: " + ma); }); };
  }
  var trangThaiAI = null;
  function kiemAI() {
    if (trangThaiAI) return Promise.resolve(trangThaiAI);
    if (location.protocol === "file:") return Promise.resolve(trangThaiAI = { bat: false });
    return fetch("api/tao-anh-ai", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : { bat: false }; })
      .catch(function () { return { bat: false }; }).then(function (j) { return (trangThaiAI = j); });
  }
  function dungAI(i) {
    var lenh = Poster.cauLenh(i, Poster.bangMau(mauDung(), S.pc), S.kho, S.pc);
    kiemAI().then(function (st) {
      if (!st.bat) {
        var n = hop("<h3>✨ Dựng cảnh AI — poster " + (i + 1) + "</h3><p>AI dựng lại cảnh như ảnh chụp studio thật, giữ nguyên sản phẩm. Tính năng này tốn phí tạo ảnh nên đang mở cho bản <b>PRO</b>.</p>" +
          "<p>Miễn phí: sao chép câu lệnh dưới đây, dán vào ChatGPT hoặc Gemini kèm ảnh sản phẩm của bạn.</p><textarea readonly></textarea>" +
          '<div class="nut-hang"><button class="primary small chep" type="button">📋 Sao chép câu lệnh</button><a class="ghost small" href="' + ZALO + '" target="_blank" rel="noopener">Mở PRO qua Zalo</a>' +
          '<button class="ghost small dong" type="button">Đóng</button></div>');
        var ta = n.querySelector("textarea"); ta.value = lenh;
        n.querySelector(".chep").onclick = function () { ta.select(); (navigator.clipboard ? navigator.clipboard.writeText(lenh) : Promise.reject()).then(function () { toast("Đã sao chép câu lệnh AI."); },
          function () { try { document.execCommand("copy"); toast("Đã sao chép câu lệnh AI."); } catch (e) { toast("Bôi đen ô chữ rồi sao chép nhé."); } }); };
        return;
      }
      var kq = the[i].el.querySelector(".ai-kq"), nut = the[i].el.querySelector(".btn-ai"); kq.hidden = false; nut.disabled = true;
      kq.innerHTML = '<div class="loading"><div class="spinner"></div><span>AI đang dựng cảnh, khoảng 20–40 giây…</span></div>';
      var c = document.createElement("canvas"), k = Math.min(1, 1024 / Math.max(SP.img.width, SP.img.height)); c.width = Math.round(SP.img.width * k); c.height = Math.round(SP.img.height * k);
      c.getContext("2d").drawImage(SP.img, 0, 0, c.width, c.height);
      fetch("api/tao-anh-ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ anh: c.toDataURL("image/png"), lenh: lenh, kho: S.kho }) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (x) { nut.disabled = false;
          if (!x.ok || !x.j.anh) { kq.innerHTML = '<div class="hint">AI chưa dựng được (' + (x.j.loi || "lỗi") + "). Thử lại sau ít phút nhé.</div>"; return; }
          kq.innerHTML = '<img alt="Cảnh AI"><div class="hint">Ảnh AI chưa có chữ. Soi kỹ nhãn sản phẩm trước khi dùng.</div><button class="ghost small" type="button">Tải ảnh AI</button>';
          kq.querySelector("img").src = x.j.anh; kq.querySelector("button").onclick = function () { fetch(x.j.anh).then(function (r) { return r.blob(); }).then(function (b) { luuBlob(b, "canh-ai-" + (i + 1) + ".png"); sauTai(); }); };
        }).catch(function () { nut.disabled = false; kq.innerHTML = '<div class="hint">Mất kết nối, thử lại nhé.</div>'; });
    });
  }

  /* ---------- khởi động ---------- */
  doc(); S.d = S.d || {};
  O.forEach(function (k) { var el = $(k); el.value = S.d[k] || ""; el.addEventListener("input", function () { S.d[k] = el.value.trim(); ghi(); veLai(); }); });
  if (S.xoaNen === false) S.nen = "giu"; delete S.xoaNen;
  if (!CHE_NEN.some(function (x) { return x.k === S.nen; })) S.nen = "ai";
  if (!PHONG_CACH.some(function (x) { return x.k === S.pc; })) S.pc = "tu-nhien";
  veNen(); vePC();
  $("coSP").value = S.co; $("coSPso").textContent = S.co + "%";
  $("coSP").oninput = function () { S.co = +this.value; $("coSPso").textContent = S.co + "%"; ghi(); veLai(); };
  $("fileInput").onchange = function () { var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { napAnh(r.result, f.name, true); }; r.readAsDataURL(f); };
  var dr = $("drop");
  ["dragenter", "dragover"].forEach(function (ev) { dr.addEventListener(ev, function (e) { e.preventDefault(); dr.classList.add("over"); }); });
  ["dragleave", "drop"].forEach(function (ev) { dr.addEventListener(ev, function (e) { e.preventDefault(); dr.classList.remove("over"); }); });
  dr.addEventListener("drop", function (e) { var f = e.dataTransfer.files[0]; if (f && /^image\//.test(f.type)) { var r = new FileReader(); r.onload = function () { napAnh(r.result, f.name, true); }; r.readAsDataURL(f); } });
  $("btnSample").onclick = function () {
    O.forEach(function (k) { if (!S.d[k]) { S.d[k] = MAU_THU[k]; $(k).value = MAU_THU[k]; } }); ghi();
    try { localStorage.removeItem(KHOA_ANH); } catch (e) {}
    napAnh("mau/san-pham-mau.png", "san-pham-mau.png", false, taoBo);
  };
  $("btnCreate").onclick = taoBo; $("btnZip").onclick = taiZip;
  veMau(); veKho();
  try { var a = JSON.parse(localStorage.getItem(KHOA_ANH) || "null"); if (a && a.src) napAnh(a.src, a.ten, false); } catch (e) {}
})();
