/* Bài 6.3 (KOL Mùa 4): nút "Góp ý cho tôi" hiện sau khi tải ảnh xong.
   Dùng link nhóm có sẵn trong nhom.js (window.NHOM_LINKS), không thêm link lạ. */
(function () {
  "use strict";
  var css = document.createElement("style");
  css.textContent =
    ".gopy{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:18px 0 0;padding:14px 16px;border-radius:14px;background:#EEF4FF;border:1px solid #C9DAFB;color:#0F1B33}" +
    ".gopy b{font-size:15px}.gopy span{color:#5B6B86;font-size:13.5px;flex:1 1 220px}" +
    ".gopy a{display:inline-flex;align-items:center;padding:9px 14px;border-radius:999px;font-weight:700;font-size:14px;text-decoration:none;background:#1877F2;color:#fff}" +
    ".gopy a.zalo{background:#fff;color:#0068FF;box-shadow:inset 0 0 0 2px #0068FF}" +
    ".chan-trang{text-align:center;color:#5B6B86;font-size:13px;padding:18px 16px 26px}";
  document.head.appendChild(css);

  window.hienGopY = function () {
    var L = window.NHOM_LINKS || {};
    if (!L.zalo && !L.facebook) return;
    var stage = document.querySelector(".stage");
    if (!stage || document.getElementById("gopY")) return;
    var hop = document.createElement("div");
    hop.className = "gopy"; hop.id = "gopY";
    hop.innerHTML = "<b>💬 Góp ý cho tôi</b><span>Poster dùng được chưa? Chỗ nào cần sửa? Phong đọc từng góp ý để làm app tốt hơn.</span>";
    function nut(chu, link, lop) {
      var a = document.createElement("a");
      a.href = link; a.target = "_blank"; a.rel = "noopener"; a.textContent = chu;
      if (lop) a.className = lop; hop.appendChild(a);
    }
    if (L.zalo) nut("Góp ý qua Zalo", L.zalo, "zalo");
    if (L.facebook) nut("Góp ý qua Facebook", L.facebook);
    stage.appendChild(hop);
  };
})();
