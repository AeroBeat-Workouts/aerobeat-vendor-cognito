#!/usr/bin/env node
// Genuine official SDK startup only. No age/email submission, claim emulation,
// business-setting declaration, server secret, or provider-data mutation helper.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (!process.argv.includes('--run')) { console.error('Require --run for real Kai TEST SDK startup'); process.exit(2); }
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
  const page = await context.newPage();
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.origin === 'https://kai-api.test.k-id.com') proof.requests.push({ path: url.pathname, method: response.request().method(), status: response.status() });
  });
  page.on('requestfailed', request => {
    const url = new URL(request.url());
    if (url.origin === 'https://kai-api.test.k-id.com') proof.browserFailures.push({ path: url.pathname, failure: request.failure()?.errorText === 'net::ERR_FAILED' ? 'net::ERR_FAILED' : 'browser-network-failure' });
  });
  await page.goto(origin, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForFunction(() => window.qaState?.status === 'error' || document.querySelector('input,select') || window.qaUnexpectedClaim,
    null, { timeout: 20000 }).catch(() => {});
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
  const out = resolve(root, '.tmp/kai-sdk-startup.json');
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, `${JSON.stringify(proof, null, 2)}\n`, { mode: 0o600 });
  console.log(JSON.stringify(proof));
  if (proof.status.endsWith('failed')) process.exitCode = 1;
}
