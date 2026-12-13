import { escapeInject, dangerouslySkipEscape } from 'vike/server';

const head = `
  <meta charset="utf-8" />
  <link rel="icon" type="image/png" sizes="100x100" href="/favicon.png" />
  <link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#000000" />
  <link rel="alternate" type="application/rss+xml" title="Fezcodex RSS Feed" href="/rss.xml" />
  <meta name="description" content="Fezcodex, a personal codex by fezcode: a digital vault of experimental software, architectural thoughts, and the pursuit of code as an art form." />

  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://fezcode.com/" />
  <meta property="og:title" content="Fezcodex - Personal Blog and Projects" />
  <meta property="og:description" content="Discover logs, posts, projects, and stories from Fezcode." />
  <meta property="og:image" content="https://fezcode.com/images/og/default.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:url" content="https://fezcode.com/" />
  <meta name="twitter:title" content="Fezcodex - Personal Blog and Projects" />
  <meta name="twitter:description" content="Discover logs, posts, projects, and stories from Fezcode." />
  <meta name="twitter:image" content="https://fezcode.com/images/og/default.png" />

  <link rel="apple-touch-icon" href="/logo192.png" />
  <link rel="manifest" href="/manifest.json" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=Arvo&family=Inter&family=Playfair+Display:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Outfit:wght@300;400;500;600&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Instrument+Sans:ital,wght@0,400..700;1,400..700&family=Nunito:ital,wght@0,200..1000;1,200..1000&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400..800;1,400..800&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,200..900,0..100,0..1;1,9..144,200..900,0..100,0..1&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=Abril+Fatface&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;800&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=UnifrakturCook:wght@700&family=IM+Fell+English:ital@0;1&family=IM+Fell+DW+Pica:ital@0;1&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Mono:wght@300;400;500&display=swap" rel="stylesheet" />
  <title>Fezcodex - The Scriptorium</title>
`;

export default async function onRenderHtml() {
  return escapeInject`<!DOCTYPE html>
<html lang="en" class="dark">
  <head>
    ${dangerouslySkipEscape(head)}
  </head>
  <body class="bg-slate-950">
    <noscript>Fezcodex, a personal codex by fezcode: a digital vault of experimental software, architectural thoughts, and the pursuit of code as an art form. Enable JavaScript to browse the site.</noscript>
    <div id="react-root"></div>
  </body>
</html>`;
}
