// Build-time prerendering for public marketing pages.
//
// The frontend is a client-rendered SPA — crawlers that don't execute
// JavaScript (Bingbot, social link-preview bots, etc.) receive an empty
// <div id="root"></div> with no <h1> and no content. This script runs
// after `vite build`, loads each public route in headless Chrome (already
// installed in the Docker image for PDF generation — see reports.service.ts),
// waits for React to render, and saves the fully-rendered HTML as a static
// file. main.ts serves these snapshots to crawlers instead of the empty
// shell; real browsers still get the normal interactive SPA once the JS
// bundle loads and React mounts over the snapshot.
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const DIST = path.join(__dirname, '..', 'frontend', 'dist');
const PORT = 4173;

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2',
};

// Third-party trackers we don't want firing during a headless build run
const BLOCKED_HOSTS = [
  'googletagmanager.com', 'google-analytics.com', 'googleadservices.com',
  'doubleclick.net', 'analytics.google.com', 'connect.facebook.net', 'facebook.com',
];

const ROUTES = [
  {
    path: '/',
    out: 'index.html',
    title: 'Fire Extinguisher Tracking Software | FireXCheck',
    description: 'Track inspections, manage compliance and log maintenance for every extinguisher across all your sites. BS 5306 compliant. QR code scanning. Try free.',
  },
  {
    path: '/compare',
    out: 'compare.html',
    title: 'How FirexCheck Compares | FirexCheck',
    description: 'Honest, fact-checked comparisons of FirexCheck against other fire safety compliance tools. Try free, no credit card required.',
  },
  {
    path: '/compare/joblogic',
    out: 'compare/joblogic.html',
    title: 'FirexCheck vs Joblogic | FirexCheck',
    description: 'A purpose-built fire safety register vs a general field service platform. See how FirexCheck and Joblogic compare. Try free.',
  },
  {
    path: '/compare/uptick-ezmanagement',
    out: 'compare/uptick-ezmanagement.html',
    title: 'FirexCheck vs Uptick vs EZ Management | FirexCheck',
    description: 'How FirexCheck compares to Uptick and EZ Management’s ezServiceHUB, two UK fire & security compliance platforms. Try free.',
  },
  {
    path: '/faq',
    out: 'faq.html',
    title: 'Frequently Asked Questions | FirexCheck',
    description: 'Everything you need to know about tracking fire extinguisher inspections with FirexCheck — standards, reminders, reports. Try free.',
  },
  {
    path: '/compare/firexcheck-vs-servicetrade-vs-buildingreports',
    out: 'compare/firexcheck-vs-servicetrade-vs-buildingreports.html',
    title: 'FirexCheck vs ServiceTrade vs BuildingReports | FirexCheck',
    description: 'A purpose-built fire extinguisher inspection tool vs ServiceTrade and BuildingReports — fact-checked comparison. Try free.',
  },
  {
    path: '/compare/firexcheck-vs-inspect-point',
    out: 'compare/firexcheck-vs-inspect-point.html',
    title: 'FireXCheck vs Inspect Point: Which Fire Extinguisher Inspection Software Fits Your Team?',
    description: 'Comparing FireXCheck and Inspect Point for fire extinguisher inspections? See pricing, setup time and compliance mapping. Try free.',
  },
  {
    path: '/resources/what-is-fire-extinguisher-inspection-software',
    out: 'resources/what-is-fire-extinguisher-inspection-software.html',
    title: 'What Is Fire Extinguisher Inspection Software? | FireXCheck',
    description: 'A plain-English guide to fire extinguisher inspection software — what it replaces and who needs it. Try FireXCheck free.',
  },
  {
    path: '/fire-extinguisher-inspection-software',
    out: 'fire-extinguisher-inspection-software.html',
    title: 'Fire Extinguisher Inspection Software | FireXCheck',
    description: 'QR-scan each extinguisher, log the check in seconds, and get BS 5306-3/IS 291-ready records. Try free — no credit card required.',
  },
  {
    path: '/fire-extinguisher-tracking-software',
    out: 'fire-extinguisher-tracking-software.html',
    title: 'Fire Extinguisher Tracking Software | FireXCheck',
    description: 'Track every fire extinguisher across every site — location, inspection history, and due dates in one live dashboard. No spreadsheets. Try free.',
  },
  {
    path: '/fire-extinguisher-compliance-software',
    out: 'fire-extinguisher-compliance-software.html',
    title: 'Fire Extinguisher Compliance Software | FireXCheck',
    description: 'Stay compliant with BS 5306-3 and IS 291 automatically — scheduled inspections, overdue alerts, and audit-ready reports on demand. Try free.',
  },
  {
    path: '/fire-extinguisher-management-system',
    out: 'fire-extinguisher-management-system.html',
    title: 'Fire Extinguisher Management System | FireXCheck',
    description: 'Manage your entire fire extinguisher program — register, scheduling, inspections, and reporting — in one system. Try free, no credit card required.',
  },
  {
    path: '/fire-extinguisher-barcode-software',
    out: 'fire-extinguisher-barcode-software.html',
    title: 'Fire Extinguisher Barcode Inspection Software | FireXCheck',
    description: 'QR code fire extinguisher inspections from any phone camera — no dedicated scanner needed. Scan, log, and sync instantly. Try free.',
  },
  {
    path: '/compare/firexcheck-vs-inspectntrack',
    out: 'compare/firexcheck-vs-inspectntrack.html',
    title: 'FireXCheck vs InspectNTrack | FireXCheck',
    description: 'Comparing FireXCheck and InspectNTrack for fire extinguisher tracking? See standards mapping and pricing. Try free.',
  },
  {
    path: '/compare/firexcheck-vs-safetyculture',
    out: 'compare/firexcheck-vs-safetyculture.html',
    title: 'FireXCheck vs SafetyCulture (iAuditor) | FireXCheck',
    description: 'Comparing FireXCheck and SafetyCulture (iAuditor) for extinguisher inspections? Built-in BS 5306 compliance vs a blank template. Try free.',
  },
  {
    path: '/compare/firexcheck-vs-goaudits',
    out: 'compare/firexcheck-vs-goaudits.html',
    title: 'FireXCheck vs GoAudits | FireXCheck',
    description: 'Comparing FireXCheck and GoAudits for fire extinguisher inspection tracking? Purpose-built register vs general audit tool. Try free.',
  },
  {
    path: '/compare/firexcheck-vs-fire-inspect-hub',
    out: 'compare/firexcheck-vs-fire-inspect-hub.html',
    title: 'FireXCheck vs Fire Inspect Hub | FireXCheck',
    description: 'Comparing FireXCheck and Fire Inspect Hub? See why BS 5306-3/IS 291 standards fit matters vs NFPA-built tools. Try free.',
  },
  {
    path: '/compare/firexcheck-vs-maintainx',
    out: 'compare/firexcheck-vs-maintainx.html',
    title: 'FireXCheck vs MaintainX: Dedicated Fire Extinguisher Software or General CMMS? | FireXCheck',
    description: 'MaintainX is a general CMMS; FireXCheck is built for fire extinguisher inspection and compliance specifically. Try free.',
  },
  {
    path: '/compare/firexcheck-vs-firebug-ext',
    out: 'compare/firexcheck-vs-firebug-ext.html',
    title: 'FireXCheck vs Firebug EXT | FireXCheck',
    description: 'Firebug EXT needs dedicated Android hardware. FireXCheck scans from any phone camera, BS 5306/IS 291-mapped. Try free.',
  },
  {
    path: '/blog',
    out: 'blog.html',
    title: 'Fire Safety Blog | FireXCheck',
    description: 'Practical answers to the fire safety questions people search for — standards, schedules, and free checklists inside.',
  },
  {
    path: '/blog/what-is-bs-5306',
    out: 'blog/what-is-bs-5306.html',
    title: 'What Is BS 5306-3? UK Fire Extinguisher Maintenance Standard Explained | FireXCheck',
    description: 'What BS 5306-3 actually requires and whether it counts as law — without buying the official document. Try FireXCheck free.',
  },
  {
    path: '/blog/fire-extinguisher-inspection-checklist',
    out: 'blog/fire-extinguisher-inspection-checklist.html',
    title: 'Fire Extinguisher Inspection Checklist (Free Template) | FireXCheck',
    description: 'The full monthly visual-check list, free to read today — get it emailed as a printable checklist, no software required.',
  },
  {
    path: '/blog/how-often-fire-extinguishers-serviced-uk',
    out: 'blog/how-often-fire-extinguishers-serviced-uk.html',
    title: 'How Often Do Fire Extinguishers Need Servicing in the UK? | FireXCheck',
    description: 'The three intervals that apply — monthly, annual, and 5- or 10-year — and why the long cycle varies. Try FireXCheck free.',
  },
  {
    path: '/blog/fire-safety-compliance-monitoring',
    out: 'blog/fire-safety-compliance-monitoring.html',
    title: 'Fire Safety Compliance Monitoring: What It Means and How It Works | FireXCheck',
    description: 'Why monitoring is a different job from inspecting, and where manual systems usually break down. Try FireXCheck free.',
  },
  {
    path: '/blog/fire-door-inspection-checklist',
    out: 'blog/fire-door-inspection-checklist.html',
    title: 'Fire Door Inspection Checklist (Free Template) | FireXCheck',
    description: 'Every core fire door check, plus the 3-month cycle for communal doors — free template, no sign-up needed to read it.',
  },
  {
    path: '/blog/emergency-lighting-test-checklist',
    out: 'blog/emergency-lighting-test-checklist.html',
    title: 'Emergency Lighting Test Checklist (Free Template) | FireXCheck',
    description: 'The BS 5266-1 monthly functional test and annual full-duration test, free template — no sign-up needed to read it.',
  },
  {
    path: '/blog/fire-alarm-weekly-test-log-template',
    out: 'blog/fire-alarm-weekly-test-log-template.html',
    title: 'Fire Alarm Weekly Test Log Template (Free) | FireXCheck',
    description: 'The BS 5839-1 rolling call-point log, free template — no sign-up needed to read it.',
  },
  {
    path: '/blog/fire-risk-assessment-checklist',
    out: 'blog/fire-risk-assessment-checklist.html',
    title: 'Fire Risk Assessment Checklist (Free Template) | FireXCheck',
    description: 'What a fire risk assessment under the Fire Safety Order needs to cover — free checklist, no sign-up needed to read it.',
  },
];

function serveStatic() {
  return http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    let filePath = path.join(DIST, urlPath);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST, 'index.html'); // SPA fallback for client-side routes
    }
    const ext = path.extname(filePath);
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    fs.createReadStream(filePath).pipe(res);
  });
}

function setMeta(html, title, description, canonicalUrl) {
  // Chrome's DOM serialization strips the trailing "/" from normal void
  // elements (meta/link/img) but preserves it verbatim on anything inside a
  // <noscript> block (stored as raw unparsed text when JS is enabled, e.g.
  // the Meta Pixel <noscript><img .../></noscript> fallback further down the
  // page). Requiring a literal "/>" here previously let the lazy quantifier
  // skip straight past every real meta tag (none of which still have the
  // slash) and run all the way down to that one surviving tag, swallowing
  // the entire rendered page in between. The "/" must be optional.
  html = html.replace(/<title>.*?<\/title>/s, `<title>${title}</title>`);
  html = html.replace(/<meta name="title" content=".*?"\s*\/?>/s, `<meta name="title" content="${title}" />`);
  html = html.replace(/<meta name="description" content=".*?"\s*\/?>/s, `<meta name="description" content="${description}" />`);
  html = html.replace(/<meta property="og:title" content=".*?"\s*\/?>/s, `<meta property="og:title" content="${title}" />`);
  html = html.replace(/<meta property="og:description" content=".*?"\s*\/?>/s, `<meta property="og:description" content="${description}" />`);
  html = html.replace(/<meta property="twitter:title" content=".*?"\s*\/?>/s, `<meta property="twitter:title" content="${title}" />`);
  html = html.replace(/<meta property="twitter:description" content=".*?"\s*\/?>/s, `<meta property="twitter:description" content="${description}" />`);
  html = html.replace(/<meta property="og:url" content=".*?"\s*\/?>/s, `<meta property="og:url" content="${canonicalUrl}" />`);
  html = html.replace(/<meta property="twitter:url" content=".*?"\s*\/?>/s, `<meta property="twitter:url" content="${canonicalUrl}" />`);
  html = html.replace(/<link rel="canonical" href=".*?"\s*\/?>/s, `<link rel="canonical" href="${canonicalUrl}" />`);
  return html;
}

async function main() {
  if (!fs.existsSync(DIST)) {
    console.error(`❌ Prerender skipped: ${DIST} does not exist. Run the frontend build first.`);
    process.exit(1);
  }

  const server = serveStatic();
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`📡 Prerender static server up on http://localhost:${PORT}`);

  const browser = await puppeteer.launch({
    headless: true,
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    for (const route of ROUTES) {
      const page = await browser.newPage();

      // Skip third-party trackers and block anything the snapshot doesn't need
      await page.setRequestInterception(true);
      page.on('request', (req) => {
        const url = req.url();
        if (BLOCKED_HOSTS.some((host) => url.includes(host))) {
          return req.abort();
        }
        return req.continue();
      });

      // Render the page's already-built "reduced motion" code path — the
      // GSAP scroll-story hero on the homepage otherwise starts elements at
      // opacity:0 and animates them in, which would get captured mid-animation.
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);

      await page.goto(`http://localhost:${PORT}${route.path}`, { waitUntil: 'networkidle0', timeout: 30000 });
      await page.waitForSelector('h1', { timeout: 10000 }).catch(() => {
        console.warn(`⚠️  No <h1> found on ${route.path} — check the page rendered correctly.`);
      });

      let html = await page.content();
      html = setMeta(html, route.title, route.description, `https://firexcheck.com${route.path}`);

      const outPath = path.join(DIST, 'prerendered', route.out);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, html);
      console.log(`✅ Prerendered ${route.path} -> prerendered/${route.out}`);

      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('❌ Prerender failed:', err);
  process.exit(1);
});
