(function (root, factory) {
  const core = root.MyDataCore || (typeof require === 'function' ? require('./schema.js') : null);
  const cryptoApi =
    root.CopyDeckCrypto || (typeof require === 'function' ? require('./crypto.js') : null);
  const api = factory(core, cryptoApi);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.MyDataStorage = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Core, CryptoApi) {
  'use strict';

  const STORAGE_KEY = 'mydata_profile_v1';
  const PROFILES_KEY = 'copydeck_profiles_v1';
  const CONTEXT_KEY = 'mydata_context_v1';
  const THEME_KEY = 'mydata_theme_v1';
  const DATE_FORMAT_KEY = 'copydeck_date_format_v1';
  const APPLIED_LOG_KEY = 'copydeck_applied_log_v1';
  const SNAPSHOTS_KEY = 'copydeck_snapshots_v1';
  const MAX_SNAPSHOTS = 5;
  const LOCK_META_KEY = 'copydeck_app_lock_v1';
  const LOCKED_VAULT_KEY = 'copydeck_locked_vault_v1';
  const SESSION_PASS_KEY = 'copydeck_session_passphrase_v1';
  const SETTINGS_KEY = 'copydeck_settings_v1';
  const PRIVACY_KEY_VERIFIER_KEY = 'copydeck_privacy_key_v1';

  const PRIVACY_BLUR_GROUPS = Object.freeze([
    {
      id: 'personal',
      label: 'Personal Details',
      fields: [
        { id: 'personal.title', label: 'Title' },
        { id: 'personal.name', label: 'Full / First / Last Name' },
        { id: 'personal.email', label: 'Email' },
        { id: 'personal.mobile', label: 'Phone' },
        { id: 'personal.dob', label: 'Date of Birth' },
        { id: 'personal.address', label: 'Full Address' },
        { id: 'personal.city', label: 'City' },
        { id: 'personal.state', label: 'State' },
        { id: 'personal.postalCode', label: 'Postal / ZIP' },
        { id: 'personal.country', label: 'Country' }
      ]
    },
    {
      id: 'education',
      label: 'Education',
      fields: [
        { id: 'edu.institution', label: 'School / University' },
        { id: 'edu.location', label: 'Campus Location' },
        { id: 'edu.degree', label: 'Degree & Branch' },
        { id: 'edu.dates', label: 'Joining & Passing Dates' },
        { id: 'edu.score', label: 'CGPA / Percentage' },
        { id: 'edu.subjectMarks', label: 'Subject Marks' }
      ]
    },
    {
      id: 'experience',
      label: 'Work Experience',
      fields: [
        { id: 'exp.company', label: 'Company' },
        { id: 'exp.role', label: 'Role / Title' },
        { id: 'exp.dates', label: 'Dates & Duration' },
        { id: 'exp.location', label: 'Location' },
        { id: 'exp.description', label: 'Description' }
      ]
    },
    {
      id: 'links',
      label: 'Links & Socials',
      fields: [
        { id: 'links.linkedin', label: 'LinkedIn' },
        { id: 'links.github', label: 'GitHub' },
        { id: 'links.portfolio', label: 'Portfolio' },
        { id: 'links.twitter', label: 'X / Twitter' },
        { id: 'links.other', label: 'Other Links' }
      ]
    },
    {
      id: 'skills',
      label: 'Technical Skills',
      fields: [
        { id: 'skills.all', label: 'Combined Skills' },
        { id: 'skills.languages', label: 'Languages' },
        { id: 'skills.frontend', label: 'Frontend' },
        { id: 'skills.backend', label: 'Backend' },
        { id: 'skills.frameworks', label: 'Frameworks' },
        { id: 'skills.tools', label: 'Tools & Cloud' },
        { id: 'skills.coreCs', label: 'Core CS' },
        { id: 'skills.other', label: 'Other Skills' }
      ]
    },
    {
      id: 'projects',
      label: 'Projects',
      fields: [
        { id: 'proj.name', label: 'Project Name' },
        { id: 'proj.techStack', label: 'Tech Stack' },
        { id: 'proj.urls', label: 'Live & Repo URLs' },
        { id: 'proj.description', label: 'Description' }
      ]
    },
    {
      id: 'oss',
      label: 'Open Source',
      fields: [
        { id: 'oss.project', label: 'Repo / Project' },
        { id: 'oss.role', label: 'Role / Type' },
        { id: 'oss.url', label: 'PR / Repo URL' },
        { id: 'oss.description', label: 'Description' }
      ]
    },
    {
      id: 'certifications',
      label: 'Certifications',
      fields: [
        { id: 'cert.name', label: 'Cert Name' },
        { id: 'cert.issuer', label: 'Issuer' },
        { id: 'cert.issueDate', label: 'Issue Date' },
        { id: 'cert.credentialId', label: 'Credential ID' },
        { id: 'cert.credentialUrl', label: 'Credential URL' }
      ]
    },
    {
      id: 'prompts',
      label: 'Prompts & Answers',
      fields: [
        { id: 'prompts.whyJoin', label: 'Why I Want to Join' },
        { id: 'prompts.strengths', label: "What I'm Good At" },
        { id: 'prompts.custom', label: 'Custom Prompts' }
      ]
    },
    {
      id: 'custom',
      label: 'Custom Data',
      fields: [
        { id: 'custom.fields', label: 'Custom Fields' },
        { id: 'custom.sections', label: 'Custom Sections' }
      ]
    },
    {
      id: 'applied',
      label: 'Applied Tracker',
      fields: [
        { id: 'applied.company', label: 'Company & Role' },
        { id: 'applied.meta', label: 'Profile & Date' },
        { id: 'applied.url', label: 'Job URL' }
      ]
    }
  ]);

  const PRIVACY_BLUR_OPTIONS = Object.freeze(
    PRIVACY_BLUR_GROUPS.flatMap((g) => g.fields)
  );

  const DEFAULT_BLUR_FIELDS = Object.freeze([
    'personal.email',
    'personal.mobile',
    'personal.dob',
    'personal.address',
    'personal.city',
    'personal.state',
    'personal.postalCode',
    'personal.country',
    'edu.score',
    'edu.subjectMarks',
    'cert.credentialId',
    'applied.company',
    'applied.meta',
    'applied.url'
  ]);

  const LEGACY_BLUR_ALIASES = {
    name: ['personal.title', 'personal.name'],
    email: ['personal.email'],
    mobile: ['personal.mobile'],
    dob: ['personal.dob'],
    address: ['personal.address'],
    location: ['personal.city', 'personal.state', 'personal.postalCode', 'personal.country'],
    education: ['edu.institution', 'edu.location', 'edu.degree', 'edu.dates'],
    scores: ['edu.score', 'edu.subjectMarks'],
    experience: ['exp.company', 'exp.role', 'exp.dates', 'exp.location', 'exp.description'],
    skills: ['skills.all', 'skills.languages', 'skills.frontend', 'skills.backend', 'skills.frameworks', 'skills.tools', 'skills.coreCs', 'skills.other'],
    links: ['links.linkedin', 'links.github', 'links.portfolio', 'links.twitter', 'links.other'],
    projects: ['proj.name', 'proj.techStack', 'proj.urls', 'proj.description'],
    oss: ['oss.project', 'oss.role', 'oss.url', 'oss.description'],
    certifications: ['cert.name', 'cert.issuer', 'cert.issueDate', 'cert.credentialUrl'],
    credIds: ['cert.credentialId'],
    prompts: ['prompts.whyJoin', 'prompts.strengths', 'prompts.custom'],
    custom: ['custom.fields', 'custom.sections'],
    applied: ['applied.company', 'applied.meta', 'applied.url']
  };

  const VALID_BLUR_IDS = new Set(PRIVACY_BLUR_OPTIONS.map((o) => o.id));

  const VALID_DEFAULT_CATEGORIES = new Set([
    'all',
    'pinned',
    'personal',
    'links',
    'education',
    'experience',
    'skills',
    'projects',
    'oss',
    'certifications',
    'prompts',
    'custom'
  ]);

  const CONTEXT_MENU_OPTIONS = Object.freeze([
    { id: 'fullName', label: 'Full Name' },
    { id: 'firstName', label: 'First Name' },
    { id: 'lastName', label: 'Last Name' },
    { id: 'email', label: 'Email Address' },
    { id: 'mobile', label: 'Mobile Number' },
    { id: 'linkedin', label: 'LinkedIn URL' },
    { id: 'github', label: 'GitHub URL' },
    { id: 'portfolio', label: 'Portfolio URL' },
    { id: 'address', label: 'Full Address' },
    { id: 'dob', label: 'Date of Birth' },
    { id: 'college', label: 'University / College' },
    { id: 'collegeCgpa', label: 'College CGPA' },
    { id: 'tenthScore', label: '10th Score' },
    { id: 'twelfthScore', label: '12th Score' },
    { id: 'skills', label: 'All Technical Skills' },
    { id: 'whyJoin', label: 'Why I Want to Join' },
    { id: 'strengths', label: "What I'm Good At" }
  ]);
  const DEFAULT_CONTEXT_MENU_FIELDS = Object.freeze(CONTEXT_MENU_OPTIONS.map((o) => o.id));
  const VALID_CONTEXT_MENU_IDS = new Set(DEFAULT_CONTEXT_MENU_FIELDS);

  const SUGGEST_ATS_PRESETS = Object.freeze([
    'docs.google.com',
    'boards.greenhouse.io',
    'jobs.lever.co',
    'myworkdayjobs.com',
    'jobs.ashbyhq.com',
    'wellfound.com',
    'linkedin.com',
    'indeed.com'
  ]);

  function normalizeDomainHost(raw) {
    const text = String(raw || '').trim().toLowerCase();
    if (!text) return '';
    let host = text;
    if (/^[a-z]+:\/\//.test(text)) {
      try {
        host = new URL(text).hostname.toLowerCase();
      } catch {
        return '';
      }
    } else {
      host = text.replace(/\/.*$/, '').replace(/:\d+$/, '');
    }
    host = host.replace(/^www\./, '').replace(/^\*\./, '');
    if (!host || !/^[a-z0-9.-]+$/.test(host) || !host.includes('.')) {
      return '';
    }
    return host;
  }

  const HIDEABLE_SECTIONS = Object.freeze([
    { id: 'tenth', label: '10th Standard' },
    { id: 'twelfth', label: '12th Standard' },
    { id: 'experience', label: 'Work Experience' },
    { id: 'skills', label: 'Technical Skills' },
    { id: 'projects', label: 'Projects' },
    { id: 'oss', label: 'Open Source' },
    { id: 'certifications', label: 'Certifications' },
    { id: 'prompts', label: 'Prompts & Answers' },
    { id: 'custom', label: 'Custom Fields & Sections' }
  ]);
  const VALID_HIDEABLE_SECTIONS = new Set(HIDEABLE_SECTIONS.map((s) => s.id));

  const DEFAULT_SETTINGS = Object.freeze({
    privacyBlur: false,
    privacyBlurFields: DEFAULT_BLUR_FIELDS,
    blockBlurredCopy: false,
    blurOnOpen: false,
    autoLockTimeoutMin: 0,
    copyToastMode: 'full',
    redactCopyToasts: false,
    autoClearClipboardSec: 0,
    skipSensitiveAutofill: false,
    enableContextMenu: true,
    contextMenuFields: DEFAULT_CONTEXT_MENU_FIELDS,
    defaultView: 'index',
    defaultCategory: 'all',
    uiScale: 'default',
    showCategoryBar: true,
    openContextOnStart: false,
    wideView: false,
    compactDensity: false,
    showShortcutBadges: true,
    expandMultilineByDefault: false,
    hideEmptyFields: false,
    trimCopiedText: true,
    singleLineCopy: false,
    enableNumberShortcuts: true,
    autofillOverwrite: false,
    autofillPrompts: true,
    autofillCustomFields: true,
    autofillPhoneDigits: false,
    confirmOverwriteFill: false,
    closePopupAfterFill: false,
    autoLogOnFill: false,
    respectBlurOnAutofill: false,
    skipExperienceAutofill: false,
    autofillMappings: [],
    domainProfileRules: [],
    autoSwitchProfileByDomain: true,
    hiddenSections: [],
    lastSeenVersion: '',
    formSuggestMode: 'off',
    suggestBanner: true,
    suggestInlineChip: true,
    allowedSuggestDomains: [],
    ignoredSuggestDomains: []
  });

  let sessionMemoryPass = '';
  let vaultWriteQueue = Promise.resolve();
  let localStoreWriteQueue = Promise.resolve();

  function queueLocalStoreWrite(fn) {
    const next = localStoreWriteQueue.then(() => fn());
    localStoreWriteQueue = next.catch(() => {});
    return next;
  }

  function hasChromeStorage() {
    return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  }

  function hasChromeSessionStorage() {
    return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.session;
  }

  async function readRaw(key) {
    if (hasChromeStorage()) {
      return new Promise((resolve, reject) => {
        chrome.storage.local.get([key], (result) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }
          resolve(result ? result[key] : undefined);
        });
      });
    }
    try {
      const raw = globalThis.localStorage ? globalThis.localStorage.getItem(key) : null;
      return raw ? JSON.parse(raw) : undefined;
    } catch {
      return undefined;
    }
  }

  async function writeRaw(key, value) {
    if (hasChromeStorage()) {
      return new Promise((resolve, reject) => {
        chrome.storage.local.set({ [key]: value }, () => {
          if (chrome.runtime && chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }
          resolve();
        });
      });
    }
    if (globalThis.localStorage) {
      globalThis.localStorage.setItem(key, JSON.stringify(value));
    }
  }

  async function removeRaw(keys) {
    const keyList = Array.isArray(keys) ? keys : [keys];
    if (hasChromeStorage()) {
      return new Promise((resolve, reject) => {
        chrome.storage.local.remove(keyList, () => {
          if (chrome.runtime && chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }
          resolve();
        });
      });
    }
    if (globalThis.localStorage) {
      keyList.forEach((k) => globalThis.localStorage.removeItem(k));
    }
  }

  async function getSessionPassphrase() {
    if (hasChromeSessionStorage()) {
      return new Promise((resolve) => {
        chrome.storage.session.get([SESSION_PASS_KEY], (res) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            resolve(sessionMemoryPass);
            return;
          }
          const val = res && typeof res[SESSION_PASS_KEY] === 'string' ? res[SESSION_PASS_KEY] : '';
          resolve(val || sessionMemoryPass);
        });
      });
    }
    return sessionMemoryPass;
  }

  async function setSessionPassphrase(passphrase) {
    sessionMemoryPass = String(passphrase || '');
    if (hasChromeSessionStorage()) {
      return new Promise((resolve) => {
        chrome.storage.session.set({ [SESSION_PASS_KEY]: sessionMemoryPass }, () => resolve());
      });
    }
  }

  async function clearSessionPassphrase() {
    sessionMemoryPass = '';
    if (hasChromeSessionStorage()) {
      return new Promise((resolve) => {
        chrome.storage.session.remove([SESSION_PASS_KEY], () => resolve());
      });
    }
  }

  function normalizeAppliedEntries(entries) {
    if (!Array.isArray(entries)) return [];
    return entries
      .filter((item) => item && typeof item === 'object')
      .map((item, idx) => {
        const status = APPLICATION_STATUSES.includes(item.status) ? item.status : 'Applied';
        const appliedAt =
          typeof item.appliedAt === 'string' && item.appliedAt.trim()
            ? item.appliedAt.trim()
            : new Date().toISOString();
        const stageHistory = Array.isArray(item.stageHistory)
          ? item.stageHistory
              .filter((st) => st && typeof st === 'object' && APPLICATION_STATUSES.includes(st.status))
              .map((st) => ({
                status: st.status,
                at: typeof st.at === 'string' && st.at.trim() ? st.at.trim() : appliedAt
              }))
          : [{ status, at: appliedAt }];
        return {
          id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `app-${idx + 1}`,
          company: typeof item.company === 'string' ? item.company : '',
          role: typeof item.role === 'string' ? item.role : '',
          url: typeof item.url === 'string' ? item.url : '',
          profileName: typeof item.profileName === 'string' ? item.profileName : 'Default',
          status,
          appliedAt,
          followUpDate: typeof item.followUpDate === 'string' ? item.followUpDate.trim() : '',
          notes: typeof item.notes === 'string' ? item.notes : '',
          stageHistory: stageHistory.length > 0 ? stageHistory : [{ status, at: appliedAt }]
        };
      });
  }

  function normalizeJobUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return '';
    try {
      const u = new URL(raw);
      return `${u.origin}${u.pathname}`.replace(/\/+$/, '').toLowerCase();
    } catch {
      return raw.toLowerCase().replace(/\/+$/, '');
    }
  }

  function findDuplicateApplications(entries, query) {
    const q = query && typeof query === 'object' ? query : {};
    const normUrl = normalizeJobUrl(q.url);
    const cleanCompany = String(q.company || '').trim().toLowerCase();
    const cleanRole = String(q.role || '').trim().toLowerCase();
    return (entries || []).filter((item) => {
      const itemUrl = normalizeJobUrl(item.url);
      if (normUrl && itemUrl && itemUrl === normUrl) return true;
      const itemComp = String(item.company || '').trim().toLowerCase();
      if (!cleanCompany || !itemComp || itemComp !== cleanCompany) return false;
      const itemRole = String(item.role || '').trim().toLowerCase();
      return !cleanRole || !itemRole || itemRole === cleanRole;
    });
  }

  function computeAppliedStats(entries, todayIso) {
    const list = Array.isArray(entries) ? entries : [];
    const today = typeof todayIso === 'string' && todayIso ? todayIso : new Date().toISOString().slice(0, 10);
    const nowMs = new Date(`${today}T00:00:00Z`).getTime() || Date.now();
    const weekAgoMs = nowMs - 7 * 86400000;
    let last7Days = 0;
    let interviews = 0;
    let offers = 0;
    let dueFollowUps = 0;
    list.forEach((item) => {
      const st = item.status || 'Applied';
      if (st === 'Interview') interviews += 1;
      if (st === 'Offer') offers += 1;
      const appDateMs = Date.parse(item.appliedAt || '');
      if (!Number.isNaN(appDateMs) && appDateMs >= weekAgoMs) {
        last7Days += 1;
      }
      if (item.followUpDate && item.followUpDate <= today && st !== 'Rejected' && st !== 'Offer') {
        dueFollowUps += 1;
      }
    });
    const total = list.length;
    const responseRatePct = total > 0 ? Math.round(((interviews + offers) / total) * 100) : 0;
    return { total, last7Days, interviews, offers, dueFollowUps, responseRatePct };
  }

  function normalizeContextObj(raw) {
    if (!raw || typeof raw !== 'object') {
      return { company: '', role: '' };
    }
    return {
      company: typeof raw.company === 'string' ? raw.company : '',
      role: typeof raw.role === 'string' ? raw.role : ''
    };
  }

  async function isAppLockEnabled() {
    const meta = await readRaw(LOCK_META_KEY);
    return Boolean(meta && meta.enabled);
  }

  async function getAppLockStatus() {
    const enabled = await isAppLockEnabled();
    if (!enabled) {
      return { enabled: false, unlocked: true };
    }
    const pass = await getSessionPassphrase();
    return { enabled: true, unlocked: Boolean(pass) };
  }

  async function readUnlockedVault() {
    if (!CryptoApi) {
      throw new Error('Crypto module is unavailable.');
    }
    const passphrase = await getSessionPassphrase();
    if (!passphrase) {
      throw new Error('APP_LOCKED');
    }
    const envelope = await readRaw(LOCKED_VAULT_KEY);
    if (!envelope) {
      return {
        profilesStore: normalizeProfilesStore(null, null),
        appliedLog: [],
        context: { company: '', role: '' }
      };
    }
    const plain = await CryptoApi.decryptText(envelope, passphrase);
    const parsed = JSON.parse(plain);
    return {
      profilesStore: normalizeProfilesStore(parsed.profilesStore, null),
      appliedLog: normalizeAppliedEntries(parsed.appliedLog),
      context: normalizeContextObj(parsed.context),
      snapshots: normalizeSnapshots(parsed.snapshots)
    };
  }

  async function writeLockedVault(vaultObj, passphrase) {
    if (!CryptoApi) {
      throw new Error('Crypto module is unavailable.');
    }
    const envelopeText = await CryptoApi.encryptText(
      JSON.stringify({
        app: 'CopyDeck',
        vaultVersion: 1,
        profilesStore: normalizeProfilesStore(vaultObj.profilesStore, null),
        appliedLog: normalizeAppliedEntries(vaultObj.appliedLog),
        context: normalizeContextObj(vaultObj.context),
        snapshots: normalizeSnapshots(vaultObj.snapshots)
      }),
      passphrase
    );
    await writeRaw(LOCKED_VAULT_KEY, envelopeText);
  }

  function queueVaultWrite(updater) {
    const next = vaultWriteQueue.then(async () => {
      const passphrase = await getSessionPassphrase();
      if (!passphrase) {
        throw new Error('APP_LOCKED');
      }
      const vault = await readUnlockedVault();
      const updated = updater(vault);
      await writeLockedVault(updated, passphrase);
      return updated;
    });
    vaultWriteQueue = next.catch(() => {});
    return next;
  }

  async function enableAppLock(passphrase) {
    if (!CryptoApi) {
      throw new Error('Crypto module is unavailable.');
    }
    if (typeof passphrase !== 'string' || passphrase.length < 4) {
      throw new Error('Passphrase or PIN must be at least 4 characters.');
    }
    const status = await getAppLockStatus();
    if (status.enabled && !status.unlocked) {
      throw new Error('Unlock CopyDeck before changing App Lock.');
    }
    const sourceVault = status.enabled
      ? await readUnlockedVault()
      : {
          profilesStore: normalizeProfilesStore(await readRaw(PROFILES_KEY), await readRaw(STORAGE_KEY)),
          appliedLog: normalizeAppliedEntries(await readRaw(APPLIED_LOG_KEY)),
          context: normalizeContextObj(await readRaw(CONTEXT_KEY)),
          snapshots: normalizeSnapshots(await readRaw(SNAPSHOTS_KEY))
        };

    await writeLockedVault(sourceVault, passphrase);
    await writeRaw(LOCK_META_KEY, { enabled: true, updatedAt: new Date().toISOString() });
    await setSessionPassphrase(passphrase);
    await removeRaw([STORAGE_KEY, PROFILES_KEY, APPLIED_LOG_KEY, CONTEXT_KEY, SNAPSHOTS_KEY]);
    return sourceVault;
  }

  async function unlockApp(passphrase) {
    if (!CryptoApi) {
      throw new Error('Crypto module is unavailable.');
    }
    const envelope = await readRaw(LOCKED_VAULT_KEY);
    if (!envelope) {
      await setSessionPassphrase(passphrase);
      return {
        profilesStore: normalizeProfilesStore(null, null),
        appliedLog: [],
        context: { company: '', role: '' }
      };
    }
    const plain = await CryptoApi.decryptText(envelope, passphrase);
    const parsed = JSON.parse(plain);
    const vault = {
      profilesStore: normalizeProfilesStore(parsed.profilesStore, null),
      appliedLog: normalizeAppliedEntries(parsed.appliedLog),
      context: normalizeContextObj(parsed.context),
      snapshots: normalizeSnapshots(parsed.snapshots)
    };
    await setSessionPassphrase(passphrase);
    return vault;
  }

  async function lockAppNow() {
    await clearSessionPassphrase();
  }

  async function disableAppLock(passphrase) {
    const vault = await unlockApp(passphrase);
    const active =
      vault.profilesStore.profiles.find((p) => p.id === vault.profilesStore.activeProfileId) ||
      vault.profilesStore.profiles[0];
    await Promise.all([
      writeRaw(PROFILES_KEY, vault.profilesStore),
      writeRaw(STORAGE_KEY, active.data),
      writeRaw(APPLIED_LOG_KEY, vault.appliedLog),
      writeRaw(CONTEXT_KEY, vault.context),
      writeRaw(SNAPSHOTS_KEY, vault.snapshots || [])
    ]);
    await removeRaw([LOCK_META_KEY, LOCKED_VAULT_KEY]);
    await clearSessionPassphrase();
    return vault;
  }

  function normalizeProfilesStore(rawStore, legacyProfile) {
    if (
      rawStore &&
      typeof rawStore === 'object' &&
      Array.isArray(rawStore.profiles) &&
      rawStore.profiles.length > 0
    ) {
      const profiles = rawStore.profiles
        .filter((p) => p && typeof p === 'object')
        .map((p, idx) => ({
          id: typeof p.id === 'string' && p.id.trim() ? p.id.trim() : `profile-${idx + 1}`,
          name: typeof p.name === 'string' && p.name.trim() ? p.name.trim() : `Profile ${idx + 1}`,
          data: Core.normalizeProfile(p.data || Core.createEmptyProfile())
        }));
      if (profiles.length > 0) {
        const activeExists = profiles.some((p) => p.id === rawStore.activeProfileId);
        return {
          activeProfileId: activeExists ? rawStore.activeProfileId : profiles[0].id,
          profiles
        };
      }
    }

    let seedData = Core.createEmptyProfile();
    if (legacyProfile) {
      try {
        seedData = Core.normalizeProfile(legacyProfile);
      } catch {
        seedData = Core.createEmptyProfile();
      }
    }
    return {
      activeProfileId: 'default',
      profiles: [{ id: 'default', name: 'Default', data: seedData }]
    };
  }

  async function loadProfilesStore() {
    if (await isAppLockEnabled()) {
      const vault = await readUnlockedVault();
      return vault.profilesStore;
    }
    const [rawStore, legacyProfile] = await Promise.all([
      readRaw(PROFILES_KEY),
      readRaw(STORAGE_KEY)
    ]);
    return normalizeProfilesStore(rawStore, legacyProfile);
  }

  async function saveProfilesStore(store) {
    const normalized = normalizeProfilesStore(store);
    const active =
      normalized.profiles.find((p) => p.id === normalized.activeProfileId) ||
      normalized.profiles[0];
    active.data.updatedAt = new Date().toISOString();
    if (await isAppLockEnabled()) {
      await queueVaultWrite((vault) => ({
        ...vault,
        profilesStore: normalized
      }));
      return normalized;
    }
    return queueLocalStoreWrite(async () => {
      await Promise.all([
        writeRaw(PROFILES_KEY, normalized),
        writeRaw(STORAGE_KEY, active.data)
      ]);
      return normalized;
    });
  }

  async function loadProfile() {
    const store = await loadProfilesStore();
    const active = store.profiles.find((p) => p.id === store.activeProfileId) || store.profiles[0];
    return active.data;
  }

  async function saveProfile(profile) {
    const normalized = Core.normalizeProfile(profile);
    normalized.updatedAt = new Date().toISOString();
    if (await isAppLockEnabled()) {
      await queueVaultWrite((vault) => {
        const nextStore = normalizeProfilesStore(vault.profilesStore, null);
        const idx = nextStore.profiles.findIndex((p) => p.id === nextStore.activeProfileId);
        if (idx >= 0) {
          nextStore.profiles[idx].data = normalized;
        } else {
          nextStore.profiles.unshift({ id: 'default', name: 'Default', data: normalized });
          nextStore.activeProfileId = 'default';
        }
        return {
          ...vault,
          profilesStore: nextStore
        };
      });
      return normalized;
    }
    return queueLocalStoreWrite(async () => {
      const [rawStore, legacyProfile] = await Promise.all([
        readRaw(PROFILES_KEY),
        readRaw(STORAGE_KEY)
      ]);
      const store = normalizeProfilesStore(rawStore, legacyProfile);
      const idx = store.profiles.findIndex((p) => p.id === store.activeProfileId);
      if (idx >= 0) {
        store.profiles[idx].data = normalized;
      } else {
        store.profiles.unshift({ id: 'default', name: 'Default', data: normalized });
        store.activeProfileId = 'default';
      }
      await Promise.all([
        writeRaw(PROFILES_KEY, store),
        writeRaw(STORAGE_KEY, normalized)
      ]);
      return normalized;
    });
  }

  async function loadDateFormat() {
    const raw = await readRaw(DATE_FORMAT_KEY);
    return Core.DATE_FORMATS.includes(raw) ? raw : 'YYYY-MM-DD';
  }

  async function saveDateFormat(fmt) {
    const safe = Core.DATE_FORMATS.includes(fmt) ? fmt : 'YYYY-MM-DD';
    await writeRaw(DATE_FORMAT_KEY, safe);
    return safe;
  }

  const APPLICATION_STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];

  async function loadAppliedLog() {
    if (await isAppLockEnabled()) {
      const vault = await readUnlockedVault();
      return vault.appliedLog;
    }
    const raw = await readRaw(APPLIED_LOG_KEY);
    return normalizeAppliedEntries(raw);
  }

  async function saveAppliedLog(entries) {
    const safe = normalizeAppliedEntries(entries);
    if (await isAppLockEnabled()) {
      await queueVaultWrite((vault) => ({
        ...vault,
        appliedLog: safe
      }));
      return safe;
    }
    await writeRaw(APPLIED_LOG_KEY, safe);
    return safe;
  }

  function normalizeSnapshots(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((s) => s && typeof s === 'object' && s.data && typeof s.data === 'object')
      .slice(0, MAX_SNAPSHOTS)
      .map((s, idx) => ({
        id: typeof s.id === 'string' && s.id.trim() ? s.id.trim() : `snap-${idx + 1}`,
        label: typeof s.label === 'string' && s.label.trim() ? s.label.trim().slice(0, 60) : 'Backup Snapshot',
        profileName: typeof s.profileName === 'string' && s.profileName.trim() ? s.profileName.trim() : 'Default',
        createdAt: typeof s.createdAt === 'string' && s.createdAt ? s.createdAt : new Date().toISOString(),
        data: Core.normalizeProfile(s.data)
      }));
  }

  async function loadSnapshots() {
    if (await isAppLockEnabled()) {
      const vault = await readUnlockedVault();
      return normalizeSnapshots(vault.snapshots);
    }
    return normalizeSnapshots(await readRaw(SNAPSHOTS_KEY));
  }

  async function createSnapshot(label, profileData, profileName) {
    const entry = {
      id: `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      label: typeof label === 'string' && label.trim() ? label.trim().slice(0, 60) : 'Manual Snapshot',
      profileName: typeof profileName === 'string' && profileName.trim() ? profileName.trim() : 'Default',
      createdAt: new Date().toISOString(),
      data: Core.normalizeProfile(profileData || Core.createEmptyProfile())
    };
    if (await isAppLockEnabled()) {
      const updated = await queueVaultWrite((vault) => ({
        ...vault,
        snapshots: [entry, ...normalizeSnapshots(vault.snapshots)].slice(0, MAX_SNAPSHOTS)
      }));
      return normalizeSnapshots(updated.snapshots);
    }
    return queueLocalStoreWrite(async () => {
      const next = [entry, ...normalizeSnapshots(await readRaw(SNAPSHOTS_KEY))].slice(0, MAX_SNAPSHOTS);
      await writeRaw(SNAPSHOTS_KEY, next);
      return next;
    });
  }

  async function deleteSnapshot(snapshotId) {
    if (!snapshotId) return loadSnapshots();
    if (await isAppLockEnabled()) {
      const updated = await queueVaultWrite((vault) => ({
        ...vault,
        snapshots: normalizeSnapshots(vault.snapshots).filter((s) => s.id !== snapshotId)
      }));
      return normalizeSnapshots(updated.snapshots);
    }
    return queueLocalStoreWrite(async () => {
      const next = normalizeSnapshots(await readRaw(SNAPSHOTS_KEY)).filter((s) => s.id !== snapshotId);
      await writeRaw(SNAPSHOTS_KEY, next);
      return next;
    });
  }

  async function loadContext() {
    if (await isAppLockEnabled()) {
      const vault = await readUnlockedVault();
      return vault.context;
    }
    const raw = await readRaw(CONTEXT_KEY);
    return normalizeContextObj(raw);
  }

  async function saveContext(context) {
    const safe = normalizeContextObj(context);
    if (await isAppLockEnabled()) {
      await queueVaultWrite((vault) => ({
        ...vault,
        context: safe
      }));
      return safe;
    }
    await writeRaw(CONTEXT_KEY, safe);
    return safe;
  }

  async function loadTheme() {
    const raw = await readRaw(THEME_KEY);
    if (raw === 'light' || raw === 'dark') {
      return raw;
    }
    return 'system';
  }

  async function saveTheme(theme) {
    const safe = theme === 'light' || theme === 'dark' ? theme : 'system';
    await writeRaw(THEME_KEY, safe);
    return safe;
  }

  function normalizeSettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const autoClearAllowed = [0, 15, 30, 60];
    const clearSec = Number(src.autoClearClipboardSec);
    const autoLockAllowed = [0, 1, 5, 15, 30];
    const lockMin = Number(src.autoLockTimeoutMin);
    const uiScaleAllowed = ['compact', 'default', 'comfortable'];
    const uiScale = uiScaleAllowed.includes(src.uiScale) ? src.uiScale : 'default';
    const toastModes = ['full', 'generic', 'off'];
    const copyToastMode = toastModes.includes(src.copyToastMode)
      ? src.copyToastMode
      : src.redactCopyToasts
        ? 'generic'
        : 'full';
    const defaultView =
      src.defaultView === 'edit' || src.defaultView === 'applied' ? src.defaultView : 'index';
    const rawCategory = String(src.defaultCategory || '').trim();
    const defaultCategory = VALID_DEFAULT_CATEGORIES.has(rawCategory) ? rawCategory : 'all';
    const privacyBlurFields = Array.isArray(src.privacyBlurFields)
      ? Array.from(
          new Set(
            src.privacyBlurFields.flatMap((v) => {
              const id = String(v || '').trim();
              if (VALID_BLUR_IDS.has(id)) return [id];
              if (Object.prototype.hasOwnProperty.call(LEGACY_BLUR_ALIASES, id)) {
                return LEGACY_BLUR_ALIASES[id];
              }
              return [];
            })
          )
        )
      : [...DEFAULT_BLUR_FIELDS];
    return {
      privacyBlur: Boolean(src.privacyBlur),
      privacyBlurFields,
      blockBlurredCopy: Boolean(src.blockBlurredCopy),
      blurOnOpen: Boolean(src.blurOnOpen),
      autoLockTimeoutMin: autoLockAllowed.includes(lockMin) ? lockMin : 0,
      copyToastMode,
      redactCopyToasts: copyToastMode === 'generic',
      autoClearClipboardSec: autoClearAllowed.includes(clearSec) ? clearSec : 0,
      skipSensitiveAutofill: Boolean(src.skipSensitiveAutofill),
      enableContextMenu: src.enableContextMenu === undefined ? true : Boolean(src.enableContextMenu),
      contextMenuFields: Array.isArray(src.contextMenuFields)
        ? Array.from(
            new Set(src.contextMenuFields.map((v) => String(v || '').trim()).filter((id) => VALID_CONTEXT_MENU_IDS.has(id)))
          )
        : [...DEFAULT_CONTEXT_MENU_FIELDS],
      defaultView,
      defaultCategory,
      uiScale,
      showCategoryBar: src.showCategoryBar === undefined ? true : Boolean(src.showCategoryBar),
      openContextOnStart: Boolean(src.openContextOnStart),
      wideView: Boolean(src.wideView),
      compactDensity: Boolean(src.compactDensity),
      showShortcutBadges: src.showShortcutBadges === undefined ? true : Boolean(src.showShortcutBadges),
      expandMultilineByDefault: Boolean(src.expandMultilineByDefault),
      hideEmptyFields: Boolean(src.hideEmptyFields),
      trimCopiedText: src.trimCopiedText === undefined ? true : Boolean(src.trimCopiedText),
      singleLineCopy: Boolean(src.singleLineCopy),
      enableNumberShortcuts: src.enableNumberShortcuts === undefined ? true : Boolean(src.enableNumberShortcuts),
      autofillOverwrite: Boolean(src.autofillOverwrite),
      autofillPrompts: src.autofillPrompts === undefined ? true : Boolean(src.autofillPrompts),
      autofillCustomFields: src.autofillCustomFields === undefined ? true : Boolean(src.autofillCustomFields),
      autofillPhoneDigits: Boolean(src.autofillPhoneDigits),
      confirmOverwriteFill: Boolean(src.confirmOverwriteFill),
      closePopupAfterFill: Boolean(src.closePopupAfterFill),
      autoLogOnFill: Boolean(src.autoLogOnFill),
      respectBlurOnAutofill: Boolean(src.respectBlurOnAutofill),
      skipExperienceAutofill: Boolean(src.skipExperienceAutofill),
      autofillMappings: Array.isArray(src.autofillMappings)
        ? src.autofillMappings
            .filter((m) => m && typeof m === 'object')
            .map((m, i) => ({
              id: typeof m.id === 'string' && m.id.trim() ? m.id.trim() : `map-${i + 1}`,
              pattern: typeof m.pattern === 'string' ? m.pattern.trim() : '',
              value: typeof m.value === 'string' ? m.value : ''
            }))
            .filter((m) => m.pattern && m.value)
        : [],
      domainProfileRules: Array.isArray(src.domainProfileRules)
        ? src.domainProfileRules
            .filter((r) => r && typeof r === 'object')
            .map((r, i) => ({
              id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `dom-${i + 1}`,
              hostPattern: typeof r.hostPattern === 'string' ? r.hostPattern.trim().toLowerCase() : '',
              profileId: typeof r.profileId === 'string' ? r.profileId.trim() : ''
            }))
            .filter((r) => r.hostPattern && r.profileId)
        : [],
      autoSwitchProfileByDomain:
        src.autoSwitchProfileByDomain === undefined ? true : Boolean(src.autoSwitchProfileByDomain),
      hiddenSections: Array.isArray(src.hiddenSections)
        ? Array.from(
            new Set(
              src.hiddenSections
                .map((id) => String(id || '').trim())
                .filter((id) => VALID_HIDEABLE_SECTIONS.has(id))
            )
          )
        : [],
      lastSeenVersion: typeof src.lastSeenVersion === 'string' ? src.lastSeenVersion.trim() : '',
      formSuggestMode: ['off', 'selected_sites', 'all_sites'].includes(src.formSuggestMode)
        ? src.formSuggestMode
        : 'off',
      suggestBanner: src.suggestBanner === undefined ? true : Boolean(src.suggestBanner),
      suggestInlineChip: src.suggestInlineChip === undefined ? true : Boolean(src.suggestInlineChip),
      allowedSuggestDomains: Array.isArray(src.allowedSuggestDomains)
        ? Array.from(new Set(src.allowedSuggestDomains.map(normalizeDomainHost).filter(Boolean)))
        : [],
      ignoredSuggestDomains: Array.isArray(src.ignoredSuggestDomains)
        ? Array.from(new Set(src.ignoredSuggestDomains.map(normalizeDomainHost).filter(Boolean)))
        : []
    };
  }

  async function loadSettings() {
    const raw = await readRaw(SETTINGS_KEY);
    return normalizeSettings(raw);
  }

  async function saveSettings(nextSettings) {
    const safe = normalizeSettings(nextSettings);
    await writeRaw(SETTINGS_KEY, safe);
    return safe;
  }

  async function hasPrivacyKey() {
    if (await isAppLockEnabled()) return true;
    const verifier = await readRaw(PRIVACY_KEY_VERIFIER_KEY);
    return Boolean(verifier && verifier.hash);
  }

  async function setPrivacyKey(secret) {
    if (!CryptoApi) {
      throw new Error('Crypto module is unavailable.');
    }
    if (typeof secret !== 'string' || secret.length < 4) {
      throw new Error('Privacy key must be at least 4 characters.');
    }
    const verifier = await CryptoApi.createSecretVerifier(secret);
    await writeRaw(PRIVACY_KEY_VERIFIER_KEY, verifier);
  }

  async function verifyPrivacyKey(secret) {
    if (!CryptoApi || typeof secret !== 'string' || !secret) {
      return false;
    }
    if (await isAppLockEnabled()) {
      const envelope = await readRaw(LOCKED_VAULT_KEY);
      if (!envelope) return true;
      try {
        await CryptoApi.decryptText(envelope, secret);
        return true;
      } catch {
        return false;
      }
    }
    const verifier = await readRaw(PRIVACY_KEY_VERIFIER_KEY);
    if (!verifier) return false;
    return CryptoApi.verifySecretVerifier(verifier, secret);
  }

  async function clearPrivacyKey(currentSecret) {
    const ok = await verifyPrivacyKey(currentSecret);
    if (!ok) {
      throw new Error('Incorrect privacy key.');
    }
    await removeRaw([PRIVACY_KEY_VERIFIER_KEY]);
  }

  const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

  function assertImportSize(text) {
    if (typeof text !== 'string') {
      throw new Error('Import file must be plain text.');
    }
    if (text.length > MAX_IMPORT_BYTES) {
      throw new Error('Import file exceeds 2 MB limit.');
    }
  }

  function parseImportedJson(jsonText) {
    assertImportSize(jsonText);
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new Error('Invalid JSON. Please provide a valid CopyDeck JSON object.');
    }
    const candidate =
      parsed && typeof parsed === 'object' && parsed.profile && typeof parsed.profile === 'object'
        ? parsed.profile
        : parsed;
    return Core.pruneEmptyEntries(Core.normalizeProfile(candidate));
  }

  function serializeExport(profile) {
    const normalized = Core.normalizeProfile(profile);
    return JSON.stringify(
      {
        app: 'CopyDeck',
        exportedAt: new Date().toISOString(),
        schemaVersion: Core.SCHEMA_VERSION,
        profile: normalized
      },
      null,
      2
    );
  }

  function serializePublicExport(profile, blurFieldsInput) {
    const clean = Core.normalizeProfile(profile);
    const hideSet = new Set(Array.isArray(blurFieldsInput) ? blurFieldsInput : DEFAULT_BLUR_FIELDS);
    if (hideSet.has('personal.title')) clean.personal.title = '';
    if (hideSet.has('personal.name')) {
      clean.personal.firstName = '';
      clean.personal.middleName = '';
      clean.personal.lastName = '';
      clean.personal.suffix = '';
      clean.personal.fullName = '';
    }
    if (hideSet.has('personal.email')) clean.personal.email = '';
    if (hideSet.has('personal.mobile')) clean.personal.mobile = '';
    if (hideSet.has('personal.dob')) clean.personal.dob = '';
    if (hideSet.has('personal.address')) clean.personal.address = '';
    if (hideSet.has('personal.city')) clean.personal.city = '';
    if (hideSet.has('personal.state')) clean.personal.state = '';
    if (hideSet.has('personal.postalCode')) clean.personal.postalCode = '';
    if (hideSet.has('personal.country')) clean.personal.country = '';
    ['tenth', 'twelfth', 'college', ...(clean.education.custom || []).map((_, idx) => idx)].forEach((slot) => {
      const edu = typeof slot === 'number' ? clean.education.custom[slot] : clean.education[slot];
      if (!edu) return;
      if (hideSet.has('edu.institution')) edu.institution = '';
      if (hideSet.has('edu.location')) edu.location = '';
      if (hideSet.has('edu.degree')) {
        edu.degree = '';
        edu.branch = '';
      }
      if (hideSet.has('edu.dates')) {
        edu.joiningDate = '';
        edu.passingDate = '';
      }
      if (hideSet.has('edu.score')) edu.score = '';
      if (hideSet.has('edu.subjectMarks')) edu.subjectMarks = '';
    });
    if (hideSet.has('cert.credentialId')) {
      clean.certifications.forEach((c) => {
        c.credentialId = '';
      });
    }
    if (hideSet.has('custom.fields')) {
      clean.customFields = [];
    }
    if (hideSet.has('custom.sections')) {
      clean.extraSections = [];
    }
    return serializeExport(clean);
  }

  function serializeTemplateJson() {
    return JSON.stringify(
      {
        app: 'CopyDeck',
        template: true,
        schemaVersion: Core.SCHEMA_VERSION,
        profile: Core.createTemplateProfile()
      },
      null,
      2
    );
  }

  async function serializeEncryptedExport(profile, passphrase) {
    if (!CryptoApi) {
      throw new Error('Crypto module is unavailable.');
    }
    const plain = serializeExport(profile);
    const envelope = await CryptoApi.encryptText(plain, passphrase);
    return JSON.stringify(envelope, null, 2);
  }

  function isEncryptedJson(text) {
    try {
      const parsed = JSON.parse(text);
      return Boolean(parsed && typeof parsed === 'object' && parsed.encrypted === true);
    } catch {
      return false;
    }
  }

  async function parseEncryptedJson(jsonText, passphrase) {
    if (!CryptoApi) {
      throw new Error('Crypto module is unavailable.');
    }
    assertImportSize(jsonText);
    let envelope;
    try {
      envelope = JSON.parse(jsonText);
    } catch {
      throw new Error('Invalid encrypted JSON file.');
    }
    const decrypted = await CryptoApi.decryptText(envelope, passphrase);
    return parseImportedJson(decrypted);
  }

  function escapeCsvCell(value) {
    const str = value === null || value === undefined ? '' : String(value);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function parseCsvRows(csvText) {
    const text = csvText.replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            cell += '"';
            i += 1;
          } else {
            inQuotes = false;
          }
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && text[i + 1] === '\n') i += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
    if (inQuotes) {
      throw new Error('Malformed CSV: unclosed quote.');
    }
    if (cell.length > 0 || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }
    return rows.filter((r) => r.some((c) => c.trim().length > 0));
  }

  function serializeProfileToCsv(profileInput, options) {
    const opts = options || {};
    const profile = opts.isTemplate
      ? Core.createTemplateProfile()
      : Core.normalizeProfile(profileInput);

    const rows = [['Section', 'Entry', 'Field', 'Value']];
    function pushRow(section, entry, field, value) {
      rows.push([section, entry, field, value || '']);
    }

    Object.entries(profile.personal).forEach(([field, val]) => {
      if (field === 'fullName') return;
      pushRow('personal', '1', field, val);
    });

    ['linkedin', 'github', 'portfolio', 'twitter'].forEach((field) => {
      pushRow('links', '1', field, profile.links[field]);
    });

    profile.links.otherLinks.forEach((item, idx) => {
      const entry = String(idx + 1);
      pushRow('otherLinks', entry, 'platform', item.platform);
      pushRow('otherLinks', entry, 'url', item.url);
    });

    ['tenth', 'twelfth', 'college'].forEach((levelKey) => {
      const edu = profile.education[levelKey];
      Object.entries(edu).forEach(([field, val]) => {
        if (field === 'extraFields') return;
        pushRow('education', levelKey, field, val);
      });
      (edu.extraFields || []).forEach((ef) => {
        pushRow('education', levelKey, `extra.${ef.label}`, ef.value);
      });
    });

    profile.education.additional.forEach((edu, idx) => {
      const entry = `additional-${idx + 1}`;
      ['level', 'institution', 'location', 'degree', 'branch', 'joiningDate', 'passingDate', 'score', 'subjectMarks'].forEach(
        (field) => {
          pushRow('education', entry, field, edu[field]);
        }
      );
      (edu.extraFields || []).forEach((ef) => {
        pushRow('education', entry, `extra.${ef.label}`, ef.value);
      });
    });

    profile.experiences.forEach((exp, idx) => {
      const entry = String(idx + 1);
      ['company', 'role', 'startDate', 'endDate', 'location', 'description'].forEach((field) => {
        pushRow('experiences', entry, field, exp[field]);
      });
      (exp.extraFields || []).forEach((ef) => {
        pushRow('experiences', entry, `extra.${ef.label}`, ef.value);
      });
    });

    Object.entries(profile.skills).forEach(([field, val]) => {
      pushRow('skills', '1', field, val);
    });

    (profile.projects || []).forEach((proj, idx) => {
      const entry = String(idx + 1);
      ['name', 'techStack', 'liveUrl', 'repoUrl', 'description'].forEach((field) => {
        pushRow('projects', entry, field, proj[field]);
      });
      (proj.extraFields || []).forEach((ef) => {
        pushRow('projects', entry, `extra.${ef.label}`, ef.value);
      });
    });

    profile.openSource.forEach((oss, idx) => {
      const entry = String(idx + 1);
      ['project', 'role', 'url', 'description'].forEach((field) => {
        pushRow('openSource', entry, field, oss[field]);
      });
      (oss.extraFields || []).forEach((ef) => {
        pushRow('openSource', entry, `extra.${ef.label}`, ef.value);
      });
    });

    (profile.certifications || []).forEach((cert, idx) => {
      const entry = String(idx + 1);
      ['name', 'issuer', 'issueDate', 'credentialId', 'credentialUrl'].forEach((field) => {
        pushRow('certifications', entry, field, cert[field]);
      });
      (cert.extraFields || []).forEach((ef) => {
        pushRow('certifications', entry, `extra.${ef.label}`, ef.value);
      });
    });

    pushRow('prompts', '1', 'whyJoin', profile.prompts.whyJoin);
    pushRow('prompts', '1', 'strengths', profile.prompts.strengths);

    profile.prompts.customPrompts.forEach((cp, idx) => {
      const entry = String(idx + 1);
      pushRow('customPrompts', entry, 'title', cp.title);
      pushRow('customPrompts', entry, 'answer', cp.answer);
    });

    profile.customFields.forEach((cf, idx) => {
      const entry = String(idx + 1);
      pushRow('customFields', entry, 'label', cf.label);
      pushRow('customFields', entry, 'value', cf.value);
    });

    Core.SECTION_CUSTOM_KEYS.forEach((sectionKey) => {
      (profile.sectionCustomFields[sectionKey] || []).forEach((cf, idx) => {
        const entry = String(idx + 1);
        pushRow(`sectionCustom.${sectionKey}`, entry, 'label', cf.label);
        pushRow(`sectionCustom.${sectionKey}`, entry, 'value', cf.value);
      });
    });

    (profile.extraSections || []).forEach((sec) => {
      (sec.items || []).forEach((item, idx) => {
        pushRow(`extraSection.${sec.title}`, String(idx + 1), item.label, item.value);
      });
    });

    return `\uFEFF${rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n')}`;
  }

  function parseImportedCsv(csvText) {
    assertImportSize(csvText);
    const rows = parseCsvRows(csvText);
    if (rows.length < 2) {
      throw new Error('CSV file is empty. Please use the MyData CSV template.');
    }

    const header = rows[0].map((c) => c.trim().toLowerCase());
    const draft = Core.createEmptyProfile();

    // Support simple 2-column Key/Field, Value CSVs
    if (
      header.length >= 2 &&
      ['field', 'key', 'label', 'name'].includes(header[0]) &&
      header[1] === 'value'
    ) {
      for (let i = 1; i < rows.length; i += 1) {
        const [rawKey = '', rawValue = ''] = rows[i];
        const key = rawKey.trim();
        if (!key || !rawValue.trim()) continue;
        draft.customFields.push({
          id: `csv-cf-${i}`,
          label: Core.humanizeKey(key),
          value: rawValue
        });
      }
      return Core.pruneEmptyEntries(Core.normalizeProfile(draft));
    }

    if (header[0] !== 'section' || header[1] !== 'entry' || header[2] !== 'field' || header[3] !== 'value') {
      throw new Error('Invalid CSV header. Expected: Section,Entry,Field,Value (or Field,Value)');
    }

    const groups = {
      otherLinks: new Map(),
      experiences: new Map(),
      projects: new Map(),
      openSource: new Map(),
      certifications: new Map(),
      customPrompts: new Map(),
      customFields: new Map(),
      additionalEdu: new Map(),
      sectionCustom: new Map(),
      extraSections: new Map()
    };

    function getGroupItem(map, entryKey, seed) {
      const k = entryKey || '1';
      if (!map.has(k)) {
        map.set(k, { ...seed });
      }
      return map.get(k);
    }

    function pushExtraField(targetList, rawField, value, prefix) {
      if (!String(value || '').trim()) return;
      const cleanLabel = rawField.startsWith('extra.')
        ? rawField.slice('extra.'.length).trim()
        : Core.humanizeKey(rawField);
      if (!cleanLabel) return;
      targetList.push({
        id: `${prefix}-${targetList.length + 1}`,
        label: cleanLabel,
        value
      });
    }

    for (let i = 1; i < rows.length; i += 1) {
      const [rawSec = '', rawEntry = '', rawField = '', rawValue = ''] = rows[i];
      const section = rawSec.trim();
      const entry = rawEntry.trim() || '1';
      const field = rawField.trim();
      const value = rawValue;
      if (!section || !field) continue;

      if (section === 'personal') {
        if (Object.prototype.hasOwnProperty.call(draft.personal, field)) {
          draft.personal[field] = value;
        } else {
          pushExtraField(draft.sectionCustomFields.personal, field, value, 'csv-personal');
        }
      } else if (section === 'links') {
        if (['linkedin', 'github', 'portfolio', 'twitter'].includes(field)) {
          draft.links[field] = value;
        } else {
          pushExtraField(draft.sectionCustomFields.links, field, value, 'csv-links');
        }
      } else if (section === 'otherLinks' && (field === 'platform' || field === 'url')) {
        getGroupItem(groups.otherLinks, entry, { platform: '', url: '' })[field] = value;
      } else if (section === 'education') {
        if (entry === 'tenth' || entry === 'twelfth' || entry === 'college') {
          if (Object.prototype.hasOwnProperty.call(draft.education[entry], field) && field !== 'extraFields') {
            draft.education[entry][field] = value;
          } else {
            pushExtraField(draft.education[entry].extraFields, field, value, `csv-${entry}`);
          }
        } else {
          const item = getGroupItem(groups.additionalEdu, entry, {
            level: '',
            institution: '',
            location: '',
            degree: '',
            branch: '',
            joiningDate: '',
            passingDate: '',
            score: '',
            subjectMarks: '',
            extraFields: []
          });
          if (Object.prototype.hasOwnProperty.call(item, field) && field !== 'extraFields') {
            item[field] = value;
          } else {
            pushExtraField(item.extraFields, field, value, `csv-edu-${entry}`);
          }
        }
      } else if (section === 'experiences') {
        const item = getGroupItem(groups.experiences, entry, {
          company: '',
          role: '',
          startDate: '',
          endDate: '',
          location: '',
          description: '',
          extraFields: []
        });
        if (Object.prototype.hasOwnProperty.call(item, field) && field !== 'extraFields') {
          item[field] = value;
        } else {
          pushExtraField(item.extraFields, field, value, `csv-exp-${entry}`);
        }
      } else if (section === 'skills') {
        if (Object.prototype.hasOwnProperty.call(draft.skills, field)) {
          draft.skills[field] = value;
        } else {
          pushExtraField(draft.sectionCustomFields.skills, field, value, 'csv-skills');
        }
      } else if (section === 'projects') {
        const item = getGroupItem(groups.projects, entry, {
          name: '',
          techStack: '',
          liveUrl: '',
          repoUrl: '',
          description: '',
          extraFields: []
        });
        if (Object.prototype.hasOwnProperty.call(item, field) && field !== 'extraFields') {
          item[field] = value;
        } else {
          pushExtraField(item.extraFields, field, value, `csv-proj-${entry}`);
        }
      } else if (section === 'openSource') {
        const item = getGroupItem(groups.openSource, entry, {
          project: '',
          role: '',
          url: '',
          description: '',
          extraFields: []
        });
        if (Object.prototype.hasOwnProperty.call(item, field) && field !== 'extraFields') {
          item[field] = value;
        } else {
          pushExtraField(item.extraFields, field, value, `csv-oss-${entry}`);
        }
      } else if (section === 'certifications') {
        const item = getGroupItem(groups.certifications, entry, {
          name: '',
          issuer: '',
          issueDate: '',
          credentialId: '',
          credentialUrl: '',
          extraFields: []
        });
        if (Object.prototype.hasOwnProperty.call(item, field) && field !== 'extraFields') {
          item[field] = value;
        } else {
          pushExtraField(item.extraFields, field, value, `csv-cert-${entry}`);
        }
      } else if (section === 'prompts') {
        if (field === 'whyJoin' || field === 'strengths') {
          draft.prompts[field] = value;
        } else {
          pushExtraField(draft.sectionCustomFields.prompts, field, value, 'csv-prompts');
        }
      } else if (section === 'customPrompts' && (field === 'title' || field === 'answer')) {
        getGroupItem(groups.customPrompts, entry, { title: '', answer: '' })[field] = value;
      } else if (section === 'customFields' && (field === 'label' || field === 'value')) {
        getGroupItem(groups.customFields, entry, { label: '', value: '' })[field] = value;
      } else if (section.startsWith('sectionCustom.') && (field === 'label' || field === 'value')) {
        const secKey = section.slice('sectionCustom.'.length);
        if (Core.SECTION_CUSTOM_KEYS.includes(secKey)) {
          if (!groups.sectionCustom.has(secKey)) {
            groups.sectionCustom.set(secKey, new Map());
          }
          getGroupItem(groups.sectionCustom.get(secKey), entry, { label: '', value: '' })[field] = value;
        }
      } else if (String(value || '').trim()) {
        const rawTitle = section.startsWith('extraSection.')
          ? section.slice('extraSection.'.length)
          : section;
        const secTitle = Core.humanizeKey(rawTitle) || 'Extra';
        const secKey = secTitle.toLowerCase();
        if (!groups.extraSections.has(secKey)) {
          groups.extraSections.set(secKey, {
            id: `ext-sec-${secKey.replace(/[^a-z0-9]+/g, '-')}`,
            title: secTitle,
            items: []
          });
        }
        const labelText =
          entry && entry !== '1' && !/^\d+$/.test(entry)
            ? `${Core.humanizeKey(entry)} — ${Core.humanizeKey(field)}`
            : Core.humanizeKey(field);
        groups.extraSections.get(secKey).items.push({
          id: `csv-ext-${i}`,
          label: labelText,
          value
        });
      }
    }

    draft.links.otherLinks = Array.from(groups.otherLinks.values());
    draft.education.additional = Array.from(groups.additionalEdu.values());
    draft.experiences = Array.from(groups.experiences.values());
    draft.projects = Array.from(groups.projects.values());
    draft.openSource = Array.from(groups.openSource.values());
    draft.certifications = Array.from(groups.certifications.values());
    draft.prompts.customPrompts = Array.from(groups.customPrompts.values());
    draft.customFields = Array.from(groups.customFields.values());
    groups.sectionCustom.forEach((entryMap, secKey) => {
      draft.sectionCustomFields[secKey] = Array.from(entryMap.values());
    });
    draft.extraSections = Array.from(groups.extraSections.values());

    return Core.pruneEmptyEntries(Core.normalizeProfile(draft));
  }

  function parseImportedFile(text, fileName) {
    assertImportSize(text);
    const name = typeof fileName === 'string' ? fileName.trim().toLowerCase() : '';
    if (name.endsWith('.csv')) {
      return parseImportedCsv(text);
    }
    if (name.endsWith('.json') || text.trim().startsWith('{')) {
      return parseImportedJson(text);
    }
    return parseImportedCsv(text);
  }

  function serializeAppliedLogToCsv(entries) {
    const rows = [['Company', 'Role', 'Status', 'Profile', 'URL', 'Applied At', 'Follow Up', 'Notes']];
    (entries || []).forEach((item) => {
      rows.push([
        item.company || '',
        item.role || '',
        item.status || 'Applied',
        item.profileName || '',
        item.url || '',
        item.appliedAt || '',
        item.followUpDate || '',
        item.notes || ''
      ]);
    });
    return `\uFEFF${rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n')}`;
  }

  return {
    STORAGE_KEY,
    PROFILES_KEY,
    CONTEXT_KEY,
    THEME_KEY,
    DATE_FORMAT_KEY,
    APPLIED_LOG_KEY,
    SNAPSHOTS_KEY,
    LOCK_META_KEY,
    LOCKED_VAULT_KEY,
    SESSION_PASS_KEY,
    SETTINGS_KEY,
    PRIVACY_KEY_VERIFIER_KEY,
    PRIVACY_BLUR_GROUPS,
    PRIVACY_BLUR_OPTIONS,
    CONTEXT_MENU_OPTIONS,
    SUGGEST_ATS_PRESETS,
    HIDEABLE_SECTIONS,
    DEFAULT_SETTINGS,
    APPLICATION_STATUSES,
    MAX_IMPORT_BYTES,
    normalizeDomainHost,
    normalizeSettings,
    loadSettings,
    saveSettings,
    hasPrivacyKey,
    setPrivacyKey,
    verifyPrivacyKey,
    clearPrivacyKey,
    isAppLockEnabled,
    getAppLockStatus,
    enableAppLock,
    unlockApp,
    lockAppNow,
    disableAppLock,
    loadProfilesStore,
    saveProfilesStore,
    loadProfile,
    saveProfile,
    loadContext,
    saveContext,
    loadTheme,
    saveTheme,
    loadDateFormat,
    saveDateFormat,
    loadAppliedLog,
    saveAppliedLog,
    loadSnapshots,
    createSnapshot,
    deleteSnapshot,
    computeAppliedStats,
    normalizeJobUrl,
    findDuplicateApplications,
    serializeAppliedLogToCsv,
    parseImportedJson,
    parseImportedCsv,
    parseImportedFile,
    serializeExport,
    serializePublicExport,
    serializeTemplateJson,
    serializeEncryptedExport,
    isEncryptedJson,
    parseEncryptedJson,
    serializeProfileToCsv
  };
});
