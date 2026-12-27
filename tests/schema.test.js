'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const Core = require('../src/schema.js');
const Storage = require('../src/storage.js');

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
    '01 August 2019 (2019-08-01)'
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
    ]
  });

  const imported = Storage.parseImportedFile(customJson, 'custom.json');
  // Re-normalizing should be idempotent (no duplicates)
  const renormalized = Core.normalizeProfile(imported);
  assert.equal(renormalized.sectionCustomFields.personal.length, 2);
  assert.equal(renormalized.education.college.extraFields.length, 1);
  assert.equal(renormalized.experiences[0].extraFields.length, 2);
  assert.equal(renormalized.customFields.length, 1);
  assert.equal(renormalized.extraSections.length, 2);

  const entries = Core.buildUniversalIndex(renormalized);
  const personal = entries.find((e) => e.id === 'personal.card');
  assert.ok(personal.subItems.some((s) => s.label === 'Nationality' && s.value === 'Indian'));
  assert.ok(personal.subItems.some((s) => s.label === 'Languages Spoken' && s.value === 'English, Hindi'));

  const college = entries.find((e) => e.id === 'education.college');
  assert.ok(college.subItems.some((s) => s.label === 'Honors' && s.value === 'Dean List'));

  const exp = entries.find((e) => e.id === 'experience.exp-1');
  assert.ok(exp.subItems.some((s) => s.label === 'Tech Stack' && s.value === 'Go, Redis'));

  const certsCard = entries.find((e) => e.id === 'extraSection.ext-sec-certifications');
  assert.equal(certsCard.title, 'Certifications');
  assert.equal(certsCard.subItems[0].value, 'AWS SAA, CKA');

  const projCard = entries.find((e) => e.id === 'extraSection.ext-sec-projects');
  assert.equal(projCard.title, 'Projects');
  assert.ok(projCard.subItems.some((s) => s.value === 'https://shortify.dev'));
});

test('unknown CSV sections, extra fields, and 2-column CSVs organize cleanly', () => {
  const customCsv = [
    'Section,Entry,Field,Value',
    'personal,1,firstName,Gaurav',
    'personal,1,nationality,Indian',
    'experiences,1,company,Acme',
    'experiences,1,techStack,"Go, Redis"',
    'Certifications,1,AWS,AWS Solutions Architect',
    'Certifications,2,GCP,Google Cloud Engineer'
  ].join('\n');

  const imported = Storage.parseImportedFile(customCsv, 'custom.csv');
  const entries = Core.buildUniversalIndex(imported);

  const personal = entries.find((e) => e.id === 'personal.card');
  assert.ok(personal.subItems.some((s) => s.label === 'Nationality' && s.value === 'Indian'));

  const exp = entries.find((e) => e.id === 'experience.exp-1');
  assert.ok(exp.subItems.some((s) => s.label === 'Tech Stack' && s.value === 'Go, Redis'));

  const certCard = entries.find((e) => e.id === 'extraSection.ext-sec-certifications');
  assert.equal(certCard.title, 'Certifications');
  assert.equal(certCard.subItems.length, 2);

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
