#!/usr/bin/env node
// Sync projects from muomen.design (design) and abdullahhammad.com (development) at BUILD time.
//   node scripts/sync-projects.mjs              full sync (fetch -> data -> images -> pages)
//   node scripts/sync-projects.mjs --offline    no network: rebuild pages from data/projects.json
// Node >= 18, no dependencies. Needs `ffmpeg` (with libwebp) for image conversion; falls back to
// `cwebp` for WebP, and to `sips` (macOS) for the og JPEG.
// READ-ONLY against the sources: GET requests only. All project text comes from the sources.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildPages } from './build-project-pages.mjs';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(SITE, 'data');
const F_PROJECTS = path.join(DATA, 'projects.json');
const F_STATE = path.join(DATA, 'sync-state.json');
const F_CACHE = path.join(DATA, 'media-cache.json');
const ASSETS = path.join(SITE, 'assets', 'projects');

const OFFLINE = process.argv.includes('--offline');
const UA = 'mcreative-sync/1.0 (build-time read-only sync)';
const SAFE_SLUG = /^[a-z0-9][a-z0-9_-]*$/;

// SYNC_ORIGIN_MUOMEN / SYNC_ORIGIN_ABDULLAH: override the origin (only for testing against a local mock).
const SOURCES = {
  muomen: { canonical: 'https://muomen.design', origin: process.env.SYNC_ORIGIN_MUOMEN || 'https://muomen.design', discipline: 'design', published: (d) => d.status === 'published' || d.status === undefined },
  abdullah: { canonical: 'https://abdullahhammad.com', origin: process.env.SYNC_ORIGIN_ABDULLAH || 'https://abdullahhammad.com', discipline: 'development', published: (d) => d._status === 'published' },
};

const IMG = { galleryMaxW: 1400, coverW: 960, coverH: 720, ogW: 1200, ogH: 630, webpQ: 80, minSrcW: 1200 };

/* ------------------------------------------------------------------ helpers */
const log = (...a) => console.log(...a);
const warn = (...a) => console.warn('⚠', ...a);
const readJson = (f, fallback) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fallback; } };
function writeJsonIfChanged(f, obj) {
  const next = JSON.stringify(obj, null, 2) + '\n';
  let old = null; try { old = fs.readFileSync(f, 'utf8'); } catch { /* new */ }
  if (old === next) return 'unchanged';
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, next);
  return old === null ? 'created' : 'updated';
}

async function fetchWithRetry(url, { tries = 3, timeoutMs = 45000, asBuffer = false } = {}) {
  let lastErr;
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: asBuffer ? 'image/*' : 'application/json' }, signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return asBuffer ? { buf: Buffer.from(await res.arrayBuffer()), type: res.headers.get('content-type') || '' } : await res.json();
    } catch (e) {
      lastErr = e;
      if (i < tries) await new Promise((r) => setTimeout(r, 800 * i));
    }
  }
  throw new Error(`${url}: ${lastErr?.message || lastErr}`);
}

/* ------------------------------------------------------------------ lexical (Payload rich text) -> safe HTML */
const escH = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function lexicalToHtml(root) {
  const node = (n) => {
    if (!n || typeof n !== 'object') return '';
    const kids = () => (n.children || []).map(node).join('');
    switch (n.type) {
      case 'root': return kids();
      case 'paragraph': { const k = kids(); return k.replace(/<br>/g, '').trim() ? `<p>${k}</p>` : ''; }
      case 'heading': { const t = { h1: 'h2', h2: 'h2', h3: 'h3' }[n.tag] || 'h4'; return `<${t}>${kids()}</${t}>`; }
      case 'list': { const t = n.listType === 'number' ? 'ol' : 'ul'; return `<${t}>${kids()}</${t}>`; }
      case 'listitem': return `<li>${kids()}</li>`;
      case 'quote': return `<blockquote>${kids()}</blockquote>`;
      case 'linebreak': return '<br>';
      case 'tab': return ' ';
      case 'text': {
        let t = escH(n.text);
        const f = n.format || 0;
        if (f & 16) t = `<code>${t}</code>`;
        if (f & 1) t = `<strong>${t}</strong>`;
        if (f & 2) t = `<em>${t}</em>`;
        return t;
      }
      case 'link': case 'autolink': {
        const url = n.fields?.url || n.url || '';
        return /^(https?:\/\/|mailto:|tel:)/i.test(url) ? `<a href="${escH(url)}" target="_blank" rel="noopener noreferrer">${kids()}</a>` : kids();
      }
      default: return kids();
    }
  };
  return node(root?.root || root).trim();
}

/* ------------------------------------------------------------------ normalizers */
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const absUrl = (origin, u) => (u ? new URL(u, origin).toString() : '');

function mediaOf(m, fallbackAlt = '') {
  if (!m || typeof m !== 'object' || !m.url) return null;
  return { url: m.url, alt: str(m.alt) || fallbackAlt, caption: str(m.caption), width: m.width, height: m.height, filesize: m.filesize, updatedAt: m.updatedAt, sizes: m.sizes || {} };
}

function normalize(sourceKey, ar, en, index) {
  const S = SOURCES[sourceKey];
  const e = en || {};
  const base = { id: `${sourceKey}:${ar.slug}`, source: sourceKey, discipline: S.discipline, slug: ar.slug };
  if (sourceKey === 'muomen') {
    const cover = mediaOf(ar.cardImage) || mediaOf((ar.images || [])[0]);
    const imgs = (ar.images || []).map((m) => mediaOf(m)).filter(Boolean);
    return {
      ...base,
      title: { ar: str(ar.title), en: str(e.title) },
      summary: { ar: str(ar.description), en: str(e.description) },
      body: { ar: '', en: '' },
      category: { ar: str(ar.category?.name), en: str(e.category?.name) },
      tags: [],
      company: '',
      period: { ar: '', en: '' },
      featured: !!ar.featured,
      order: index,
      date: ar.createdAt || '',
      sourceUrl: `${S.canonical}/ar/projects/${ar.slug}`,
      _cover: cover, _gallery: imgs, _fallbackAlt: str(ar.title),
    };
  }
  // abdullah
  const cover = mediaOf(ar.featuredImage) || mediaOf(ar.meta?.image);
  const imgs = (ar.gallery || []).map((g) => { const m = mediaOf(g.image, ''); if (m) m.caption = str(g.caption); return m; }).filter(Boolean);
  const summary = (d) => str(d.description) || str(d.shortDescription) || str(d.meta?.description);
  return {
    ...base,
    title: { ar: str(ar.title), en: str(e.title) },
    summary: { ar: summary(ar), en: summary(e) },
    body: { ar: ar.longDescription ? lexicalToHtml(ar.longDescription) : '', en: e.longDescription ? lexicalToHtml(e.longDescription) : '' },
    category: { ar: str(ar.company), en: str(e.company) },   // the source has no category for development: client/company is used
    tags: [...new Set((ar.technologies || []).map((t) => str(t.name)).filter(Boolean))],
    company: str(ar.company),
    period: { ar: str(ar.period), en: str(e.period) },
    featured: !!ar.featured,
    order: typeof ar.order === 'number' ? ar.order : index,
    date: ar.publishedAt || ar.createdAt || '',
    sourceUrl: `${S.canonical}/ar/projects/${ar.slug}`,
    _cover: cover, _gallery: imgs, _fallbackAlt: str(ar.title),
  };
}

/* ------------------------------------------------------------------ image tooling */
function which(cmd) {
  const cand = [cmd, path.join(os.homedir(), 'bin', cmd), `/usr/local/bin/${cmd}`, `/opt/homebrew/bin/${cmd}`];
  for (const c of cand) { try { if (spawnSync(c, ['-version'], { stdio: 'ignore' }).status === 0 || spawnSync(c, ['-h'], { stdio: 'ignore' }).status === 0) return c; } catch { /* next */ } }
  return null;
}
let TOOLS = null;
function tools() {
  if (TOOLS) return TOOLS;
  const ffmpeg = which('ffmpeg');
  let ffWebp = false;
  if (ffmpeg) ffWebp = /libwebp\b/.test(spawnSync(ffmpeg, ['-hide_banner', '-encoders'], { encoding: 'utf8' }).stdout || '');
  TOOLS = { ffmpeg, ffWebp, cwebp: which('cwebp'), sips: process.platform === 'darwin' ? '/usr/bin/sips' : null };
  return TOOLS;
}

function webpSize(b) {
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const t = b.toString('ascii', 12, 16);
  if (t === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (t === 'VP8L') { const v = b.readUInt32LE(21); return { width: (v & 0x3fff) + 1, height: ((v >> 14) & 0x3fff) + 1 }; }
  if (t === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  return null;
}
function jpegSize(b) {
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

/* choose the cheapest source variant that is still >= 1200px wide, else the original */
function pickSource(m) {
  // only variants with the same aspect ratio as the original (Payload also makes cropped "og"/"square" variants)
  const ratio = m.width && m.height ? m.width / m.height : null;
  const cands = Object.values(m.sizes || {})
    .filter((s) => s && s.url && s.width >= IMG.minSrcW && s.height && (!ratio || Math.abs(s.width / s.height - ratio) / ratio < 0.015))
    .sort((a, b) => a.width - b.width);
  if (cands.length) return { url: cands[0].url, width: cands[0].width, height: cands[0].height, filesize: cands[0].filesize };
  return { url: m.url, width: m.width, height: m.height, filesize: m.filesize };
}

/* op: {kind:'webp'|'jpg', crop?:{x,y,w,h}, outW, outH} */
function encode(inFile, outFile, op) {
  const T = tools();
  const vf = [];
  if (op.crop) vf.push(`crop=${op.crop.w}:${op.crop.h}:${op.crop.x}:${op.crop.y}`);
  vf.push(`scale=${op.outW}:${op.outH}:flags=lanczos`);
  if (op.kind === 'webp') {
    if (T.ffmpeg && T.ffWebp) {
      const r = spawnSync(T.ffmpeg, ['-v', 'error', '-y', '-i', inFile, '-vf', vf.join(','), '-frames:v', '1', '-c:v', 'libwebp', '-quality', String(IMG.webpQ), '-compression_level', '6', outFile], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`ffmpeg: ${(r.stderr || '').slice(0, 200)}`);
      return;
    }
    if (T.cwebp) {
      const args = ['-quiet', '-q', String(IMG.webpQ), '-m', '6'];
      if (op.crop) args.push('-crop', op.crop.x, op.crop.y, op.crop.w, op.crop.h);
      args.push('-resize', op.outW, op.outH, inFile, '-o', outFile);
      const r = spawnSync(T.cwebp, args.map(String), { encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`cwebp: ${(r.stderr || '').slice(0, 200)}`);
      return;
    }
    throw new Error('no WebP encoder found (need ffmpeg with libwebp, or cwebp)');
  }
  // jpg (og image)
  if (T.ffmpeg) {
    const r = spawnSync(T.ffmpeg, ['-v', 'error', '-y', '-i', inFile, '-vf', vf.join(','), '-frames:v', '1', '-q:v', '4', '-pix_fmt', 'yuvj420p', outFile], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`ffmpeg: ${(r.stderr || '').slice(0, 200)}`);
    return;
  }
  if (T.sips) {
    const tmp = outFile + '.tmp.png';
    let cur = inFile;
    if (op.crop) {
      const r1 = spawnSync(T.sips, ['-c', String(op.crop.h), String(op.crop.w), '--cropOffset', String(op.crop.y), String(op.crop.x), inFile, '--out', tmp], { encoding: 'utf8' });
      if (r1.status !== 0) throw new Error('sips crop failed');
      cur = tmp;
    }
    const r2 = spawnSync(T.sips, ['-z', String(op.outH), String(op.outW), '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', cur, '--out', outFile], { encoding: 'utf8' });
    fs.rmSync(tmp, { force: true });
    if (r2.status !== 0) throw new Error('sips resize failed');
    return;
  }
  throw new Error('no JPEG encoder found (need ffmpeg or sips)');
}

/* ------------------------------------------------------------------ media pipeline */
const dl = new Map(); // absolute url -> temp file (per run)
async function download(origin, url, tmpDir) {
  const abs = absUrl(origin, url);
  if (dl.has(abs)) return dl.get(abs);
  const { buf, type } = await fetchWithRetry(abs, { asBuffer: true, timeoutMs: 120000 });
  if (!/^image\/(png|jpe?g|webp)/i.test(type)) throw new Error(`unexpected content-type ${type} for ${abs}`);
  if (buf.length > 60 * 1024 * 1024) throw new Error(`file too large: ${abs}`);
  const f = path.join(tmpDir, crypto.createHash('sha1').update(abs).digest('hex') + path.extname(new URL(abs).pathname).toLowerCase());
  fs.writeFileSync(f, buf);
  dl.set(abs, f);
  return f;
}

function cropFor(kind, w, h) {
  if (kind === 'cover') {
    if (h > w * 0.75) return { crop: { x: 0, y: 0, w, h: Math.round(w * 0.75) }, outW: Math.min(IMG.coverW, w), outH: Math.round(Math.min(IMG.coverW, w) * 0.75) };  // tall poster: top 4:3
    const ow = Math.min(IMG.coverW, w); return { crop: null, outW: ow, outH: Math.round((h * ow) / w) };                                                       // wide: whole picture, CSS covers
  }
  if (kind === 'og') {
    const r = IMG.ogW / IMG.ogH;
    const c = w / h > r ? { w: Math.round(h * r), h, x: Math.round((w - Math.round(h * r)) / 2), y: 0 } : { w, h: Math.round(w / r), x: 0, y: 0 };
    return { crop: c, outW: IMG.ogW, outH: IMG.ogH };
  }
  const ow = Math.min(IMG.galleryMaxW, w);
  return { crop: null, outW: ow, outH: Math.round((h * ow) / w) };
}

/* 64x40 grayscale thumbnail (raw bytes) used to detect a gallery image that is the cover again */
function grayThumb(file) {
  const T = tools();
  if (!T.ffmpeg) return null;
  const r = spawnSync(T.ffmpeg, ['-v', 'error', '-i', file, '-vf', 'scale=64:40:flags=area,format=gray', '-frames:v', '1', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 20 });
  return r.status === 0 && r.stdout.length === 64 * 40 ? r.stdout : null;
}
function sameAsCover(coverFile, file) {
  const a = grayThumb(coverFile), b = grayThumb(file);
  if (!a || !b) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]);
  return d / a.length < 6; // mean absolute difference (0..255)
}

/* returns {src,width,height} or null; reuses the previous file when the source signature is unchanged.
   dupOf: cover file to compare against; a gallery image that matches it is dropped ({dup:true}) and remembered in the cache. */
async function makeImage({ origin, media, kind, rel, cache, newCache, tmpDir, stats, dupOf = null, dupSig = '' }) {
  const src = pickSource(media);
  const sig = `${media.updatedAt || ''}|${media.filesize || ''}|${src.url}|${IMG.webpQ}|v1${dupOf ? `|dup:${dupSig}` : ''}`;
  const abs = path.join(SITE, rel);
  const prev = cache[rel];
  if (prev && prev.sig === sig && prev.dup) { newCache[rel] = prev; stats.skipped++; return { dup: true }; }
  if (prev && prev.sig === sig && fs.existsSync(abs)) { newCache[rel] = prev; stats.skipped++; return { src: rel, width: prev.width, height: prev.height }; }
  const file = await download(origin, src.url, tmpDir);
  const w = src.width, h = src.height;
  if (!w || !h) throw new Error(`missing dimensions for ${src.url}`);
  const op = { kind: rel.endsWith('.jpg') ? 'jpg' : 'webp', ...cropFor(kind, w, h) };
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const existed = fs.existsSync(abs);
  encode(file, abs, op);
  if (dupOf && sameAsCover(dupOf, abs)) {
    fs.rmSync(abs, { force: true });
    newCache[rel] = { sig, dup: true };
    stats[existed ? 'removed' : 'skipped']++;
    return { dup: true };
  }
  const buf = fs.readFileSync(abs);
  const size = (op.kind === 'jpg' ? jpegSize(buf) : webpSize(buf)) || { width: op.outW, height: op.outH };
  newCache[rel] = { sig, width: size.width, height: size.height };
  stats[existed ? 'updated' : 'created']++;
  return { src: rel, ...size };
}

async function processProject(p, ctx) {
  const dirRel = `assets/projects/${p.source}/${p.slug}`;
  const origin = SOURCES[p.source].origin;
  const out = { cover: null, og: '', gallery: [], coverInGallery: false };
  const wanted = new Set();
  const common = { origin, cache: ctx.cache, newCache: ctx.newCache, tmpDir: ctx.tmpDir, stats: ctx.stats };

  const keyOf = (m) => m.url;
  const galleryMedia = [];
  const seen = new Set();
  for (const m of p._gallery) { if (!seen.has(keyOf(m))) { seen.add(keyOf(m)); galleryMedia.push(m); } }
  out.coverInGallery = !!(p._cover && seen.has(keyOf(p._cover)));

  if (p._cover) {
    try {
      const alt = p._cover.alt || p._fallbackAlt;
      const c = await makeImage({ ...common, media: p._cover, kind: 'cover', rel: `${dirRel}/cover.webp` });
      out.cover = { src: c.src, width: c.width, height: c.height, alt };
      wanted.add('cover.webp');
      const o = await makeImage({ ...common, media: p._cover, kind: 'og', rel: `${dirRel}/og.jpg` });
      out.og = o.src; wanted.add('og.jpg');
    } catch (e) { warn(`${p.id}: cover failed (${e.message})`); }
  }
  let n = 0;
  const coverFile = out.cover ? path.join(SITE, out.cover.src) : null;
  const coverSig = p._cover ? `${p._cover.updatedAt || ''}|${p._cover.filesize || ''}|${p._cover.url}` : '';
  const fileLike = (a) => /\.(jpe?g|png|webp)\s*$/i.test(a || '');
  for (const m of galleryMedia) {
    n++;
    const name = `img-${String(n).padStart(2, '0')}.webp`;
    try {
      // an image that is the same picture as the cover (different media record) is not repeated in the gallery
      const isCoverMedia = p._cover && keyOf(m) === keyOf(p._cover);
      const g = await makeImage({ ...common, media: m, kind: 'gallery', rel: `${dirRel}/${name}`, dupOf: coverFile && !isCoverMedia ? coverFile : null, dupSig: coverSig });
      if (g.dup) { ctx.dropped.push(`${p.id}:${name}`); continue; }
      const pos = out.gallery.length + 1;
      const alt = m.alt && !fileLike(m.alt) ? m.alt : (fileLike(m.alt) ? `${p._fallbackAlt} — صورة ${pos}` : p._fallbackAlt);
      const item = { src: g.src, width: g.width, height: g.height, alt };
      if (m.caption) item.caption = m.caption;
      out.gallery.push(item); wanted.add(name);
    } catch (e) { warn(`${p.id}: image ${n} failed (${e.message})`); }
  }
  if (out.cover && fileLike(out.cover.alt)) out.cover.alt = p._fallbackAlt;
  if (out.coverInGallery && p._cover) {
    // cover shares its source with a gallery image: the page shows the full picture in the gallery only
    out.coverInGallery = galleryMedia.some((m) => keyOf(m) === keyOf(p._cover));
  }
  // remove files of this project that are no longer wanted
  const dirAbs = path.join(SITE, dirRel);
  if (fs.existsSync(dirAbs)) for (const f of fs.readdirSync(dirAbs)) if (!wanted.has(f)) { fs.rmSync(path.join(dirAbs, f), { force: true }); ctx.stats.removed++; }
  return out;
}

/* ------------------------------------------------------------------ main */
async function fetchSource(key) {
  const S = SOURCES[key];
  const q = (loc) => `${S.origin}/api/projects?limit=100&depth=1&locale=${loc}`;
  const [ar, en] = await Promise.all([fetchWithRetry(q('ar')), fetchWithRetry(q('en'))]);
  if (!Array.isArray(ar?.docs) || !Array.isArray(en?.docs)) throw new Error(`${S.origin}: unexpected response shape`);
  if (ar.hasNextPage) warn(`${S.origin}: more than 100 projects, only the first 100 were fetched`);
  const enBySlug = new Map(en.docs.map((d) => [d.slug, d]));
  const docs = ar.docs.filter((d) => S.published(d) && SAFE_SLUG.test(String(d.slug || '')));
  const skipped = ar.docs.length - docs.length;
  if (skipped) log(`  ${key}: ${skipped} doc(s) skipped (not published or unsafe slug)`);
  const missingEn = docs.filter((d) => !enBySlug.has(d.slug)).map((d) => d.slug);
  if (missingEn.length) warn(`${key}: no English version for ${missingEn.join(', ')}`);
  const sorted = docs.map((d, i) => ({ d, i }));
  return sorted.map(({ d, i }) => normalize(key, d, enBySlug.get(d.slug), i));
}

async function main() {
  fs.mkdirSync(DATA, { recursive: true });
  const previous = readJson(F_PROJECTS, []);
  const prevState = readJson(F_STATE, { sources: {} });
  const state = { sources: {} };
  const report = { projects: { added: [], updated: [], removed: [], unchanged: 0 }, images: { created: 0, updated: 0, skipped: 0, removed: 0 }, failedSources: [], dupGallery: [] };

  if (OFFLINE) {
    log('offline: rebuilding pages from data/projects.json');
    log('pages:', buildPages(SITE, previous));
    return;
  }

  /* 1. fetch each source independently; a failed source keeps its previous projects */
  const fresh = {};
  for (const key of Object.keys(SOURCES)) {
    try {
      fresh[key] = await fetchSource(key);
      state.sources[key] = { status: 'ok', count: fresh[key].length };
      log(`✓ ${key}: ${fresh[key].length} published project(s)`);
    } catch (e) {
      report.failedSources.push(key);
      const kept = previous.filter((p) => p.source === key);
      state.sources[key] = { status: 'stale', count: kept.length };
      warn(`${key}: fetch failed, keeping the last copy (${kept.length} project(s)). ${e.message}`);
    }
  }

  /* 2. images + unified records */
  const cache = readJson(F_CACHE, {});
  const newCache = {};
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mc-sync-'));
  const projects = [];
  const T = tools();
  if (!(T.ffmpeg && T.ffWebp) && !T.cwebp) warn('no WebP encoder (ffmpeg+libwebp / cwebp): images will be skipped');
  try {
    for (const key of Object.keys(SOURCES)) {
      if (!fresh[key]) {
        for (const p of previous.filter((x) => x.source === key)) {
          projects.push(p);
          for (const [rel, v] of Object.entries(cache)) if (rel.startsWith(`assets/projects/${key}/${p.slug}/`)) newCache[rel] = v; // keep cache entries of kept projects
        }
        continue;
      }
      for (const p of fresh[key]) {
        const prevP = previous.find((x) => x.id === p.id);
        let media = { cover: null, og: '', gallery: [], coverInGallery: false };
        if ((T.ffmpeg && T.ffWebp) || T.cwebp) {
          media = await processProject(p, { cache, newCache, tmpDir, stats: report.images, dropped: report.dupGallery });
          // image failed and a previous copy exists: keep the previous reference
          if (!media.cover && prevP?.cover) { media.cover = prevP.cover; media.og = prevP.og || ''; }
          if (!media.gallery.length && prevP?.gallery?.length) media.gallery = prevP.gallery;
        }
        const rec = { ...p }; for (const k of Object.keys(rec)) if (k.startsWith('_')) delete rec[k];
        projects.push({
          id: rec.id, source: rec.source, discipline: rec.discipline, slug: rec.slug,
          title: rec.title, summary: rec.summary, body: rec.body, category: rec.category, tags: rec.tags,
          company: rec.company, period: rec.period,
          cover: media.cover, og: media.og, gallery: media.gallery, coverInGallery: media.coverInGallery,
          featured: rec.featured, order: rec.order, date: rec.date, sourceUrl: rec.sourceUrl,
        });
      }
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  /* 3. slug collisions across sources: keep the first, suffix the other */
  const used = new Set();
  for (const p of projects) {
    if (used.has(p.slug)) { const old = p.slug; p.slug = `${p.slug}-${p.source}`; warn(`slug collision: ${old} -> ${p.slug}`); }
    used.add(p.slug);
  }
  const rank = { muomen: 0, abdullah: 1 };
  projects.sort((a, b) => rank[a.source] - rank[b.source] || a.order - b.order || a.slug.localeCompare(b.slug));

  /* 4. diff against previous */
  const prevById = new Map(previous.map((p) => [p.id, p]));
  for (const p of projects) {
    const o = prevById.get(p.id);
    if (!o) report.projects.added.push(p.id);
    else if (JSON.stringify(o) !== JSON.stringify(p)) report.projects.updated.push(p.id);
    else report.projects.unchanged++;
  }
  const nowIds = new Set(projects.map((p) => p.id));
  report.projects.removed = previous.filter((p) => !nowIds.has(p.id)).map((p) => p.id);

  /* 5. remove assets of projects that disappeared from a healthy source */
  for (const key of Object.keys(SOURCES)) {
    const dir = path.join(ASSETS, key);
    if (!fs.existsSync(dir)) continue;
    const keep = new Set(projects.filter((p) => p.source === key).map((p) => p.slug));
    for (const name of fs.readdirSync(dir)) if (!keep.has(name)) { fs.rmSync(path.join(dir, name), { recursive: true, force: true }); report.images.removed++; }
  }

  /* 6. write data + pages */
  const w1 = writeJsonIfChanged(F_PROJECTS, projects);
  const w2 = writeJsonIfChanged(F_STATE, state);
  const w3 = writeJsonIfChanged(F_CACHE, Object.fromEntries(Object.entries(newCache).sort(([a], [b]) => a.localeCompare(b))));
  const pages = buildPages(SITE, projects);

  log('\n── report ─────────────────────────────');
  log(`projects.json: ${w1} | total ${projects.length} (design ${projects.filter((p) => p.discipline === 'design').length}, development ${projects.filter((p) => p.discipline === 'development').length})`);
  log(`projects: +${report.projects.added.length} added, ~${report.projects.updated.length} updated, -${report.projects.removed.length} removed, ${report.projects.unchanged} unchanged`);
  if (report.projects.added.length) log('  added:', report.projects.added.join(', '));
  if (report.projects.updated.length) log('  updated:', report.projects.updated.join(', '));
  if (report.projects.removed.length) log('  removed:', report.projects.removed.join(', '));
  if (report.dupGallery.length) log(`gallery images identical to their cover (not shown): ${report.dupGallery.join(', ')}`);
  log(`images: ${report.images.created} created, ${report.images.updated} updated, ${report.images.skipped} unchanged (skipped), ${report.images.removed} removed`);
  log(`pages: ${pages.created} created, ${pages.updated} updated, ${pages.unchanged} unchanged, ${pages.removed} removed`);
  log(`state: ${w2} | media-cache: ${w3}`);
  const noCover = projects.filter((p) => !p.cover).map((p) => p.id);
  if (noCover.length) log('no cover image:', noCover.join(', '));
  if (report.failedSources.length) { warn('stale sources (kept previous copy):', report.failedSources.join(', ')); if (report.failedSources.length === Object.keys(SOURCES).length) process.exitCode = 2; }
}

main().catch((e) => { console.error('sync failed:', e); process.exit(1); });
