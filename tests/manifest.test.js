'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const extDir = path.resolve(__dirname, '../extension');

test('manifest.json is valid MV3 and all referenced assets exist and parse cleanly', () => {
  const manifestPath = path.join(extDir, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  assert.equal(manifest.manifest_version, 3);
  assert.ok(manifest.action && manifest.action.default_popup);
  assert.ok(manifest.background && manifest.background.service_worker);
  assert.ok(Array.isArray(manifest.content_scripts) && manifest.content_scripts.length >= 1);

  const assetPaths = [
    ...Object.values(manifest.icons || {}),
    manifest.action.default_popup,
    manifest.background.service_worker,
  ];

  const popupDir = path.dirname(path.join(extDir, manifest.action.default_popup));
  const popupHtml = fs.readFileSync(path.join(extDir, manifest.action.default_popup), 'utf8');
  for (const match of popupHtml.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const ref = match[1];
    if (/^(?:https?:|data:|chrome:)/i.test(ref)) continue;
    const resolvedRel = path.relative(extDir, path.resolve(popupDir, ref));
    assetPaths.push(resolvedRel);
  }

  for (const cs of manifest.content_scripts) {
    assert.ok(Array.isArray(cs.matches) && cs.matches.some((m) => m.includes('youtube.com')));
    for (const jsFile of cs.js || []) {
      assetPaths.push(jsFile);
    }
  }

  for (const rel of assetPaths) {
    const fullPath = path.join(extDir, rel);
    assert.ok(fs.existsSync(fullPath), `Missing referenced file: ${rel}`);
    if (rel.endsWith('.js')) {
      const code = fs.readFileSync(fullPath, 'utf8');
      assert.doesNotThrow(() => new vm.Script(code, { filename: rel }));
    }
  }
});

test('_locales messages.json covers default_locale, all 5 languages, and every __MSG_*__ key in manifest.json', () => {
  const manifestRaw = fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw);

  assert.equal(manifest.default_locale, 'en');

  const msgMatches = [...manifestRaw.matchAll(/__MSG_([A-Za-z0-9_@]+)__/g)].map((m) => m[1]);
  assert.ok(msgMatches.length >= 1, 'Expected manifest.json to reference __MSG_*__ keys');

  const expectedLocales = ['en', 'vi', 'ja', 'ko', 'zh_CN'];
  for (const locale of expectedLocales) {
    const msgPath = path.join(extDir, '_locales', locale, 'messages.json');
    assert.ok(fs.existsSync(msgPath), `Missing _locales/${locale}/messages.json`);
    const messages = JSON.parse(fs.readFileSync(msgPath, 'utf8'));

    for (const key of msgMatches) {
      assert.ok(
        messages[key] && typeof messages[key].message === 'string' && messages[key].message.trim().length > 0,
        `Missing or empty message for "${key}" in _locales/${locale}/messages.json`
      );
    }
    if (locale === 'en') {
      assert.equal(
        messages.commandToggleDesc.message,
        'Open/close Frame-by-Frame Viewer'
      );
    }
  }
});
