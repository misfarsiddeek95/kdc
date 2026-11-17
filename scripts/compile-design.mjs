#!/usr/bin/env node
/**
 * Compiles the approved KDC design (design/*.dc.html) into typed-at-the-edges
 * React components under src/dc/gen.
 *
 *   design/<Name>.dc.html  ->  src/dc/gen/<Name>.tsx        (markup as JSX)
 *                          ->  src/dc/gen/logic/<Name>.js   (the page's content + behaviour)
 *                          ->  src/dc/gen/routes.json       (URL, SEO head, JSON-LD per page)
 *
 * The design file stays the single source of truth: edit the design, re-run
 * `npm run design:compile` (it also runs automatically before dev and build).
 * Production-only adjustments (no fake availability, real dates, form
 * submission, removal of internal review notes) are applied as explicit,
 * named patches below so they are easy to audit.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseDocument } from 'htmlparser2';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'design');
const OUT = path.join(ROOT, 'src/dc/gen');
const PROD_DOMAIN = 'https://kalpitiyadivingcenter.com';

/* ------------------------------------------------------------------ */
/* Images that live in the design tool's blob store -> files in public */
const BLOBS = {
  e42c1448145e74312721eeee4452dc30: '/images/kdc-logo-light.png',
  c4c21d1b2afaf867753486c7a4129e18: '/images/kdc-logo-dark.png',
  '006e57a68f723c57d2782b2b019a5815': '/images/padi-logo.png',
  '572797c5732d66a16f099ec11d0eeebf': '/images/padi-5-star-dive-resort.png',
  '4b470446132115522058ca100f649b1b': '/images/vernier-badge.svg',
};

/* Pages that exist only as design-tool artboards: never routed. */
const SKIP = new Set(['Overview', 'SEO', 'MobileHome', 'MobileCourse', 'MobileBooking', 'BookingDate', 'BookingDetails', 'BookingReview', 'BookingDone']);
/* Layout pieces rendered once by the route, not inside every template. */
const HOISTED = new Set(['Nav', 'Footer']);
/* Routes for design files that have no canonical URL in their <head>. */
const EXTRA_ROUTES = { Article: '/blog/four-generations-under-the-indian-ocean/', NotFound: null };

/* ------------------------------------------------------------------ */
/* Content clean-up for production: internal review markers out.      */
function cleanContent(s) {
  return s
    .replace(/\[DRAFT FOR KDC:[^]*?before launch\.\]/g, '')
    .replace(/ ?\[LEGAL ADVISER TO CONFIRM[A-Z ]*\]/g, '')
    .replace(/\[DIVER LEVEL\] · Dived with KDC in \[MONTH YEAR\]/g, 'Review on Google')
    .replace(/, registration \[NUMBER\]/g, '')
    .replace(/\[NUMBER\]/g, 'Available on request')
    .replace(/\[CENTRE\] · \[DATE\]/g, '')
    .replace(/ · \[DATE\]/g, '')
    .replace(/\[DATE\] · /g, '')
    .replace(/\[TIME\]/g, 'Afternoon')
    .replace(/\[(\d[^[\]]*)\]/g, '$1');
}
/** Apply cleanContent only inside JS string literals. */
function cleanJsStrings(code) {
  return code.replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g, (lit) => {
    const q = lit[0];
    const body = cleanContent(lit.slice(1, -1));
    return q + body + q;
  });
}

/* ------------------------------------------------------------------ */
/* Explicit per-file patches (source text replacements).               */
const PATCHES = {
  Booking: {
    html: [
      // Honest confirmation text when the request went out by WhatsApp rather than our server.
      ['<p class="lead">We’ve sent the details to {{f.email}}. The KDC team will send your price and confirm your spaces on WhatsApp ({{f.phone}}), usually within 24 hours.</p>',
        '<sc-if value="{{sentByServer}}"><p class="lead">We’ve received your request. The KDC team will send your price and confirm your spaces by email ({{f.email}}) or WhatsApp ({{f.phone}}), usually within 24 hours.</p></sc-if>' +
        '<sc-if value="{{viaWhatsapp}}"><p class="lead">One last step: send the request to the KDC team on WhatsApp. We reply with your price and confirm your spaces, usually within 24 hours.</p><x-import component-from-global-scope="KDC.Button" variant="primary" on-deep="{{yes}}" href="{{waUrl}}">Send on WhatsApp</x-import></sc-if>'],
      ['<sc-if value="{{blocked}}" hint-placeholder-val="{{no}}"><span class="small" style="color: var(--danger);">{{blockedWhy}}</span></sc-if>',
        '<sc-if value="{{blocked}}" hint-placeholder-val="{{no}}"><span class="small" style="color: var(--danger);">{{blockedWhy}}</span></sc-if><sc-if value="{{hasError}}"><span class="small" role="alert" style="color: var(--danger);">{{errorMsg}}</span></sc-if>'],
    ],
    js: [
      ['import', "import { submitForm, primeFormToken } from '../../forms-client';"],
      ['const sample = props.sampleClient ?? true;', 'const sample = props.sampleClient ?? false;'],
      ['  renderVals() {', '  componentDidMount() { this.setState({ now: Date.now() }); primeFormToken(); }\n  async submitBooking() {\n    const s = this.state;\n    this.setState({ sending: true, error: null });\n    const res = await submitForm(\'reservation\', { activity: s.activity, centre: s.centre, divers: s.divers, date: s.date, slot: s.slot, med: s.med, pay: s.pay, f: s.f, others: s.others });\n    if (res.ok) this.setState({ sending: false, step: 5, serverRef: res.reference || null, waUrl: res.whatsapp || null });\n    else this.setState({ sending: false, error: res.message });\n  }\n  renderVals() {\n    const __d = new Date(this.state.now ?? this.props.now ?? Date.now());'],
      ['const view = [[2026,10],[2026,11],[2026,12],[2027,1],[2027,2],[2027,3],[2027,4],[2027,5],[2027,6]];',
        'const view = Array.from({ length: 9 }, (_, i) => { const d = new Date(__d.getFullYear(), __d.getMonth() + i, 1); return [d.getFullYear(), d.getMonth() + 1]; });'],
      ['const today = 20261017;', 'const today = __d.getFullYear() * 10000 + (__d.getMonth() + 1) * 100 + __d.getDate();'],
      // No invented availability: every open day is bookable; the team confirms spaces.
      ["const spaces = (c, m, d) => 6 - ((d * 5 + m * 3 + (c === 'trinco' ? 2 : 0)) % 7);", 'const spaces = () => 99;'],
      ["'Check-in [TIME] · Trincomalee only', time: '[TIME]'", "'Check-in time confirmed when we reply · Trincomalee only', time: 'Afternoon'"],
      ["now: c.id === 'trinco' ? 'Open now' : 'Opens in November'",
        "now: inSeason(c.id, __d.getFullYear(), __d.getMonth() + 1, __d.getDate()) ? 'Open now' : (c.id === 'kalpitiya' ? 'Opens in November' : 'Opens 15 March')"],
      ["monthIdx: c.id === 'kalpitiya' ? 1 : 0", 'monthIdx: 0'],
      ["blocked: req.length > 0, blockedWhy: req[0] || '',",
        "blocked: req.length > 0 || !!s.sending, blockedWhy: req[0] || '', hasError: !!s.error, errorMsg: s.error || '', sentByServer: !s.waUrl, viaWhatsapp: !!s.waUrl, waUrl: s.waUrl || '',"],
      ["nextLabel: s.step === 4 ? 'Send reservation request' : 'Continue',", "nextLabel: s.sending ? 'Sending…' : (s.step === 4 ? 'Send reservation request' : 'Continue'),"],
      ['next: () => { if (req.length === 0) this.setState({ step: Math.min(5, this.state.step + 1) }); },',
        'next: () => { if (req.length !== 0 || this.state.sending) return; if (this.state.step === 4) { this.submitBooking(); return; } this.setState({ step: Math.min(5, this.state.step + 1), error: null }); },'],
      ["ref: 'KDC-'", "ref: s.serverRef || 'KDC-'"],
    ],
  },
  Nav: {
    // Mobile navigation (the design shows desktop only): a menu button that
    // opens the same links; the desktop row hides below 960px (globals.css).
    html: [
      ['<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px;">\n<sc-for list="{{links}}"', '<div class="nav-links" style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px;">\n<sc-for list="{{links}}"'],
      ['<x-import component-from-global-scope="KDC.Button" variant="book" href="Booking.dc.html">Book a dive</x-import>', '<x-import component-from-global-scope="KDC.Button" class-name="nav-book" variant="book" href="Booking.dc.html">Book a dive</x-import><x-import component-from-global-scope="KDC.MobileMenu" links="{{links}}"></x-import>'],
      ['<div style="display: flex; flex-wrap: wrap; gap: 8px 24px;">\n<a href="tel:', '<div class="topbar-contact" style="display: flex; flex-wrap: wrap; gap: 8px 24px;">\n<a href="tel:'],
      ['alt="Kalpitiya Diving Center, KDC Happy Bubbles" style="height: 56px;', 'alt="Kalpitiya Diving Center, KDC Happy Bubbles" class="nav-logo" style="height: 56px;'],
    ],
  },
  Reviews: {
    js: [[/\n\s*\{ name: '\[REVIEWER NAME\]'[^\n]*/, '']],
  },
  Terms: {
    html: [[/<p class="small muted" style="padding: 16px; border-radius: var\(--radius-md\); background: var\(--sun-soft\);">\[DRAFT FOR KDC:[^\n]*?<\/p>/, '']],
  },
  Footer: {
    // Cookie choice is read after mount (no hydration mismatch) and the bar
    // only appears when analytics is actually configured.
    js: [
      [/constructor\(props\) \{[^]*?\n  \}\n/, "constructor(props) {\n    super(props);\n    this.state = { cookies: 'pending' };\n  }\n  componentDidMount() {\n    let c = null;\n    try { c = window.localStorage.getItem('kdc-cookies'); } catch (e) {}\n    this.setState({ cookies: c });\n  }\n"],
      ["showCookies: !this.state.cookies,", 'showCookies: ANALYTICS_ON && this.state.cookies === null,'],
      ["this.setState({ cookies: v }); };", "this.setState({ cookies: v }); try { window.dispatchEvent(new CustomEvent('kdc-consent', { detail: v })); } catch (e) {} };"],
      ['import', "const ANALYTICS_ON = Boolean(process.env.NEXT_PUBLIC_GA_ID);"],
    ],
  },
};

function applyPatches(name, kind, text) {
  const list = PATCHES[name]?.[kind] ?? [];
  let out = text;
  for (const [from, to] of list) {
    if (from === 'import') continue;
    const before = out;
    out = typeof from === 'string' ? out.split(from).join(to) : out.replace(from, to);
    if (out === before) throw new Error(`Patch did not apply in ${name} (${kind}): ${String(from).slice(0, 80)}`);
  }
  const imports = list.filter(([f]) => f === 'import').map(([, t]) => t);
  return { text: out, imports };
}

/* ------------------------------------------------------------------ */
/* JSX emission                                                        */
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const BOOL = new Set(['required', 'disabled', 'checked', 'selected', 'open', 'hidden', 'multiple', 'readonly', 'autofocus', 'novalidate', 'allowfullscreen', 'async', 'defer', 'loop', 'muted', 'playsinline', 'controls', 'inert', 'reversed']);
const ATTR = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', fetchpriority: 'fetchPriority', referrerpolicy: 'referrerPolicy',
  colspan: 'colSpan', rowspan: 'rowSpan', maxlength: 'maxLength', minlength: 'minLength', autocomplete: 'autoComplete',
  readonly: 'readOnly', novalidate: 'noValidate', inputmode: 'inputMode', crossorigin: 'crossOrigin', datetime: 'dateTime',
  frameborder: 'frameBorder', allowfullscreen: 'allowFullScreen', enctype: 'encType', autofocus: 'autoFocus', hreflang: 'hrefLang',
  srcset: 'srcSet', accesskey: 'accessKey', enterkeyhint: 'enterKeyHint', contenteditable: 'contentEditable', spellcheck: 'spellCheck',
  'xlink:href': 'xlinkHref', 'xmlns:xlink': 'xmlnsXlink', 'xml:space': 'xmlSpace', viewbox: 'viewBox', preserveaspectratio: 'preserveAspectRatio',
  onclick: 'onClick', onchange: 'onChange', onsubmit: 'onSubmit', oninput: 'onInput', onkeydown: 'onKeyDown',
};
const KDC = new Set(['MobileMenu', 'Button', 'Badge', 'DiveLog', 'DiveSiteCard', 'SeasonCalendar', 'ReviewQuote']);
const TABLEISH = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr', 'colgroup', 'select', 'ul', 'ol', 'dl']);

const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const js = (s) => JSON.stringify(s);

function expr(pathStr, scope) {
  const p = pathStr.trim();
  if (!/^[A-Za-z_$][\w$]*(\.[\w$]+)*$/.test(p)) throw new Error(`Unsupported binding {{${p}}}`);
  const parts = p.split('.');
  const head = scope.includes(parts[0]) ? parts[0] : `v.${parts[0]}`;
  return [head, ...parts.slice(1)].join('?.');
}
/** "{{a}}" -> expression; "x {{a}} y" -> template literal; "x" -> null */
function binding(value, scope) {
  const m = value.match(/^\{\{([^}]+)\}\}$/);
  if (m) return { kind: 'expr', code: expr(m[1], scope) };
  if (value.includes('{{')) {
    const code = '`' + value.split(/(\{\{[^}]+\}\})/).map((part) => {
      const b = part.match(/^\{\{([^}]+)\}\}$/);
      return b ? '${' + `(${expr(b[1], scope)}) ?? ''` + '}' : cleanContent(part).replace(/[`\\$]/g, (c) => '\\' + c);
    }).join('') + '`';
    return { kind: 'tpl', code };
  }
  return null;
}

function styleObject(css) {
  const obj = {};
  for (const decl of css.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const k = decl.slice(0, i).trim();
    const v = decl.slice(i + 1).trim();
    if (!k) continue;
    obj[k.startsWith('--') ? k : camel(k.replace(/^-ms-/, 'ms-'))] = v;
  }
  return JSON.stringify(obj);
}

class Ctx {
  constructor(name) { this.name = name; this.imports = new Set(); this.kdc = new Set(); this.navActive = undefined; this.formCount = 0; this.usesForm = false; this.usesHandlers = false; this.helmet = []; this.dcImports = []; }
}

function emitChildren(nodes, scope, ctx, parentTag) {
  const out = [];
  nodes.forEach((n, i) => {
    if (n.type === 'text') {
      let t = n.data;
      if (!t.trim()) {
        if (TABLEISH.has(parentTag) || /\n/.test(t)) return;
        out.push(js(' '));
        return;
      }
      t = t.replace(/\s*\n\s*/g, ' ');
      if (i === 0 && !TABLEISH.has(parentTag)) t = t.replace(/^\s+/, (m) => (m.includes('\n') ? '' : m));
      for (const part of t.split(/(\{\{[^}]+\}\})/)) {
        if (!part) continue;
        const b = part.match(/^\{\{([^}]+)\}\}$/);
        out.push(b ? `__t(${expr(b[1], scope)})` : js(cleanContent(part)));
      }
      return;
    }
    if (n.type === 'tag' || n.type === 'script' || n.type === 'style') {
      const code = emitElement(n, scope, ctx, parentTag);
      if (code) out.push(code);
    }
  });
  return out;
}
const wrap = (parts) => parts.map((p) => (p.startsWith('<') ? p : `{${p}}`)).join('');

function attrsToProps(el, scope, ctx, { component = false } = {}) {
  const props = [];
  const a = el.attribs;
  const hasChange = Object.keys(a).some((k) => k.toLowerCase() === 'onchange' || k.toLowerCase() === 'oninput');
  for (const [rawK, rawV] of Object.entries(a)) {
    const lk = rawK.toLowerCase();
    if (lk.startsWith('hint-') || lk === 'component-from-global-scope') continue;
    let k = component ? camel(rawK) : (ATTR[lk] ?? (lk.startsWith('data-') || lk.startsWith('aria-') ? lk : (rawK.includes('-') ? camel(rawK) : rawK)));
    let v = rawV;
    if (k === 'src' && /^\/_blob\//.test(v)) {
      const id = v.slice(7);
      if (!BLOBS[id]) throw new Error(`Unknown blob ${id} in ${ctx.name}`);
      v = BLOBS[id];
    }
    const b = binding(v, scope);
    if (/^on[A-Z]/.test(k)) {
      if (!b) continue;
      ctx.usesHandlers = true;
      props.push(`${k}={${b.code} ?? undefined}`);
      continue;
    }
    if (!component && el.name !== 'x-import') {
      if ((k === 'value' || k === 'checked') && ['input', 'select', 'textarea'].includes(el.name)) {
        if (!hasChange && !b) k = k === 'value' ? 'defaultValue' : 'defaultChecked';
        else if (!hasChange) props.push('onChange={__noop}');
      }
      if (k === 'selected' && el.name === 'option') continue; // handled on <select>
    }
    if (k === 'style') {
      if (b) props.push(`style={__sx(${b.code})}`);
      else { const o = styleObject(v); props.push(o.includes('"--') ? `style={${o} as any}` : `style={${o}}`); }
      continue;
    }
    if (BOOL.has(lk) && !b && (v === '' || v.toLowerCase() === lk)) { props.push(`${k}={true}`); continue; }
    if (b) props.push(`${k}={${b.code}}`);
    else if (['tabIndex', 'colSpan', 'rowSpan', 'maxLength', 'minLength'].includes(k) && /^-?\d+$/.test(v)) props.push(`${k}={${v}}`);
    else props.push(`${k}=${js(cleanContent(v))}`);
  }
  return props;
}

function emitElement(el, scope, ctx, parentTag) {
  const tag = el.name;
  if (tag === 'helmet') { ctx.helmet.push(...el.children.filter((c) => c.name === 'style').map((c) => c.children.map((t) => t.data).join(''))); return null; }
  if (tag === 'script') return null;
  if (tag === 'sc-if') {
    const b = binding(el.attribs.value, scope);
    const inner = emitChildren(el.children, scope, ctx, parentTag);
    return `(${b.code}) ? (<>${wrap(inner)}</>) : null`;
  }
  if (tag === 'sc-for') {
    const b = binding(el.attribs.list, scope);
    const as = el.attribs.as;
    const idx = `__i${scope.length}`;
    const inner = emitChildren(el.children, [...scope, as], ctx, parentTag);
    return `((${b.code}) ?? []).map((${as}: any, ${idx}: number) => (<Fragment key={${idx}}>${wrap(inner)}</Fragment>))`;
  }
  if (tag === 'dc-import') {
    const name = el.attribs.name;
    if (HOISTED.has(name)) { if (name === 'Nav') ctx.navActive = el.attribs.active ?? 'home'; return null; }
    ctx.dcImports.push(name);
    ctx.imports.add(`import ${name} from './${name}';`);
    const props = Object.entries(el.attribs).filter(([k]) => k !== 'name' && !k.startsWith('hint-')).map(([k, v]) => {
      const b = binding(v, scope);
      return `${camel(k)}={${b ? b.code : js(v)}}`;
    });
    return `<${name} ${props.join(' ')} />`;
  }
  if (tag === 'x-import') {
    const comp = el.attribs['component-from-global-scope'].replace(/^KDC\./, '');
    if (!KDC.has(comp)) throw new Error(`Unknown KDC component ${comp}`);
    ctx.kdc.add(comp);
    const props = attrsToProps(el, scope, ctx, { component: true });
    const kids = emitChildren(el.children, scope, ctx, tag);
    return kids.length ? `<KDC.${comp} ${props.join(' ')}>${wrap(kids)}</KDC.${comp}>` : `<KDC.${comp} ${props.join(' ')} />`;
  }
  if (tag.includes('-')) throw new Error(`Unknown custom element <${tag}> in ${ctx.name}`);

  let jsxTag = tag;
  let props = attrsToProps(el, scope, ctx);
  if (tag === 'a') jsxTag = '__A';
  if (tag === 'form' && !ctx.stateful) {
    jsxTag = '__Form';
    ctx.usesForm = true;
    props = props.filter((p) => !p.startsWith('onSubmit'));
    props.push(`kind="enquiry"`);
  }
  if (tag === 'select') {
    const sel = el.children.find((c) => c.name === 'option' && 'selected' in c.attribs);
    if (sel && !('value' in el.attribs)) props.push(`defaultValue=${js(sel.attribs.value ?? sel.children.map((c) => c.data ?? '').join('').trim())}`);
  }
  if (tag === 'textarea') {
    const text = el.children.map((c) => c.data ?? '').join('');
    if (text.trim()) props.push(`defaultValue=${js(text)}`);
    return `<textarea ${props.join(' ')} />`;
  }
  if (tag === 'style') {
    const css = el.children.map((c) => c.data).join('');
    return `<style dangerouslySetInnerHTML={{ __html: ${js(css)} }} />`;
  }
  if (VOID.has(tag)) return `<${jsxTag} ${props.join(' ')} />`;
  const kids = emitChildren(el.children, scope, ctx, tag);
  return `<${jsxTag} ${props.join(' ')}>${wrap(kids)}</${jsxTag}>`;
}

/* ------------------------------------------------------------------ */
/* File-level                                                          */
function readDesign(file) {
  const html = fs.readFileSync(path.join(SRC, file), 'utf8');
  const name = file.replace('.dc.html', '');
  const g = (re) => { const m = html.match(re); return m ? decode(m[1]) : undefined; };
  const head = {
    title: g(/<title>([^<]*)<\/title>/),
    description: g(/<meta name="description" content="([^"]*)"/),
    robots: g(/<meta name="robots" content="([^"]*)"/),
    canonical: g(/<link rel="canonical" href="([^"]*)"/),
    ogImageAlt: g(/<meta property="og:image:alt" content="([^"]*)"/),
    jsonld: g(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/),
  };
  const script = html.match(/<script type="text\/x-dc" data-dc-script data-props='([^']*)'>([\s\S]*?)<\/script>/);
  const body = html.match(/<x-dc>([\s\S]*)<\/x-dc>/)[1];
  return { name, head, propsDef: script ? JSON.parse(script[1]) : {}, logic: script ? script[2] : 'class Component extends DCLogic { renderVals() { return {}; } }', body };
}
function decode(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

function compile(d) {
  const { text: bodyHtml } = applyPatches(d.name, 'html', d.body);
  const { text: logicSrc, imports: logicImports } = applyPatches(d.name, 'js', d.logic);
  const stateful = /constructor\s*\(|this\.setState/.test(logicSrc) || /\son(Click|Change|Input|Submit)="\{\{(?!noop)/.test(bodyHtml) || d.name === 'Booking';
  const ctx = new Ctx(d.name);
  ctx.stateful = stateful;
  const doc = parseDocument(bodyHtml, { lowerCaseAttributeNames: false, lowerCaseTags: true, recognizeSelfClosing: true, decodeEntities: true });
  const parts = emitChildren(doc.children, [], ctx, 'root');
  const css = ctx.helmet.join('\n').replace(/^\s*body\{margin:0\}\s*$/m, '').trim();

  const lines = [];
  lines.push('// AUTO-GENERATED by scripts/compile-design.mjs from design/' + d.name + '.dc.html. Do not edit.');
  lines.push('/* eslint-disable */');
  if (stateful) lines.push("'use client';");
  lines.push("import { Fragment } from 'react';");
  lines.push("import { __A, __t, __sx, __noop } from '../runtime';");
  lines.push("import * as KDC from '../kdc';");
  if (stateful) lines.push("import { useDC } from '../use-dc';");
  if (ctx.usesForm) lines.push("import { DCForm as __Form } from '../forms-client';");
  lines.push(...ctx.imports);
  lines.push(`import Logic from './logic/${d.name}.js';`);
  lines.push('');
  lines.push(`const CSS = ${js(css)};`);
  lines.push('');
  lines.push('export function Template({ v }: { v: any }) {');
  lines.push('  return (');
  lines.push(`    <>${css ? '<style dangerouslySetInnerHTML={{ __html: CSS }} />' : ''}${wrap(parts)}</>`);
  lines.push('  );');
  lines.push('}');
  lines.push('');
  if (stateful) {
    lines.push(`export default function ${d.name}(props: Record<string, unknown>) {`);
    lines.push('  const v = useDC(Logic, props);');
  } else {
    lines.push(`export default function ${d.name}(props: Record<string, unknown>) {`);
    lines.push('  const v = new (Logic as any)(props).renderVals();');
  }
  lines.push('  return <Template v={v} />;');
  lines.push('}');

  const logic = [
    '// AUTO-GENERATED by scripts/compile-design.mjs from design/' + d.name + '.dc.html. Do not edit.',
    '/* eslint-disable */',
    "import { DCLogic } from '../../dclogic';",
    ...logicImports,
    cleanJsStrings(logicSrc.trim()),
    'export default Component;',
    '',
  ].join('\n');

  return { tsx: lines.join('\n') + '\n', logic, stateful, navActive: ctx.navActive, dcImports: ctx.dcImports, bodyHtml };
}

/* ------------------------------------------------------------------ */
function routePathFor(name, head) {
  if (name in EXTRA_ROUTES) return EXTRA_ROUTES[name];
  if (head.canonical) return head.canonical.replace(PROD_DOMAIN, '') || '/';
  if (name.startsWith('Course')) {
    // Courses KDC does not teach have no canonical (noindex). Give them a stable URL.
    const slug = name.slice(6).replace(/([a-z])([A-Z])/g, '$1-$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2').toLowerCase();
    return `/padi-courses/${slug}/`;
  }
  return null;
}

function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, 'logic'), { recursive: true });
  const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.dc.html')).sort();
  const designs = files.map(readDesign).filter((d) => !SKIP.has(d.name));
  const compiled = {};
  for (const d of designs) {
    const c = compile(d);
    compiled[d.name] = c;
    fs.writeFileSync(path.join(OUT, `${d.name}.tsx`), c.tsx);
    fs.writeFileSync(path.join(OUT, 'logic', `${d.name}.js`), c.logic);
  }

  // Routes: a page is either a full template or a wrapper around one template with props.
  const routes = [];
  const fileToPath = {};
  for (const d of designs) {
    const p = routePathFor(d.name, d.head);
    if (!p) continue;
    fileToPath[d.name] = p;
  }
  for (const d of designs) {
    const p = fileToPath[d.name];
    if (!p) continue;
    const wrapper = d.body.replace(/<helmet>[\s\S]*?<\/helmet>/, '').trim().match(/^<dc-import name="(\w+)"([^>]*)><\/dc-import>$/);
    let template = d.name;
    let props = {};
    if (wrapper) {
      template = wrapper[1];
      props = Object.fromEntries([...wrapper[2].matchAll(/([\w-]+)="([^"]*)"/g)].filter(([, k]) => !k.startsWith('hint-')).map(([, k, v]) => [camel(k), v]));
    }
    // Template defaults (props with an enum default) make variant keys explicit for the CMS.
    const def = designs.find((x) => x.name === template).propsDef;
    for (const [k, spec] of Object.entries(def)) if (!k.startsWith('$') && spec && 'default' in spec && !(k in props)) props[k] = spec.default;
    if (template === 'Booking') props.sampleClient = false;
    const tc = compiled[template];
    const jsonld = d.head.jsonld ? JSON.parse(d.head.jsonld) : null;
    routes.push({
      path: p,
      file: d.name,
      template,
      props,
      client: tc.stateful,
      navActive: tc.navActive ?? compiled[d.name].navActive ?? 'home',
      title: d.head.title ?? 'Kalpitiya Diving Center',
      description: d.head.description ?? '',
      noindex: !d.head.robots || /noindex/.test(d.head.robots),
      ogImageAlt: d.head.ogImageAlt ?? null,
      jsonld,
    });
  }
  routes.sort((a, b) => a.path.localeCompare(b.path));
  const dupes = routes.map((r) => r.path).filter((p, i, a) => a.indexOf(p) !== i);
  if (dupes.length) throw new Error('Duplicate routes: ' + dupes.join(', '));

  const notFound = designs.find((d) => d.name === 'NotFound');
  fs.writeFileSync(path.join(OUT, 'routes.json'), JSON.stringify({ routes, notFound: { title: notFound.head.title, description: notFound.head.description } }, null, 1));

  fs.writeFileSync(path.join(OUT, 'links.json'), JSON.stringify(fileToPath, null, 1));

  // Registry used by the catch-all route (server side).
  const used = [...new Set(routes.map((r) => r.template).concat(['NotFound', 'Nav', 'Footer']))].sort();
  const reg = [
    '// AUTO-GENERATED by scripts/compile-design.mjs. Do not edit.',
    '/* eslint-disable */',
    "import type { ComponentType } from 'react';",
    ...used.map((n) => `import ${n}, { Template as ${n}T } from './${n}';\nimport ${n}L from './logic/${n}.js';`),
    '',
    'export type Entry = { Component: ComponentType<any>; Template: ComponentType<{ v: any }>; Logic: any; client: boolean };',
    'export const registry: Record<string, Entry> = {',
    ...used.map((n) => `  ${n}: { Component: ${n}, Template: ${n}T, Logic: ${n}L, client: ${compiled[n].stateful} },`),
    '};',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(OUT, 'registry.ts'), reg);

  console.log(`design:compile  ${designs.length} templates, ${routes.length} routes, ${designs.filter((d) => compiled[d.name].stateful).length} interactive`);
}

main();
