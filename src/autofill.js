(function (root, factory) {
  const core = root.MyDataCore || (typeof require === 'function' ? require('./schema.js') : null);
  const api = factory(core);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.CopyDeckAutofill = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Core) {
  'use strict';

  function buildAutofillValues(profileInput, context) {
    const p = Core.normalizeProfile(profileInput);
    const ctx = context && typeof context === 'object' ? context : {};
    const dateFmt = typeof ctx.dateFormat === 'string' ? ctx.dateFormat : 'YYYY-MM-DD';
    const fullName =
      [p.personal.firstName, p.personal.middleName, p.personal.lastName, p.personal.suffix]
        .map((s) => (s || '').trim())
        .filter(Boolean)
        .join(' ') || p.personal.fullName.trim();

    const fullAddress =
      p.personal.address.trim() ||
      [p.personal.city, p.personal.state, p.personal.postalCode, p.personal.country]
        .map((s) => (s || '').trim())
        .filter(Boolean)
        .join(', ');

    const allSkills = Core.dedupeSkillsList(p.skills, p.sectionCustomFields.skills).join(', ');
    const currentExp = p.experiences[0] || {};
    const college = p.education.college || {};

    return {
      title: p.personal.title.trim(),
      firstName: p.personal.firstName.trim(),
      middleName: p.personal.middleName.trim(),
      lastName: p.personal.lastName.trim(),
      suffix: p.personal.suffix.trim(),
      fullName,
      email: p.personal.email.trim(),
      mobile: p.personal.mobile.trim(),
      dob: Core.formatDateByPreference(p.personal.dob, dateFmt),
      address: fullAddress,
      city: p.personal.city.trim(),
      state: p.personal.state.trim(),
      postalCode: p.personal.postalCode.trim(),
      country: p.personal.country.trim(),
      linkedin: p.links.linkedin.trim(),
      github: p.links.github.trim(),
      portfolio: p.links.portfolio.trim(),
      twitter: p.links.twitter.trim(),
      university: (college.institution || '').trim(),
      degree: (college.degree || '').trim(),
      branch: (college.branch || '').trim(),
      collegeCgpa: (college.score || '').trim(),
      tenthScore: (p.education.tenth.score || '').trim(),
      twelfthScore: (p.education.twelfth.score || '').trim(),
      currentCompany: (currentExp.company || '').trim(),
      currentRole: (currentExp.role || '').trim(),
      skills: allSkills,
      whyJoin: Core.applyTemplate(p.prompts.whyJoin, ctx, p).trim(),
      strengths: Core.applyTemplate(p.prompts.strengths, ctx, p).trim()
    };
  }

  const FIELD_RULES = [
    { key: 'email', label: 'Email', patterns: [/\be-?mail\b/i, /\bemailaddress\b/i] },
    { key: 'mobile', label: 'Mobile', patterns: [/\b(phone|mobile|tel|telephone|cell|contact\s*number)\b/i] },
    { key: 'linkedin', label: 'LinkedIn', patterns: [/\blinkedin\b/i] },
    { key: 'github', label: 'GitHub', patterns: [/\bgithub\b/i] },
    { key: 'portfolio', label: 'Portfolio', patterns: [/\b(portfolio|personal\s*website|website|homepage)\b/i] },
    { key: 'twitter', label: 'X / Twitter', patterns: [/\b(twitter|x\.com)\b/i] },
    { key: 'firstName', label: 'First Name', patterns: [/\bfirst[\s_-]*name\b/i, /\bgiven[\s_-]*name\b/i, /\bfname\b/i] },
    { key: 'middleName', label: 'Middle Name', patterns: [/\bmiddle[\s_-]*name\b/i, /\bmname\b/i] },
    { key: 'lastName', label: 'Last Name', patterns: [/\blast[\s_-]*name\b/i, /\bsurname\b/i, /\bfamily[\s_-]*name\b/i, /\blname\b/i] },
    { key: 'fullName', label: 'Full Name', patterns: [/\bfull[\s_-]*name\b/i, /\byour[\s_-]*name\b/i, /\bcandidate[\s_-]*name\b/i, /^name$/i] },
    { key: 'dob', label: 'Date of Birth', patterns: [/\b(date[\s_-]*of[\s_-]*birth|birth[\s_-]*date|dob)\b/i] },
    { key: 'postalCode', label: 'Postal Code', patterns: [/\b(zip|postal|pincode|pin[\s_-]*code)\b/i] },
    { key: 'city', label: 'City', patterns: [/\b(city|town|current[\s_-]*location)\b/i] },
    { key: 'state', label: 'State', patterns: [/\b(state|province|region)\b/i] },
    { key: 'country', label: 'Country', patterns: [/\bcountry\b/i] },
    { key: 'address', label: 'Address', patterns: [/\b(street[\s_-]*address|full[\s_-]*address|address)\b/i] },
    { key: 'university', label: 'University', patterns: [/\b(university|college|institution|school)\b/i] },
    { key: 'degree', label: 'Degree', patterns: [/\bdegree\b/i] },
    { key: 'branch', label: 'Branch / Major', patterns: [/\b(major|branch|discipline|field[\s_-]*of[\s_-]*study)\b/i] },
    { key: 'collegeCgpa', label: 'College CGPA', patterns: [/\b(cgpa|gpa)\b/i] },
    { key: 'currentCompany', label: 'Current Company', patterns: [/\b(current[\s_-]*company|employer|organization)\b/i] },
    { key: 'currentRole', label: 'Current Role', patterns: [/\b(current[\s_-]*title|current[\s_-]*role|job[\s_-]*title)\b/i] },
    { key: 'skills', label: 'Skills', patterns: [/\b(technical[\s_-]*skills|skills)\b/i] },
    { key: 'whyJoin', label: 'Why Join', patterns: [/\b(why[\s_-]*(do\s*you\s*)?(want\s*to\s*)?join|cover[\s_-]*letter|why[\s_-]*us)\b/i] }
  ];

  function matchFieldRule(meta, values) {
    const type = String((meta && meta.type) || '').toLowerCase();
    if (
      ['hidden', 'password', 'file', 'submit', 'button', 'reset', 'checkbox', 'radio', 'image'].includes(
        type
      )
    ) {
      return null;
    }

    const haystack = [
      meta && meta.name,
      meta && meta.id,
      meta && meta.autocomplete,
      meta && meta.placeholder,
      meta && meta.ariaLabel,
      meta && meta.labelText
    ]
      .filter(Boolean)
      .join(' ')
      .replace(/[_-]+/g, ' ')
      .trim();

    if (type === 'email' && (!values || values.email)) {
      return { key: 'email', label: 'Email', value: values ? values.email : '' };
    }
    if (type === 'tel' && (!values || values.mobile)) {
      return { key: 'mobile', label: 'Mobile', value: values ? values.mobile : '' };
    }

    if (!haystack) return null;

    for (const rule of FIELD_RULES) {
      if (values && !values[rule.key]) continue;
      if (rule.patterns.some((re) => re.test(haystack))) {
        return { key: rule.key, label: rule.label, value: values ? values[rule.key] : '' };
      }
    }
    return null;
  }

  const BLUR_FIELD_TO_AUTOFILL_KEYS = {
    'personal.title': ['title'],
    'personal.name': ['firstName', 'middleName', 'lastName', 'suffix', 'fullName'],
    'personal.email': ['email'],
    'personal.mobile': ['mobile'],
    'personal.dob': ['dob'],
    'personal.address': ['address'],
    'personal.city': ['city'],
    'personal.state': ['state'],
    'personal.postalCode': ['postalCode'],
    'personal.country': ['country'],
    'links.linkedin': ['linkedin'],
    'links.github': ['github'],
    'links.portfolio': ['portfolio'],
    'links.twitter': ['twitter'],
    'edu.institution': ['university'],
    'edu.degree': ['degree', 'branch'],
    'edu.score': ['collegeCgpa', 'tenthScore', 'twelfthScore'],
    'exp.company': ['currentCompany'],
    'exp.role': ['currentRole'],
    'skills.all': ['skills'],
    'prompts.whyJoin': ['whyJoin'],
    'prompts.strengths': ['strengths']
  };

  function filterAutofillValues(rawValues, settings, blurFieldsList) {
    const out = { ...(rawValues || {}) };
    const s = settings || {};
    if (s.skipSensitiveAutofill) {
      delete out.mobile;
      delete out.dob;
      delete out.address;
      delete out.postalCode;
    }
    if (s.skipExperienceAutofill) {
      [
        'university',
        'degree',
        'branch',
        'collegeCgpa',
        'tenthScore',
        'twelfthScore',
        'currentCompany',
        'currentRole',
        'skills'
      ].forEach((k) => delete out[k]);
    }
    if (s.privacyBlur && s.respectBlurOnAutofill) {
      const list = Array.isArray(blurFieldsList)
        ? blurFieldsList
        : Array.isArray(s.privacyBlurFields)
          ? s.privacyBlurFields
          : [];
      list.forEach((blurId) => {
        const keys = BLUR_FIELD_TO_AUTOFILL_KEYS[blurId] || [];
        keys.forEach((k) => delete out[k]);
      });
    }
    if (s.autofillPrompts === false) {
      delete out.whyJoin;
      delete out.strengths;
    }
    return out;
  }

  function analyzePageFormSignals(fieldMetas, valuesOrNull) {
    const list = Array.isArray(fieldMetas) ? fieldMetas : [];
    let hasPassword = false;
    let totalEditable = 0;
    const matchedKeysSet = new Set();

    list.forEach((meta) => {
      if (!meta || typeof meta !== 'object') return;
      const type = String(meta.type || '').toLowerCase();
      if (type === 'password') {
        hasPassword = true;
        return;
      }
      if (
        [
          'hidden',
          'search',
          'submit',
          'button',
          'reset',
          'checkbox',
          'radio',
          'file',
          'image'
        ].includes(type)
      ) {
        return;
      }
      totalEditable += 1;
      const match = matchFieldRule(meta, valuesOrNull || null);
      if (match && match.key) {
        matchedKeysSet.add(match.key);
      }
    });

    const matchedKeys = Array.from(matchedKeysSet);
    const minNeeded = hasPassword ? 3 : 2;
    return {
      shouldSuggest: matchedKeys.length >= minNeeded,
      hasPassword,
      totalEditable,
      matchedKeys
    };
  }

  /**
   * Self-contained function executed inside the active tab via chrome.scripting.executeScript.
   */
  function runPageAutofillInTab(values, rulesSpec, options) {
    const opts = options && typeof options === 'object' ? options : {};
    const customRules = Array.isArray(opts.customRules)
      ? opts.customRules
          .filter((r) => r && typeof r.pattern === 'string' && r.pattern.trim() && r.value)
          .map((r) => ({ pattern: r.pattern.trim().toLowerCase(), label: r.pattern.trim(), value: String(r.value) }))
      : [];
    const compiled = rulesSpec.map((r) => ({
      key: r.key,
      label: r.label,
      patterns: r.sources.map((src) => new RegExp(src, 'i'))
    }));

    function getLabelText(el) {
      const parts = [];
      if (el.id) {
        const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lbl && lbl.textContent) parts.push(lbl.textContent.trim());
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

    function setNativeValue(el, nextValue) {
      const proto =
        el.tagName === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
      const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
      if (descriptor && typeof descriptor.set === 'function') {
        descriptor.set.call(el, nextValue);
      } else {
        el.value = nextValue;
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const elements = Array.from(document.querySelectorAll('input, textarea'));
    let filledCount = 0;
    const filledLabels = [];

    for (const el of elements) {
      if (el.disabled || el.readOnly) continue;
      if (!opts.overwriteExisting && String(el.value || '').trim().length > 0) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      const type = String(el.type || '').toLowerCase();
      if (
        ['hidden', 'password', 'file', 'submit', 'button', 'reset', 'checkbox', 'radio', 'image'].includes(
          type
        )
      ) {
        continue;
      }

      const haystack = [
        el.name,
        el.id,
        el.getAttribute('autocomplete'),
        el.placeholder,
        el.getAttribute('aria-label'),
        getLabelText(el)
      ]
        .filter(Boolean)
        .join(' ')
        .replace(/[_-]+/g, ' ')
        .trim();

      let matched = null;
      if (haystack && customRules.length > 0) {
        const lowerHay = haystack.toLowerCase();
        const customHit = customRules.find((r) => lowerHay.includes(r.pattern));
        if (customHit) {
          matched = { label: customHit.label, value: customHit.value };
        }
      }
      if (!matched && type === 'email' && values.email) {
        matched = { label: 'Email', value: values.email };
      } else if (!matched && type === 'tel' && values.mobile) {
        matched = { label: 'Mobile', value: values.mobile };
      } else if (!matched && haystack) {
        for (const rule of compiled) {
          const val = values[rule.key];
          if (!val) continue;
          if (rule.patterns.some((re) => re.test(haystack))) {
            matched = { label: rule.label, value: val };
            break;
          }
        }
      }

      if (matched) {
        setNativeValue(el, matched.value);
        filledCount += 1;
        filledLabels.push(matched.label);
      }
    }

    return { filledCount, filledLabels };
  }

  /**
   * Self-contained offline DOM job metadata extractor for Chrome tabs and tests.
   */
  function extractJobInfoFromTab(docArg, hrefArg) {
    const doc = docArg || document;
    const href = hrefArg || (typeof location !== 'undefined' && location.href) || '';
    const pick = (sel) => {
      try {
        const el = doc && doc.querySelector ? doc.querySelector(sel) : null;
        return el ? String(el.getAttribute('content') || el.textContent || '').trim() : '';
      } catch {
        return '';
      }
    };

    let hostname = '';
    try {
      hostname = href ? new URL(href).hostname.replace(/^www\./, '') : '';
    } catch {
      hostname = '';
    }

    let role =
      pick('h1.app-title') ||
      pick('.posting-headline h2') ||
      pick('[data-automation-id="jobPostingHeader"]') ||
      pick('h1') ||
      pick('meta[property="og:title"]');

    let company =
      pick('.company-name') ||
      pick('meta[property="og:site_name"]') ||
      pick('meta[name="author"]');

    const rawTitle = String((doc && doc.title) || '').trim();
    if ((!role || !company) && rawTitle) {
      const atMatch = rawTitle.match(/^(.+?)\s+at\s+([^|\-–—]+)/i);
      if (atMatch) {
        if (!role) role = atMatch[1].trim();
        if (!company) company = atMatch[2].trim();
      } else {
        const parts = rawTitle.split(/\s*(?:\||–|—|-|:)\s*/).map((s) => s.trim()).filter(Boolean);
        if (parts.length >= 2) {
          if (!role) role = parts[0];
          if (!company) company = parts[1];
        } else if (!role) {
          role = rawTitle;
        }
      }
    }

    if (!company && hostname) {
      const hostParts = hostname.split('.');
      company = hostParts.length > 2 ? hostParts[1] : hostParts[0];
      if (company) {
        company = company.charAt(0).toUpperCase() + company.slice(1);
      }
    }
    company = company.replace(/^apply\s+(?:for|at|to)\s+/i, '').trim();

    return { company, role: role.slice(0, 120), url: href };
  }

  function getSerializableRules() {
    return FIELD_RULES.map((r) => ({
      key: r.key,
      label: r.label,
      sources: r.patterns.map((re) => re.source)
    }));
  }

  return {
    FIELD_RULES,
    BLUR_FIELD_TO_AUTOFILL_KEYS,
    buildAutofillValues,
    filterAutofillValues,
    matchFieldRule,
    analyzePageFormSignals,
    getSerializableRules,
    runPageAutofillInTab,
    extractJobInfoFromTab
  };
});
