'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ShortcutConfig = require('../extension/src/core/shortcutConfig.js');

const extDir = path.resolve(__dirname, '../extension');
const shortcutConfigCode = fs.readFileSync(path.join(extDir, 'src/core/shortcutConfig.js'), 'utf8');
const backgroundCode = fs.readFileSync(path.join(extDir, 'src/background.js'), 'utf8');

test('parseShortcut normalizes Windows/Linux and macOS glyph/word formats and rejects modifierless keys', () => {
  assert.equal(ShortcutConfig.serializeShortcut('Alt+Shift+F'), 'Alt+Shift+F');
  assert.equal(ShortcutConfig.serializeShortcut('Option+Shift+F'), 'Alt+Shift+F');
  assert.equal(ShortcutConfig.serializeShortcut('⌥⇧F'), 'Alt+Shift+F');
  assert.equal(ShortcutConfig.serializeShortcut('⌘⇧K'), 'Shift+Meta+K');
  assert.equal(ShortcutConfig.serializeShortcut('Command+Shift+K'), 'Shift+Meta+K');
  assert.equal(ShortcutConfig.serializeShortcut('MacCtrl+Alt+Period'), 'Ctrl+Alt+Period');
  assert.equal(ShortcutConfig.serializeShortcut('⌃⌥.'), 'Ctrl+Alt+Period');

  // Negative controls: bare keys or Shift-only must be rejected so single-key YouTube shortcuts stay safe
  assert.equal(ShortcutConfig.parseShortcut('F'), null);
  assert.equal(ShortcutConfig.parseShortcut('Shift+F'), null);
  assert.equal(ShortcutConfig.parseShortcut(''), null);
});

test('fromKeyboardEvent resolves macOS Option dead-key via event.code and enforces modifier requirement', () => {
  // On macOS, Option+Shift+F produces event.key = "Ï" while event.code = "KeyF"
  const macChord = ShortcutConfig.fromKeyboardEvent({
    key: 'Ï',
    code: 'KeyF',
    altKey: true,
    shiftKey: true,
    ctrlKey: false,
    metaKey: false,
  });
  assert.deepEqual(macChord.status, 'valid');
  assert.equal(macChord.shortcut, 'Alt+Shift+F');

  assert.deepEqual(
    ShortcutConfig.extractModifierPreview(
      { altKey: true, shiftKey: true, ctrlKey: false, metaKey: false },
      { platform: 'MacIntel' }
    ),
    ['⌥', '⇧', '…']
  );
  assert.deepEqual(
    ShortcutConfig.extractModifierPreview(
      { altKey: true, shiftKey: true, ctrlKey: false, metaKey: false },
      { platform: 'Win32' }
    ),
    ['Alt', 'Shift', '…']
  );

  assert.equal(
    ShortcutConfig.fromKeyboardEvent({ key: 'Escape', code: 'Escape' }).status,
    'cancel'
  );
  assert.equal(
    ShortcutConfig.fromKeyboardEvent({ key: 'Shift', code: 'ShiftLeft', shiftKey: true }).status,
    'modifier-only'
  );
  assert.equal(
    ShortcutConfig.fromKeyboardEvent({
      key: 'f',
      code: 'KeyF',
      ctrlKey: false,
      altKey: false,
      shiftKey: false,
      metaKey: false,
    }).status,
    'need-modifier'
  );
});

test('matchesKeyboardEvent enforces exact Shift/Alt/Ctrl/Meta state (regression for Alt+F vs Alt+Shift+F)', () => {
  const altFEvent = {
    code: 'KeyF',
    key: 'f',
    altKey: true,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
  };
  const altShiftFEvent = {
    code: 'KeyF',
    key: 'Ï',
    altKey: true,
    shiftKey: true,
    ctrlKey: false,
    metaKey: false,
  };

  assert.equal(ShortcutConfig.matchesKeyboardEvent(altShiftFEvent, 'Alt+Shift+F'), true);
  assert.equal(ShortcutConfig.matchesKeyboardEvent(altFEvent, 'Alt+Shift+F'), false);
  assert.equal(ShortcutConfig.matchesKeyboardEvent(altFEvent, 'Alt+F'), true);
  assert.equal(ShortcutConfig.matchesKeyboardEvent(altShiftFEvent, 'Alt+F'), false);
});

test('formatShortcutParts and formatShortcutText render OS-appropriate keycaps', () => {
  assert.deepEqual(ShortcutConfig.formatShortcutParts('Alt+Shift+F', { isMac: true }), [
    '⌥',
    '⇧',
    'F',
  ]);
  assert.equal(ShortcutConfig.formatShortcutText('Alt+Shift+F', { isMac: true }), '⌥⇧F');

  assert.deepEqual(ShortcutConfig.formatShortcutParts('Alt+Shift+F', { isMac: false }), [
    'Alt',
    'Shift',
    'F',
  ]);
  assert.equal(
    ShortcutConfig.formatShortcutText('Alt+Shift+F', { isMac: false }),
    'Alt+Shift+F'
  );

  assert.deepEqual(ShortcutConfig.formatShortcutParts('Ctrl+Shift+Meta+K', { isMac: true }), [
    '⌃',
    '⇧',
    '⌘',
    'K',
  ]);
});

test('background.js syncs browser command changes and preserves saved shortcut when Comet clears command on F5', async () => {
  let browserShortcut = '⌘⇧K';
  const storage = {};
  let onMessageHandler = null;

  const chrome = {
    commands: {
      async getAll() {
        return [{ name: 'toggle-frame-viewer', shortcut: browserShortcut }];
      },
      onCommand: { addListener() {} },
    },
    storage: {
      local: {
        async get(defaults) {
          return { ...defaults, ...storage };
        },
        async set(patch) {
          Object.assign(storage, patch);
        },
      },
    },
    runtime: {
      onInstalled: { addListener() {} },
      onMessage: {
        addListener(fn) {
          onMessageHandler = fn;
        },
      },
    },
    tabs: {
      onActivated: { addListener() {} },
      async query() {
        return [];
      },
      async sendMessage() {},
    },
  };

  const ctx = vm.createContext({ chrome });
  ctx.globalThis = ctx;
  vm.runInContext(shortcutConfigCode, ctx, { filename: 'shortcutConfig.js' });
  vm.runInContext(backgroundCode, ctx, { filename: 'background.js' });
  await new Promise((r) => setImmediate(r));

  // Initial sync adopts ⌘⇧K from browser commands
  assert.equal(storage.toggleShortcut, 'Shift+Meta+K');

  // User sets Alt+Shift+F via Popup recorder, and Comet wipes browser command to "" on F5
  storage.toggleShortcut = 'Alt+Shift+F';
  browserShortcut = '';

  const afterF5 = await new Promise((resolve) => {
    onMessageHandler({ type: 'YTFB_SYNC_SHORTCUT' }, {}, resolve);
  });
  assert.equal(afterF5.shortcut, 'Alt+Shift+F');
  assert.equal(storage.toggleShortcut, 'Alt+Shift+F');

  // Later, user explicitly sets Ctrl+Shift+X in browser shortcuts page -> synced cleanly
  browserShortcut = 'Ctrl+Shift+X';
  const afterReassign = await new Promise((resolve) => {
    onMessageHandler({ type: 'YTFB_SYNC_SHORTCUT' }, {}, resolve);
  });
  assert.equal(afterReassign.shortcut, 'Ctrl+Shift+X');
  assert.equal(storage.toggleShortcut, 'Ctrl+Shift+X');
});
