/**
 * Central Site, Compliance & Google AdSense Configuration
 * ---------------------------------------------------------
 * Update these values before deploying to your custom domain.
 * Never commit real secret keys here (AdSense Publisher ID is public).
 */
window.SITE_CONFIG = {
  siteNameHi: "KaushalUP • नागरिक सहायता गाइड",
  siteNameEn: "KaushalUP • Independent Citizen Guide",
  siteUrl: "https://kaushalup.in",

  // Editorial Contact & Transparency
  publisherName: "KaushalUP Editorial Team",
  contactEmail: "prepwave.pushpendra@gmail.com",
  jurisdiction: "Uttar Pradesh, India",

  // Google AdSense Configuration
  adsense: {
    // Head script is placed in HTML pages for ca-pub-5978166715060033.
    // Enable display units only after Google AdSense approval and real slot ID creation.
    enabled: false,
    showHouseAds: false,
    publisherId: "ca-pub-5978166715060033"
  }
};
