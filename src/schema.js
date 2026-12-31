(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.MyDataCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SCHEMA_VERSION = 1;

  const CATEGORIES = [
    { id: 'all', label: 'All' },
    { id: 'pinned', label: 'Pinned' },
    { id: 'personal', label: 'Personal' },
    { id: 'links', label: 'Links' },
    { id: 'education', label: 'Education' },
    { id: 'experience', label: 'Experience' },
    { id: 'skills', label: 'Skills' },
    { id: 'projects', label: 'Projects' },
    { id: 'oss', label: 'Open Source' },
    { id: 'certifications', label: 'Certifications' },
    { id: 'prompts', label: 'Prompts' },
    { id: 'custom', label: 'Custom' }
  ];

  const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));

  const DATE_FORMATS = ['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY', 'full'];

  const SECTION_CUSTOM_KEYS = [
    'personal',
    'links',
    'education',
    'experience',
    'skills',
    'projects',
    'oss',
    'certifications',
    'prompts'
  ];

  function createEmptySectionCustomFields() {
    return Object.fromEntries(SECTION_CUSTOM_KEYS.map((key) => [key, []]));
  }

  function createEmptyEducationEntry() {
    return {
      institution: '',
      location: '',
      degree: '',
      branch: '',
      joiningDate: '',
      passingDate: '',
      score: '',
      subjectMarks: '',
      extraFields: []
    };
  }

  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  function humanizeKey(key) {
    return str(key)
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/[_.-]+/g, ' ')
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function flattenUnknownValue(prefixLabel, value, depth) {
    const d = depth || 0;
    if (value === null || value === undefined || d > 4) return [];

    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      const s = str(value).trim();
      return s ? [{ label: prefixLabel, value: s }] : [];
    }

    if (Array.isArray(value)) {
      const allScalar = value.every(
        (item) => item === null || item === undefined || ['string', 'number', 'boolean'].includes(typeof item)
      );
      if (allScalar) {
        const joined = value
          .map((item) => str(item).trim())
          .filter(Boolean)
          .join(', ');
        return joined ? [{ label: prefixLabel, value: joined }] : [];
      }
      const out = [];
      value.forEach((item, idx) => {
        const itemName =
          item && typeof item === 'object'
            ? str(item.name || item.title || item.label || item.company || item.project).trim()
            : '';
        const nextPrefix = itemName
          ? `${prefixLabel} — ${itemName}`
          : `${prefixLabel} ${idx + 1}`.trim();
        out.push(...flattenUnknownValue(nextPrefix, item, d + 1));
      });
      return out;
    }

    if (typeof value === 'object') {
      const out = [];
      for (const [k, v] of Object.entries(value)) {
        if (FORBIDDEN_KEYS.has(k)) continue;
        const labelPart = humanizeKey(k);
        if (!labelPart) continue;
        const nextLabel = prefixLabel ? `${prefixLabel} — ${labelPart}` : labelPart;
        out.push(...flattenUnknownValue(nextLabel, v, d + 1));
      }
      return out;
    }

    return [];
  }

  function pushUniqueField(targetList, id, label, value) {
    const cleanLabel = str(label).trim();
    const cleanValue = str(value).trim();
    if (!cleanLabel || !cleanValue) return;
    const exists = targetList.some(
      (item) =>
        item.label.trim().toLowerCase() === cleanLabel.toLowerCase() &&
        item.value.trim() === cleanValue
    );
    if (!exists) {
      targetList.push({ id, label: cleanLabel, value: cleanValue });
    }
  }

  function normalizeExtraFieldsList(rawList, idPrefix) {
    if (!Array.isArray(rawList)) return [];
    return rawList
      .filter((item) => item && typeof item === 'object')
      .map((item, idx) => ({
        id: cleanId(item.id, idPrefix, idx),
        label: str(item.label),
        value: str(item.value)
      }));
  }

  function collectUnknownFields(obj, knownKeys, targetList, idPrefix) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
    for (const [k, v] of Object.entries(obj)) {
      if (FORBIDDEN_KEYS.has(k) || knownKeys.has(k)) continue;
      const flattened = flattenUnknownValue(humanizeKey(k), v, 0);
      flattened.forEach((pair, idx) => {
        const slug = str(k).replace(/[^a-zA-Z0-9_-]/g, '-');
        const suffix = flattened.length > 1 ? `-${idx + 1}` : '';
        pushUniqueField(targetList, `${idPrefix}-${slug}${suffix}`, pair.label, pair.value);
      });
    }
  }

  function createEmptyProfile() {
    return {
      version: SCHEMA_VERSION,
      personal: {
        title: '',
        firstName: '',
        middleName: '',
        lastName: '',
        suffix: '',
        fullName: '',
        email: '',
        mobile: '',
        dob: '',
        address: '',
        city: '',
        state: '',
        postalCode: '',
        country: ''
      },
      links: {
        linkedin: '',
        github: '',
        portfolio: '',
        twitter: '',
        otherLinks: []
      },
      education: {
        tenth: createEmptyEducationEntry(),
        twelfth: createEmptyEducationEntry(),
        college: createEmptyEducationEntry(),
        additional: []
      },
      experiences: [],
      skills: {
        languages: '',
        frontend: '',
        backend: '',
        frameworks: '',
        tools: '',
        coreCs: '',
        other: ''
      },
      projects: [],
      openSource: [],
      certifications: [],
      prompts: {
        whyJoin: '',
        strengths: '',
        customPrompts: [],
        variants: []
      },
      customFields: [],
      sectionCustomFields: createEmptySectionCustomFields(),
      extraSections: [],
      pinnedIds: [],
      updatedAt: ''
    };
  }

  function createSampleProfile() {
    const profile = createEmptyProfile();
    profile.personal = {
      title: 'Mr.',
      firstName: 'Aarav',
      middleName: 'Kumar',
      lastName: 'Sharma',
      suffix: 'Jr.',
      fullName: 'Aarav Kumar Sharma Jr.',
      email: 'aarav.sharma@example.com',
      mobile: '+91 98765 43210',
      dob: '2001-05-14',
      address: '42 Indiranagar 2nd Stage, Bengaluru, Karnataka 560038, India',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      country: 'India'
    };
    profile.links = {
      linkedin: 'https://www.linkedin.com/in/aarav-sharma',
      github: 'https://github.com/aarav-sharma',
      portfolio: 'https://aaravsharma.dev',
      twitter: 'https://x.com/aarav_dev',
      otherLinks: [
        { id: 'link-1', platform: 'LeetCode', url: 'https://leetcode.com/u/aarav_sharma' }
      ]
    };
    profile.education = {
      tenth: {
        institution: 'Delhi Public School (CBSE)',
        location: 'Bengaluru, Karnataka',
        degree: 'Class 10th (Secondary)',
        branch: 'General',
        joiningDate: '2016-06-01',
        passingDate: '2017-05-25',
        score: '9.8 CGPA',
        subjectMarks: 'Mathematics: 99, Science: 98, English: 96, Social Science: 95'
      },
      twelfth: {
        institution: 'Delhi Public School (CBSE)',
        location: 'Bengaluru, Karnataka',
        degree: 'Class 12th (Senior Secondary)',
        branch: 'PCM + Computer Science',
        joiningDate: '2017-06-05',
        passingDate: '2019-05-15',
        score: '95.4%',
        subjectMarks: 'Mathematics: 97, Physics: 95, Chemistry: 94, Computer Science: 98, English: 93'
      },
      college: {
        institution: 'NIT Karnataka, Surathkal',
        location: 'Mangaluru, Karnataka',
        degree: 'B.Tech',
        branch: 'Computer Science & Engineering',
        joiningDate: '2019-08-01',
        passingDate: '2023-05-30',
        score: '8.92 CGPA',
        subjectMarks: 'DSA: 9.5, Operating Systems: 9.0, DBMS: 9.2, Computer Networks: 8.8'
      },
      additional: []
    };
    profile.experiences = [
      {
        id: 'exp-1',
        company: 'Acme Cloud Systems',
        role: 'Software Engineer',
        startDate: '2023-07',
        endDate: 'Present',
        location: 'Bengaluru',
        description:
          'Built distributed job scheduling services in Go and TypeScript, reducing p95 queue latency by 38% and automating CI/CD rollbacks.'
      }
    ];
    profile.skills = {
      languages: 'TypeScript, JavaScript, Go, Python, SQL',
      frontend: 'React, Next.js, Tailwind CSS, HTML, CSS',
      backend: 'Node.js, Express, FastAPI, REST APIs, GraphQL',
      frameworks: 'React, Node.js, Next.js, Express, FastAPI',
      tools: 'PostgreSQL, Redis, Docker, Kubernetes, Git, AWS',
      coreCs: 'Data Structures & Algorithms, OOP, DBMS, Operating Systems, Computer Networks, System Design',
      other: 'Distributed Systems, CI/CD, Microservices'
    };
    profile.openSource = [
      {
        id: 'oss-1',
        project: 'open-telemetry/opentelemetry-js',
        role: 'Contributor',
        url: 'https://github.com/open-telemetry/opentelemetry-js/pulls',
        description: 'Fixed context propagation edge cases in async batch exporters and added unit test coverage.'
      }
    ];
    profile.projects = [
      {
        id: 'proj-1',
        name: 'Shortify Enterprise',
        techStack: 'Go, Redis, PostgreSQL, React',
        liveUrl: 'https://shortify.example.dev',
        repoUrl: 'https://github.com/aarav-sharma/shortify',
        description: 'High-throughput URL shortener with custom domains, analytics, and Redis rate limiting.'
      }
    ];
    profile.certifications = [
      {
        id: 'cert-1',
        name: 'AWS Certified Solutions Architect – Associate',
        issuer: 'Amazon Web Services',
        issueDate: '2024-03-15',
        credentialId: 'AWS-SAA-123456',
        credentialUrl: 'https://aws.amazon.com/verification'
      }
    ];
    profile.prompts = {
      whyJoin:
        'I want to join {company} as a {role} because I enjoy solving high-scale reliability problems and shipping developer-first products with measurable user impact.',
      strengths:
        'I am good at breaking down ambiguous backend and full-stack problems into clean, observable systems, writing well-tested code, and collaborating across product and infra teams.',
      customPrompts: [
        {
          id: 'prm-1',
          title: 'Notice Period',
          answer: '30 days (negotiable)'
        }
      ],
      variants: [
        {
          id: 'var-1',
          target: 'whyJoin',
          label: 'Startup / High Ownership',
          answer:
            'I am excited to join {company} as a {role} where small teams move fast, own systems end-to-end, and ship directly to users.'
        },
        {
          id: 'var-2',
          target: 'whyJoin',
          label: 'Enterprise / Scale',
          answer:
            'I want to join {company} as a {role} to contribute {topSkills} expertise toward reliable, high-throughput platforms serving global customers.'
        }
      ]
    };
    profile.customFields = [
      { id: 'cust-1', label: 'Current Location', value: 'Bengaluru, India' }
    ];
    profile.pinnedIds = ['personal.card', 'links.card', 'education.college'];
    return profile;
  }

  function str(val) {
    if (val === null || val === undefined) return '';
    return String(val);
  }

  function cleanId(val, fallbackPrefix, idx) {
    const s = str(val).trim();
    return s || `${fallbackPrefix}-${idx + 1}`;
  }

  function normalizeProfile(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error('Profile data must be a JSON object.');
    }

    const base = createEmptyProfile();
    const p = raw.personal && typeof raw.personal === 'object' ? raw.personal : {};
    const l = raw.links && typeof raw.links === 'object' ? raw.links : {};
    const e = raw.education && typeof raw.education === 'object' ? raw.education : {};
    const s = raw.skills && typeof raw.skills === 'object' ? raw.skills : {};
    const pr = raw.prompts && typeof raw.prompts === 'object' ? raw.prompts : {};

    const firstName = str(p.firstName);
    const middleName = str(p.middleName);
    const lastName = str(p.lastName);
    const suffix = str(p.suffix);
    const derivedFullName = joinNonEmpty([firstName, middleName, lastName, suffix], ' ');

    base.personal = {
      title: str(p.title),
      firstName,
      middleName,
      lastName,
      suffix,
      fullName: derivedFullName || str(p.fullName),
      email: str(p.email),
      mobile: str(p.mobile),
      dob: str(p.dob),
      address: str(p.address),
      city: str(p.city),
      state: str(p.state),
      postalCode: str(p.postalCode),
      country: str(p.country)
    };

    base.links = {
      linkedin: str(l.linkedin),
      github: str(l.github),
      portfolio: str(l.portfolio),
      twitter: str(l.twitter),
      otherLinks: Array.isArray(l.otherLinks)
        ? l.otherLinks
            .filter((item) => item && typeof item === 'object')
            .map((item, idx) => ({
              id: cleanId(item.id, 'link', idx),
              platform: str(item.platform),
              url: str(item.url)
            }))
        : []
    };

    function normalizeEdu(rawEdu, idPrefix) {
      const obj = rawEdu && typeof rawEdu === 'object' ? rawEdu : {};
      const legacyInstitution = str(obj.institution || obj.school || obj.university);
      const legacyDegree = str(obj.degree || obj.board);
      const extraFields = normalizeExtraFieldsList(obj.extraFields, `${idPrefix}-ef`);
      collectUnknownFields(
        obj,
        new Set([
          'id',
          'level',
          'institution',
          'school',
          'university',
          'location',
          'degree',
          'board',
          'branch',
          'joiningDate',
          'passingDate',
          'year',
          'score',
          'cgpa',
          'subjectMarks',
          'extraFields'
        ]),
        extraFields,
        `${idPrefix}-ef`
      );
      return {
        institution: legacyInstitution,
        location: str(obj.location),
        degree: legacyDegree,
        branch: str(obj.branch),
        joiningDate: str(obj.joiningDate),
        passingDate: str(obj.passingDate || obj.year),
        score: str(obj.score || obj.cgpa),
        subjectMarks: str(obj.subjectMarks),
        extraFields
      };
    }

    const tenth = normalizeEdu(e.tenth, 'tenth');
    const twelfth = normalizeEdu(e.twelfth, 'twelfth');
    const college = normalizeEdu(e.college || e.university, 'college');

    base.education = {
      tenth,
      twelfth,
      college,
      additional: Array.isArray(e.additional)
        ? e.additional
            .filter((item) => item && typeof item === 'object')
            .map((item, idx) => ({
              id: cleanId(item.id, 'edu', idx),
              level: str(item.level) || `Education ${idx + 1}`,
              ...normalizeEdu(item, `edu-${idx + 1}`)
            }))
        : []
    };

    base.experiences = Array.isArray(raw.experiences)
      ? raw.experiences
          .filter((item) => item && typeof item === 'object')
          .map((item, idx) => {
            let startDate = str(item.startDate);
            let endDate = str(item.endDate);
            const legacyDuration = str(item.duration).trim();
            if (!startDate && !endDate && legacyDuration) {
              const parts = legacyDuration.split(/\s*(?:–|—|\bto\b|\s-\s)\s*/i);
              if (parts.length >= 2) {
                startDate = parts[0].trim();
                endDate = parts.slice(1).join(' – ').trim();
              } else {
                startDate = legacyDuration;
              }
            }
            const id = cleanId(item.id, 'exp', idx);
            const extraFields = normalizeExtraFieldsList(item.extraFields, `${id}-ef`);
            collectUnknownFields(
              item,
              new Set([
                'id',
                'company',
                'role',
                'startDate',
                'endDate',
                'duration',
                'location',
                'description',
                'extraFields'
              ]),
              extraFields,
              `${id}-ef`
            );
            return {
              id,
              company: str(item.company),
              role: str(item.role),
              startDate,
              endDate,
              location: str(item.location),
              description: str(item.description),
              extraFields
            };
          })
      : [];

    base.skills = {
      languages: str(s.languages),
      frontend: str(s.frontend),
      backend: str(s.backend),
      frameworks: str(s.frameworks),
      tools: str(s.tools),
      coreCs: str(s.coreCs),
      other: str(s.other)
    };

    base.openSource = Array.isArray(raw.openSource)
      ? raw.openSource
          .filter((item) => item && typeof item === 'object')
          .map((item, idx) => {
            const id = cleanId(item.id, 'oss', idx);
            const extraFields = normalizeExtraFieldsList(item.extraFields, `${id}-ef`);
            collectUnknownFields(
              item,
              new Set(['id', 'project', 'role', 'url', 'description', 'extraFields']),
              extraFields,
              `${id}-ef`
            );
            return {
              id,
              project: str(item.project),
              role: str(item.role),
              url: str(item.url),
              description: str(item.description),
              extraFields
            };
          })
      : [];

    base.projects = Array.isArray(raw.projects)
      ? raw.projects
          .filter((item) => item !== null && item !== undefined)
          .map((item, idx) => {
            if (typeof item === 'string' || typeof item === 'number') {
              return {
                id: `proj-${idx + 1}`,
                name: str(item),
                techStack: '',
                liveUrl: '',
                repoUrl: '',
                description: '',
                extraFields: []
              };
            }
            if (typeof item !== 'object') return null;
            const id = cleanId(item.id, 'proj', idx);
            const extraFields = normalizeExtraFieldsList(item.extraFields, `${id}-ef`);
            collectUnknownFields(
              item,
              new Set([
                'id',
                'name',
                'title',
                'techStack',
                'liveUrl',
                'url',
                'repoUrl',
                'description',
                'extraFields'
              ]),
              extraFields,
              `${id}-ef`
            );
            return {
              id,
              name: str(item.name || item.title),
              techStack: str(item.techStack),
              liveUrl: str(item.liveUrl || item.url),
              repoUrl: str(item.repoUrl),
              description: str(item.description),
              extraFields
            };
          })
          .filter(Boolean)
      : [];

    base.certifications = Array.isArray(raw.certifications)
      ? raw.certifications
          .filter((item) => item !== null && item !== undefined)
          .map((item, idx) => {
            if (typeof item === 'string' || typeof item === 'number') {
              return {
                id: `cert-${idx + 1}`,
                name: str(item),
                issuer: '',
                issueDate: '',
                credentialId: '',
                credentialUrl: '',
                extraFields: []
              };
            }
            if (typeof item !== 'object') return null;
            const id = cleanId(item.id, 'cert', idx);
            const extraFields = normalizeExtraFieldsList(item.extraFields, `${id}-ef`);
            collectUnknownFields(
              item,
              new Set([
                'id',
                'name',
                'title',
                'issuer',
                'issueDate',
                'date',
                'credentialId',
                'credentialUrl',
                'url',
                'extraFields'
              ]),
              extraFields,
              `${id}-ef`
            );
            return {
              id,
              name: str(item.name || item.title),
              issuer: str(item.issuer),
              issueDate: str(item.issueDate || item.date),
              credentialId: str(item.credentialId),
              credentialUrl: str(item.credentialUrl || item.url),
              extraFields
            };
          })
          .filter(Boolean)
      : [];

    base.prompts = {
      whyJoin: str(pr.whyJoin),
      strengths: str(pr.strengths),
      customPrompts: Array.isArray(pr.customPrompts)
        ? pr.customPrompts
            .filter((item) => item && typeof item === 'object')
            .map((item, idx) => ({
              id: cleanId(item.id, 'prm', idx),
              title: str(item.title),
              answer: str(item.answer)
            }))
        : [],
      variants: Array.isArray(pr.variants)
        ? pr.variants
            .filter((item) => item && typeof item === 'object')
            .map((item, idx) => ({
              id: cleanId(item.id, 'var', idx),
              target: item.target === 'strengths' ? 'strengths' : 'whyJoin',
              label: str(item.label),
              answer: str(item.answer)
            }))
        : []
    };

    base.customFields = normalizeExtraFieldsList(raw.customFields, 'cust');

    const scf =
      raw.sectionCustomFields && typeof raw.sectionCustomFields === 'object'
        ? raw.sectionCustomFields
        : {};
    base.sectionCustomFields = createEmptySectionCustomFields();
    for (const key of SECTION_CUSTOM_KEYS) {
      if (Array.isArray(scf[key])) {
        base.sectionCustomFields[key] = normalizeExtraFieldsList(scf[key], `${key}-cf`);
      }
    }

    collectUnknownFields(
      p,
      new Set([
        'title',
        'firstName',
        'middleName',
        'lastName',
        'suffix',
        'fullName',
        'email',
        'mobile',
        'dob',
        'address',
        'city',
        'state',
        'postalCode',
        'country'
      ]),
      base.sectionCustomFields.personal,
      'ext-personal'
    );
    collectUnknownFields(
      l,
      new Set(['linkedin', 'github', 'portfolio', 'twitter', 'otherLinks']),
      base.sectionCustomFields.links,
      'ext-links'
    );
    collectUnknownFields(
      e,
      new Set(['tenth', 'twelfth', 'college', 'university', 'additional']),
      base.sectionCustomFields.education,
      'ext-education'
    );
    collectUnknownFields(
      s,
      new Set(['languages', 'frontend', 'backend', 'frameworks', 'tools', 'coreCs', 'other']),
      base.sectionCustomFields.skills,
      'ext-skills'
    );
    collectUnknownFields(
      pr,
      new Set(['whyJoin', 'strengths', 'customPrompts']),
      base.sectionCustomFields.prompts,
      'ext-prompts'
    );

    base.extraSections = Array.isArray(raw.extraSections)
      ? raw.extraSections
          .filter((sec) => sec && typeof sec === 'object')
          .map((sec, idx) => ({
            id: cleanId(sec.id, 'ext-sec', idx),
            title: str(sec.title).trim() || `Section ${idx + 1}`,
            items: normalizeExtraFieldsList(sec.items, `ext-item-${idx + 1}`)
          }))
      : [];

    const TOP_LEVEL_KNOWN = new Set([
      'version',
      'app',
      'exportedAt',
      'schemaVersion',
      'template',
      'personal',
      'links',
      'education',
      'experiences',
      'skills',
      'projects',
      'openSource',
      'certifications',
      'prompts',
      'customFields',
      'sectionCustomFields',
      'extraSections',
      'pinnedIds',
      'updatedAt'
    ]);

    for (const [topKey, topVal] of Object.entries(raw)) {
      if (FORBIDDEN_KEYS.has(topKey) || TOP_LEVEL_KNOWN.has(topKey)) continue;
      if (topVal === null || topVal === undefined) continue;
      const title = humanizeKey(topKey);
      if (!title) continue;

      if (typeof topVal === 'string' || typeof topVal === 'number' || typeof topVal === 'boolean') {
        pushUniqueField(base.customFields, `ext-top-${topKey}`, title, str(topVal));
      } else if (typeof topVal === 'object') {
        const items = flattenUnknownValue('', topVal, 0);
        if (items.length === 0) continue;
        const secId = `ext-sec-${str(topKey).replace(/[^a-zA-Z0-9_-]/g, '-')}`;
        let targetSec = base.extraSections.find(
          (sec) => sec.id === secId || sec.title.toLowerCase() === title.toLowerCase()
        );
        if (!targetSec) {
          targetSec = { id: secId, title, items: [] };
          base.extraSections.push(targetSec);
        }
        items.forEach((pair, idx) => {
          pushUniqueField(
            targetSec.items,
            `${secId}-item-${idx + 1}`,
            pair.label || title,
            pair.value
          );
        });
      }
    }

    base.pinnedIds = Array.isArray(raw.pinnedIds)
      ? Array.from(new Set(raw.pinnedIds.map((x) => str(x).trim()).filter(Boolean)))
      : [];

    base.updatedAt = str(raw.updatedAt);
    return base;
  }

  const TEMPLATE_VAR_RE = /\{(company|role|today|fullName|university|cgpa|topSkills)\}/i;

  function resolveProfileTemplateVars(profileInput, context) {
    const ctx = context && typeof context === 'object' ? context : {};
    const dateFmt = typeof ctx.dateFormat === 'string' ? ctx.dateFormat : 'YYYY-MM-DD';
    const todayRaw = str(ctx.today).trim() || new Date().toISOString().slice(0, 10);
    const today = formatDateByPreference(todayRaw, dateFmt) || todayRaw;

    let fullName = str(ctx.fullName).trim();
    let university = str(ctx.university).trim();
    let cgpa = str(ctx.cgpa).trim();
    let topSkills = str(ctx.topSkills).trim();

    if (profileInput && typeof profileInput === 'object') {
      const p = profileInput.personal || {};
      if (!fullName) {
        fullName =
          [p.firstName, p.middleName, p.lastName, p.suffix]
            .map((s) => str(s).trim())
            .filter(Boolean)
            .join(' ') || str(p.fullName).trim();
      }
      const college = (profileInput.education && profileInput.education.college) || {};
      if (!university) university = str(college.institution).trim();
      if (!cgpa) cgpa = str(college.score || college.cgpa).trim();
      if (!topSkills) {
        const extraSkillFields =
          (profileInput.sectionCustomFields && profileInput.sectionCustomFields.skills) || [];
        topSkills = dedupeSkillsList(profileInput.skills || {}, extraSkillFields)
          .slice(0, 6)
          .join(', ');
      }
    }

    return {
      company: str(ctx.company).trim(),
      role: str(ctx.role).trim(),
      today,
      fullname: fullName,
      university,
      cgpa,
      topskills: topSkills
    };
  }

  function applyTemplate(text, context, profileInput) {
    const raw = str(text);
    if (!raw) return '';
    const vars = resolveProfileTemplateVars(profileInput, context);
    return raw.replace(/\{(company|role|today|fullName|university|cgpa|topSkills)\}/gi, (full, key) => {
      const val = vars[String(key).toLowerCase()];
      return val ? val : full;
    });
  }

  const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ];

  function parseIsoDateParts(raw) {
    const s = str(raw).trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (
      dt.getUTCFullYear() !== year ||
      dt.getUTCMonth() !== month - 1 ||
      dt.getUTCDate() !== day
    ) {
      return null;
    }
    return {
      year: match[1],
      month: match[2],
      day: match[3],
      monthNum: month,
      dayNum: day
    };
  }

  function formatFullDate(raw) {
    const parts = parseIsoDateParts(raw);
    if (!parts) return '';
    return `${parts.day} ${MONTH_NAMES[parts.monthNum - 1]} ${parts.year}`;
  }

  function formatDateByPreference(raw, dateFormat) {
    const s = str(raw).trim();
    if (!s) return '';
    const parts = parseIsoDateParts(s);
    if (!parts) return s;
    const fmt = dateFormat || 'YYYY-MM-DD';
    if (fmt === 'DD/MM/YYYY') return `${parts.day}/${parts.month}/${parts.year}`;
    if (fmt === 'MM/DD/YYYY') return `${parts.month}/${parts.day}/${parts.year}`;
    if (fmt === 'full') return `${parts.day} ${MONTH_NAMES[parts.monthNum - 1]} ${parts.year}`;
    return s;
  }

  function joinNonEmpty(parts, sep) {
    return parts.map((p) => str(p).trim()).filter(Boolean).join(sep);
  }

  function dedupeSkillsList(skillsObj, extraSkillFields) {
    const extraValues = Array.isArray(extraSkillFields)
      ? extraSkillFields.map((f) => str(f && f.value))
      : [];
    const rawParts = [
      skillsObj.languages,
      skillsObj.frontend,
      skillsObj.backend,
      skillsObj.frameworks,
      skillsObj.tools,
      skillsObj.coreCs,
      skillsObj.other,
      ...extraValues
    ]
      .map((s) => str(s))
      .join(',')
      .split(/[\n,;]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    const seen = new Set();
    const unique = [];
    for (const item of rawParts) {
      const key = item.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(item);
      }
    }
    return unique;
  }

  function buildUniversalIndex(profileInput, context) {
    const profile = normalizeProfile(profileInput);
    const pinnedSet = new Set(profile.pinnedIds);
    const entries = [];

    function pushEntry(id, category, label, rawValue, extraKeywords, options) {
      const opts = options || {};
      const renderedValue = opts.isTemplate
        ? applyTemplate(rawValue, context, profile)
        : str(rawValue);
      const trimmed = renderedValue.trim();
      if (!trimmed) return;
      const subItems = Array.isArray(opts.subItems) ? opts.subItems : null;
      const subKeywords = subItems
        ? subItems.map((s) => `${s.label} ${s.value} ${s.displayValue || ''}`)
        : [];
      entries.push({
        id,
        category,
        categoryLabel: CATEGORY_LABELS[category] || category,
        label,
        title: opts.title ? str(opts.title).trim() : '',
        subItems,
        variants: Array.isArray(opts.variants) ? opts.variants : null,
        value: trimmed,
        rawValue: str(rawValue).trim(),
        isTemplate: Boolean(opts.isTemplate),
        multiline: trimmed.includes('\n') || trimmed.length > 90,
        keywords: [
          label,
          opts.title || '',
          CATEGORY_LABELS[category] || '',
          ...subKeywords,
          ...(extraKeywords || [])
        ]
          .join(' ')
          .toLowerCase(),
        pinned: pinnedSet.has(id)
      });
    }

    function buildSubItems(prefixId, rawParts) {
      return rawParts
        .map((part) => {
          const val = str(part.value).trim();
          const displayValue = part.displayValue ? str(part.displayValue).trim() : val;
          return {
            id: `${prefixId}.${part.key}`,
            key: part.key,
            label: part.label,
            value: val,
            displayValue
          };
        })
        .filter((part) => Boolean(part.value));
    }

    function buildCombinedValue(subItems) {
      return subItems.map((item) => `${item.label}: ${item.displayValue || item.value}`).join('\n');
    }

    const dateFormat = context && typeof context.dateFormat === 'string' ? context.dateFormat : 'YYYY-MM-DD';

    function formatDateSubDisplay(raw) {
      const trimmed = str(raw).trim();
      if (!trimmed) return '';
      const formatted = formatDateByPreference(trimmed, dateFormat);
      const full = formatFullDate(trimmed);
      if (!full) return trimmed;
      if (dateFormat === 'full') return full;
      return `${formatted} (${full})`;
    }

    function pushCustomGroupCard(entryId, category, label, title, list, extraKeywords, options) {
      const opts = options || {};
      const parts = (list || []).map((cf, idx) => {
        const rendered = opts.isTemplate ? applyTemplate(cf.value, context, profile) : str(cf.value);
        return {
          key: `cf-${cf.id}`,
          label: str(cf.label).trim() || `Field ${idx + 1}`,
          value: rendered
        };
      });
      const subItems = buildSubItems(entryId, parts);
      if (subItems.length === 0) return;
      pushEntry(entryId, category, label, buildCombinedValue(subItems), extraKeywords, {
        title,
        subItems,
        isTemplate: Boolean(opts.isTemplate)
      });
    }

    // 1. Personal (single consolidated card with individually copyable fields)
    const p = profile.personal;
    const composedFullName =
      joinNonEmpty([p.firstName, p.middleName, p.lastName, p.suffix], ' ') || p.fullName.trim();
    const composedAddress =
      p.address.trim() || joinNonEmpty([p.city, p.state, p.postalCode, p.country], ', ');

    const personalParts = [
      { key: 'title', label: 'Title', value: p.title },
      { key: 'fullName', label: 'Full Name', value: composedFullName },
      { key: 'firstName', label: 'First Name', value: p.firstName },
      { key: 'middleName', label: 'Middle Name', value: p.middleName },
      { key: 'lastName', label: 'Last Name', value: p.lastName },
      { key: 'suffix', label: 'Suffix', value: p.suffix },
      { key: 'email', label: 'Email Address', value: p.email },
      { key: 'mobile', label: 'Mobile Number', value: p.mobile },
      {
        key: 'dob',
        label: 'Date of Birth',
        value: formatDateByPreference(p.dob, dateFormat),
        displayValue: formatDateSubDisplay(p.dob)
      },
      { key: 'address', label: 'Full Address', value: composedAddress },
      { key: 'city', label: 'City', value: p.city },
      { key: 'state', label: 'State / Province', value: p.state },
      { key: 'postalCode', label: 'Postal / ZIP Code', value: p.postalCode },
      { key: 'country', label: 'Country', value: p.country },
      ...profile.sectionCustomFields.personal.map((cf, idx) => ({
        key: `custom.${cf.id}`,
        label: str(cf.label).trim() || `Personal Field ${idx + 1}`,
        value: cf.value
      }))
    ];
    const personalSubItems = buildSubItems('personal', personalParts);
    if (personalSubItems.length > 0) {
      pushEntry(
        'personal.card',
        'personal',
        'Personal Details',
        buildCombinedValue(personalSubItems),
        ['name', 'candidate', 'email', 'phone', 'mobile', 'dob', 'address', 'contact'],
        {
          title: composedFullName || 'Personal Details',
          subItems: personalSubItems
        }
      );
    }

    // 2. Social & Platform Links (single consolidated card)
    const l = profile.links;
    const linksParts = [
      { key: 'linkedin', label: 'LinkedIn', value: l.linkedin },
      { key: 'github', label: 'GitHub', value: l.github },
      { key: 'portfolio', label: 'Portfolio / Website', value: l.portfolio },
      { key: 'twitter', label: 'X / Twitter', value: l.twitter },
      ...l.otherLinks.map((item, idx) => ({
        key: `other.${item.id}`,
        label: item.platform.trim() || `Social Link ${idx + 1}`,
        value: item.url
      })),
      ...profile.sectionCustomFields.links.map((cf, idx) => ({
        key: `custom.${cf.id}`,
        label: str(cf.label).trim() || `Link ${idx + 1}`,
        value: cf.value
      }))
    ];
    const linksSubItems = buildSubItems('links', linksParts);
    if (linksSubItems.length > 0) {
      pushEntry(
        'links.card',
        'links',
        'Social & Portfolio',
        buildCombinedValue(linksSubItems),
        ['social', 'url', 'profile', 'links', 'linkedin', 'github'],
        {
          title: 'LinkedIn & Social Links',
          subItems: linksSubItems
        }
      );
    }

    // 3. Education (one consolidated card per education: 10th, 12th, University, Additional)
    const ed = profile.education;

    function pushEducationEntry(entryId, levelLabel, item, extraKeywords) {
      const joiningFull = formatFullDate(item.joiningDate) || item.joiningDate.trim();
      const passingFull = formatFullDate(item.passingDate) || item.passingDate.trim();
      const dateSpan = joinNonEmpty([joiningFull, passingFull], ' – ');
      const line1 = joinNonEmpty([item.institution, item.location], ' · ');
      const line2 = joinNonEmpty([item.degree, item.branch], ' — ');
      const line3 = joinNonEmpty(
        [dateSpan, item.score.trim() ? `CGPA / Score: ${item.score.trim()}` : ''],
        ' · '
      );
      const line4 = item.subjectMarks.trim() ? `Subjects: ${item.subjectMarks.trim()}` : '';
      const fullDetails = joinNonEmpty([line1, line2, line3, line4], '\n');

      if (!fullDetails) return;

      const subItems = buildSubItems(entryId, [
        { key: 'institution', label: 'School / University', value: item.institution },
        { key: 'location', label: 'Location', value: item.location },
        { key: 'degree', label: 'Degree', value: item.degree },
        { key: 'branch', label: 'Branch / Stream', value: item.branch },
        {
          key: 'joiningDate',
          label: 'Date of Joining',
          value: formatDateByPreference(item.joiningDate, dateFormat),
          displayValue: formatDateSubDisplay(item.joiningDate)
        },
        {
          key: 'passingDate',
          label: 'Date of Passing',
          value: formatDateByPreference(item.passingDate, dateFormat),
          displayValue: formatDateSubDisplay(item.passingDate)
        },
        { key: 'score', label: 'CGPA / Percentage', value: item.score },
        { key: 'subjectMarks', label: 'Marks for Subjects', value: item.subjectMarks },
        ...(item.extraFields || []).map((ef, idx) => ({
          key: `extra.${ef.id}`,
          label: str(ef.label).trim() || `Field ${idx + 1}`,
          value: ef.value
        }))
      ]);

      pushEntry(
        entryId,
        'education',
        levelLabel,
        fullDetails,
        [
          levelLabel.toLowerCase(),
          'education',
          'school',
          'university',
          'college',
          'cgpa',
          'percentage',
          'marks',
          'grade',
          'subjects',
          ...(extraKeywords || [])
        ],
        {
          title: item.institution.trim() || levelLabel,
          subItems
        }
      );
    }

    pushEducationEntry('education.tenth', '10th Standard', ed.tenth, ['10th', 'ssc', 'matric']);
    pushEducationEntry('education.twelfth', '12th Standard', ed.twelfth, ['12th', 'hsc', 'intermediate']);
    pushEducationEntry('education.college', 'University / College', ed.college, [
      'btech',
      'bachelor',
      'graduation'
    ]);

    ed.additional.forEach((extra, idx) => {
      const label = extra.level.trim() || `Education ${idx + 1}`;
      pushEducationEntry(`education.extra.${extra.id}`, label, extra, ['degree', 'additional']);
    });
    pushCustomGroupCard(
      'education.custom',
      'education',
      'Education Extras',
      'Additional Education Details',
      profile.sectionCustomFields.education,
      ['education', 'custom']
    );

    // 4. Work Experience (one card per company/role)
    profile.experiences.forEach((exp, idx) => {
      const titlePrefix = exp.company.trim() || exp.role.trim() || `Experience ${idx + 1}`;
      const startFull = formatFullDate(exp.startDate) || exp.startDate.trim();
      const endFull = formatFullDate(exp.endDate) || exp.endDate.trim();
      const dateSpan = joinNonEmpty([startFull, endFull], ' – ');
      const header = joinNonEmpty(
        [
          joinNonEmpty([exp.role, exp.company], ' @ '),
          dateSpan ? `(${dateSpan})` : '',
          exp.location
        ],
        ' · '
      );
      const fullBlock = joinNonEmpty([header, exp.description], '\n');

      const expSubItems = buildSubItems(`experience.${exp.id}`, [
        { key: 'company', label: 'Company', value: exp.company },
        { key: 'role', label: 'Role / Title', value: exp.role },
        {
          key: 'startDate',
          label: 'Start Date',
          value: formatDateByPreference(exp.startDate, dateFormat),
          displayValue: formatDateSubDisplay(exp.startDate)
        },
        {
          key: 'endDate',
          label: 'End Date',
          value: formatDateByPreference(exp.endDate, dateFormat),
          displayValue: formatDateSubDisplay(exp.endDate)
        },
        { key: 'duration', label: 'Duration', value: dateSpan },
        { key: 'location', label: 'Location', value: exp.location },
        { key: 'description', label: 'Description', value: exp.description },
        ...(exp.extraFields || []).map((ef, idx) => ({
          key: `extra.${ef.id}`,
          label: str(ef.label).trim() || `Field ${idx + 1}`,
          value: ef.value
        }))
      ]);

      if (expSubItems.length === 0) return;

      pushEntry(
        `experience.${exp.id}`,
        'experience',
        'Work Experience',
        fullBlock || buildCombinedValue(expSubItems),
        ['work', 'employer', 'job', 'history', 'career'],
        {
          title: titlePrefix,
          subItems: expSubItems
        }
      );
    });
    pushCustomGroupCard(
      'experience.custom',
      'experience',
      'Experience Extras',
      'Additional Experience Details',
      profile.sectionCustomFields.experience,
      ['work', 'experience', 'custom']
    );

    // 5. Technical Skills (single consolidated card; Copy All copies comma-separated combined list)
    const allSkills = dedupeSkillsList(profile.skills, profile.sectionCustomFields.skills);
    const skillsSubItems = buildSubItems('skills', [
      { key: 'all', label: 'All Skills (Combined)', value: allSkills.join(', ') },
      { key: 'languages', label: 'Programming Languages', value: profile.skills.languages },
      { key: 'frontend', label: 'Frontend', value: profile.skills.frontend },
      { key: 'backend', label: 'Backend', value: profile.skills.backend },
      { key: 'frameworks', label: 'Frameworks & Libraries', value: profile.skills.frameworks },
      { key: 'tools', label: 'Tools, Databases & Cloud', value: profile.skills.tools },
      { key: 'coreCs', label: 'Core CS', value: profile.skills.coreCs },
      { key: 'other', label: 'Other Technical Skills', value: profile.skills.other },
      ...profile.sectionCustomFields.skills.map((cf, idx) => ({
        key: `custom.${cf.id}`,
        label: str(cf.label).trim() || `Skill Group ${idx + 1}`,
        value: cf.value
      }))
    ]);
    if (skillsSubItems.length > 0) {
      pushEntry(
        'skills.card',
        'skills',
        'Technical Skills',
        allSkills.join(', ') || buildCombinedValue(skillsSubItems),
        ['tech', 'stack', 'technologies', 'cs', 'frontend', 'backend'],
        {
          title: 'Technical Skills',
          subItems: skillsSubItems
        }
      );
    }

    // 6. Projects (one card per project)
    profile.projects.forEach((proj, idx) => {
      const name = proj.name.trim() || `Project ${idx + 1}`;
      const header = joinNonEmpty(
        [proj.name, proj.techStack ? `[${proj.techStack}]` : '', proj.liveUrl || proj.repoUrl],
        ' — '
      );
      const fullBlock = joinNonEmpty([header, proj.description], '\n');

      const projSubItems = buildSubItems(`projects.${proj.id}`, [
        { key: 'name', label: 'Project Name', value: proj.name },
        { key: 'techStack', label: 'Tech Stack', value: proj.techStack },
        { key: 'liveUrl', label: 'Live URL', value: proj.liveUrl },
        { key: 'repoUrl', label: 'Repository URL', value: proj.repoUrl },
        { key: 'description', label: 'Description', value: proj.description },
        ...(proj.extraFields || []).map((ef, eIdx) => ({
          key: `extra.${ef.id}`,
          label: str(ef.label).trim() || `Field ${eIdx + 1}`,
          value: ef.value
        }))
      ]);

      if (projSubItems.length === 0) return;

      pushEntry(
        `projects.${proj.id}`,
        'projects',
        'Project',
        fullBlock || buildCombinedValue(projSubItems),
        ['project', 'portfolio', 'app', 'build'],
        {
          title: name,
          subItems: projSubItems
        }
      );
    });
    pushCustomGroupCard(
      'projects.custom',
      'projects',
      'Project Extras',
      'Additional Project Details',
      profile.sectionCustomFields.projects,
      ['projects', 'custom']
    );

    // 7. Open Source Contributions (one card per repository/contribution)
    profile.openSource.forEach((oss, idx) => {
      const name = oss.project.trim() || `Open Source ${idx + 1}`;
      const header = joinNonEmpty([oss.project, oss.role ? `(${oss.role})` : '', oss.url], ' — ');
      const fullBlock = joinNonEmpty([header, oss.description], '\n');

      const ossSubItems = buildSubItems(`oss.${oss.id}`, [
        { key: 'project', label: 'Project / Repository', value: oss.project },
        { key: 'role', label: 'Role / Type', value: oss.role },
        { key: 'url', label: 'PR / Repository URL', value: oss.url },
        { key: 'description', label: 'Description', value: oss.description },
        ...(oss.extraFields || []).map((ef, idx) => ({
          key: `extra.${ef.id}`,
          label: str(ef.label).trim() || `Field ${idx + 1}`,
          value: ef.value
        }))
      ]);

      if (ossSubItems.length === 0) return;

      pushEntry(
        `oss.${oss.id}`,
        'oss',
        'Open Source',
        fullBlock || buildCombinedValue(ossSubItems),
        ['open source', 'github', 'pr', 'repo', 'contribution'],
        {
          title: name,
          subItems: ossSubItems
        }
      );
    });
    pushCustomGroupCard(
      'oss.custom',
      'oss',
      'Open Source Extras',
      'Additional Open Source Details',
      profile.sectionCustomFields.oss,
      ['open source', 'custom']
    );

    // 8. Certifications (one card per certification)
    profile.certifications.forEach((cert, idx) => {
      const name = cert.name.trim() || `Certification ${idx + 1}`;
      const issueFormatted = formatDateByPreference(cert.issueDate, dateFormat);
      const fullBlock = joinNonEmpty(
        [
          cert.name,
          cert.issuer,
          issueFormatted,
          cert.credentialId ? `ID: ${cert.credentialId}` : '',
          cert.credentialUrl
        ],
        ' · '
      );

      const certSubItems = buildSubItems(`certifications.${cert.id}`, [
        { key: 'name', label: 'Certification Name', value: cert.name },
        { key: 'issuer', label: 'Issuing Organization', value: cert.issuer },
        {
          key: 'issueDate',
          label: 'Issue Date',
          value: issueFormatted,
          displayValue: formatDateSubDisplay(cert.issueDate)
        },
        { key: 'credentialId', label: 'Credential ID', value: cert.credentialId },
        { key: 'credentialUrl', label: 'Credential URL', value: cert.credentialUrl },
        ...(cert.extraFields || []).map((ef, eIdx) => ({
          key: `extra.${ef.id}`,
          label: str(ef.label).trim() || `Field ${eIdx + 1}`,
          value: ef.value
        }))
      ]);

      if (certSubItems.length === 0) return;

      pushEntry(
        `certifications.${cert.id}`,
        'certifications',
        'Certification',
        fullBlock || buildCombinedValue(certSubItems),
        ['certificate', 'license', 'badge', 'credential'],
        {
          title: name,
          subItems: certSubItems
        }
      );
    });
    pushCustomGroupCard(
      'certifications.custom',
      'certifications',
      'Certification Extras',
      'Additional Certification Details',
      profile.sectionCustomFields.certifications,
      ['certifications', 'custom']
    );

    // 7. Prompts (single consolidated card with live {company}/{role} template substitution)
    const rawPromptItems = [
      { key: 'whyJoin', label: 'Why I Want to Join', raw: profile.prompts.whyJoin },
      { key: 'strengths', label: "What I'm Good At", raw: profile.prompts.strengths },
      ...profile.prompts.customPrompts.map((cp, idx) => ({
        key: `custom.${cp.id}`,
        label: cp.title.trim() || `Prompt ${idx + 1}`,
        raw: cp.answer
      })),
      ...profile.sectionCustomFields.prompts.map((cf, idx) => ({
        key: `field.${cf.id}`,
        label: str(cf.label).trim() || `Prompt ${idx + 1}`,
        raw: cf.value
      }))
    ];
    const hasPromptTemplate = rawPromptItems.some((item) => TEMPLATE_VAR_RE.test(item.raw));
    const promptSubItems = buildSubItems(
      'prompts',
      rawPromptItems.map((item) => ({
        key: item.key,
        label: item.label,
        value: applyTemplate(item.raw, context, profile)
      }))
    );
    const resolvedVariants = (profile.prompts.variants || [])
      .filter((v) => str(v.label).trim() && str(v.answer).trim())
      .map((v) => ({
        id: v.id,
        target: v.target === 'strengths' ? 'strengths' : 'whyJoin',
        label: v.label.trim(),
        value: applyTemplate(v.answer, context, profile)
      }));
    if (promptSubItems.length > 0) {
      pushEntry(
        'prompts.card',
        'prompts',
        'Prompts & Strengths',
        buildCombinedValue(promptSubItems),
        ['motivation', 'cover letter', 'pitch', 'bio', 'qa', 'why join'],
        {
          title: 'Why Join, Strengths & Q&A',
          subItems: promptSubItems,
          variants: resolvedVariants,
          isTemplate:
            hasPromptTemplate ||
            (profile.prompts.variants || []).some((v) => TEMPLATE_VAR_RE.test(v.answer))
        }
      );
    }

    // 8. Custom Fields (single consolidated card)
    const customHasTemplate = profile.customFields.some((cf) => TEMPLATE_VAR_RE.test(cf.value));
    pushCustomGroupCard(
      'custom.card',
      'custom',
      'Custom Fields',
      'Custom Fields',
      profile.customFields,
      ['extra', 'field', 'custom'],
      { isTemplate: customHasTemplate }
    );

    // 9. Extra Organized Sections (from unknown structured objects/arrays or custom CSV sections)
    profile.extraSections.forEach((sec, idx) => {
      const title = sec.title.trim() || `Extra Section ${idx + 1}`;
      const secHasTemplate = (sec.items || []).some((item) => TEMPLATE_VAR_RE.test(item.value));
      pushCustomGroupCard(
        `extraSection.${sec.id}`,
        'custom',
        title,
        title,
        sec.items,
        ['extra', 'section', title.toLowerCase()],
        { isTemplate: secHasTemplate }
      );
    });

    // Keep pinned entries first while preserving section order within each group
    entries.sort((a, b) => {
      if (a.pinned === b.pinned) return 0;
      return a.pinned ? -1 : 1;
    });

    return entries;
  }

  const SYNONYM_MAP = {
    phone: ['mobile', 'tel', 'contact'],
    cell: ['mobile', 'phone'],
    mobile: ['phone', 'tel'],
    mail: ['email'],
    grad: ['graduation', 'college', 'university'],
    gpa: ['cgpa', 'score', 'percentage'],
    marks: ['score', 'cgpa', 'percentage', 'subjects'],
    score: ['cgpa', 'percentage', 'marks'],
    coding: ['languages', 'skills', 'programming'],
    tech: ['skills', 'stack', 'technologies'],
    stack: ['skills', 'technologies', 'tech'],
    work: ['experience', 'company', 'employer'],
    job: ['experience', 'role', 'company'],
    employer: ['company', 'experience'],
    uni: ['university', 'college'],
    college: ['university'],
    cert: ['certification', 'certifications', 'certificate'],
    certs: ['certifications', 'certificate'],
    oss: ['open source', 'github', 'pr'],
    repo: ['repository', 'github', 'open source', 'projects'],
    cover: ['why join', 'motivation'],
    motivation: ['why join'],
    bio: ['strengths', 'about'],
    about: ['strengths', 'bio'],
    pin: ['postal', 'zip'],
    zip: ['postal', 'pin'],
    birth: ['dob', 'birthday'],
    birthday: ['dob', 'birth'],
    salutation: ['title']
  };

  function tokenMatchesText(token, textLower) {
    if (textLower.includes(token)) return true;
    const alts = SYNONYM_MAP[token];
    if (!alts) return false;
    return alts.some((syn) => textLower.includes(syn));
  }

  function filterIndexEntries(entries, query, category) {
    const q = str(query).trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const cat = str(category).trim() || 'all';

    return entries.filter((entry) => {
      if (cat === 'pinned' && !entry.pinned) return false;
      if (cat !== 'all' && cat !== 'pinned' && entry.category !== cat) return false;
      if (tokens.length === 0) return true;

      const haystack = `${entry.label} ${entry.value} ${entry.keywords}`.toLowerCase();
      return tokens.every((tok) => tokenMatchesText(tok, haystack));
    });
  }

  function createTemplateProfile() {
    const profile = createEmptyProfile();
    profile.links.otherLinks = [{ id: 'link-1', platform: '', url: '' }];
    profile.experiences = [
      {
        id: 'exp-1',
        company: '',
        role: '',
        startDate: '',
        endDate: '',
        location: '',
        description: '',
        extraFields: []
      }
    ];
    profile.projects = [
      {
        id: 'proj-1',
        name: '',
        techStack: '',
        liveUrl: '',
        repoUrl: '',
        description: '',
        extraFields: []
      }
    ];
    profile.openSource = [
      { id: 'oss-1', project: '', role: '', url: '', description: '', extraFields: [] }
    ];
    profile.certifications = [
      {
        id: 'cert-1',
        name: '',
        issuer: '',
        issueDate: '',
        credentialId: '',
        credentialUrl: '',
        extraFields: []
      }
    ];
    profile.prompts.customPrompts = [{ id: 'prm-1', title: '', answer: '' }];
    profile.customFields = [{ id: 'cust-1', label: '', value: '' }];
    return profile;
  }

  function hasNonEmptyField(obj, ignoreKeys) {
    if (!obj || typeof obj !== 'object') return false;
    const ignored = new Set(ignoreKeys || ['id']);
    return Object.entries(obj).some(([k, v]) => {
      if (ignored.has(k)) return false;
      if (Array.isArray(v)) {
        return v.some((item) => hasNonEmptyField(item));
      }
      return str(v).trim().length > 0;
    });
  }

  function pruneEmptyEntries(profileInput) {
    const profile = normalizeProfile(profileInput);
    profile.links.otherLinks = profile.links.otherLinks.filter((item) => hasNonEmptyField(item));
    ['tenth', 'twelfth', 'college'].forEach((k) => {
      profile.education[k].extraFields = (profile.education[k].extraFields || []).filter((item) =>
        hasNonEmptyField(item)
      );
    });
    profile.education.additional = profile.education.additional
      .map((item) => ({
        ...item,
        extraFields: (item.extraFields || []).filter((ef) => hasNonEmptyField(ef))
      }))
      .filter((item) => hasNonEmptyField(item, ['id', 'level']));
    profile.experiences = profile.experiences
      .map((item) => ({
        ...item,
        extraFields: (item.extraFields || []).filter((ef) => hasNonEmptyField(ef))
      }))
      .filter((item) => hasNonEmptyField(item));
    profile.projects = (profile.projects || [])
      .map((item) => ({
        ...item,
        extraFields: (item.extraFields || []).filter((ef) => hasNonEmptyField(ef))
      }))
      .filter((item) => hasNonEmptyField(item));
    profile.openSource = profile.openSource
      .map((item) => ({
        ...item,
        extraFields: (item.extraFields || []).filter((ef) => hasNonEmptyField(ef))
      }))
      .filter((item) => hasNonEmptyField(item));
    profile.certifications = (profile.certifications || [])
      .map((item) => ({
        ...item,
        extraFields: (item.extraFields || []).filter((ef) => hasNonEmptyField(ef))
      }))
      .filter((item) => hasNonEmptyField(item));
    profile.prompts.customPrompts = profile.prompts.customPrompts.filter((item) =>
      hasNonEmptyField(item)
    );
    profile.prompts.variants = (profile.prompts.variants || []).filter((item) =>
      hasNonEmptyField(item)
    );
    profile.customFields = profile.customFields.filter((item) => hasNonEmptyField(item));
    for (const key of SECTION_CUSTOM_KEYS) {
      profile.sectionCustomFields[key] = profile.sectionCustomFields[key].filter((item) =>
        hasNonEmptyField(item)
      );
    }
    profile.extraSections = (profile.extraSections || [])
      .map((sec) => ({
        ...sec,
        items: (sec.items || []).filter((item) => hasNonEmptyField(item))
      }))
      .filter((sec) => sec.items.length > 0);
    return profile;
  }

  function countWordsAndChars(text) {
    const raw = str(text);
    const trimmed = raw.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    return { chars: raw.length, words };
  }

  const OUTREACH_STARTERS = [
    {
      id: 'cover_letter',
      label: 'Short Cover Letter',
      title: 'Short Cover Letter ({company})',
      answer:
        'Hi {company} team,\n\nI am {fullName}, a {university} graduate ({cgpa}) experienced in {topSkills}. I am excited to apply for the {role} role and bring strong ownership and production reliability.\n\nThank you,\n{fullName}'
    },
    {
      id: 'referral',
      label: 'Referral Request',
      title: 'Referral Request ({company})',
      answer:
        'Hi there,\n\nI noticed the {role} opening at {company}. My background in {topSkills} aligns closely with the role requirements, and I would be grateful if you could refer me or point me to the hiring team.\n\nBest regards,\n{fullName}'
    },
    {
      id: 'followup',
      label: 'Recruiter Follow-Up',
      title: 'Recruiter Follow-Up ({company})',
      answer:
        'Hi {company} Recruiting Team,\n\nI applied for the {role} position on {today} and wanted to reiterate my strong interest. With hands-on experience in {topSkills}, I would welcome the chance to connect.\n\nThank you,\n{fullName}'
    },
    {
      id: 'thankyou',
      label: 'Interview Thank-You',
      title: 'Interview Thank-You ({company})',
      answer:
        'Hi team,\n\nThank you for taking the time to discuss the {role} role at {company} today. Our conversation further excited me about contributing with {topSkills} to the team.\n\nBest,\n{fullName}'
    }
  ];

  return {
    SCHEMA_VERSION,
    CATEGORIES,
    CATEGORY_LABELS,
    DATE_FORMATS,
    SECTION_CUSTOM_KEYS,
    OUTREACH_STARTERS,
    humanizeKey,
    countWordsAndChars,
    createEmptyProfile,
    createTemplateProfile,
    createSampleProfile,
    normalizeProfile,
    pruneEmptyEntries,
    applyTemplate,
    formatFullDate,
    formatDateByPreference,
    dedupeSkillsList,
    buildUniversalIndex,
    tokenMatchesText,
    filterIndexEntries
  };
});
