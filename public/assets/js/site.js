(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");

  // Mobile navigation
  var toggle = document.querySelector(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = doc.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && doc.classList.contains("nav-open")) {
        doc.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1020 && doc.classList.contains("nav-open")) {
        doc.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Header shadow on scroll
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // Reveal on scroll
  var reveals = document.querySelectorAll(".reveal");
  // Stagger sibling reveals by 60ms (capped) so groups enter in sequence
  reveals.forEach(function (el) {
    var i = 0, prev = el.previousElementSibling;
    while (prev) { if (prev.classList.contains("reveal")) i++; prev = prev.previousElementSibling; }
    if (i) el.style.setProperty("--stagger", Math.min(i, 4) * 60 + "ms");
  });
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  // Current year
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  // Order form
  var form = document.getElementById("order-form");
  if (!form) return;
  var statusEl = document.getElementById("form-status");
  var submitBtn = form.querySelector('button[type="submit"]');
  var ORDERS_EMAIL = "orders@ProfessorTitle.com";

  var labels = {
    name: "Contact name", company: "Company / firm", email: "Email", phone: "Phone",
    address: "Property address", county: "County", state: "State",
    transactionType: "Transaction type", role: "Your role", closingDate: "Target closing date", notes: "Notes / special instructions"
  };

  function showStatus(type, html) {
    statusEl.className = "form-status form-status--" + type + " is-visible";
    statusEl.innerHTML = html;
    statusEl.setAttribute("tabindex", "-1");
    statusEl.focus();
  }

  function setError(field, message) {
    var input = form.elements[field];
    var err = document.getElementById(field + "-error");
    if (!input) return;
    if (message) {
      input.setAttribute("aria-invalid", "true");
      if (err) { err.textContent = message; err.classList.add("is-visible"); }
    } else {
      input.removeAttribute("aria-invalid");
      if (err) { err.textContent = ""; err.classList.remove("is-visible"); }
    }
  }

  // Discourage entry of sensitive numbers (SSN / account-like digit strings) in free text
  var sensitivePattern = /\b\d{3}-\d{2}-\d{4}\b|\b\d{9,17}\b/;

  function validate(data) {
    var ok = true;
    ["name", "email", "phone", "address", "county", "state", "transactionType", "role"].forEach(function (f) {
      if (!data[f]) { setError(f, "Please complete this field."); ok = false; } else { setError(f, ""); }
    });
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) { setError("email", "Please enter a valid email address."); ok = false; }
    if (data.phone && data.phone.replace(/\D/g, "").length < 10) { setError("phone", "Please enter a 10-digit phone number."); ok = false; }
    if (data.notes && sensitivePattern.test(data.notes)) {
      setError("notes", "Please remove any Social Security, account or routing numbers. Sensitive financial information should never be sent through this form.");
      ok = false;
    } else { setError("notes", ""); }
    return ok;
  }

  function mailtoFallback(data) {
    var lines = Object.keys(labels).map(function (k) { return labels[k] + ": " + (data[k] || "-"); });
    var subject = "Title Order: " + (data.address || "New order");
    return "mailto:" + ORDERS_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent("New title order request\n\n" + lines.join("\n"));
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var fd = new FormData(form);
    var data = {};
    fd.forEach(function (v, k) { data[k] = typeof v === "string" ? v.trim() : v; });

    if (!validate(data)) {
      var firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    submitBtn.disabled = true;
    var original = submitBtn.textContent;
    submitBtn.textContent = "Sending…";
    var mailto = esc(mailtoFallback(data));
    var phone = '<a class="contact-link" href="tel:+17044673031">704-467-3031</a>';

    fetch(form.getAttribute("action") || "/api/order", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data)
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) { return { ok: res.ok, body: body }; });
      })
      .then(function (r) {
        if (r.ok && r.body && r.body.ok) {
          form.reset();
          showStatus("success", "<strong>Thank you. Your order request has been sent.</strong> Our team will follow up by email or phone. If your request is time-sensitive, please call " + phone + ".");
        } else if (r.body && r.body.fallback) {
          showStatus("info", "<strong>One more step.</strong> Online submission isn't available right now, so please <a class=\"contact-link\" href=\"" + mailto + "\">send your order by email</a> (it opens pre-filled) or call " + phone + ".");
        } else {
          throw new Error("Request failed");
        }
      })
      .catch(function () {
        showStatus("error", "<strong>We couldn't send your request.</strong> Please <a class=\"contact-link\" href=\"" + mailto + "\">email your order to " + ORDERS_EMAIL + "</a> or call " + phone + ".");
      })
      .then(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = original;
      });
  });

  form.addEventListener("input", function (e) {
    var t = e.target;
    if (t && t.name && t.getAttribute("aria-invalid") === "true" && t.value.trim()) setError(t.name, "");
  });
})();
