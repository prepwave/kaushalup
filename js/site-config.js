/**
 * Central Site, Compliance & Google AdSense Configuration
 * ---------------------------------------------------------
 * Update these values before deploying to your custom domain.
 * Never commit real secret keys here (AdSense Publisher ID is public).
 */
window.SITE_CONFIG = {
  siteNameHi: "सीएम कमल योजना पोर्टल",
  siteNameEn: "CM Kamal Yojana Portal",
  // Replace with your live domain (without trailing slash) after deployment
  siteUrl: "https://kaushalup.in",

  // Indian Web Compliance (IT Rules 2021 & DPDP Act 2023)
  publisherName: "KaushalUP Editorial Team",
  contactEmail: "prepwave.pushpushpendra@gmail.com",
  grievanceOfficerName: "Grievance Officer (KaushalUP Portal)",
  grievanceEmail: "prepwave.pushpushpendra@gmail.com",
  grievanceAddress: "Uttar Pradesh, India",
  jurisdiction: "Uttar Pradesh, India",

  // Google AdSense Configuration
  adsense: {
    // Head verification & Auto Ads script is already live in index.html for ca-pub-5978166715060033.
    // Set enabled: true once you create real Display Ad Unit Slot IDs below after AdSense approval.
    enabled: false,
    // Keep false so dummy/house ads stay hidden until real AdSense ads are live
    showHouseAds: false,
    publisherId: "ca-pub-5978166715060033",
    // Maximum policy-safe placements distributed across the entire page (10 of 17 slots)
    // Plus enable Google AdSense "Auto Ads" (Anchor + Vignette) in your AdSense dashboard for highest RPM
    slots: {
      "top": "1111111111",
      "below-hero": "2222222222",
      "in-dates": "3333333333",
      "between-about-benefits": "4444444444",
      "between-eligibility-docs": "5555555555",
      "sidebar-1": "6666666666",
      "sidebar-2": "7777777777",
      "between-gallery-video": "8888888888",
      "pre-faq": "9999999999",
      "above-footer": "1010101010"
    },
    // Set true to hide the local demo Ad Manager UI from normal visitors
    // Visitors can still open it anytime by appending ?admanager=1 to the URL
    hideDemoAdManagerInProd: true,
    // Show up to 10 well-spaced house/demo ads across the full page (Better Ads Standards compliant)
    maxHouseAdsOnPage: 10
  }
};
