importScripts('schema.js', 'crypto.js', 'storage.js', 'autofill.js');

const ROOT_MENU_ID = 'copydeck_root';
const DETECTOR_SCRIPT_ID = 'copydeck_form_detector';

const MENU_SPECS = [
  { id: 'fullName', title: 'Full Name' },
  { id: 'firstName', title: 'First Name' },
  { id: 'lastName', title: 'Last Name' },
  { id: 'email', title: 'Email Address' },
  { id: 'mobile', title: 'Mobile Number' },
  { id: 'linkedin', title: 'LinkedIn URL' },
  { id: 'github', title: 'GitHub URL' },
  { id: 'portfolio', title: 'Portfolio URL' },
  { id: 'address', title: 'Full Address' },
  { id: 'dob', title: 'Date of Birth' },
  { id: 'college', title: 'University / College' },
  { id: 'collegeCgpa', title: 'College CGPA' },
  { id: 'tenthScore', title: '10th Score' },
  { id: 'twelfthScore', title: '12th Score' },
  { id: 'skills', title: 'All Technical Skills' },
  { id: 'whyJoin', title: 'Why I Want to Join' },
  { id: 'strengths', title: "What I'm Good At" }
];

function resolveMenuValue(key, profile, context, dateFormat) {
  const p = profile.personal;
  const fullName =
    [p.firstName, p.middleName, p.lastName, p.suffix]
      .map((s) => (s || '').trim())
      .filter(Boolean)
      .join(' ') || p.fullName.trim();

  const fullAddress =
    p.address.trim() ||
    [p.city, p.state, p.postalCode, p.country]
      .map((s) => (s || '').trim())
      .filter(Boolean)
      .join(', ');

  const Core = globalThis.MyDataCore;
  const ctx = { ...context, dateFormat };

  const map = {
    fullName,
    firstName: p.firstName.trim(),
    lastName: p.lastName.trim(),
    email: p.email.trim(),
    mobile: p.mobile.trim(),
    linkedin: profile.links.linkedin.trim(),
    github: profile.links.github.trim(),
    portfolio: profile.links.portfolio.trim(),
    address: fullAddress,
    dob: Core.formatDateByPreference(p.dob, dateFormat),
    college: (profile.education.college.institution || '').trim(),
    collegeCgpa: (profile.education.college.score || '').trim(),
    tenthScore: (profile.education.tenth.score || '').trim(),
    twelfthScore: (profile.education.twelfth.score || '').trim(),
    skills: Core.dedupeSkillsList(profile.skills, profile.sectionCustomFields.skills).join(', '),
    whyJoin: Core.applyTemplate(profile.prompts.whyJoin, ctx, profile).trim(),
    strengths: Core.applyTemplate(profile.prompts.strengths, ctx, profile).trim()
  };
  if (key.startsWith('cf_')) {
    const cfId = key.slice(3);
    const match = (profile.customFields || []).find((cf) => cf && cf.id === cfId);
    return match ? Core.applyTemplate(match.value, ctx, profile).trim() : '';
  }

  return map[key] || '';
}

function rebuildContextMenus(allowedIds, customFields) {
  const allowSet =
    Array.isArray(allowedIds) && allowedIds.length > 0
      ? new Set(allowedIds)
      : new Set(MENU_SPECS.map((m) => m.id));
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: ROOT_MENU_ID,
      title: 'CopyDeck — Paste Field',
      contexts: ['editable']
    });
    for (const item of MENU_SPECS) {
      if (!allowSet.has(item.id)) continue;
      chrome.contextMenus.create({
        id: `copydeck_${item.id}`,
        parentId: ROOT_MENU_ID,
        title: item.title,
        contexts: ['editable']
      });
    }
    const extraFields = Array.isArray(customFields)
      ? customFields.filter((cf) => cf && cf.id && cf.label && cf.value).slice(0, 8)
      : [];
    for (const cf of extraFields) {
      chrome.contextMenus.create({
        id: `copydeck_cf_${cf.id}`,
        parentId: ROOT_MENU_ID,
        title: String(cf.label).slice(0, 40),
        contexts: ['editable']
      });
    }
  });
}

function insertTextIntoFocusedElement(textToInsert) {
  const el = document.activeElement;
  if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA' && !el.isContentEditable)) {
    return false;
  }

  if (el.isContentEditable) {
    document.execCommand('insertText', false, textToInsert);
    return true;
  }

  const start = typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
  const end = typeof el.selectionEnd === 'number' ? el.selectionEnd : el.value.length;
  const nextVal = el.value.slice(0, start) + textToInsert + el.value.slice(end);

  const proto =
    el.tagName === 'TEXTAREA'
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor && typeof descriptor.set === 'function') {
    descriptor.set.call(el, nextVal);
  } else {
    el.value = nextVal;
  }

  const cursorPos = start + textToInsert.length;
  if (typeof el.setSelectionRange === 'function') {
    el.setSelectionRange(cursorPos, cursorPos);
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

async function syncContextMenus() {
  let allowedIds = null;
  let customFields = [];
  try {
    const Storage = globalThis.MyDataStorage;
    if (Storage && typeof Storage.loadSettings === 'function') {
      const settings = await Storage.loadSettings();
      if (settings && settings.enableContextMenu === false) {
        chrome.contextMenus.removeAll();
        return;
      }
      if (settings && Array.isArray(settings.contextMenuFields)) {
        allowedIds = settings.contextMenuFields;
      }
    }
    if (Storage && typeof Storage.loadProfile === 'function') {
      const lockStatus = await Storage.getAppLockStatus();
      if (!lockStatus.enabled || lockStatus.unlocked) {
        const prof = await Storage.loadProfile();
        customFields = prof && Array.isArray(prof.customFields) ? prof.customFields : [];
      }
    }
  } catch {
    // Fallback to default menus cleanly
  }
  rebuildContextMenus(allowedIds, customFields);
}

async function syncFormDetectorScripts() {
  if (
    typeof chrome === 'undefined' ||
    !chrome.scripting ||
    !chrome.scripting.registerContentScripts ||
    !chrome.permissions ||
    !chrome.permissions.getAll
  ) {
    return;
  }
  const Storage = globalThis.MyDataStorage;
  if (!Storage) return;

  try {
    await chrome.scripting.unregisterContentScripts({ ids: [DETECTOR_SCRIPT_ID] });
  } catch {
    // Ignore when not registered
  }

  const settings = await Storage.loadSettings();
  const mode = settings.formSuggestMode || 'off';
  if (mode === 'off' || (!settings.suggestBanner && !settings.suggestInlineChip)) {
    return;
  }

  const perms = await new Promise((resolve) => {
    chrome.permissions.getAll((p) => resolve(p || { origins: [] }));
  });
  const grantedOrigins = Array.isArray(perms.origins) ? perms.origins : [];
  const hasAllHttps =
    grantedOrigins.includes('<all_urls>') ||
    (grantedOrigins.includes('https://*/*') && grantedOrigins.includes('http://*/*')) ||
    grantedOrigins.includes('https://*/*');

  let matches = [];
  if (mode === 'all_sites') {
    if (hasAllHttps) {
      matches = ['https://*/*', 'http://*/*'];
    } else {
      matches = grantedOrigins.filter((o) => /^https?:\/\//.test(o));
    }
  } else if (mode === 'selected_sites') {
    const allowedHosts = settings.allowedSuggestDomains || [];
    allowedHosts.forEach((host) => {
      if (hasAllHttps) {
        matches.push(`https://${host}/*`, `https://*.${host}/*`, `http://${host}/*`, `http://*.${host}/*`);
      } else {
        if (grantedOrigins.some((o) => o === `https://${host}/*` || o === `https://*.${host}/*`)) {
          matches.push(`https://${host}/*`, `https://*.${host}/*`);
        }
        if (grantedOrigins.some((o) => o === `http://${host}/*` || o === `http://*.${host}/*`)) {
          matches.push(`http://${host}/*`, `http://*.${host}/*`);
        }
      }
    });
  }

  matches = Array.from(new Set(matches));
  if (matches.length === 0) return;

  try {
    await chrome.scripting.registerContentScripts([
      {
        id: DETECTOR_SCRIPT_ID,
        matches,
        js: ['src/autofill.js', 'src/content_detector.js'],
        runAt: 'document_idle',
        allFrames: false
      }
    ]);
  } catch {
    // Ignore duplicate or invalid match registrations safely
  }
}

function isDomainListed(hostname, domainList) {
  const host = String(hostname || '').toLowerCase();
  if (!host || !Array.isArray(domainList)) return false;
  return domainList.some((d) => host === d || host.endsWith(`.${d}`));
}

async function resolveProfileForPage(store, requestedProfileId) {
  const profiles = (store && Array.isArray(store.profiles) && store.profiles) || [];
  const chosen =
    (requestedProfileId && profiles.find((p) => p.id === requestedProfileId)) ||
    profiles.find((p) => p.id === (store && store.activeProfileId)) ||
    profiles[0];
  return chosen || null;
}

async function syncFollowUpBadge() {
  if (typeof chrome === 'undefined' || !chrome.action || !chrome.action.setBadgeText) return;
  try {
    const Storage = globalThis.MyDataStorage;
    if (!Storage) return;
    const lockStatus = await Storage.getAppLockStatus();
    if (lockStatus.enabled && !lockStatus.unlocked) {
      chrome.action.setBadgeText({ text: '' });
      return;
    }
    const log = await Storage.loadAppliedLog();
    const stats = Storage.computeAppliedStats(log);
    const due = Number(stats && stats.dueFollowUps) || 0;
    chrome.action.setBadgeText({ text: due > 0 ? String(due) : '' });
    if (due > 0 && chrome.action.setBadgeBackgroundColor) {
      chrome.action.setBadgeBackgroundColor({ color: '#d97706' });
    }
  } catch {
    // Ignore badge update failures cleanly
  }
}

chrome.runtime.onInstalled.addListener(() => {
  syncContextMenus();
  syncFormDetectorScripts();
  syncFollowUpBadge();
});

chrome.runtime.onStartup.addListener(() => {
  syncContextMenus();
  syncFormDetectorScripts();
  syncFollowUpBadge();
});

if (typeof chrome !== 'undefined' && chrome.permissions) {
  if (chrome.permissions.onAdded) {
    chrome.permissions.onAdded.addListener(() => syncFormDetectorScripts());
  }
  if (chrome.permissions.onRemoved) {
    chrome.permissions.onRemoved.addListener(() => syncFormDetectorScripts());
  }
}

if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    const Storage = globalThis.MyDataStorage;
    if (!Storage) return;
    if (
      areaName === 'local' &&
      (changes[Storage.SETTINGS_KEY] ||
        changes[Storage.PROFILES_KEY] ||
        changes[Storage.STORAGE_KEY] ||
        changes[Storage.LOCKED_VAULT_KEY] ||
        changes[Storage.LOCK_META_KEY] ||
        changes[Storage.APPLIED_LOG_KEY])
    ) {
      syncContextMenus();
      syncFollowUpBadge();
      if (changes[Storage.SETTINGS_KEY] || changes[Storage.LOCK_META_KEY]) {
        syncFormDetectorScripts();
      }
    } else if (areaName === 'session' && changes[Storage.SESSION_PASS_KEY]) {
      syncContextMenus();
      syncFollowUpBadge();
    }
  });
}

if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || typeof msg !== 'object') return false;
    const Storage = globalThis.MyDataStorage;
    const Autofill = globalThis.CopyDeckAutofill;
    const Core = globalThis.MyDataCore;
    if (!Storage || !Autofill || !Core) return false;

    if (msg.type === 'COPYDECK_FORM_PROBE') {
      (async () => {
        const settings = await Storage.loadSettings();
        const host = Storage.normalizeDomainHost(msg.hostname || '');
        if (settings.formSuggestMode === 'off' || isDomainListed(host, settings.ignoredSuggestDomains)) {
          sendResponse({ showBanner: false, showInline: false });
          return;
        }
        if (
          settings.formSuggestMode === 'selected_sites' &&
          !isDomainListed(host, settings.allowedSuggestDomains)
        ) {
          sendResponse({ showBanner: false, showInline: false });
          return;
        }

        const lockStatus = await Storage.getAppLockStatus();
        if (lockStatus.enabled && !lockStatus.unlocked) {
          sendResponse({
            showBanner: Boolean(settings.suggestBanner),
            showInline: Boolean(settings.suggestInlineChip),
            locked: true,
            fillableCount: Array.isArray(msg.matchedKeys) ? msg.matchedKeys.length : 0
          });
          return;
        }

        const [store, context, dateFormat] = await Promise.all([
          Storage.loadProfilesStore(),
          Storage.loadContext(),
          Storage.loadDateFormat()
        ]);
        const active = await resolveProfileForPage(store);
        const values = Autofill.filterAutofillValues(
          Autofill.buildAutofillValues(active ? active.data : Core.createEmptyProfile(), {
            ...context,
            dateFormat
          }),
          settings,
          settings.privacyBlurFields
        );
        const matchedKeys = Array.isArray(msg.matchedKeys) ? msg.matchedKeys : [];
        const fillableCount = matchedKeys.filter((k) => Boolean(values[k])).length;

        sendResponse({
          showBanner: Boolean(settings.suggestBanner) && fillableCount > 0,
          showInline: Boolean(settings.suggestInlineChip),
          locked: false,
          activeProfileId: active ? active.id : 'default',
          activeProfileName: active ? active.name : 'Default',
          profiles: (store.profiles || []).map((p) => ({ id: p.id, name: p.name })),
          fillableCount
        });
      })().catch(() => sendResponse({ showBanner: false, showInline: false }));
      return true;
    }

    if (msg.type === 'COPYDECK_IGNORE_HOST') {
      (async () => {
        const host = Storage.normalizeDomainHost(msg.hostname || '');
        if (!host) {
          sendResponse({ ok: false });
          return;
        }
        const settings = await Storage.loadSettings();
        const next = Array.from(new Set([...(settings.ignoredSuggestDomains || []), host]));
        await Storage.saveSettings({ ...settings, ignoredSuggestDomains: next });
        sendResponse({ ok: true });
      })().catch(() => sendResponse({ ok: false }));
      return true;
    }

    if (msg.type === 'COPYDECK_FILL_FROM_PAGE') {
      (async () => {
        if (!sender || !sender.tab || !sender.tab.id) {
          sendResponse({ filledCount: 0 });
          return;
        }
        const lockStatus = await Storage.getAppLockStatus();
        if (lockStatus.enabled && !lockStatus.unlocked) {
          if (chrome.action && chrome.action.openPopup) {
            chrome.action.openPopup().catch(() => {});
          }
          sendResponse({ locked: true, filledCount: 0 });
          return;
        }
        const [store, context, dateFormat, settings] = await Promise.all([
          Storage.loadProfilesStore(),
          Storage.loadContext(),
          Storage.loadDateFormat(),
          Storage.loadSettings()
        ]);
        const chosen = await resolveProfileForPage(store, msg.profileId);
        const profile = chosen ? chosen.data : Core.createEmptyProfile();
        const renderCtx = { ...context, dateFormat };
        let values = Autofill.filterAutofillValues(
          Autofill.buildAutofillValues(profile, renderCtx),
          settings,
          settings.privacyBlurFields
        );
        if (msg.singleKey) {
          values = values[msg.singleKey] ? { [msg.singleKey]: values[msg.singleKey] } : {};
        }
        const customRules = msg.singleKey
          ? []
          : Autofill.buildCustomMappingRules(
              profile,
              settings,
              renderCtx,
              settings.privacyBlurFields
            );
        const rules = Autofill.getSerializableRules();
        const fillOptions = {
          overwriteExisting: Boolean(msg.singleKey || settings.autofillOverwrite),
          preferRawPhone: Boolean(settings.autofillPhoneDigits),
          customRules
        };
        const results = await chrome.scripting.executeScript({
          target: {
            tabId: sender.tab.id,
            frameIds: sender.frameId !== undefined ? [sender.frameId] : undefined
          },
          func: Autofill.runPageAutofillInTab,
          args: [values, rules, fillOptions]
        });
        const res = results && results[0] && results[0].result;
        const filledCount = res && typeof res.filledCount === 'number' ? res.filledCount : 0;

        if (filledCount > 0 && !msg.singleKey && settings.autoLogOnFill) {
          let company = String(context.company || '').trim();
          let role = String(context.role || '').trim();
          const url = sender.tab.url || '';
          if (!company && url) {
            try {
              const extracted = await chrome.scripting.executeScript({
                target: { tabId: sender.tab.id },
                func: Autofill.extractJobInfoFromTab
              });
              const info = (extracted && extracted[0] && extracted[0].result) || {};
              company = info.company || new URL(url).hostname.replace(/^www\./, '');
              if (!role) role = info.role || '';
            } catch {
              // ignore extraction failure
            }
          }
          if (company) {
            const log = await Storage.loadAppliedLog();
            const nowIso = new Date().toISOString();
            log.unshift({
              id: `app-${Date.now().toString(36)}`,
              company,
              role,
              url,
              profileName: chosen ? chosen.name : 'Default',
              status: 'Applied',
              appliedAt: nowIso,
              followUpDate: '',
              notes: '',
              stageHistory: [{ status: 'Applied', at: nowIso }]
            });
            await Storage.saveAppliedLog(log);
          }
        }

        sendResponse({
          filledCount,
          filledLabels: (res && res.filledLabels) || []
        });
      })().catch(() => sendResponse({ filledCount: 0 }));
      return true;
    }

    return false;
  });
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!info.menuItemId || !String(info.menuItemId).startsWith('copydeck_') || !tab || !tab.id) {
    return;
  }
  const key = String(info.menuItemId).slice('copydeck_'.length);
  const Storage = globalThis.MyDataStorage;
  const lockStatus = await Storage.getAppLockStatus();
  if (lockStatus.enabled && !lockStatus.unlocked) {
    return;
  }
  const [profile, context, dateFormat] = await Promise.all([
    Storage.loadProfile(),
    Storage.loadContext(),
    Storage.loadDateFormat()
  ]);
  const value = resolveMenuValue(key, profile, context, dateFormat);
  if (!value) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: info.frameId !== undefined ? [info.frameId] : undefined },
      func: insertTextIntoFocusedElement,
      args: [value]
    });
  } catch {
    // Ignore restricted chrome:// or extension pages where scripting is disallowed
  }
});
