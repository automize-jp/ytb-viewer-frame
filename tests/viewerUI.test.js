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
const fpsDetectorCode = fs.readFileSync(path.join(extDir, 'src/core/fpsDetector.js'), 'utf8');
const viewerUiCode = fs.readFileSync(path.join(extDir, 'src/content/viewerUI.js'), 'utf8');

const VOID_TAGS = new Set(['meta', 'link', 'input', 'br', 'hr', 'img']);

function createNode(tagName, attrs = {}) {
  const attributes = new Map();
  const listeners = new Map();
  const styleProps = new Map();
  const dataset = {};

  const style = new Proxy(
    {
      removeProperty(prop) {
        styleProps.delete(prop);
      },
    },
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        return styleProps.get(prop) || '';
      },
      set(target, prop, val) {
        styleProps.set(prop, String(val));
        return true;
      },
    }
  );

  const el = {
    tagName: tagName.toUpperCase(),
    parentElement: null,
    children: [],
    shadowRoot: null,
    style,
    dataset,
    value: '',
    disabled: false,
    title: '',
    placeholder: '',
    _text: '',
    _rect: { left: 100, top: 500, width: 700, height: 96 },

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
    get previousElementSibling() {
      if (!this.parentElement) return null;
      const idx = this.parentElement.children.indexOf(this);
      return idx > 0 ? this.parentElement.children[idx - 1] : null;
    },
    get nextSibling() {
      if (!this.parentElement) return null;
      const idx = this.parentElement.children.indexOf(this);
      return idx >= 0 && idx + 1 < this.parentElement.children.length
        ? this.parentElement.children[idx + 1]
        : null;
    },
    get firstElementChild() {
      return this.children[0] || null;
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
    set innerHTML(html) {
      this.children = [];
      this._text = '';
      if (html) parseIntoContainer(this, String(html));
    },

    attachShadow() {
      const sr = createNode('shadow-root');
      this.shadowRoot = sr;
      return sr;
    },
    getBoundingClientRect() {
      const left = styleProps.has('left') ? parseFloat(styleProps.get('left')) : this._rect.left;
      const top = styleProps.has('top') ? parseFloat(styleProps.get('top')) : this._rect.top;
      return { left, top, width: this._rect.width, height: this._rect.height };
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
      if (name.startsWith('data-')) {
        const camel = name.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        dataset[camel] = str;
      }
    },
    appendChild(child) {
      if (child.parentElement) child.parentElement.removeChild(child);
      child.parentElement = this;
      this.children.push(child);
      if (this.tagName === 'SELECT' && child.hasAttribute('selected')) {
        this.value = child.getAttribute('value') || '';
      } else if (this.tagName === 'SELECT' && !this.value && child.tagName === 'OPTION') {
        this.value = child.getAttribute('value') || '';
      }
      return child;
    },
    insertBefore(child, refNode) {
      if (!refNode) return this.appendChild(child);
      if (child.parentElement) child.parentElement.removeChild(child);
      const idx = this.children.indexOf(refNode);
      child.parentElement = this;
      if (idx === -1) this.children.push(child);
      else this.children.splice(idx, 0, child);
      return child;
    },
    removeChild(child) {
      const idx = this.children.indexOf(child);
      if (idx !== -1) {
        this.children.splice(idx, 1);
        child.parentElement = null;
      }
      return child;
    },
    closest(selector) {
      const tags = selector.split(',').map((s) => s.trim().toUpperCase());
      let cur = this;
      while (cur) {
        if (tags.includes(cur.tagName)) return cur;
        cur = cur.parentElement;
      }
      return null;
    },
    focus() {},
    select() {},
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    async dispatch(type, extra = {}) {
      const list = listeners.get(type) || [];
      for (const fn of list) {
        await fn({
          type,
          target: extra.target || this,
          button: 0,
          preventDefault() {},
          stopPropagation() {},
          ...extra,
        });
      }
    },
    getElementById(id) {
      let found = null;
      walkTree(this, (n) => {
        if (!found && n.id === id) found = n;
      });
      return found;
    },
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    },
    querySelectorAll(selector) {
      const out = [];
      walkTree(this, (n) => {
        if (matchSimpleSelector(n, selector)) out.push(n);
      });
      return out;
    },
  };

  const getSet = () =>
    new Set(
      String(el.getAttribute('class') || '')
        .split(/\s+/)
        .filter(Boolean)
    );
  const syncSet = (s) => el.setAttribute('class', [...s].join(' '));
  el.classList = {
    add(...t) {
      const s = getSet();
      t.forEach((x) => x && s.add(x));
      syncSet(s);
    },
    remove(...t) {
      const s = getSet();
      t.forEach((x) => s.delete(x));
      syncSet(s);
    },
    contains(t) {
      return getSet().has(t);
    },
    toggle(t, force) {
      const s = getSet();
      const add = force === undefined ? !s.has(t) : Boolean(force);
      if (add) s.add(t);
      else s.delete(t);
      syncSet(s);
      return add;
    },
  };

  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

function walkTree(root, visit) {
  for (const c of root.children) {
    visit(c);
    walkTree(c, visit);
  }
}

function matchSimpleSelector(el, selector) {
  // Handle e.g. ".btn-accent", "[data-step]", "option[value=\"auto\"]", ".speed-btn[data-rate]"
  const attrMatch = selector.match(/^([a-zA-Z0-9._-]*)?\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/);
  if (attrMatch) {
    const [, prefix, attrName, attrVal] = attrMatch;
    if (prefix) {
      if (prefix.startsWith('.') && !el.classList.contains(prefix.slice(1))) return false;
      if (!prefix.startsWith('.') && el.tagName.toLowerCase() !== prefix.toLowerCase()) return false;
    }
    if (!el.hasAttribute(attrName)) return false;
    return attrVal === undefined ? true : el.getAttribute(attrName) === attrVal;
  }
  if (selector.startsWith('#')) return el.id === selector.slice(1);
  if (selector.startsWith('.')) return el.classList.contains(selector.slice(1));
  return el.tagName.toLowerCase() === selector.toLowerCase();
}

function parseIntoContainer(container, html) {
  const stack = [container];
  const tokenRegex = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9-]+)\s*>|<([a-zA-Z0-9-]+)([^>]*)>|([^<]+)/g;
  let match;
  while ((match = tokenRegex.exec(html)) !== null) {
    if (match[0].startsWith('<!--')) continue;
    if (match[1]) {
      const closing = match[1].toUpperCase();
      while (stack.length > 1 && stack[stack.length - 1].tagName !== closing) stack.pop();
      if (stack.length > 1) stack.pop();
      continue;
    }
    if (match[2]) {
      const tag = match[2].toLowerCase();
      const rawAttrs = match[3] || '';
      const selfClosing = /\/\s*$/.test(rawAttrs) || VOID_TAGS.has(tag);
      const attrs = {};
      const attrRegex = /([a-zA-Z0-9_:-]+)(?:="([^"]*)")?/g;
      let am;
      while ((am = attrRegex.exec(rawAttrs)) !== null) {
        if (am[1] === '/') continue;
        attrs[am[1]] = am[2] ?? '';
      }
      const el = createNode(tag, attrs);
      stack[stack.length - 1].appendChild(el);
      if (!selfClosing) stack.push(el);
      continue;
    }
    if (match[4] && match[4].trim().length > 0) {
      const top = stack[stack.length - 1];
      if (top.children.length === 0) top._text += match[4].replace(/\s+/g, ' ');
    }
  }
}

test('redesigned Frame Viewer enforces single accent button, [?] shortcut drawer, live shortcut sync, and clamped floating drag', async () => {
  const body = createNode('body');
  const below = createNode('div', { id: 'below' });
  body.appendChild(below);

  const winListeners = new Map();
  const document = {
    body,
    fullscreenElement: null,
    createElement: (tag) => createNode(tag),
    querySelector: (sel) => (sel === '#below' ? below : body.querySelector(sel)),
  };

  const windowObj = {
    document,
    innerWidth: 1280,
    innerHeight: 720,
    navigator: { language: 'en-US', languages: ['en-US'], platform: 'MacIntel' },
    setTimeout(fn) {
      return { fn };
    },
    clearTimeout() {},
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    async dispatchWin(type, ev = {}) {
      for (const fn of winListeners.get(type) || []) {
        await fn(ev);
      }
    },
  };
  windowObj.globalThis = windowObj;
  windowObj.window = windowObj;

  const ctx = vm.createContext(windowObj);
  vm.runInContext(i18nCode, ctx, { filename: 'i18n.js' });
  vm.runInContext(shortcutConfigCode, ctx, { filename: 'shortcutConfig.js' });
  vm.runInContext(frameMathCode, ctx, { filename: 'frameMath.js' });
  vm.runInContext(fpsDetectorCode, ctx, { filename: 'fpsDetector.js' });
  vm.runInContext(viewerUiCode, ctx, { filename: 'viewerUI.js' });

  let subscriber = null;
  const qualityCalls = [];
  const rateCalls = [];

  const mockState = {
    hasVideo: true,
    formattedTime: '00:42.100',
    frameIndex: 1263,
    fps: 60,
    fpsLabel: '60',
    fpsSource: 'auto',
    paused: true,
    playbackRate: 1,
    maxPlaybackRate: 2,
    videoWidth: 1920,
    videoHeight: 1080,
    currentQuality: 'hd1080',
    bestQuality: 'hd2160',
    qualityMode: null,
    availableQualities: [
      { value: 'hd2160', quality: 'hd2160', label: '2160p60' },
      { value: 'hd1080', quality: 'hd1080', label: '1080p60' },
      { value: 'hd720', quality: 'hd720', label: '720p60' },
    ],
    anchorTime: null,
    anchorDelta: null,
    isScanning: false,
  };

  const controller = {
    refreshVideoAndMeta: async () => ({}),
    pauseAtCurrentTs: () => mockState,
    getState: () => mockState,
    ensureHighestQuality: async () => ({ available: true, qualitySwitched: false }),
    async setVideoQuality(q) {
      qualityCalls.push(q);
      mockState.qualityMode = q;
      if (q !== 'auto') mockState.currentQuality = q;
      if (subscriber) subscriber(mockState);
      return { available: true, qualitySwitched: true };
    },
    setPlaybackRate(r) {
      rateCalls.push(r);
      mockState.playbackRate = r;
      if (subscriber) subscriber(mockState);
      return mockState;
    },
    togglePlayPause() {
      mockState.paused = !mockState.paused;
      if (subscriber) subscriber(mockState);
      return mockState;
    },
    cancelFilmstripScan() {},
    subscribe(cb) {
      subscriber = cb;
      return () => {
        subscriber = null;
      };
    },
  };
  let transformSub = null;
  const transformState = { scale: 1, tx: 0, ty: 0, rotationDeg: 0, flipX: false, flipY: false };
  const getTransformSnapshot = () => ({
    ...transformState,
    isIdentity:
      Math.abs(transformState.scale - 1) < 0.001 &&
      Math.abs(transformState.tx) < 0.25 &&
      Math.abs(transformState.ty) < 0.25 &&
      Math.abs(transformState.rotationDeg) < 0.05 &&
      !transformState.flipX &&
      !transformState.flipY,
  });
  const transformController = {
    getState: getTransformSnapshot,
    subscribe(cb) {
      transformSub = cb;
      return () => {
        transformSub = null;
      };
    },
    toggleFlipX() {
      transformState.flipX = !transformState.flipX;
      if (transformSub) transformSub(getTransformSnapshot());
    },
    toggleFlipY() {
      transformState.flipY = !transformState.flipY;
      if (transformSub) transformSub(getTransformSnapshot());
    },
    reset() {
      transformState.scale = 1;
      transformState.tx = 0;
      transformState.ty = 0;
      transformState.rotationDeg = 0;
      transformState.flipX = false;
      transformState.flipY = false;
      if (transformSub) transformSub(getTransformSnapshot());
    },
  };

  const visibilitySnapshots = [];
  const viewer = ctx.YTFrameViewerUI.createViewerUI(controller, transformController);
  viewer.onVisibilityChange((open) => {
    visibilitySnapshots.push({ open, floating: viewer.isFloating() });
  });
  viewer.setToggleShortcut('Alt+K');
  await viewer.open({ autoMaxQuality: false, autoScan: false });

  const host = below.children[0];
  assert.equal(host.id, 'ytfb-viewer-host');
  const shadow = host.shadowRoot;

  // 1. No duplicate "Frame Viewer" brand text; single primary red accent button
  assert.equal(shadow.querySelector('.brand-name'), null);
  const accentButtons = shadow.querySelectorAll('.btn-accent');
  assert.equal(accentButtons.length, 1);
  assert.equal(accentButtons[0].id, 'btn-scan-strip');

  // 2. Style A Play/Pause toggles .is-playing state cleanly
  const playPauseBtn = shadow.getElementById('btn-play-pause');
  assert.equal(playPauseBtn.classList.contains('is-playing'), false);
  await playPauseBtn.dispatch('click');
  assert.equal(playPauseBtn.classList.contains('is-playing'), true);
  await playPauseBtn.dispatch('click');
  assert.equal(playPauseBtn.classList.contains('is-playing'), false);

  // 3. Quality dropdown renders available tiers + MAX + Auto and switches quality directly
  const qualitySelect = shadow.getElementById('quality-select');
  assert.deepEqual(
    qualitySelect.children.map((o) => ({ value: o.value, text: o.textContent })),
    [
      { value: 'hd2160', text: '2160p60 · MAX' },
      { value: 'hd1080', text: '1080p60' },
      { value: 'hd720', text: '720p60' },
      { value: 'auto', text: 'Auto' },
    ]
  );
  assert.equal(qualitySelect.value, 'hd1080');
  assert.equal(qualitySelect.classList.contains('is-max'), false);

  qualitySelect.value = 'hd2160';
  await qualitySelect.dispatch('change');
  assert.deepEqual(qualityCalls, ['hd2160']);
  assert.equal(qualitySelect.classList.contains('is-max'), true);
  assert.equal(shadow.getElementById('banner-text').textContent, 'Switched quality: 2160p60');

  // 4. Speed stepper + dropdown respects Free 2x cap, then unlocks up to 4x for Premium
  const speedSelect = shadow.getElementById('speed-select');
  const speedUpBtn = shadow.getElementById('btn-speed-up');
  const speedDownBtn = shadow.getElementById('btn-speed-down');

  assert.equal(speedSelect.children[speedSelect.children.length - 1].value, '2');
  await speedUpBtn.dispatch('click');
  assert.equal(mockState.playbackRate, 1.25);

  speedSelect.value = '2';
  await speedSelect.dispatch('change');
  assert.equal(mockState.playbackRate, 2);
  assert.equal(speedUpBtn.disabled, true);

  // Unlock Premium 4x
  mockState.maxPlaybackRate = 4;
  subscriber(mockState);
  assert.equal(speedUpBtn.disabled, false);
  assert.equal(speedSelect.children[speedSelect.children.length - 1].value, '4');
  await speedUpBtn.dispatch('click');
  assert.equal(mockState.playbackRate, 2.5);
  await speedDownBtn.dispatch('click');
  assert.equal(mockState.playbackRate, 2);

  // 5. [?] button opens multi-row Shortcuts Dialog (label left, shortcut keys right) & closes via Esc/backdrop/close
  const shortcutsModal = shadow.getElementById('shortcuts-modal');
  const toggleHintsBtn = shadow.getElementById('btn-toggle-hints');
  assert.equal(shortcutsModal.classList.contains('hidden'), true);

  await toggleHintsBtn.dispatch('click');
  assert.equal(shortcutsModal.classList.contains('hidden'), false);
  const shortcutRows = shortcutsModal.querySelectorAll('.shortcut-row');
  assert.equal(shortcutRows.length, 10);

  const toggleCaps = shadow
    .getElementById('hint-toggle-keycaps')
    .children.map((c) => c.textContent);
  assert.deepEqual(toggleCaps, ['⌥', 'K']);

  viewer.setToggleShortcut('Ctrl+Shift+F');
  assert.deepEqual(
    shadow.getElementById('hint-toggle-keycaps').children.map((c) => c.textContent),
    ['⌃', '⇧', 'F']
  );

  // closeShortcutsDialogIfOpen() dismisses dialog first (for Esc key) without closing viewer
  assert.equal(viewer.closeShortcutsDialogIfOpen(), true);
  assert.equal(shortcutsModal.classList.contains('hidden'), true);
  assert.equal(viewer.isOpen(), true);
  assert.equal(viewer.closeShortcutsDialogIfOpen(), false);

  // Backdrop click also dismisses dialog
  await toggleHintsBtn.dispatch('click');
  assert.equal(shortcutsModal.classList.contains('hidden'), false);
  await shortcutsModal.dispatch('click', { target: shortcutsModal });
  assert.equal(shortcutsModal.classList.contains('hidden'), true);

  // 6. Floating mode notifies visibility listener (for below-launcher morph) & clamps drag
  await shadow.getElementById('btn-toggle-float').dispatch('click');
  assert.equal(host.classList.contains('ytfb-floating'), true);
  assert.equal(viewer.isFloating(), true);
  assert.deepEqual(visibilitySnapshots[visibilitySnapshots.length - 1], {
    open: true,
    floating: true,
  });

  const deckTop = shadow.getElementById('deck-top');
  await deckTop.dispatch('mousedown', { target: deckTop, clientX: 150, clientY: 520 });
  await windowObj.dispatchWin('mousemove', { clientX: 5000, clientY: 5000 });
  await windowObj.dispatchWin('mouseup');

  assert.equal(host.style.left, '572px');
  assert.equal(host.style.top, '616px');

  await shadow.getElementById('drag-grip').dispatch('dblclick');
  assert.equal(host.style.left, '');
  assert.equal(host.style.top, '');

  // 7. Flip H / V buttons toggle active state, update Reset transform button, and reset cleanly
  const flipHBtn = shadow.getElementById('btn-flip-h');
  const flipVBtn = shadow.getElementById('btn-flip-v');
  const resetTransformBtn = shadow.getElementById('btn-reset-video-transform');

  assert.equal(flipHBtn.classList.contains('btn-active'), false);
  assert.equal(flipVBtn.classList.contains('btn-active'), false);
  assert.equal(resetTransformBtn.classList.contains('hidden'), true);

  await flipHBtn.dispatch('click');
  assert.equal(flipHBtn.classList.contains('btn-active'), true);
  assert.equal(flipHBtn.getAttribute('aria-pressed'), 'true');
  assert.equal(resetTransformBtn.classList.contains('hidden'), false);
  assert.equal(resetTransformBtn.textContent, 'Reset Flip H');

  await flipVBtn.dispatch('click');
  assert.equal(flipVBtn.classList.contains('btn-active'), true);
  assert.equal(flipVBtn.getAttribute('aria-pressed'), 'true');
  assert.equal(resetTransformBtn.textContent, 'Reset Flip H · Flip V');

  await resetTransformBtn.dispatch('click');
  assert.equal(flipHBtn.classList.contains('btn-active'), false);
  assert.equal(flipVBtn.classList.contains('btn-active'), false);
  assert.equal(flipHBtn.getAttribute('aria-pressed'), 'false');
  assert.equal(resetTransformBtn.classList.contains('hidden'), true);
});
