export const dynamic = "force-dynamic";
export function GET() {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
    <link rel="icon" href="/brands/dirac-mark.png"><title>Dirac Work Tracker</title>
    <link rel="stylesheet" href="/worktracker-ui/app.css"></head>
    <body><div id="app"><div class="empty">Opening Dirac Work Tracker…</div></div>
    <div id="overlay"></div><div id="toast" role="status"></div><script src="/worktracker-ui/app.js" defer></script></body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client; connect-src 'self' https://accounts.google.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; img-src 'self' data: https://*.googleusercontent.com; frame-src https://accounts.google.com; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'",
    },
  });
}
