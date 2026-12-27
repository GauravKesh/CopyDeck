(function () {
  'use strict';

  const Core = globalThis.MyDataCore;
  const Storage = globalThis.MyDataStorage;

  const state = {
    profile: Core.createEmptyProfile(),
    context: { company: '', role: '' },
    theme: 'system',
    contextOpen: false,
    activeMode: 'index',
    activeCategory: 'all',
    searchQuery: '',
    focusedIndex: -1,
    expandedIds: new Set(),
    copiedId: null,
    saveTimer: null,
    contextSaveTimer: null,
    toastTimer: null
  };

  const els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function cacheElements() {
    els.tabIndexBtn = $('tabIndexBtn');
    els.tabEditBtn = $('tabEditBtn');
    els.themeToggleBtn = $('themeToggleBtn');
    els.openFullBtn = $('openFullBtn');
    els.indexView = $('indexView');
    els.editView = $('editView');
    els.indexCount = $('indexCount');
    els.searchInput = $('searchInput');
    els.searchKbdHint = $('searchKbdHint');
    els.clearSearchBtn = $('clearSearchBtn');
    els.contextToggleBtn = $('contextToggleBtn');
    els.contextDot = $('contextDot');
    els.contextBar = $('contextBar');
    els.ctxCompany = $('ctxCompany');
    els.ctxRole = $('ctxRole');
    els.categoryChips = $('categoryChips');
    els.indexList = $('indexList');
    els.indexEmptyState = $('indexEmptyState');
    els.emptyTitle = $('emptyTitle');
    els.emptySubtitle = $('emptySubtitle');
    els.emptyActions = $('emptyActions');
    els.emptyGoEditBtn = $('emptyGoEditBtn');
    els.emptyImportBtn = $('emptyImportBtn');
    els.emptyLoadSampleBtn = $('emptyLoadSampleBtn');
    els.saveStatus = $('saveStatus');
    els.profileForm = $('profileForm');
    els.otherLinksList = $('otherLinksList');
    els.educationList = $('educationList');
    els.experiencesList = $('experiencesList');
    els.ossList = $('ossList');
    els.customPromptsList = $('customPromptsList');
    els.customFieldsList = $('customFieldsList');
    els.extraSectionsList = $('extraSectionsList');
    els.toast = $('toast');
  }

  function showToast(message, isError) {
    els.toast.textContent = message;
    els.toast.classList.toggle('error', Boolean(isError));
    els.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.classList.remove('show');
    }, 1700);
  }

  async function copyText(text, entryId, label) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      state.copiedId = entryId;
      renderIndexList();
      showToast(`Copied "${label}"`);
      setTimeout(() => {
        if (state.copiedId === entryId) {
          state.copiedId = null;
          renderIndexList();
        }
      }, 1200);
    } catch {
      showToast('Failed to copy to clipboard', true);
    }
  }

  function formatItemCount(count) {
    return `${count} ${count === 1 ? 'item' : 'items'}`;
  }

  function resolveEffectiveTheme(themePref) {
    if (themePref === 'light' || themePref === 'dark') return themePref;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function applyTheme(themePref) {
    state.theme = themePref;
    const effective = resolveEffectiveTheme(themePref);
    document.documentElement.setAttribute('data-theme', effective);
    const nextLabel = effective === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    els.themeToggleBtn.title = nextLabel;
    els.themeToggleBtn.setAttribute('aria-label', nextLabel);
  }

  function updateContextIndicator() {
    const hasContext = Boolean(state.context.company.trim() || state.context.role.trim());
    els.contextDot.classList.toggle('hidden', !hasContext);
    els.contextToggleBtn.classList.toggle('active', state.contextOpen || hasContext);
  }

  function setContextOpen(open) {
    state.contextOpen = Boolean(open);
    els.contextBar.classList.toggle('hidden', !state.contextOpen);
    els.contextToggleBtn.setAttribute('aria-expanded', String(state.contextOpen));
    updateContextIndicator();
  }

  function updateIndexCount() {
    const count = Core.buildUniversalIndex(state.profile, state.context).length;
    els.indexCount.textContent = formatItemCount(count);
    return count;
  }

  function setActiveSectionNav(sectionId) {
    const links = document.querySelectorAll('#sectionJumps .jump-link');
    links.forEach((link) => {
      const isMatch = link.getAttribute('data-section') === sectionId;
      link.classList.toggle('active', isMatch);
      if (isMatch && !document.body.classList.contains('full-mode')) {
        link.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      }
    });
  }

  function updateScrollspy() {
    if (state.activeMode !== 'edit') return;
    const sections = Array.from(document.querySelectorAll('#profileForm .form-section'));
    if (sections.length === 0) return;

    const isFull = document.body.classList.contains('full-mode');
    const threshold = isFull ? 110 : els.profileForm.getBoundingClientRect().top + 48;
    let activeId = sections[0].id;
    for (const sec of sections) {
      if (sec.getBoundingClientRect().top <= threshold) {
        activeId = sec.id;
      }
    }
    setActiveSectionNav(activeId);
  }

  function setMode(mode) {
    state.activeMode = mode === 'edit' ? 'edit' : 'index';
    const isIndex = state.activeMode === 'index';
    els.tabIndexBtn.classList.toggle('active', isIndex);
    els.tabIndexBtn.setAttribute('aria-selected', String(isIndex));
    els.tabEditBtn.classList.toggle('active', !isIndex);
    els.tabEditBtn.setAttribute('aria-selected', String(!isIndex));
    els.indexView.classList.toggle('active', isIndex);
    els.editView.classList.toggle('active', !isIndex);

    if (isIndex) {
      renderIndex();
      els.searchInput.focus();
    } else {
      updateIndexCount();
      updateScrollspy();
    }
  }

  function openFullView() {
    const targetPath = `src/popup.html?full=1&mode=${encodeURIComponent(state.activeMode)}`;
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create && chrome.runtime && chrome.runtime.getURL) {
      chrome.tabs.create({ url: chrome.runtime.getURL(targetPath) });
    } else {
      window.open(`popup.html?full=1&mode=${encodeURIComponent(state.activeMode)}`, '_blank');
    }
  }

  /* ================= UNIVERSAL INDEX RENDERING ================= */

  function renderCategoryChips(allEntries) {
    const counts = new Map();
    counts.set('all', allEntries.length);
    let pinnedCount = 0;
    for (const entry of allEntries) {
      if (entry.pinned) pinnedCount += 1;
      counts.set(entry.category, (counts.get(entry.category) || 0) + 1);
    }
    counts.set('pinned', pinnedCount);

    if (state.activeCategory !== 'all' && !counts.get(state.activeCategory)) {
      state.activeCategory = 'all';
    }

    els.categoryChips.replaceChildren();
    for (const cat of Core.CATEGORIES) {
      const count = counts.get(cat.id) || 0;
      if (cat.id !== 'all' && count === 0) continue;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${state.activeCategory === cat.id ? ' active' : ''}`;
      btn.textContent = cat.id === 'all' ? `All (${count})` : `${cat.label} (${count})`;
      btn.addEventListener('click', () => {
        state.activeCategory = cat.id;
        state.focusedIndex = -1;
        renderIndex();
      });
      els.categoryChips.appendChild(btn);
    }
  }

  function getFilteredEntries() {
    const allEntries = Core.buildUniversalIndex(state.profile, state.context);
    const filtered = Core.filterIndexEntries(allEntries, state.searchQuery, state.activeCategory);
    return { allEntries, filtered };
  }

  function renderIndex() {
    const { allEntries } = getFilteredEntries();
    els.indexCount.textContent = formatItemCount(allEntries.length);
    renderCategoryChips(allEntries);
    renderIndexList();
  }

  function renderIndexList() {
    const { allEntries, filtered } = getFilteredEntries();
    els.indexList.replaceChildren();

    if (filtered.length === 0) {
      els.indexList.classList.add('hidden');
      els.indexEmptyState.classList.remove('hidden');
      if (allEntries.length === 0) {
        els.emptyTitle.textContent = 'Your Universal Index is empty';
        els.emptySubtitle.textContent =
          'Save your career details once and copy them into any job form in one click.';
        els.emptyActions.classList.remove('hidden');
      } else {
        els.emptyTitle.textContent = 'No matching fields';
        els.emptySubtitle.textContent = `No indexed items matched "${state.searchQuery}".`;
        els.emptyActions.classList.add('hidden');
      }
      return;
    }

    els.indexList.classList.remove('hidden');
    els.indexEmptyState.classList.add('hidden');

    if (state.focusedIndex >= filtered.length) {
      state.focusedIndex = filtered.length - 1;
    }

    const fragment = document.createDocumentFragment();
    filtered.forEach((entry, idx) => {
      const card = document.createElement('div');
      card.className = 'index-card';
      card.setAttribute('role', 'listitem');
      card.tabIndex = 0;
      if (idx === state.focusedIndex) card.classList.add('focused');
      if (state.copiedId === entry.id) card.classList.add('copied');
      if (state.expandedIds.has(entry.id)) card.classList.add('expanded');

      const top = document.createElement('div');
      top.className = 'card-top';

      const meta = document.createElement('div');
      meta.className = 'card-meta';

      const badge = document.createElement('span');
      badge.className = 'cat-badge';
      badge.textContent = entry.categoryLabel;
      meta.appendChild(badge);

      if (entry.isTemplate) {
        const tmpl = document.createElement('span');
        tmpl.className = 'tmpl-badge';
        tmpl.textContent = 'Template';
        meta.appendChild(tmpl);
      }

      const labelEl = document.createElement('span');
      labelEl.className = 'card-label';
      labelEl.textContent = entry.label;
      meta.appendChild(labelEl);

      const actions = document.createElement('div');
      actions.className = 'card-actions';

      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = `pin-btn${entry.pinned ? ' pinned' : ''}`;
      pinBtn.title = entry.pinned ? 'Unpin from top' : 'Pin to top';
      pinBtn.setAttribute('aria-label', pinBtn.title);
      pinBtn.textContent = entry.pinned ? '★' : '☆';
      pinBtn.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        await togglePin(entry.id);
      });

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'copy-btn';
      const hasSubItems = Array.isArray(entry.subItems) && entry.subItems.length > 0;
      if (hasSubItems) card.classList.add('has-subitems');
      copyBtn.textContent = state.copiedId === entry.id ? 'Copied!' : hasSubItems ? 'Copy All' : 'Copy';
      copyBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        copyText(entry.value, entry.id, entry.label);
      });

      actions.append(pinBtn, copyBtn);
      top.append(meta, actions);
      card.appendChild(top);

      if (hasSubItems) {
        const titleEl = document.createElement('div');
        titleEl.className = 'card-title';
        titleEl.textContent = entry.title || entry.label;
        card.appendChild(titleEl);

        const subList = document.createElement('div');
        subList.className = 'subitems-list';

        let visibleSubItems = entry.subItems;
        const qTokens = state.searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
        if (qTokens.length > 0) {
          const cardText = `${entry.label} ${entry.title} ${entry.categoryLabel}`.toLowerCase();
          const cardMatchesAll = qTokens.every((t) => cardText.includes(t));
          if (!cardMatchesAll) {
            const matchedSubs = entry.subItems.filter((sub) => {
              const subText = `${sub.label} ${sub.value} ${sub.displayValue || ''}`.toLowerCase();
              return qTokens.every((t) => subText.includes(t));
            });
            if (matchedSubs.length > 0) {
              visibleSubItems = matchedSubs;
            }
          }
        }

        visibleSubItems.forEach((sub) => {
          const row = document.createElement('button');
          row.type = 'button';
          row.className = `subitem-row${state.copiedId === sub.id ? ' copied' : ''}`;
          row.title = `Copy ${sub.label}`;

          const subMeta = document.createElement('span');
          subMeta.className = 'subitem-meta';

          const subLabel = document.createElement('span');
          subLabel.className = 'subitem-label';
          subLabel.textContent = sub.label;

          const subVal = document.createElement('span');
          subVal.className = 'subitem-value';
          subVal.textContent = sub.displayValue || sub.value;

          subMeta.append(subLabel, subVal);

          const subCopy = document.createElement('span');
          subCopy.className = 'subitem-copy';
          subCopy.textContent = state.copiedId === sub.id ? 'Copied!' : 'Copy';

          row.append(subMeta, subCopy);
          row.addEventListener('click', (ev) => {
            ev.stopPropagation();
            state.focusedIndex = idx;
            copyText(sub.value, sub.id, `${entry.title || entry.label} — ${sub.label}`);
          });
          subList.appendChild(row);
        });

        const isEducationDegreeCard =
          entry.category === 'education' && entry.id !== 'education.custom';
        if (
          isEducationDegreeCard &&
          qTokens.length === 0 &&
          !entry.subItems.some((sub) => sub.key === 'joiningDate')
        ) {
          const missingRow = document.createElement('button');
          missingRow.type = 'button';
          missingRow.className = 'subitem-row is-empty';
          missingRow.title = 'Add Date of Joining in Edit Mode';

          const subMeta = document.createElement('span');
          subMeta.className = 'subitem-meta';

          const subLabel = document.createElement('span');
          subLabel.className = 'subitem-label';
          subLabel.textContent = 'Date of Joining';

          const subVal = document.createElement('span');
          subVal.className = 'subitem-value muted';
          subVal.textContent = 'Not added yet';

          subMeta.append(subLabel, subVal);

          const addPill = document.createElement('span');
          addPill.className = 'subitem-copy';
          addPill.textContent = 'Add';

          missingRow.append(subMeta, addPill);
          missingRow.addEventListener('click', (ev) => {
            ev.stopPropagation();
            setMode('edit');
            const eduSec = $('sec-education');
            if (eduSec) {
              setActiveSectionNav('sec-education');
              eduSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          });
          subList.appendChild(missingRow);
        }

        card.appendChild(subList);
      } else {
        const valEl = document.createElement('div');
        valEl.className = 'card-value';
        valEl.textContent = entry.value;
        card.appendChild(valEl);

        if (entry.multiline) {
          const expandBtn = document.createElement('button');
          expandBtn.type = 'button';
          expandBtn.className = 'expand-toggle';
          const isExpanded = state.expandedIds.has(entry.id);
          expandBtn.textContent = isExpanded ? 'Show less' : 'Show full text';
          expandBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (state.expandedIds.has(entry.id)) {
              state.expandedIds.delete(entry.id);
            } else {
              state.expandedIds.add(entry.id);
            }
            renderIndexList();
          });
          card.appendChild(expandBtn);
        }
      }

      card.addEventListener('click', () => {
        state.focusedIndex = idx;
        if (!hasSubItems) {
          copyText(entry.value, entry.id, entry.label);
        }
      });

      card.addEventListener('keydown', (ev) => {
        if ((ev.key === 'Enter' || ev.key === ' ') && ev.target === card) {
          ev.preventDefault();
          state.focusedIndex = idx;
          copyText(entry.value, entry.id, entry.label);
        }
      });

      fragment.appendChild(card);
    });

    els.indexList.appendChild(fragment);
  }

  async function togglePin(entryId) {
    const pinned = new Set(state.profile.pinnedIds);
    if (pinned.has(entryId)) {
      pinned.delete(entryId);
    } else {
      pinned.add(entryId);
    }
    state.profile.pinnedIds = Array.from(pinned);
    await persistProfileNow();
    renderIndex();
  }

  /* ================= EDIT FORM BINDING ================= */

  function createField(labelText, value, placeholder, options) {
    const opts = options || {};
    const wrap = document.createElement('div');
    wrap.className = 'field';
    const label = document.createElement('label');
    label.textContent = labelText;
    const input = opts.multiline ? document.createElement('textarea') : document.createElement('input');
    if (opts.multiline) {
      input.rows = opts.rows || 3;
    } else {
      input.type = opts.type || 'text';
    }
    input.value = value || '';
    input.placeholder = placeholder || '';
    input.addEventListener('input', () => {
      opts.onChange(input.value);
      scheduleProfileSave();
    });

    if (opts.datePicker && !opts.multiline) {
      const dateWrap = document.createElement('div');
      dateWrap.className = 'date-input-wrap';

      const pickerBtn = document.createElement('span');
      pickerBtn.className = 'date-picker-btn';
      pickerBtn.title = 'Pick full date';

      const calIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      calIcon.setAttribute('viewBox', '0 0 24 24');
      calIcon.setAttribute('fill', 'none');
      calIcon.setAttribute('stroke', 'currentColor');
      calIcon.setAttribute('stroke-width', '1.8');
      calIcon.setAttribute('stroke-linecap', 'round');
      calIcon.setAttribute('stroke-linejoin', 'round');
      calIcon.setAttribute('class', 'nav-icon');
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('width', '18');
      rect.setAttribute('height', '18');
      rect.setAttribute('x', '3');
      rect.setAttribute('y', '4');
      rect.setAttribute('rx', '2');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M16 2v4M8 2v4M3 10h18');
      calIcon.append(rect, path);

      const picker = document.createElement('input');
      picker.type = 'date';
      picker.className = 'native-date-picker';
      picker.setAttribute('aria-label', `Pick ${labelText}`);
      if (/^\d{4}-\d{2}-\d{2}$/.test(input.value.trim())) {
        picker.value = input.value.trim();
      }
      picker.addEventListener('change', () => {
        if (!picker.value) return;
        input.value = picker.value;
        opts.onChange(picker.value);
        scheduleProfileSave();
      });

      pickerBtn.append(calIcon, picker);
      dateWrap.append(input, pickerBtn);
      wrap.append(label, dateWrap);
      return wrap;
    }

    wrap.append(label, input);
    return wrap;
  }

  function renderOtherLinksEditor() {
    els.otherLinksList.replaceChildren();
    state.profile.links.otherLinks.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'subcard';

      const header = document.createElement('div');
      header.className = 'subcard-header';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = item.platform.trim() || `Social Link ${idx + 1}`;
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        state.profile.links.otherLinks.splice(idx, 1);
        renderOtherLinksEditor();
        scheduleProfileSave();
      });
      header.append(title, delBtn);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      grid.append(
        createField('Platform Name', item.platform, 'e.g. LeetCode, Kaggle, Medium', {
          onChange: (val) => {
            item.platform = val;
            title.textContent = val.trim() || `Social Link ${idx + 1}`;
          }
        }),
        createField('Profile URL', item.url, 'https://...', {
          type: 'url',
          onChange: (val) => {
            item.url = val;
          }
        })
      );

      card.append(header, grid);
      els.otherLinksList.appendChild(card);
    });
  }

  function renderExperiencesEditor() {
    els.experiencesList.replaceChildren();
    state.profile.experiences.forEach((exp, idx) => {
      const card = document.createElement('div');
      card.className = 'subcard';

      const header = document.createElement('div');
      header.className = 'subcard-header';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = exp.company.trim() || `Experience ${idx + 1}`;

      const btnRow = document.createElement('div');
      btnRow.style.display = 'flex';
      btnRow.style.gap = '4px';

      if (idx > 0) {
        const upBtn = document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'btn btn-sm btn-secondary';
        upBtn.textContent = '↑';
        upBtn.title = 'Move up';
        upBtn.addEventListener('click', () => {
          const prev = state.profile.experiences[idx - 1];
          state.profile.experiences[idx - 1] = exp;
          state.profile.experiences[idx] = prev;
          renderExperiencesEditor();
          scheduleProfileSave();
        });
        btnRow.appendChild(upBtn);
      }

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        state.profile.experiences.splice(idx, 1);
        renderExperiencesEditor();
        scheduleProfileSave();
      });
      btnRow.appendChild(delBtn);

      header.append(title, btnRow);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      grid.append(
        createField('Company / Organization', exp.company, 'Company name', {
          onChange: (val) => {
            exp.company = val;
            title.textContent = val.trim() || `Experience ${idx + 1}`;
          }
        }),
        createField('Role / Title', exp.role, 'Software Engineer', {
          onChange: (val) => {
            exp.role = val;
          }
        }),
        createField('Start Date', exp.startDate, 'YYYY-MM-DD (e.g. 2023-07-01)', {
          datePicker: true,
          onChange: (val) => {
            exp.startDate = val;
          }
        }),
        createField('End Date', exp.endDate, 'YYYY-MM-DD or Present', {
          datePicker: true,
          onChange: (val) => {
            exp.endDate = val;
          }
        })
      );

      const locationField = createField('Location', exp.location, 'Bengaluru / Remote', {
        onChange: (val) => {
          exp.location = val;
        }
      });

      const descField = createField(
        'Description & Impact',
        exp.description,
        'Describe what you built, owned, and achieved...',
        {
          multiline: true,
          rows: 3,
          onChange: (val) => {
            exp.description = val;
          }
        }
      );

      card.append(header, grid, locationField, descField);
      if (Array.isArray(exp.extraFields) && exp.extraFields.length > 0) {
        const extraBox = document.createElement('div');
        extraBox.className = 'repeatable-list';
        renderKeyValueList(extraBox, exp.extraFields, { label: 'Field', value: 'Value' });
        card.appendChild(extraBox);
      }
      els.experiencesList.appendChild(card);
    });
  }

  function renderOssEditor() {
    els.ossList.replaceChildren();
    state.profile.openSource.forEach((oss, idx) => {
      const card = document.createElement('div');
      card.className = 'subcard';

      const header = document.createElement('div');
      header.className = 'subcard-header';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = oss.project.trim() || `Contribution ${idx + 1}`;
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        state.profile.openSource.splice(idx, 1);
        renderOssEditor();
        scheduleProfileSave();
      });
      header.append(title, delBtn);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      grid.append(
        createField('Project / Repository', oss.project, 'org/repo-name', {
          onChange: (val) => {
            oss.project = val;
            title.textContent = val.trim() || `Contribution ${idx + 1}`;
          }
        }),
        createField('Role / Type', oss.role, 'Contributor / Maintainer', {
          onChange: (val) => {
            oss.role = val;
          }
        })
      );

      const urlField = createField('PR / Repository URL', oss.url, 'https://github.com/...', {
        type: 'url',
        onChange: (val) => {
          oss.url = val;
        }
      });

      const descField = createField(
        'Contribution Description',
        oss.description,
        'What issue, feature, or improvement did you contribute?',
        {
          multiline: true,
          rows: 2,
          onChange: (val) => {
            oss.description = val;
          }
        }
      );

      card.append(header, grid, urlField, descField);
      if (Array.isArray(oss.extraFields) && oss.extraFields.length > 0) {
        const extraBox = document.createElement('div');
        extraBox.className = 'repeatable-list';
        renderKeyValueList(extraBox, oss.extraFields, { label: 'Field', value: 'Value' });
        card.appendChild(extraBox);
      }
      els.ossList.appendChild(card);
    });
  }

  function renderCustomPromptsEditor() {
    els.customPromptsList.replaceChildren();
    state.profile.prompts.customPrompts.forEach((cp, idx) => {
      const card = document.createElement('div');
      card.className = 'subcard';

      const header = document.createElement('div');
      header.className = 'subcard-header';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = cp.title.trim() || `Prompt ${idx + 1}`;
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        state.profile.prompts.customPrompts.splice(idx, 1);
        renderCustomPromptsEditor();
        scheduleProfileSave();
      });
      header.append(title, delBtn);

      card.append(
        header,
        createField('Prompt Title / Question', cp.title, 'e.g. Tell me about yourself', {
          onChange: (val) => {
            cp.title = val;
            title.textContent = val.trim() || `Prompt ${idx + 1}`;
          }
        }),
        createField('Answer', cp.answer, 'Your saved response...', {
          multiline: true,
          rows: 2,
          onChange: (val) => {
            cp.answer = val;
          }
        })
      );

      els.customPromptsList.appendChild(card);
    });
  }

  const SECTION_CUSTOM_PLACEHOLDERS = {
    personal: { label: 'e.g. Passport / Pronouns', value: 'e.g. He/Him' },
    links: { label: 'e.g. Kaggle / Hugging Face', value: 'https://...' },
    education: { label: 'e.g. Backlogs / Honors', value: 'e.g. None / First Class' },
    experience: { label: 'e.g. Total Experience', value: 'e.g. 2.5 years' },
    skills: { label: 'e.g. AI / ML or Mobile', value: 'e.g. PyTorch, LangChain, React Native' },
    oss: { label: 'e.g. GitHub Stars / PRs Merged', value: 'e.g. 12 merged PRs' },
    prompts: { label: 'e.g. Expected Role / Goal', value: 'Supports {company} and {role}...' }
  };

  function renderKeyValueList(containerEl, list, placeholders) {
    if (!containerEl) return;
    const ph = placeholders || {};
    containerEl.replaceChildren();
    list.forEach((cf, idx) => {
      const card = document.createElement('div');
      card.className = 'subcard';

      const header = document.createElement('div');
      header.className = 'subcard-header';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = cf.label.trim() || `Field ${idx + 1}`;
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        list.splice(idx, 1);
        renderKeyValueList(containerEl, list, ph);
        scheduleProfileSave();
      });
      header.append(title, delBtn);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      grid.append(
        createField('Label', cf.label, ph.label || 'e.g. Notice Period / Expected CTC', {
          onChange: (val) => {
            cf.label = val;
            title.textContent = val.trim() || `Field ${idx + 1}`;
          }
        }),
        createField('Value', cf.value, ph.value || 'e.g. Immediate / 30 days', {
          multiline: Boolean(ph.multiline),
          rows: 2,
          onChange: (val) => {
            cf.value = val;
          }
        })
      );

      card.append(header, grid);
      containerEl.appendChild(card);
    });
  }

  function renderCustomFieldsEditor() {
    renderKeyValueList(els.customFieldsList, state.profile.customFields);
  }

  function renderExtraSectionsEditor() {
    if (!els.extraSectionsList) return;
    els.extraSectionsList.replaceChildren();
    const sections = state.profile.extraSections || [];
    sections.forEach((sec, idx) => {
      const card = document.createElement('div');
      card.className = 'subcard';

      const header = document.createElement('div');
      header.className = 'subcard-header';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = sec.title.trim() || `Extra Section ${idx + 1}`;

      const btnRow = document.createElement('div');
      btnRow.className = 'section-actions';

      const addItemBtn = document.createElement('button');
      addItemBtn.type = 'button';
      addItemBtn.className = 'btn btn-sm btn-secondary';
      addItemBtn.textContent = '+ Add Item';
      addItemBtn.addEventListener('click', () => {
        sec.items.push({ id: uniqueId('ext-item'), label: '', value: '' });
        renderExtraSectionsEditor();
        scheduleProfileSave();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        sections.splice(idx, 1);
        renderExtraSectionsEditor();
        scheduleProfileSave();
      });

      btnRow.append(addItemBtn, delBtn);
      header.append(title, btnRow);

      const itemsContainer = document.createElement('div');
      itemsContainer.className = 'repeatable-list';
      renderKeyValueList(itemsContainer, sec.items, {
        label: 'Field',
        value: 'Value'
      });

      card.append(header, itemsContainer);
      els.extraSectionsList.appendChild(card);
    });
  }

  function renderSectionCustomFieldsEditors() {
    const scf = state.profile.sectionCustomFields;
    for (const key of Core.SECTION_CUSTOM_KEYS) {
      const container = $(`secCustom_${key}`);
      const list = scf[key] || [];
      renderKeyValueList(container, list, {
        ...SECTION_CUSTOM_PLACEHOLDERS[key],
        multiline: key === 'prompts'
      });
    }
  }

  function bindStaticField(id, getter, setter) {
    const el = $(id);
    el.value = getter() || '';
    if (!el.dataset.bound) {
      el.dataset.bound = '1';
      el.addEventListener('input', () => {
        setter(el.value);
        scheduleProfileSave();
      });
    }
  }

  function createEducationCard(titleText, eduObj, options) {
    const opts = options || {};
    const card = document.createElement('div');
    card.className = 'subcard';

    const header = document.createElement('div');
    header.className = 'subcard-header';
    const title = document.createElement('h3');
    title.className = 'subcard-title';
    title.textContent = titleText;
    header.appendChild(title);

    if (opts.onRemove) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', opts.onRemove);
      header.appendChild(delBtn);
    }

    card.appendChild(header);

    if (opts.editableLevel) {
      card.appendChild(
        createField('Level / Label', eduObj.level, 'e.g. Masters / Diploma', {
          onChange: (val) => {
            eduObj.level = val;
            title.textContent = val.trim() || opts.fallbackTitle;
          }
        })
      );
    }

    const grid = document.createElement('div');
    grid.className = 'grid-2';
    grid.append(
      createField('University / School Name', eduObj.institution, opts.institutionPlaceholder || 'School or University name', {
        onChange: (val) => {
          eduObj.institution = val;
        }
      }),
      createField('Location', eduObj.location, 'e.g. Bengaluru, Karnataka', {
        onChange: (val) => {
          eduObj.location = val;
        }
      }),
      createField('Degree', eduObj.degree, opts.degreePlaceholder || 'e.g. 10th / 12th / B.Tech', {
        onChange: (val) => {
          eduObj.degree = val;
        }
      }),
      createField('Branch / Stream', eduObj.branch, opts.branchPlaceholder || 'e.g. Science / CSE', {
        onChange: (val) => {
          eduObj.branch = val;
        }
      }),
      createField('Date of Joining', eduObj.joiningDate, 'YYYY-MM-DD (e.g. 2019-08-01)', {
        datePicker: true,
        onChange: (val) => {
          eduObj.joiningDate = val;
        }
      }),
      createField('Date of Passing', eduObj.passingDate, 'YYYY-MM-DD (e.g. 2023-05-30)', {
        datePicker: true,
        onChange: (val) => {
          eduObj.passingDate = val;
        }
      })
    );

    const scoreField = createField('CGPA or Percentage', eduObj.score, 'e.g. 8.92 CGPA or 95.4%', {
      onChange: (val) => {
        eduObj.score = val;
      }
    });

    const marksField = createField(
      'Marks for Subjects',
      eduObj.subjectMarks,
      'e.g. Mathematics: 98, Physics: 95, Computer Science: 99',
      {
        multiline: true,
        rows: 2,
        onChange: (val) => {
          eduObj.subjectMarks = val;
        }
      }
    );

    card.append(grid, scoreField, marksField);
    if (Array.isArray(eduObj.extraFields) && eduObj.extraFields.length > 0) {
      const extraBox = document.createElement('div');
      extraBox.className = 'repeatable-list';
      renderKeyValueList(extraBox, eduObj.extraFields, { label: 'Field', value: 'Value' });
      card.appendChild(extraBox);
    }
    return card;
  }

  function renderEducationEditor() {
    els.educationList.replaceChildren();
    const ed = state.profile.education;

    els.educationList.append(
      createEducationCard('10th Standard', ed.tenth, {
        institutionPlaceholder: 'School / Board name',
        degreePlaceholder: 'e.g. Class 10th (CBSE / ICSE)',
        branchPlaceholder: 'e.g. General'
      }),
      createEducationCard('12th Standard', ed.twelfth, {
        institutionPlaceholder: 'School / Junior College',
        degreePlaceholder: 'e.g. Class 12th (CBSE / ISC)',
        branchPlaceholder: 'e.g. PCM / Commerce'
      }),
      createEducationCard('University / College', ed.college, {
        institutionPlaceholder: 'University / College name',
        degreePlaceholder: 'e.g. B.Tech / B.E. / BCA',
        branchPlaceholder: 'e.g. Computer Science & Engineering'
      })
    );

    ed.additional.forEach((extra, idx) => {
      const fallback = `Education ${idx + 1}`;
      els.educationList.appendChild(
        createEducationCard(extra.level.trim() || fallback, extra, {
          editableLevel: true,
          fallbackTitle: fallback,
          institutionPlaceholder: 'University / Institute name',
          degreePlaceholder: 'e.g. M.Tech / Diploma',
          branchPlaceholder: 'Specialization / Stream',
          onRemove: () => {
            ed.additional.splice(idx, 1);
            renderEducationEditor();
            scheduleProfileSave();
          }
        })
      );
    });
  }

  function computeFullNameFromParts(personal) {
    return [personal.firstName, personal.middleName, personal.lastName, personal.suffix]
      .map((s) => (s || '').trim())
      .filter(Boolean)
      .join(' ');
  }

  function refreshFullNameField(preserveLegacy) {
    const p = state.profile.personal;
    const derived = computeFullNameFromParts(p);
    if (derived || !preserveLegacy) {
      p.fullName = derived;
    }
    const fullEl = $('personal_fullName');
    if (fullEl) {
      fullEl.value = p.fullName;
    }
  }

  function syncStaticInputsFromProfile() {
    const p = state.profile;
    bindStaticField('personal_title', () => p.personal.title, (v) => (state.profile.personal.title = v));
    bindStaticField('personal_firstName', () => p.personal.firstName, (v) => {
      state.profile.personal.firstName = v;
      refreshFullNameField(false);
    });
    bindStaticField('personal_middleName', () => p.personal.middleName, (v) => {
      state.profile.personal.middleName = v;
      refreshFullNameField(false);
    });
    bindStaticField('personal_lastName', () => p.personal.lastName, (v) => {
      state.profile.personal.lastName = v;
      refreshFullNameField(false);
    });
    bindStaticField('personal_suffix', () => p.personal.suffix, (v) => {
      state.profile.personal.suffix = v;
      refreshFullNameField(false);
    });
    refreshFullNameField(true);
    bindStaticField('personal_email', () => p.personal.email, (v) => (state.profile.personal.email = v));
    bindStaticField('personal_mobile', () => p.personal.mobile, (v) => (state.profile.personal.mobile = v));
    bindStaticField('personal_dob', () => p.personal.dob, (v) => (state.profile.personal.dob = v));
    bindStaticField('personal_address', () => p.personal.address, (v) => (state.profile.personal.address = v));
    bindStaticField('personal_city', () => p.personal.city, (v) => (state.profile.personal.city = v));
    bindStaticField('personal_state', () => p.personal.state, (v) => (state.profile.personal.state = v));
    bindStaticField('personal_postalCode', () => p.personal.postalCode, (v) => (state.profile.personal.postalCode = v));
    bindStaticField('personal_country', () => p.personal.country, (v) => (state.profile.personal.country = v));

    bindStaticField('links_linkedin', () => p.links.linkedin, (v) => (state.profile.links.linkedin = v));
    bindStaticField('links_github', () => p.links.github, (v) => (state.profile.links.github = v));
    bindStaticField('links_portfolio', () => p.links.portfolio, (v) => (state.profile.links.portfolio = v));
    bindStaticField('links_twitter', () => p.links.twitter, (v) => (state.profile.links.twitter = v));

    bindStaticField('skills_languages', () => p.skills.languages, (v) => (state.profile.skills.languages = v));
    bindStaticField('skills_frontend', () => p.skills.frontend, (v) => (state.profile.skills.frontend = v));
    bindStaticField('skills_backend', () => p.skills.backend, (v) => (state.profile.skills.backend = v));
    bindStaticField('skills_frameworks', () => p.skills.frameworks, (v) => (state.profile.skills.frameworks = v));
    bindStaticField('skills_tools', () => p.skills.tools, (v) => (state.profile.skills.tools = v));
    bindStaticField('skills_coreCs', () => p.skills.coreCs, (v) => (state.profile.skills.coreCs = v));
    bindStaticField('skills_other', () => p.skills.other, (v) => (state.profile.skills.other = v));

    bindStaticField('prompts_whyJoin', () => p.prompts.whyJoin, (v) => (state.profile.prompts.whyJoin = v));
    bindStaticField('prompts_strengths', () => p.prompts.strengths, (v) => (state.profile.prompts.strengths = v));
  }

  function renderAllEditors() {
    syncStaticInputsFromProfile();
    renderOtherLinksEditor();
    renderEducationEditor();
    renderExperiencesEditor();
    renderOssEditor();
    renderCustomPromptsEditor();
    renderCustomFieldsEditor();
    renderExtraSectionsEditor();
    renderSectionCustomFieldsEditors();
  }

  function scheduleProfileSave() {
    els.saveStatus.textContent = 'Saving...';
    els.saveStatus.classList.add('saving');
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => {
      persistProfileNow();
    }, 220);
  }

  async function persistProfileNow() {
    try {
      state.profile = await Storage.saveProfile(state.profile);
      els.saveStatus.textContent = 'Saved';
      els.saveStatus.classList.remove('saving');
      updateIndexCount();
    } catch {
      els.saveStatus.textContent = 'Save error';
      showToast('Could not save profile changes', true);
    }
  }

  function scheduleContextSave() {
    clearTimeout(state.contextSaveTimer);
    state.contextSaveTimer = setTimeout(() => {
      Storage.saveContext(state.context).catch(() => {});
    }, 200);
  }

  function downloadTextFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function uniqueId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  /* ================= EVENTS & INITIALIZATION ================= */

  function bindGlobalListeners() {
    els.tabIndexBtn.addEventListener('click', () => setMode('index'));
    els.tabEditBtn.addEventListener('click', () => setMode('edit'));
    els.openFullBtn.addEventListener('click', openFullView);

    document.querySelectorAll('#sectionJumps .jump-link').forEach((link) => {
      link.addEventListener('click', (ev) => {
        ev.preventDefault();
        const sectionId = link.getAttribute('data-section');
        const target = sectionId ? $(sectionId) : null;
        if (!target) return;
        setActiveSectionNav(sectionId);
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    els.profileForm.addEventListener('scroll', updateScrollspy, { passive: true });
    window.addEventListener('scroll', updateScrollspy, { passive: true });

    els.themeToggleBtn.addEventListener('click', () => {
      const currentEffective = resolveEffectiveTheme(state.theme);
      const nextTheme = currentEffective === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      Storage.saveTheme(nextTheme).catch(() => {});
    });

    els.contextToggleBtn.addEventListener('click', () => {
      setContextOpen(!state.contextOpen);
      if (state.contextOpen) {
        els.ctxCompany.focus();
      }
    });

    els.searchInput.addEventListener('input', () => {
      state.searchQuery = els.searchInput.value;
      state.focusedIndex = -1;
      const hasQuery = Boolean(state.searchQuery);
      els.clearSearchBtn.classList.toggle('hidden', !hasQuery);
      els.searchKbdHint.classList.toggle('hidden', hasQuery);
      renderIndexList();
    });

    els.clearSearchBtn.addEventListener('click', () => {
      state.searchQuery = '';
      els.searchInput.value = '';
      els.clearSearchBtn.classList.add('hidden');
      els.searchKbdHint.classList.remove('hidden');
      state.focusedIndex = -1;
      renderIndexList();
      els.searchInput.focus();
    });

    els.ctxCompany.addEventListener('input', () => {
      state.context.company = els.ctxCompany.value;
      updateContextIndicator();
      scheduleContextSave();
      renderIndexList();
    });

    els.ctxRole.addEventListener('input', () => {
      state.context.role = els.ctxRole.value;
      updateContextIndicator();
      scheduleContextSave();
      renderIndexList();
    });

    els.emptyGoEditBtn.addEventListener('click', () => setMode('edit'));
    els.emptyImportBtn.addEventListener('click', () => $('importJsonInput').click());
    els.emptyLoadSampleBtn.addEventListener('click', async () => {
      state.profile = Core.createSampleProfile();
      await persistProfileNow();
      renderAllEditors();
      renderIndex();
      showToast('Loaded sample profile');
    });

    $('addOtherLinkBtn').addEventListener('click', () => {
      state.profile.links.otherLinks.push({ id: uniqueId('link'), platform: '', url: '' });
      renderOtherLinksEditor();
      scheduleProfileSave();
    });

    $('addEducationBtn').addEventListener('click', () => {
      state.profile.education.additional.push({
        id: uniqueId('edu'),
        level: '',
        institution: '',
        location: '',
        degree: '',
        branch: '',
        joiningDate: '',
        passingDate: '',
        score: '',
        subjectMarks: ''
      });
      renderEducationEditor();
      scheduleProfileSave();
    });

    $('addExperienceBtn').addEventListener('click', () => {
      state.profile.experiences.push({
        id: uniqueId('exp'),
        company: '',
        role: '',
        startDate: '',
        endDate: '',
        location: '',
        description: ''
      });
      renderExperiencesEditor();
      scheduleProfileSave();
    });

    $('addOssBtn').addEventListener('click', () => {
      state.profile.openSource.push({
        id: uniqueId('oss'),
        project: '',
        role: '',
        url: '',
        description: ''
      });
      renderOssEditor();
      scheduleProfileSave();
    });

    $('addPromptBtn').addEventListener('click', () => {
      state.profile.prompts.customPrompts.push({
        id: uniqueId('prm'),
        title: '',
        answer: ''
      });
      renderCustomPromptsEditor();
      scheduleProfileSave();
    });

    $('addCustomFieldBtn').addEventListener('click', () => {
      state.profile.customFields.push({
        id: uniqueId('cust'),
        label: '',
        value: ''
      });
      renderCustomFieldsEditor();
      scheduleProfileSave();
    });

    document.querySelectorAll('[data-section-custom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-section-custom');
        if (!Core.SECTION_CUSTOM_KEYS.includes(key)) return;
        state.profile.sectionCustomFields[key].push({
          id: uniqueId(`${key}-cf`),
          label: '',
          value: ''
        });
        renderSectionCustomFieldsEditors();
        scheduleProfileSave();
      });
    });

    $('templateJsonBtn').addEventListener('click', () => {
      downloadTextFile(
        Storage.serializeTemplateJson(),
        'mydata-template.json',
        'application/json'
      );
      showToast('Downloaded empty JSON template');
    });

    $('templateCsvBtn').addEventListener('click', () => {
      downloadTextFile(
        Storage.serializeProfileToCsv(null, { isTemplate: true }),
        'mydata-template.csv',
        'text/csv;charset=utf-8'
      );
      showToast('Downloaded empty Excel/CSV template');
    });

    $('exportJsonBtn').addEventListener('click', () => {
      downloadTextFile(
        Storage.serializeExport(state.profile),
        `mydata-backup-${new Date().toISOString().slice(0, 10)}.json`,
        'application/json'
      );
      showToast('Exported JSON backup');
    });

    $('exportCsvBtn').addEventListener('click', () => {
      downloadTextFile(
        Storage.serializeProfileToCsv(state.profile),
        `mydata-backup-${new Date().toISOString().slice(0, 10)}.csv`,
        'text/csv;charset=utf-8'
      );
      showToast('Exported Excel/CSV backup');
    });

    $('importJsonInput').addEventListener('change', async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      try {
        if (file.size > Storage.MAX_IMPORT_BYTES) {
          throw new Error('File exceeds 2 MB limit.');
        }
        const text = await file.text();
        const imported = Storage.parseImportedFile(text, file.name);
        state.profile = imported;
        await persistProfileNow();
        renderAllEditors();
        renderIndex();
        showToast('Imported data successfully');
      } catch (err) {
        showToast(err && err.message ? err.message : 'Invalid JSON or CSV file', true);
      } finally {
        ev.target.value = '';
      }
    });

    $('loadSampleBtn').addEventListener('click', async () => {
      state.profile = Core.createSampleProfile();
      await persistProfileNow();
      renderAllEditors();
      renderIndex();
      showToast('Sample data loaded');
    });

    $('clearAllBtn').addEventListener('click', async () => {
      if (!window.confirm('Clear all saved MyData fields? Export a backup first if needed.')) {
        return;
      }
      state.profile = Core.createEmptyProfile();
      await persistProfileNow();
      renderAllEditors();
      renderIndex();
      showToast('All data cleared');
    });

    // Keyboard shortcuts in Universal Index
    document.addEventListener('keydown', (ev) => {
      if (state.activeMode !== 'index') return;

      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      const isInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

      if (ev.key === '/' && !isInput) {
        ev.preventDefault();
        els.searchInput.focus();
        return;
      }

      if (ev.key === 'Escape' && document.activeElement === els.searchInput && state.searchQuery) {
        ev.preventDefault();
        els.clearSearchBtn.click();
        return;
      }

      const { filtered } = getFilteredEntries();
      if (filtered.length === 0) return;

      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        state.focusedIndex = Math.min(filtered.length - 1, state.focusedIndex + 1);
        renderIndexList();
        const cards = els.indexList.querySelectorAll('.index-card');
        if (cards[state.focusedIndex]) {
          cards[state.focusedIndex].scrollIntoView({ block: 'nearest' });
        }
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        state.focusedIndex = Math.max(0, state.focusedIndex - 1);
        renderIndexList();
        const cards = els.indexList.querySelectorAll('.index-card');
        if (cards[state.focusedIndex]) {
          cards[state.focusedIndex].scrollIntoView({ block: 'nearest' });
        }
      } else if (ev.key === 'Enter' && state.focusedIndex >= 0 && document.activeElement === els.searchInput) {
        ev.preventDefault();
        const item = filtered[state.focusedIndex];
        if (item) {
          copyText(item.value, item.id, item.label);
        }
      }
    });
  }

  async function init() {
    cacheElements();
    const params = new URLSearchParams(window.location.search);
    if (params.get('full') === '1') {
      document.body.classList.add('full-mode');
      els.openFullBtn.classList.add('hidden');
    }

    const [profile, context, theme] = await Promise.all([
      Storage.loadProfile(),
      Storage.loadContext(),
      Storage.loadTheme()
    ]);
    state.profile = profile;
    state.context = context;
    els.ctxCompany.value = context.company || '';
    els.ctxRole.value = context.role || '';
    applyTheme(theme);
    setContextOpen(false);

    renderAllEditors();
    updateIndexCount();
    bindGlobalListeners();

    const requestedMode = params.get('mode') === 'edit' ? 'edit' : 'index';
    setMode(requestedMode);
    if (requestedMode === 'index') {
      els.searchInput.focus();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
