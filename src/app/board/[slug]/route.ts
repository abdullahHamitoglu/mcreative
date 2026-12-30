// The private ideas boards. This page is the same for every address and names no board: the link carries the
// key after "#" (browsers never send that part), and board.js uses it to ask /api/board/<slug> for the content.

const ASSET_VERSION = '2'
const BASE = '/assets/board'

const HTML = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="referrer" content="no-referrer">
<title>لوحة</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="${BASE}/board.css?v=${ASSET_VERSION}">
<script src="${BASE}/board.js?v=${ASSET_VERSION}" defer></script>
</head>
<body>
<main id="app"><p class="gate" id="gate" role="status">عم نفتح اللوحة…</p></main>
<div class="sr" id="live" aria-live="polite"></div>
<noscript><p class="gate">هالصفحة بدها JavaScript لتشتغل.</p></noscript>
</body>
</html>
`

const HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-cache',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
}

export function GET() {
  return new Response(HTML, { headers: HEADERS })
}
