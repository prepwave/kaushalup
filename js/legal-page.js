(function () {
  "use strict";
  let currentLang = localStorage.getItem("cm_kamal_lang") === "en" ? "en" : "hi";

  function applyTranslations() {
    document.documentElement.lang = currentLang;
    document.querySelectorAll("[data-hi][data-en]").forEach((el) => {
      const val = currentLang === "hi" ? el.getAttribute("data-hi") : el.getAttribute("data-en");
      if (val !== null) el.textContent = val;
    });
    const label = document.getElementById("langToggleLabel");
    if (label) label.textContent = currentLang === "hi" ? "English" : "हिन्दी";
  }

  function applyConfigPlaceholders() {
    const cfg = window.SITE_CONFIG || {};
    document.querySelectorAll("[data-cfg]").forEach((el) => {
      const key = el.getAttribute("data-cfg");
      if (key && cfg[key]) {
        el.textContent = cfg[key];
        if (el.tagName === "A" && key.toLowerCase().includes("email")) {
          el.setAttribute("href", "mailto:" + cfg[key]);
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyConfigPlaceholders();
    applyTranslations();

    const langBtn = document.getElementById("langToggleBtn");
    if (langBtn) {
      langBtn.addEventListener("click", () => {
        currentLang = currentLang === "hi" ? "en" : "hi";
        localStorage.setItem("cm_kamal_lang", currentLang);
        applyTranslations();
      });
    }

    const menuBtn = document.getElementById("mobileMenuBtn");
    const drawer = document.getElementById("mobileDrawer");
    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", () => drawer.classList.toggle("open"));
    }

    const contactForm = document.getElementById("portalContactForm");
    if (contactForm) {
      contactForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const cfg = window.SITE_CONFIG || {};
        const to = cfg.contactEmail || "kaushalendras200@gmail.com";
        const name = (document.getElementById("contactName").value || "").trim();
        const email = (document.getElementById("contactEmailInput").value || "").trim();
        const subject = (document.getElementById("contactSubject").value || "").trim();
        const msg = (document.getElementById("contactMessage").value || "").trim();
        const statusEl = document.getElementById("contactFormStatus");
        const mailtoUrl = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent("[KaushalUP] " + subject)}&body=${encodeURIComponent("Name: " + name + "\nEmail: " + email + "\n\n" + msg)}`;
        if (statusEl) {
          statusEl.style.display = "block";
          statusEl.textContent = currentLang === "hi"
            ? "धन्यवाद! आपका ईमेल ऐप खुल रहा है — आप सीधे " + to + " पर भी संदेश भेज सकते हैं।"
            : "Thank you! Opening your email client — you can also write directly to " + to + ".";
        }
        window.location.href = mailtoUrl;
      });
    }
  });
})();
