(function (root, factory) {
  const api = factory(root.MyDataCore);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.MyDataStorage = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Core) {
  'use strict';

  const STORAGE_KEY = 'mydata_profile_v1';
  const CONTEXT_KEY = 'mydata_context_v1';
  const THEME_KEY = 'mydata_theme_v1';

  function hasChromeStorage() {
    return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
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

  async function loadProfile() {
    const raw = await readRaw(STORAGE_KEY);
    if (!raw) {
      return Core.createEmptyProfile();
    }
    try {
      return Core.normalizeProfile(raw);
    } catch {
      return Core.createEmptyProfile();
    }
  }

  async function saveProfile(profile) {
    const normalized = Core.normalizeProfile(profile);
    normalized.updatedAt = new Date().toISOString();
    await writeRaw(STORAGE_KEY, normalized);
    return normalized;
  }

  async function loadContext() {
    const raw = await readRaw(CONTEXT_KEY);
    if (!raw || typeof raw !== 'object') {
      return { company: '', role: '' };
    }
    return {
      company: typeof raw.company === 'string' ? raw.company : '',
      role: typeof raw.role === 'string' ? raw.role : ''
    };
  }

  async function saveContext(context) {
    const safe = {
      company: context && typeof context.company === 'string' ? context.company : '',
      role: context && typeof context.role === 'string' ? context.role : ''
    };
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
      throw new Error('Invalid JSON file. Please select a valid MyData backup JSON.');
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
        app: 'MyData',
        exportedAt: new Date().toISOString(),
        schemaVersion: Core.SCHEMA_VERSION,
        profile: normalized
      },
      null,
      2
    );
  }

  function serializeTemplateJson() {
    return JSON.stringify(
      {
        app: 'MyData',
        template: true,
        schemaVersion: Core.SCHEMA_VERSION,
        profile: Core.createTemplateProfile()
      },
      null,
      2
    );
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

    profile.openSource.forEach((oss, idx) => {
      const entry = String(idx + 1);
      ['project', 'role', 'url', 'description'].forEach((field) => {
        pushRow('openSource', entry, field, oss[field]);
      });
      (oss.extraFields || []).forEach((ef) => {
        pushRow('openSource', entry, `extra.${ef.label}`, ef.value);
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
      openSource: new Map(),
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
    draft.openSource = Array.from(groups.openSource.values());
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

  return {
    STORAGE_KEY,
    CONTEXT_KEY,
    THEME_KEY,
    MAX_IMPORT_BYTES,
    loadProfile,
    saveProfile,
    loadContext,
    saveContext,
    loadTheme,
    saveTheme,
    parseImportedJson,
    parseImportedCsv,
    parseImportedFile,
    serializeExport,
    serializeTemplateJson,
    serializeProfileToCsv
  };
});
