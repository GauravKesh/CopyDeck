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
        lines.push(`- Strengths: ${Core.applyTemplate(p.prompts.strengths, ctx, p)}`);
      }
      if (p.prompts.whyJoin) {
        lines.push(`- Motivation: ${Core.applyTemplate(p.prompts.whyJoin, ctx, p)}`);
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
    const headingPatterns = [
      { key: 'summary', re: /^(?:professional\s+)?(?:summary|profile|objective|about(?:\s+me)?|bio)$/i },
      { key: 'experience', re: /^(?:(?:work|professional|industry|relevant|engineering|technical|internship)\s+)*(?:experience|employment(?:\s+history)?|work\s+history|internships?)(?:\s*(?:&|\/|and)\s*internships?)?$/i },
      { key: 'education', re: /^(?:education(?:al)?(?:\s+background)?|academics?|qualifications?)$/i },
      { key: 'skills', re: /^(?:technical\s+)?(?:skills(?:\s*&\s*(?:technologies|tools))?|core\s+competencies|tech\s+stack|technologies)$/i },
      { key: 'projects', re: /^(?:personal\s+|key\s+|academic\s+|featured\s+)?projects?$/i },
      { key: 'openSource', re: /^open[\s-]*source(?:\s+contributions?)?$/i },
      { key: 'certifications', re: /^(?:licenses?\s*&\s*)?certifications?$|certificates?$/i },
      { key: 'awards', re: /^(?:awards?|achievements?|honors?)$/i }
    ];

    for (const rawLine of lines) {
      const cleaned = rawLine.replace(/^[•▪◦*#=\-_–—\s]+|[•▪◦*#=\-_–—:\s]+$/g, '').trim();
      let matchedKey = null;
      if (cleaned && cleaned.length <= 42) {
        for (const h of headingPatterns) {
          if (h.re.test(cleaned)) {
            matchedKey = h.key;
            break;
          }
        }
      }
      if (matchedKey) {
        if (matchedKey === 'experience' && sections.experience && sections.experience.length > 0) {
          sections.experience.push('__CD_SECTION_BREAK__');
        }
        current = matchedKey;
        if (!sections[current]) sections[current] = [];
        continue;
      }

      // Also detect inline heading like "Technical Skills: Python, Go"
      const colonIdx = rawLine.indexOf(':');
      if (colonIdx > 0 && colonIdx <= 28) {
        const prefix = rawLine.slice(0, colonIdx).replace(/^[•▪◦*\s]+/, '').trim();
        const rest = rawLine.slice(colonIdx + 1).trim();
        for (const h of headingPatterns) {
          if (h.re.test(prefix) && rest) {
            current = h.key;
            if (!sections[current]) sections[current] = [];
            sections[current].push(rest);
            matchedKey = h.key;
            break;
          }
        }
        if (matchedKey) continue;
      }

      if (!sections[current]) sections[current] = [];
      sections[current].push(rawLine);
    }
    return sections;
  }

  function titleCaseName(words) {
    return words.map((w) => {
      if (w === w.toUpperCase() && w.length > 1) {
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      }
      return w;
    });
  }

  function parseResumeTextToProfile(rawText) {
    const text = String(rawText || '').replace(/\r\n/g, '\n');
    const draft = Core.createEmptyProfile();

    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (emailMatch) draft.personal.email = emailMatch[0];

    const phoneMatch = text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/);
    if (phoneMatch && phoneMatch[0].replace(/\D/g, '').length >= 10) {
      draft.personal.mobile = phoneMatch[0].trim();
    }

    // Match URLs both with and without https://
    const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_.-]+/i);
    if (linkedinMatch) {
      draft.links.linkedin = /^https?:\/\//i.test(linkedinMatch[0])
        ? linkedinMatch[0]
        : `https://${linkedinMatch[0]}`;
    }
    const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_.-]+/i);
    if (githubMatch) {
      draft.links.github = /^https?:\/\//i.test(githubMatch[0])
        ? githubMatch[0]
        : `https://${githubMatch[0]}`;
    }
    const twitterMatch = text.match(/(?:https?:\/\/)?(?:www\.)?(?:x|twitter)\.com\/[A-Za-z0-9_.-]+/i);
    if (twitterMatch) {
      draft.links.twitter = /^https?:\/\//i.test(twitterMatch[0])
        ? twitterMatch[0]
        : `https://${twitterMatch[0]}`;
    }

    const urls = text.match(/https?:\/\/[^\s)>,]+/gi) || [];
    for (const rawUrl of urls) {
      const url = rawUrl.replace(/[.,;]+$/, '');
      const low = url.toLowerCase();
      if (
        !draft.links.portfolio &&
        !low.includes('linkedin.com') &&
        !low.includes('github.com') &&
        !low.includes('twitter.com') &&
        !low.includes('x.com')
      ) {
        draft.links.portfolio = url;
      }
    }

    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const IGNORE_NAME_WORDS = new Set(['resume', 'curriculum', 'vitae', 'cv', 'portfolio', 'profile']);
    for (const line of lines.slice(0, 8)) {
      const cleanLine = line
        .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '')
        .replace(/https?:\/\/\S+/gi, '')
        .replace(/[|•·].*$/, '')
        .trim();
      if (!cleanLine || /\d{4}/.test(cleanLine)) continue;
      const rawWords = cleanLine.split(/\s+/);
      if (
        rawWords.length >= 2 &&
        rawWords.length <= 4 &&
        rawWords.every((w) => /^[A-Za-z.'-]+$/.test(w) && !IGNORE_NAME_WORDS.has(w.toLowerCase()))
      ) {
        const words = titleCaseName(rawWords);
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

    const secMap = splitSectionsByHeading(lines);

    // Summary -> Strengths
    if (secMap.summary && secMap.summary.length > 0) {
      draft.prompts.strengths = secMap.summary.join(' ').trim();
    }

    // Technical Skills: combine explicit "Category: ..." lines + KNOWN_TECH_KEYWORDS scan
    const skillBuckets = {
      languages: new Set(),
      frontend: new Set(),
      backend: new Set(),
      frameworks: new Set(),
      tools: new Set(),
      coreCs: new Set(),
      other: new Set()
    };

    (secMap.skills || []).forEach((line) => {
      const clean = line.replace(/^[•▪◦*-]\s*/, '').trim();
      const colonIdx = clean.indexOf(':');
      if (colonIdx > 0 && colonIdx <= 32) {
        const cat = clean.slice(0, colonIdx).toLowerCase();
        const items = clean
          .slice(colonIdx + 1)
          .split(/[,;|•]+/)
          .map((s) => s.trim())
          .filter((s) => s && s.length <= 40);
        let target = skillBuckets.other;
        if (/lang|program/i.test(cat)) target = skillBuckets.languages;
        else if (/front|ui|client/i.test(cat)) target = skillBuckets.frontend;
        else if (/back|server|api/i.test(cat)) target = skillBuckets.backend;
        else if (/framework|librar/i.test(cat)) target = skillBuckets.frameworks;
        else if (/tool|db|database|cloud|devops|infra/i.test(cat)) target = skillBuckets.tools;
        else if (/core|cs|concept|fundamental/i.test(cat)) target = skillBuckets.coreCs;
        items.forEach((s) => target.add(s));
      }
    });

    const textLower = text.toLowerCase();
    const detectedSkills = KNOWN_TECH_KEYWORDS.filter((kw) => hasKeyword(textLower, kw));
    const alreadyInBuckets = new Set(
      Object.values(skillBuckets).flatMap((set) => Array.from(set).map((x) => x.toLowerCase()))
    );
    for (const kw of detectedSkills) {
      if (alreadyInBuckets.has(kw.toLowerCase())) continue;
      if (SKILL_BUCKET_MAP.languages.has(kw)) skillBuckets.languages.add(kw);
      else if (SKILL_BUCKET_MAP.frontend.has(kw)) skillBuckets.frontend.add(kw);
      else if (SKILL_BUCKET_MAP.backend.has(kw)) skillBuckets.backend.add(kw);
      else if (SKILL_BUCKET_MAP.tools.has(kw)) skillBuckets.tools.add(kw);
      else if (SKILL_BUCKET_MAP.coreCs.has(kw)) skillBuckets.coreCs.add(kw);
      else skillBuckets.other.add(kw);
    }

    for (const k of Object.keys(skillBuckets)) {
      draft.skills[k] = Array.from(skillBuckets[k]).join(', ');
    }

    // Education extraction (prefer Education section, fallback to full text)
    const eduLines = secMap.education && secMap.education.length > 0 ? secMap.education : lines;
    const eduText = eduLines.join('\n');
    const dateToken = '(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\\.?\\s+(?:\'\\d{2}|\\d{4}|\\d{2})|\\d{1,2}\\/(?:\\d{4}|\\d{2})|\\d{4}-\\d{2}|\\d{4})';
    const dateRangeRe = new RegExp(`(${dateToken})\\s*(?:-|–|—|to)\\s*(Present|Current|Now|Ongoing|${dateToken})`, 'i');
    const singleDateRe = /^(?:(?:Spring|Summer|Fall|Autumn|Winter)\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+(?:'\d{2}|\d{4})|\d{1,2}\/\d{4}|\d{4})$/i;

    for (const line of eduLines) {
      const scoreMatch = line.match(/(\d{2}(?:\.\d+)?%|\d(?:\.\d+)?\s*(?:\/\s*\d+)?\s*(?:CGPA|GPA))/i);
      const isTenth = /\b(10th|class\s*x\b|ssc|matric|secondary)\b/i.test(line) && !/senior/i.test(line);
      const isTwelfth = /\b(12th|class\s*xii\b|hsc|puc|intermediate|senior\s*secondary)\b/i.test(line);
      if (isTenth) {
        if (scoreMatch && !draft.education.tenth.score) draft.education.tenth.score = scoreMatch[1].trim();
        const yr = line.match(/\b(19|20)\d{2}\b/);
        if (yr && !draft.education.tenth.passingDate) draft.education.tenth.passingDate = yr[0];
      } else if (isTwelfth) {
        if (scoreMatch && !draft.education.twelfth.score) draft.education.twelfth.score = scoreMatch[1].trim();
        const yr = line.match(/\b(19|20)\d{2}\b/);
        if (yr && !draft.education.twelfth.passingDate) draft.education.twelfth.passingDate = yr[0];
      }
    }

    const cgpaMatch = eduText.match(/\b(?:cgpa|gpa)\s*[:\-]?\s*(\d+(?:\.\d+)?(?:\s*\/\s*\d+)?)/i);
    if (cgpaMatch && !draft.education.college.score) {
      draft.education.college.score = `${cgpaMatch[1].trim()} CGPA`;
    }
    const degreeMatch = eduText.match(
      /\b(B\.?Tech|B\.?E\.?|B\.?Sc\.?|BCA|M\.?Tech|M\.?Sc\.?|MCA|MBA|Bachelor(?:\s+of\s+[A-Za-z]+)?|Master(?:\s+of\s+[A-Za-z]+)?)\b(?:[^\n]{0,55}?\b(?:in|of)\s+([A-Za-z &]+))?/i
    );
    if (degreeMatch) {
      draft.education.college.degree = degreeMatch[1].trim();
      if (degreeMatch[2]) {
        draft.education.college.branch = degreeMatch[2].trim().replace(/[|,.-]+$/, '');
      }
    }
    const uniMatch = eduText.match(
      /\b([A-Z][A-Za-z0-9 &.,'-]{2,65}?\b(?:University|Institute(?:\s+of\s+[A-Za-z]+)?|College|NIT|IIT|IIIT|BITS|VIT|SRM)[^\n,|]*)/
    );
    if (uniMatch) {
      draft.education.college.institution = uniMatch[1].trim().replace(/[|,.-]+$/, '');
    }
    const eduDateMatch = dateRangeRe.exec(eduText);
    if (eduDateMatch) {
      draft.education.college.joiningDate = eduDateMatch[1].trim();
      draft.education.college.passingDate = eduDateMatch[2].trim();
    }

    // Work Experience & Internships parsing
    const EXP_ROLE_RE = /\b(intern(?:ship)?|engineer(?:ing)?|developer|architect|manager|lead|analyst|consultant|designer|scientist|director|associate|specialist|fellow|contributor|trainee|founder|cto|ceo|sde|swe|researcher|tutor|mentor)\b/i;
    const EXP_ORG_RE = /\b(inc\.?|ltd\.?|llc|corp\.?|pvt\.?|labs?|systems?|technologies|tech|solutions|studios?|software|ai|io|university|institute)\b/i;
    const EXP_LOC_RE = /\b(remote|hybrid|onsite|on-site|wfh|india|usa|uk|canada|germany|singapore|bengaluru|bangalore|delhi|mumbai|hyderabad|pune|chennai|noida|gurgaon|gurugram|kolkata|san\s+francisco|new\s+york|seattle|austin|london|tokyo)\b/i;
    const EXP_MINOR_WORDS = new Set(['of', 'and', 'the', 'for', 'in', 'on', 'at', '&', '-']);

    function parseExpHeaderParts(rawHeader) {
      const cleaned = String(rawHeader || '').replace(/^[|•·–—,;\-\s]+|[|•·–—,;\-\s]+$/g, '').trim();
      if (!cleaned) return { role: '', company: '', location: '' };
      const segments = cleaned.split(/\s*(?:\||—|–|\s+-\s+)\s*/).map((s) => s.trim()).filter(Boolean);
      const first = segments[0] || '';
      if (/\s*(?:@|\s+at\s+)\s*/i.test(first)) {
        const atParts = first.split(/\s*(?:@|\s+at\s+)\s*/i).map((s) => s.trim()).filter(Boolean);
        return {
          role: atParts[0] || '',
          company: atParts.slice(1).join(' @ ') || '',
          location: segments.slice(1).join(', ')
        };
      }
      if (segments.length === 1) {
        if (EXP_ROLE_RE.test(first) && !EXP_ORG_RE.test(first)) {
          return { role: first, company: '', location: '' };
        }
        if (EXP_LOC_RE.test(first) && !EXP_ORG_RE.test(first) && first.split(/\s+/).length <= 3) {
          return { role: '', company: '', location: first };
        }
        return { role: '', company: first, location: '' };
      }
      const second = segments[1] || '';
      const role0 = EXP_ROLE_RE.test(first);
      const role1 = EXP_ROLE_RE.test(second);
      if (role0 && !role1) {
        return { role: first, company: second, location: segments.slice(2).join(', ') };
      }
      if (role1 && !role0) {
        return { company: first, role: second, location: segments.slice(2).join(', ') };
      }
      if (!role0 && !role1 && EXP_LOC_RE.test(second) && !EXP_ORG_RE.test(second)) {
        return { company: first, role: '', location: segments.slice(1).join(', ') };
      }
      return { role: first, company: second, location: segments.slice(2).join(', ') };
    }

    function isLikelyExpHeader(line, hasBulletsOrDesc) {
      if (!line || line.length > 110) return false;
      if (/^[a-z]/.test(line)) return false;
      if (/^(?:tech\s*stack|skills?|tools?|technologies|responsibilities|achievements?|summary|environment|impact|highlights?|note)\s*:/i.test(line)) {
        return false;
      }
      if (/[.!?]$/.test(line) && !/\b(?:Inc|Ltd|LLC|Corp|Pvt|Co)\.$/i.test(line)) return false;
      if (line.includes('. ')) return false;
      if (/(?:@|\||—|–|\s-\s|\sat\s)/i.test(line) || EXP_ROLE_RE.test(line) || EXP_ORG_RE.test(line)) {
        return true;
      }
      if (!hasBulletsOrDesc) return false;
      if ((line.match(/,/g) || []).length > 1) return false;
      const words = line.split(/\s+/).filter(Boolean);
      if (words.length === 0 || words.length > 6) return false;
      return words.every((w, i) => (i > 0 && EXP_MINOR_WORDS.has(w.toLowerCase())) || /^[A-Z0-9]/.test(w));
    }

    const expLines = secMap.experience || [];
    if (expLines.length > 0) {
      let currentExp = null;
      const flushExp = () => {
        if (!currentExp) return;
        if (currentExp.company || currentExp.role || currentExp.startDate || currentExp.description) {
          draft.experiences.push(currentExp);
        }
        currentExp = null;
      };
      const createExp = (parsed, startDate, endDate) => ({
        id: `exp-${draft.experiences.length + 1}`,
        role: parsed.role || '',
        company: parsed.company || '',
        startDate: startDate || '',
        endDate: endDate || '',
        location: parsed.location || '',
        description: '',
        extraFields: []
      });

      expLines.forEach((line) => {
        if (line === '__CD_SECTION_BREAK__') {
          flushExp();
          return;
        }
        const isBullet = /^(?:[•▪◦*-]\s+|\d+[.)]\s+)/.test(line);
        const dm = !isBullet ? dateRangeRe.exec(line) : null;
        const hasDesc = Boolean(currentExp && currentExp.description);

        if (dm && line.length <= 130) {
          const rest = line.replace(dateRangeRe, '').replace(/[|•·–—,\-\s]+$/g, '').replace(/^[|•·–—,\-\s]+/g, '').trim();
          const parsed = parseExpHeaderParts(rest);
          const startDate = dm[1].trim();
          const endDate = dm[2].trim();

          if (currentExp && !currentExp.startDate && !hasDesc) {
            const canMergeMeta =
              !rest ||
              (!parsed.company && !parsed.role) ||
              (!currentExp.role && parsed.role && !parsed.company) ||
              (!currentExp.company && parsed.company && !parsed.role);
            if (canMergeMeta) {
              currentExp.startDate = startDate;
              currentExp.endDate = endDate;
              if (!currentExp.role && parsed.role) currentExp.role = parsed.role;
              if (!currentExp.company && parsed.company) currentExp.company = parsed.company;
              if (!currentExp.location && parsed.location) currentExp.location = parsed.location;
              return;
            }
          }

          flushExp();
          currentExp = createExp(parsed, startDate, endDate);
          return;
        }

        if (!isBullet && currentExp && !hasDesc && !currentExp.startDate && singleDateRe.test(line.trim())) {
          currentExp.startDate = line.trim();
          return;
        }

        if (!isBullet && !currentExp && line.length <= 110) {
          currentExp = createExp(parseExpHeaderParts(line), '', '');
          return;
        }

        if (!isBullet && currentExp && !hasDesc && line.length <= 95 && (!currentExp.company || !currentExp.role)) {
          const parsed = parseExpHeaderParts(line);
          if (
            (parsed.role && !currentExp.role && !parsed.company) ||
            (parsed.company && !currentExp.company && !parsed.role) ||
            (!parsed.role && !parsed.company && parsed.location && !currentExp.location)
          ) {
            if (!currentExp.role && parsed.role) currentExp.role = parsed.role;
            if (!currentExp.company && parsed.company) currentExp.company = parsed.company;
            if (!currentExp.location && parsed.location) currentExp.location = parsed.location;
            return;
          }
        }

        if (
          !isBullet &&
          currentExp &&
          (hasDesc || Boolean(currentExp.startDate) || (Boolean(currentExp.company) && Boolean(currentExp.role))) &&
          isLikelyExpHeader(line, hasDesc)
        ) {
          flushExp();
          currentExp = createExp(parseExpHeaderParts(line), '', '');
          return;
        }

        if (currentExp) {
          const cleanBullet = line.replace(/^(?:[•▪◦*-]\s*|\d+[.)]\s*)/, '');
          currentExp.description = currentExp.description
            ? `${currentExp.description}\n${cleanBullet}`
            : cleanBullet;
        }
      });
      flushExp();
    }

    // Projects parsing
    const projLines = secMap.projects || [];
    if (projLines.length > 0) {
      let currentProj = null;
      projLines.forEach((line) => {
        const isBullet = /^[•▪◦*-]\s+/.test(line);
        if (!isBullet && line.length <= 90 && !line.includes('. ')) {
          if (currentProj) draft.projects.push(currentProj);
          const [namePart, stackPart] = line.split(/\s*(?:\||—|–|\s-\s)\s*/);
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
          const cleanBullet = line.replace(/^[•▪◦*-]\s*/, '');
          currentProj.description = currentProj.description
            ? `${currentProj.description}\n${cleanBullet}`
            : cleanBullet;
        }
      });
      if (currentProj) draft.projects.push(currentProj);
    }

    // Open Source parsing
    (secMap.openSource || []).forEach((line, idx) => {
      const clean = line.replace(/^[•▪◦*-]\s*/, '').trim();
      if (!clean) return;
      const parts = clean.split(/\s*(?:\||—|–|\s-\s)\s*/);
      draft.openSource.push({
        id: `oss-${idx + 1}`,
        project: (parts[0] || clean).trim(),
        role: parts.length > 2 ? parts[1].trim() : 'Contributor',
        url: '',
        description: parts.length > 2 ? parts.slice(2).join(' - ') : parts.slice(1).join(' - '),
        extraFields: []
      });
    });

    // Certifications parsing
    (secMap.certifications || []).forEach((line, idx) => {
      const clean = line.replace(/^[•▪◦*-]\s*/, '').trim();
      if (!clean) return;
      const parts = clean.split(/\s*(?:\||—|–|\s-\s)\s*/);
      draft.certifications.push({
        id: `cert-${idx + 1}`,
        name: (parts[0] || clean).trim(),
        issuer: (parts[1] || '').trim(),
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

    if (!base.prompts.strengths && parsed.prompts.strengths) {
      base.prompts.strengths = parsed.prompts.strengths;
    }

    const existingOssNames = new Set(base.openSource.map((o) => o.project.toLowerCase()));
    parsed.openSource.forEach((oss) => {
      if (oss.project && !existingOssNames.has(oss.project.toLowerCase())) {
        existingOssNames.add(oss.project.toLowerCase());
        base.openSource.push(oss);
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
