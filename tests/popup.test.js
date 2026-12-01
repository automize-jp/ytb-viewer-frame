'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const extDir = path.resolve(__dirname, '../extension');
const i18nCode = fs.readFileSync(path.join(extDir, 'src/core/i18n.js'), 'utf8');
const shortcutConfigCode = fs.readFileSync(path.join(extDir, 'src/core/shortcutConfig.js'), 'utf8');
const frameMathCode = fs.readFileSync(path.join(extDir, 'src/core/frameMath.js'), 'utf8');
const popupJsCode = fs.readFileSync(path.join(extDir, 'src/popup/popup.js'), 'utf8');
const popupHtmlRaw = fs.readFileSync(path.join(extDir, 'src/popup/popup.html'), 'utf8');

const VOID_TAGS = new Set(['meta', 'link', 'input', 'br', 'hr', 'img']);

function createClassList(el) {
  const getSet = () =>
    new Set(
      String(el.getAttribute('class') || '')
        .split(/\s+/)
        .filter(Boolean)
    );
  const sync = (set) => {
    el.setAttribute('class', [...set].join(' '));
  };

  return {
    add(...tokens) {
      const s = getSet();
      tokens.forEach((t) => t && s.add(t));
      sync(s);
    },
    remove(...tokens) {
      const s = getSet();
      tokens.forEach((t) => s.delete(t));
      sync(s);
    },
    contains(token) {
      return getSet().has(token);
    },
    toggle(token, force) {
      const s = getSet();
      const shouldAdd = force === undefined ? !s.has(token) : Boolean(force);
      if (shouldAdd) s.add(token);
      else s.delete(token);
      sync(s);
      return shouldAdd;
    },
  };
}

function createElement(tagName, attrs = {}) {
  const attributes = new Map();
  const listeners = new Map();
  const dataset = {};

  const el = {
    tagName: tagName.toUpperCase(),
    parentElement: null,
    children: [],
    value: '',
    checked: false,
    disabled: false,
    title: '',
    placeholder: '',
    lang: '',
    dataset,
    _text: '',

    get id() {
      return attributes.get('id') || '';
    },
    set id(v) {
      attributes.set('id', String(v));
    },

    get className() {
      return attributes.get('class') || '';
    },
    set className(v) {
      attributes.set('class', String(v));
    },

    get textContent() {
      if (this.children.length === 0) return this._text;
      return this._text + this.children.map((c) => c.textContent).join('');
    },
    set textContent(v) {
      this.children = [];
      this._text = String(v ?? '');
    },

    get innerHTML() {
      return this.textContent;
    },
    set innerHTML(v) {
      this.children = [];
      this._text = String(v ?? '');
    },

    getAttribute(name) {
      return attributes.has(name) ? attributes.get(name) : null;
    },
    hasAttribute(name) {
      return attributes.has(name);
    },
    setAttribute(name, val) {
      const str = String(val);
      attributes.set(name, str);
      if (name === 'value') this.value = str;
      if (name === 'title') this.title = str;
      if (name === 'placeholder') this.placeholder = str;
      if (name === 'lang') this.lang = str;
      if (name.startsWith('data-')) {
        const camel = name
          .slice(5)
          .replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        dataset[camel] = str;
      }
    },
    removeAttribute(name) {
      attributes.delete(name);
      if (name === 'title') this.title = '';
    },

    appendChild(child) {
      child.parentElement = this;
      this.children.push(child);
      if (this.tagName === 'SELECT' && !this.value && child.tagName === 'OPTION') {
        this.value = child.value;
      }
      return child;
    },

    contains(target) {
      let cur = target;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parentElement;
      }
      return false;
    },

    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(handler);
    },

    async trigger(type) {
      const list = listeners.get(type) || [];
      for (const fn of list) {
        await fn({ type, target: this, preventDefault() {}, stopPropagation() {} });
      }
      await flushMicrotasks();
    },
  };

  el.classList = createClassList(el);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

function parsePopupDocument(html) {
  const root = createElement('document');
  let htmlEl = null;
  const stack = [root];

  const tokenRegex = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9-]+)\s*>|<([a-zA-Z0-9-]+)([^>]*)>|([^<]+)/g;
  let match;
  while ((match = tokenRegex.exec(html)) !== null) {
    if (match[0].startsWith('<!--')) continue;

    if (match[1]) {
      const closing = match[1].toUpperCase();
      while (stack.length > 1 && stack[stack.length - 1].tagName !== closing) {
        stack.pop();
      }
      if (stack.length > 1) stack.pop();
      continue;
    }

    if (match[2]) {
      const tag = match[2].toLowerCase();
      if (tag === '!doctype') continue;
      const rawAttrs = match[3] || '';
      const selfClosing = /\/\s*$/.test(rawAttrs) || VOID_TAGS.has(tag);
      const attrs = {};
      const attrRegex = /([a-zA-Z0-9_:-]+)(?:="([^"]*)")?/g;
      let am;
      while ((am = attrRegex.exec(rawAttrs)) !== null) {
        if (am[1] === '/') continue;
        attrs[am[1]] = am[2] ?? '';
      }
      const el = createElement(tag, attrs);
      if (tag === 'html') htmlEl = el;
      stack[stack.length - 1].appendChild(el);
      if (!selfClosing) stack.push(el);
      continue;
    }

    if (match[4]) {
      const text = match[4];
      if (text.trim().length > 0 && stack.length > 1) {
        const top = stack[stack.length - 1];
        if (top.children.length === 0) {
          top._text += text.replace(/\s+/g, ' ');
        }
      }
    }
  }

  function walk(node, visit) {
    for (const child of node.children) {
      visit(child);
      walk(child, visit);
    }
  }

  function matchesSelector(el, selector) {
    if (selector.startsWith('#')) return el.id === selector.slice(1);
    if (selector.startsWith('.')) return el.classList.contains(selector.slice(1));
    const attrMatch = selector.match(/^\[([a-zA-Z0-9_-]+)\]$/);
    if (attrMatch) return el.hasAttribute(attrMatch[1]);
    return el.tagName.toLowerCase() === selector.toLowerCase();
  }

  return {
    documentElement: htmlEl || createElement('html'),
    createElement: (tag) => createElement(tag),
    getElementById(id) {
      let found = null;
      walk(root, (el) => {
        if (!found && el.id === id) found = el;
      });
      return found;
    },
    querySelectorAll(selector) {
      const results = [];
      walk(root, (el) => {
        if (matchesSelector(el, selector)) results.push(el);
      });
      return results;
    },
  };
}

async function flushMicrotasks() {
  await new Promise((resolve) => setImmediate(resolve));
}

async function mountPopup({
  tab = { id: 42, url: 'https://www.youtube.com/watch?v=abc123' },
  initialStorage = {},
  uiLanguage = 'en-US',
  platform = 'MacIntel',
  onMessage = () => null,
} = {}) {
  const document = parsePopupDocument(popupHtmlRaw);
  const storageState = { ...initialStorage };
  const sentMessages = [];
  const createdTabs = [];
  const windowListeners = new Map();
  let closeCalls = 0;
  const intervals = [];

  const chrome = {
    i18n: {
      getUILanguage: () => uiLanguage,
    },
    runtime: {
      async sendMessage() {
        return null;
      },
    },
    storage: {
      local: {
        async get(defaults) {
          return { ...defaults, ...storageState };
        },
        async set(patch) {
          Object.assign(storageState, patch);
        },
      },
      onChanged: {
        addListener() {},
      },
    },
    tabs: {
      async query() {
        return tab ? [tab] : [];
      },
      async sendMessage(tabId, message) {
        sentMessages.push({ tabId, message: JSON.parse(JSON.stringify(message)) });
        return onMessage(message, tabId);
      },
      create(opts) {
        createdTabs.push({ url: opts && opts.url });
      },
    },
  };

  const windowObj = {
    document,
    chrome,
    navigator: { language: uiLanguage, languages: [uiLanguage], platform },
    addEventListener(type, fn) {
      if (!windowListeners.has(type)) windowListeners.set(type, []);
      windowListeners.get(type).push(fn);
    },
    async dispatchKeyEvent(type, eventInit) {
      const list = windowListeners.get(type) || [];
      for (const fn of list) {
        await fn({
          ...eventInit,
          preventDefault() {},
          stopPropagation() {},
        });
      }
      await flushMicrotasks();
    },
    close() {
      closeCalls += 1;
    },
    setInterval(fn, ms) {
      const id = { fn, ms };
      intervals.push(id);
      return id;
    },
    clearInterval() {},
    setTimeout(fn) {
      return { fn };
    },
    clearTimeout() {},
  };
  windowObj.globalThis = windowObj;
  windowObj.window = windowObj;

  const context = vm.createContext(windowObj);
  vm.runInContext(i18nCode, context, { filename: 'i18n.js' });
  vm.runInContext(shortcutConfigCode, context, { filename: 'shortcutConfig.js' });
  vm.runInContext(frameMathCode, context, { filename: 'frameMath.js' });
  vm.runInContext(popupJsCode, context, { filename: 'popup.js' });

  await flushMicrotasks();

  return {
    document,
    windowObj,
    storageState,
    sentMessages,
    createdTabs,
    getCloseCalls: () => closeCalls,
  };
}

test('off-YouTube state keeps Preferences & collapsed Shortcuts accessible and opens external links', async () => {
  const env = await mountPopup({
    tab: { id: 7, url: 'https://example.com/article' },
    initialStorage: { autoMaxQuality: true, autoScanOnOpen: false, language: 'vi' },
  });

  const { document, storageState, createdTabs, getCloseCalls } = env;
  const notYt = document.getElementById('not-youtube');
  const ytPanel = document.getElementById('youtube-panel');
  const maxQualityInput = document.getElementById('opt-auto-max-quality');
  const autoScanInput = document.getElementById('opt-auto-scan');
  const shortcutsDrawer = document.getElementById('shortcuts-drawer');

  assert.equal(notYt.classList.contains('hidden'), false);
  assert.equal(ytPanel.classList.contains('hidden'), true);

  // Preferences and Shortcuts must NOT be trapped inside #youtube-panel and drawer is closed by default
  assert.equal(ytPanel.contains(maxQualityInput), false);
  assert.equal(ytPanel.contains(shortcutsDrawer), false);
  assert.equal(shortcutsDrawer.hasAttribute('open'), false);

  // Toggling preferences off-YouTube persists to storage cleanly
  autoScanInput.checked = true;
  await autoScanInput.trigger('change');
  assert.equal(storageState.autoScanOnOpen, true);

  // External navigation buttons open YouTube and Chrome shortcut settings
  await document.getElementById('btn-open-youtube').trigger('click');
  await document.getElementById('btn-open-shortcuts').trigger('click');
  assert.deepEqual(createdTabs, [
    { url: 'https://www.youtube.com' },
    { url: 'chrome://extensions/shortcuts' },
  ]);
  assert.equal(getCloseCalls(), 0);
});

test('YouTube HUD renders waiting state and rich active telemetry (HFR quality, duration, anchor delta)', async () => {
  let currentStatus = { hasVideo: false };

  const env = await mountPopup({
    tab: { id: 11, url: 'https://www.youtube.com/' },
    initialStorage: { language: 'en' },
    onMessage(msg) {
      if (msg.type === 'YTFB_GET_STATUS') return currentStatus;
      if (msg.type === 'YTFB_TOGGLE') return currentStatus;
      return null;
    },
  });

  const { document } = env;
  assert.equal(document.getElementById('status-text').textContent, 'Waiting');
  assert.equal(document.getElementById('waiting-hint').classList.contains('hidden'), false);
  assert.equal(document.getElementById('btn-toggle-viewer').disabled, true);
  assert.equal(document.getElementById('btn-save-png').disabled, true);

  // Transition to an active 1080p60 video at max quality with a pinned ts0 anchor
  currentStatus = {
    hasVideo: true,
    isOpen: true,
    title: 'Precision Camera Test',
    formattedTime: '01:23.450',
    duration: 252,
    frameIndex: 5007,
    fps: 60,
    fpsLabel: '60',
    fpsSource: 'auto',
    paused: true,
    isLive: false,
    videoWidth: 1920,
    videoHeight: 1080,
    currentQuality: 'hd1080',
    bestQuality: 'hd1080',
    anchorTime: 83.4,
    anchorFormatted: '01:23.400',
    anchorDelta: { deltaFrames: 3, deltaSeconds: 0.05 },
  };

  await document.getElementById('btn-toggle-viewer').trigger('click');

  assert.equal(document.getElementById('waiting-hint').classList.contains('hidden'), true);
  assert.equal(document.getElementById('status-text').textContent, 'Open');
  assert.equal(document.getElementById('toggle-viewer-label').textContent, 'Close Frame Viewer');
  assert.equal(document.getElementById('hud-play-badge').textContent, 'PAUSED');
  assert.equal(document.getElementById('hud-quality').textContent, '1080p60 · MAX');
  assert.equal(document.getElementById('hud-quality').classList.contains('is-max'), true);
  assert.equal(document.getElementById('metric-fps').textContent, '60 FPS');
  assert.equal(document.getElementById('metric-ts').textContent, '01:23.450');
  assert.equal(document.getElementById('metric-duration').textContent, '/ 04:12');
  assert.equal(document.getElementById('metric-frame').textContent, '#5007');
  assert.equal(document.getElementById('hud-anchor-row').classList.contains('hidden'), false);
  assert.equal(document.getElementById('hud-anchor-ts').textContent, '01:23.400');
  assert.equal(document.getElementById('hud-anchor-delta').textContent, '+3f (+50.0ms)');

  // Live language switch updates both static and dynamic HUD labels immediately
  const langSelect = document.getElementById('opt-language');
  langSelect.value = 'vi';
  await langSelect.trigger('change');
  assert.equal(document.getElementById('status-text').textContent, 'Đang mở');
  assert.equal(document.getElementById('hud-play-badge').textContent, 'TẠM DỪNG');
  assert.equal(document.getElementById('toggle-viewer-label').textContent, 'Đóng Frame Viewer');
});

test('Quick Command Hub actions dispatch messages, show feedback/errors, and never auto-close popup', async () => {
  const baseState = {
    hasVideo: true,
    isOpen: false,
    title: 'Frame Demo',
    formattedTime: '00:10.000',
    duration: 60,
    frameIndex: 300,
    fps: 30,
    fpsLabel: '30',
    fpsSource: 'manual',
    paused: true,
    videoWidth: 1920,
    videoHeight: 800,
    currentQuality: 'hd1080',
    bestQuality: 'hd2160',
    anchorTime: null,
    anchorDelta: null,
  };

  let saveOutcome = { ok: true, filename: 'yt-demo-f301.png' };
  let scanOutcome = { ok: true, count: 13 };

  const env = await mountPopup({
    tab: { id: 99, url: 'https://www.youtube.com/watch?v=demo' },
    initialStorage: { language: 'en' },
    onMessage(msg) {
      if (msg.type === 'YTFB_GET_STATUS') return baseState;
      if (msg.type === 'YTFB_TOGGLE') {
        baseState.isOpen = !baseState.isOpen;
        return { ...baseState };
      }
      if (msg.type === 'YTFB_PLAY_PAUSE') {
        baseState.paused = !baseState.paused;
        return { ...baseState };
      }
      if (msg.type === 'YTFB_STEP') {
        baseState.frameIndex += msg.delta;
        return { ...baseState };
      }
      if (msg.type === 'YTFB_SCAN_STRIP') {
        return { ...scanOutcome, state: { ...baseState, isOpen: true } };
      }
      if (msg.type === 'YTFB_SAVE_PNG') {
        return { ...saveOutcome, state: { ...baseState } };
      }
      return null;
    },
  });

  const { document, sentMessages, getCloseCalls } = env;

  // CinemaScope 1920x800 hd1080 without MAX should render 1080p and manual FPS suffix
  assert.equal(document.getElementById('hud-quality').textContent, '1080p');
  assert.equal(document.getElementById('hud-quality').classList.contains('is-max'), false);
  assert.equal(document.getElementById('metric-fps').textContent, '30 FPS · M');

  // Toggle open, Play/Pause, Step +1f, Scan Strip, Save PNG
  await document.getElementById('btn-toggle-viewer').trigger('click');
  assert.equal(document.getElementById('status-text').textContent, 'Open');

  await document.getElementById('btn-play-pause').trigger('click');
  assert.equal(document.getElementById('hud-play-badge').textContent, 'PLAYING');
  assert.equal(document.getElementById('icon-play').classList.contains('hidden'), true);
  assert.equal(document.getElementById('icon-pause').classList.contains('hidden'), false);

  const stepFwd1 = document
    .querySelectorAll('.btn-step')
    .find((b) => b.dataset.delta === '1');
  await stepFwd1.trigger('click');
  assert.equal(document.getElementById('metric-frame').textContent, '#301');

  await document.getElementById('btn-scan-strip').trigger('click');
  const feedbackBar = document.getElementById('action-feedback');
  const feedbackText = document.getElementById('feedback-text');
  assert.equal(feedbackBar.classList.contains('hidden'), false);
  assert.equal(feedbackBar.classList.contains('is-error'), false);
  assert.equal(feedbackText.textContent, 'Captured 13 frames around ts');

  await document.getElementById('btn-save-png').trigger('click');
  assert.equal(feedbackText.textContent, 'Saved yt-demo-f301.png');

  // Negative control: DRM/CORS error surfaces error styling in feedback bar
  saveOutcome = { ok: false, error: 'DRM restricted pixel read' };
  await document.getElementById('btn-save-png').trigger('click');
  assert.equal(feedbackBar.classList.contains('is-error'), true);
  assert.equal(feedbackText.textContent, 'DRM restricted pixel read');

  // Verify popup never auto-closes on any action
  assert.equal(getCloseCalls(), 0);
  assert.deepEqual(
    sentMessages.map((m) => m.message.type),
    [
      'YTFB_GET_STATUS',
      'YTFB_TOGGLE',
      'YTFB_PLAY_PAUSE',
      'YTFB_STEP',
      'YTFB_SCAN_STRIP',
      'YTFB_SAVE_PNG',
      'YTFB_SAVE_PNG',
    ]
  );
});

test('Popup Shortcut Recorder renders OS keycaps, records live chords, and syncs active YouTube tab', async () => {
  const env = await mountPopup({
    tab: { id: 55, url: 'https://www.youtube.com/watch?v=xyz' },
    initialStorage: { language: 'en', toggleShortcut: 'Alt+Shift+F' },
    platform: 'MacIntel',
    onMessage(msg) {
      if (msg.type === 'YTFB_GET_STATUS') return { hasVideo: true, isOpen: false };
      return { ok: true };
    },
  });

  const { document, windowObj, storageState, sentMessages } = env;

  const getCapTexts = (id) =>
    document.getElementById(id).children.map((c) => c.textContent);

  // Default Alt+Shift+F renders as [⌥, ⇧, F] on macOS across all 4 badge locations
  assert.deepEqual(getCapTexts('recorder-keycaps'), ['⌥', '⇧', 'F']);
  assert.deepEqual(getCapTexts('toggle-btn-keycaps'), ['⌥', '⇧', 'F']);
  assert.deepEqual(getCapTexts('drawer-toggle-keycaps'), ['⌥', '⇧', 'F']);
  assert.deepEqual(getCapTexts('browser-shortcut-keycaps'), ['⌥', '⇧', 'F']);
  assert.equal(document.getElementById('btn-reset-shortcut').classList.contains('hidden'), true);

  // Enter recording mode -> live modifier preview -> commit Option+K (Alt+K)
  await document.getElementById('btn-record-shortcut').trigger('click');
  assert.equal(document.getElementById('recorder-keycaps').textContent, 'Press keys...');

  await windowObj.dispatchKeyEvent('keydown', {
    key: 'Alt',
    code: 'AltLeft',
    altKey: true,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
  });
  assert.deepEqual(getCapTexts('recorder-keycaps'), ['⌥', '…']);

  await windowObj.dispatchKeyEvent('keydown', {
    key: '˚',
    code: 'KeyK',
    altKey: true,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
  });

  assert.equal(storageState.toggleShortcut, 'Alt+K');
  assert.deepEqual(getCapTexts('recorder-keycaps'), ['⌥', 'K']);
  assert.deepEqual(getCapTexts('toggle-btn-keycaps'), ['⌥', 'K']);
  assert.deepEqual(getCapTexts('drawer-toggle-keycaps'), ['⌥', 'K']);
  assert.equal(document.getElementById('btn-reset-shortcut').classList.contains('hidden'), false);
  assert.deepEqual(sentMessages[sentMessages.length - 1].message, {
    type: 'YTFB_SET_PREFS',
    prefs: { toggleShortcut: 'Alt+K' },
  });
});

