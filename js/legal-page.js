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
      let openScrollY = 0;
      menuBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !drawer.classList.contains("open");
        drawer.classList.toggle("open", willOpen);
        if (willOpen) openScrollY = window.scrollY;
      });
      drawer.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => drawer.classList.remove("open"));
      });
      window.addEventListener("scroll", () => {
        if (drawer.classList.contains("open") && Math.abs(window.scrollY - openScrollY) > 10) {
          drawer.classList.remove("open");
        }
      }, { passive: true });
      document.addEventListener("click", (e) => {
        if (drawer.classList.contains("open") && !drawer.contains(e.target) && !menuBtn.contains(e.target)) {
          drawer.classList.remove("open");
        }
      });
    }

    const contactForm = document.getElementById("portalContactForm");
    if (contactForm) {
      contactForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const cfg = window.SITE_CONFIG || {};
        const to = cfg.contactEmail || "prepwave.pushpushpendra@gmail.com";
        const name = (document.getElementById("contactName").value || "").trim();
        const email = (document.getElementById("contactEmailInput").value || "").trim();
        const subject = (document.getElementById("contactSubject").value || "").trim();
        const msg = (document.getElementById("contactMessage").value || "").trim();
        const statusEl = document.getElementById("contactFormStatus");
        const mailtoUrl = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent("[KaushalUP] " + subject)}&body=${encodeURIComponent("Name: " + name + "\nEmail: " + email + "\n\n" + msg)}`;
        if (statusEl) {
          statusEl.style.display = "block";
          statusEl.textContent = currentLang === "hi"
            ? "धन्यवाद! आपका संदेश भेजने के लिए ईमेल क्लाइंट खुल रहा है।"
            : "Thank you! Opening your email client to send your message.";
        }
        window.location.href = mailtoUrl;
      });
    }
  });
})();
