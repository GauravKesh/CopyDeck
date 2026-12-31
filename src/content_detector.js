(function () {
  'use strict';

  if (window.__copyDeckDetectorLoaded) return;
  window.__copyDeckDetectorLoaded = true;

  const Autofill = globalThis.CopyDeckAutofill;
  if (!Autofill || typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.sendMessage) {
    return;
  }

  const HOST_ID = 'copydeck-suggest-host';
  let shadowRoot = null;
  let hostEl = null;
  let bannerEl = null;
  let inlineChipEl = null;
  let scanTimer = null;
  let dismissedForPage = false;
  let siteIgnored = false;
  let currentProbe = null;
  let selectedProfileId = null;
  let activeFocusedInput = null;
  let activeFocusedMatch = null;

  function getHostname() {
    try {
      return window.location.hostname.replace(/^www\./i, '').toLowerCase();
    } catch {
      return '';
    }
  }

  function getFieldLabelText(el) {
    const parts = [];
    if (el.id) {
      try {
        const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lbl && lbl.textContent) parts.push(lbl.textContent.trim());
      } catch {
        // ignore invalid selector edge cases
      }
    }
    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
      labelledBy
        .split(/\s+/)
        .filter(Boolean)
        .forEach((refId) => {
          const refEl = document.getElementById(refId);
          if (refEl && refEl.textContent) parts.push(refEl.textContent.trim());
        });
    }
    const parentLabel = el.closest('label');
    if (parentLabel && parentLabel.textContent) parts.push(parentLabel.textContent.trim());
    if (parts.length === 0) {
      const listItem = el.closest('[role="listitem"]');
      const heading = listItem && listItem.querySelector('[role="heading"]');
      if (heading && heading.textContent) parts.push(heading.textContent.trim());
    }
    return parts.filter(Boolean).join(' ').trim();
  }

  function extractFieldMeta(el) {
    return {
      type: String(el.type || '').toLowerCase(),
      name: el.name || '',
      id: el.id || '',
      autocomplete: el.getAttribute('autocomplete') || '',
      placeholder: el.placeholder || '',
      ariaLabel: el.getAttribute('aria-label') || '',
      labelText: getFieldLabelText(el),
      hasValue: String(el.value || '').trim().length > 0
    };
  }

  function collectVisibleFormFields() {
    const nodes = Array.from(document.querySelectorAll('input, textarea, select'));
    const metas = [];
    for (const el of nodes) {
      if (el.disabled || el.readOnly) continue;
      if (el.closest && el.closest(`#${HOST_ID}`)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      metas.push(extractFieldMeta(el));
    }
    return metas;
  }

  function ensureShadowUi() {
    if (shadowRoot && hostEl && document.documentElement.contains(hostEl)) {
      return shadowRoot;
    }
    hostEl = document.createElement('div');
    hostEl.id = HOST_ID;
    hostEl.style.all = 'initial';
    shadowRoot = hostEl.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      :host { all: initial; }
      .cd-pill {
        position: fixed;
        bottom: 18px;
        right: 18px;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 8px 10px 8px 11px;
        border-radius: 16px;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(18px) saturate(180%);
        -webkit-backdrop-filter: blur(18px) saturate(180%);
        border: 0.5px solid rgba(15, 23, 42, 0.14);
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
        color: #111827;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", sans-serif;
        font-size: 12px;
        line-height: 1.3;
      }
      @media (prefers-color-scheme: dark) {
        .cd-pill {
          background: rgba(28, 28, 32, 0.94);
          border-color: rgba(255, 255, 255, 0.16);
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
          color: #f3f4f6;
        }
      }
      .cd-badge {
        width: 24px;
        height: 24px;
        border-radius: 8px;
        background: linear-gradient(135deg, #2563eb, #4f46e5);
        color: #fff;
        font-weight: 700;
        font-size: 11px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .cd-meta {
        display: flex;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
      }
      .cd-title {
        font-weight: 600;
        font-size: 12px;
        white-space: nowrap;
      }
      .cd-sub {
        font-size: 10.5px;
        opacity: 0.72;
        white-space: nowrap;
      }
      .cd-actions {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .cd-btn {
        border: none;
        border-radius: 999px;
        padding: 5px 11px;
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        transition: transform 0.12s ease, opacity 0.14s ease;
      }
      .cd-btn:active { transform: scale(0.96); }
      .cd-btn-primary {
        background: #007aff;
        color: #fff;
      }
      .cd-btn-primary:hover { opacity: 0.92; }
      .cd-btn-ghost {
        background: rgba(120, 120, 128, 0.14);
        color: inherit;
        padding: 4px 8px;
        font-size: 10.5px;
      }
      .cd-btn-close {
        background: transparent;
        color: inherit;
        opacity: 0.6;
        padding: 4px 6px;
        font-size: 13px;
      }
      .cd-btn-close:hover { opacity: 1; }
      .cd-inline-chip {
        position: fixed;
        z-index: 2147483647;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 9px;
        border-radius: 999px;
        background: #007aff;
        color: #ffffff;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", sans-serif;
        font-size: 11px;
        font-weight: 600;
        border: none;
        cursor: pointer;
        box-shadow: 0 6px 18px rgba(0, 122, 255, 0.35);
      }
      .cd-inline-chip:hover { filter: brightness(1.06); }
      .hidden { display: none !important; }
    `;
    shadowRoot.appendChild(style);
    document.documentElement.appendChild(hostEl);
    return shadowRoot;
  }

  function removeUi() {
    if (bannerEl) bannerEl.classList.add('hidden');
    if (inlineChipEl) inlineChipEl.classList.add('hidden');
  }

  function renderBanner(probe) {
    if (dismissedForPage || siteIgnored || !probe || !probe.showBanner) {
      if (bannerEl) bannerEl.classList.add('hidden');
      return;
    }
    const root = ensureShadowUi();
    if (!bannerEl) {
      bannerEl = document.createElement('div');
      bannerEl.className = 'cd-pill';
      root.appendChild(bannerEl);
    }
    bannerEl.classList.remove('hidden');
    bannerEl.replaceChildren();

    const badge = document.createElement('span');
    badge.className = 'cd-badge';
    badge.textContent = 'CD';

    const meta = document.createElement('div');
    meta.className = 'cd-meta';
    const title = document.createElement('span');
    title.className = 'cd-title';
    title.textContent = probe.locked ? 'CopyDeck Locked' : 'Fill with CopyDeck';
    const sub = document.createElement('span');
    sub.className = 'cd-sub';
    sub.textContent = probe.locked
      ? 'Click toolbar icon to unlock'
      : `${probe.fillableCount} matching fields · ${probe.activeProfileName || 'Default'}`;
    meta.append(title, sub);

    const actions = document.createElement('div');
    actions.className = 'cd-actions';

    if (!probe.locked && Array.isArray(probe.profiles) && probe.profiles.length > 1) {
      const profBtn = document.createElement('button');
      profBtn.type = 'button';
      profBtn.className = 'cd-btn cd-btn-ghost';
      const idx = Math.max(
        0,
        probe.profiles.findIndex((p) => p.id === (selectedProfileId || probe.activeProfileId))
      );
      const curProf = probe.profiles[idx] || probe.profiles[0];
      profBtn.textContent = curProf.name;
      profBtn.title = 'Switch profile for Fill';
      profBtn.addEventListener('click', () => {
        const nextProf = probe.profiles[(idx + 1) % probe.profiles.length];
        selectedProfileId = nextProf.id;
        probe.activeProfileName = nextProf.name;
        renderBanner(probe);
      });
      actions.appendChild(profBtn);
    }

    if (!probe.locked) {
      const fillBtn = document.createElement('button');
      fillBtn.type = 'button';
      fillBtn.className = 'cd-btn cd-btn-primary';
      fillBtn.textContent = 'Fill';
      fillBtn.addEventListener('click', () => {
        fillBtn.disabled = true;
        fillBtn.textContent = 'Filling...';
        chrome.runtime.sendMessage(
          { type: 'COPYDECK_FILL_FROM_PAGE', profileId: selectedProfileId },
          (res) => {
            if (chrome.runtime.lastError || !res) {
              fillBtn.disabled = false;
              fillBtn.textContent = 'Fill';
              return;
            }
            if (res.locked) {
              probe.locked = true;
              renderBanner(probe);
              return;
            }
            const count = Number(res.filledCount) || 0;
            title.textContent = count > 0 ? `Filled ${count} ${count === 1 ? 'field' : 'fields'}` : 'No empty matches';
            fillBtn.remove();
            setTimeout(() => {
              dismissedForPage = true;
              if (bannerEl) bannerEl.classList.add('hidden');
            }, 2200);
          }
        );
      });
      actions.appendChild(fillBtn);
    }

    const ignoreBtn = document.createElement('button');
    ignoreBtn.type = 'button';
    ignoreBtn.className = 'cd-btn cd-btn-ghost';
    ignoreBtn.textContent = 'Ignore site';
    ignoreBtn.addEventListener('click', () => {
      siteIgnored = true;
      chrome.runtime.sendMessage({ type: 'COPYDECK_IGNORE_HOST', hostname: getHostname() });
      removeUi();
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'cd-btn cd-btn-close';
    closeBtn.setAttribute('aria-label', 'Dismiss suggestion');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => {
      dismissedForPage = true;
      if (bannerEl) bannerEl.classList.add('hidden');
    });

    actions.append(ignoreBtn, closeBtn);
    bannerEl.append(badge, meta, actions);
  }

  function positionInlineChip() {
    if (!inlineChipEl || !activeFocusedInput || !document.contains(activeFocusedInput)) {
      if (inlineChipEl) inlineChipEl.classList.add('hidden');
      return;
    }
    const rect = activeFocusedInput.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      inlineChipEl.classList.add('hidden');
      return;
    }
    const top = Math.min(window.innerHeight - 32, Math.max(4, rect.bottom + 4));
    const left = Math.min(window.innerWidth - 170, Math.max(6, rect.left));
    inlineChipEl.style.top = `${top}px`;
    inlineChipEl.style.left = `${left}px`;
  }

  function updateInlineChip(el) {
    if (siteIgnored || !currentProbe || !currentProbe.showInline || currentProbe.locked) {
      if (inlineChipEl) inlineChipEl.classList.add('hidden');
      return;
    }
    if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') || el.disabled || el.readOnly) {
      if (inlineChipEl) inlineChipEl.classList.add('hidden');
      return;
    }
    const meta = extractFieldMeta(el);
    if (['password', 'hidden', 'search', 'submit', 'button', 'checkbox', 'radio'].includes(meta.type)) {
      if (inlineChipEl) inlineChipEl.classList.add('hidden');
      return;
    }
    const matched = Autofill.matchFieldRule(meta, null);
    if (!matched) {
      if (inlineChipEl) inlineChipEl.classList.add('hidden');
      return;
    }

    activeFocusedInput = el;
    activeFocusedMatch = matched;
    const root = ensureShadowUi();
    if (!inlineChipEl) {
      inlineChipEl = document.createElement('button');
      inlineChipEl.type = 'button';
      inlineChipEl.className = 'cd-inline-chip';
      inlineChipEl.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        if (!activeFocusedMatch) return;
        chrome.runtime.sendMessage(
          {
            type: 'COPYDECK_FILL_FROM_PAGE',
            profileId: selectedProfileId,
            singleKey: activeFocusedMatch.key
          },
          () => {
            if (inlineChipEl) inlineChipEl.classList.add('hidden');
          }
        );
      });
      root.appendChild(inlineChipEl);
    }
    inlineChipEl.textContent = `Fill ${matched.label} · CopyDeck`;
    inlineChipEl.classList.remove('hidden');
    positionInlineChip();
  }

  function runDetectionScan() {
    if (siteIgnored) return;
    const metas = collectVisibleFormFields();
    const analysis = Autofill.analyzePageFormSignals(metas, null);
    if (!analysis.shouldSuggest) {
      currentProbe = null;
      removeUi();
      return;
    }
    chrome.runtime.sendMessage(
      {
        type: 'COPYDECK_FORM_PROBE',
        hostname: getHostname(),
        matchedKeys: analysis.matchedKeys
      },
      (res) => {
        if (chrome.runtime.lastError || !res) return;
        currentProbe = res;
        const validSelection =
          selectedProfileId &&
          Array.isArray(res.profiles) &&
          res.profiles.some((p) => p.id === selectedProfileId);
        if (!validSelection && res.activeProfileId) {
          selectedProfileId = res.activeProfileId;
        }
        renderBanner(res);
      }
    );
  }

  function scheduleScan(delayMs) {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(runDetectionScan, typeof delayMs === 'number' ? delayMs : 600);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      scheduleScan(120);
    }
  });
  document.addEventListener('focusin', (ev) => {
    updateInlineChip(ev.target);
  });
  document.addEventListener('focusout', () => {
    setTimeout(() => {
      if (document.activeElement !== activeFocusedInput && inlineChipEl) {
        inlineChipEl.classList.add('hidden');
      }
    }, 120);
  });
  window.addEventListener('scroll', positionInlineChip, { passive: true });
  window.addEventListener('resize', positionInlineChip, { passive: true });

  const observer = new MutationObserver(() => {
    scheduleScan();
  });
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }
  scheduleScan();
})();
