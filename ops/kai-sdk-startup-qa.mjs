#!/usr/bin/env node
// Genuine official SDK startup only. No age/email submission, claim emulation,
// business-setting declaration, server secret, or provider-data mutation helper.
// --run --diagnostic stops after the first SDK HTTP response, writes a separate
// exclusive receipt, and retains only a symbolic code/fixed-vocabulary reason.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (!process.argv.includes('--run')) { console.error('Require --run for real Kai TEST SDK startup'); process.exit(2); }
const diagnostic = process.argv.includes('--diagnostic');
const outAt = process.argv.indexOf('--out');
if (outAt >= 0 && !process.argv[outAt + 1]) { console.error('Require --out filename'); process.exit(2); }
const root = fileURLToPath(new URL('../', import.meta.url));
const harness = resolve(root, '.tmp/kai-sdk-harness');
const tools = createRequire(resolve(root, '../aerobeat-web-assembly/package.json'));
const buildTools = createRequire(resolve(root, '../aerobeat-vendor-aws/package.json'));
const { chromium } = tools('playwright');
const { build } = buildTools('esbuild');
const origin = 'http://localhost:3000';
const fapi = 'https://kai-api.test.k-id.com/fapi/v1';
// Public TEST input explicitly supplied by C4; never substitute KID_SECRET_KEY.
const publishableKey = 'kgp_test_cu6y6vglppaaafejiq4esxaf6cmzzjd2idaqgaci74gb4n2feg3ocbuidyaw77a';
const proof = { run: `kai-sdk-startup-${Date.now()}`, sdk: '@k-id/core-react@1.0.0', origin,
  fapi, publicTestKeySupplied: true, serverSecretLoaded: false, requests: [],
  browserFailures: [], status: 'running', screenshots: 'N/A: startup boundary, no visual acceptance claimed' };
const entry = `
import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { KidCoreProvider, KidSessionProvider, KidAgeGate, useKidAgeGate } from '@k-id/core-react';
function State() {
 const s = useKidAgeGate();
 useEffect(() => { window.qaState = { status: s.status, requirementsAvailable: Boolean(s.requirements),
 errorCode: s.error?.code ?? null, errorStatus: s.error?.status ?? null }; }, [s]);
 return React.createElement(KidAgeGate);
}
createRoot(document.getElementById('root')).render(React.createElement(KidCoreProvider,
 { publishableKey: ${JSON.stringify(publishableKey)}, baseUrl: ${JSON.stringify(fapi)} },
 React.createElement(KidSessionProvider, { jurisdiction: 'US',
 onClaim: () => { window.qaUnexpectedClaim = true; },
 onChallenge: () => { window.qaUnexpectedChallenge = true; },
 onSession: () => { window.qaUnexpectedSession = true; }
 }, React.createElement(State))));
`;
// Structured bodies remain in RAM. Only symbolic codes and fixed, nonsecret
// summaries leave this function; never retain arbitrary messages/opaque values.
async function safeDiagnostic(response) {
  const result = { path: new URL(response.url()).pathname, status: response.status(), body: 'unreadable' };
  try {
    const data = await response.json();
    result.body = 'structured-json';
    const code = data?.code ?? data?.error?.code ?? (typeof data?.error === 'string' ? data.error : undefined);
    const known = new Set(['UNAUTHORIZED', 'FORBIDDEN', 'Forbidden', 'Unauthorized', 'AccessDenied', 'ForbiddenException', 'AccessDeniedException', 'MissingAuthenticationTokenException']);
    if (typeof code === 'string' && (known.has(code) || (/^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/.test(code) && code.length <= 48 && !/[A-Z0-9]{20}/.test(code)))) result.code = code;
    const message = [code, data?.message, data?.reason, data?.error?.message, typeof data?.error === 'string' ? data.error : null]
      .filter(value => typeof value === 'string').join(' ').replaceAll('_', ' ');
    const reasons = [
      [/origin.{0,200}(not allowed|not permitted|denied|invalid|allowlist|whitelist)/i, 'Origin is not permitted.'],
      [/missing authentication token/i, 'Missing Authentication Token.'],
      [/(key.{0,80}(inactive|disabled|revoked))|((inactive|disabled|revoked).{0,80}key)/i, 'Key is inactive, disabled or revoked.'],
      [/(invalid|unrecognized|unknown).{0,40}(api.?key|publishable.?key)|key.{0,40}(invalid|unrecognized|unknown)/i, 'API/publishable key rejected.'],
      [/product.{0,80}(inactive|disabled|not configured)/i, 'Product is inactive or not configured.'],
      [/(signature|dpop|proof).{0,80}(invalid|missing|failed|mismatch)|invalid.{0,40}(signature|dpop|proof)/i, 'Request proof/signature rejected.'],
      [/unauthorized|not authorized/i, 'Unauthorized request.'],
      [/access.?denied|forbidden/i, 'Access denied/forbidden.'],
    ];
    result.reason = reasons.find(([pattern]) => pattern.test(message))?.[1] ?? 'No recognized safe reason; arbitrary body omitted.';
  } catch { /* No raw body, headers, key, stack or transport cause. */ }
  return result;
}
let server, browser;
try {
  const bundle = await build({ stdin: { contents: entry, resolveDir: harness, loader: 'jsx' },
    bundle: true, write: false, format: 'iife', platform: 'browser', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent' });
  server = createServer((request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    if (request.url === '/sdk.js') { response.setHeader('Content-Type', 'text/javascript'); response.end(bundle.outputFiles[0].text); }
    else if (request.url === '/') { response.setHeader('Content-Type', 'text/html'); response.end('<!doctype html><div id="root"></div><script src="/sdk.js"></script>'); }
    else { response.writeHead(404); response.end(); }
  });
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(3000, '127.0.0.1', ok); });
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  await context.addInitScript(() => {
    const nativeFetch = window.fetch.bind(window);
    window.fetch = (input, init = {}) => nativeFetch(input, { ...init, redirect: 'error', cache: 'no-store' });
  });
  let firstResponseSeen = false, finishDiagnostic;
  const diagnosticDone = new Promise(ok => { finishDiagnostic = ok; });
  if (diagnostic) proof.diagnosticOnly = true;
  // Initial SDK requests are unchanged. Diagnostics stop on first response;
  // ordinary startup stops on first error and never retries a refusal.
  await context.route('https://kai-api.test.k-id.com/**', route => firstResponseSeen ? route.abort() : route.continue());
  const page = await context.newPage();
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.origin !== 'https://kai-api.test.k-id.com') return;
    proof.requests.push({ path: url.pathname, method: response.request().method(), status: response.status() });
    if (!firstResponseSeen && (diagnostic || response.status() >= 400)) {
      firstResponseSeen = true;
      safeDiagnostic(response).then(value => { proof.firstResponse = value; finishDiagnostic(); });
    }
  });
  page.on('requestfailed', request => {
    const url = new URL(request.url());
    if (url.origin === 'https://kai-api.test.k-id.com') proof.browserFailures.push({ path: url.pathname,
      failure: firstResponseSeen ? 'intentional-stop-after-response' : request.failure()?.errorText === 'net::ERR_FAILED' ? 'net::ERR_FAILED' : 'browser-network-failure' });
  });
  await page.goto(origin, { waitUntil: diagnostic ? 'domcontentloaded' : 'networkidle', timeout: 30000 });
  if (diagnostic) {
    await Promise.race([diagnosticDone, new Promise(ok => { const timer = setTimeout(ok, 20000); timer.unref(); })]);
    proof.firstResponse ??= { body: 'unavailable-within-bound' };
  } else {
    await page.waitForFunction(() => window.qaState?.status === 'error' || document.querySelector('input,select') || window.qaUnexpectedClaim,
      null, { timeout: 20000 }).catch(() => {});
  }
  proof.sdkState = await page.evaluate(() => window.qaState ?? null);
  proof.callbacks = await page.evaluate(() => ({ claim: Boolean(window.qaUnexpectedClaim), challenge: Boolean(window.qaUnexpectedChallenge), session: Boolean(window.qaUnexpectedSession) }));
  proof.inputCount = await page.locator('input,select').count();
  proof.status = proof.requests.some(r => r.status >= 400) || proof.sdkState?.status === 'error' || proof.browserFailures.length ? 'startup-failed' : 'startup-only';
  proof.lifecycleAccepted = false;
  proof.personalInputsSubmitted = false;
} catch (error) {
  proof.status = 'harness-failed';
  proof.errorName = /^[A-Za-z][A-Za-z0-9]{0,63}$/.test(error?.name ?? '') ? error.name : 'operation_failed';
} finally {
  await browser?.close();
  if (server?.listening) await new Promise(ok => server.close(ok));
  proof.finishedAt = new Date().toISOString();
  const out = resolve(root, outAt >= 0 ? process.argv[outAt + 1] : diagnostic ? '.tmp/kai-sdk-403-diagnostic.json' : '.tmp/kai-sdk-startup.json');
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, `${JSON.stringify(proof, null, 2)}\n`, { mode: 0o600, ...(diagnostic || outAt >= 0 ? { flag: 'wx' } : {}) });
  console.log(JSON.stringify(proof));
  if (proof.status.endsWith('failed')) process.exitCode = 1;
}
