(function (root, factory) {
  const core = root.MyDataCore || (typeof require === 'function' ? require('./schema.js') : null);
  const api = factory(core);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.CopyDeckAI = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Core) {
  'use strict';

  const KNOWN_TECH_KEYWORDS = [
    'TypeScript',
    'JavaScript',
    'Python',
    'Go',
    'Java',
    'C++',
    'C#',
    'Rust',
    'Ruby',
    'PHP',
    'Swift',
    'Kotlin',
    'SQL',
    'NoSQL',
    'React',
    'Next.js',
    'Vue',
    'Angular',
    'Svelte',
    'Tailwind CSS',
    'HTML',
    'CSS',
    'Node.js',
    'Express',
    'NestJS',
    'FastAPI',
    'Django',
    'Flask',
    'Spring Boot',
    'GraphQL',
    'REST APIs',
    'gRPC',
    'WebSockets',
    'PostgreSQL',
    'MySQL',
    'MongoDB',
    'Redis',
    'SQLite',
    'Elasticsearch',
    'Kafka',
    'RabbitMQ',
    'Docker',
    'Kubernetes',
    'AWS',
    'GCP',
    'Google Cloud',
    'Azure',
    'Terraform',
    'Linux',
    'Git',
    'GitHub Actions',
    'CI/CD',
    'Microservices',
    'Distributed Systems',
    'System Design',
    'Data Structures',
    'Algorithms',
    'DSA',
    'OOP',
    'DBMS',
    'Operating Systems',
    'Computer Networks',
    'PyTorch',
    'TensorFlow',
    'LangChain',
    'RAG',
    'LLM',
    'Machine Learning',
    'OpenTelemetry',
    'Prometheus',
    'Grafana',
    'Playwright',
    'Jest',
    'Testing'
  ];

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function hasKeyword(textLower, keyword) {
    const kwLower = keyword.toLowerCase();
    if (/[+#.]/.test(kwLower)) {
      const re = new RegExp(`(^|[^a-z0-9])${escapeRegex(kwLower)}($|[^a-z0-9])`, 'i');
      return re.test(textLower);
    }
    const re = new RegExp(`\\b${escapeRegex(kwLower)}\\b`, 'i');
    return re.test(textLower);
  }

  function buildAiContextPack(profileInput, context) {
    const p = Core.normalizeProfile(profileInput);
    const ctx = context && typeof context === 'object' ? context : {};
    const company = String(ctx.company || '').trim();
    const role = String(ctx.role || '').trim();
    const dateFmt = typeof ctx.dateFormat === 'string' ? ctx.dateFormat : 'YYYY-MM-DD';

    const fullName =
      [p.personal.firstName, p.personal.middleName, p.personal.lastName, p.personal.suffix]
        .map((s) => (s || '').trim())
        .filter(Boolean)
        .join(' ') || p.personal.fullName.trim();

    const lines = [
      'You are helping me answer a job application question.',
      'Use ONLY the verified facts from my profile below. Be concise, specific, and natural, and do not invent experience, skills, or numbers.',
      ''
    ];

    if (company || role) {
      lines.push(`## Target Application`);
      if (company) lines.push(`- Company: ${company}`);
      if (role) lines.push(`- Role: ${role}`);
      lines.push('');
    }

    lines.push('## Candidate Profile');
    if (fullName) lines.push(`- Name: ${fullName}`);
    if (p.personal.email) lines.push(`- Email: ${p.personal.email}`);
    if (p.personal.city || p.personal.country) {
      lines.push(
        `- Location: ${[p.personal.city, p.personal.state, p.personal.country]
          .filter(Boolean)
          .join(', ')}`
      );
    }
    if (p.links.linkedin) lines.push(`- LinkedIn: ${p.links.linkedin}`);
    if (p.links.github) lines.push(`- GitHub: ${p.links.github}`);
    if (p.links.portfolio) lines.push(`- Portfolio: ${p.links.portfolio}`);
    lines.push('');

    const allSkills = Core.dedupeSkillsList(p.skills, p.sectionCustomFields.skills);
    if (allSkills.length > 0) {
      lines.push('## Technical Skills');
      lines.push(allSkills.join(', '));
      lines.push('');
    }

    if (p.experiences.length > 0) {
      lines.push('## Work Experience');
      p.experiences.forEach((exp) => {
        const start = Core.formatDateByPreference(exp.startDate, dateFmt);
        const end = Core.formatDateByPreference(exp.endDate, dateFmt);
        const dates = [start, end].filter(Boolean).join(' – ');
        const header = [exp.role, exp.company].filter(Boolean).join(' @ ');
        lines.push(`- **${header || 'Experience'}**${dates ? ` (${dates})` : ''}${exp.location ? ` · ${exp.location}` : ''}`);
        if (exp.description) lines.push(`  ${exp.description.trim()}`);
      });
      lines.push('');
    }

    if ((p.projects || []).length > 0) {
      lines.push('## Projects');
      p.projects.forEach((proj) => {
        lines.push(`- **${proj.name || 'Project'}**${proj.techStack ? ` [${proj.techStack}]` : ''}`);
        if (proj.description) lines.push(`  ${proj.description.trim()}`);
        if (proj.liveUrl || proj.repoUrl) {
          lines.push(`  Links: ${[proj.liveUrl, proj.repoUrl].filter(Boolean).join(' | ')}`);
        }
      });
      lines.push('');
    }

    if (p.openSource.length > 0) {
      lines.push('## Open Source Contributions');
      p.openSource.forEach((oss) => {
        lines.push(`- **${oss.project || 'Open Source'}**${oss.role ? ` (${oss.role})` : ''}`);
        if (oss.description) lines.push(`  ${oss.description.trim()}`);
      });
      lines.push('');
    }

    const eduList = [
      ['University / College', p.education.college],
      ['12th Standard', p.education.twelfth],
      ['10th Standard', p.education.tenth],
      ...(p.education.additional || []).map((a) => [a.level || 'Education', a])
    ];
    const eduLines = [];
    eduList.forEach(([label, item]) => {
      if (!item || (!item.institution && !item.score && !item.degree)) return;
      const parts = [
        item.institution,
        [item.degree, item.branch].filter(Boolean).join(' — '),
        item.score ? `Score: ${item.score}` : ''
      ]
        .filter(Boolean)
        .join(' | ');
      eduLines.push(`- ${label}: ${parts}`);
    });
    if (eduLines.length > 0) {
      lines.push('## Education');
      lines.push(...eduLines);
      lines.push('');
    }

    if ((p.certifications || []).length > 0) {
      lines.push('## Certifications');
      p.certifications.forEach((c) => {
        lines.push(`- ${[c.name, c.issuer, Core.formatDateByPreference(c.issueDate, dateFmt)].filter(Boolean).join(' · ')}`);
      });
      lines.push('');
    }

    if (p.prompts.strengths || p.prompts.whyJoin) {
      lines.push('## Personal Notes & Strengths');
      if (p.prompts.strengths) {
        lines.push(`- Strengths: ${Core.applyTemplate(p.prompts.strengths, ctx)}`);
      }
      if (p.prompts.whyJoin) {
        lines.push(`- Motivation: ${Core.applyTemplate(p.prompts.whyJoin, ctx)}`);
      }
      lines.push('');
    }

    lines.push('## Question to Answer');
    lines.push('[Paste the job application question here]');
    return lines.join('\n');
  }

  function analyzeJobDescription(jdText, profileInput) {
    const jd = String(jdText || '');
    const jdLower = jd.toLowerCase();
    const p = Core.normalizeProfile(profileInput);

    const profileSkillList = Core.dedupeSkillsList(p.skills, p.sectionCustomFields.skills);
    const profileCorpus = [
      profileSkillList.join(' '),
      p.experiences.map((e) => `${e.role} ${e.description}`).join(' '),
      (p.projects || []).map((pr) => `${pr.name} ${pr.techStack} ${pr.description}`).join(' '),
      p.openSource.map((o) => `${o.project} ${o.description}`).join(' '),
      p.prompts.strengths
    ]
      .join(' ')
      .toLowerCase();

    const candidates = new Set(KNOWN_TECH_KEYWORDS);
    profileSkillList.forEach((s) => {
      if (s.length >= 2 && s.length <= 40) candidates.add(s);
    });

    const jdKeywords = [];
    const seenLower = new Set();
    for (const kw of candidates) {
      const low = kw.toLowerCase();
      if (seenLower.has(low)) continue;
      if (hasKeyword(jdLower, kw)) {
        seenLower.add(low);
        jdKeywords.push(kw);
      }
    }

    const matched = [];
    const missing = [];
    for (const kw of jdKeywords) {
      if (hasKeyword(profileCorpus, kw)) {
        matched.push(kw);
      } else {
        missing.push(kw);
      }
    }

    const matchPercent =
      jdKeywords.length > 0 ? Math.round((matched.length / jdKeywords.length) * 100) : 0;

    return {
      jdKeywords,
      matched,
      missing,
      matchPercent
    };
  }

  const SKILL_BUCKET_MAP = {
    languages: new Set([
      'TypeScript',
      'JavaScript',
      'Python',
      'Go',
      'Java',
      'C++',
      'C#',
      'Rust',
      'Ruby',
      'PHP',
      'Swift',
      'Kotlin',
      'SQL',
      'HTML',
      'CSS'
    ]),
    frontend: new Set(['React', 'Next.js', 'Vue', 'Angular', 'Svelte', 'Tailwind CSS']),
    backend: new Set([
      'Node.js',
      'Express',
      'NestJS',
      'FastAPI',
      'Django',
      'Flask',
      'Spring Boot',
      'GraphQL',
      'REST APIs',
      'gRPC',
      'WebSockets'
    ]),
    tools: new Set([
      'PostgreSQL',
      'MySQL',
      'MongoDB',
      'Redis',
      'SQLite',
      'Elasticsearch',
      'Kafka',
      'RabbitMQ',
      'Docker',
      'Kubernetes',
      'AWS',
      'GCP',
      'Google Cloud',
      'Azure',
      'Terraform',
      'Linux',
      'Git',
      'GitHub Actions',
      'CI/CD',
      'OpenTelemetry',
      'Prometheus',
      'Grafana',
      'Playwright',
      'Jest'
    ]),
    coreCs: new Set([
      'Data Structures',
      'Algorithms',
      'DSA',
      'OOP',
      'DBMS',
      'Operating Systems',
      'Computer Networks',
      'System Design',
      'Distributed Systems',
      'Microservices'
    ])
  };

  function splitSectionsByHeading(lines) {
    const sections = { header: [] };
    let current = 'header';
    const headingRegex =
      /^(summary|objective|about|experience|work experience|employment|internship|internships|education|academic|skills|technical skills|projects|personal projects|open source|certifications|certificates|awards|achievements)\s*:?\s*$/i;

    for (const line of lines) {
      const m = headingRegex.exec(line);
      if (m) {
        current = m[1].toLowerCase();
        if (!sections[current]) sections[current] = [];
        continue;
      }
      if (!sections[current]) sections[current] = [];
      sections[current].push(line);
    }
    return sections;
  }

  function parseResumeTextToProfile(rawText) {
    const text = String(rawText || '').replace(/\r\n/g, '\n');
    const draft = Core.createEmptyProfile();

    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (emailMatch) draft.personal.email = emailMatch[0];

    const phoneMatch = text.match(
      /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/
    );
    if (phoneMatch && phoneMatch[0].replace(/\D/g, '').length >= 10) {
      draft.personal.mobile = phoneMatch[0].trim();
    }

    const urls = text.match(/https?:\/\/[^\s)>,]+/gi) || [];
    for (const rawUrl of urls) {
      const url = rawUrl.replace(/[.,;]+$/, '');
      const low = url.toLowerCase();
      if (low.includes('linkedin.com/') && !draft.links.linkedin) {
        draft.links.linkedin = url;
      } else if (low.includes('github.com/') && !draft.links.github) {
        draft.links.github = url;
      } else if ((low.includes('twitter.com/') || low.includes('x.com/')) && !draft.links.twitter) {
        draft.links.twitter = url;
      } else if (
        !draft.links.portfolio &&
        !low.includes('linkedin.com') &&
        !low.includes('github.com')
      ) {
        draft.links.portfolio = url;
      }
    }

    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    // Guess name from the first clean alphabetic line
    for (const line of lines.slice(0, 6)) {
      if (line.includes('@') || /https?:\/\//i.test(line) || /\d{4}/.test(line)) continue;
      const cleanLine = line.replace(/[|•·].*$/, '').trim();
      const words = cleanLine.split(/\s+/);
      if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Za-z.'-]+$/.test(w))) {
        draft.personal.firstName = words[0];
        if (words.length === 2) {
          draft.personal.lastName = words[1];
        } else if (words.length >= 3) {
          draft.personal.middleName = words.slice(1, -1).join(' ');
          draft.personal.lastName = words[words.length - 1];
        }
        draft.personal.fullName = words.join(' ');
        break;
      }
    }

    // Categorize detected technical skills
    const textLower = text.toLowerCase();
    const detectedSkills = KNOWN_TECH_KEYWORDS.filter((kw) => hasKeyword(textLower, kw));
    const buckets = {
      languages: [],
      frontend: [],
      backend: [],
      tools: [],
      coreCs: [],
      other: []
    };
    for (const kw of detectedSkills) {
      if (SKILL_BUCKET_MAP.languages.has(kw)) buckets.languages.push(kw);
      else if (SKILL_BUCKET_MAP.frontend.has(kw)) buckets.frontend.push(kw);
      else if (SKILL_BUCKET_MAP.backend.has(kw)) buckets.backend.push(kw);
      else if (SKILL_BUCKET_MAP.tools.has(kw)) buckets.tools.push(kw);
      else if (SKILL_BUCKET_MAP.coreCs.has(kw)) buckets.coreCs.push(kw);
      else buckets.other.push(kw);
    }
    draft.skills.languages = buckets.languages.join(', ');
    draft.skills.frontend = buckets.frontend.join(', ');
    draft.skills.backend = buckets.backend.join(', ');
    draft.skills.tools = buckets.tools.join(', ');
    draft.skills.coreCs = buckets.coreCs.join(', ');
    draft.skills.other = buckets.other.join(', ');

    // Extract Education scores & hints
    const cgpaMatch = text.match(/\b(?:cgpa|gpa)\s*[:\-]?\s*(\d+(?:\.\d+)?(?:\s*\/\s*\d+)?)/i);
    if (cgpaMatch) {
      draft.education.college.score = `${cgpaMatch[1].trim()} CGPA`;
    }
    const degreeMatch = text.match(
      /\b(B\.?Tech|B\.?E\.?|B\.?Sc\.?|BCA|M\.?Tech|M\.?Sc\.?|MCA|MBA|Bachelor(?:'s)?|Master(?:'s)?)\b(?:[^\n]{0,50}?\b(?:in|of)\s+([A-Za-z &]+))?/i
    );
    if (degreeMatch) {
      draft.education.college.degree = degreeMatch[1].trim();
      if (degreeMatch[2]) {
        draft.education.college.branch = degreeMatch[2].trim().replace(/[|,.-]+$/, '');
      }
    }
    const uniMatch = text.match(
      /\b([A-Z][A-Za-z0-9 &.,'-]{2,60}?\b(?:University|Institute of Technology|College|NIT|IIT|IIIT))\b/
    );
    if (uniMatch) {
      draft.education.college.institution = uniMatch[1].trim();
    }

    const tenthMatch = text.match(/\b10th[^\n]*?(\d{2}(?:\.\d+)?%|\d(?:\.\d+)?\s*cgpa)/i);
    if (tenthMatch) {
      draft.education.tenth.score = tenthMatch[1].trim();
    }
    const twelfthMatch = text.match(/\b12th[^\n]*?(\d{2}(?:\.\d+)?%|\d(?:\.\d+)?\s*cgpa)/i);
    if (twelfthMatch) {
      draft.education.twelfth.score = twelfthMatch[1].trim();
    }

    // Parse section blocks (Experience, Projects, Certifications) when explicit headings exist
    const secMap = splitSectionsByHeading(lines);
    const expLines = [
      ...(secMap.experience || []),
      ...(secMap['work experience'] || []),
      ...(secMap.employment || []),
      ...(secMap.internship || []),
      ...(secMap.internships || [])
    ];
    if (expLines.length > 0) {
      const dateRangeRe = /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4}-\d{2}|\d{4})\s*(?:-|–|—|to)\s*(Present|Current|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4}-\d{2}|\d{4})/i;
      let currentExp = null;
      expLines.forEach((line) => {
        const dm = dateRangeRe.exec(line);
        if (dm || (!currentExp && line.length <= 90 && !line.startsWith('•') && !line.startsWith('-'))) {
          if (currentExp) draft.experiences.push(currentExp);
          const cleanTitle = line.replace(dateRangeRe, '').replace(/[|•·–—-]+$/, '').trim();
          const parts = cleanTitle.split(/\s*(?:@|\||—|–| - | at )\s*/);
          currentExp = {
            id: `exp-${draft.experiences.length + 1}`,
            role: parts[0] || '',
            company: parts[1] || parts[0] || '',
            startDate: dm ? dm[1].trim() : '',
            endDate: dm ? dm[2].trim() : '',
            location: '',
            description: '',
            extraFields: []
          };
        } else if (currentExp) {
          const cleanBullet = line.replace(/^[•*-]\s*/, '');
          currentExp.description = currentExp.description
            ? `${currentExp.description}\n${cleanBullet}`
            : cleanBullet;
        }
      });
      if (currentExp) draft.experiences.push(currentExp);
    }

    const projLines = [...(secMap.projects || []), ...(secMap['personal projects'] || [])];
    if (projLines.length > 0) {
      let currentProj = null;
      projLines.forEach((line) => {
        const isBullet = /^[•*-]\s+/.test(line);
        if (!isBullet && line.length <= 80 && !line.includes('. ')) {
          if (currentProj) draft.projects.push(currentProj);
          const [namePart, stackPart] = line.split(/\s*[|—–-]\s*/);
          currentProj = {
            id: `proj-${draft.projects.length + 1}`,
            name: (namePart || line).trim(),
            techStack: (stackPart || '').trim(),
            liveUrl: '',
            repoUrl: '',
            description: '',
            extraFields: []
          };
        } else if (currentProj) {
          const cleanBullet = line.replace(/^[•*-]\s*/, '');
          currentProj.description = currentProj.description
            ? `${currentProj.description}\n${cleanBullet}`
            : cleanBullet;
        }
      });
      if (currentProj) draft.projects.push(currentProj);
    }

    const certLines = [...(secMap.certifications || []), ...(secMap.certificates || [])];
    certLines.forEach((line, idx) => {
      const clean = line.replace(/^[•*-]\s*/, '').trim();
      if (!clean) return;
      const parts = clean.split(/\s*[|—–-]\s*/);
      draft.certifications.push({
        id: `cert-${idx + 1}`,
        name: parts[0] || clean,
        issuer: parts[1] || '',
        issueDate: '',
        credentialId: '',
        credentialUrl: '',
        extraFields: []
      });
    });

    return Core.pruneEmptyEntries(Core.normalizeProfile(draft));
  }

  function mergeParsedIntoProfile(existingInput, parsedInput) {
    const base = Core.normalizeProfile(existingInput);
    const parsed = Core.normalizeProfile(parsedInput);

    for (const k of Object.keys(base.personal)) {
      if (!base.personal[k] && parsed.personal[k]) {
        base.personal[k] = parsed.personal[k];
      }
    }
    for (const k of ['linkedin', 'github', 'portfolio', 'twitter']) {
      if (!base.links[k] && parsed.links[k]) {
        base.links[k] = parsed.links[k];
      }
    }
    for (const lvl of ['tenth', 'twelfth', 'college']) {
      for (const field of ['institution', 'location', 'degree', 'branch', 'joiningDate', 'passingDate', 'score']) {
        if (!base.education[lvl][field] && parsed.education[lvl][field]) {
          base.education[lvl][field] = parsed.education[lvl][field];
        }
      }
    }

    const existingSkills = new Set(
      Core.dedupeSkillsList(base.skills, base.sectionCustomFields.skills).map((s) => s.toLowerCase())
    );
    for (const skillGroup of ['languages', 'frontend', 'backend', 'frameworks', 'tools', 'coreCs', 'other']) {
      const incoming = String(parsed.skills[skillGroup] || '')
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s && !existingSkills.has(s.toLowerCase()));
      if (incoming.length > 0) {
        incoming.forEach((s) => existingSkills.add(s.toLowerCase()));
        base.skills[skillGroup] = [base.skills[skillGroup], ...incoming]
          .filter(Boolean)
          .join(', ');
      }
    }

    const existingExpKeys = new Set(
      base.experiences.map((e) => `${e.company.toLowerCase()}|${e.role.toLowerCase()}`)
    );
    parsed.experiences.forEach((exp) => {
      const k = `${exp.company.toLowerCase()}|${exp.role.toLowerCase()}`;
      if (!existingExpKeys.has(k)) {
        existingExpKeys.add(k);
        base.experiences.push(exp);
      }
    });

    const existingProjNames = new Set(base.projects.map((p) => p.name.toLowerCase()));
    parsed.projects.forEach((proj) => {
      if (proj.name && !existingProjNames.has(proj.name.toLowerCase())) {
        existingProjNames.add(proj.name.toLowerCase());
        base.projects.push(proj);
      }
    });

    const existingCertNames = new Set(base.certifications.map((c) => c.name.toLowerCase()));
    parsed.certifications.forEach((cert) => {
      if (cert.name && !existingCertNames.has(cert.name.toLowerCase())) {
        existingCertNames.add(cert.name.toLowerCase());
        base.certifications.push(cert);
      }
    });

    return Core.normalizeProfile(base);
  }

  return {
    KNOWN_TECH_KEYWORDS,
    buildAiContextPack,
    analyzeJobDescription,
    parseResumeTextToProfile,
    mergeParsedIntoProfile
  };
});
