/* Nút "Tham gia nhóm" + lời mời sau khi tải (dùng chung cho các app Studio của Nhật Phong).
   Đổi link nhóm ở LINK_NHOM; để trống thì không hiện gì. */
(function () {
  "use strict";
  var LINK_NHOM = "https://www.facebook.com/groups/1703456918225381";
  var LINK_ZALO = "https://zalo.me/g/bpdaphoeyvvg4xaaafax";
  var TEN_NHOM = "Cộng đồng Studio AI – Nhật Phong";
  var KHOA = "studio-nhom-moi";
  window.NHOM_LINKS = { facebook: LINK_NHOM, zalo: LINK_ZALO };
  if (!LINK_NHOM) { window.moiVaoNhom = function () {}; return; }

  var css = document.createElement("style");
  css.textContent =
    ".nhom-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;background:#1877F2;color:#fff!important;font-weight:700;font-size:13px;text-decoration:none;white-space:nowrap;flex:none}" +
    ".nhom-btn:hover{filter:brightness(1.08)}" +
    ".nhom-btn.zalo{background:#fff;color:#0068FF!important;box-shadow:inset 0 0 0 2px #0068FF}" +
    ".nhom-hop .nhom-btn+.nhom-btn{margin-top:8px}" +
    ".nhom-btn svg{width:16px;height:16px;flex:none}" +
    ".nhom-nen{position:fixed;inset:0;z-index:1000;background:rgba(10,14,25,.55);display:flex;align-items:center;justify-content:center;padding:16px}" +
    ".nhom-hop{background:#fff;color:#0F1B33;max-width:380px;width:100%;border-radius:18px;padding:24px 22px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.35);font-family:inherit}" +
    ".nhom-hop h3{margin:8px 0 6px;font-size:19px}" +
    ".nhom-hop p{margin:0 0 16px;color:#5B6B86;font-size:14.5px;line-height:1.5}" +
    ".nhom-hop .nhom-btn{justify-content:center;width:100%;padding:12px;font-size:15px}" +
    ".nhom-sau{margin-top:10px;background:none;border:0;color:#5B6B86;cursor:pointer;font-size:13.5px}" +
    "@media (max-width:520px){.nhom-btn .chu-dai{display:none}}";
  document.head.appendChild(css);

  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm-8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0c-.3 0-.6 0-1 .1 1.2.8 2 2 2 3.4V19h6v-2.5c0-2.3-4.7-3.5-7-3.5z"/></svg>';

  function nut(chu, link, them) {
    var a = document.createElement("a");
    a.className = "nhom-btn" + (them ? " " + them : ""); a.href = link || LINK_NHOM; a.target = "_blank"; a.rel = "noopener";
    a.innerHTML = ICON + chu; return a;
  }

  // Nút trên thanh đầu
  var top = document.querySelector(".topbar .wrap") || document.querySelector(".topbar");
  if (top) {
    var b = nut('Nhóm Facebook<span class="chu-dai">&nbsp;miễn phí</span>');
    var cuoi = top.lastElementChild;
    if (cuoi && cuoi !== top.firstElementChild) top.insertBefore(b, cuoi); else top.appendChild(b);
    if (LINK_ZALO) top.insertBefore(nut("Nhóm Zalo", LINK_ZALO, "zalo"), b.nextSibling);
  }

  // Lời mời sau khi tải xong (nhắc lại sau 3 ngày nếu bấm "Để sau", không hỏi nữa nếu đã tham gia)
  function doc() { try { return JSON.parse(localStorage.getItem(KHOA) || "{}"); } catch (e) { return {}; } }
  function ghi(v) { try { localStorage.setItem(KHOA, JSON.stringify(v)); } catch (e) {} }
  window.moiVaoNhom = function () {
    var s = doc();
    if (s.daVao || (s.sau && Date.now() - s.sau < 3 * 864e5)) return;
    setTimeout(function () {
      var nen = document.createElement("div"); nen.className = "nhom-nen";
      nen.innerHTML = '<div class="nhom-hop" role="dialog" aria-label="Mời tham gia nhóm"><div style="font-size:34px">🎉</div>' +
        "<h3>Tải xong rồi!</h3><p>Tham gia <b>" + TEN_NHOM + "</b> (Facebook hoặc Zalo) để nhận mẫu mới, mẹo dùng AI và hỏi đáp trực tiếp. Hoàn toàn miễn phí.</p></div>";
      var hop = nen.firstChild, vao = nut("Vào nhóm Facebook");
      var sau = document.createElement("button"); sau.className = "nhom-sau"; sau.type = "button"; sau.textContent = "Để sau";
      hop.appendChild(vao);
      if (LINK_ZALO) { var z = nut("Vào nhóm Zalo", LINK_ZALO, "zalo"); z.onclick = function () { ghi({ daVao: 1 }); setTimeout(dong, 50); }; hop.appendChild(z); }
      hop.appendChild(document.createElement("br")); hop.appendChild(sau);
      function dong() { nen.remove(); }
      vao.onclick = function () { ghi({ daVao: 1 }); setTimeout(dong, 50); };
      sau.onclick = function () { ghi({ sau: Date.now() }); dong(); };
      nen.onclick = function (e) { if (e.target === nen) { ghi({ sau: Date.now() }); dong(); } };
      document.body.appendChild(nen);
    }, 700);
  };
})();
