// ===== Customer Website — Thulasi Soup Kadai =====
(function () {
  "use strict";

  /* ---------- SVG Icons ---------- */
  var ICON_BOWL =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11h16c0 4.4-3.6 8-8 8s-8-3.6-8-8z"/><path d="M9 4c-.6.9-.6 1.8 0 2.7M12.5 3.5c-.6.9-.6 1.8 0 2.7M16 4c-.6.9-.6 1.8 0 2.7"/></svg>';

  /* ---------- Helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Google Drive share links → direct image URL
  function normalizeImageUrl(url) {
    var u = String(url || "").trim();
    if (!u) return u;
    var m = u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
            u.match(/drive\.google\.com\/.*[?&]id=([a-zA-Z0-9_-]+)/);
    if (m && m[1]) return "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w1000";
    return u;
  }

  var DEFAULT_OPEN = "We're serving from 3 pm";
  var DEFAULT_CLOSED = "See you soon!";

  var statusCard = document.getElementById("statusCard");
  var statusBadgeText = document.getElementById("statusBadgeText");
  var statusTitle = document.getElementById("statusTitle");
  var statusMessage = document.getElementById("statusMessage");
  var locationBtn = document.getElementById("locationBtn");
  var menuSection = document.getElementById("menuSection");
  var brandLogo = document.getElementById("brandLogo");
  var brandSvg = document.getElementById("brandSvg");
  var footerLogo = document.getElementById("footerLogo");
  var footerSvg = document.getElementById("footerSvg");

  function renderStatus(status, message) {
    var open = status !== "closed";
    statusCard.className = "status-card " + (open ? "open" : "closed");
    statusBadgeText.textContent = open ? "OPEN TODAY" : "CLOSED TODAY";
    statusTitle.textContent = open ? "We're Open Today" : "We're Closed Today";
    statusMessage.textContent = (message && String(message).trim()) || (open ? DEFAULT_OPEN : DEFAULT_CLOSED);
    // Closed → hide the whole menu section (status card + directions + footer only)
    if (menuSection) menuSection.classList.toggle("hidden", !open);
  }

  function setLogo(img, svg, u) {
    if (!img || !svg) return;
    img.onload = function () {
      img.classList.remove("hidden");
      svg.classList.add("hidden");
    };
    img.onerror = function () {
      img.classList.add("hidden");
      svg.classList.remove("hidden");
    };
    img.src = u;
  }

  function applyLogo(url) {
    var u = normalizeImageUrl(url);
    if (!u) return;
    setLogo(brandLogo, brandSvg, u);
    setLogo(footerLogo, footerSvg, u);
  }

  /* ---------- Contact (from admin: shop/contact) ---------- */
  var contactSection = document.getElementById("contactSection");
  var callCard = document.getElementById("callCard");
  var waCard = document.getElementById("waCard");
  var callValue = document.getElementById("callValue");
  var waValue = document.getElementById("waValue");

  // "+91 99433 11462" / "9943311462" → "919943311462" (wa.me needs bare digits)
  function waDigits(n) {
    var d = String(n || "").replace(/\D/g, "");
    if (d.length === 10) d = "91" + d; // Indian number without country code
    return d;
  }

  function renderContact(contact) {
    if (!contactSection) return;
    var phone = String((contact && contact.phone) || "").trim();
    var wa = String((contact && contact.whatsapp) || "").trim();

    // No numbers at all → hide the whole section
    if (!phone && !wa) {
      contactSection.classList.add("hidden");
      return;
    }
    contactSection.classList.remove("hidden");

    if (phone && callCard) {
      callCard.classList.remove("hidden");
      callValue.textContent = phone;
      callCard.href = "tel:" + phone.replace(/[^\d+]/g, "");
    } else if (callCard) {
      callCard.classList.add("hidden");
    }

    if (wa && waCard) {
      waCard.classList.remove("hidden");
      waValue.textContent = wa;
      waCard.href = "https://wa.me/" + waDigits(wa);
    } else if (waCard) {
      waCard.classList.add("hidden");
    }
  }

  /* ---------- Dishes ---------- */
  var skeleton = document.getElementById("dishesSkeleton");
  var grid = document.getElementById("dishesGrid");
  var empty = document.getElementById("dishesEmpty");

  function showSkeleton() {
    skeleton.classList.remove("hidden");
    grid.classList.add("hidden");
    empty.classList.add("hidden");
  }

  function renderDishes(list) {
    skeleton.classList.add("hidden");

    if (!list.length) {
      grid.classList.add("hidden");
      grid.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }

    empty.classList.add("hidden");
    grid.classList.remove("hidden");

    grid.innerHTML = list.map(function (d) {
      var priceHtml = d.price
        ? '<span class="price-pill">₹' + esc(d.price) + "</span>"
        : "";
      var img = d.imageUrl
        ? '<img class="dish-img" src="' + esc(normalizeImageUrl(d.imageUrl)) + '" alt="' + esc(d.name) +
          '" loading="lazy" onerror="this.style.display=\'none\'" />'
        : "";
      return (
        '<article class="dish-card">' +
          '<div class="dish-img-wrap">' +
            '<span class="dish-fallback">' + ICON_BOWL + "</span>" +
            img +
          "</div>" +
          '<div class="dish-body">' +
            '<div class="dish-row">' +
              '<h3 class="dish-name">' + esc(d.name) + "</h3>" +
              priceHtml +
            "</div>" +
          "</div>" +
        "</article>"
      );
    }).join("");

    centerSingleCard();
  }

  // Only 1 dish → keep the normal card size but center it in the row
  function centerSingleCard() {
    var cards = grid.querySelectorAll(".dish-card");
    if (cards.length !== 1) return;
    var cols = getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/);
    if (cols.length < 2) return; // single column → already full width
    var track = parseFloat(cols[0]);
    var total = grid.clientWidth;
    if (!track || !total) return;
    var card = cards[0];
    card.style.gridColumn = "1 / -1";
    card.style.justifySelf = "center";
    card.style.width = ((track / total) * 100).toFixed(2) + "%";
  }

  function loadErrorState() {
    skeleton.classList.add("hidden");
    grid.classList.add("hidden");
    empty.classList.remove("hidden");
    empty.querySelector("h3").textContent = "Couldn't load the menu";
    empty.querySelector("p").textContent = "Please check your connection and reload.";
  }

  /* ---------- Firebase ---------- */
  var db = firebase.database();

  // Shop status + location + logo (live updates)
  db.ref("shop").on("value", function (snap) {
    var v = snap.val() || {};
    renderStatus(v.status, v.message);
    var url = String(v.locationUrl || "").trim();
    if (url) locationBtn.href = url;
    applyLogo(v.logoUrl);
    renderContact(v.contact);
  }, function (err) {
    console.warn("shop load failed:", err);
    renderStatus("open", "");
  });

  // Dishes list (live updates)
  showSkeleton();
  db.ref("dishes").on("value", function (snap) {
    var v = snap.val() || {};
    var list = Object.keys(v).map(function (k) {
      return {
        id: k,
        name: v[k].name || "Untitled",
        imageUrl: v[k].imageUrl || "",
        price: v[k].price || "",
        enabled: v[k].enabled !== false, // default enabled
        addedAt: v[k].addedAt || 0
      };
    }).filter(function (d) { return d.enabled; })
      .sort(function (a, b) { return b.addedAt - a.addedAt; });

    renderDishes(list);
  }, function (err) {
    console.warn("dishes load failed:", err);
    loadErrorState();
  });
})();
