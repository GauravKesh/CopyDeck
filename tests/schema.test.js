'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const Core = require('../src/schema.js');
const Storage = require('../src/storage.js');
const Autofill = require('../src/autofill.js');

test('createEmptyProfile builds empty valid profile and produces empty index', () => {
  const empty = Core.createEmptyProfile();
  assert.equal(empty.version, Core.SCHEMA_VERSION);
  const index = Core.buildUniversalIndex(empty);
  assert.deepEqual(index, []);
});

test('createSampleProfile builds consolidated cards with individually copyable subItems for every section', () => {
  const sample = Core.createSampleProfile();
  const entries = Core.buildUniversalIndex(sample, {
    company: 'Vercel',
    role: 'Staff Engineer'
  });

  const ids = new Set(entries.map((e) => e.id));
  assert.ok(ids.has('personal.card'));
  assert.ok(ids.has('links.card'));
  assert.ok(ids.has('education.tenth'));
  assert.ok(ids.has('education.twelfth'));
  assert.ok(ids.has('education.college'));
  assert.ok(ids.has('experience.exp-1'));
  assert.ok(ids.has('skills.card'));
  assert.ok(ids.has('oss.oss-1'));
  assert.ok(ids.has('prompts.card'));
  assert.ok(ids.has('custom.card'));

  const personal = entries.find((e) => e.id === 'personal.card');
  assert.equal(personal.title, 'Aarav Kumar Sharma Jr.');
  assert.ok(personal.subItems.some((s) => s.key === 'title' && s.value === 'Mr.'));
  assert.ok(personal.subItems.some((s) => s.key === 'fullName' && s.value === 'Aarav Kumar Sharma Jr.'));
  assert.ok(personal.subItems.some((s) => s.key === 'email'));

  const college = entries.find((e) => e.id === 'education.college');
  assert.equal(college.title, 'NIT Karnataka, Surathkal');
  assert.equal(college.subItems.length, 8);
  assert.equal(college.subItems.find((s) => s.key === 'score').value, '8.92 CGPA');
  assert.equal(
    college.subItems.find((s) => s.key === 'joiningDate').displayValue,
    '2019-08-01 (01 August 2019)'
  );
  assert.equal(Core.formatFullDate('2023-05-30'), '30 May 2023');
  assert.equal(Core.formatFullDate('2019'), '');

  const exp = entries.find((e) => e.id === 'experience.exp-1');
  assert.equal(exp.title, 'Acme Cloud Systems');
  assert.ok(exp.subItems.some((s) => s.key === 'company' && s.value === 'Acme Cloud Systems'));
  assert.ok(exp.subItems.some((s) => s.key === 'startDate' && s.value === '2023-07'));
  assert.ok(exp.subItems.some((s) => s.key === 'endDate' && s.value === 'Present'));
  assert.ok(exp.subItems.some((s) => s.key === 'description'));

  const skills = entries.find((e) => e.id === 'skills.card');
  assert.equal(skills.title, 'Technical Skills');
  assert.ok(skills.value.includes('TypeScript'));
  assert.ok(skills.subItems.some((s) => s.key === 'frontend'));
  assert.ok(skills.subItems.some((s) => s.key === 'backend'));
  assert.ok(skills.subItems.some((s) => s.key === 'coreCs'));

  const oss = entries.find((e) => e.id === 'oss.oss-1');
  assert.equal(oss.title, 'open-telemetry/opentelemetry-js');
  assert.ok(oss.subItems.some((s) => s.key === 'url'));
  assert.ok(oss.subItems.some((s) => s.key === 'description'));

  const prompts = entries.find((e) => e.id === 'prompts.card');
  const whyJoin = prompts.subItems.find((s) => s.key === 'whyJoin');
  assert.ok(whyJoin.value.includes('Vercel'));
  assert.ok(whyJoin.value.includes('Staff Engineer'));
  assert.ok(!whyJoin.value.includes('{company}'));
  assert.ok(!whyJoin.value.includes('{role}'));
});

test('pinned entries are sorted first in Universal Index', () => {
  const sample = Core.createSampleProfile();
  sample.pinnedIds = ['prompts.card', 'skills.card'];
  const entries = Core.buildUniversalIndex(sample);
  assert.equal(entries[0].pinned, true);
  assert.equal(entries[1].pinned, true);
  assert.equal(entries[2].pinned, false);
});

test('filterIndexEntries supports multi-word search and category filters across subItems', () => {
  const sample = Core.createSampleProfile();
  const entries = Core.buildUniversalIndex(sample);

  const tenthMatches = Core.filterIndexEntries(entries, '10th cgpa', 'all');
  assert.ok(tenthMatches.some((e) => e.id === 'education.tenth'));

  const ossMatches = Core.filterIndexEntries(entries, 'opentelemetry', 'oss');
  assert.ok(ossMatches.length >= 1);
  assert.ok(ossMatches.every((e) => e.category === 'oss'));

  const pinnedOnly = Core.filterIndexEntries(entries, '', 'pinned');
  assert.equal(pinnedOnly.length, sample.pinnedIds.length);
  assert.ok(pinnedOnly.every((e) => e.pinned));
});

test('dedupeSkillsList combines and deduplicates skills case-insensitively', () => {
  const unique = Core.dedupeSkillsList({
    languages: 'Python, Go, TypeScript',
    frontend: 'React, Tailwind CSS',
    backend: 'Node.js, Express',
    frameworks: 'React, go',
    tools: 'PostgreSQL; python',
    coreCs: 'DSA, DBMS',
    other: 'Docker\nREST APIs'
  });
  assert.deepEqual(unique, [
    'Python',
    'Go',
    'TypeScript',
    'React',
    'Tailwind CSS',
    'Node.js',
    'Express',
    'PostgreSQL',
    'DSA',
    'DBMS',
    'Docker',
    'REST APIs'
  ]);
});

test('normalizeProfile rejects invalid inputs and safely normalizes partial payloads', () => {
  assert.throws(() => Core.normalizeProfile(null), /JSON object/);
  assert.throws(() => Core.normalizeProfile(['bad']), /JSON object/);

  const normalized = Core.normalizeProfile({
    personal: { fullName: 'Jane Doe', mobile: 1234567890 },
    experiences: [{ company: 'Beta Inc', duration: 'Jan 2022 – Present', description: 'Led API team' }, null],
    pinnedIds: ['personal.card', 'personal.card', '']
  });

  assert.equal(normalized.personal.fullName, 'Jane Doe');
  assert.equal(normalized.personal.mobile, '1234567890');
  assert.equal(normalized.experiences.length, 1);
  assert.equal(normalized.experiences[0].id, 'exp-1');
  assert.equal(normalized.experiences[0].startDate, 'Jan 2022');
  assert.equal(normalized.experiences[0].endDate, 'Present');
  assert.deepEqual(normalized.pinnedIds, ['personal.card']);
});

test('Storage serializeExport and parseImportedJson round-trip safely', () => {
  const sample = Core.createSampleProfile();
  const json = Storage.serializeExport(sample);
  const restored = Storage.parseImportedJson(json);

  assert.equal(restored.personal.firstName, sample.personal.firstName);
  assert.equal(restored.personal.fullName, sample.personal.fullName);
  assert.equal(restored.education.college.score, sample.education.college.score);
  assert.equal(restored.education.college.subjectMarks, sample.education.college.subjectMarks);
  assert.equal(restored.openSource.length, sample.openSource.length);
  assert.throws(() => Storage.parseImportedJson('{bad json'), /Invalid JSON/);
});

test('personal fullName composes from first, middle, last, and suffix and legacy education migrates', () => {
  const profile = Core.normalizeProfile({
    personal: {
      firstName: 'Gaurav',
      middleName: 'Kesh',
      lastName: 'Roushan',
      suffix: 'Jr.',
      fullName: 'Stale Value'
    },
    education: {
      tenth: { school: 'DAV Public School', board: 'CBSE', year: '2018', score: '95%' },
      college: { institution: 'Presidency University', degree: 'B.Tech', branch: 'CSE', year: '2026', cgpa: '8.9' },
      additional: [
        {
          level: 'Diploma',
          institution: 'Tech Institute',
          location: 'Bengaluru',
          degree: 'Diploma',
          branch: 'Cloud',
          joiningDate: '2024-01',
          passingDate: '2024-12',
          score: '92%',
          subjectMarks: 'Cloud: 95, Linux: 90'
        }
      ]
    }
  });

  assert.equal(profile.personal.fullName, 'Gaurav Kesh Roushan Jr.');
  assert.equal(profile.education.tenth.institution, 'DAV Public School');
  assert.equal(profile.education.tenth.degree, 'CBSE');
  assert.equal(profile.education.tenth.passingDate, '2018');
  assert.equal(profile.education.college.score, '8.9');

  const entries = Core.buildUniversalIndex(profile);
  const personal = entries.find((e) => e.id === 'personal.card');
  assert.equal(personal.subItems.find((s) => s.key === 'fullName').value, 'Gaurav Kesh Roushan Jr.');
  assert.equal(personal.subItems.find((s) => s.key === 'suffix').value, 'Jr.');

  const extraEdu = entries.find((e) => e.id === 'education.extra.edu-1');
  assert.ok(extraEdu.value.includes('Tech Institute'));
  assert.ok(extraEdu.value.includes('92%'));
  assert.ok(extraEdu.value.includes('Cloud: 95, Linux: 90'));
});

test('sectionCustomFields index inside consolidated cards and skills feed into skills.card', () => {
  const profile = Core.normalizeProfile({
    skills: { languages: 'TypeScript' },
    sectionCustomFields: {
      personal: [{ label: 'Pronouns', value: 'He/Him' }],
      skills: [{ label: 'AI / ML', value: 'PyTorch, LangChain' }],
      prompts: [{ label: 'Why {company}?', value: 'Excited about {company} {role} role.' }]
    }
  });

  const entries = Core.buildUniversalIndex(profile, { company: 'Stripe', role: 'Backend' });
  const personal = entries.find((e) => e.id === 'personal.card');
  assert.equal(personal.subItems.find((s) => s.label === 'Pronouns').value, 'He/Him');

  const skills = entries.find((e) => e.id === 'skills.card');
  assert.equal(skills.value, 'TypeScript, PyTorch, LangChain');
  assert.equal(skills.subItems.find((s) => s.label === 'AI / ML').value, 'PyTorch, LangChain');

  const prompts = entries.find((e) => e.id === 'prompts.card');
  assert.equal(
    prompts.subItems.find((s) => s.label === 'Why {company}?').value,
    'Excited about Stripe Backend role.'
  );
});

test('Storage loadTheme and saveTheme persist valid themes and reject invalid values', async () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  try {
    assert.equal(await Storage.loadTheme(), 'system');
    assert.equal(await Storage.saveTheme('light'), 'light');
    assert.equal(await Storage.loadTheme(), 'light');
    assert.equal(await Storage.saveTheme('dark'), 'dark');
    assert.equal(await Storage.loadTheme(), 'dark');
    assert.equal(await Storage.saveTheme('neon'), 'system');
    assert.equal(await Storage.loadTheme(), 'system');
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('serializeTemplateJson and empty CSV template parse cleanly and prune blank entries', () => {
  const jsonTemplate = Storage.serializeTemplateJson();
  const parsedTemplate = JSON.parse(jsonTemplate);
  assert.equal(parsedTemplate.template, true);
  assert.equal(parsedTemplate.profile.experiences.length, 1);
  assert.equal(parsedTemplate.profile.experiences[0].company, '');

  const importedBlankJson = Storage.parseImportedFile(jsonTemplate, 'mydata-template.json');
  assert.deepEqual(Core.buildUniversalIndex(importedBlankJson), []);

  const csvTemplate = Storage.serializeProfileToCsv(null, { isTemplate: true });
  assert.ok(csvTemplate.includes('Section,Entry,Field,Value'));
  assert.ok(csvTemplate.includes('personal,1,firstName,'));
  assert.ok(csvTemplate.includes('education,college,subjectMarks,'));
  assert.ok(csvTemplate.includes('skills,1,coreCs,'));

  const importedBlankCsv = Storage.parseImportedFile(csvTemplate, 'mydata-template.csv');
  assert.deepEqual(Core.buildUniversalIndex(importedBlankCsv), []);
});

test('CSV export and import round-trip complex multiline, quoted, and custom entries', () => {
  const sample = Core.createSampleProfile();
  sample.experiences[0].description = 'Built "fast", scalable APIs\nReduced latency by 38%';
  sample.sectionCustomFields.skills = [{ id: 's-1', label: 'AI / ML', value: 'PyTorch, LangChain' }];

  const csv = Storage.serializeProfileToCsv(sample);
  const restored = Storage.parseImportedFile(csv, 'backup.csv');

  assert.equal(restored.personal.title, sample.personal.title);
  assert.equal(restored.personal.fullName, sample.personal.fullName);
  assert.equal(restored.education.college.score, sample.education.college.score);
  assert.equal(restored.experiences[0].description, sample.experiences[0].description);
  assert.equal(restored.skills.coreCs, sample.skills.coreCs);
  assert.equal(restored.sectionCustomFields.skills[0].value, 'PyTorch, LangChain');
});

test('import enforces 2 MB limit and applyTemplate treats $ safely', () => {
  const oversized = 'a'.repeat(Storage.MAX_IMPORT_BYTES + 1);
  assert.throws(() => Storage.parseImportedFile(oversized, 'big.json'), /exceeds 2 MB/);

  const rendered = Core.applyTemplate('Join {company} as {role}', {
    company: 'Cash$1 $& App',
    role: 'Eng$$'
  });
  assert.equal(rendered, 'Join Cash$1 $& App as Eng$$');
});

test('unknown JSON keys inside sections and top-level objects organize cleanly and idempotently', () => {
  const customJson = JSON.stringify({
    personal: {
      firstName: 'Gaurav',
      nationality: 'Indian',
      languagesSpoken: ['English', 'Hindi']
    },
    education: {
      college: {
        institution: 'Presidency University',
        honors: 'Dean List'
      }
    },
    experiences: [
      {
        company: 'Acme',
        techStack: 'Go, Redis',
        teamSize: 6
      }
    ],
    noticePeriod: '15 days',
    certifications: ['AWS SAA', 'CKA'],
    projects: [
      { name: 'Shortify', url: 'https://shortify.dev' }
    ],
    awards: ['SIH 2024 Semifinalist', 'Dean Honor Roll']
  });

  const imported = Storage.parseImportedFile(customJson, 'custom.json');
  // Re-normalizing should be idempotent (no duplicates)
  const renormalized = Core.normalizeProfile(imported);
  assert.equal(renormalized.sectionCustomFields.personal.length, 2);
  assert.equal(renormalized.education.college.extraFields.length, 1);
  assert.equal(renormalized.experiences[0].extraFields.length, 2);
  assert.equal(renormalized.customFields.length, 1);
  assert.equal(renormalized.certifications.length, 2);
  assert.equal(renormalized.projects.length, 1);
  assert.equal(renormalized.extraSections.length, 1);

  const entries = Core.buildUniversalIndex(renormalized);
  const personal = entries.find((e) => e.id === 'personal.card');
  assert.ok(personal.subItems.some((s) => s.label === 'Nationality' && s.value === 'Indian'));
  assert.ok(personal.subItems.some((s) => s.label === 'Languages Spoken' && s.value === 'English, Hindi'));

  const college = entries.find((e) => e.id === 'education.college');
  assert.ok(college.subItems.some((s) => s.label === 'Honors' && s.value === 'Dean List'));

  const exp = entries.find((e) => e.id === 'experience.exp-1');
  assert.ok(exp.subItems.some((s) => s.label === 'Tech Stack' && s.value === 'Go, Redis'));

  const cert1 = entries.find((e) => e.id === 'certifications.cert-1');
  assert.equal(cert1.title, 'AWS SAA');

  const projCard = entries.find((e) => e.id === 'projects.proj-1');
  assert.equal(projCard.title, 'Shortify');
  assert.ok(projCard.subItems.some((s) => s.value === 'https://shortify.dev'));

  const awardsCard = entries.find((e) => e.id === 'extraSection.ext-sec-awards');
  assert.equal(awardsCard.title, 'Awards');
  assert.equal(awardsCard.subItems[0].value, 'SIH 2024 Semifinalist, Dean Honor Roll');
});

test('unknown CSV sections, extra fields, and 2-column CSVs organize cleanly', () => {
  const customCsv = [
    'Section,Entry,Field,Value',
    'personal,1,firstName,Gaurav',
    'personal,1,nationality,Indian',
    'experiences,1,company,Acme',
    'experiences,1,techStack,"Go, Redis"',
    'Awards,1,Hackathon,SIH Semifinalist',
    'Awards,2,Fellowship,Keploy Fellow'
  ].join('\n');

  const imported = Storage.parseImportedFile(customCsv, 'custom.csv');
  const entries = Core.buildUniversalIndex(imported);

  const personal = entries.find((e) => e.id === 'personal.card');
  assert.ok(personal.subItems.some((s) => s.label === 'Nationality' && s.value === 'Indian'));

  const exp = entries.find((e) => e.id === 'experience.exp-1');
  assert.ok(exp.subItems.some((s) => s.label === 'Tech Stack' && s.value === 'Go, Redis'));

  const awardsCard = entries.find((e) => e.id === 'extraSection.ext-sec-awards');
  assert.equal(awardsCard.title, 'Awards');
  assert.equal(awardsCard.subItems.length, 2);

  // Round-trip extraSections back through CSV export/import
  const exportedCsv = Storage.serializeProfileToCsv(imported);
  const roundTripped = Storage.parseImportedFile(exportedCsv, 'roundtrip.csv');
  assert.equal(roundTripped.extraSections[0].items.length, 2);

  // 2-column Key,Value CSV
  const twoCol = 'Field,Value\nworkAuthorization,Authorized in India\nexpectedCtc,24 LPA';
  const twoColImported = Storage.parseImportedFile(twoCol, 'simple.csv');
  const twoColEntries = Core.buildUniversalIndex(twoColImported);
  const customCard = twoColEntries.find((e) => e.id === 'custom.card');
  assert.equal(customCard.subItems.length, 2);
  assert.equal(customCard.subItems[0].label, 'Work Authorization');
});

test('dateFormat switcher formats dates across Personal, Education, Experience, and Certifications', () => {
  const sample = Core.createSampleProfile();
  assert.equal(Core.formatDateByPreference('2019-08-01', 'DD/MM/YYYY'), '01/08/2019');
  assert.equal(Core.formatDateByPreference('2019-08-01', 'MM/DD/YYYY'), '08/01/2019');
  assert.equal(Core.formatDateByPreference('2019-08-01', 'full'), '01 August 2019');
  assert.equal(Core.formatDateByPreference('Present', 'DD/MM/YYYY'), 'Present');

  const entries = Core.buildUniversalIndex(sample, { dateFormat: 'DD/MM/YYYY' });
  const personal = entries.find((e) => e.id === 'personal.card');
  assert.equal(personal.subItems.find((s) => s.key === 'dob').value, '14/05/2001');

  const college = entries.find((e) => e.id === 'education.college');
  assert.equal(college.subItems.find((s) => s.key === 'joiningDate').value, '01/08/2019');

  const cert = entries.find((e) => e.id === 'certifications.cert-1');
  assert.equal(cert.subItems.find((s) => s.key === 'issueDate').value, '15/03/2024');
});

test('multi-profile store migrates legacy profile, date format, and applied log persist cleanly', async () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  try {
    const legacy = Core.createSampleProfile();
    store.set(Storage.STORAGE_KEY, JSON.stringify(legacy));

    const profilesStore = await Storage.loadProfilesStore();
    assert.equal(profilesStore.profiles.length, 1);
    assert.equal(profilesStore.profiles[0].name, 'Default');
    assert.equal(profilesStore.profiles[0].data.personal.firstName, 'Aarav');

    profilesStore.profiles.push({
      id: 'backend',
      name: 'Backend',
      data: Core.normalizeProfile({ personal: { firstName: 'Backend', lastName: 'Dev' } })
    });
    profilesStore.activeProfileId = 'backend';
    await Storage.saveProfilesStore(profilesStore);

    const activeProfile = await Storage.loadProfile();
    assert.equal(activeProfile.personal.firstName, 'Backend');

    assert.equal(await Storage.saveDateFormat('MM/DD/YYYY'), 'MM/DD/YYYY');
    assert.equal(await Storage.loadDateFormat(), 'MM/DD/YYYY');

    const savedLog = await Storage.saveAppliedLog([
      { company: 'Stripe', role: 'SWE', status: 'Interview', profileName: 'Backend' }
    ]);
    assert.equal(savedLog.length, 1);
    const loadedLog = await Storage.loadAppliedLog();
    assert.equal(loadedLog[0].company, 'Stripe');
    const logCsv = Storage.serializeAppliedLogToCsv(loadedLog);
    assert.ok(logCsv.includes('Stripe,SWE,Interview,Backend'));
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('encrypted backup export and import round-trip with AES-256-GCM and reject wrong passphrase', async () => {
  const sample = Core.createSampleProfile();
  const encryptedText = await Storage.serializeEncryptedExport(sample, 'super-secret-pass');
  assert.equal(Storage.isEncryptedJson(encryptedText), true);
  assert.equal(Storage.isEncryptedJson('{"plain":true}'), false);

  const decrypted = await Storage.parseEncryptedJson(encryptedText, 'super-secret-pass');
  assert.equal(decrypted.personal.fullName, sample.personal.fullName);
  assert.equal(decrypted.projects[0].name, 'Shortify Enterprise');

  await assert.rejects(
    () => Storage.parseEncryptedJson(encryptedText, 'wrong-pass'),
    /Incorrect passphrase/
  );
});

test('Autofill matches form fields accurately and ignores password/hidden inputs', () => {
  const Autofill = require('../src/autofill.js');
  const sample = Core.createSampleProfile();
  const values = Autofill.buildAutofillValues(sample, {
    company: 'Vercel',
    role: 'SWE',
    dateFormat: 'DD/MM/YYYY'
  });

  assert.equal(Autofill.matchFieldRule({ type: 'email', name: 'candidate_email' }, values).value, sample.personal.email);
  assert.equal(Autofill.matchFieldRule({ type: 'text', labelText: 'LinkedIn Profile URL' }, values).value, sample.links.linkedin);
  assert.equal(Autofill.matchFieldRule({ type: 'text', placeholder: 'College / University' }, values).value, sample.education.college.institution);
  assert.equal(Autofill.matchFieldRule({ type: 'text', name: 'dob' }, values).value, '14/05/2001');
  assert.equal(Autofill.matchFieldRule({ type: 'password', name: 'email' }, values), null);
  assert.equal(Autofill.matchFieldRule({ type: 'hidden', name: 'first_name' }, values), null);
});

test('runPageAutofillInTab resolves aria-labelledby and Google Forms headings safely', () => {
  const Autofill = require('../src/autofill.js');
  const sample = Core.createSampleProfile();
  const values = Autofill.buildAutofillValues(sample);
  const rules = Autofill.getSerializableRules();

  class FakeInputProto {}
  Object.defineProperty(FakeInputProto.prototype, 'value', {
    get() { return this._val || ''; },
    set(v) { this._val = v; },
    configurable: true
  });
  function FakeEvent(type) { this.type = type; }

  const elFirst = Object.assign(new FakeInputProto(), {
    tagName: 'INPUT',
    type: 'text',
    disabled: false,
    readOnly: false,
    id: '',
    name: '',
    placeholder: '',
    getBoundingClientRect: () => ({ width: 200, height: 32 }),
    getAttribute: (k) => (k === 'aria-labelledby' ? 'q1-title' : k === 'aria-label' ? 'Your answer' : null),
    closest: () => null,
    dispatchEvent: () => {}
  });
  const elEmail = Object.assign(new FakeInputProto(), {
    tagName: 'INPUT',
    type: 'text',
    disabled: false,
    readOnly: false,
    id: '',
    name: '',
    placeholder: '',
    getBoundingClientRect: () => ({ width: 200, height: 32 }),
    getAttribute: () => null,
    closest: (sel) =>
      sel === '[role="listitem"]'
        ? { querySelector: (q) => (q === '[role="heading"]' ? { textContent: 'Email' } : null) }
        : null,
    dispatchEvent: () => {}
  });

  const prev = {
    document: global.document,
    window: global.window,
    CSS: global.CSS,
    Event: global.Event
  };
  try {
    global.window = {
      HTMLInputElement: { prototype: FakeInputProto.prototype },
      HTMLTextAreaElement: { prototype: FakeInputProto.prototype }
    };
    global.CSS = { escape: (s) => s };
    global.Event = FakeEvent;
    global.document = {
      querySelectorAll: () => [elFirst, elEmail],
      querySelector: () => null,
      getElementById: (id) => (id === 'q1-title' ? { textContent: 'First Name' } : null)
    };

    const res = Autofill.runPageAutofillInTab(values, rules);
    assert.equal(res.filledCount, 2);
    assert.equal(elFirst.value, sample.personal.firstName);
    assert.equal(elEmail.value, sample.personal.email);
  } finally {
    global.document = prev.document;
    global.window = prev.window;
    global.CSS = prev.CSS;
    global.Event = prev.Event;
  }
});

test('smart synonym search matches common user terms', () => {
  const sample = Core.createSampleProfile();
  const entries = Core.buildUniversalIndex(sample);

  const gradMatches = Core.filterIndexEntries(entries, 'grad marks', 'all');
  assert.ok(gradMatches.some((e) => e.id === 'education.college'));

  const cellMatches = Core.filterIndexEntries(entries, 'cell', 'all');
  assert.ok(cellMatches.some((e) => e.id === 'personal.card'));

  const coverMatches = Core.filterIndexEntries(entries, 'cover', 'all');
  assert.ok(coverMatches.some((e) => e.id === 'prompts.card'));
});

test('AI helpers build context pack, analyze job descriptions, and parse resume text safely', () => {
  const AI = require('../src/ai_helpers.js');
  const sample = Core.createSampleProfile();

  const pack = AI.buildAiContextPack(sample, { company: 'Stripe', role: 'Backend Engineer' });
  assert.ok(pack.includes('Use ONLY the verified facts'));
  assert.ok(pack.includes('Company: Stripe'));
  assert.ok(pack.includes('Acme Cloud Systems'));
  assert.ok(pack.includes('Shortify Enterprise'));

  const jd = 'Looking for a Backend Engineer with TypeScript, Go, PostgreSQL, Docker, and Rust or Terraform.';
  const analysis = AI.analyzeJobDescription(jd, sample);
  assert.ok(analysis.matched.includes('TypeScript'));
  assert.ok(analysis.matched.includes('Go'));
  assert.ok(analysis.matched.includes('PostgreSQL'));
  assert.ok(analysis.missing.includes('Rust'));
  assert.ok(analysis.missing.includes('Terraform'));
  assert.ok(analysis.matchPercent > 0 && analysis.matchPercent < 100);

  const rawResume = [
    'Riya Sen',
    'riya.sen@example.com | +91 99887 76655',
    'https://linkedin.com/in/riyasen https://github.com/riyasen',
    'Education',
    'NIT Karnataka',
    'B.Tech in Computer Science CGPA: 9.1',
    '10th CBSE 96.2%',
    'Skills',
    'Python, FastAPI, PostgreSQL, Docker, React',
    'Experience',
    'Software Engineer @ Acme Systems | 2023-06 - Present',
    '- Built scalable microservices in Go and Python',
    'Projects',
    'Shortify | Go, Redis',
    '- High-throughput URL shortener',
    'Certifications',
    'AWS Solutions Architect - Amazon Web Services'
  ].join('\n');

  const parsed = AI.parseResumeTextToProfile(rawResume);
  assert.equal(parsed.personal.firstName, 'Riya');
  assert.equal(parsed.personal.lastName, 'Sen');
  assert.equal(parsed.personal.email, 'riya.sen@example.com');
  assert.equal(parsed.links.linkedin, 'https://linkedin.com/in/riyasen');
  assert.equal(parsed.links.github, 'https://github.com/riyasen');
  assert.equal(parsed.education.college.score, '9.1 CGPA');
  assert.equal(parsed.education.college.degree, 'B.Tech');
  assert.equal(parsed.education.tenth.score, '96.2%');
  assert.ok(parsed.skills.languages.includes('Python'));
  assert.ok(parsed.skills.frontend.includes('React'));
  assert.ok(parsed.skills.backend.includes('FastAPI'));
  assert.ok(parsed.skills.tools.includes('PostgreSQL'));
  assert.equal(parsed.experiences.length, 1);
  assert.equal(parsed.experiences[0].company, 'Acme Systems');
  assert.equal(parsed.experiences[0].startDate, '2023-06');
  assert.equal(parsed.experiences[0].endDate, 'Present');
  assert.equal(parsed.projects.length, 1);
  assert.equal(parsed.projects[0].name, 'Shortify');
  assert.equal(parsed.certifications.length, 1);
  assert.equal(parsed.certifications[0].name, 'AWS Solutions Architect');

  // Merge should preserve existing non-empty fields
  const existing = Core.normalizeProfile({ personal: { firstName: 'Existing' } });
  const merged = AI.mergeParsedIntoProfile(existing, parsed);
  assert.equal(merged.personal.firstName, 'Existing');
  assert.equal(merged.personal.email, 'riya.sen@example.com');
  assert.ok(merged.skills.languages.includes('Python'));
});

test('ResumeParser extracts text from DOCX (ZIP + deflate-raw), PDF (FlateDecode), and TXT files', async () => {
  const zlib = require('node:zlib');
  const ResumeParser = require('../src/resume_parser.js');
  const AI = require('../src/ai_helpers.js');

  // 1. TXT file
  const txtBuf = Buffer.from('Aarav Sharma\naarav@example.com\nhttps://github.com/aarav', 'utf8');
  const txtOut = await ResumeParser.extractResumeTextFromBuffer(new Uint8Array(txtBuf), 'resume.txt');
  assert.ok(txtOut.includes('aarav@example.com'));

  // 2. Synthetic DOCX (ZIP with word/document.xml compressed with deflate-raw)
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
    '<w:p><w:r><w:t>Meera Nair</w:t></w:r></w:p>' +
    '<w:p><w:r><w:t>meera.nair@example.com</w:t></w:r></w:p>' +
    '<w:p><w:r><w:t>Skills: TypeScript, React, Node.js, PostgreSQL</w:t></w:r></w:p>' +
    '</w:body></w:document>';
  const nameBuf = Buffer.from('word/document.xml', 'utf8');
  const rawXmlBuf = Buffer.from(xml, 'utf8');
  const compXmlBuf = zlib.deflateRawSync(rawXmlBuf);

  const localHeader = Buffer.alloc(30 + nameBuf.length);
  localHeader.writeUInt32LE(0x04034b50, 0);
  localHeader.writeUInt16LE(20, 4);
  localHeader.writeUInt16LE(8, 8); // deflate
  localHeader.writeUInt32LE(compXmlBuf.length, 18);
  localHeader.writeUInt32LE(rawXmlBuf.length, 22);
  localHeader.writeUInt16LE(nameBuf.length, 26);
  nameBuf.copy(localHeader, 30);

  const cdOffset = localHeader.length + compXmlBuf.length;
  const cdHeader = Buffer.alloc(46 + nameBuf.length);
  cdHeader.writeUInt32LE(0x02014b50, 0);
  cdHeader.writeUInt16LE(20, 4);
  cdHeader.writeUInt16LE(20, 6);
  cdHeader.writeUInt16LE(8, 10);
  cdHeader.writeUInt32LE(compXmlBuf.length, 20);
  cdHeader.writeUInt32LE(rawXmlBuf.length, 24);
  cdHeader.writeUInt16LE(nameBuf.length, 28);
  cdHeader.writeUInt32LE(0, 42);
  nameBuf.copy(cdHeader, 46);

  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cdHeader.length, 12);
  eocd.writeUInt32LE(cdOffset, 16);

  const docxBuf = Buffer.concat([localHeader, compXmlBuf, cdHeader, eocd]);
  const docxText = await ResumeParser.extractResumeTextFromBuffer(new Uint8Array(docxBuf), 'cv.docx');
  const docxProfile = AI.parseResumeTextToProfile(docxText);
  assert.equal(docxProfile.personal.firstName, 'Meera');
  assert.equal(docxProfile.personal.email, 'meera.nair@example.com');
  assert.ok(docxProfile.skills.frontend.includes('React'));

  // 3. Synthetic FlateDecode PDF
  const pdfStreamContent = Buffer.from(
    'BT /F1 12 Tf 72 720 Td (Kabir Verma) Tj T* (kabir@example.com) Tj T* (Skills: Go, Docker, Kubernetes) Tj ET',
    'latin1'
  );
  const compPdfStream = zlib.deflateSync(pdfStreamContent);
  const pdfBytes = Buffer.concat([
    Buffer.from(`%PDF-1.4\n1 0 obj\n<< /Length ${compPdfStream.length} /Filter /FlateDecode >>\nstream\n`, 'latin1'),
    compPdfStream,
    Buffer.from('\nendstream\nendobj\n%%EOF', 'latin1')
  ]);
  const pdfText = await ResumeParser.extractResumeTextFromBuffer(new Uint8Array(pdfBytes), 'resume.pdf');
  const pdfProfile = AI.parseResumeTextToProfile(pdfText);
  assert.equal(pdfProfile.personal.firstName, 'Kabir');
  assert.equal(pdfProfile.personal.email, 'kabir@example.com');
  assert.ok(pdfProfile.skills.languages.includes('Go'));
  assert.ok(pdfProfile.skills.tools.includes('Docker'));

  // 4. PDF TJ kerning + ToUnicode CMap decoding
  const cmapStream = Buffer.from(
    '/CIDInit /ProcSet findresource begin\n1 beginbfchar\n<0001> <0041>\n<0002> <0062>\nendbfchar\nend',
    'latin1'
  );
  const tjStream = Buffer.from(
    'BT /F1 12 Tf [(Ga) -10 (urav) -260 (Verma)] TJ T* <00010002> Tj ET',
    'latin1'
  );
  const compCmap = zlib.deflateSync(cmapStream);
  const compTj = zlib.deflateSync(tjStream);
  const cmapPdf = Buffer.concat([
    Buffer.from(`%PDF-1.4\n1 0 obj\n<< /Length ${compCmap.length} /Filter /FlateDecode >>\nstream\n`, 'latin1'),
    compCmap,
    Buffer.from(`\nendstream\nendobj\n2 0 obj\n<< /Length ${compTj.length} /Filter /FlateDecode >>\nstream\n`, 'latin1'),
    compTj,
    Buffer.from('\nendstream\nendobj\n%%EOF', 'latin1')
  ]);
  const cmapOut = await ResumeParser.extractResumeTextFromBuffer(new Uint8Array(cmapPdf), 'cmap.pdf');
  assert.ok(cmapOut.includes('Gaurav Verma'));
  assert.ok(cmapOut.includes('Ab'));
});

test('parseResumeTextToProfile handles ALL CAPS headers, scheme-less URLs, and multi-line sections', () => {
  const AI = require('../src/ai_helpers.js');
  const text = [
    'GAURAV KESH ROUSHAN',
    'gaurav@example.com | +91 98765 43210 | linkedin.com/in/gkrcoder | github.com/GauravKesh',
    'SUMMARY',
    'Full-stack developer focused on scalable backend APIs and cloud tools.',
    'TECHNICAL SKILLS',
    'Languages: Go, TypeScript, Python',
    'Core CS: DSA, DBMS, System Design',
    'WORK EXPERIENCE',
    'Software Engineer Intern @ CliniChat AI',
    'Jan 2024 - Jun 2024',
    '• Built streaming REST APIs in Go',
    'EDUCATION',
    'Presidency University, Bengaluru | B.Tech in Computer Science | 2022 - 2026 | CGPA: 8.9',
    'Class XII CBSE 94.5% 2020',
    'OPEN SOURCE',
    'opentelemetry-js | Contributor | Fixed async context propagation'
  ].join('\n');

  const parsed = AI.parseResumeTextToProfile(text);
  assert.equal(parsed.personal.firstName, 'Gaurav');
  assert.equal(parsed.personal.middleName, 'Kesh');
  assert.equal(parsed.personal.lastName, 'Roushan');
  assert.equal(parsed.links.linkedin, 'https://linkedin.com/in/gkrcoder');
  assert.equal(parsed.links.github, 'https://github.com/GauravKesh');
  assert.ok(parsed.prompts.strengths.includes('scalable backend APIs'));
  assert.ok(parsed.skills.languages.includes('Go'));
  assert.ok(parsed.skills.coreCs.includes('System Design'));
  assert.equal(parsed.experiences[0].company, 'CliniChat AI');
  assert.equal(parsed.experiences[0].startDate, 'Jan 2024');
  assert.equal(parsed.experiences[0].endDate, 'Jun 2024');
  assert.equal(parsed.education.college.score, '8.9 CGPA');
  assert.equal(parsed.education.twelfth.score, '94.5%');
  assert.equal(parsed.openSource[0].project, 'opentelemetry-js');
});

test('parseResumeTextToProfile splits multiple companies across Experience and Internships headings', () => {
  const AI = require('../src/ai_helpers.js');
  const resumeText = [
    'JANE DOE',
    'jane.doe@example.com',
    'WORK EXPERIENCE',
    'Software Engineer @ CliniChat AI',
    'Jan 2024 - Present',
    '• Built distributed API gateway',
    'handling high traffic reliably.',
    'Acme Labs | Bengaluru',
    'Backend Engineering Intern | 05/2023 - 08/2023',
    '• Implemented Redis streams queue',
    'INTERNSHIPS',
    'Frontend Intern @ Zomato',
    '• Shipped React performance optimizations',
    'Data Science Intern @ Razorpay',
    'Summer 2022',
    '• Built churn prediction features'
  ].join('\n');

  const parsed = AI.parseResumeTextToProfile(resumeText);
  assert.equal(parsed.experiences.length, 4);

  assert.equal(parsed.experiences[0].company, 'CliniChat AI');
  assert.equal(parsed.experiences[0].role, 'Software Engineer');
  assert.equal(parsed.experiences[0].startDate, 'Jan 2024');
  assert.equal(parsed.experiences[0].endDate, 'Present');
  assert.ok(parsed.experiences[0].description.includes('handling high traffic reliably.'));
  assert.ok(!parsed.experiences[0].description.includes('Acme Labs'));

  assert.equal(parsed.experiences[1].company, 'Acme Labs');
  assert.equal(parsed.experiences[1].role, 'Backend Engineering Intern');
  assert.equal(parsed.experiences[1].location, 'Bengaluru');
  assert.equal(parsed.experiences[1].startDate, '05/2023');
  assert.equal(parsed.experiences[1].endDate, '08/2023');
  assert.ok(parsed.experiences[1].description.includes('Redis streams queue'));

  assert.equal(parsed.experiences[2].company, 'Zomato');
  assert.equal(parsed.experiences[2].role, 'Frontend Intern');
  assert.ok(parsed.experiences[2].description.includes('React performance optimizations'));

  assert.equal(parsed.experiences[3].company, 'Razorpay');
  assert.equal(parsed.experiences[3].role, 'Data Science Intern');
  assert.equal(parsed.experiences[3].startDate, 'Summer 2022');
  assert.ok(parsed.experiences[3].description.includes('churn prediction features'));
});

test('copy-paste JSON import accepts serialized export, unwrapped profile, and rejects invalid JSON', () => {
  const sample = Core.createSampleProfile();
  const exportedText = Storage.serializeExport(sample);
  const editedObj = JSON.parse(exportedText);
  editedObj.profile.personal.firstName = 'PastedFirst';
  const importedWrapped = Storage.parseImportedJson(JSON.stringify(editedObj, null, 2));
  assert.equal(importedWrapped.personal.firstName, 'PastedFirst');
  assert.equal(importedWrapped.experiences.length, sample.experiences.length);

  const importedRaw = Storage.parseImportedJson(
    JSON.stringify({
      personal: { firstName: 'RawUser', email: 'raw@example.com' },
      skills: { languages: 'Go, Rust' }
    })
  );
  assert.equal(importedRaw.personal.firstName, 'RawUser');
  assert.equal(importedRaw.personal.email, 'raw@example.com');
  assert.equal(importedRaw.skills.languages, 'Go, Rust');

  assert.throws(() => Storage.parseImportedJson('{ bad json'), /Invalid JSON/);
});

test('applyTemplate resolves {today}, {fullName}, {university}, {cgpa}, and {topSkills}', () => {
  const sample = Core.createSampleProfile();
  const template =
    'Hi {company}, I am {fullName} from {university} ({cgpa}) applying for {role} on {today}. Top skills: {topSkills}.';

  const rendered = Core.applyTemplate(
    template,
    { company: 'Stripe', role: 'Backend Engineer', dateFormat: 'DD/MM/YYYY', today: '2026-12-29' },
    sample
  );
  assert.ok(rendered.includes('Hi Stripe'));
  assert.ok(rendered.includes('Aarav Kumar Sharma Jr.'));
  assert.ok(rendered.includes('NIT Karnataka, Surathkal'));
  assert.ok(rendered.includes('8.92 CGPA'));
  assert.ok(rendered.includes('Backend Engineer'));
  assert.ok(rendered.includes('29/12/2026'));
  assert.ok(rendered.includes('TypeScript'));

  sample.prompts.whyJoin = 'Hello {company} from {fullName} on {today}';
  const entries = Core.buildUniversalIndex(sample, {
    company: 'Vercel',
    role: 'SWE',
    dateFormat: 'YYYY-MM-DD',
    today: '2026-12-29'
  });
  const promptsCard = entries.find((e) => e.id === 'prompts.card');
  const whySub = promptsCard.subItems.find((s) => s.key === 'whyJoin');
  assert.equal(whySub.value, 'Hello Vercel from Aarav Kumar Sharma Jr. on 2026-12-29');
});

test('App Lock encrypts local storage at rest, locks cleanly, rejects wrong PIN, and restores on disable', async () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };

  try {
    const sample = Core.createSampleProfile();
    await Storage.saveProfile(sample);
    await Storage.saveAppliedLog([{ company: 'Google', role: 'SWE Intern', status: 'Applied' }]);
    await Storage.saveContext({ company: 'Google', role: 'SWE Intern' });

    await Storage.enableAppLock('my-pin-1234');
    assert.equal(await Storage.isAppLockEnabled(), true);
    assert.equal(store.has(Storage.PROFILES_KEY), false);
    assert.equal(store.has(Storage.STORAGE_KEY), false);
    assert.equal(store.has(Storage.APPLIED_LOG_KEY), false);
    assert.equal(store.has(Storage.CONTEXT_KEY), false);
    assert.equal(store.has(Storage.LOCKED_VAULT_KEY), true);

    await Storage.lockAppNow();
    const lockedStatus = await Storage.getAppLockStatus();
    assert.deepEqual(lockedStatus, { enabled: true, unlocked: false });
    await assert.rejects(() => Storage.loadProfilesStore(), /APP_LOCKED/);
    await assert.rejects(() => Storage.unlockApp('wrong-pin'), /Incorrect passphrase/);

    const unlocked = await Storage.unlockApp('my-pin-1234');
    assert.equal(unlocked.profilesStore.profiles[0].data.personal.firstName, 'Aarav');
    assert.equal(unlocked.appliedLog[0].company, 'Google');

    // Saving while unlocked must remain encrypted at rest without writing plaintext keys
    await Storage.saveContext({ company: 'Stripe', role: 'Staff Engineer' });
    assert.equal(store.has(Storage.CONTEXT_KEY), false);
    await Storage.lockAppNow();
    const reopened = await Storage.unlockApp('my-pin-1234');
    assert.equal(reopened.context.company, 'Stripe');

    await Storage.disableAppLock('my-pin-1234');
    assert.equal(await Storage.isAppLockEnabled(), false);
    assert.equal(store.has(Storage.LOCKED_VAULT_KEY), false);
    assert.equal(store.has(Storage.PROFILES_KEY), true);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('custom user-created sections index cleanly with template support and round-trip JSON', () => {
  const profile = Core.createEmptyProfile();
  profile.extraSections.push({
    id: 'sec-hack',
    title: 'Hackathons',
    items: [
      { id: 'ext-1', label: 'ETHIndia 2025', value: 'Winner — Pitching to {company} on {today}' }
    ]
  });

  const normalized = Core.normalizeProfile(profile);
  const entries = Core.buildUniversalIndex(normalized, {
    company: 'Coinbase',
    today: '2026-12-29'
  });
  const card = entries.find((e) => e.id === 'extraSection.sec-hack');
  assert.ok(card);
  assert.equal(card.title, 'Hackathons');
  assert.equal(card.isTemplate, true);
  assert.equal(card.subItems[0].value, 'Winner — Pitching to Coinbase on 2026-12-29');

  const roundTripped = Storage.parseImportedJson(Storage.serializeExport(normalized));
  assert.equal(roundTripped.extraSections.length, 1);
  assert.equal(roundTripped.extraSections[0].title, 'Hackathons');
});

test('Storage loadSettings and saveSettings validate and persist all privacy and UI settings', async () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };

  try {
    const defaults = await Storage.loadSettings();
    assert.deepEqual(defaults, Storage.DEFAULT_SETTINGS);

    const saved = await Storage.saveSettings({
      privacyBlur: true,
      privacyBlurFields: [
        'personal.name',
        'personal.email',
        'edu.institution',
        'edu.score',
        'exp.company',
        'exp.description',
        'skills.languages',
        'links.github',
        'oss.url',
        'cert.credentialId',
        'prompts.whyJoin',
        'custom.sections',
        'applied.url'
      ],
      blockBlurredCopy: true,
      blurOnOpen: true,
      autoLockTimeoutMin: 15,
      copyToastMode: 'off',
      autoClearClipboardSec: 30,
      skipSensitiveAutofill: true,
      enableContextMenu: false,
      defaultView: 'applied',
      defaultCategory: 'links',
      uiScale: 'comfortable',
      showCategoryBar: false,
      openContextOnStart: true,
      wideView: true,
      compactDensity: true,
      showShortcutBadges: false,
      expandMultilineByDefault: true,
      hideEmptyFields: true,
      trimCopiedText: false,
      singleLineCopy: true,
      enableNumberShortcuts: false,
      autofillOverwrite: true,
      autofillPrompts: false,
      confirmOverwriteFill: true,
      closePopupAfterFill: true,
      autoLogOnFill: true,
      respectBlurOnAutofill: true,
      skipExperienceAutofill: true
    });
    assert.equal(saved.privacyBlur, true);
    assert.equal(saved.blockBlurredCopy, true);
    assert.equal(saved.blurOnOpen, true);
    assert.equal(saved.autoLockTimeoutMin, 15);
    assert.equal(saved.copyToastMode, 'off');
    assert.equal(saved.redactCopyToasts, false);
    assert.deepEqual(saved.privacyBlurFields, [
      'personal.name',
      'personal.email',
      'edu.institution',
      'edu.score',
      'exp.company',
      'exp.description',
      'skills.languages',
      'links.github',
      'oss.url',
      'cert.credentialId',
      'prompts.whyJoin',
      'custom.sections',
      'applied.url'
    ]);
    assert.equal(saved.autoClearClipboardSec, 30);
    assert.equal(saved.skipSensitiveAutofill, true);
    assert.equal(saved.enableContextMenu, false);
    assert.equal(saved.defaultView, 'applied');
    assert.equal(saved.defaultCategory, 'links');
    assert.equal(saved.uiScale, 'comfortable');
    assert.equal(saved.showCategoryBar, false);
    assert.equal(saved.openContextOnStart, true);
    assert.equal(saved.expandMultilineByDefault, true);
    assert.equal(saved.hideEmptyFields, true);
    assert.equal(saved.trimCopiedText, false);
    assert.equal(saved.singleLineCopy, true);
    assert.equal(saved.enableNumberShortcuts, false);
    assert.equal(saved.autofillOverwrite, true);
    assert.equal(saved.autofillPrompts, false);
    assert.equal(saved.confirmOverwriteFill, true);
    assert.equal(saved.closePopupAfterFill, true);
    assert.equal(saved.autoLogOnFill, true);
    assert.equal(saved.respectBlurOnAutofill, true);
    assert.equal(saved.skipExperienceAutofill, true);

    // Invalid / unknown blur fields & categories filter out cleanly
    const sanitized = await Storage.saveSettings({
      autoClearClipboardSec: 999,
      autoLockTimeoutMin: 999,
      defaultView: 'evil',
      defaultCategory: 'nonexistent',
      copyToastMode: 'invalid',
      uiScale: 'huge',
      privacyBlurFields: ['email', 'personal.email', 'notARealCategory', 'credIds', 'applied.url']
    });
    assert.equal(sanitized.autoClearClipboardSec, 0);
    assert.equal(sanitized.autoLockTimeoutMin, 0);
    assert.equal(sanitized.defaultView, 'index');
    assert.equal(sanitized.defaultCategory, 'all');
    assert.equal(sanitized.copyToastMode, 'full');
    assert.equal(sanitized.uiScale, 'default');

    // Legacy redactCopyToasts boolean maps cleanly to generic copyToastMode
    const legacyToast = await Storage.saveSettings({ redactCopyToasts: true });
    assert.equal(legacyToast.copyToastMode, 'generic');
    assert.equal(legacyToast.redactCopyToasts, true);
    assert.deepEqual(sanitized.privacyBlurFields, ['personal.email', 'cert.credentialId', 'applied.url']);
    assert.equal(Storage.PRIVACY_BLUR_GROUPS.length, 11);
    assert.ok(Storage.PRIVACY_BLUR_OPTIONS.length >= 50);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('Privacy Key PBKDF2 verifier validates standalone keys and App Lock passphrase cleanly', async () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };

  try {
    assert.equal(await Storage.hasPrivacyKey(), false);
    await Storage.setPrivacyKey('blur-pin-99');
    assert.equal(await Storage.hasPrivacyKey(), true);
    assert.equal(await Storage.verifyPrivacyKey('wrong-pin'), false);
    assert.equal(await Storage.verifyPrivacyKey('blur-pin-99'), true);

    await assert.rejects(() => Storage.clearPrivacyKey('wrong-pin'), /Incorrect privacy key/);
    await Storage.clearPrivacyKey('blur-pin-99');
    assert.equal(await Storage.hasPrivacyKey(), false);

    // When App Lock is enabled, verifyPrivacyKey checks against the App Lock passphrase
    await Storage.saveProfile(Core.createSampleProfile());
    await Storage.enableAppLock('vault-pass-42');
    assert.equal(await Storage.hasPrivacyKey(), true);
    assert.equal(await Storage.verifyPrivacyKey('wrong'), false);
    assert.equal(await Storage.verifyPrivacyKey('vault-pass-42'), true);
    await Storage.disableAppLock('vault-pass-42');
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('Offline workflow features: variants, counters, custom autofill mappings, job detection, stats, duplicates, and public export', async () => {
  // 1. Answer variants & word/char counters
  const sample = Core.createSampleProfile();
  assert.ok(Array.isArray(sample.prompts.variants) && sample.prompts.variants.length >= 2);
  const idx = Core.buildUniversalIndex(sample, { company: 'Stripe', role: 'Backend Engineer' });
  const promptsCard = idx.find((e) => e.id === 'prompts.card');
  assert.ok(promptsCard && Array.isArray(promptsCard.variants) && promptsCard.variants.length >= 2);
  assert.ok(promptsCard.variants[0].value.includes('Stripe'));
  assert.deepEqual(Core.countWordsAndChars('hello world'), { chars: 11, words: 2 });

  // 2. Public sanitized export strips blurred fields cleanly
  const pubJson = Storage.serializePublicExport(sample, ['personal.email', 'personal.mobile', 'edu.score', 'cert.credentialId']);
  const pubParsed = JSON.parse(pubJson);
  assert.equal(pubParsed.profile.personal.email, '');
  assert.equal(pubParsed.profile.personal.mobile, '');
  assert.equal(pubParsed.profile.education.college.score, '');
  assert.equal(pubParsed.profile.certifications[0].credentialId, '');
  assert.ok(pubParsed.profile.skills.languages.length > 0);

  // 3. Applied tracker stats, duplicate detection & stage history normalization
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  try {
    const savedLog = await Storage.saveAppliedLog([
      {
        id: 'app-1',
        company: 'Google',
        role: 'SWE',
        url: 'https://careers.google.com/jobs/123?utm_source=linkedin',
        status: 'Interview',
        appliedAt: new Date().toISOString(),
        followUpDate: '2026-01-01',
        stageHistory: [
          { status: 'Applied', at: '2026-01-01T00:00:00.000Z' },
          { status: 'Interview', at: '2026-01-03T00:00:00.000Z' }
        ]
      }
    ]);
    assert.equal(savedLog[0].stageHistory.length, 2);
    const dups = Storage.findDuplicateApplications(savedLog, {
      url: 'https://careers.google.com/jobs/123/'
    });
    assert.equal(dups.length, 1);
    const stats = Storage.computeAppliedStats(savedLog);
    assert.equal(stats.total, 1);
    assert.equal(stats.interviews, 1);
    assert.equal(stats.responseRatePct, 100);
    assert.equal(stats.dueFollowUps, 1);

    // 4. Autofill mappings & domain profile rules & contextMenuFields validate cleanly
    const cfg = await Storage.saveSettings({
      autofillMappings: [
        { pattern: 'work authorization', value: 'Authorized' },
        { pattern: '', value: 'ignored' }
      ],
      domainProfileRules: [{ hostPattern: 'GreenHouse.io', profileId: 'prof-2' }],
      contextMenuFields: ['email', 'linkedin', 'bogus']
    });
    assert.equal(cfg.autofillMappings.length, 1);
    assert.equal(cfg.domainProfileRules[0].hostPattern, 'greenhouse.io');
    assert.deepEqual(cfg.contextMenuFields, ['email', 'linkedin']);
  } finally {
    globalThis.localStorage = prevStorage;
  }

  // 5. Offline DOM job extraction from title & ATS tags
  const extracted = Autofill.extractJobInfoFromTab(
    {
      title: 'Staff Engineer at Acme Corp | Greenhouse',
      querySelector: () => null
    },
    'https://boards.greenhouse.io/acmecorp/jobs/999'
  );
  assert.equal(extracted.role, 'Staff Engineer');
  assert.equal(extracted.company, 'Acme Corp');
});

test('On-page form detection & site permission settings normalize and filter accurately', async () => {
  // 1. Domain host normalization & ATS preset availability
  assert.equal(Storage.normalizeDomainHost('https://www.Boards.Greenhouse.io/company/jobs/1'), 'boards.greenhouse.io');
  assert.equal(Storage.normalizeDomainHost('jobs.lever.co/acme:443'), 'jobs.lever.co');
  assert.equal(Storage.normalizeDomainHost('invalid host!!'), '');
  assert.ok(Array.isArray(Storage.SUGGEST_ATS_PRESETS));
  assert.ok(Storage.SUGGEST_ATS_PRESETS.includes('docs.google.com'));
  assert.ok(Storage.SUGGEST_ATS_PRESETS.includes('boards.greenhouse.io'));

  // 2. Settings persistence & sanitization for formSuggestMode & site lists
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  try {
    const selectedCfg = await Storage.saveSettings({
      formSuggestMode: 'selected_sites',
      suggestBanner: true,
      suggestInlineChip: false,
      allowedSuggestDomains: ['https://boards.greenhouse.io/jobs', 'www.docs.google.com', 'boards.greenhouse.io'],
      ignoredSuggestDomains: ['https://mail.google.com/mail/u/0/#inbox']
    });
    assert.equal(selectedCfg.formSuggestMode, 'selected_sites');
    assert.equal(selectedCfg.suggestBanner, true);
    assert.equal(selectedCfg.suggestInlineChip, false);
    assert.deepEqual(selectedCfg.allowedSuggestDomains, ['boards.greenhouse.io', 'docs.google.com']);
    assert.deepEqual(selectedCfg.ignoredSuggestDomains, ['mail.google.com']);

    const invalidCfg = await Storage.saveSettings({ formSuggestMode: 'bogus_mode' });
    assert.equal(invalidCfg.formSuggestMode, 'off');
  } finally {
    globalThis.localStorage = prevStorage;
  }

  // 3. Search & login false-positive suppression vs. multi-field form detection
  const searchResult = Autofill.analyzePageFormSignals([{ type: 'search', name: 'q', id: 'search' }]);
  assert.equal(searchResult.shouldSuggest, false);

  const loginResult = Autofill.analyzePageFormSignals([
    { type: 'email', name: 'email' },
    { type: 'password', name: 'password' }
  ]);
  assert.equal(loginResult.shouldSuggest, false);

  const appFormResult = Autofill.analyzePageFormSignals([
    { type: 'text', name: 'fullName' },
    { type: 'email', name: 'email' },
    { type: 'tel', name: 'phone' },
    { type: 'url', name: 'linkedin' }
  ]);
  assert.equal(appFormResult.shouldSuggest, true);
  assert.equal(appFormResult.matchedKeys.length, 4);

  // 4. Shared filterAutofillValues enforces blur, sensitive, experience, and prompt rules
  const filtered = Autofill.filterAutofillValues(
    {
      fullName: 'Aarav Sharma',
      mobile: '+91-9999999999',
      email: 'aarav@example.com',
      currentCompany: 'Acme',
      whyJoin: 'Excited about distributed systems'
    },
    {
      skipSensitiveAutofill: true,
      skipExperienceAutofill: true,
      privacyBlur: true,
      respectBlurOnAutofill: true,
      autofillPrompts: false
    },
    ['personal.email']
  );
  assert.equal(filtered.fullName, 'Aarav Sharma');
  assert.equal(filtered.mobile, undefined);
  assert.equal(filtered.email, undefined);
  assert.equal(filtered.currentCompany, undefined);
  assert.equal(filtered.whyJoin, undefined);
});

test('Storage saveProfile serializes concurrent writes and preserves incrementally added custom section items', async () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };

  try {
    // Seed initial multi-profile store so activeProfileId !== 'default' is also tested
    await Storage.saveProfilesStore({
      activeProfileId: 'prof-work',
      profiles: [
        { id: 'default', name: 'Default', data: Core.createEmptyProfile() },
        { id: 'prof-work', name: 'Work', data: Core.createEmptyProfile() }
      ]
    });

    // Simulate creating a Custom Section and incrementally adding items + concurrent saves
    const live = await Storage.loadProfile();
    live.extraSections.push({
      id: 'sec-pub',
      title: 'Publications',
      items: [{ id: 'item-1', label: 'NeurIPS 2026', value: 'Distributed Systems Paper' }]
    });

    const draft2 = Core.normalizeProfile(live);
    draft2.extraSections[0].items.push({
      id: 'item-2',
      label: 'ICML 2026',
      value: 'Efficient Inference Paper'
    });
    draft2.experiences.push({
      id: 'exp-new',
      company: 'Stripe',
      role: 'Staff Engineer',
      startDate: '2026-01',
      endDate: 'Present',
      location: 'Remote',
      description: 'Core payments'
    });

    // Fire overlapping saves; FIFO queue must end with the last queued write intact
    await Promise.all([Storage.saveProfile(live), Storage.saveProfile(draft2)]);

    const reloadedStore = await Storage.loadProfilesStore();
    assert.equal(reloadedStore.activeProfileId, 'prof-work');
    assert.equal(reloadedStore.profiles.length, 2);

    const savedWork = await Storage.loadProfile();
    assert.equal(savedWork.extraSections.length, 1);
    assert.equal(savedWork.extraSections[0].title, 'Publications');
    assert.equal(savedWork.extraSections[0].items.length, 2);
    assert.equal(savedWork.extraSections[0].items[1].label, 'ICML 2026');
    assert.equal(savedWork.experiences.length, 1);
    assert.equal(savedWork.experiences[0].company, 'Stripe');

    // Verify all custom section items are indexed and searchable in Universal Index
    const entries = Core.buildUniversalIndex(savedWork, { company: 'Stripe', role: 'SWE' });
    const customCard = entries.find((e) => e.id === 'extraSection.sec-pub');
    assert.ok(customCard);
    assert.equal(customCard.category, 'custom');
    assert.equal(customCard.subItems.length, 2);
    assert.equal(customCard.subItems[0].value, 'Distributed Systems Paper');
    assert.equal(customCard.subItems[1].value, 'Efficient Inference Paper');
    assert.equal(Core.filterIndexEntries(entries, 'ICML', 'custom').length, 1);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('Phone digit stripper, custom field rules, Outreach starters, Snapshots & hiddenSections work cleanly', async () => {
  // 1. stripPhoneCountryCode
  assert.equal(Autofill.stripPhoneCountryCode('+91 98765 43210'), '9876543210');
  assert.equal(Autofill.stripPhoneCountryCode('+1 (555) 123-4567'), '5551234567');
  assert.equal(Autofill.stripPhoneCountryCode('98765-43210'), '9876543210');

  // 2. buildCustomMappingRules merges manual mappings + custom fields + custom sections, respecting blur
  const sample = Core.createSampleProfile();
  sample.customFields.push({ id: 'cf-visa', label: 'Work Authorization', value: 'Authorized without sponsorship' });
  sample.extraSections.push({
    id: 'sec-reloc',
    title: 'Preferences',
    items: [{ id: 'it-1', label: 'Willing to Relocate', value: 'Yes' }]
  });
  const unblurredRules = Autofill.buildCustomMappingRules(
    sample,
    {
      autofillCustomFields: true,
      autofillMappings: [{ pattern: 'Work Authorization', value: 'Override Value' }],
      privacyBlur: true,
      respectBlurOnAutofill: true
    },
    { company: 'Acme', role: 'SWE' },
    ['custom.sections']
  );
  // Explicit rule overrides matching custom field label; blurred custom.sections omitted
  assert.equal(unblurredRules.find((r) => r.pattern === 'Work Authorization').value, 'Override Value');
  assert.equal(unblurredRules.some((r) => r.pattern === 'Willing to Relocate'), false);

  // 3. Outreach Starters template resolution
  assert.ok(Array.isArray(Core.OUTREACH_STARTERS) && Core.OUTREACH_STARTERS.length >= 4);
  const referral = Core.OUTREACH_STARTERS.find((s) => s.id === 'referral');
  assert.ok(referral);
  const renderedReferral = Core.applyTemplate(referral.answer, { company: 'Linear', role: 'Backend' }, sample);
  assert.ok(renderedReferral.includes('Linear') && renderedReferral.includes('Backend'));

  // 4. Snapshots cap at 5 & hiddenSections normalize cleanly in Storage
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  try {
    const cfg = await Storage.saveSettings({
      autofillCustomFields: false,
      hiddenSections: ['tenth', 'twelfth', 'bogus'],
      lastSeenVersion: '1.2.1'
    });
    assert.equal(cfg.autofillCustomFields, false);
    assert.deepEqual(cfg.hiddenSections, ['tenth', 'twelfth']);
    assert.equal(cfg.lastSeenVersion, '1.2.1');

    for (let i = 1; i <= 6; i += 1) {
      await Storage.createSnapshot(`Snap ${i}`, sample, 'Default');
    }
    const snaps = await Storage.loadSnapshots();
    assert.equal(snaps.length, 5);
    assert.equal(snaps[0].label, 'Snap 6');
    const afterDel = await Storage.deleteSnapshot(snaps[0].id);
    assert.equal(afterDel.length, 4);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('runPageAutofillInTab fills select, radio, checkbox inputs and reports unmatched labels', () => {
  const prevWindow = globalThis.window;
  const prevDoc = globalThis.document;
  const prevEvent = globalThis.Event;
  const prevCss = globalThis.CSS;

  try {
    class MockEvent {
      constructor(type) {
        this.type = type;
      }
    }
    class MockEl {
      constructor(props) {
        Object.assign(this, props);
        this.style = {};
        this.events = [];
      }
      getBoundingClientRect() {
        return { width: 120, height: 32 };
      }
      getAttribute(k) {
        return (this.attrs && this.attrs[k]) || '';
      }
      closest(sel) {
        return (this.closestMap && this.closestMap[sel]) || null;
      }
      dispatchEvent(ev) {
        this.events.push(ev.type);
      }
    }

    const selectEl = new MockEl({
      tagName: 'SELECT',
      type: 'select-one',
      id: 'sel-country',
      name: 'country',
      value: '',
      selectedIndex: 0,
      options: [
        { value: '', text: 'Select Country...', disabled: false },
        { value: 'IN', text: 'India', disabled: false },
        { value: 'US', text: 'United States', disabled: false }
      ],
      attrs: { 'aria-label': 'Country' }
    });

    const radioGroupContainer = {
      getAttribute: () => 'Willing to Relocate',
      querySelector: () => ({ textContent: 'Willing to Relocate' })
    };
    const radioYes = new MockEl({
      tagName: 'INPUT',
      type: 'radio',
      name: 'relocate',
      value: 'yes',
      checked: false,
      attrs: { 'aria-label': 'Yes' },
      closestMap: {
        'fieldset, [role="radiogroup"], [role="listitem"]': radioGroupContainer,
        label: { textContent: 'Yes' }
      }
    });

    const cbTerms = new MockEl({
      tagName: 'INPUT',
      type: 'checkbox',
      id: 'cb-agree',
      name: 'agree',
      checked: false,
      attrs: { 'aria-label': 'I agree to privacy terms' }
    });

    const unknownInput = new MockEl({
      tagName: 'INPUT',
      type: 'text',
      id: 'inp-salary',
      name: 'salary',
      value: '',
      placeholder: 'Desired Salary Band',
      attrs: { 'aria-label': 'Desired Salary Band' }
    });

    globalThis.Event = MockEvent;
    globalThis.CSS = { escape: (s) => s };
    globalThis.window = {
      HTMLInputElement: { prototype: {} },
      HTMLTextAreaElement: { prototype: {} },
      HTMLSelectElement: { prototype: {} }
    };
    globalThis.document = {
      querySelector: () => null,
      getElementById: () => null,
      querySelectorAll: (sel) => {
        if (sel.includes('radio')) return [radioYes];
        return [selectEl, radioYes, cbTerms, unknownInput];
      }
    };

    const res = Autofill.runPageAutofillInTab(
      { country: 'India' },
      Autofill.getSerializableRules(),
      {
        customRules: [
          { pattern: 'willing to relocate', value: 'Yes' },
          { pattern: 'privacy terms', value: 'true' }
        ]
      }
    );

    assert.equal(selectEl.value, 'IN');
    assert.equal(radioYes.checked, true);
    assert.equal(cbTerms.checked, true);
    assert.equal(res.filledCount, 3);
    assert.ok(res.unmatchedLabels.includes('Desired Salary Band'));
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDoc;
    globalThis.Event = prevEvent;
    globalThis.CSS = prevCss;
  }
});

test('Phone autofill handles camelCase, split country codes, number/maxLength fields, and tel non-phone fields', () => {
  assert.equal(Autofill.extractPhoneCountryCode('+91 98765 43210'), '+91');
  assert.equal(Autofill.extractPhoneCountryCode('+1 (555) 123-4567'), '+1');
  assert.equal(Autofill.stripPhoneCountryCode('09876543210'), '9876543210');

  // Specific rules beat generic type=tel (e.g. type=tel for postalCode or phoneCountryCode)
  const sample = Core.createSampleProfile();
  const values = Autofill.buildAutofillValues(sample, {});
  assert.equal(values.mobileDigits, '9876543210');
  assert.equal(values.phoneCountryCode, '+91');

  const camelPhoneMatch = Autofill.matchFieldRule({ type: 'text', name: 'phoneNumber' }, values);
  assert.equal(camelPhoneMatch.key, 'mobile');
  const countryCodeMatch = Autofill.matchFieldRule({ type: 'tel', ariaLabel: 'Phone Country Code' }, values);
  assert.equal(countryCodeMatch.key, 'phoneCountryCode');
  const zipTelMatch = Autofill.matchFieldRule({ type: 'tel', name: 'postalCode' }, values);
  assert.equal(zipTelMatch.key, 'postalCode');

  // Privacy / autofillPhoneDigits filter checks
  const digitsPrefFiltered = Autofill.filterAutofillValues(values, { autofillPhoneDigits: true }, []);
  assert.equal(digitsPrefFiltered.mobile, '9876543210');
  const skipSensitive = Autofill.filterAutofillValues(values, { skipSensitiveAutofill: true }, []);
  assert.equal(skipSensitive.mobile, undefined);
  assert.equal(skipSensitive.mobileDigits, undefined);
  assert.equal(skipSensitive.phoneCountryCode, undefined);

  // runPageAutofillInTab with split Country Code + type=number / maxLength=10 inputs
  const prevWindow = globalThis.window;
  const prevDoc = globalThis.document;
  const prevEvent = globalThis.Event;
  const prevCss = globalThis.CSS;
  try {
    class MockEvent {
      constructor(t) {
        this.type = t;
      }
    }
    class MockInput {
      constructor(props) {
        Object.assign(this, props);
        this.style = {};
      }
      getBoundingClientRect() {
        return { width: 100, height: 30 };
      }
      getAttribute(k) {
        return (this.attrs && this.attrs[k]) || '';
      }
      closest() {
        return null;
      }
      dispatchEvent() {}
    }

    const codeInp = new MockInput({
      tagName: 'INPUT',
      type: 'tel',
      name: 'countryCode',
      value: '',
      attrs: { 'aria-label': 'Phone Country Code' }
    });
    const phoneNumInp = new MockInput({
      tagName: 'INPUT',
      type: 'tel',
      name: 'phoneNumber',
      value: '',
      attrs: {}
    });
    const numericPhone = new MockInput({
      tagName: 'INPUT',
      type: 'number',
      name: 'mobileNumber',
      value: '',
      attrs: {}
    });
    const zipTel = new MockInput({
      tagName: 'INPUT',
      type: 'tel',
      name: 'postalCode',
      value: '',
      attrs: {}
    });

    globalThis.Event = MockEvent;
    globalThis.CSS = { escape: (s) => s };
    globalThis.window = {
      HTMLInputElement: { prototype: {} },
      HTMLTextAreaElement: { prototype: {} },
      HTMLSelectElement: { prototype: {} }
    };
    globalThis.document = {
      querySelector: () => null,
      getElementById: () => null,
      querySelectorAll: () => [codeInp, phoneNumInp, numericPhone, zipTel]
    };

    const res = Autofill.runPageAutofillInTab(values, Autofill.getSerializableRules(), {});
    assert.equal(codeInp.value, '+91');
    assert.equal(phoneNumInp.value, '9876543210');
    assert.equal(numericPhone.value, '9876543210');
    assert.equal(zipTel.value, '560038');
    assert.equal(res.filledCount, 4);
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDoc;
    globalThis.Event = prevEvent;
    globalThis.CSS = prevCss;
  }
});
