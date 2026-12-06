// Renders src/content.ts into static HTML. Runs in Node at build time via the
// plugin in vite.config.ts, so it must not touch the DOM.
import * as simpleIcons from "simple-icons";
import { alsoUsed, approach, profile, projects, projectsAlso, roles, stack, tech, work, workAlso, type TechName, type Work } from "./content.ts";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// esc() plus a visible marker for unfilled "[TODO: ...]" metric placeholders.
let todos = 0;
const rich = (s: string) =>
  esc(s).replace(/\[TODO:[^\]]*\]/g, (m) => {
    todos++;
    return `<span class="todo-metric">${m}</span>`;
  });

// Email as numeric character references: browsers render it normally, naive
// scrapers that grep the HTML for "@" do not see it.
const obf = (s: string) => [...s].map((c) => `&#${c.codePointAt(0)};`).join("");
const mailto = obf(`mailto:${profile.email}`);
// Cloudflare Email Obfuscation (if ever enabled on the zone) rewrites mailto
// links into /cdn-cgi/ redirects that need its JS; email_off opts these out.
const mailLink = (label: string) =>
  `<!--email_off--><a class="btn primary" href="${mailto}">${uiIcon("mail")}${label}</a><!--/email_off-->`;

const ext = (href: string, label: string, cls = "") =>
  `<a href="${esc(href)}"${cls ? ` class="${cls}"` : ""} rel="noopener">${label}</a>`;

// --- logos -----------------------------------------------------------------

interface SimpleIcon {
  slug: string;
  path: string;
  hex: string;
}
const iconsBySlug = new Map<string, SimpleIcon>(
  Object.values(simpleIcons as unknown as Record<string, SimpleIcon>)
    .filter((i) => i && typeof i === "object" && "slug" in i)
    .map((i) => [i.slug, i]),
);

function luminance(hex: string): number {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Near-black brand colours vanish on the dark theme and very light ones on the
// light theme; CSS swaps those to the text colour per theme (see .logo.dk/.lt).
function tone(hex: string): string {
  const l = luminance(hex);
  return l < 0.04 ? " dk" : l > 0.55 ? " lt" : "";
}

const used = new Set<string>();

function ensureIcon(slug: string): SimpleIcon {
  const i = iconsBySlug.get(slug);
  if (!i) throw new Error(`simple-icons has no "${slug}"`);
  used.add(slug);
  return i;
}

function brand(slug: string): string {
  const i = ensureIcon(slug);
  return `<svg class="logo${tone(i.hex)}" style="--c:#${i.hex}" aria-hidden="true"><use href="#i-${slug}"/></svg>`;
}

function logo(name: TechName): string {
  const t: { icon?: string; mark?: string; color?: string } = tech[name];
  if (t.icon) return brand(t.icon);
  const hex = t.color ?? "888888";
  return `<span class="logo mark${tone(hex)}" style="--c:#${hex}" aria-hidden="true">${esc(t.mark ?? name[0])}</span>`;
}

// One hidden sprite; every logo on the page is a <use> into it.
const sprite = () =>
  `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[...used]
    .map((s) => `<symbol id="i-${s}" viewBox="0 0 24 24"><path fill="currentColor" d="${iconsBySlug.get(s)!.path}"/></symbol>`)
    .join("")}</svg>`;

// --- inline UI icons (stroke, Lucide-style) --------------------------------

const ui = {
  mail: '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>',
  arrow: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
  download: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
  pin: '<path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
  linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z"/><path d="m9 12 2 2 4-4"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8"/><path d="m16 7 2 2"/><path d="m18 5 2 2"/>',
  backup: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.2"/><path d="M17 14c2.3 0 4 1.3 4 3.5"/>',
};
const uiIcon = (k: keyof typeof ui) =>
  `<svg class="ui" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ui[k]}</svg>`;

// --- sections --------------------------------------------------------------

const heading = (n: number, id: string, title: string) =>
  `<h2 id="${id}"><span class="mono">${String(n).padStart(2, "0")}</span> ${esc(title)}</h2>`;

const headlineHtml = (s: string) => {
  const split = " and ";
  const idx = s.indexOf(split);
  if (idx === -1) return esc(s);
  return `${esc(s.slice(0, idx + split.length))}<span class="grad">${esc(s.slice(idx + split.length))}</span>`;
};

const diagNode = (opts: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub?: string;
  slug?: string;
  slug2?: string;
  uiKey?: keyof typeof ui;
  variant?: "featured" | "highlight";
  compact?: boolean;
}) => {
  const icon = opts.slug ? ensureIcon(opts.slug) : null;
  const icon2 = opts.slug2 ? ensureIcon(opts.slug2) : null;
  const iconColor = icon ? `#${icon.hex}` : "var(--accent)";
  const iconClass = icon ? `d-icon${tone(icon.hex)}` : "d-icon";
  const boxSize = opts.compact ? 24 : 28;
  const iconSize = opts.compact ? 14 : 16;
  const boxX = opts.compact ? 7 : 8;
  const boxY = Math.round((opts.h - boxSize) / 2);
  const iconPad = Math.round((boxSize - iconSize) / 2);
  const iconEl = opts.slug
    ? `<svg x="${boxX + iconPad}" y="${boxY + iconPad}" width="${iconSize}" height="${iconSize}" class="${iconClass}" style="--c:${iconColor}"><use href="#i-${opts.slug}"/></svg>`
    : opts.uiKey
      ? `<svg x="${boxX + iconPad}" y="${boxY + iconPad}" width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="d-icon-ui">${ui[opts.uiKey]}</svg>`
      : "";
  const icon2El =
    opts.slug2 && icon2
      ? `<rect class="d-icon-bg" x="${opts.w - 34}" y="${boxY}" width="26" height="${boxSize}" rx="7" />
         <svg x="${opts.w - 28}" y="${boxY + 6}" width="14" height="14" class="d-icon${tone(icon2.hex)}" style="--c:#${icon2.hex}"><use href="#i-${opts.slug2}"/></svg>`
      : "";
  const tx = opts.compact ? 37 : 44;
  const cy1 = opts.sub ? Math.round(opts.h / 2) - 3 : Math.round(opts.h / 2) + 4;
  const cy2 = Math.round(opts.h / 2) + 12;
  return `
      <g class="d-node${opts.variant ? ` ${opts.variant}` : ""}${opts.compact ? " compact" : ""}" transform="translate(${opts.x}, ${opts.y})">
        <rect class="d-box" width="${opts.w}" height="${opts.h}" rx="12" />
        <rect class="d-icon-bg" x="${boxX}" y="${boxY}" width="${boxSize}" height="${boxSize}" rx="7" />
        ${iconEl}
        ${icon2El}
        <text x="${tx}" y="${cy1}" class="d-title">${esc(opts.title)}</text>
        ${opts.sub ? `<text x="${tx}" y="${cy2}" class="d-sub">${esc(opts.sub)}</text>` : ""}
      </g>`;
};

const wireGlyph = (x: number, y: number, key: keyof typeof ui, accent = false) => `
      <g class="d-glyph${accent ? " accent" : ""}" transform="translate(${x - 11}, ${y - 11})">
        <circle cx="11" cy="11" r="11" />
        <svg x="5" y="5" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${ui[key]}</svg>
      </g>`;

const projectDiagram = (kind: NonNullable<Work["diagram"]>) => {
  if (kind === "platform") {
    ensureIcon("githubactions");
    ensureIcon("terraform");
    ensureIcon("cloudflare");
    ensureIcon("tailscale");
    ensureIcon("docker");
    ensureIcon("grafana");
    return `
  <div class="proj-diagram" aria-label="Architecture diagram: CI and Terraform deploy signed containers to an ARM64 Docker host behind Cloudflare TLS and Tailscale zero-trust access, with Grafana monitoring and automated backup restore loops">
    <svg class="topo-svg" viewBox="0 0 468 256" role="img" aria-hidden="true">
      <defs>
        <pattern id="pf-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.9" class="d-grid-dot" />
        </pattern>
        <radialGradient id="pf-glow" cx="70%" cy="40%" r="44%">
          <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.24" />
          <stop offset="100%" stop-color="var(--accent)" stop-opacity="0" />
        </radialGradient>
        <filter id="pf-blur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.4" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <path id="pf-ci2h" d="M 160 46 C 206 46, 206 84, 248 84" />
        <path id="pf-cf2h" d="M 160 118 L 248 106" />
        <path id="pf-ts2h" d="M 160 190 C 206 190, 206 128, 248 128" />
        <path id="pf-h2g" d="M 297 140 L 297 180" />
        <path id="pf-h2b" d="M 386 140 C 378 156, 378 164, 386 180" />
        <path id="pf-b2h" d="M 418 180 C 426 164, 426 156, 418 140" />
      </defs>

      <rect width="468" height="256" fill="url(#pf-grid)" />
      <rect width="468" height="256" fill="url(#pf-glow)" />

      <!-- wires -->
      <use href="#pf-ci2h" class="d-wire-bg" />
      <use href="#pf-cf2h" class="d-wire-bg accent" />
      <use href="#pf-ts2h" class="d-wire-bg" />
      <use href="#pf-h2g" class="d-wire-bg accent" />
      <use href="#pf-h2b" class="d-wire-bg" />
      <use href="#pf-b2h" class="d-wire-bg accent" />

      <use href="#pf-ci2h" class="d-wire" />
      <use href="#pf-cf2h" class="d-wire accent" />
      <use href="#pf-ts2h" class="d-wire" />
      <use href="#pf-h2g" class="d-wire accent" />
      <use href="#pf-h2b" class="d-wire" />
      <use href="#pf-b2h" class="d-wire accent" />

      <!-- animated packets -->
      <circle r="2.8" class="packet" filter="url(#pf-blur)"><animateMotion dur="2.1s" repeatCount="indefinite"><mpath href="#pf-ci2h" /></animateMotion></circle>
      <circle r="3.2" class="packet accent" filter="url(#pf-blur)"><animateMotion dur="1.5s" begin="0.2s" repeatCount="indefinite"><mpath href="#pf-cf2h" /></animateMotion></circle>
      <circle r="2.6" class="packet" filter="url(#pf-blur)"><animateMotion dur="2.4s" begin="0.7s" repeatCount="indefinite"><mpath href="#pf-ts2h" /></animateMotion></circle>
      <circle r="2.6" class="packet accent" filter="url(#pf-blur)"><animateMotion dur="1.6s" begin="0.4s" repeatCount="indefinite"><mpath href="#pf-h2g" /></animateMotion></circle>
      <circle r="2.4" class="packet" filter="url(#pf-blur)"><animateMotion dur="1.9s" begin="0.3s" repeatCount="indefinite"><mpath href="#pf-h2b" /></animateMotion></circle>
      <circle r="2.4" class="packet accent" filter="url(#pf-blur)"><animateMotion dur="1.9s" begin="1.2s" repeatCount="indefinite"><mpath href="#pf-b2h" /></animateMotion></circle>

      <!-- ports -->
      <circle cx="160" cy="46" r="2.6" class="d-port" />
      <circle cx="248" cy="84" r="2.6" class="d-port" />
      <circle cx="160" cy="118" r="2.6" class="d-port accent" />
      <circle cx="248" cy="106" r="2.6" class="d-port accent" />
      <circle cx="160" cy="190" r="2.6" class="d-port" />
      <circle cx="248" cy="128" r="2.6" class="d-port" />
      <circle cx="297" cy="140" r="2.6" class="d-port accent" />
      <circle cx="297" cy="180" r="2.6" class="d-port accent" />
      <circle cx="386" cy="140" r="2.4" class="d-port" />
      <circle cx="386" cy="180" r="2.4" class="d-port" />
      <circle cx="418" cy="140" r="2.4" class="d-port accent" />
      <circle cx="418" cy="180" r="2.4" class="d-port accent" />

      <!-- left nodes -->
      ${diagNode({ x: 16, y: 20, w: 144, h: 52, title: "CI / IaC", slug: "githubactions", slug2: "terraform" })}
      ${diagNode({ x: 16, y: 92, w: 144, h: 52, title: "Cloudflare", slug: "cloudflare" })}
      ${diagNode({ x: 16, y: 164, w: 144, h: 52, title: "Tailscale", slug: "tailscale", variant: "highlight" })}

      <!-- right featured host -->
      ${diagNode({ x: 248, y: 72, w: 204, h: 68, title: "ARM64 Host", sub: "Docker", slug: "docker", variant: "featured" })}

      <!-- right bottom: Grafana + Backups (aligned exactly to host edges 248..452) -->
      ${diagNode({ x: 248, y: 180, w: 98, h: 48, title: "Grafana", slug: "grafana", compact: true })}
      ${diagNode({ x: 354, y: 180, w: 98, h: 48, title: "Backups", uiKey: "backup", compact: true })}

      <!-- pure icon glyphs centered on curve midpoints -->
      ${wireGlyph(204, 65, "shield", true)}
      ${wireGlyph(204, 112, "lock", true)}
      ${wireGlyph(204, 159, "key")}
    </svg>
  </div>`;
  }

  ensureIcon("discord");
  ensureIcon("nodedotjs");
  ensureIcon("razorpay");
  return `
  <div class="proj-diagram" aria-label="Architecture diagram: Concurrent Discord player bursts serialize through an atomic lock into Razorpay payment links and a live Group 1 slot roster, with waitlist auto-promotion on cancellations">
    <svg class="topo-svg" viewBox="0 0 468 256" role="img" aria-hidden="true">
      <defs>
        <pattern id="es-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.9" class="d-grid-dot" />
        </pattern>
        <radialGradient id="es-glow" cx="46%" cy="50%" r="44%">
          <stop offset="0%" stop-color="var(--accent-2)" stop-opacity="0.22" />
          <stop offset="100%" stop-color="var(--accent-2)" stop-opacity="0" />
        </radialGradient>
        <filter id="es-blur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.4" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <!-- concurrent burst streams (left centers: 56, 128, 200 -> lock left: 110, 128, 146) -->
        <path id="es-in1" d="M 88 56 C 122 56, 120 110, 152 110" />
        <path id="es-in2" d="M 88 128 L 152 128" />
        <path id="es-in3" d="M 88 200 C 122 200, 120 146, 152 146" />
        <!-- serialized flow (lock right 272 -> right column 324, centered at x=388) -->
        <path id="es-b2p" d="M 272 112 C 298 112, 298 42, 324 42" />
        <path id="es-p2g" d="M 388 66 L 388 94" />
        <path id="es-b2w" d="M 272 144 C 298 144, 298 214, 324 214" />
        <path id="es-w2g" d="M 388 190 L 388 158" />
      </defs>

      <rect width="468" height="256" fill="url(#es-grid)" />
      <rect width="468" height="256" fill="url(#es-glow)" />

      <!-- wires -->
      <use href="#es-in1" class="d-wire-bg" />
      <use href="#es-in2" class="d-wire-bg accent" />
      <use href="#es-in3" class="d-wire-bg" />
      <use href="#es-b2p" class="d-wire-bg accent" />
      <use href="#es-p2g" class="d-wire-bg accent" />
      <use href="#es-b2w" class="d-wire-bg" />
      <use href="#es-w2g" class="d-wire-bg accent" />

      <use href="#es-in1" class="d-wire" />
      <use href="#es-in2" class="d-wire accent" />
      <use href="#es-in3" class="d-wire" />
      <use href="#es-b2p" class="d-wire accent" />
      <use href="#es-p2g" class="d-wire accent" />
      <use href="#es-b2w" class="d-wire" />
      <use href="#es-w2g" class="d-wire accent" />

      <!-- rapid staggered burst packets showing concurrent race -->
      <circle r="2.8" class="packet" filter="url(#es-blur)"><animateMotion dur="1.15s" repeatCount="indefinite"><mpath href="#es-in1" /></animateMotion></circle>
      <circle r="2.6" class="packet" filter="url(#es-blur)"><animateMotion dur="1.15s" begin="0.58s" repeatCount="indefinite"><mpath href="#es-in1" /></animateMotion></circle>
      <circle r="3" class="packet accent" filter="url(#es-blur)"><animateMotion dur="1.05s" begin="0.15s" repeatCount="indefinite"><mpath href="#es-in2" /></animateMotion></circle>
      <circle r="2.8" class="packet accent" filter="url(#es-blur)"><animateMotion dur="1.05s" begin="0.65s" repeatCount="indefinite"><mpath href="#es-in2" /></animateMotion></circle>
      <circle r="2.8" class="packet" filter="url(#es-blur)"><animateMotion dur="1.25s" begin="0.3s" repeatCount="indefinite"><mpath href="#es-in3" /></animateMotion></circle>
      <circle r="2.6" class="packet" filter="url(#es-blur)"><animateMotion dur="1.25s" begin="0.9s" repeatCount="indefinite"><mpath href="#es-in3" /></animateMotion></circle>

      <!-- calm serialized packets -->
      <circle r="3" class="packet accent" filter="url(#es-blur)"><animateMotion dur="1.8s" begin="0.2s" repeatCount="indefinite"><mpath href="#es-b2p" /></animateMotion></circle>
      <circle r="2.6" class="packet accent" filter="url(#es-blur)"><animateMotion dur="1.4s" begin="0.6s" repeatCount="indefinite"><mpath href="#es-p2g" /></animateMotion></circle>
      <circle r="2.6" class="packet" filter="url(#es-blur)"><animateMotion dur="2.1s" begin="0.5s" repeatCount="indefinite"><mpath href="#es-b2w" /></animateMotion></circle>
      <circle r="2.6" class="packet accent" filter="url(#es-blur)"><animateMotion dur="1.9s" begin="1.1s" repeatCount="indefinite"><mpath href="#es-w2g" /></animateMotion></circle>

      <!-- ports -->
      <circle cx="88" cy="56" r="2.4" class="d-port" />
      <circle cx="88" cy="128" r="2.4" class="d-port accent" />
      <circle cx="88" cy="200" r="2.4" class="d-port" />
      <circle cx="152" cy="110" r="2.5" class="d-port" />
      <circle cx="152" cy="128" r="2.5" class="d-port accent" />
      <circle cx="152" cy="146" r="2.5" class="d-port" />
      <circle cx="272" cy="112" r="2.5" class="d-port accent" />
      <circle cx="272" cy="144" r="2.5" class="d-port" />
      <circle cx="324" cy="42" r="2.5" class="d-port accent" />
      <circle cx="324" cy="214" r="2.5" class="d-port" />
      <circle cx="388" cy="66" r="2.4" class="d-port accent" />
      <circle cx="388" cy="94" r="2.4" class="d-port accent" />
      <circle cx="388" cy="158" r="2.4" class="d-port accent" />
      <circle cx="388" cy="190" r="2.4" class="d-port accent" />

      <!-- Left: 3 Discord player burst nodes (symmetrically centered around y=128) -->
      <g class="d-node" transform="translate(16, 34)">
        <rect class="d-box" width="72" height="44" rx="11" />
        <svg x="12" y="14" width="16" height="16" class="d-icon" style="--c:#5865F2"><use href="#i-discord"/></svg>
        <svg x="40" y="13" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="d-icon-muted">${ui.users}</svg>
      </g>
      <g class="d-node" transform="translate(16, 106)">
        <rect class="d-box" width="72" height="44" rx="11" />
        <svg x="12" y="14" width="16" height="16" class="d-icon" style="--c:#5865F2"><use href="#i-discord"/></svg>
        <svg x="40" y="13" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="d-icon-muted">${ui.users}</svg>
      </g>
      <g class="d-node" transform="translate(16, 178)">
        <rect class="d-box" width="72" height="44" rx="11" />
        <svg x="12" y="14" width="16" height="16" class="d-icon" style="--c:#5865F2"><use href="#i-discord"/></svg>
        <svg x="40" y="13" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="d-icon-muted">${ui.users}</svg>
      </g>

      <!-- Center: Atomic Lock Engine (centered vertically at y=128) -->
      ${diagNode({ x: 152, y: 94, w: 120, h: 68, title: "Slot Lock", sub: "Queue", slug: "nodedotjs", variant: "featured" })}
      ${wireGlyph(212, 94, "lock", true)}

      <!-- Right top: Razorpay (x=324..452, center x=388, y=18..66) -->
      ${diagNode({ x: 324, y: 18, w: 128, h: 48, title: "Razorpay", slug: "razorpay", variant: "highlight" })}

      <!-- Right middle: Published Group 1 visual roster (y=94..158) -->
      <g class="d-node d-roster" transform="translate(324, 94)">
        <rect class="d-box" width="128" height="64" rx="11" />
        <rect class="d-roster-bar" width="3.5" height="64" rx="2" />
        <text x="12" y="17" class="d-roster-head">Group 1</text>
        <rect x="12" y="25" width="18" height="6" rx="3" class="d-slot-tag" />
        <rect x="35" y="26" width="56" height="4" rx="2" class="d-slot-bar" />
        <text x="118" y="31" class="d-roster-ok">✓</text>
        <rect x="12" y="37" width="18" height="6" rx="3" class="d-slot-tag" />
        <rect x="35" y="38" width="46" height="4" rx="2" class="d-slot-bar" />
        <text x="118" y="43" class="d-roster-ok">✓</text>
        <rect x="12" y="49" width="18" height="6" rx="3" class="d-slot-tag" />
        <rect x="35" y="50" width="52" height="4" rx="2" class="d-slot-bar" />
        <text x="118" y="55" class="d-roster-ok">✓</text>
      </g>

      <!-- Right bottom: Waitlist (y=190..238, 32px gap below Group 1) -->
      ${diagNode({ x: 324, y: 190, w: 128, h: 48, title: "Waitlist", uiKey: "clock" })}

      <!-- Auto-promote glyph centered cleanly in the 32px gap (y=174) -->
      ${wireGlyph(388, 174, "arrow", true)}
    </svg>
  </div>`;
};

const hero = () => `
<header class="hero">
  <div class="hero-main">
    <p class="who"><img class="avatar" src="/img/avatar.webp" width="320" height="320" alt="Portrait of ${esc(profile.name)}">
      <span><strong>${esc(profile.name)}</strong><br><span class="muted">${esc(profile.role)}</span></span></p>
    <h1>${headlineHtml(profile.headline)}</h1>
    <p class="lead">${esc(profile.lead)}</p>
    <p class="actions">
      ${mailLink("Get in touch")}
      ${ext(profile.links.github, `${brand("github")}GitHub`, "btn")}
      ${ext(profile.links.linkedin, `${uiIcon("linkedin")}LinkedIn`, "btn")}
      <a class="btn" href="${profile.cv}" download>${uiIcon("download")}CV (PDF)</a>
      <span class="loc mono">${uiIcon("pin")}${esc(profile.location)}</span>
    </p>
    <ul class="stats">
      ${profile.stats.map((s) => `<li><strong>${esc(s.value)}</strong><span>${esc(s.label)}</span></li>`).join("")}
    </ul>
  </div>
</header>`;

const stackSection = (n: number) => `
<section id="stack" aria-labelledby="h-stack">
  ${heading(n, "h-stack", "Stack")}
  <div class="stack">
    ${stack
      .map(
        (g) => `
    <div class="stack-group">
      <h3 class="mono">${esc(g.group)}</h3>
      <ul class="tiles">${g.items.map((t) => `<li class="tile">${logo(t)}<span>${esc(t)}</span></li>`).join("")}</ul>
    </div>`,
      )
      .join("")}
  </div>
  <p class="also-used"><span class="mono">Exploring</span>${esc(alsoUsed)}</p>
</section>`;

const card = (w: Work) => `
  <article class="work${w.wide ? " wide" : ""}${w.diagram ? " has-diagram" : ""}"${w.id ? ` id="${esc(w.id)}"` : ""}>
    ${
      w.diagram
        ? `<div class="work-split">
      <div class="work-copy">
        <p class="tag mono">${esc(w.tag)}</p>
        <h3>${esc(w.title)}</h3>
        <p class="summary">${rich(w.summary)}</p>
        ${w.decisions ? `<ul class="decisions">${w.decisions.map((d) => `<li>${rich(d)}</li>`).join("")}</ul>` : ""}
        <ul class="results mono">${w.results
          .map((r) => `<li>${typeof r === "string" ? rich(r) : ext(r.href, esc(r.label))}</li>`)
          .join("")}</ul>
      </div>
      ${projectDiagram(w.diagram)}
    </div>`
        : `<p class="tag mono">${esc(w.tag)}</p>
    <h3>${esc(w.title)}</h3>
    <p class="summary">${rich(w.summary)}</p>
    ${w.decisions ? `<ul class="decisions">${w.decisions.map((d) => `<li>${rich(d)}</li>`).join("")}</ul>` : ""}
    <ul class="results mono">${w.results
      .map((r) => `<li>${typeof r === "string" ? rich(r) : ext(r.href, esc(r.label))}</li>`)
      .join("")}</ul>`
    }
    <div class="work-foot">
      <span class="logos" role="list" aria-label="Technologies">${w.tech
        .map((t) => `<span class="tech-chip" role="listitem">${logo(t)}<span>${esc(t)}</span></span>`)
        .join("")}</span>
      ${w.links ? `<span class="work-links">${w.links.map((l) => ext(l.href, `${esc(l.label)}${uiIcon("arrow")}`)).join("")}</span>` : ""}
    </div>
  </article>`;

const approachSection = (n: number) => `
<section id="approach" aria-labelledby="h-approach">
  ${heading(n, "h-approach", "How I work")}
  <div class="approach">
    ${approach
      .map(
        (a, i) =>
          `<article class="work"><span class="step-num mono">${String(i + 1).padStart(2, "0")}</span><h3>${esc(a.title)}</h3><p class="summary">${esc(a.body)}</p></article>`,
      )
      .join("")}
  </div>
</section>`;

const workSection = (n: number) => `
<section id="work" aria-labelledby="h-work">
  ${heading(n, "h-work", "Work")}
  <div class="works single">${work.map(card).join("")}</div>
  <p class="also-line"><span class="mono">Also</span>${esc(workAlso)}</p>
</section>`;

const projectsSection = (n: number) => `
<section id="projects" aria-labelledby="h-projects">
  ${heading(n, "h-projects", "Side projects")}
  <div class="works">${projects.map(card).join("")}</div>
  <p class="also-line"><span class="mono">Also</span>${esc(projectsAlso)}</p>
</section>`;

const pathSection = (n: number) => `
<section id="path" aria-labelledby="h-path">
  ${heading(n, "h-path", "Path")}
  <ol class="timeline">
    ${roles
      .map((r) => `<li><span class="mono muted">${esc(r.period)}</span><strong>${esc(r.title)}</strong><span class="where muted">${esc(r.where)}</span></li>`)
      .join("")}
  </ol>
</section>`;

const footer = () => `
<footer id="contact">
  <h2 class="cta">Contact</h2>
  <p class="muted"><a class="cv-link" href="${profile.cv}" download>Download the one-page CV</a> · full CV available on request.</p>
  <p class="actions">
    ${mailLink(obf(profile.email))}
    ${ext(profile.links.github, `${brand("github")}GitHub`, "btn")}
    ${ext(profile.links.linkedin, `${uiIcon("linkedin")}LinkedIn`, "btn")}
  </p>
  <p class="foot-links mono">
    ${ext(profile.links.status, "Status")}
    <span class="muted">© <span id="year">${new Date().getFullYear()}</span> ${esc(profile.name)}</span>
  </p>
</footer>`;

export function renderPage(): string {
  used.clear();
  todos = 0;
  const topStrip = `
<div class="top-strip">
  <a class="live" href="#platform" title="This site runs on my self-hosted platform">
    <span class="dot" aria-hidden="true"></span><span class="live-label">Live</span><span class="live-text">· self-hosted on my own platform</span>
  </a>
  <button id="theme-toggle" class="theme-toggle" type="button" aria-label="Toggle color theme">
    <span class="icon-sun" aria-hidden="true">${uiIcon("sun")}</span>
    <span class="icon-moon" aria-hidden="true">${uiIcon("moon")}</span>
  </button>
</div>`;
  const body = topStrip + hero() + stackSection(1) + approachSection(2) + workSection(3) + projectsSection(4) + pathSection(5) + footer();
  if (todos) console.warn(`render: ${todos} [TODO] placeholders still on the page`);
  return sprite() + body;
}
