const { chromium } = require('playwright');

const BASE = 'http://localhost:5556';
// Routes from App.jsx (actual router config)
const ROUTES = [
  '/',                    // Landing
  '/menu',                // Digital menu
  '/social',              // Social dining feed (App.jsx uses /social, not /reviews)
  '/reserve',             // Reservation (App.jsx uses /reserve, not /reservation)
  '/login',               // Login
  '/register',            // Register
  '/profile',             // User profile
  '/scan',                // QR scanner (App.jsx uses /scan, not /qr-scan)
  '/admin',               // Admin dashboard
  '/admin/kitchen',       // Kitchen display
  '/admin/orders',        // Order management
  '/admin/menu',          // Menu editor
  '/admin/reservations',  // Reservation management
  '/admin/analytics',     // Analytics
];

const findings = [];

function addFinding(severity, route, description, element, expected, actual) {
  findings.push({ severity, route, description, element, expected, actual });
}

function luminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(l1, l2) {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseColor(color) {
  if (!color) return null;
  const rgbMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
    return { r: parseInt(rgbMatch[1]), g: parseInt(rgbMatch[2]), b: parseInt(rgbMatch[3]) };
  }
  return null;
}

function colorDistance(c1, c2) {
  return Math.sqrt(
    Math.pow(c1.r - c2.r, 2) + Math.pow(c1.g - c2.g, 2) + Math.pow(c1.b - c2.b, 2)
  );
}

async function auditRoute(browser, route) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const consoleErrors = [];

  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', err => {
    consoleErrors.push(err.message);
  });

  try {
    await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 15000 });
  } catch (e) {
    addFinding('CRITICAL', route, `Page failed to load: ${e.message}`, 'page', 'loads successfully', 'timeout/error');
    await page.close();
    return;
  }

  // Wait a bit for animations/lazy content
  await page.waitForTimeout(1500);

  // 1. Console errors
  for (const err of consoleErrors) {
    if (err.includes('favicon') || err.includes('DevTools')) continue;
    addFinding('HIGH', route, `Console error on page load`, 'console', 'no JS errors', err.substring(0, 200));
  }

  // 2. Horizontal scroll
  const hasHScroll = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });
  if (hasHScroll) {
    const dims = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth
    }));
    addFinding('HIGH', route, 'Horizontal scroll detected — broken layout', 'document', `scrollWidth <= ${dims.clientW}`, `scrollWidth = ${dims.scrollW}`);
  }

  // 3. Border-radius violations
  const borderRadiusViolations = await page.evaluate(() => {
    const results = [];
    const all = document.querySelectorAll('button, [class*="card"], [class*="Card"], input, select, textarea, img, div, section, a, span, nav, header, footer, form, label');
    const seen = new Set();
    for (const el of all) {
      if (results.length >= 20) break;
      const style = getComputedStyle(el);
      const br = style.borderRadius;
      if (br && br !== '0px' && br !== '0%') {
        const parsed = parseFloat(br);
        if (parsed > 0) {
          const tag = el.tagName.toLowerCase();
          const cls = el.className ? (typeof el.className === 'string' ? el.className.split(' ').slice(0, 3).join('.') : '') : '';
          const id = el.id ? `#${el.id}` : '';
          const key = `${tag}${id}.${cls}:${br}`;
          if (!seen.has(key)) {
            seen.add(key);
            results.push({
              selector: `${tag}${id}${cls ? '.' + cls : ''}`,
              value: br,
              text: (el.textContent || '').substring(0, 40).trim()
            });
          }
        }
      }
    }
    return results;
  });
  for (const v of borderRadiusViolations) {
    addFinding('MEDIUM', route, `Border-radius violation (design requires 0px)`, `${v.selector} ${v.text ? '("' + v.text + '")' : ''}`, 'border-radius: 0px', `border-radius: ${v.value}`);
  }

  // 4. Color violations
  const colorViolations = await page.evaluate(() => {
    const results = [];
    const WHITE = { r: 255, g: 255, b: 255 };
    const OFF_WHITE = { r: 226, g: 226, b: 226 }; // #E2E2E2
    const textEls = document.querySelectorAll('p, span, h1, h2, h3, h4, h5, h6, a, li, td, th, label, button, div');
    const seen = new Set();

    function parseC(color) {
      const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) return { r: parseInt(m[1]), g: parseInt(m[2]), b: parseInt(m[3]) };
      return null;
    }

    function dist(c1, c2) {
      return Math.sqrt(Math.pow(c1.r - c2.r, 2) + Math.pow(c1.g - c2.g, 2) + Math.pow(c1.b - c2.b, 2));
    }

    for (const el of textEls) {
      if (results.length >= 10) break;
      const style = getComputedStyle(el);
      const color = parseC(style.color);
      if (color) {
        // Check for pure white text (should be off-white #E2E2E2)
        if (color.r === 255 && color.g === 255 && color.b === 255) {
          const tag = el.tagName.toLowerCase();
          const cls = el.className ? (typeof el.className === 'string' ? el.className.split(' ').slice(0, 2).join('.') : '') : '';
          const key = `text:${tag}.${cls}`;
          if (!seen.has(key) && el.textContent.trim().length > 0) {
            seen.add(key);
            results.push({
              type: 'text-white',
              selector: `${tag}${cls ? '.' + cls : ''}`,
              text: el.textContent.substring(0, 40).trim(),
              actual: style.color
            });
          }
        }
      }

      // Check for bright white backgrounds
      const bgColor = parseC(style.backgroundColor);
      if (bgColor && bgColor.r > 240 && bgColor.g > 240 && bgColor.b > 240) {
        const tag = el.tagName.toLowerCase();
        const cls = el.className ? (typeof el.className === 'string' ? el.className.split(' ').slice(0, 2).join('.') : '') : '';
        const key = `bg:${tag}.${cls}`;
        if (!seen.has(key)) {
          seen.add(key);
          const rect = el.getBoundingClientRect();
          if (rect.width > 10 && rect.height > 10) {
            results.push({
              type: 'bg-white',
              selector: `${tag}${cls ? '.' + cls : ''}`,
              text: '',
              actual: style.backgroundColor
            });
          }
        }
      }
    }
    return results;
  });
  for (const v of colorViolations) {
    if (v.type === 'text-white') {
      addFinding('MEDIUM', route, `Text color is pure #FFFFFF instead of off-white #E2E2E2`, `${v.selector} ("${v.text}")`, 'color: #E2E2E2', `color: ${v.actual}`);
    } else {
      addFinding('MEDIUM', route, `White background instead of dark (#121414/#1A1C1C)`, v.selector, 'background: #121414 or #1A1C1C', `background: ${v.actual}`);
    }
  }

  // 5. Empty containers
  const emptyContainers = await page.evaluate(() => {
    const results = [];
    const containers = document.querySelectorAll('div, section, main, article');
    for (const el of containers) {
      if (results.length >= 5) break;
      const rect = el.getBoundingClientRect();
      if (rect.height === 0 && rect.width > 100 && el.children.length > 0) {
        const tag = el.tagName.toLowerCase();
        const cls = el.className ? (typeof el.className === 'string' ? el.className.split(' ').slice(0, 3).join('.') : '') : '';
        results.push({ selector: `${tag}${cls ? '.' + cls : ''}`, width: rect.width });
      }
    }
    return results;
  });
  for (const v of emptyContainers) {
    addFinding('HIGH', route, `Empty container (0 height, ${v.width}px wide) — should have content`, v.selector, 'height > 0', 'height: 0');
  }

  // 6. Broken images
  const brokenImages = await page.evaluate(() => {
    const results = [];
    const imgs = document.querySelectorAll('img');
    for (const img of imgs) {
      if (img.naturalWidth === 0 && img.src) {
        results.push({ src: img.src.substring(0, 100), alt: img.alt || '(no alt)' });
      }
    }
    return results;
  });
  for (const v of brokenImages) {
    addFinding('HIGH', route, `Broken image (failed to load)`, `img[alt="${v.alt}"]`, 'image loads successfully', `src: ${v.src}`);
  }

  // 7. Missing placeholder images
  const missingImages = await page.evaluate(() => {
    const results = [];
    const imgs = document.querySelectorAll('img');
    for (const img of imgs) {
      if (!img.src || img.src === window.location.href) {
        results.push({ alt: img.alt || '(no alt)', src: img.src || '(empty)' });
      }
    }
    return results;
  });
  for (const v of missingImages) {
    addFinding('HIGH', route, `Image with no src`, `img[alt="${v.alt}"]`, 'valid src attribute', `src: ${v.src}`);
  }

  // 8. Overlapping fixed/sticky elements
  const overlapping = await page.evaluate(() => {
    const results = [];
    const fixedEls = [];
    const all = document.querySelectorAll('*');
    for (const el of all) {
      const style = getComputedStyle(el);
      if (style.position === 'fixed' || style.position === 'sticky') {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          fixedEls.push({
            tag: el.tagName.toLowerCase(),
            cls: el.className ? (typeof el.className === 'string' ? el.className.split(' ').slice(0, 2).join('.') : '') : '',
            top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right
          });
        }
      }
    }
    for (let i = 0; i < fixedEls.length; i++) {
      for (let j = i + 1; j < fixedEls.length; j++) {
        const a = fixedEls[i], b = fixedEls[j];
        if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) {
          results.push({
            el1: `${a.tag}${a.cls ? '.' + a.cls : ''}`,
            el2: `${b.tag}${b.cls ? '.' + b.cls : ''}`
          });
        }
      }
    }
    return results;
  });
  for (const v of overlapping) {
    addFinding('HIGH', route, `Overlapping fixed/sticky elements`, `${v.el1} overlaps ${v.el2}`, 'no overlap between fixed elements', 'elements overlap in viewport');
  }

  // 9. Text truncation
  const truncated = await page.evaluate(() => {
    const results = [];
    const textEls = document.querySelectorAll('p, span, h1, h2, h3, h4, h5, h6, a, button, label, td, th, li');
    for (const el of textEls) {
      if (results.length >= 10) break;
      if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
        const style = getComputedStyle(el);
        // Skip if it's intentionally truncated with ellipsis
        if (style.textOverflow === 'ellipsis' || style.overflow === 'hidden') continue;
        const tag = el.tagName.toLowerCase();
        const text = el.textContent.substring(0, 50).trim();
        if (text.length > 0) {
          results.push({
            selector: tag,
            text,
            scrollW: el.scrollWidth,
            clientW: el.clientWidth
          });
        }
      }
    }
    return results;
  });
  for (const v of truncated) {
    addFinding('MEDIUM', route, `Text truncated (not intentional ellipsis)`, `${v.selector} ("${v.text}")`, `scrollWidth <= clientWidth`, `scrollWidth: ${v.scrollW}, clientWidth: ${v.clientW}`);
  }

  // 10. Contrast check
  const contrastIssues = await page.evaluate(() => {
    const results = [];

    function lum(r, g, b) {
      const [rs, gs, bs] = [r, g, b].map(c => {
        c = c / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }

    function ratio(l1, l2) {
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }

    function parseC(color) {
      const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) return { r: parseInt(m[1]), g: parseInt(m[2]), b: parseInt(m[3]) };
      return null;
    }

    const textEls = document.querySelectorAll('p, span, h1, h2, h3, h4, h5, h6, a, button, label, li, td, th');
    const seen = new Set();
    for (const el of textEls) {
      if (results.length >= 10) break;
      const text = el.textContent.trim();
      if (text.length === 0) continue;
      const style = getComputedStyle(el);
      const fg = parseC(style.color);
      if (!fg) continue;

      // Walk up to find effective background
      let bgEl = el;
      let bg = null;
      while (bgEl) {
        const bgStyle = getComputedStyle(bgEl);
        bg = parseC(bgStyle.backgroundColor);
        if (bg && !(bg.r === 0 && bg.g === 0 && bg.b === 0 && bgStyle.backgroundColor.includes('0)'))) break;
        bgEl = bgEl.parentElement;
      }
      if (!bg) bg = { r: 18, g: 20, b: 20 }; // assume dark bg #121414

      const fgLum = lum(fg.r, fg.g, fg.b);
      const bgLum = lum(bg.r, bg.g, bg.b);
      const r = ratio(fgLum, bgLum);

      if (r < 4.5) {
        const tag = el.tagName.toLowerCase();
        const cls = el.className ? (typeof el.className === 'string' ? el.className.split(' ').slice(0, 2).join('.') : '') : '';
        const key = `${tag}.${cls}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            selector: `${tag}${cls ? '.' + cls : ''}`,
            text: text.substring(0, 40),
            ratio: r.toFixed(2),
            fg: `rgb(${fg.r},${fg.g},${fg.b})`,
            bg: `rgb(${bg.r},${bg.g},${bg.b})`
          });
        }
      }
    }
    return results;
  });
  for (const v of contrastIssues) {
    addFinding('HIGH', route, `Low contrast ratio ${v.ratio}:1 (WCAG AA requires 4.5:1)`, `${v.selector} ("${v.text}")`, 'contrast >= 4.5:1', `${v.ratio}:1 — fg: ${v.fg}, bg: ${v.bg}`);
  }

  // 11. Missing interactive states (hover effects)
  const missingHover = await page.evaluate(() => {
    const results = [];
    const interactiveEls = document.querySelectorAll('button, a[href], input[type="submit"]');
    const sheets = [...document.styleSheets];
    const hoverSelectors = new Set();

    try {
      for (const sheet of sheets) {
        try {
          const rules = sheet.cssRules || sheet.rules;
          for (const rule of rules) {
            if (rule.selectorText && rule.selectorText.includes(':hover')) {
              hoverSelectors.add(rule.selectorText);
            }
          }
        } catch (e) { /* cross-origin */ }
      }
    } catch (e) {}

    for (const el of interactiveEls) {
      if (results.length >= 10) break;
      const tag = el.tagName.toLowerCase();
      const cls = el.className ? (typeof el.className === 'string' ? el.className.split(' ').slice(0, 2).join('.') : '') : '';
      const text = el.textContent.substring(0, 30).trim();
      if (!text) continue;

      // Check if any hover rule matches this element
      let hasHover = false;
      for (const sel of hoverSelectors) {
        try {
          const baseSel = sel.replace(/:hover/g, '');
          if (el.matches(baseSel)) {
            hasHover = true;
            break;
          }
        } catch (e) {}
      }

      if (!hasHover) {
        // Also check inline/Tailwind hover via class names
        const clsStr = typeof el.className === 'string' ? el.className : '';
        if (clsStr.includes('hover:') || clsStr.includes('hover-')) {
          hasHover = true;
        }
      }

      if (!hasHover) {
        results.push({
          selector: `${tag}${cls ? '.' + cls : ''}`,
          text
        });
      }
    }
    return results;
  });
  for (const v of missingHover) {
    addFinding('LOW', route, `No hover effect defined for interactive element`, `${v.selector} ("${v.text}")`, ':hover style defined', 'no :hover rule found');
  }

  // 12. Footer spacing
  const footerSpacing = await page.evaluate(() => {
    const footer = document.querySelector('footer');
    if (!footer) return { hasFooter: false };
    const footerRect = footer.getBoundingClientRect();
    const body = document.body;
    const bodyRect = body.getBoundingClientRect();

    // Find last content element before footer
    let lastContent = null;
    for (const child of body.children) {
      if (child === footer) break;
      if (child.getBoundingClientRect().height > 0) lastContent = child;
    }
    // Also check in main or app root
    const main = document.querySelector('main, #root, #app, [class*="App"]');
    if (main) {
      for (const child of main.children) {
        const rect = child.getBoundingClientRect();
        if (rect.height > 0 && rect.bottom <= footerRect.top + 5) {
          lastContent = child;
        }
      }
    }

    if (!lastContent) return { hasFooter: true, gap: 'unknown' };
    const lastRect = lastContent.getBoundingClientRect();
    const gap = footerRect.top - lastRect.bottom;
    return { hasFooter: true, gap, footerTop: footerRect.top, lastBottom: lastRect.bottom };
  });
  if (!footerSpacing.hasFooter) {
    addFinding('MEDIUM', route, `No footer element found`, 'footer', 'footer present', 'no <footer> tag');
  } else if (footerSpacing.gap !== 'unknown' && footerSpacing.gap > 200) {
    addFinding('MEDIUM', route, `Excessive gap before footer (${Math.round(footerSpacing.gap)}px)`, 'footer', 'reasonable spacing', `${Math.round(footerSpacing.gap)}px gap`);
  }

  // 13. Font loading
  const fontCheck = await page.evaluate(() => {
    const results = {};
    const fonts = ['Noto Serif', 'Epilogue'];
    for (const font of fonts) {
      results[font] = document.fonts.check(`16px "${font}"`);
    }
    // Also check what fonts are actually being used on key elements
    const h1 = document.querySelector('h1, h2, h3');
    const body = document.querySelector('p, span, div');
    results.headingFont = h1 ? getComputedStyle(h1).fontFamily : '(no heading found)';
    results.bodyFont = body ? getComputedStyle(body).fontFamily : '(no body text found)';
    return results;
  });
  if (!fontCheck['Noto Serif']) {
    addFinding('HIGH', route, `Noto Serif font not loaded (falling back to system font)`, 'headings', 'Noto Serif loaded', `heading font-family: ${fontCheck.headingFont}`);
  }
  if (!fontCheck['Epilogue']) {
    addFinding('HIGH', route, `Epilogue font not loaded (falling back to system font)`, 'body text', 'Epilogue loaded', `body font-family: ${fontCheck.bodyFont}`);
  }

  await page.close();
}

(async () => {
  console.log('Starting UI/UX audit of Royal Steakhouse...\n');

  const browser = await chromium.launch({ headless: true });

  for (const route of ROUTES) {
    console.log(`Auditing: ${route}`);
    try {
      await auditRoute(browser, route);
    } catch (e) {
      addFinding('CRITICAL', route, `Audit failed: ${e.message}`, 'page', 'audit completes', 'error during audit');
    }
  }

  await browser.close();

  // Print findings
  console.log('\n' + '='.repeat(80));
  console.log('AUDIT RESULTS');
  console.log('='.repeat(80) + '\n');

  const severityOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  findings.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const f of findings) {
    counts[f.severity]++;
    console.log(`[${f.severity}] ${f.route}: ${f.description}`);
    console.log(`  → element: ${f.element}`);
    console.log(`  → expected: ${f.expected}`);
    console.log(`  → actual: ${f.actual}`);
    console.log('');
  }

  console.log('='.repeat(80));
  console.log(`SUMMARY: ${findings.length} findings`);
  console.log(`  CRITICAL: ${counts.CRITICAL}`);
  console.log(`  HIGH: ${counts.HIGH}`);
  console.log(`  MEDIUM: ${counts.MEDIUM}`);
  console.log(`  LOW: ${counts.LOW}`);
  console.log('='.repeat(80));
})();
