'use strict';

// Visual smoke test of the actual MGU22 emulator renderer, not a mock Recorder.
// Runs each app with native touch routing and with the HMI-owned software surface.
const assert = require('assert');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..');
const out = path.join(root, 'artifacts', 'material-visual');
fs.mkdirSync(out, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(fn, timeout, message) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
        if (await fn()) return;
        await sleep(100);
    }
    throw new Error('Timed out: ' + message);
}
async function run(app, software, browser) {
    const port = software ? 8079 : 8078;
    const args = [path.join(root, 'kit/tools/emu.js'), app, '--preview-only', '--port', String(port)];
    if (software) args.push('--no-touch');
    let emulatorOutput = '';\n    const child = spawn(process.execPath, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });\n    child.stdout.on('data', (d) => { emulatorOutput += d.toString(); });\n    child.stderr.on('data', (d) => { emulatorOutput += d.toString(); });
    const page = await browser.newPage({ viewport: { width: 2560, height: 1080 }, deviceScaleFactor: 1 });
    try {
        try {
            await waitFor(async () => {
                try {
                    if (!(await page.locator('#status').count())) {
                        await page.goto('http://127.0.0.1:' + port, { waitUntil: 'domcontentloaded', timeout: 5000 });
                    }
                    return await page.locator('#status').evaluate((e) => e.classList.contains('running'));
                } catch (e) { return false; }
            }, 180000, app + ' app running');
        } catch (error) {
            const status = await page.locator('#status').textContent().catch(() => 'status unavailable');
            process.stderr.write('Emulator status: ' + status + '\\n' + emulatorOutput + '\\n');
            throw error;
        }
        if (software) {
            await waitFor(async () => page.locator('#soft').evaluate((e) => !e.hidden && e.complete && e.naturalWidth > 0).catch(() => false), 30000, app + ' software frame');
        } else {
            await waitFor(async () => page.locator('#screen').evaluate((e) => {
                const gl = e.getContext('webgl2') || e.getContext('webgl');
                return !!gl && e.width === 1920 && e.height === 720;
            }).catch(() => false), 30000, app + ' GPU canvas');
        }
        await sleep(1200);
        const file = path.join(out, app + (software ? '-software.png' : '-gpu.png'));
        await page.locator('#stage').screenshot({ path: file, animations: 'disabled', timeout: 30000 });
        assert(fs.statSync(file).size > 10000, app + ' screenshot unexpectedly small');
        if (app === 'material_lab' && !software) {
            const stage = await page.locator('#stage').boundingBox();
            assert(stage, 'GPU stage bounds');
            await waitFor(async () => {
                const log = await page.locator('#log').textContent().catch(() => '');
                return /display: renderer placement \{/.test(log || '');
            }, 15000, 'actual display placement in emulator log');
            const logText = await page.locator('#log').textContent();
            const placement = /display: renderer placement (\{[^\n]+\})/.exec(logText || '');
            assert(placement, 'actual display placement is available in app log');
            const pl = JSON.parse(placement[1]);
            assert(pl && isFinite(pl.scale) && isFinite(pl.ox) && isFinite(pl.oy), 'valid renderer transform: ' + placement[1]);
            process.stdout.write('Material Lab touch transform: ' + JSON.stringify(pl) + '\n');
            await page.evaluate(() => {
                window.__stagePointerDown = 0;
                window.__touchMessages = [];
                document.querySelector('#stage').addEventListener('pointerdown', () => { window.__stagePointerDown++; }, true);
                const original = WebSocket.prototype.send;
                WebSocket.prototype.send = function (data) {
                    if (typeof data === 'string') {
                        try { const message = JSON.parse(data); if (message.t === 'touch') window.__touchMessages.push(message); } catch (e) {}
                    }
                    return original.call(this, data);
                };
            });
            const points = [
                [137, 141], [137, 275], [345, 275], [671, 275], [1184, 275],
            ];
            for (const p of points) {
                await page.mouse.click(stage.x + (pl.x + pl.ox + p[0] * pl.scale) * stage.width / 1920,
                    stage.y + (pl.y + pl.oy + p[1] * pl.scale) * stage.height / 720);
                await sleep(300);
            }
            const touchStats = await page.evaluate(() => ({ down: window.__stagePointerDown, messages: window.__touchMessages }));
            process.stdout.write('Material Lab pointer events: ' + touchStats.down + ', touch messages: ' + touchStats.messages.length + ', first: ' + JSON.stringify(touchStats.messages.slice(0, 2)) + '\\n');
            assert.strictEqual(touchStats.down, points.length, 'all component pointer downs reached the emulator page');
            assert(touchStats.messages.length >= points.length * 2, 'touch down/up messages reached the renderer');
            let interactionsObserved = true;
            try {
                await waitFor(async () => {
                    const log = await page.locator('#log').textContent().catch(() => '');
                    return ['button filled clicked', 'switch false', 'checkbox false', 'radio sport', 'segment live'].every((s) => log.indexOf(s) >= 0);
                }, 10000, 'all five Material components activated');
            } catch (e) { interactionsObserved = false; }
            const appLog = await page.locator('#log').textContent().catch(() => '');
            process.stdout.write('Material Lab app log:\\n' + appLog + '\\n');
            process.stdout.write('Material Lab picker visible: ' + await page.locator('#picker').evaluate((e) => !e.hidden) + '\\n');
            assert(interactionsObserved, 'all five Material components activated; see app log above');
            const interactive = path.join(out, 'material_lab-gpu-interactions.png');
            await page.locator('#stage').screenshot({ path: interactive, animations: 'disabled' });
            assert(fs.statSync(interactive).size > 10000, 'interactive screenshot unexpectedly small');
        }
        process.stdout.write('visual smoke OK: ' + app + (software ? ' / software surface' : ' / GPU renderer') + '\n');
    } finally {
        await page.close().catch(() => {});
        child.kill('SIGTERM');
        await sleep(300);
    }
}

(async () => {
    const browser = await chromium.launch({ headless: true, args: ['--enable-webgl', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
    try {
        await run('material_lab', false, browser);
        await run('material_lab', true, browser);
        await run('dtc_scanner', false, browser);
        await run('dtc_scanner', true, browser);
    } finally {
        await browser.close();
    }
})().catch((e) => { process.stderr.write((e.stack || e) + '\n'); process.exit(1); });
