import { defineMiddleware } from "astro:middleware";

// Removed starter-template routes must never fall back to the homepage.
// Respond at the application boundary, including slash and nested variants.
export const onRequest = defineMiddleware(async ({ url }, next) => {
  const path = url.pathname.replace(/\/+$/, "") || "/";

  if (path === "/about" || path === "/blog" || path.startsWith("/blog/")) {
    return new Response("404 — Page not found", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex",
        "Cache-Control": "no-store",
      },
    });
  }

  // /review is the short link for clients leaving a Google review, so leave its link untouched.
  if (path === "/review") return next();

  const response = await next();

  if (response.headers.get("content-type")?.includes("text/html")) {
    let fixedHtml = await response.text();

    // Existing-review links should open the review list; leave direct write-review links intact.
    // Google: open Layla's existing Google reviews for this Place ID.
    const googleReviewsUrl =
      "https://search.google.com/local/reviews?placeid=ChIJv57sYEpvdEgR78z1GvYSv7Y";

    fixedHtml = fixedHtml.replaceAll(
      'href="https://www.google.com/maps/place/?q=place_id%3AChIJv57sYEpvdEgR78z1GvYSv7Y"',
      `href="${googleReviewsUrl}"`
    );
    fixedHtml = fixedHtml.replaceAll(
      'href="https://www.google.com/maps/search/?api=1&amp;query=Forever+Young+Beauty+By+Layla+Fareham&amp;query_place_id=ChIJv57sYEpvdEgR78z1GvYSv7Y"',
      `href="${googleReviewsUrl}"`
    );

    // Brand WhatsApp action buttons green across the site; keep inline text links unchanged.
    fixedHtml = fixedHtml.replace(
      "</head>",
      '<style id="fyb-whatsapp-button-colour">a.btn[href^="https://wa.me/"],a.button[href^="https://wa.me/"],.social-links a[href^="https://wa.me/"],.contact-actions a[href^="https://wa.me/"]{background:#25d366!important;border-color:#25d366!important;color:#102f1c!important}a.btn[href^="https://wa.me/"]:hover,a.btn[href^="https://wa.me/"]:focus-visible,a.button[href^="https://wa.me/"]:hover,a.button[href^="https://wa.me/"]:focus-visible,.social-links a[href^="https://wa.me/"]:hover,.social-links a[href^="https://wa.me/"]:focus-visible,.contact-actions a[href^="https://wa.me/"]:hover,.contact-actions a[href^="https://wa.me/"]:focus-visible{background:#1ebe57!important;border-color:#1ebe57!important;color:#102f1c!important}</style></head>'
    );

    // Treatwell: go straight to Layla's working reviews page.
    fixedHtml = fixedHtml.replaceAll(
      'href="https://www.treatwell.co.uk/place/forever-young-beauty-by-layla/"',
      'href="https://laylaradestock.mytreatwell.co.uk/reviews.html"'
    );

    if (path === "/") {
      // Homepage safety fix: hide the obsolete second hero wordmark that is
      // rendered over Layla's photo. The small circular corner logo remains.
      // Mobile hero spacing and photo framing are controlled by index.astro; avoid overriding them here.
      // Social buttons use recognisable Instagram and Facebook brand colours.
      fixedHtml = fixedHtml.replace(
        "</head>",
        '<style id="fyb-hero-logo-fix">.hero img.logo{display:none!important}.hero-inner{justify-content:center!important}.social-brand-btn{display:inline-flex!important;align-items:center;justify-content:center;gap:.58rem}.social-brand-btn svg{width:1.18rem;height:1.18rem;flex:0 0 auto}.btn-row a[href*="instagram.com/foreveryoungbeauty_bylayla"]{background:linear-gradient(135deg,#833ab4 0%,#c13584 30%,#e1306c 55%,#f77737 78%,#fcaf45 100%)!important;border-color:transparent!important;color:#fff!important;box-shadow:0 4px 14px rgba(193,53,132,.18)}.btn-row a[href*="facebook.com/foreveryoungbeautybylayla"]{background:#1877f2!important;border-color:#1877f2!important;color:#fff!important;box-shadow:0 4px 14px rgba(24,119,242,.18)}.btn-row a[href*="instagram.com/foreveryoungbeauty_bylayla"]:hover,.btn-row a[href*="instagram.com/foreveryoungbeauty_bylayla"]:focus-visible,.btn-row a[href*="facebook.com/foreveryoungbeautybylayla"]:hover,.btn-row a[href*="facebook.com/foreveryoungbeautybylayla"]:focus-visible{filter:brightness(.94)}.treatment-page-links>a{display:inline-block!important;padding:.8rem 1.6rem!important;border-radius:999px!important;text-decoration:none!important;font-weight:700!important;border:1.5px solid var(--navy)!important;color:var(--navy)!important;background:transparent!important;line-height:1.25}.treatment-page-links>a:hover,.treatment-page-links>a:focus-visible{background:var(--navy)!important;color:#fff!important}</style></head>'
      );

      fixedHtml = fixedHtml.replace(
        />Follow on Instagram<\/a>/,
        '><span class="social-brand-btn"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none"><rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.25" fill="currentColor"/></svg><span>Instagram</span></span></a>'
      );
      fixedHtml = fixedHtml.replace(
        />Find us on Facebook<\/a>/,
        '><span class="social-brand-btn"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13.2 20v-6.7h2.3l.35-2.7H13.2V8.9c0-.78.22-1.31 1.34-1.31h1.43V5.17c-.25-.03-1.1-.1-2.1-.1-2.08 0-3.5 1.27-3.5 3.61v1.92H8v2.7h2.37V20h2.83Z" fill="currentColor"/></svg><span>Facebook</span></span></a>'
      );

      // Dermaplaning and pregnancy massage links now live in src/pages/index.astro.
    }

    // Fail closed on preview builds. Production release requires explicit configuration.
    const release = import.meta.env.PUBLIC_FYB_RELEASE === "approved";
    const stream = import.meta.env.PUBLIC_GA4_MEASUREMENT_ID || "";
    fixedHtml = fixedHtml.replace(/<script\b[^>]*src="\/booking-tracking\.js"[^>]*><\/script>/g, "");
    if (process.env.CF_PAGES_BRANCH !== "main" && path.startsWith("/watch/")) {
      fixedHtml = fixedHtml.replace("</head>", '<meta name="robots" content="noindex,follow"></head>');
    }
    if (release && /^G-[A-Z0-9]{6,16}$/.test(stream)) {
      fixedHtml = fixedHtml.replace("</body>", `<script defer src="/booking-tracking.js" data-stream="${stream}"></script></body>`);
    }

    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("etag");

    return new Response(fixedHtml, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  return response;
});
