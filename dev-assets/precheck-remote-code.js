#!/usr/bin/env node
/**
 * precheck-remote-code.js
 *
 * Pre-submission scanner for Chrome Web Store "Remotely Hosted Code" (MV3)
 * and a handful of other common automated-rejection triggers.
 *
 * Run before every submission from the extension's root folder:
 *   node precheck-remote-code.js
 *
 * Exit code 0  = no findings, safe to zip and upload.
 * Exit code 1  = findings printed below need review before you submit.
 *
 * This is a static-analysis heuristic, not a guarantee. It mirrors the
 * checks used to find and fix the Logger Helper 1.4.3 rejection (a CDN
 * script injection buried in a bundled copy of jsPDF), plus the other
 * common ways extensions accidentally pull in remote code.
 */

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const SKIP_DIRS = new Set(['.git', 'node_modules', 'store-screenshots', 'favicon']);
const CODE_EXTS = new Set(['.js', '.html', '.css']);

// Domains that are always fine to see referenced in comments/XML namespaces/
// license headers -- these produce huge amounts of noise in minified vendor
// libraries and are not executable-code loads. (Originally verified against
// the vendored jspdf/pdf.js/xlsx builds, which have since moved out to the
// standalone tool repos; kept in case vendor libraries return.)
const NAMESPACE_NOISE = [
  /w3\.org/i,
  /schemas\.openxmlformats\.org/i,
  /schemas\.microsoft\.com/i,
  /sheetjs\.(com|openxmlformats\.org)/i,
  /purl\.(org|oclc\.org)/i,
  /docs\.oasis-open\.org/i,
  /opensource\.org\/licenses/i,
  /openoffice\.org/i,
  /ns\.adobe\.com/i,
  /xfa\.org/i,
  /apache\.org\/licenses/i,
  /github\.com/i, // author/repo attribution in license headers
  /webpjs\.appspot\.com/i, // credit line in jsPDF's bundled WebP decoder
  /jspdf\.default\.namespaceuri/i, // jsPDF's own placeholder XML namespace
  /myersdaily\.org|phpied\.com|fpdf\.org|cs\.cmu\.edu/i, // jsPDF license credits
  /yworks\.com/i, // yWorks GmbH credit line in jsPDF license header
];

// Project-specific strings that are known business config, not code loading.
// Keep this list current by hand -- do NOT widen the regexes above for
// project domains, or a genuinely new remote-code reference could hide here.
const PROJECT_ALLOWLIST = [
  'https://www.iban-rechner.de/iban_validieren.html',
  'https://example.com',
  'https://...',
];

let findings = [];

function isNoise(str) {
  if (NAMESPACE_NOISE.some((re) => re.test(str))) return true;
  if (PROJECT_ALLOWLIST.some((s) => str.indexOf(s) === 0)) return true;
  if (!/[a-z0-9-]+\.[a-z]{2,}/i.test(str)) return true;
  return false;
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name));
      continue;
    }
    if (entry.name === 'precheck-remote-code.js') continue; // don't scan this scanner itself
    const ext = path.extname(entry.name);
    if (CODE_EXTS.has(ext)) scanFile(path.join(dir, entry.name));
  }
}

function context(data, index, span) {
  span = span || 120;
  const start = Math.max(0, index - span);
  const end = Math.min(data.length, index + span);
  return data.slice(start, end).replace(/\s+/g, ' ').trim();
}

function report(file, kind, snippet) {
  findings.push({ file: path.relative(ROOT, file), kind: kind, snippet: snippet });
}

function scanFile(file) {
  const data = fs.readFileSync(file, 'utf-8');
  const ext = path.extname(file);

  if (ext === '.html') {
    const tagRe = /<(script|iframe|object|embed)\b[^>]*\b(src|data)=["']([^"']+)["']/gi;
    let m;
    while ((m = tagRe.exec(data))) {
      const url = m[3];
      if (/^(https?:)?\/\//i.test(url)) {
        report(file, 'remote <' + m[1] + '> ' + m[2], context(data, m.index));
      }
    }
  }

  if (ext === '.css') {
    const cssRe = /(@import\s+["']?|url\()\s*["']?(https?:)?\/\/[^"')]+/gi;
    let m;
    while ((m = cssRe.exec(data))) {
      report(file, 'remote CSS @import/url()', context(data, m.index));
    }
  }

  if (ext === '.js') {
    const scriptTagRe = /createElement\(\s*["']script["']\s*\)/g;
    let m;
    while ((m = scriptTagRe.exec(data))) {
      const windowSlice = data.slice(m.index, m.index + 400);
      const srcMatch = windowSlice.match(/\.src\s*=\s*["']?(https?:\/\/[^"';)]+)/);
      if (srcMatch && !isNoise(srcMatch[1])) {
        report(file, 'createElement("script") + remote .src', context(data, m.index));
      } else if (srcMatch === null && /\.src\s*=\s*[a-zA-Z_$]/.test(windowSlice)) {
        report(file, 'createElement("script") + variable .src (verify source is local)', context(data, m.index));
      }
    }

    const importScriptsRe = /importScripts\(\s*["']?(https?:\/\/[^"');]+)/g;
    while ((m = importScriptsRe.exec(data))) {
      if (!isNoise(m[1])) report(file, 'importScripts(remote URL)', context(data, m.index));
    }

    const workerRe = /new\s+Worker\(\s*["'](https?:\/\/[^"']+)["']/g;
    while ((m = workerRe.exec(data))) {
      report(file, 'new Worker(remote URL)', context(data, m.index));
    }

    const evalRe = /\beval\(/g;
    while ((m = evalRe.exec(data))) {
      report(file, 'eval() present (manual review)', context(data, m.index));
    }
    const newFuncRe = /new\s+Function\(/g;
    while ((m = newFuncRe.exec(data))) {
      report(file, 'new Function() present (manual review)', context(data, m.index));
    }

    const dynImportRe = /[^.\w]import\s*\(\s*["'][^"']/g;
    while ((m = dynImportRe.exec(data))) {
      report(file, 'dynamic import() present (manual review)', context(data, m.index));
    }

    const wasmRe = /instantiateStreaming\(\s*fetch\(\s*["'](https?:\/\/[^"']+)/g;
    while ((m = wasmRe.exec(data))) {
      report(file, 'WebAssembly.instantiateStreaming(fetch(remote))', context(data, m.index));
    }

    const urlRe = /https?:\/\/[^\s"'`)>]+/g;
    while ((m = urlRe.exec(data))) {
      if (!isNoise(m[0])) report(file, 'bare URL reference (confirm not code-loading)', context(data, m.index));
    }
  }
}

function scanManifest() {
  const manifestPath = path.join(ROOT, 'manifest.json');
  if (!fs.existsSync(manifestPath)) return;
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

  if (manifest.manifest_version !== 3) {
    report(manifestPath, 'not Manifest V3', 'manifest_version: ' + manifest.manifest_version);
  }
  if (manifest.update_url) {
    report(manifestPath, 'update_url present (not allowed for CWS-hosted items)', manifest.update_url);
  }
  const csp = manifest.content_security_policy;
  if (csp) {
    const cspStr = JSON.stringify(csp);
    if (/unsafe-eval/.test(cspStr)) report(manifestPath, "CSP allows 'unsafe-eval'", cspStr);
    if (/https?:\/\//.test(cspStr)) report(manifestPath, 'CSP allows a remote script-src host', cspStr);
  }
  console.log('Manifest: version ' + manifest.version + ', permissions: [' + (manifest.permissions || []).join(', ') + ']' + (manifest.host_permissions ? ', host_permissions: [' + manifest.host_permissions.join(', ') + ']' : ''));
}

console.log('Scanning ' + ROOT + ' ...\n');
scanManifest();
walk(ROOT);

if (findings.length === 0) {
  console.log('\nNo remote-code-loading patterns or other flagged constructs found.');
  process.exit(0);
} else {
  console.log('\n' + findings.length + ' item(s) to review:\n');
  for (const f of findings) {
    console.log('[' + f.kind + ']  ' + f.file);
    console.log('   ...' + f.snippet + '...\n');
  }
  console.log('Review each item above. Bare-URL and variable-.src findings are often');
  console.log('false positives (license headers, XML namespaces, local paths) -- confirm');
  console.log('by eye, same as was done to find the jsPDF pdfobjectnewwindow CDN reference.');
  process.exit(1);
}
