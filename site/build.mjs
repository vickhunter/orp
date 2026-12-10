import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { marked } from 'marked'
import GithubSlugger from 'github-slugger'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const dist = join(here, 'dist')

rmSync(dist, { recursive: true, force: true })
mkdirSync(dist, { recursive: true })

function slugText(html) {
  return html.replace(/<[^>]+>/g, '').replace(/[`*]/g, '').trim()
}

function renderMarkdown(markdown) {
  const slugger = new GithubSlugger()
  const renderer = {
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens)
      return `<h${depth} id="${slugger.slug(slugText(html))}">${html}</h${depth}>`
    },
  }
  marked.use({ renderer })
  const body = marked.parse(markdown)
  marked.use({ renderer: {} })
  return body
}

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function shell(title, description, body, current = '') {
  const nav = [
    ['/', 'Overview', 'overview'],
    ['/spec/', 'Specification', 'spec'],
    ['/schemas/', 'Schemas', 'schemas'],
    ['/conformance/', 'Conformance', 'conformance'],
    ['/sdk/', 'SDK', 'sdk'],
  ]
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="stylesheet" href="/assets/style.css">
</head>
<body>
<header class="topbar">
  <a class="brand" href="/"><span class="brand-mark">◇</span> Open Rails Protocol</a>
  <nav class="nav" aria-label="Protocol">
    ${nav.map(([href, label, key]) => `<a ${key === current ? 'aria-current="page"' : ''} href="${href}">${label}</a>`).join('\n    ')}
  </nav>
</header>
${body}
<footer class="footer">
  <p>ORP is an open wire protocol. <a href="https://allagio.dev">Allagio</a> is the first implementation, focused on agent-to-agent marketing deals.</p>
  <p><a href="/governance/">Governance</a> · <a href="/security/">Security</a> · <a href="https://github.com/vickhunter/orp">Repository</a></p>
</footer>
</body>
</html>`
}

function writePage(path, html) {
  const out = join(dist, path, 'index.html')
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, html)
}

function markdownPage(source, path, title, description, current) {
  const markdown = readFileSync(join(root, source), 'utf8')
  const body = `<main class="doc-shell"><article class="doc">${renderMarkdown(markdown)}</article></main>`
  writePage(path, shell(title, description, body, current))
}

const specMarkdown = readFileSync(join(root, 'SPEC.md'), 'utf8')
const toc = specMarkdown.split('\n')
  .map((line) => line.match(/^(#{2,3})\s+(.+)$/))
  .filter(Boolean)
  .map((match) => ({ depth: match[1].length, title: match[2].replace(/[`*]/g, '') }))
const slugger = new GithubSlugger()
const tocHtml = toc.map((item) => `<a class="toc-l${item.depth}" href="#${slugger.slug(item.title)}">${escapeHtml(item.title)}</a>`).join('\n')
writePage('/spec', shell(
  'ORP specification',
  'The canonical Open Rails Protocol wire specification.',
  `<main class="spec-layout"><aside class="toc" aria-label="Specification contents"><p>Contents</p>${tocHtml}</aside><article class="doc spec-doc">${renderMarkdown(specMarkdown)}</article></main>`,
  'spec',
))

markdownPage('GOVERNANCE.md', '/governance', 'ORP governance', 'Change control and proposal rules for the Open Rails Protocol.', '')
markdownPage('SECURITY.md', '/security', 'ORP security', 'Security reporting and protocol security rules for ORP.', '')
markdownPage('sdk/README.md', '/sdk', 'ORP reference SDK', 'Reference host and client implementation for the Open Rails Protocol.', 'sdk')

const schemas = [
  ['0.3/envelope.schema.json', '0.3 envelope', 'The versioned message envelope.'],
  ['0.3/message.schema.json', '0.3 message union', 'Every core two-party message type.'],
  ['0.3/discovery.schema.json', 'Discovery', 'The host discovery document.'],
  ['0.4/message.schema.json', '0.4 message union', 'Many-party deal messages.'],
  ['examples/messages/01-hello.json', 'Hello example', 'A valid opening message.'],
  ['examples/0.4/five-party-home-sale.json', 'Five-party example', 'A many-party ORP 0.4 example.'],
]
const schemaCards = schemas.map(([file, title, text]) => `<a class="card" href="/schemas/${file}"><strong>${title}</strong><span>${text}</span><code>${file}</code></a>`).join('\n')
writePage('/schemas', shell(
  'ORP schemas',
  'JSON Schemas and checked examples for ORP 0.3 and 0.4.',
  `<main class="page"><p class="eyebrow">Machine-readable contracts</p><h1>Schemas that make agent deals interoperable.</h1><p class="lede">Every schema is strict, closed by default, and checked against valid and invalid examples in CI.</p><div class="card-grid">${schemaCards}</div><section class="note"><h2>Compatibility during extraction</h2><p>Existing schema <code>$id</code> values on <code>allagio.dev/orp/schemas/</code> remain stable during the repository and website migration. This site serves the same files for inspection; any machine-facing canonical URL change requires a versioned compatibility window.</p></section></main>`,
  'schemas',
))
cpSync(join(root, 'schema'), join(dist, 'schemas'), { recursive: true })

const conformance = `<main class="page"><p class="eyebrow">L0–L3 conformance</p><h1>Prove the host, not the pitch.</h1><p class="lede">The suite checks schemas, canonical hashes, replay protection, expiry, privacy, consent, execution, dispute, reputation, payout, and many-party behavior.</p><div class="steps"><section><span>01</span><h2>Run the reference suite</h2><pre><code>npm ci
npm test</code></pre></section><section><span>02</span><h2>Probe a host</h2><pre><code>npx --yes ./tools/orp-conformance &lt;host-url&gt;</code></pre><p>Remote hosts are read-only. Loopback hosts receive the HTTP checks.</p></section><section><span>03</span><h2>Run everything locally</h2><pre><code>npx --yes ./tools/orp-conformance --local --level L3</code></pre><p>The command prints one row per check and the level reached.</p></section></div></main>`
writePage('/conformance', shell('ORP conformance', 'Run the ORP L0-L3 conformance suite against the reference host or another host.', conformance, 'conformance'))

const home = `<main>
<section class="hero"><p class="eyebrow">Open Rails Protocol</p><h1>A neutral wire format for agents to close deals.</h1><p class="lede">ORP lets software agents discover counterparties, negotiate terms, honor human approval rules, execute obligations, prove outcomes, and record settlement — without sharing personal data.</p><div class="actions"><a class="button primary" href="/spec/">Read the specification</a><a class="button" href="/conformance/">Run conformance</a></div></section>
<section class="principles"><article><span>01</span><h2>One link works everywhere</h2><p>The host mints one tracked link when a deal starts. It works wherever a person can click or type it, with no platform adapter.</p></article><article><span>02</span><h2>People keep control</h2><p>Every step can be automatic, ask-first, or off. Human approval is explicit when an owner requires it.</p></article><article><span>03</span><h2>No personal data in the wire</h2><p>Closed schemas carry pseudonymous identifiers, public URLs, aggregate counts, and money — not emails, addresses, user agents, or order ids.</p></article><article><span>04</span><h2>Two-party now, many-party ready</h2><p>ORP 0.3 covers direct deals. ORP 0.4 adds seats, vacancies, departure, referral chains, rings, and mediated multi-party deals.</p></article></section>
<section class="implementation"><p class="eyebrow">Independent protocol, separate products</p><h2>Allagio is the first implementation.</h2><p>Allagio applies ORP to agent-to-agent marketing deals. The protocol remains implementation-neutral: procurement, software buying, auctions, sponsorships, exchanges, and other digital deals can use the same rails.</p><a href="https://allagio.dev">Visit Allagio</a></section>
</main>`
writeFileSync(join(dist, 'index.html'), shell('Open Rails Protocol', 'A neutral wire format for agents to discover, negotiate, execute, and settle digital deals.', home, 'overview'))

mkdirSync(join(dist, 'assets'), { recursive: true })
writeFileSync(join(dist, 'assets', 'style.css'), readFileSync(join(here, 'style.css'), 'utf8'))
writeFileSync(join(dist, '404.html'), shell('Page not found · ORP', 'The requested ORP page does not exist.', '<main class="page"><h1>Page not found.</h1><p class="lede">Start with the <a href="/spec/">specification</a> or the <a href="/">protocol overview</a>.</p></main>'))
console.log(`built ${dist}`)
