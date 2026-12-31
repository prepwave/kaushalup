# KaushalUP — Citizen & Skill Development Information Portal

An independent bilingual (Hindi & English) informational web portal providing structured step-by-step guides on Uttar Pradesh citizen schemes, UPSDM skill training, Family ID, DBT Aadhaar seeding, and downloadable practice forms.

**Live Website:** [kaushalup.in](https://kaushalup.in)

> **Disclaimer:** KaushalUP is an independent informational portal and is not an official government website. It never collects Aadhaar numbers, bank details, OTPs, or payments.

---

## Highlights & Reach

- **40,000+ website visits** achieved through structured content organization, technical SEO, and ongoing site maintenance.
- **Security & Caching Headers**: Configured in `vercel.json` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`).
- **SEO & Discovery**: Clean URLs (`cleanUrls: true`), `robots.txt`, `sitemap.xml`, `ads.txt`, and semantic HTML across topic-specific guide pages.

## Tech Stack

- **Frontend**: Semantic HTML5, CSS3, Vanilla JavaScript
- **Hosting & CDN**: Vercel (`vercel.json`)

## Project Structure

```text
├── index.html                  # Main informational portal landing page
├── guide-*.html                # Dedicated step-by-step citizen & skill guides
├── downloads.html              # Practice forms & reference downloads
├── about.html / contact.html   # Portal information & contact pages
├── privacy-policy.html / terms.html / disclaimer.html
├── css/                        # Stylesheets
├── js/                         # Client-side interactivity
├── assets/                     # Icons & static media
├── robots.txt & sitemap.xml    # Search engine indexing
└── vercel.json                 # Clean URLs & HTTP security headers
```

## Local Development

Serve the static files locally with any HTTP server:

```bash
python -m http.server 4173
```

## Deployment

Deployed directly on **Vercel** from the `main` branch using `vercel.json`.
