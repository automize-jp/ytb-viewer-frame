'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I18n = require('../extension/src/core/i18n.js');

const extDir = path.resolve(__dirname, '../extension');

test('normalizeLanguageTag maps VI/EN/JP/KR/CN variants and rejects unsupported tags', () => {
  assert.equal(I18n.normalizeLanguageTag('vi'), 'vi');
  assert.equal(I18n.normalizeLanguageTag('vi-VN'), 'vi');
  assert.equal(I18n.normalizeLanguageTag('EN_us'), 'en');
  assert.equal(I18n.normalizeLanguageTag('ja-JP'), 'ja');
  assert.equal(I18n.normalizeLanguageTag('jp'), 'ja');
  assert.equal(I18n.normalizeLanguageTag('ko-KR'), 'ko');
  assert.equal(I18n.normalizeLanguageTag('kr'), 'ko');

  // All Chinese variants map to Simplified Chinese (zh-CN) per specification
  for (const zhTag of ['zh', 'cn', 'zh-CN', 'zh_CN', 'zh-SG', 'zh-Hans', 'zh-TW', 'zh-HK', 'zh-Hant']) {
    assert.equal(I18n.normalizeLanguageTag(zhTag), 'zh-CN', `Expected ${zhTag} -> zh-CN`);
  }

  for (const unsupported of ['fr', 'de-DE', 'es', '', '   ', null, undefined]) {
    assert.equal(I18n.normalizeLanguageTag(unsupported), null);
  }
});

test('detectBrowserLanguage defaults to browser language and falls back to EN', () => {
  assert.equal(I18n.detectBrowserLanguage({ uiLanguage: 'vi-VN' }), 'vi');
  assert.equal(I18n.detectBrowserLanguage({ uiLanguage: 'ja' }), 'ja');
  assert.equal(I18n.detectBrowserLanguage({ uiLanguage: 'ko-KR' }), 'ko');
  assert.equal(I18n.detectBrowserLanguage({ uiLanguage: 'zh-TW' }), 'zh-CN');
  assert.equal(I18n.detectBrowserLanguage({ uiLanguage: 'en-GB' }), 'en');

  assert.equal(
    I18n.detectBrowserLanguage({ uiLanguage: 'fr-FR', navigatorLanguages: ['fr-FR', 'de'] }),
    'en'
  );
  assert.equal(
    I18n.detectBrowserLanguage({ uiLanguage: 'fr-FR', navigatorLanguages: ['fr-FR', 'ja-JP'] }),
    'ja'
  );
  assert.equal(I18n.detectBrowserLanguage({}), 'en');
});

test('resolveLanguage respects auto vs explicit user preference', () => {
  const env = { uiLanguage: 'ja-JP' };
  assert.equal(I18n.resolveLanguage('auto', env), 'ja');
  assert.equal(I18n.resolveLanguage('', env), 'ja');
  assert.equal(I18n.resolveLanguage('vi', env), 'vi');
  assert.equal(I18n.resolveLanguage('ko', env), 'ko');
  assert.equal(I18n.resolveLanguage('zh-CN', env), 'zh-CN');
  assert.equal(I18n.resolveLanguage('invalid-tag', env), 'ja');
});

test('all 5 supported languages have identical key sets, non-empty strings, and matching placeholders', () => {
  const langs = I18n.SUPPORTED_LANGUAGES;
  assert.deepEqual(langs, ['vi', 'en', 'ja', 'ko', 'zh-CN']);

  const allKeys = new Set();
  for (const lang of langs) {
    Object.keys(I18n.MESSAGES[lang]).forEach((k) => allKeys.add(k));
  }

  const getPlaceholders = (str) =>
    [...str.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

  for (const key of allKeys) {
    const expectedPlaceholders = getPlaceholders(I18n.MESSAGES.en[key] || '');
    for (const lang of langs) {
      const val = I18n.MESSAGES[lang][key];
      assert.equal(typeof val, 'string', `Missing key "${key}" in language "${lang}"`);
      assert.ok(val.length > 0 || key === 'popup.emptyBefore', `Empty string for "${key}" in "${lang}"`);
      assert.deepEqual(
        getPlaceholders(val),
        expectedPlaceholders,
        `Mismatched placeholders for "${key}" in "${lang}"`
      );
    }
  }
});

test('createI18n handles interpolation, switching, language options, and onChange notifications', () => {
  const instance = I18n.createI18n('auto', { uiLanguage: 'vi-VN' });
  assert.equal(instance.getLanguage(), 'vi');
  assert.equal(instance.getLanguagePref(), 'auto');
  assert.equal(instance.t('banner.savedPng', { filename: 'frame.png' }), 'Đã lưu frame.png');
  assert.equal(instance.t('unknown.key'), 'unknown.key');

  const events = [];
  const unsubscribe = instance.onChange((lang, pref) => events.push({ lang, pref }));

  instance.setLanguagePref('ja');
  assert.equal(instance.getLanguage(), 'ja');
  assert.equal(instance.getLanguagePref(), 'ja');
  assert.equal(instance.t('banner.savedPng', { filename: 'frame.png' }), 'frame.png を保存しました');
  assert.equal(instance.getLanguageOptions()[0].label, I18n.MESSAGES.ja['lang.auto']);

  // Setting same pref again should not fire duplicate change
  instance.setLanguagePref('ja');
  assert.equal(events.length, 1);
  assert.deepEqual(events[0], { lang: 'ja', pref: 'ja' });

  unsubscribe();
  instance.setLanguagePref('ko');
  assert.equal(events.length, 1);
});

test('every data-i18n* attribute in popup.html and viewerUI.js exists in MESSAGES', () => {
  const popupHtml = fs.readFileSync(path.join(extDir, 'src/popup/popup.html'), 'utf8');
  const viewerUiJs = fs.readFileSync(path.join(extDir, 'src/content/viewerUI.js'), 'utf8');

  const extractKeys = (text) =>
    [...text.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)].map((m) => m[1]);

  const keys = new Set([...extractKeys(popupHtml), ...extractKeys(viewerUiJs)]);
  assert.ok(keys.size >= 30, 'Expected UI templates to declare data-i18n* keys');

  for (const key of keys) {
    for (const lang of I18n.SUPPORTED_LANGUAGES) {
      assert.ok(
        Object.prototype.hasOwnProperty.call(I18n.MESSAGES[lang], key),
        `UI key "${key}" missing in MESSAGES["${lang}"]`
      );
    }
  }
});
