/* ==========================================================================
   CM Kamal Yojana Portal – Interactive Controller
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.KAMAL_DATA;
  const SITE_CFG = window.SITE_CONFIG || {};
  const ADSENSE_CFG = SITE_CFG.adsense || {};
  const isAdManagerQuery = new URLSearchParams(window.location.search).get("admanager") === "1";
  const STORAGE_LANG_KEY = "cm_kamal_lang";
  const STORAGE_CONSENT_KEY = "cm_kamal_consent_v1";
  let currentLang = localStorage.getItem(STORAGE_LANG_KEY) === "en" ? "en" : "hi";
  let heroIndex = 0;
  let heroTimer = null;
  let annIndex = 0;
  let annTimer = null;
  let activeGalleryFilter = "all";
  let activeVideoFilter = "all";
  let lightboxList = [];
  let lightboxIndex = 0;

  const STORAGE_ADS_KEY = "kamal_custom_ads_v1";
  const STORAGE_RANDOM_KEY = "kamal_random_ads_v1";
  const STORAGE_STATS_KEY = "kamal_ad_stats_v1";
  let adsList = [];
  let randomAdsMode = true;
  let adStats = { views: 0, clicks: 0 };
  let slotRotationIndex = {};
  let adRotationTimer = null;
  let uploadedAdImageData = "";

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function t(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    return obj[currentLang] || obj.hi || obj.en || "";
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeUrl(url) {
    const u = String(url || "").trim();
    if (!u) return "#";
    if (u.startsWith("#") || u.startsWith("/") || u.startsWith("https://") || u.startsWith("http://")) {
      return u;
    }
    return "#";
  }

  function applyStaticTranslations() {
    document.documentElement.lang = currentLang === "hi" ? "hi" : "en";
    document.querySelectorAll("[data-hi][data-en]").forEach((el) => {
      const val = el.getAttribute("data-" + currentLang);
      if (val !== null) {
        if (el.hasAttribute("data-html")) {
          el.innerHTML = val;
        } else {
          el.textContent = val;
        }
      }
    });

    const toggleLabel = document.getElementById("langToggleLabel");
    if (toggleLabel) {
      toggleLabel.textContent = currentLang === "hi" ? "English" : "हिन्दी";
    }
  }

  /* ------------------------------------------------------------------------
     Hero Slider
     ------------------------------------------------------------------------ */
  function renderHeroSlider() {
    const track = document.getElementById("heroTrack");
    const dots = document.getElementById("heroDots");
    if (!track || !dots) return;

    track.innerHTML = DATA.heroSlides
      .map(
        (s, idx) => `
      <div class="hero-slide">
        <img class="hero-bg" src="${s.image}" alt="${t(s.title)}" loading="${idx === 0 ? "eager" : "lazy"}" />
        <div class="hero-overlay"></div>
        <div class="container hero-content">
          <div>
            <div class="hero-pill">✦ ${t(s.pill)}</div>
            <${idx === 0 ? "h1" : "h2"} class="hero-title">${t(s.title)}</${idx === 0 ? "h1" : "h2"}>
            <p class="hero-subtitle">${t(s.subtitle)}</p>
            <div class="hero-cta-row">
              <a class="btn btn-primary" href="${s.ctaPrimary.href}">${t(s.ctaPrimary)} →</a>
              <a class="btn btn-outline-light" href="${s.ctaSecondary.href}">${t(s.ctaSecondary)}</a>
            </div>
          </div>
          <div class="hero-stat-card">
            ${s.stats
              .map(
                (st) => `
              <div class="hero-stat-item">
                <div class="hero-stat-val">${st.val}</div>
                <div class="hero-stat-lbl">${t(st.lbl)}</div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      </div>
    `
      )
      .join("");

    dots.innerHTML = DATA.heroSlides
      .map(
        (_, i) =>
          `<button class="slider-dot ${i === heroIndex ? "active" : ""}" aria-label="Slide ${
            i + 1
          }" data-slide="${i}"></button>`
      )
      .join("");

    dots.querySelectorAll(".slider-dot").forEach((btn) => {
      btn.addEventListener("click", () => {
        goToHeroSlide(Number(btn.dataset.slide));
        restartHeroTimer();
      });
    });

    updateHeroPosition();
  }

  function goToHeroSlide(idx) {
    const total = DATA.heroSlides.length;
    heroIndex = ((idx % total) + total) % total;
    updateHeroPosition();
  }

  function updateHeroPosition() {
    const track = document.getElementById("heroTrack");
    const dots = document.querySelectorAll("#heroDots .slider-dot");
    if (track) {
      track.style.transform = `translateX(-${heroIndex * 100}%)`;
    }
    dots.forEach((d, i) => d.classList.toggle("active", i === heroIndex));
  }

  function restartHeroTimer() {
    if (heroTimer) clearInterval(heroTimer);
    heroTimer = setInterval(() => goToHeroSlide(heroIndex + 1), 5500);
  }

  function initHeroControls() {
    const prev = document.getElementById("heroPrev");
    const next = document.getElementById("heroNext");
    const slider = document.getElementById("heroSlider");

    if (prev) prev.addEventListener("click", () => { goToHeroSlide(heroIndex - 1); restartHeroTimer(); });
    if (next) next.addEventListener("click", () => { goToHeroSlide(heroIndex + 1); restartHeroTimer(); });

    if (slider) {
      slider.addEventListener("mouseenter", () => heroTimer && clearInterval(heroTimer));
      slider.addEventListener("mouseleave", restartHeroTimer);
      attachSwipe(slider, () => { goToHeroSlide(heroIndex + 1); restartHeroTimer(); }, () => { goToHeroSlide(heroIndex - 1); restartHeroTimer(); });
    }
    restartHeroTimer();
  }

  /* ------------------------------------------------------------------------
     CM Yogi Image Gallery + Lightbox
     ------------------------------------------------------------------------ */
  function renderGallery() {
    const grid = document.getElementById("cmGalleryGrid");
    if (!grid) return;

    const filtered =
      activeGalleryFilter === "all"
        ? DATA.galleryImages
        : DATA.galleryImages.filter((img) => img.category === activeGalleryFilter);

    lightboxList = filtered;

    const adBannerHtml = `
      <div class="gallery-card" style="cursor:default; border:none; background:transparent; box-shadow:none; padding:0;">
        <div class="ad-slot-host" data-ad-slot="in-gallery" data-ad-layout="vertical" style="height:100%;"></div>
      </div>
    `;

    let html = "";
    filtered.forEach((img, idx) => {
      if (idx === 3) {
        html += adBannerHtml;
      }
      html += `
        <article class="gallery-card" data-gallery-idx="${idx}" tabindex="0" role="button" aria-label="${t(img.title)}">
          <div class="gallery-img-wrap">
            <img src="${img.src}" alt="${t(img.title)}" loading="lazy" />
            <span class="gallery-hover-badge">⤢ ${currentLang === "hi" ? "पूर्ण स्क्रीन देखें" : "Full View"}</span>
          </div>
          <div class="gallery-caption">
            <h4>${t(img.title)}</h4>
            <p>${t(img.caption)}</p>
          </div>
        </article>
      `;
    });

    grid.innerHTML = html;

    grid.querySelectorAll("[data-gallery-idx]").forEach((card) => {
      const open = () => openLightbox(Number(card.dataset.galleryIdx));
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });

    // Attach spotlight portrait click to open HD portrait in lightbox
    const spotlight = document.getElementById("cmSpotlightPortrait");
    if (spotlight) {
      spotlight.onclick = () => {
        lightboxList = DATA.galleryImages;
        openLightbox(0);
      };
    }
  }

  function openLightbox(idx) {
    const modal = document.getElementById("lightboxModal");
    if (!modal || !lightboxList.length) return;
    lightboxIndex = ((idx % lightboxList.length) + lightboxList.length) % lightboxList.length;
    const item = lightboxList[lightboxIndex];

    document.getElementById("lightboxImg").src = item.src;
    document.getElementById("lightboxImg").alt = t(item.title);
    document.getElementById("lightboxTitle").textContent = t(item.title);
    document.getElementById("lightboxDesc").textContent = `${t(item.caption)} (${item.source})`;
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    const modal = document.getElementById("lightboxModal");
    if (modal) modal.classList.remove("open");
    document.body.style.overflow = "";
  }

  /* ------------------------------------------------------------------------
     Video Gallery + YouTube Modal
     ------------------------------------------------------------------------ */
  function renderVideos() {
    const featuredEl = document.getElementById("featuredVideoWrap");
    const grid = document.getElementById("videoGalleryGrid");
    if (!featuredEl || !grid) return;

    const feat = DATA.videos.find((v) => v.featured) || DATA.videos[0];
    featuredEl.innerHTML = `
      <div class="featured-video-card">
        <div class="featured-video-thumb" data-video-id="${feat.id}" role="button" tabindex="0" aria-label="${t(feat.title)}">
          <img src="https://i.ytimg.com/vi/${feat.id}/hqdefault.jpg" alt="${t(feat.title)}" />
          <button class="play-overlay-btn" aria-label="Play Video">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
          </button>
        </div>
        <div class="featured-video-info">
          <span class="badge-saffron" style="align-self:flex-start;">★ ${
            currentLang === "hi" ? "नवीनतम एवं प्रमुख वीडियो" : "Latest Featured Video"
          }</span>
          <h3 style="margin:0; font-size:1.25rem; line-height:1.35;">${t(feat.title)}</h3>
          <p style="margin:0; color:#cbd5e1; font-size:0.9rem;">${t(feat.desc)}</p>
          <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-top:4px;">
            <span class="badge-verified">✓ ${feat.channel}</span>
            <button class="btn btn-primary" data-video-id="${feat.id}">▶ ${
              currentLang === "hi" ? "वीडियो चलाएं" : "Play Video"
            }</button>
            <a class="btn btn-outline-light" href="https://www.youtube.com/watch?v=${feat.id}" target="_blank" rel="noopener noreferrer">${
              currentLang === "hi" ? "YouTube पर देखें" : "Watch on YouTube"
            } ↗</a>
          </div>
        </div>
      </div>
    `;

    const filtered =
      activeVideoFilter === "all"
        ? DATA.videos
        : DATA.videos.filter((v) => v.category === activeVideoFilter);

    const videoAdHtml = `
      <div class="ad-slot-host" data-ad-slot="in-video" data-ad-layout="vertical"></div>
    `;

    let html = "";
    filtered.forEach((v, idx) => {
      if (idx === 3) {
        html += videoAdHtml;
      }
      html += `
        <article class="video-card">
          <div class="video-thumb-box" data-video-id="${v.id}" role="button" tabindex="0" aria-label="${t(v.title)}">
            <img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="${t(v.title)}" loading="lazy" />
            <span class="video-source-pill">${v.channel}</span>
            <button class="play-overlay-btn" aria-label="Play">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            </button>
          </div>
          <div class="video-card-body">
            <h4>${t(v.title)}</h4>
            <p>${t(v.desc)}</p>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:6px;">
              <button class="btn btn-outline-dark" style="padding:7px 12px; font-size:0.8rem;" data-video-id="${v.id}">
                ▶ ${currentLang === "hi" ? "प्ले करें" : "Play"}
              </button>
              <a class="text-sm" style="color:var(--saffron-dark); font-weight:700;" href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener noreferrer">
                YouTube ↗
              </a>
            </div>
          </div>
        </article>
      `;
    });

    grid.innerHTML = html;

    document.querySelectorAll("[data-video-id]").forEach((el) => {
      el.addEventListener("click", () => openVideoModal(el.dataset.videoId));
    });
  }

  function openVideoModal(videoId) {
    const modal = document.getElementById("videoModal");
    const frameWrap = document.getElementById("videoIframeWrap");
    const vidObj = DATA.videos.find((v) => v.id === videoId);
    if (!modal || !frameWrap || !vidObj) return;

    frameWrap.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0" title="${t(
      vidObj.title
    )}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    document.getElementById("videoModalTitle").textContent = t(vidObj.title);
    document.getElementById("videoModalChannel").textContent = `${vidObj.channel} • ${t(vidObj.desc)}`;
    const extLink = document.getElementById("videoModalExternal");
    if (extLink) {
      extLink.href = `https://www.youtube.com/watch?v=${videoId}`;
      extLink.textContent = currentLang === "hi" ? "YouTube पर खोलें ↗" : "Open on YouTube ↗";
    }

    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeVideoModal() {
    const modal = document.getElementById("videoModal");
    const frameWrap = document.getElementById("videoIframeWrap");
    if (modal) modal.classList.remove("open");
    if (frameWrap) frameWrap.innerHTML = "";
    document.body.style.overflow = "";
  }

  /* ------------------------------------------------------------------------
     Announcements Slider
     ------------------------------------------------------------------------ */
  function renderAnnouncements() {
    const track = document.getElementById("announcementTrack");
    if (!track) return;

    track.innerHTML = DATA.announcements
      .map(
        (a) => `
      <div class="announcement-slide">
        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:8px;">
          <span class="badge-saffron">${t(a.tag)}</span>
          <span class="text-sm text-muted" style="font-weight:700;">📅 ${t(a.date)}</span>
        </div>
        <h3 style="margin:0 0 6px; font-size:1.12rem; color:var(--navy);">${t(a.title)}</h3>
        <p style="margin:0; font-size:0.92rem; color:var(--slate);">${t(a.text)}</p>
      </div>
    `
      )
      .join("");

    updateAnnPosition();
  }

  function goToAnn(idx) {
    const total = DATA.announcements.length;
    annIndex = ((idx % total) + total) % total;
    updateAnnPosition();
  }

  function updateAnnPosition() {
    const track = document.getElementById("announcementTrack");
    if (track) track.style.transform = `translateX(-${annIndex * 100}%)`;
  }

  function initAnnouncementControls() {
    const prev = document.getElementById("annPrev");
    const next = document.getElementById("annNext");
    const box = document.getElementById("announcementSlider");
    if (prev) prev.addEventListener("click", () => goToAnn(annIndex - 1));
    if (next) next.addEventListener("click", () => goToAnn(annIndex + 1));
    if (box) {
      attachSwipe(box, () => goToAnn(annIndex + 1), () => goToAnn(annIndex - 1));
      annTimer = setInterval(() => goToAnn(annIndex + 1), 6000);
      box.addEventListener("mouseenter", () => annTimer && clearInterval(annTimer));
      box.addEventListener("mouseleave", () => {
        if (annTimer) clearInterval(annTimer);
        annTimer = setInterval(() => goToAnn(annIndex + 1), 6000);
      });
    }
  }

  /* ------------------------------------------------------------------------
     FAQ Accordion
     ------------------------------------------------------------------------ */
  function renderFaqs() {
    const list = document.getElementById("faqList");
    if (!list) return;

    list.innerHTML = DATA.faqs
      .map(
        (f, i) => `
      <div class="faq-item ${i === 0 ? "open" : ""}">
        <button class="faq-q" aria-expanded="${i === 0 ? "true" : "false"}">
          <span>${t(f.q)}</span>
          <span class="faq-icon">+</span>
        </button>
        <div class="faq-a" style="${i === 0 ? "max-height:300px;" : ""}">
          <div class="faq-a-inner">${t(f.a)}</div>
        </div>
      </div>
    `
      )
      .join("");

    list.querySelectorAll(".faq-q").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.parentElement;
        const ans = item.querySelector(".faq-a");
        const isOpen = item.classList.contains("open");
        item.classList.toggle("open", !isOpen);
        btn.setAttribute("aria-expanded", String(!isOpen));
        ans.style.maxHeight = !isOpen ? ans.scrollHeight + 24 + "px" : "0px";
      });
    });
  }

  /* ------------------------------------------------------------------------
     Touch Swipe Helper
     ------------------------------------------------------------------------ */
  function attachSwipe(el, onLeft, onRight) {
    let startX = 0;
    el.addEventListener(
      "touchstart",
      (e) => {
        startX = e.changedTouches[0].clientX;
      },
      { passive: true }
    );
    el.addEventListener(
      "touchend",
      (e) => {
        const diff = startX - e.changedTouches[0].clientX;
        if (Math.abs(diff) > 45) {
          if (diff > 0) onLeft();
          else onRight();
        }
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     Multi-Type Useful Ad Engine & Custom Ad Manager
     ------------------------------------------------------------------------ */
  function loadAds() {
    try {
      const rnd = localStorage.getItem(STORAGE_RANDOM_KEY);
      if (rnd === "false") randomAdsMode = false;
      const saved = localStorage.getItem(STORAGE_ADS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          adsList = parsed;
          return;
        }
      }
    } catch (e) {
      // Fallback to defaults if storage unavailable
    }
    adsList = JSON.parse(JSON.stringify(DATA.defaultAds || []));
  }

  function saveAds() {
    try {
      localStorage.setItem(STORAGE_ADS_KEY, JSON.stringify(adsList));
      localStorage.setItem(STORAGE_RANDOM_KEY, String(randomAdsMode));
    } catch (e) {
      // Ignore quota errors
    }
  }

  function getAdsForSlot(slotName) {
    const active = adsList.filter((a) => a.active);
    if (randomAdsMode) {
      if (slotName === "sticky-mobile") {
        const mobilePool = active.filter(
          (a) => a.type === "sticky-mobile" || a.type === "text-alert" || a.type === "native-service"
        );
        return mobilePool.length ? mobilePool : active.slice(0, 1);
      }
      const generalPool = active.filter((a) => a.type !== "sticky-mobile");
      return generalPool.length ? generalPool : active.slice(0, 1);
    }
    const exact = active.filter((a) => a.slot === slotName);
    const globalRotate = slotName === "sticky-mobile" ? [] : active.filter((a) => a.slot === "all");
    const combined = exact.concat(globalRotate);
    if (combined.length > 0) return combined;
    return active.filter((a) => a.type !== "sticky-mobile").slice(0, 1);
  }

  function pickRandomIndex(poolLen, currentIdx) {
    if (poolLen <= 1) return 0;
    let next = Math.floor(Math.random() * poolLen);
    if (next === currentIdx) {
      next = (currentIdx + 1 + Math.floor(Math.random() * (poolLen - 1))) % poolLen;
    }
    return next;
  }

  function shuffleAllAdSlots() {
    const hosts = Array.from(document.querySelectorAll("[data-ad-slot]"));
    const usedIndices = new Set();
    hosts.forEach((host) => {
      const slot = host.dataset.adSlot;
      const pool = getAdsForSlot(slot);
      if (pool.length <= 1) {
        slotRotationIndex[slot] = 0;
        return;
      }
      const available = [];
      for (let i = 0; i < pool.length; i++) {
        if (!usedIndices.has(i)) available.push(i);
      }
      const candidates = available.length ? available : Array.from({ length: pool.length }, (_, i) => i);
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      usedIndices.add(chosen);
      slotRotationIndex[slot] = chosen;
    });
    const stickyPool = getAdsForSlot("sticky-mobile");
    if (stickyPool.length > 1) {
      slotRotationIndex["sticky-mobile"] = pickRandomIndex(stickyPool.length, slotRotationIndex["sticky-mobile"] || 0);
    }
    renderAllAdSlots();
  }

  function buildAdMarkup(ad, layout, countInSlot) {
    if (!ad) return "";
    if (ad.type === "html-snippet" && ad.htmlCode) {
      const safeDoc = `<!DOCTYPE html><html><body style="margin:0;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:80px;background:#fff;">${ad.htmlCode}</body></html>`;
      return `
        <div class="ad-html-frame">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span class="ad-tag">${escapeHtml(t(ad.sponsor) || (currentLang === "hi" ? "HTML / AdSense विज्ञापन" : "HTML / AdSense Ad"))}</span>
            ${countInSlot > 1 ? `<button class="ad-cycle-btn" type="button" data-ad-cycle="1" title="Next Ad">↻</button>` : ""}
          </div>
          <iframe srcdoc="${escapeHtml(safeDoc)}" sandbox="allow-popups allow-scripts" style="width:100%;min-height:92px;border:0;border-radius:8px;" title="Custom HTML Ad"></iframe>
        </div>
      `;
    }

    const themeCls =
      ad.theme === "dark"
        ? "ad-live-card--dark"
        : ad.theme === "emerald"
        ? "ad-live-card--emerald"
        : "";
    const layoutCls = layout === "vertical" ? "ad-live-card--vertical" : "";
    const url = sanitizeUrl(ad.url);
    const isExternal = url.startsWith("http");
    const isVideoAd = ad.type === "video-promo" && ad.videoId;
    const isInstaAd = ad.type === "instagram-reel" && ad.instaUrl;
    const typeLabels = {
      "native-service": currentLang === "hi" ? "उपयोगी सेवा" : "Useful Service",
      "image-banner": currentLang === "hi" ? "बैनर Ad" : "Banner Ad",
      "text-alert": currentLang === "hi" ? "सूचना अलर्ट" : "Info Alert",
      "video-promo": currentLang === "hi" ? "वीडियो प्रोमो" : "Video Promo",
      "instagram-reel": currentLang === "hi" ? "Instagram Reel" : "Instagram Reel",
      "sticky-mobile": currentLang === "hi" ? "मोबाइल Ad" : "Mobile Ad"
    };

    const mediaHtml = ad.image
      ? `<img class="ad-live-media" src="${escapeHtml(ad.image)}" alt="${escapeHtml(t(ad.title))}" loading="lazy" />`
      : isVideoAd
      ? `<img class="ad-live-media" src="https://i.ytimg.com/vi/${escapeHtml(ad.videoId)}/hqdefault.jpg" alt="${escapeHtml(t(ad.title))}" loading="lazy" />`
      : `<div class="ad-live-icon" aria-hidden="true">${escapeHtml(ad.icon || (isInstaAd ? "📸" : "📢"))}</div>`;

    const actionHtml = isVideoAd
      ? `<button type="button" class="ad-cta-btn" data-video-id="${escapeHtml(ad.videoId)}">${escapeHtml(t(ad.ctaText) || (currentLang === "hi" ? "वीडियो देखें ▶" : "Watch ▶"))}</button>`
      : isInstaAd
      ? `<button type="button" class="ad-cta-btn" data-insta-url="${escapeHtml(ad.instaUrl)}" data-insta-title="${escapeHtml(t(ad.title))}">${escapeHtml(t(ad.ctaText) || (currentLang === "hi" ? "रील देखें ▶" : "Watch Reel ▶"))}</button>`
      : `<a class="ad-cta-btn" href="${escapeHtml(url)}" ${isExternal ? 'target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(t(ad.ctaText) || (currentLang === "hi" ? "देखें →" : "Open →"))}</a>`;

    return `
      <div class="ad-live-card ${themeCls} ${layoutCls}">
        <div class="ad-live-main">
          ${mediaHtml}
          <div>
            <div class="ad-live-meta">
              <span class="ad-live-badge">${escapeHtml(t(ad.sponsor) || (currentLang === "hi" ? "विज्ञापन / Ad" : "Advertisement"))}</span>
              <span class="ad-type-pill">${typeLabels[ad.type] || "Ad"}</span>
            </div>
            <h4 class="ad-live-title">${escapeHtml(t(ad.title))}</h4>
            ${t(ad.desc) ? `<p class="ad-live-desc">${escapeHtml(t(ad.desc))}</p>` : ""}
          </div>
        </div>
        <div class="ad-live-actions">
          ${actionHtml}
          ${
            countInSlot > 1
              ? `<button class="ad-cycle-btn" type="button" data-ad-cycle="1" aria-label="Next Ad" title="${
                  currentLang === "hi" ? "अगला Ad देखें" : "Next Ad"
                }">↻</button>`
              : ""
          }
        </div>
      </div>
    `;
  }

  function renderSingleAdHost(host) {
    const slot = host.dataset.adSlot;
    const layout = host.dataset.adLayout || "horizontal";
    const pool = getAdsForSlot(slot);
    if (!pool.length) {
      host.innerHTML = "";
      return;
    }
    const idx = ((slotRotationIndex[slot] || 0) % pool.length + pool.length) % pool.length;
    const ad = pool[idx];

    if (slot === "sticky-mobile") {
      const textEl = document.getElementById("stickyAdText");
      const linkEl = document.getElementById("stickyAdLink");
      if (textEl) textEl.textContent = t(ad.title);
      if (linkEl) {
        linkEl.textContent = t(ad.ctaText) || (currentLang === "hi" ? "देखें" : "View");
        linkEl.href = sanitizeUrl(ad.url);
      }
      return;
    }

    host.innerHTML = buildAdMarkup(ad, layout, pool.length);
    recordAdStat("views");

    host.querySelectorAll(".ad-cta-btn").forEach((cta) => {
      cta.addEventListener("click", () => recordAdStat("clicks"));
    });

    const cycleBtn = host.querySelector("[data-ad-cycle]");
    if (cycleBtn) {
      cycleBtn.addEventListener("click", () => {
        if (randomAdsMode) {
          slotRotationIndex[slot] = pickRandomIndex(pool.length, idx);
        } else {
          slotRotationIndex[slot] = (slotRotationIndex[slot] || 0) + 1;
        }
        renderSingleAdHost(host);
      });
    }

    host.querySelectorAll("[data-video-id]").forEach((btn) => {
      btn.addEventListener("click", () => openVideoModal(btn.dataset.videoId));
    });
    host.querySelectorAll("[data-insta-url]").forEach((btn) => {
      btn.addEventListener("click", () => openInstagramModal(btn.dataset.instaUrl, btn.dataset.instaTitle));
    });
  }

  function loadAdStats() {
    try {
      const s = localStorage.getItem(STORAGE_STATS_KEY);
      if (s) {
        const parsed = JSON.parse(s);
        if (parsed && typeof parsed.views === "number") adStats = parsed;
      }
    } catch (e) {}
    updateAdStatsUI();
  }

  function recordAdStat(kind) {
    adStats[kind] = (adStats[kind] || 0) + 1;
    try {
      localStorage.setItem(STORAGE_STATS_KEY, JSON.stringify(adStats));
    } catch (e) {}
    updateAdStatsUI();
  }

  function updateAdStatsUI() {
    const el = document.getElementById("adStatsPill");
    if (el) {
      el.textContent = `Views: ${adStats.views || 0} • Clicks: ${adStats.clicks || 0}`;
    }
  }

  function extractInstagramEmbedUrl(rawUrl) {
    const match = String(rawUrl || "").match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/);
    if (!match) return "";
    return `https://www.instagram.com/reel/${match[1]}/embed/`;
  }

  function openInstagramModal(rawUrl, title) {
    const modal = document.getElementById("videoModal");
    const frameWrap = document.getElementById("videoIframeWrap");
    const embedUrl = extractInstagramEmbedUrl(rawUrl);
    if (!modal || !frameWrap || !embedUrl) return;

    frameWrap.innerHTML = `<iframe src="${embedUrl}" title="${escapeHtml(title || "Instagram Reel")}" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    document.getElementById("videoModalTitle").textContent = title || "Instagram Reel Ad";
    document.getElementById("videoModalChannel").textContent =
      currentLang === "hi" ? "Instagram Reel एम्बेड प्लेयर" : "Instagram Reel Embedded Player";
    const extLink = document.getElementById("videoModalExternal");
    if (extLink) {
      extLink.href = sanitizeUrl(rawUrl);
      extLink.textContent = currentLang === "hi" ? "Instagram पर खोलें ↗" : "Open on Instagram ↗";
    }
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function hasValidAdSenseConfig() {
    return Boolean(
      ADSENSE_CFG.enabled &&
      ADSENSE_CFG.publisherId &&
      !/XXXX/i.test(ADSENSE_CFG.publisherId)
    );
  }

  function loadAdSenseHeadScript() {
    if (!hasValidAdSenseConfig()) return;
    if (document.querySelector('script[data-adsense-head="1"]')) return;
    const consent = localStorage.getItem(STORAGE_CONSENT_KEY);
    if (consent === "essential") {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.requestNonPersonalizedAds = 1;
    }
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADSENSE_CFG.publisherId)}`;
    s.crossOrigin = "anonymous";
    s.setAttribute("data-adsense-head", "1");
    document.head.appendChild(s);
  }

  function applyProductionAdVisibility() {
    const hideManager = Boolean(ADSENSE_CFG.hideDemoAdManagerInProd) && !isAdManagerQuery;
    const managerSection = document.getElementById("ad-manager");
    if (managerSection && hideManager) {
      managerSection.style.display = "none";
    }
    document.querySelectorAll('a[href="#ad-manager"]').forEach((link) => {
      if (hideManager) link.style.display = "none";
    });
  }

  function initDpdpConsentBanner() {
    const banner = document.getElementById("dpdpConsentBanner");
    if (!banner) return;
    const existing = localStorage.getItem(STORAGE_CONSENT_KEY);
    if (!existing) {
      banner.classList.remove("hidden");
    }

    const acceptBtn = document.getElementById("consentAcceptBtn");
    const rejectBtn = document.getElementById("consentRejectBtn");
    const openSettingsBtn = document.getElementById("openCookieSettingsBtn");

    if (acceptBtn) {
      acceptBtn.addEventListener("click", () => {
        localStorage.setItem(STORAGE_CONSENT_KEY, "all");
        banner.classList.add("hidden");
        loadAdSenseHeadScript();
      });
    }
    if (rejectBtn) {
      rejectBtn.addEventListener("click", () => {
        localStorage.setItem(STORAGE_CONSENT_KEY, "essential");
        banner.classList.add("hidden");
        loadAdSenseHeadScript();
      });
    }
    if (openSettingsBtn) {
      openSettingsBtn.addEventListener("click", () => {
        banner.classList.remove("hidden");
      });
    }
  }

  function renderRealAdSenseSlot(host, slotId) {
    const label = currentLang === "hi" ? "विज्ञापन" : "Advertisement";
    if (host.dataset.adsenseRendered === "1") {
      const lblEl = host.querySelector(".adsense-live-label");
      if (lblEl) lblEl.textContent = label;
      return;
    }
    host.dataset.adsenseRendered = "1";
    host.innerHTML = `
      <div class="adsense-live-wrap">
        <span class="adsense-live-label">${label}</span>
        <ins class="adsbygoogle"
             style="display:block"
             data-ad-client="${escapeHtml(ADSENSE_CFG.publisherId)}"
             data-ad-slot="${escapeHtml(slotId)}"
             data-ad-format="auto"
             data-full-width-responsive="true"></ins>
      </div>
    `;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (_) {}
  }

  function renderAllAdSlots() {
    const hosts = Array.from(document.querySelectorAll("[data-ad-slot]"));
    if (hasValidAdSenseConfig() && !isAdManagerQuery) {
      const configuredSlots = ADSENSE_CFG.slots || {};
      hosts.forEach((host) => {
        const slotName = host.dataset.adSlot;
        const slotId = configuredSlots[slotName];
        if (slotId) {
          host.style.display = "";
          renderRealAdSenseSlot(host, slotId);
        } else {
          host.innerHTML = "";
          if (host.parentElement && host.parentElement.classList.contains("ad-wrapper")) {
            host.parentElement.style.display = "none";
          }
        }
      });
      const stickyBar = document.getElementById("stickyMobileAd");
      if (stickyBar) stickyBar.classList.add("hidden");
      document.body.style.paddingBottom = "0";
      return;
    }

    if (!ADSENSE_CFG.showHouseAds && !isAdManagerQuery) {
      hosts.forEach((host) => {
        host.innerHTML = "";
        if (host.parentElement && host.parentElement.classList.contains("ad-wrapper")) {
          host.parentElement.style.display = "none";
        } else {
          host.style.display = "none";
        }
      });
      const stickyBar = document.getElementById("stickyMobileAd");
      if (stickyBar) stickyBar.classList.add("hidden");
      document.body.style.paddingBottom = "0";
      return;
    }

    const configuredSlots = ADSENSE_CFG.slots || {};
    const slotKeys = Object.keys(configuredSlots);
    const useCuratedDistribution = !isAdManagerQuery && slotKeys.length > 0;
    const compactSlots = new Set(["in-dates", "between-about-benefits", "between-eligibility-docs", "between-gallery-video", "pre-faq"]);

    hosts.forEach((host) => {
      const slotName = host.dataset.adSlot;
      if (useCuratedDistribution && !configuredSlots[slotName]) {
        host.innerHTML = "";
        if (host.parentElement && host.parentElement.classList.contains("ad-wrapper")) {
          host.parentElement.style.display = "none";
        }
        return;
      }
      if (host.parentElement && host.parentElement.classList.contains("ad-wrapper")) {
        host.parentElement.style.display = "";
      }
      host.classList.toggle("ad-slot--compact", compactSlots.has(slotName));
      host.classList.toggle("ad-slot--large", slotName === "top" || slotName === "below-hero" || slotName === "above-footer");
      renderSingleAdHost(host);
    });
    renderStickyMobileAd();
  }

  function renderStickyMobileAd() {
    const pool = getAdsForSlot("sticky-mobile");
    const stickyBar = document.getElementById("stickyMobileAd");
    if (!stickyBar) return;
    if (!pool.length) {
      stickyBar.classList.add("hidden");
      return;
    }
    const ad = pool[(slotRotationIndex["sticky-mobile"] || 0) % pool.length];
    const textEl = document.getElementById("stickyAdText");
    const linkEl = document.getElementById("stickyAdLink");
    if (textEl) textEl.textContent = t(ad.title);
    if (linkEl) {
      linkEl.textContent = t(ad.ctaText) || (currentLang === "hi" ? "देखें" : "View");
      linkEl.href = sanitizeUrl(ad.url);
    }
  }

  function startAdRotation() {
    if (adRotationTimer) clearInterval(adRotationTimer);
    adRotationTimer = setInterval(() => {
      document.querySelectorAll("[data-ad-slot]").forEach((host) => {
        const slot = host.dataset.adSlot;
        const pool = getAdsForSlot(slot);
        if (pool.length > 1) {
          if (randomAdsMode) {
            slotRotationIndex[slot] = pickRandomIndex(pool.length, slotRotationIndex[slot] || 0);
          } else {
            slotRotationIndex[slot] = (slotRotationIndex[slot] || 0) + 1;
          }
          renderSingleAdHost(host);
        }
      });
      const stickyPool = getAdsForSlot("sticky-mobile");
      if (stickyPool.length > 1) {
        slotRotationIndex["sticky-mobile"] = randomAdsMode
          ? pickRandomIndex(stickyPool.length, slotRotationIndex["sticky-mobile"] || 0)
          : (slotRotationIndex["sticky-mobile"] || 0) + 1;
        renderStickyMobileAd();
      }
    }, 6000);
  }

  function getFormAdObject() {
    const type = document.getElementById("adTypeInput").value;
    const slot = document.getElementById("adSlotInput").value;
    const theme = document.getElementById("adThemeInput").value;
    const sponsor = document.getElementById("adSponsorInput").value.trim() || "प्रायोजित / Ad";
    const title = document.getElementById("adTitleInput").value.trim() || "नया उपयोगी विज्ञापन शीर्षक";
    const desc = document.getElementById("adDescInput").value.trim();
    const ctaText = document.getElementById("adCtaInput").value.trim() || "विवरण देखें →";
    const url = document.getElementById("adUrlInput").value.trim() || "#important-info";
    const icon = document.getElementById("adIconInput").value.trim() || "📢";
    const imageUrl = uploadedAdImageData || document.getElementById("adImageInput").value.trim();
    const videoId = document.getElementById("adVideoIdInput").value.trim();
    const instaUrl = document.getElementById("adInstaUrlInput") ? document.getElementById("adInstaUrlInput").value.trim() : "";
    const htmlCode = document.getElementById("adHtmlInput").value.trim();

    return {
      id: "custom-" + Date.now(),
      type,
      slot,
      theme,
      active: true,
      icon,
      image: imageUrl,
      videoId,
      instaUrl,
      htmlCode,
      sponsor: { hi: sponsor, en: sponsor },
      title: { hi: title, en: title },
      desc: { hi: desc, en: desc },
      ctaText: { hi: ctaText, en: ctaText },
      url
    };
  }

  function updateAdLivePreview() {
    const preview = document.getElementById("adManagerPreview");
    if (!preview) return;
    const ad = getFormAdObject();
    preview.innerHTML = buildAdMarkup(ad, "horizontal", 1);
    preview.querySelectorAll("[data-video-id]").forEach((btn) => {
      btn.addEventListener("click", () => openVideoModal(btn.dataset.videoId));
    });
    preview.querySelectorAll("[data-insta-url]").forEach((btn) => {
      btn.addEventListener("click", () => openInstagramModal(btn.dataset.instaUrl, btn.dataset.instaTitle));
    });
  }

  function toggleAdTypeFields() {
    const type = document.getElementById("adTypeInput").value;
    const htmlWrap = document.getElementById("adHtmlFieldWrap");
    const vidWrap = document.getElementById("adVideoFieldWrap");
    const instaWrap = document.getElementById("adInstaFieldWrap");
    if (htmlWrap) htmlWrap.style.display = type === "html-snippet" ? "flex" : "none";
    if (vidWrap) vidWrap.style.display = type === "video-promo" ? "flex" : "none";
    if (instaWrap) instaWrap.style.display = type === "instagram-reel" ? "flex" : "none";
    updateAdLivePreview();
  }

  function renderAdManagerList() {
    const listEl = document.getElementById("activeAdsList");
    const countEl = document.getElementById("activeAdsCount");
    if (!listEl) return;

    const activeCount = adsList.filter((a) => a.active).length;
    if (countEl) {
      countEl.textContent =
        currentLang === "hi"
          ? `${activeCount} सक्रिय / कुल ${adsList.length} Ads`
          : `${activeCount} Active / ${adsList.length} Total Ads`;
    }

    listEl.innerHTML = adsList
      .map((ad, idx) => {
        const slotLbl = DATA.adSlotLabels[ad.slot] ? t(DATA.adSlotLabels[ad.slot]) : ad.slot;
        return `
          <div class="ad-list-item ${ad.active ? "" : "paused"}">
            <div style="min-width:0;">
              <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-bottom:4px;">
                <span class="ad-type-pill">${escapeHtml(ad.type)}</span>
                <span class="text-sm text-muted" style="font-size:0.74rem; font-weight:700;">${escapeHtml(slotLbl)}</span>
              </div>
              <div style="font-weight:700; font-size:0.88rem; color:var(--navy);">${escapeHtml(t(ad.title))}</div>
            </div>
            <div class="ad-mini-actions">
              <button class="btn-xs" type="button" data-ad-toggle="${idx}">${
                ad.active ? (currentLang === "hi" ? "रोकें" : "Pause") : currentLang === "hi" ? "चलाएं" : "Enable"
              }</button>
              <button class="btn-xs btn-xs-danger" type="button" data-ad-delete="${idx}">${
                currentLang === "hi" ? "हटाएं" : "Delete"
              }</button>
            </div>
          </div>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-ad-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.adToggle);
        adsList[i].active = !adsList[i].active;
        saveAds();
        renderAdManagerList();
        renderAllAdSlots();
      });
    });

    listEl.querySelectorAll("[data-ad-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.adDelete);
        adsList.splice(i, 1);
        saveAds();
        renderAdManagerList();
        renderAllAdSlots();
      });
    });
  }

  function applyAdPreset(presetKey) {
    const presets = {
      skill: {
        type: "native-service",
        slot: "top",
        theme: "emerald",
        icon: "🪡",
        sponsor: "कौशल प्रशिक्षण / Ad",
        title: "मुफ्त सिलाई, कढ़ाई एवं बुटीक उद्यमिता प्रशिक्षण बैच",
        desc: "UP महिला स्वरोजगार हेतु प्रमाणित प्रशिक्षण केंद्रों की जानकारी प्राप्त करें।",
        ctaText: "अभी देखें →",
        url: "#benefits",
        image: "assets/images/women-shg-india.jpg",
        videoId: "",
        htmlCode: ""
      },
      banner: {
        type: "image-banner",
        slot: "below-hero",
        theme: "dark",
        icon: "🏛️",
        sponsor: "स्पॉन्सर्ड बैनर / Ad",
        title: "स्वयं सहायता समूह (SHG) बैंकिंग व सूक्ष्म ऋण सहायता अभियान",
        desc: "कम ब्याज व बिना गारंटी उद्यम ऋण के लिए प्रोजेक्ट रिपोर्ट व बैंक लिंकिंग गाइड।",
        ctaText: "प्रक्रिया जानें →",
        url: "#how-to-apply",
        image: "assets/images/lok-bhavan-up.jpg",
        videoId: "",
        htmlCode: ""
      },
      instagram: {
        type: "instagram-reel",
        slot: "below-hero",
        theme: "dark",
        icon: "📸",
        sponsor: "Instagram Reel / Ad",
        title: "इंस्टाग्राम रील प्रोमो (Dg3uMmgxfSt)",
        desc: "शेयर की गई इंस्टाग्राम रील को वेबसाइट पर वीडियो रील विज्ञापन के रूप में चलाएं।",
        ctaText: "रील देखें ▶",
        url: "https://www.instagram.com/reel/Dg3uMmgxfSt/?cnvx=MWVlYmFxanhxeml4dg==",
        image: "",
        videoId: "",
        instaUrl: "https://www.instagram.com/reel/Dg3uMmgxfSt/?cnvx=MWVlYmFxanhxeml4dg==",
        htmlCode: ""
      },
      html: {
        type: "html-snippet",
        slot: "mid-info",
        theme: "light",
        icon: "🧩",
        sponsor: "HTML / AdSense Slot",
        title: "Custom HTML / AdSense Banner Preview",
        desc: "कस्टम HTML या Google AdSense कोड स्निपेट",
        ctaText: "Open",
        url: "#",
        image: "",
        videoId: "",
        htmlCode:
          '<div style="width:100%;padding:12px 18px;background:linear-gradient(90deg,#ea580c,#d97706);color:#fff;border-radius:8px;display:flex;justify-content:space-between;align-items:center;gap:12px;"><div><strong>Custom HTML / AdSense Banner Running Live!</strong><div style="font-size:12px;opacity:.9;">अपना कोई भी HTML / Promo कोड यहाँ चलाएं</div></div><a href="#how-to-apply" target="_top" style="background:#fff;color:#9a3412;padding:6px 12px;border-radius:6px;font-weight:700;text-decoration:none;font-size:12px;">Check Now</a></div>'
      },
      mobile: {
        type: "sticky-mobile",
        slot: "sticky-mobile",
        theme: "light",
        icon: "📱",
        sponsor: "मोबाइल Ad",
        title: "नजदीकी CSC व ग्राम सचिवालय पर निःशुल्क आवेदन शिविर प्रारंभ!",
        desc: "",
        ctaText: "दिशा-निर्देश",
        url: "#how-to-apply",
        image: "",
        videoId: "",
        htmlCode: ""
      }
    };
    const p = presets[presetKey];
    if (!p) return;
    uploadedAdImageData = "";
    document.getElementById("adTypeInput").value = p.type;
    document.getElementById("adSlotInput").value = p.slot;
    document.getElementById("adThemeInput").value = p.theme;
    document.getElementById("adIconInput").value = p.icon;
    document.getElementById("adSponsorInput").value = p.sponsor;
    document.getElementById("adTitleInput").value = p.title;
    document.getElementById("adDescInput").value = p.desc;
    document.getElementById("adCtaInput").value = p.ctaText;
    document.getElementById("adUrlInput").value = p.url;
    document.getElementById("adImageInput").value = p.image;
    document.getElementById("adVideoIdInput").value = p.videoId;
    if (document.getElementById("adInstaUrlInput")) {
      document.getElementById("adInstaUrlInput").value = p.instaUrl || "";
    }
    document.getElementById("adHtmlInput").value = p.htmlCode;
    toggleAdTypeFields();
  }

  function updateRandomModeBtnLabel() {
    const btn = document.getElementById("toggleRandomAdsBtn");
    if (!btn) return;
    btn.textContent = randomAdsMode
      ? currentLang === "hi"
        ? "🎲 Random Mode: ON"
        : "🎲 Random Mode: ON"
      : currentLang === "hi"
      ? "📌 Fixed Slot Mode (Random OFF)"
      : "📌 Fixed Slot Mode (Random OFF)";
  }

  function refreshAdManagerLanguage() {
    const slotSelect = document.getElementById("adSlotInput");
    if (slotSelect) {
      const prev = slotSelect.value;
      slotSelect.innerHTML = Object.keys(DATA.adSlotLabels)
        .map((k) => `<option value="${k}">${t(DATA.adSlotLabels[k])}</option>`)
        .join("");
      if (prev) slotSelect.value = prev;
    }
    updateRandomModeBtnLabel();
    toggleAdTypeFields();
    renderAdManagerList();
  }

  function initAdManager() {
    const form = document.getElementById("customAdForm");
    if (!form) return;

    refreshAdManagerLanguage();

    const typeSelect = document.getElementById("adTypeInput");
    if (typeSelect) typeSelect.addEventListener("change", toggleAdTypeFields);

    [
      "adSlotInput",
      "adThemeInput",
      "adSponsorInput",
      "adTitleInput",
      "adDescInput",
      "adCtaInput",
      "adUrlInput",
      "adIconInput",
      "adImageInput",
      "adVideoIdInput",
      "adInstaUrlInput",
      "adHtmlInput"
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", updateAdLivePreview);
    });

    const fileInput = document.getElementById("adImageFileInput");
    if (fileInput) {
      fileInput.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (file.size > 1024 * 1024) {
          alert(currentLang === "hi" ? "कृपया 1MB से छोटी इमेज चुनें।" : "Please select an image smaller than 1MB.");
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          uploadedAdImageData = String(reader.result || "");
          updateAdLivePreview();
        };
        reader.readAsDataURL(file);
      });
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const newAd = getFormAdObject();
      adsList.unshift(newAd);
      const poolForTarget = getAdsForSlot(newAd.slot);
      const idxInPool = poolForTarget.findIndex((a) => a.id === newAd.id);
      slotRotationIndex[newAd.slot] = idxInPool >= 0 ? idxInPool : 0;
      saveAds();
      renderAdManagerList();
      renderAllAdSlots();
      const statusMsg = document.getElementById("adPublishStatus");
      if (statusMsg) {
        statusMsg.textContent =
          currentLang === "hi"
            ? "✓ आपका कस्टम Ad लाइव हो गया है! ऊपर चयनित स्लॉट में देखें।"
            : "✓ Your custom ad is now LIVE in the selected placement slot!";
        statusMsg.style.display = "inline-flex";
        setTimeout(() => {
          statusMsg.style.display = "none";
        }, 4500);
      }
      uploadedAdImageData = "";
    });

    document.querySelectorAll("[data-ad-preset]").forEach((btn) => {
      btn.addEventListener("click", () => applyAdPreset(btn.dataset.adPreset));
    });

    const shuffleBtn = document.getElementById("shuffleAdsBtn");
    if (shuffleBtn) {
      shuffleBtn.addEventListener("click", () => {
        shuffleAllAdSlots();
      });
    }

    const randomToggleBtn = document.getElementById("toggleRandomAdsBtn");
    if (randomToggleBtn) {
      randomToggleBtn.addEventListener("click", () => {
        randomAdsMode = !randomAdsMode;
        saveAds();
        updateRandomModeBtnLabel();
        if (randomAdsMode) {
          shuffleAllAdSlots();
        } else {
          slotRotationIndex = {};
          renderAllAdSlots();
        }
      });
    }

    const resetBtn = document.getElementById("resetAdsBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        adsList = JSON.parse(JSON.stringify(DATA.defaultAds || []));
        slotRotationIndex = {};
        saveAds();
        renderAdManagerList();
        if (randomAdsMode) shuffleAllAdSlots();
        else renderAllAdSlots();
      });
    }

    const adsenseGenBtn = document.getElementById("generateAdsenseBtn");
    if (adsenseGenBtn) {
      adsenseGenBtn.addEventListener("click", () => {
        const pubId = (document.getElementById("adsensePubInput").value || "").trim() || "ca-pub-0000000000000000";
        const slotId = (document.getElementById("adsenseSlotInput").value || "").trim() || "1234567890";
        const snippet = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${pubId}" crossorigin="anonymous"><\/script>\n<ins class="adsbygoogle" style="display:block;text-align:center;" data-ad-client="${pubId}" data-ad-slot="${slotId}" data-ad-format="auto" data-full-width-responsive="true"></ins>\n<script>(adsbygoogle = window.adsbygoogle || []).push({});<\/script>`;
        document.getElementById("adTypeInput").value = "html-snippet";
        document.getElementById("adSponsorInput").value = "Google AdSense";
        document.getElementById("adTitleInput").value = `AdSense Slot (${slotId})`;
        document.getElementById("adHtmlInput").value = snippet;
        toggleAdTypeFields();
      });
    }

    loadAdStats();
    toggleAdTypeFields();
    renderAdManagerList();
  }

  /* ------------------------------------------------------------------------
     Event Wiring & Init
     ------------------------------------------------------------------------ */
  function init() {
    applyProductionAdVisibility();
    initDpdpConsentBanner();
    loadAdSenseHeadScript();
    loadAds();
    applyStaticTranslations();
    renderHeroSlider();
    initHeroControls();
    renderGallery();
    renderVideos();
    renderAnnouncements();
    initAnnouncementControls();
    renderFaqs();
    initAdManager();
    if (randomAdsMode && (ADSENSE_CFG.showHouseAds || isAdManagerQuery)) shuffleAllAdSlots();
    else renderAllAdSlots();
    if (ADSENSE_CFG.showHouseAds || isAdManagerQuery) startAdRotation();

    // Language toggle
    const langBtn = document.getElementById("langToggleBtn");
    if (langBtn) {
      langBtn.addEventListener("click", () => {
        currentLang = currentLang === "hi" ? "en" : "hi";
        localStorage.setItem(STORAGE_LANG_KEY, currentLang);
        applyStaticTranslations();
        renderHeroSlider();
        renderGallery();
        renderVideos();
        renderAnnouncements();
        renderFaqs();
        refreshAdManagerLanguage();
        renderAllAdSlots();
      });
    }

    // Gallery filter pills
    document.querySelectorAll("[data-gallery-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeGalleryFilter = btn.dataset.galleryFilter;
        document.querySelectorAll("[data-gallery-filter]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderGallery();
        renderAllAdSlots();
      });
    });

    // Video filter pills
    document.querySelectorAll("[data-video-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeVideoFilter = btn.dataset.videoFilter;
        document.querySelectorAll("[data-video-filter]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderVideos();
        renderAllAdSlots();
      });
    });

    // Mobile drawer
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

    // Sticky mobile ad close
    const stickyClose = document.getElementById("stickyAdClose");
    const stickyAd = document.getElementById("stickyMobileAd");
    if (stickyClose && stickyAd) {
      stickyClose.addEventListener("click", () => {
        stickyAd.classList.add("hidden");
        document.body.style.paddingBottom = "0";
      });
    }

    // Modal controls
    const lbClose = document.getElementById("lightboxClose");
    const lbPrev = document.getElementById("lightboxPrev");
    const lbNext = document.getElementById("lightboxNext");
    const lbModal = document.getElementById("lightboxModal");
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lbPrev) lbPrev.addEventListener("click", () => openLightbox(lightboxIndex - 1));
    if (lbNext) lbNext.addEventListener("click", () => openLightbox(lightboxIndex + 1));
    if (lbModal) {
      lbModal.addEventListener("click", (e) => {
        if (e.target === lbModal) closeLightbox();
      });
    }

    const vidClose = document.getElementById("videoModalClose");
    const vidModal = document.getElementById("videoModal");
    if (vidClose) vidClose.addEventListener("click", closeVideoModal);
    if (vidModal) {
      vidModal.addEventListener("click", (e) => {
        if (e.target === vidModal) closeVideoModal();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeLightbox();
        closeVideoModal();
      } else if (e.key === "ArrowLeft" && lbModal && lbModal.classList.contains("open")) {
        openLightbox(lightboxIndex - 1);
      } else if (e.key === "ArrowRight" && lbModal && lbModal.classList.contains("open")) {
        openLightbox(lightboxIndex + 1);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
