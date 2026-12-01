(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.YTShortcutConfig = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_SHORTCUT = 'Alt+Shift+F';
  const STORAGE_KEY = 'toggleShortcut';
  const LAST_COMMAND_KEY = 'lastBrowserCommandShortcut';

  const MODIFIER_ONLY_CODES = new Set([
    'ShiftLeft',
    'ShiftRight',
    'ControlLeft',
    'ControlRight',
    'AltLeft',
    'AltRight',
    'MetaLeft',
    'MetaRight',
    'OSLeft',
    'OSRight',
    'CapsLock',
    'Tab',
  ]);

  const SPECIAL_CODES = {
    Space: { code: 'Space', token: 'Space', label: 'Space', aliases: ['space', 'spacebar', ' '] },
    Comma: { code: 'Comma', token: 'Comma', label: ',', aliases: ['comma', ','] },
    Period: { code: 'Period', token: 'Period', label: '.', aliases: ['period', '.'] },
    Slash: { code: 'Slash', token: 'Slash', label: '/', aliases: ['slash', '/'] },
    Backslash: { code: 'Backslash', token: 'Backslash', label: '\\', aliases: ['backslash', '\\'] },
    Semicolon: { code: 'Semicolon', token: 'Semicolon', label: ';', aliases: ['semicolon', ';'] },
    Quote: { code: 'Quote', token: 'Quote', label: "'", aliases: ['quote', "'"] },
    BracketLeft: { code: 'BracketLeft', token: 'BracketLeft', label: '[', aliases: ['bracketleft', '['] },
    BracketRight: { code: 'BracketRight', token: 'BracketRight', label: ']', aliases: ['bracketright', ']'] },
    Minus: { code: 'Minus', token: 'Minus', label: '-', aliases: ['minus', '-'] },
    Equal: { code: 'Equal', token: 'Equal', label: '=', aliases: ['equal', '='] },
    Backquote: { code: 'Backquote', token: 'Backquote', label: '`', aliases: ['backquote', '`'] },
    ArrowUp: { code: 'ArrowUp', token: 'Up', label: '↑', aliases: ['arrowup', 'up', '↑'] },
    ArrowDown: { code: 'ArrowDown', token: 'Down', label: '↓', aliases: ['arrowdown', 'down', '↓'] },
    ArrowLeft: { code: 'ArrowLeft', token: 'Left', label: '←', aliases: ['arrowleft', 'left', '←'] },
    ArrowRight: { code: 'ArrowRight', token: 'Right', label: '→', aliases: ['arrowright', 'right', '→'] },
    Home: { code: 'Home', token: 'Home', label: 'Home', aliases: ['home'] },
    End: { code: 'End', token: 'End', label: 'End', aliases: ['end'] },
    PageUp: { code: 'PageUp', token: 'PageUp', label: 'PgUp', aliases: ['pageup', 'pgup'] },
    PageDown: { code: 'PageDown', token: 'PageDown', label: 'PgDn', aliases: ['pagedown', 'pgdn'] },
  };

  const ALIAS_TO_SPECIAL = new Map();
  Object.values(SPECIAL_CODES).forEach((entry) => {
    ALIAS_TO_SPECIAL.set(entry.code.toLowerCase(), entry);
    ALIAS_TO_SPECIAL.set(entry.token.toLowerCase(), entry);
    entry.aliases.forEach((alias) => ALIAS_TO_SPECIAL.set(alias.toLowerCase(), entry));
  });

  function isMacPlatform(env) {
    if (env && typeof env.isMac === 'boolean') return env.isMac;
    const platformStr =
      (env && env.platform) ||
      (typeof navigator !== 'undefined' &&
        navigator &&
        ((navigator.userAgentData && navigator.userAgentData.platform) ||
          navigator.platform ||
          navigator.userAgent)) ||
      '';
    return /mac|iphone|ipad|ipod/i.test(String(platformStr));
  }

  function resolveKeyToken(rawToken) {
    if (typeof rawToken !== 'string') return null;
    const trimmed = rawToken.trim();
    if (!trimmed) return null;

    const upper = trimmed.toUpperCase();
    const lower = trimmed.toLowerCase();

    if (/^KEY([A-Z])$/.test(upper)) {
      const letter = upper.slice(3);
      return { code: `Key${letter}`, token: letter, keyLabel: letter };
    }
    if (/^[A-Z]$/.test(upper)) {
      return { code: `Key${upper}`, token: upper, keyLabel: upper };
    }
    if (/^DIGIT([0-9])$/.test(upper)) {
      const digit = upper.slice(5);
      return { code: `Digit${digit}`, token: digit, keyLabel: digit };
    }
    if (/^[0-9]$/.test(upper)) {
      return { code: `Digit${upper}`, token: upper, keyLabel: upper };
    }
    if (/^F([1-9]|1[0-2])$/.test(upper)) {
      return { code: upper, token: upper, keyLabel: upper };
    }

    const special = ALIAS_TO_SPECIAL.get(lower);
    if (special) {
      return { code: special.code, token: special.token, keyLabel: special.label };
    }

    return null;
  }

  function parseShortcut(input) {
    if (!input) return null;
    if (typeof input === 'object' && input.code) {
      const keyInfo = resolveKeyToken(input.code);
      if (!keyInfo) return null;
      const ctrl = Boolean(input.ctrl);
      const alt = Boolean(input.alt);
      const shift = Boolean(input.shift);
      const meta = Boolean(input.meta);
      if (!ctrl && !alt && !meta) return null;
      return {
        ctrl,
        alt,
        shift,
        meta,
        code: keyInfo.code,
        token: keyInfo.token,
        keyLabel: keyInfo.keyLabel,
      };
    }

    if (typeof input !== 'string') return null;
    let working = input.trim();
    if (!working) return null;

    let ctrl = false;
    let alt = false;
    let shift = false;
    let meta = false;

    if (working.includes('⌃')) {
      ctrl = true;
      working = working.replace(/⌃/g, '+');
    }
    if (working.includes('⌥')) {
      alt = true;
      working = working.replace(/⌥/g, '+');
    }
    if (working.includes('⇧')) {
      shift = true;
      working = working.replace(/⇧/g, '+');
    }
    if (working.includes('⌘')) {
      meta = true;
      working = working.replace(/⌘/g, '+');
    }

    const parts = working
      .split('+')
      .map((p) => p.trim())
      .filter(Boolean);

    let keyInfo = null;
    for (const part of parts) {
      const low = part.toLowerCase();
      if (low === 'ctrl' || low === 'control' || low === 'macctrl') {
        ctrl = true;
      } else if (low === 'alt' || low === 'option' || low === 'opt') {
        alt = true;
      } else if (low === 'shift') {
        shift = true;
      } else if (
        low === 'meta' ||
        low === 'cmd' ||
        low === 'command' ||
        low === 'win' ||
        low === 'super'
      ) {
        meta = true;
      } else {
        const resolved = resolveKeyToken(part);
        if (!resolved) return null;
        keyInfo = resolved;
      }
    }

    if (!keyInfo || (!ctrl && !alt && !meta)) {
      return null;
    }

    return {
      ctrl,
      alt,
      shift,
      meta,
      code: keyInfo.code,
      token: keyInfo.token,
      keyLabel: keyInfo.keyLabel,
    };
  }

  function serializeShortcut(chordOrStr) {
    const parsed = parseShortcut(chordOrStr);
    if (!parsed) return DEFAULT_SHORTCUT;
    const tokens = [];
    if (parsed.ctrl) tokens.push('Ctrl');
    if (parsed.alt) tokens.push('Alt');
    if (parsed.shift) tokens.push('Shift');
    if (parsed.meta) tokens.push('Meta');
    tokens.push(parsed.token);
    return tokens.join('+');
  }

  function normalizeShortcut(raw, fallback = DEFAULT_SHORTCUT) {
    const parsed = parseShortcut(raw);
    if (parsed) return serializeShortcut(parsed);
    const fbParsed = parseShortcut(fallback);
    return fbParsed ? serializeShortcut(fbParsed) : DEFAULT_SHORTCUT;
  }

  function fromKeyboardEvent(event) {
    if (!event) return { status: 'ignore' };
    const code = event.code || '';

    if (code === 'Escape' || event.key === 'Escape') {
      return { status: 'cancel' };
    }

    if (MODIFIER_ONLY_CODES.has(code) || ['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) {
      return { status: 'modifier-only' };
    }

    const keyInfo = resolveKeyToken(code) || resolveKeyToken(event.key);
    if (!keyInfo) {
      return { status: 'unsupported' };
    }

    const ctrl = Boolean(event.ctrlKey);
    const alt = Boolean(event.altKey);
    const shift = Boolean(event.shiftKey);
    const meta = Boolean(event.metaKey);

    if (!ctrl && !alt && !meta) {
      return { status: 'need-modifier' };
    }

    const chord = {
      ctrl,
      alt,
      shift,
      meta,
      code: keyInfo.code,
      token: keyInfo.token,
      keyLabel: keyInfo.keyLabel,
    };

    return {
      status: 'valid',
      chord,
      shortcut: serializeShortcut(chord),
    };
  }

  function extractModifierPreview(event, env) {
    if (!event) return [];
    const mac = isMacPlatform(env);
    const parts = [];
    if (event.ctrlKey) parts.push(mac ? '⌃' : 'Ctrl');
    if (event.altKey) parts.push(mac ? '⌥' : 'Alt');
    if (event.shiftKey) parts.push(mac ? '⇧' : 'Shift');
    if (event.metaKey) parts.push(mac ? '⌘' : 'Win');
    if (parts.length > 0) parts.push('…');
    return parts;
  }

  function matchesKeyboardEvent(event, chordOrStr) {
    if (!event) return false;
    const parsed = parseShortcut(chordOrStr);
    if (!parsed) return false;

    if (Boolean(event.ctrlKey) !== parsed.ctrl) return false;
    if (Boolean(event.altKey) !== parsed.alt) return false;
    if (Boolean(event.shiftKey) !== parsed.shift) return false;
    if (Boolean(event.metaKey) !== parsed.meta) return false;

    if (event.code) {
      return event.code === parsed.code;
    }
    const fallbackKey = resolveKeyToken(event.key);
    return Boolean(fallbackKey && fallbackKey.code === parsed.code);
  }

  function formatShortcutParts(chordOrStr, env) {
    const parsed = parseShortcut(chordOrStr) || parseShortcut(DEFAULT_SHORTCUT);
    const mac = isMacPlatform(env);
    const parts = [];

    if (mac) {
      if (parsed.ctrl) parts.push('⌃');
      if (parsed.alt) parts.push('⌥');
      if (parsed.shift) parts.push('⇧');
      if (parsed.meta) parts.push('⌘');
    } else {
      if (parsed.ctrl) parts.push('Ctrl');
      if (parsed.alt) parts.push('Alt');
      if (parsed.shift) parts.push('Shift');
      if (parsed.meta) parts.push('Win');
    }

    parts.push(parsed.keyLabel);
    return parts;
  }

  function formatShortcutText(chordOrStr, env) {
    const mac = isMacPlatform(env);
    const parts = formatShortcutParts(chordOrStr, env);
    return mac ? parts.join('') : parts.join('+');
  }

  return {
    DEFAULT_SHORTCUT,
    STORAGE_KEY,
    LAST_COMMAND_KEY,
    isMacPlatform,
    parseShortcut,
    serializeShortcut,
    normalizeShortcut,
    fromKeyboardEvent,
    extractModifierPreview,
    matchesKeyboardEvent,
    formatShortcutParts,
    formatShortcutText,
  };
});
