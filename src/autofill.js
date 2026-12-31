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
    const rawMobile = p.personal.mobile.trim();

    return {
      title: p.personal.title.trim(),
      firstName: p.personal.firstName.trim(),
      middleName: p.personal.middleName.trim(),
      lastName: p.personal.lastName.trim(),
      suffix: p.personal.suffix.trim(),
      fullName,
      email: p.personal.email.trim(),
      mobile: rawMobile,
      mobileDigits: stripPhoneCountryCode(rawMobile),
      phoneCountryCode: extractPhoneCountryCode(rawMobile),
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
    {
      key: 'phoneCountryCode',
      label: 'Country Code',
      patterns: [/\b(country[\s_-]*code|dial[\s_-]*code|isd[\s_-]*code|calling[\s_-]*code|phone[\s_-]*code|tel[\s_-]*country[\s_-]*code)\b/i]
    },
    {
      key: 'mobile',
      label: 'Mobile',
      patterns: [/\b(phone|mobile|tel|telephone|cell|whatsapp|contact[\s_-]*(?:number|no|num))\b/i]
    },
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

    const baseHaystack = [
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
    const splitCamel = baseHaystack.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
    const haystack = splitCamel === baseHaystack ? baseHaystack : `${baseHaystack} ${splitCamel}`;

    if (!haystack && type === 'email' && (!values || values.email)) {
      return { key: 'email', label: 'Email', value: values ? values.email : '' };
    }
    if (!haystack && type === 'tel' && (!values || values.mobile)) {
      return { key: 'mobile', label: 'Mobile', value: values ? values.mobile : '' };
    }

    if (haystack) {
      for (const rule of FIELD_RULES) {
        if (values && !values[rule.key]) continue;
        if (rule.patterns.some((re) => re.test(haystack))) {
          return { key: rule.key, label: rule.label, value: values ? values[rule.key] : '' };
        }
      }
    }
    if (type === 'email' && (!values || values.email)) {
      return { key: 'email', label: 'Email', value: values ? values.email : '' };
    }
    if (type === 'tel' && (!values || values.mobile)) {
      return { key: 'mobile', label: 'Mobile', value: values ? values.mobile : '' };
    }
    return null;
  }

  const BLUR_FIELD_TO_AUTOFILL_KEYS = {
    'personal.title': ['title'],
    'personal.name': ['firstName', 'middleName', 'lastName', 'suffix', 'fullName'],
    'personal.email': ['email'],
    'personal.mobile': ['mobile', 'mobileDigits', 'phoneCountryCode'],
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

  function stripPhoneCountryCode(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const digitsAndPlus = s.replace(/[^\d+]/g, '');
    if (digitsAndPlus.startsWith('+')) {
      const justDigits = digitsAndPlus.slice(1);
      if (justDigits.length >= 11 && justDigits.length <= 15) {
        const last10 = justDigits.slice(-10);
        const prefixLen = justDigits.length - 10;
        if (prefixLen >= 1 && prefixLen <= 3 && last10.length === 10) {
          return last10;
        }
      }
      return justDigits;
    }
    if (digitsAndPlus.startsWith('00') && digitsAndPlus.length >= 13 && digitsAndPlus.length <= 15) {
      return digitsAndPlus.slice(-10);
    }
    const plainDigits = s.replace(/\D/g, '');
    if (plainDigits.length === 11 && (plainDigits.startsWith('1') || plainDigits.startsWith('0'))) {
      return plainDigits.slice(1);
    }
    if (plainDigits.length === 12 && plainDigits.startsWith('91')) {
      return plainDigits.slice(2);
    }
    return plainDigits || s;
  }

  function extractPhoneCountryCode(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const explicit = /^\s*(\+\d{1,3})(?:[\s()-]+\d)/.exec(s);
    if (explicit) return explicit[1];
    const compact = s.replace(/[^\d+]/g, '');
    if (compact.startsWith('+')) {
      const digits = compact.slice(1);
      if (digits.length >= 11 && digits.length <= 13) {
        return `+${digits.slice(0, digits.length - 10)}`;
      }
    }
    return '';
  }

  function buildCustomMappingRules(profileInput, settings, context, blurFieldsList) {
    const p = Core.normalizeProfile(profileInput || {});
    const s = settings || {};
    const ctx = context && typeof context === 'object' ? context : {};
    const out = [];
    const seenPatterns = new Set();

    const addRule = (patternRaw, valueRaw) => {
      const pattern = String(patternRaw || '').trim();
      const val = Core.applyTemplate(valueRaw || '', ctx, p).trim();
      if (!pattern || !val) return;
      const key = pattern.toLowerCase();
      if (seenPatterns.has(key)) return;
      seenPatterns.add(key);
      out.push({ pattern, value: val });
    };

    (s.autofillMappings || []).forEach((m) => {
      if (m && typeof m === 'object') addRule(m.pattern, m.value);
    });

    if (s.autofillCustomFields !== false) {
      const blurSet = new Set(
        Array.isArray(blurFieldsList)
          ? blurFieldsList
          : Array.isArray(s.privacyBlurFields)
            ? s.privacyBlurFields
            : []
      );
      const blurBlocked = Boolean(s.privacyBlur && s.respectBlurOnAutofill);

      if (!(blurBlocked && blurSet.has('custom.fields'))) {
        (p.customFields || []).forEach((cf) => {
          if (cf && cf.label && cf.label.trim().length >= 3) {
            addRule(cf.label, cf.value);
          }
        });
        Object.values(p.sectionCustomFields || {}).forEach((list) => {
          (list || []).forEach((cf) => {
            if (cf && cf.label && cf.label.trim().length >= 3) {
              addRule(cf.label, cf.value);
            }
          });
        });
      }
      if (!(blurBlocked && blurSet.has('custom.sections'))) {
        (p.extraSections || []).forEach((sec) => {
          (sec && sec.items ? sec.items : []).forEach((cf) => {
            if (cf && cf.label && cf.label.trim().length >= 3) {
              addRule(cf.label, cf.value);
            }
          });
        });
      }
    }

    return out;
  }

  function filterAutofillValues(rawValues, settings, blurFieldsList) {
    const out = { ...(rawValues || {}) };
    const s = settings || {};
    if (s.skipSensitiveAutofill) {
      delete out.mobile;
      delete out.mobileDigits;
      delete out.phoneCountryCode;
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
    if (s.autofillPhoneDigits && out.mobileDigits) {
      out.mobile = out.mobileDigits;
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
        try {
          const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
          if (lbl && lbl.textContent) parts.push(lbl.textContent.trim());
        } catch {
          // ignore selector edge cases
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

    function flashHighlight(el) {
      try {
        const prevOutline = el.style.outline;
        const prevOffset = el.style.outlineOffset;
        el.style.outline = '2px solid #2563eb';
        el.style.outlineOffset = '1px';
        setTimeout(() => {
          try {
            el.style.outline = prevOutline;
            el.style.outlineOffset = prevOffset;
          } catch {
            // ignore detached element
          }
        }, 1600);
      } catch {
        // ignore styling restrictions
      }
    }

    function setNativeValue(el, nextValue) {
      const proto =
        el.tagName === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : el.tagName === 'SELECT'
            ? window.HTMLSelectElement.prototype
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

    function matchRuleForHaystack(haystack, type, allowCustom, allowStandard) {
      let matched = null;
      if (allowCustom && haystack && customRules.length > 0) {
        const lowerHay = haystack.toLowerCase();
        const customHit = customRules.find((r) => lowerHay.includes(r.pattern));
        if (customHit) {
          matched = { key: 'custom', label: customHit.label, value: customHit.value };
        }
      }
      if (!matched && allowStandard && haystack) {
        for (const rule of compiled) {
          const val = values[rule.key];
          if (!val) continue;
          if (rule.patterns.some((re) => re.test(haystack))) {
            matched = { key: rule.key, label: rule.label, value: val };
            break;
          }
        }
      }
      if (!matched && allowStandard) {
        if (type === 'email' && values.email) {
          matched = { key: 'email', label: 'Email', value: values.email };
        } else if (type === 'tel' && values.mobile) {
          matched = { key: 'mobile', label: 'Mobile', value: values.mobile };
        }
      }
      return matched;
    }

    function resolvePhoneValueForInput(el, haystack, baseValue, hasCountryCodeFieldOnPage) {
      const digits = String(values.mobileDigits || '').trim();
      const raw = String(baseValue || values.mobile || '').trim();
      if (!digits || digits === raw) return raw;
      const elType = String(el.type || '').toLowerCase();
      if (opts.preferRawPhone || elType === 'number' || hasCountryCodeFieldOnPage) {
        return digits;
      }
      const maxLen = typeof el.maxLength === 'number' ? el.maxLength : -1;
      if (maxLen > 0 && maxLen <= 12 && raw.length > maxLen && digits.length <= maxLen) {
        return digits;
      }
      const pat = el.getAttribute ? String(el.getAttribute('pattern') || '') : '';
      if (pat && /\\d|\[0-9\]/.test(pat) && !pat.includes('+')) {
        return digits;
      }
      if (
        /(\btel\s*national\b|\btel\s*local\b|\b10[\s-]*digit|\bwithout\s*(?:country|prefix|code)|\blocal\s*(?:phone|number))/i.test(
          haystack
        )
      ) {
        return digits;
      }
      return raw;
    }

    function findBestSelectOption(selectEl, targetRaw) {
      const target = String(targetRaw || '').trim().toLowerCase();
      if (!target) return null;
      const options = Array.from(selectEl.options || []).filter((o) => !o.disabled);
      const isPlaceholder = (opt, idx) =>
        idx === 0 &&
        (!opt.value || /^(select|choose|pick|--|\s*$)/i.test(String(opt.text || '').trim()));

      for (let i = 0; i < options.length; i += 1) {
        const o = options[i];
        if (isPlaceholder(o, i)) continue;
        const txt = String(o.text || '').trim().toLowerCase();
        const val = String(o.value || '').trim().toLowerCase();
        if (txt === target || val === target) return o;
      }
      for (let i = 0; i < options.length; i += 1) {
        const o = options[i];
        if (isPlaceholder(o, i)) continue;
        const txt = String(o.text || '').trim().toLowerCase();
        const val = String(o.value || '').trim().toLowerCase();
        if (
          (txt.length >= 2 && (txt.includes(target) || target.includes(txt))) ||
          (val.length >= 2 && (val.includes(target) || target.includes(val)))
        ) {
          return o;
        }
      }
      return null;
    }

    function buildHaystack(parts) {
      const base = parts
        .filter(Boolean)
        .join(' ')
        .replace(/[_-]+/g, ' ')
        .trim();
      if (!base) return '';
      const splitCamel = base.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
      return splitCamel === base ? base : `${base} ${splitCamel}`;
    }

    const elements = Array.from(document.querySelectorAll('input, textarea, select'));
    let filledCount = 0;
    const filledLabels = [];
    const unmatchedSet = new Set();
    const handledRadioGroups = new Set();
    const hasCountryCodeFieldOnPage = elements.some((node) => {
      const hay = buildHaystack([
        node.name,
        node.id,
        node.getAttribute && node.getAttribute('autocomplete'),
        node.placeholder,
        node.getAttribute && node.getAttribute('aria-label'),
        getLabelText(node)
      ]);
      return /\b(country[\s_-]*code|dial[\s_-]*code|isd[\s_-]*code|calling[\s_-]*code|phone[\s_-]*code|tel\s*country\s*code)\b/i.test(
        hay
      );
    });

    for (const el of elements) {
      if (el.disabled || el.readOnly) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      const tag = el.tagName;
      const type = String(el.type || '').toLowerCase();
      if (['hidden', 'password', 'file', 'submit', 'button', 'reset', 'image', 'search'].includes(type)) {
        continue;
      }

      if (tag === 'INPUT' && type === 'radio') {
        const groupKey = el.name ? `name:${el.name}` : el.id;
        if (handledRadioGroups.has(groupKey)) continue;
        handledRadioGroups.add(groupKey);
        const groupRadios = el.name
          ? Array.from(document.querySelectorAll(`input[type="radio"][name="${CSS.escape(el.name)}"]`))
          : [el];
        if (!opts.overwriteExisting && groupRadios.some((r) => r.checked)) continue;

        const container = el.closest('fieldset, [role="radiogroup"], [role="listitem"]');
        const legend = container && container.querySelector('legend, [role="heading"]');
        const groupHay = buildHaystack([
          el.name,
          container && container.getAttribute('aria-label'),
          legend && legend.textContent
        ]);

        const matched = matchRuleForHaystack(groupHay, 'radio', true, true);
        if (matched) {
          const target = String(matched.value || '').trim().toLowerCase();
          const chosen = groupRadios.find((r) => {
            if (r.disabled) return false;
            const rLabel = getLabelText(r).toLowerCase();
            const rVal = String(r.value || '').trim().toLowerCase();
            return (
              rLabel === target ||
              rVal === target ||
              (rLabel.length >= 2 && (rLabel.includes(target) || target.includes(rLabel)))
            );
          });
          if (chosen) {
            chosen.checked = true;
            chosen.dispatchEvent(new Event('input', { bubbles: true }));
            chosen.dispatchEvent(new Event('change', { bubbles: true }));
            flashHighlight(chosen.closest('label') || chosen);
            filledCount += 1;
            filledLabels.push(matched.label);
          }
        } else if (groupHay && unmatchedSet.size < 6) {
          unmatchedSet.add(groupHay.slice(0, 60));
        }
        continue;
      }

      if (tag === 'INPUT' && type === 'checkbox') {
        if (!opts.overwriteExisting && el.checked) continue;
        const cbHay = [el.name, el.id, el.getAttribute('aria-label'), getLabelText(el)]
          .filter(Boolean)
          .join(' ')
          .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
          .replace(/[_-]+/g, ' ')
          .trim();
        const matched = matchRuleForHaystack(cbHay, 'checkbox', true, false);
        if (matched) {
          const target = String(matched.value || '').trim().toLowerCase();
          const shouldCheck =
            /^(yes|true|1|agree|authorized|confirm|accept)$/i.test(target) ||
            cbHay.toLowerCase().includes(target);
          if (shouldCheck) {
            el.checked = true;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            flashHighlight(el.closest('label') || el);
            filledCount += 1;
            filledLabels.push(matched.label);
          }
        }
        continue;
      }

      if (tag === 'SELECT') {
        const curOpt = el.options && el.selectedIndex >= 0 ? el.options[el.selectedIndex] : null;
        const curText = curOpt ? String(curOpt.text || '').trim() : '';
        const hasExistingSelection =
          Boolean(el.value) &&
          el.selectedIndex > 0 &&
          !/^(select|choose|pick|--)/i.test(curText);
        if (!opts.overwriteExisting && hasExistingSelection) continue;

        const selectLabel = getLabelText(el);
        const haystack = [el.name, el.id, el.getAttribute('aria-label'), selectLabel]
          .filter(Boolean)
          .join(' ')
          .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
          .replace(/[_-]+/g, ' ')
          .trim();
        const matched = matchRuleForHaystack(haystack, 'select', true, true);
        if (matched) {
          const bestOpt = findBestSelectOption(el, matched.value);
          if (bestOpt) {
            setNativeValue(el, bestOpt.value);
            flashHighlight(el);
            filledCount += 1;
            filledLabels.push(matched.label);
          }
        } else if (selectLabel && selectLabel.length >= 2 && unmatchedSet.size < 6) {
          unmatchedSet.add(selectLabel.slice(0, 60));
        }
        continue;
      }

      if (!opts.overwriteExisting && String(el.value || '').trim().length > 0) continue;

      const labelText = getLabelText(el);
      const haystack = buildHaystack([
        el.name,
        el.id,
        el.getAttribute('autocomplete'),
        el.placeholder,
        el.getAttribute('aria-label'),
        labelText
      ]);

      const matched = matchRuleForHaystack(haystack, type, true, true);
      if (matched) {
        const finalVal =
          matched.key === 'mobile'
            ? resolvePhoneValueForInput(el, haystack, matched.value, hasCountryCodeFieldOnPage)
            : matched.value;
        setNativeValue(el, finalVal);
        flashHighlight(el);
        filledCount += 1;
        filledLabels.push(matched.label);
      } else {
        const niceLabel = (labelText || el.placeholder || el.getAttribute('aria-label') || '').trim();
        if (niceLabel.length >= 2 && unmatchedSet.size < 6) {
          unmatchedSet.add(niceLabel.slice(0, 60));
        }
      }
    }

    return {
      filledCount,
      filledLabels,
      unmatchedLabels: Array.from(unmatchedSet)
    };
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
    stripPhoneCountryCode,
    extractPhoneCountryCode,
    buildAutofillValues,
    buildCustomMappingRules,
    filterAutofillValues,
    matchFieldRule,
    analyzePageFormSignals,
    getSerializableRules,
    runPageAutofillInTab,
    extractJobInfoFromTab
  };
});
