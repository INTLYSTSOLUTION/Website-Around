import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const config = JSON.parse(await readFile(new URL('site.config.json', root), 'utf8'));
const appUrl = new URL(process.env.AROUND_APP_URL?.trim() || config.appUrl);
if (appUrl.protocol !== 'https:' || appUrl.username || appUrl.password) {
  throw new Error('appUrl muss eine öffentliche HTTPS-Adresse sein.');
}
const template = await readFile(new URL('index.template.html', root), 'utf8');
const alsterChat = (await readFile(new URL('pages/alster-chat.fragment.html', root), 'utf8')).trimEnd();
const target = appUrl.href.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const chatTarget = new URL('/chats', appUrl).href;
const destinations = [
  ['/hamburg/', 'Hamburg'],
  ['/treffen/', 'Treffen'],
  ['/erstes-mal/', 'Erstes Mal'],
  ['/gruppenchat/', 'Gruppenchat'],
  ['/ideen/', 'Ideen'],
  ['/am-wasser/', 'Film am Wasser']
];
function currentPage(path, href) {
  return path === href ? ' aria-current="page"' : '';
}
function header(path) {
  const links = destinations.map(([href, text]) =>
    '<a href="' + href + '"' + currentPage(path, href) + '>' + text + '</a>').join('\n');
  return `<header class="site-header">
    <div class="wrap bar">
      <a class="brand" href="/" aria-label="Around Plus – Startseite"${currentPage(path, '/')}>around+</a>
      <nav class="desktop-nav" aria-label="Hauptnavigation">${links}</nav>
      <div class="bar-actions">
        <a class="button" data-app-link href="${target}">Around öffnen</a>
        <details class="mobile-menu"><summary>Menü<span class="menu-icon" aria-hidden="true"></span></summary>
          <nav aria-label="Hauptnavigation">${links}</nav>
        </details>
      </div>
    </div>
  </header>`;
}
function footer(path) {
  return `<footer class="site-footer"><div class="wrap footer-inner">
  <a class="brand" href="/" aria-label="Around Plus – Startseite"${currentPage(path, '/')}>around+</a>
  <a class="social" href="https://www.tiktok.com/@around_plus">Around Plus auf TikTok</a>
  <nav aria-label="Rechtliches"><a href="/impressum/"${currentPage(path, '/impressum/')}>Impressum</a><a href="/datenschutz/"${currentPage(path, '/datenschutz/')}>Datenschutz</a></nav>
</div></footer>`;
}
// Reserve each letter's final position before the browser's first paint.
let at = 220;
function writeLetters(text) {
  return Array.from(text, letter => {
    if (letter === ' ') {
      at += 22;
      return ' ';
    }
    const glyph = '<span class="glyph" style="--at:' + at + 'ms">' + letter + '</span>';
    at += letter === ',' ? 104 : 24;
    return glyph;
  }).join('');
}
const page = template.replaceAll('{{APP_URL}}', target).replace('{{ALSTER_CHAT}}', alsterChat)
  .replace('{{HEADER}}', header('/')).replace('{{FOOTER}}', footer('/'))
  .replace(/(<span data-flight="[a-z]+">)([^<]+)(<\/span>)/g, (_, open, text, close) =>
    open + writeLetters(text) + close)
  .replace('<i class="baseline"></i>.', () => '<i class="baseline"></i>' + writeLetters('.'));
await writeFile(new URL('dist/index.html', root), page);
for (const [slug, title, description] of [
  ['hamburg', 'Nur in Hamburg', 'Entdecke die Startstadt von Around mit Beispielen aus Ottensen und von der Alster.'],
  ['erstes-mal', 'Dein erstes Treffen', 'So wählst du dein erstes Treffen in Hamburg und findest einen Einstieg in die Gruppe.'],
  ['ideen', 'Ideen teilen', 'Wie zwei Menschen im Gruppenchat aus einer Fotoidee einen gemeinsamen Plan machen.'],
  ['treffen', 'Treffen', 'Kaffee in Ottensen oder eine Laufrunde an der Alster. Entdecke zwei Beispiele aus dem Hamburger Around-Feed.'],
  ['gruppenchat', 'Gruppenchat', 'Lies das Gespräch des Alster Run Club und finde einen ersten Satz für deinen eigenen Gruppenchat.'],
  ['am-wasser', 'Am Wasser', 'Wie aus fünf Kilometern eine gemeinsame Alsterrunde wird.'],
  ['impressum', 'Impressum', 'Anbieterangaben zu Around Hamburg.'],
  ['datenschutz', 'Datenschutz', 'Informationen zum Datenschutz auf der Website von Around Hamburg.']
]) {
  const path = '/' + slug + '/';
  const content = (await readFile(new URL('pages/' + slug + '.html', root), 'utf8'))
    .replaceAll('{{APP_URL}}', target).replaceAll('{{CHAT_URL}}', chatTarget).replace('{{ALSTER_CHAT}}', alsterChat);
  const discoveryStyle = ['hamburg', 'treffen', 'gruppenchat', 'erstes-mal', 'ideen'].includes(slug) ? '<link rel="stylesheet" href="/entdecken.css">' : '';
  const waterAssets = slug === 'am-wasser'
    ? '<link rel="stylesheet" href="/alsterrunde.css"><script defer src="/wasserfilm.js"></script>' : '';
  const clockAssets = slug === 'gruppenchat' ? '<link rel="stylesheet" href="/clock.css"><script defer src="/vendor/gsap.min.js"></script><script defer src="/vendor/ScrollTrigger.min.js"></script><script defer src="/motion-policy.js"></script><script defer src="/clock.js"></script>' : '';
  const html = `<!doctype html>
<html lang="de"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0b0b">
  <title>${title} · Around Hamburg</title><meta name="description" content="${description}">
  <link rel="stylesheet" href="/styles.css"><script defer src="/navigation.js"></script>${discoveryStyle}${waterAssets}${clockAssets}<link rel="stylesheet" href="/wegweiser.css">
</head><body class="subpage"><a class="skip" href="#inhalt">Zum Inhalt</a>
  ${header(path)}
  <main id="inhalt" tabindex="-1">${content}</main>
  ${footer(path)}
</body></html>`;
  const directory = new URL('dist/' + slug + '/', root);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), html);
}
