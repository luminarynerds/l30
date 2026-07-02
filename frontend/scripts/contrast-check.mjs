// Verify WCAG contrast for the token pairs changed in the a11y batch (task 8:
// patron contrast fixes). Real hexes pulled from tailwind.config.js /
// src/index.css (--accent-rose-rgb light/dark theme values) as of 2026-07-02.
const hexToRgb = h => h.match(/\w\w/g).map(x => parseInt(x, 16))
const rgbToHex = ([r, g, b]) => [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
// Alpha-composite fg-with-alpha over bg, per-channel: result = alpha*fg + (1-alpha)*bg
const blend = (fgHex, bgHex, alpha) => {
  const fg = hexToRgb(fgHex), bg = hexToRgb(bgHex)
  return rgbToHex(fg.map((c, i) => alpha * c + (1 - alpha) * bg[i]))
}
const L = h => { const c = hexToRgb(h).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

// ---- Real token hexes (tailwind.config.js) ----
const T = {
  lscDark: '1e1a24',
  lscCream: 'f0ecf0',
  cardWhiteLight: 'ffffff',
  cardWhiteDark: '252030',
  cream50: 'faf8fa',
  earth300: 'b8b4bc',
  earth400: '9e9aa6',
  earth500: '6e6a76',
  earth600: '54505c',
  earth700: '3a3540',
  earth800: '2a2530',
  earth900: '1e1a24',
  warning50: 'fffbeb',
  warning600: 'd97706',
  warning700: 'b45309',
  warning800: '92400e',
  success400: '4ade80',
  success600: '15803d',
  success700: '166534',
  danger500: 'ef4444',
  danger600: 'dc2626',
  danger700: 'b91c1c',
  forest600: '6b9088',
  forest700: '5b8078',
  forest800: '4b7068',
  white: 'ffffff',
  // lsc-rose is a CSS var (--accent-rose-rgb), theme-dependent (src/index.css)
  lscRoseLight: '7a4040',   // .light --accent-rose-rgb: 122 64 64
  lscRoseDarkTheme: '8b5e5e', // :root (dark) --accent-rose-rgb: 139 94 94
  lscRoseDark: '5c2e2e',    // new token (tailwind.config.js)
  // Fixed hex slide colors (DiscoverPage SLIDE_COLORS)
  slideTeal: '4a6e66',
  slidePurple: '7d5aaf',
  slideSage: '4b7068', // darkened from #7BA098 (forest-500) -> forest-800; original failed at 2.87:1
}

const pairs = []
const add = (name, fg, bg, floor) => pairs.push([name, fg, bg, floor])

// --- CatalogItemPage.tsx:514 status-history date/actor spans, /50 -> /70 ---
add('CatalogItemPage status-history date+actor /70 on white (light)', blend(T.lscDark, T.cardWhiteLight, 0.7), T.cardWhiteLight, 4.5)
add('CatalogItemPage status-history date+actor /70 on card-dark (dark)', blend(T.lscCream, T.cardWhiteDark, 0.7), T.cardWhiteDark, 4.5)

// --- CatalogItemPage.tsx:674 unfilled star, earth-300 -> earth-500 (light) / earth-600 -> earth-400 (dark) ---
add('CatalogItemPage unfilled star earth-500 on white (light)', T.earth500, T.cardWhiteLight, 3)
add('CatalogItemPage unfilled star earth-400 on card-dark (dark)', T.earth400, T.cardWhiteDark, 3)

// --- CatalogSearchBar.tsx:327 / FormatTabs.tsx:148 availability dot -> status-success-700 ---
add('availability dot success-700 on white', T.success700, T.cardWhiteLight, 3)
add('CatalogSearchBar visible label success-700 on white (light)', T.success700, T.cardWhiteLight, 4.5)
add('CatalogSearchBar visible label success-400 on earth-800 (dark)', T.success400, T.earth800, 4.5)

// --- ItemOverview.tsx:157 warning-600 -> warning-700 on warning-50 ---
add('ItemOverview medium-complexity warning-700 on warning-50', T.warning700, T.warning50, 4.5)

// --- RelatedItems.tsx: remove opacity-75, solid text-lsc-dark/text-lsc-cream for "Checked out" ---
add('RelatedItems "Checked out" solid lsc-dark on white (light)', T.lscDark, T.cardWhiteLight, 4.5)
add('RelatedItems "Checked out" solid lsc-cream on earth-800 (dark)', T.lscCream, T.earth800, 4.5)

// --- ShelfNotes.tsx:163,201 /50 -> /70 on lsc-cream (light) / lsc-dark (dark) ---
add('ShelfNotes counter/author /70 on lsc-cream (light)', blend(T.lscDark, T.lscCream, 0.7), T.lscCream, 4.5)
add('ShelfNotes counter/author /70 on lsc-dark (dark)', blend(T.lscCream, T.lscDark, 0.7), T.lscDark, 4.5)

// --- lsc-rose-dark: new token, white text on it (used as bg-lsc-rose hover fill and SLIDE_COLORS bg) ---
add('white on lsc-rose-dark (new token)', T.white, T.lscRoseDark, 4.5)

// --- DiscoverPage.tsx:129 forest-600 -> forest-800 badge, white text ---
// (forest-700, the brief's suggested shade, only measures 4.37:1 and fails
// the 4.5:1 floor; dropped one more shade to forest-800, which passes.)
add('DiscoverPage forest-800 badge, white text', T.white, T.forest800, 4.5)

// --- DiscoverPage.tsx:207 author text-white/80 -> text-white (solid), per SLIDE_COLORS entry ---
for (const [label, bg] of [
  ['lsc-rose (light theme)', T.lscRoseLight],
  ['lsc-rose (dark theme)', T.lscRoseDarkTheme],
  ['#4A6E66', T.slideTeal],
  ['#7d5aaf', T.slidePurple],
  ['lsc-rose-dark (new token)', T.lscRoseDark],
  ['#4B7068 (forest-800, was #7BA098)', T.slideSage],
]) {
  add(`DiscoverPage author text-white (solid) on ${label}`, T.white, bg, 4.5)
}

// --- DiscoverPage.tsx:215 description text-white/70 -> text-white/90, per SLIDE_COLORS entry ---
for (const [label, bg] of [
  ['lsc-rose (light theme)', T.lscRoseLight],
  ['lsc-rose (dark theme)', T.lscRoseDarkTheme],
  ['#4A6E66', T.slideTeal],
  ['#7d5aaf', T.slidePurple],
  ['lsc-rose-dark (new token)', T.lscRoseDark],
  ['#4B7068 (forest-800, was #7BA098)', T.slideSage],
]) {
  add(`DiscoverPage description text-white/90 on ${label}`, blend(T.white, bg, 0.9), bg, 4.5)
}

// --- BookRequestPage.tsx:172 "Searching..." add dark:text-earth-400 (on dark:bg-earth-900) ---
add('BookRequestPage "Searching..." earth-400 on earth-900 (dark)', T.earth400, T.earth900, 4.5)

// --- BookRequestPage.tsx:194,252 warning-600 -> warning-700 buttons, white text (+ hover bumped to warning-800) ---
add('BookRequestPage submit button white on warning-700', T.white, T.warning700, 4.5)
add('BookRequestPage submit button hover white on warning-800', T.white, T.warning800, 4.5)

// --- BookRequestPage.tsx:246 danger-500 -> danger-700 on cream-50 ---
add('BookRequestPage add-library error danger-700 on cream-50', T.danger700, T.cream50, 4.5)

// --- EbookDetailPage.tsx:369,402 dark:text-earth-600 -> dark:text-earth-400 (on dark:bg-earth-900) ---
add('EbookDetailPage sign-in/buy-prompt earth-400 on earth-900 (dark)', T.earth400, T.earth900, 4.5)

// --- MyBooksPage.tsx:228 warning-600 -> warning-700 (light only, due-date text on white card) ---
add('MyBooksPage urgent due-date warning-700 on white (light)', T.warning700, T.cardWhiteLight, 4.5)

// --- MyBooksPage.tsx:240 add dark:text-earth-400 (indie downloads, on dark:bg-earth-800 card) ---
add('MyBooksPage indie downloads earth-400 on earth-800 (dark)', T.earth400, T.earth800, 4.5)

let fail = 0
for (const [name, fg, bg, floor] of pairs) {
  const r = ratio(fg, bg)
  const ok = r >= floor
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${r.toFixed(2)}:1 (needs ${floor}:1)`)
  if (!ok) fail++
}
console.log(`\n${pairs.length - fail}/${pairs.length} passed`)
process.exit(fail ? 1 : 0)
