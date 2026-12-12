// ===== Admin Panel — Thulasi Soup Kadai =====
(function () {
  "use strict";

  /* ---------- SVG Icons ---------- */
  var ICON_BOWL =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11h16c0 4.4-3.6 8-8 8s-8-3.6-8-8z"/><path d="M9 4c-.6.9-.6 1.8 0 2.7M12.5 3.5c-.6.9-.6 1.8 0 2.7M16 4c-.6.9-.6 1.8 0 2.7"/></svg>';

  var ICON_EYE =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';

  var ICON_EYE_OFF =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  /* ---------- Helpers ---------- */
  function $(id) { return document.getElementById(id); }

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

  var toastEl = $("toast");
  var toastTimer = null;

  function toast(msg, type) {
    toastEl.textContent = msg;
    toastEl.className = "toast " + (type || "success");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.add("hidden");
    }, 2600);
  }

  function rulesHint() {
    toast("Permission denied — update Firebase rules in console!", "error");
  }

  var DEFAULT_OPEN = "We're serving from 3 pm";
  var DEFAULT_CLOSED = "See you soon!";

  /* ---------- Firebase ---------- */
  var db = firebase.database();
  var credsRef = db.ref("admin/credentials");
  var shopRef = db.ref("shop");
  var dishesRef = db.ref("dishes");

  /* ---------- Logo (loads even before login) ---------- */
  var brandLogo = $("brandLogo");
  var brandSvg = $("brandSvg");
  var loginLogoImg = $("loginLogoImg");
  var loginLogoSvg = $("loginLogoSvg");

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
    setLogo(loginLogoImg, loginLogoSvg, u);
  }

  shopRef.child("logoUrl").once("value").then(function (snap) {
    applyLogo(snap.val());
  }).catch(function () { /* ignore */ });

  /* ---------- Auth ---------- */
  var loginView = $("loginView");
  var panelView = $("panelView");
  var loginForm = $("loginForm");
  var setupMode = false;

  /* ---------- Password visibility toggle ---------- */
  var pwInput = $("password");
  var eyeBtn = $("togglePassword");

  if (eyeBtn && pwInput) {
    eyeBtn.addEventListener("click", function () {
      var showing = pwInput.type === "text";
      pwInput.type = showing ? "password" : "text";
      eyeBtn.innerHTML = showing ? ICON_EYE : ICON_EYE_OFF;
      eyeBtn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
      pwInput.focus();
    });
  }

  function showLogin(isSetup) {
    setupMode = !!isSetup;
    panelView.classList.add("hidden");
    loginView.classList.remove("hidden");

    if (setupMode) {
      $("loginTitle").textContent = "Create Admin Account";
      $("loginSub").textContent = "First time setup — set your username & password";
      $("loginBtn").textContent = "Create Account";
      $("password").setAttribute("autocomplete", "new-password");
    }
  }

  function showPanel() {
    loginView.classList.add("hidden");
    panelView.classList.remove("hidden");
    loadShop();
    loadDishes();
  }

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var u = $("username").value.trim();
    var p = $("password").value;

    if (!u || !p) {
      toast("Enter username & password", "error");
      return;
    }

    if (setupMode) {
      if (p.length < 4) {
        toast("Password must be at least 4 characters", "error");
        return;
      }
      credsRef.set({ username: u, password: p }).then(function () {
        sessionStorage.setItem("tsk_admin", "1");
        toast("Admin account created!");
        showPanel();
      }).catch(function (err) {
        console.warn(err);
        rulesHint();
      });
      return;
    }

    credsRef.once("value").then(function (snap) {
      var c = snap.val();
      if (c && c.username === u && c.password === p) {
        sessionStorage.setItem("tsk_admin", "1");
        toast("Welcome back, " + u + "!");
        showPanel();
      } else {
        toast("Invalid username or password", "error");
      }
    }).catch(function (err) {
      console.warn(err);
      rulesHint();
    });
  });

  $("logoutBtn").addEventListener("click", function () {
    sessionStorage.removeItem("tsk_admin");
    toast("Logged out");
    showLogin(false);
  });

  /* ---------- Shop Status ---------- */
  var pendingStatus = "open";

  function setStatusUI(status) {
    pendingStatus = status === "closed" ? "closed" : "open";
    var btns = $("statusSeg").querySelectorAll(".seg-btn");
    btns.forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-status") === pendingStatus);
    });
    $("shopMessage").placeholder =
      pendingStatus === "open" ? "Default: " + DEFAULT_OPEN : "Default: " + DEFAULT_CLOSED;
  }

  $("statusSeg").addEventListener("click", function (e) {
    var btn = e.target.closest(".seg-btn");
    if (btn) setStatusUI(btn.getAttribute("data-status"));
  });

  function loadShop() {
    shopRef.once("value").then(function (snap) {
      var v = snap.val() || {};
      setStatusUI(v.status || "open");
      $("shopMessage").value = v.message || "";
      $("locationUrl").value = v.locationUrl || "";
      $("logoUrl").value = v.logoUrl || "";
      var c = v.contact || {};
      $("contactPhone").value = c.phone || "";
      $("contactWhatsapp").value = c.whatsapp || "";
      applyLogo(v.logoUrl);
    }).catch(function (err) {
      console.warn(err);
      rulesHint();
    });
  }

  $("saveStatusBtn").addEventListener("click", function () {
    var msg = $("shopMessage").value.trim();
    shopRef.update({ status: pendingStatus, message: msg }).then(function () {
      toast("Status saved — customer site updated");
    }).catch(function (err) {
      console.warn(err);
      rulesHint();
    });
  });

  $("saveLocationBtn").addEventListener("click", function () {
    var url = $("locationUrl").value.trim();
    shopRef.update({ locationUrl: url }).then(function () {
      toast("Location saved");
    }).catch(function (err) {
      console.warn(err);
      rulesHint();
    });
  });

  $("saveLogoBtn").addEventListener("click", function () {
    var url = normalizeImageUrl($("logoUrl").value.trim());
    $("logoUrl").value = url;
    shopRef.update({ logoUrl: url }).then(function () {
      applyLogo(url);
      toast("Logo saved — site updated");
    }).catch(function (err) {
      console.warn(err);
      rulesHint();
    });
  });

  /* ---------- Contact Details ---------- */
  $("saveContactBtn").addEventListener("click", function () {
    var phone = $("contactPhone").value.trim();
    var wa = $("contactWhatsapp").value.trim();
    shopRef.update({ contact: { phone: phone, whatsapp: wa } }).then(function () {
      toast(phone || wa ? "Contact saved — site updated" : "Contact cleared — hidden on site");
    }).catch(function (err) {
      console.warn(err);
      rulesHint();
    });
  });

  $("deleteContactBtn").addEventListener("click", function () {
    if (!confirm("Delete contact details from the site?")) return;
    shopRef.child("contact").remove().then(function () {
      $("contactPhone").value = "";
      $("contactWhatsapp").value = "";
      toast("Contact removed — hidden on site");
    }).catch(function (err) {
      console.warn(err);
      rulesHint();
    });
  });

  /* ---------- Dishes ---------- */
  $("addDishBtn").addEventListener("click", function () {
    var url = normalizeImageUrl($("dishUrl").value.trim());
    var name = $("dishName").value.trim();
    var price = $("dishPrice").value.trim();

    if (!url) { toast("Enter image URL", "error"); return; }
    if (!name) { toast("Enter dish name", "error"); return; }

    $("dishUrl").value = url;

    dishesRef.push({
      name: name,
      imageUrl: url,
      price: price,
      enabled: true,
      addedAt: Date.now()
    }).then(function () {
      $("dishUrl").value = "";
      $("dishName").value = "";
      $("dishPrice").value = "";
      toast('"' + name + '" added');
    }).catch(function (err) {
      console.warn(err);
      rulesHint();
    });
  });

  function loadDishes() {
    dishesRef.on("value", function (snap) {
      var v = snap.val() || {};
      var list = Object.keys(v).map(function (k) {
        return {
          id: k,
          name: v[k].name || "",
          imageUrl: v[k].imageUrl || "",
          price: v[k].price || "",
          enabled: v[k].enabled !== false,
          addedAt: v[k].addedAt || 0
        };
      }).sort(function (a, b) { return b.addedAt - a.addedAt; });

      $("dishCount").textContent = list.length;

      var manageList = $("manageList");
      var manageEmpty = $("manageEmpty");

      if (!list.length) {
        manageList.innerHTML = "";
        manageList.classList.add("hidden");
        manageEmpty.classList.remove("hidden");
        return;
      }

      manageEmpty.classList.add("hidden");
      manageList.classList.remove("hidden");

      manageList.innerHTML = list.map(function (d) {
        var on = d.enabled !== false;
        return (
          '<div class="manage-item' + (on ? "" : " is-disabled") + '" data-id="' + esc(d.id) + '" data-enabled="' + on + '">' +
            '<div class="manage-thumb">' +
              (d.imageUrl
                ? '<img src="' + esc(d.imageUrl) + '" alt="" onerror="this.style.display=\'none\'" />'
                : ICON_BOWL) +
            "</div>" +
            '<div class="manage-fields">' +
              '<input class="m-name" type="text" value="' + esc(d.name) + '" placeholder="Dish name" />' +
              '<div class="manage-sub">' +
                '<input class="m-price" type="text" inputmode="numeric" value="' + esc(d.price) + '" placeholder="Price ₹ (optional)" />' +
                '<input class="m-url" type="url" value="' + esc(d.imageUrl) + '" placeholder="Image URL" />' +
              "</div>" +
              '<div class="manage-actions">' +
                '<button type="button" class="m-toggle' + (on ? " on" : "") + '" aria-pressed="' + on + '" aria-label="Enable or disable dish">' +
                  '<span class="switch-track"><span class="switch-thumb"></span></span>' +
                  '<span class="m-toggle-text">' + (on ? "Enabled" : "Disabled") + "</span>" +
                "</button>" +
                '<button class="btn btn-green btn-sm m-save">Save</button>' +
                '<button class="btn btn-danger btn-sm m-delete">Delete</button>' +
              "</div>" +
            "</div>" +
          "</div>"
        );
      }).join("");
    }, function (err) {
      console.warn(err);
      rulesHint();
    });
  }

  $("manageList").addEventListener("click", function (e) {
    var item = e.target.closest(".manage-item");
    if (!item) return;
    var id = item.getAttribute("data-id");

    // Enable / Disable toggle
    var toggle = e.target.closest(".m-toggle");
    if (toggle) {
      var next = !(toggle.getAttribute("aria-pressed") === "true");
      dishesRef.child(id).update({ enabled: next })
        .then(function () { toast(next ? "Dish enabled — visible on site" : "Dish disabled — hidden from site"); })
        .catch(function (err) { console.warn(err); rulesHint(); });
      return;
    }

    if (e.target.classList.contains("m-save")) {
      var name = item.querySelector(".m-name").value.trim();
      var price = item.querySelector(".m-price").value.trim();
      var url = normalizeImageUrl(item.querySelector(".m-url").value.trim());

      if (!name) { toast("Dish name can't be empty", "error"); return; }

      item.querySelector(".m-url").value = url;

      dishesRef.child(id).update({ name: name, price: price, imageUrl: url })
        .then(function () { toast("Dish updated"); })
        .catch(function (err) { console.warn(err); rulesHint(); });
    }

    if (e.target.classList.contains("m-delete")) {
      if (!confirm("Delete this dish?")) return;
      dishesRef.child(id).remove()
        .then(function () { toast("Dish removed"); })
        .catch(function (err) { console.warn(err); rulesHint(); });
    }
  });

  /* ---------- Boot ---------- */
  if (sessionStorage.getItem("tsk_admin") === "1") {
    showPanel();
  } else {
    // Check if admin account exists → login or first-time setup
    credsRef.once("value").then(function (snap) {
      showLogin(!snap.exists());
    }).catch(function (err) {
      console.warn(err);
      showLogin(false);
      rulesHint();
    });
  }
})();
