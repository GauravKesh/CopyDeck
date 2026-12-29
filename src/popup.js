(function () {
  'use strict';

  const Core = globalThis.MyDataCore;
  const Storage = globalThis.MyDataStorage;
  const Autofill = globalThis.CopyDeckAutofill;
  const ResumeParser = globalThis.CopyDeckResumeParser;
  const AiHelpers = globalThis.CopyDeckAI;

  const state = {
    profilesStore: {
      activeProfileId: 'default',
      profiles: [{ id: 'default', name: 'Default', data: Core.createEmptyProfile() }]
    },
    profile: Core.createEmptyProfile(),
    context: { company: '', role: '' },
    dateFormat: 'YYYY-MM-DD',
    appliedLog: [],
    theme: 'system',
    contextOpen: false,
    aiOpen: false,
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
    els.profileMenuWrap = $('profileMenuWrap');
    els.profileSelectBtn = $('profileSelectBtn');
    els.profileSelectLabel = $('profileSelectLabel');
    els.profileMenu = $('profileMenu');
    els.tabIndexBtn = $('tabIndexBtn');
    els.tabEditBtn = $('tabEditBtn');
    els.tabAppliedBtn = $('tabAppliedBtn');
    els.themeToggleBtn = $('themeToggleBtn');
    els.openFullBtn = $('openFullBtn');
    els.expandLayoutBtn = $('expandLayoutBtn');
    els.topbarSearchSlot = $('topbarSearchSlot');
    els.indexView = $('indexView');
    els.searchPanel = $('searchPanel');
    els.searchRow = $('searchRow');
    els.editView = $('editView');
    els.appliedView = $('appliedView');
    els.indexCount = $('indexCount');
    els.searchInput = $('searchInput');
    els.clearSearchBtn = $('clearSearchBtn');
    els.fillPageBtn = $('fillPageBtn');
    els.aiToggleBtn = $('aiToggleBtn');
    els.aiPanel = $('aiPanel');
    els.jdInput = $('jdInput');
    els.jdResult = $('jdResult');
    els.resumeParserBox = $('resumeParserBox');
    els.resumeTextInput = $('resumeTextInput');
    els.contextToggleBtn = $('contextToggleBtn');
    els.contextDot = $('contextDot');
    els.contextBar = $('contextBar');
    els.ctxCompany = $('ctxCompany');
    els.ctxRole = $('ctxRole');
    els.dateFormatSelect = $('dateFormatSelect');
    els.categoryChips = $('categoryChips');
    els.indexList = $('indexList');
    els.indexEmptyState = $('indexEmptyState');
    els.emptyTitle = $('emptyTitle');
    els.emptySubtitle = $('emptySubtitle');
    els.emptyActions = $('emptyActions');
    els.emptyGoEditBtn = $('emptyGoEditBtn');
    els.emptyUploadResumeBtn = $('emptyUploadResumeBtn');
    els.emptyPasteJsonBtn = $('emptyPasteJsonBtn');
    els.emptyImportBtn = $('emptyImportBtn');
    els.emptyLoadSampleBtn = $('emptyLoadSampleBtn');
    els.saveStatus = $('saveStatus');
    els.editMoreWrap = $('editMoreWrap');
    els.editMoreBtn = $('editMoreBtn');
    els.editMoreMenu = $('editMoreMenu');
    els.profileForm = $('profileForm');
    els.jsonEditorPane = $('jsonEditorPane');
    els.jsonEditorTitle = $('jsonEditorTitle');
    els.jsonEditorHint = $('jsonEditorHint');
    els.jsonEditorInput = $('jsonEditorInput');
    els.jsonEditorError = $('jsonEditorError');
    els.jsonApplyBtn = $('jsonApplyBtn');
    els.otherLinksList = $('otherLinksList');
    els.educationList = $('educationList');
    els.experiencesList = $('experiencesList');
    els.projectsList = $('projectsList');
    els.ossList = $('ossList');
    els.certificationsList = $('certificationsList');
    els.customPromptsList = $('customPromptsList');
    els.customFieldsList = $('customFieldsList');
    els.extraSectionsList = $('extraSectionsList');
    els.appliedCount = $('appliedCount');
    els.appliedList = $('appliedList');
    els.appliedEmptyState = $('appliedEmptyState');
    els.toast = $('toast');
    els.appDialogBackdrop = $('appDialogBackdrop');
    els.appDialog = $('appDialog');
    els.appDialogTitle = $('appDialogTitle');
    els.appDialogMessage = $('appDialogMessage');
    els.appDialogInput = $('appDialogInput');
    els.appDialogCancelBtn = $('appDialogCancelBtn');
    els.appDialogConfirmBtn = $('appDialogConfirmBtn');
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

  async function writeClipboardText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }

  async function copyRawWithToast(text, successMessage) {
    try {
      await writeClipboardText(text);
      showToast(successMessage);
    } catch {
      showToast('Failed to copy to clipboard', true);
    }
  }

  async function copyText(text, entryId, label) {
    try {
      await writeClipboardText(text);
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

  function getActiveProfileEntry() {
    return (
      state.profilesStore.profiles.find((p) => p.id === state.profilesStore.activeProfileId) ||
      state.profilesStore.profiles[0]
    );
  }

  async function selectProfileById(profileId) {
    closeProfileMenu();
    if (!profileId || profileId === state.profilesStore.activeProfileId) return;
    state.profilesStore.activeProfileId = profileId;
    await Storage.saveProfilesStore(state.profilesStore);
    const active = getActiveProfileEntry();
    state.profile = active.data;
    state.focusedIndex = -1;
    renderProfileSelect();
    renderAllEditors();
    renderIndex();
    showToast(`Profile: ${active.name}`);
  }

  function isDefaultProfile(entry) {
    return Boolean(entry && (entry.id === 'default' || String(entry.name || '').trim().toLowerCase() === 'default'));
  }

  function renderProfileSelect() {
    const active = getActiveProfileEntry();
    if (els.profileSelectLabel) {
      els.profileSelectLabel.textContent = active ? active.name : 'Default';
    }
    const delBtn = $('deleteProfileBtn');
    if (delBtn) {
      const isDef = isDefaultProfile(active);
      delBtn.disabled = isDef;
      delBtn.setAttribute('aria-disabled', String(isDef));
      delBtn.title = isDef ? 'Default profile cannot be deleted' : 'Delete active profile';
    }
    if (!els.profileMenu) return;
    els.profileMenu.replaceChildren();
    state.profilesStore.profiles.forEach((p) => {
      const isActive = p.id === state.profilesStore.activeProfileId;
      const item = document.createElement('button');
      item.type = 'button';
      item.role = 'option';
      item.className = `more-menu-item profile-menu-item${isActive ? ' active' : ''}`;
      item.setAttribute('aria-selected', String(isActive));

      const check = document.createElement('span');
      check.className = 'profile-menu-check';
      check.textContent = '✓';

      const nameEl = document.createElement('span');
      nameEl.className = 'profile-menu-name';
      nameEl.textContent = p.name;

      item.append(check, nameEl);
      item.addEventListener('click', () => selectProfileById(p.id));
      els.profileMenu.appendChild(item);
    });
  }

  function getRenderContext() {
    return {
      company: state.context.company,
      role: state.context.role,
      dateFormat: state.dateFormat
    };
  }

  function updateContextIndicator() {
    const hasContext = Boolean(
      state.context.company.trim() ||
        state.context.role.trim() ||
        state.dateFormat !== 'YYYY-MM-DD'
    );
    els.contextDot.classList.toggle('hidden', !hasContext);
    els.contextToggleBtn.classList.toggle('active', state.contextOpen || hasContext);
  }

  function setContextOpen(open) {
    state.contextOpen = Boolean(open);
    if (state.contextOpen && state.aiOpen) {
      setAiOpen(false);
    }
    els.contextBar.classList.toggle('hidden', !state.contextOpen);
    els.contextToggleBtn.setAttribute('aria-expanded', String(state.contextOpen));
    updateContextIndicator();
  }

  function setAiOpen(open) {
    state.aiOpen = Boolean(open);
    if (state.aiOpen && state.contextOpen) {
      setContextOpen(false);
    }
    els.aiPanel.classList.toggle('hidden', !state.aiOpen);
    els.aiToggleBtn.classList.toggle('active', state.aiOpen);
    els.aiToggleBtn.setAttribute('aria-expanded', String(state.aiOpen));
    if (state.aiOpen) {
      renderJdAnalysis();
    }
  }

  function updateIndexCount() {
    const count = Core.buildUniversalIndex(state.profile, getRenderContext()).length;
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

  function syncSearchPlacement() {
    if (!els.searchRow || !els.searchPanel || !els.topbarSearchSlot) return;
    const isFull = document.body.classList.contains('full-mode');
    const shouldMoveToHeader =
      isFull && state.activeMode === 'index' && window.innerWidth >= 820;
    const wasFocused = document.activeElement === els.searchInput;
    const targetParent = shouldMoveToHeader ? els.topbarSearchSlot : els.searchPanel;

    if (els.searchRow.parentElement !== targetParent) {
      if (shouldMoveToHeader) {
        targetParent.appendChild(els.searchRow);
      } else {
        targetParent.prepend(els.searchRow);
      }
      if (wasFocused) {
        els.searchInput.focus();
      }
    }
    document.body.classList.toggle('search-in-header', shouldMoveToHeader);
  }

  function setMode(mode) {
    state.activeMode = mode === 'edit' || mode === 'applied' ? mode : 'index';
    const isIndex = state.activeMode === 'index';
    const isEdit = state.activeMode === 'edit';
    const isApplied = state.activeMode === 'applied';

    els.tabIndexBtn.classList.toggle('active', isIndex);
    els.tabIndexBtn.setAttribute('aria-selected', String(isIndex));
    els.tabEditBtn.classList.toggle('active', isEdit);
    els.tabEditBtn.setAttribute('aria-selected', String(isEdit));
    els.tabAppliedBtn.classList.toggle('active', isApplied);
    els.tabAppliedBtn.setAttribute('aria-selected', String(isApplied));

    els.indexView.classList.toggle('active', isIndex);
    els.editView.classList.toggle('active', isEdit);
    els.appliedView.classList.toggle('active', isApplied);
    syncSearchPlacement();

    if (isIndex) {
      renderIndex();
      els.searchInput.focus();
    } else if (isEdit) {
      updateIndexCount();
      updateScrollspy();
    } else {
      updateIndexCount();
      renderAppliedLog();
    }
  }

  function closeDropdownMenu(menuEl, triggerBtn) {
    if (menuEl) menuEl.classList.add('hidden');
    if (triggerBtn) triggerBtn.setAttribute('aria-expanded', 'false');
  }

  function closeMoreMenu() {
    closeDropdownMenu(els.editMoreMenu, els.editMoreBtn);
  }

  function closeProfileMenu() {
    closeDropdownMenu(els.profileMenu, els.profileSelectBtn);
  }

  function setJsonEditorError(message) {
    if (!els.jsonEditorError) return;
    if (message) {
      els.jsonEditorError.textContent = message;
      els.jsonEditorError.classList.remove('hidden');
    } else {
      els.jsonEditorError.textContent = '';
      els.jsonEditorError.classList.add('hidden');
    }
  }

  function openJsonEditor({ empty = false } = {}) {
    closeMoreMenu();
    if (state.activeMode !== 'edit') {
      setMode('edit');
    }
    els.profileForm.classList.add('hidden');
    els.jsonEditorPane.classList.remove('hidden');
    setJsonEditorError('');

    if (empty) {
      els.jsonEditorTitle.textContent = 'Paste & Import JSON';
      els.jsonEditorHint.textContent =
        'Paste CopyDeck backup JSON, an empty template JSON, or any custom JSON object, then click Import JSON.';
      els.jsonApplyBtn.textContent = 'Import JSON';
      els.jsonEditorInput.value = '';
    } else {
      els.jsonEditorTitle.textContent = 'Edit as JSON';
      els.jsonEditorHint.textContent =
        'Edit your profile JSON directly, copy/format it, or paste JSON and click Apply & Save JSON.';
      els.jsonApplyBtn.textContent = 'Apply & Save JSON';
      els.jsonEditorInput.value = Storage.serializeExport(state.profile);
    }

    els.jsonEditorInput.focus();
    if (empty) {
      els.jsonEditorInput.setSelectionRange(0, 0);
    }
  }

  function closeJsonEditor() {
    if (!els.jsonEditorPane || els.jsonEditorPane.classList.contains('hidden')) return;
    els.jsonEditorPane.classList.add('hidden');
    els.profileForm.classList.remove('hidden');
    setJsonEditorError('');
    updateScrollspy();
  }

  let activeDialogResolve = null;

  function resolveActiveDialog(result) {
    if (!els.appDialogBackdrop) return;
    els.appDialogBackdrop.classList.add('hidden');
    if (activeDialogResolve) {
      const finish = activeDialogResolve;
      activeDialogResolve = null;
      finish(result);
    }
  }

  function openAppDialog({
    title = 'Confirm',
    message = '',
    showInput = false,
    inputType = 'text',
    placeholder = '',
    defaultValue = '',
    confirmLabel = 'OK',
    danger = false
  } = {}) {
    if (activeDialogResolve) {
      resolveActiveDialog(showInput ? null : false);
    }
    els.appDialogTitle.textContent = title;
    els.appDialogMessage.textContent = message;
    els.appDialogMessage.classList.toggle('hidden', !message);

    els.appDialogInput.type = inputType;
    els.appDialogInput.placeholder = placeholder;
    els.appDialogInput.value = defaultValue;
    els.appDialogInput.classList.toggle('hidden', !showInput);

    els.appDialogConfirmBtn.textContent = confirmLabel;
    els.appDialogConfirmBtn.className = `btn btn-sm ${danger ? 'btn-danger' : 'btn-primary'}`;

    els.appDialogBackdrop.classList.remove('hidden');

    if (showInput) {
      els.appDialogInput.focus();
      els.appDialogInput.select();
    } else {
      els.appDialogConfirmBtn.focus();
    }

    return new Promise((resolve) => {
      activeDialogResolve = resolve;
    });
  }

  async function importProfileText(text, fileName) {
    let imported;
    if (Storage.isEncryptedJson(text)) {
      const passInput = $('backupPassphrase');
      let passphrase = passInput ? passInput.value : '';
      if (!passphrase) {
        passphrase =
          (await openAppDialog({
            title: 'Decrypt Backup',
            message: 'Enter the passphrase to decrypt this CopyDeck backup.',
            showInput: true,
            inputType: 'password',
            placeholder: 'Passphrase',
            confirmLabel: 'Decrypt'
          })) || '';
      }
      imported = await Storage.parseEncryptedJson(text, passphrase);
    } else if (fileName) {
      imported = Storage.parseImportedFile(text, fileName);
    } else {
      imported = Storage.parseImportedJson(text);
    }
    state.profile = imported;
    await persistProfileNow();
    renderAllEditors();
    renderIndex();
    return imported;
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

  const CATEGORY_ICON_PATHS = {
    all: ['<rect width="7" height="7" x="3" y="3" rx="1"/>', '<rect width="7" height="7" x="14" y="3" rx="1"/>', '<rect width="7" height="7" x="14" y="14" rx="1"/>', '<rect width="7" height="7" x="3" y="14" rx="1"/>'],
    pinned: ['<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>'],
    personal: ['<circle cx="12" cy="8" r="4"/>', '<path d="M4 20a8 8 0 0 1 16 0"/>'],
    links: ['<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>', '<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'],
    education: ['<path d="m22 10-10-5-10 5 10 5 10-5Z"/>', '<path d="M6 12v5c3 3 9 3 12 0v-5"/>'],
    experience: ['<rect width="20" height="14" x="2" y="7" rx="2"/>', '<path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>'],
    skills: ['<path d="m18 16 4-4-4-4"/>', '<path d="m6 8-4 4 4 4"/>', '<path d="m14.5 4-5 16"/>'],
    projects: ['<path d="M12 2 2 7l10 5 10-5-10-5Z"/>', '<path d="m2 17 10 5 10-5"/>', '<path d="m2 12 10 5 10-5"/>'],
    oss: ['<circle cx="12" cy="12" r="9"/>', '<path d="M12 8v8M8 12h8"/>'],
    certifications: ['<circle cx="12" cy="8" r="6"/>', '<path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>'],
    prompts: ['<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'],
    custom: ['<path d="M12 5v14M5 12h14"/>']
  };

  function createSvgFromSpecs(specs, className) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    if (className) svg.setAttribute('class', className);

    for (const item of specs || []) {
      const m = item.match(/^<(\w+)\s+([^/>]+)\s*\/?>$/);
      if (!m) continue;
      const node = document.createElementNS(ns, m[1]);
      const attrs = m[2].matchAll(/([\w-]+)="([^"]*)"/g);
      for (const a of attrs) {
        node.setAttribute(a[1], a[2]);
      }
      svg.appendChild(node);
    }
    return svg;
  }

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
      const isActive = state.activeCategory === cat.id;
      btn.className = `chip${isActive ? ' active' : ''}`;
      btn.title = `${cat.label} (${count})`;
      btn.setAttribute('aria-label', `${cat.label} (${count})`);

      const iconSpecs = CATEGORY_ICON_PATHS[cat.id];
      if (iconSpecs) {
        btn.appendChild(createSvgFromSpecs(iconSpecs, 'chip-icon'));
      }

      const labelSpan = document.createElement('span');
      const shortLabel = cat.id === 'certifications' ? 'Certs' : cat.label;
      labelSpan.textContent = cat.id === 'all' ? `All (${count})` : shortLabel;
      btn.appendChild(labelSpan);

      btn.addEventListener('click', () => {
        state.activeCategory = cat.id;
        state.focusedIndex = -1;
        renderIndex();
      });
      els.categoryChips.appendChild(btn);
      if (isActive) {
        btn.scrollIntoView({ inline: 'nearest', block: 'nearest' });
      }
    }
  }

  function getFilteredEntries() {
    const allEntries = Core.buildUniversalIndex(state.profile, getRenderContext());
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

      if (idx < 9) {
        const kbd = document.createElement('span');
        kbd.className = 'shortcut-badge';
        kbd.title = `Press ${idx + 1} to quick-copy`;
        kbd.textContent = String(idx + 1);
        actions.appendChild(kbd);
      }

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
          const cardMatchesAll = qTokens.every((t) => Core.tokenMatchesText(t, cardText));
          if (!cardMatchesAll) {
            const matchedSubs = entry.subItems.filter((sub) => {
              const subText = `${sub.label} ${sub.value} ${sub.displayValue || ''}`.toLowerCase();
              return qTokens.every((t) => Core.tokenMatchesText(t, subText));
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

  function renderProjectsEditor() {
    if (!els.projectsList) return;
    els.projectsList.replaceChildren();
    (state.profile.projects || []).forEach((proj, idx) => {
      const card = document.createElement('div');
      card.className = 'subcard';

      const header = document.createElement('div');
      header.className = 'subcard-header';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = proj.name.trim() || `Project ${idx + 1}`;
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        state.profile.projects.splice(idx, 1);
        renderProjectsEditor();
        scheduleProfileSave();
      });
      header.append(title, delBtn);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      grid.append(
        createField('Project Name', proj.name, 'e.g. CopyDeck', {
          onChange: (val) => {
            proj.name = val;
            title.textContent = val.trim() || `Project ${idx + 1}`;
          }
        }),
        createField('Tech Stack', proj.techStack, 'e.g. Go, React, PostgreSQL', {
          onChange: (val) => {
            proj.techStack = val;
          }
        }),
        createField('Live URL', proj.liveUrl, 'https://...', {
          type: 'url',
          onChange: (val) => {
            proj.liveUrl = val;
          }
        }),
        createField('Repository URL', proj.repoUrl, 'https://github.com/...', {
          type: 'url',
          onChange: (val) => {
            proj.repoUrl = val;
          }
        })
      );

      const descField = createField(
        'Project Description',
        proj.description,
        'What does it do and what impact/metrics did it achieve?',
        {
          multiline: true,
          rows: 2,
          onChange: (val) => {
            proj.description = val;
          }
        }
      );

      card.append(header, grid, descField);
      if (Array.isArray(proj.extraFields) && proj.extraFields.length > 0) {
        const extraBox = document.createElement('div');
        extraBox.className = 'repeatable-list';
        renderKeyValueList(extraBox, proj.extraFields, { label: 'Field', value: 'Value' });
        card.appendChild(extraBox);
      }
      els.projectsList.appendChild(card);
    });
  }

  function renderCertificationsEditor() {
    if (!els.certificationsList) return;
    els.certificationsList.replaceChildren();
    (state.profile.certifications || []).forEach((cert, idx) => {
      const card = document.createElement('div');
      card.className = 'subcard';

      const header = document.createElement('div');
      header.className = 'subcard-header';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = cert.name.trim() || `Certification ${idx + 1}`;
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        state.profile.certifications.splice(idx, 1);
        renderCertificationsEditor();
        scheduleProfileSave();
      });
      header.append(title, delBtn);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      grid.append(
        createField('Certification Name', cert.name, 'e.g. AWS Solutions Architect', {
          onChange: (val) => {
            cert.name = val;
            title.textContent = val.trim() || `Certification ${idx + 1}`;
          }
        }),
        createField('Issuing Organization', cert.issuer, 'e.g. Amazon Web Services', {
          onChange: (val) => {
            cert.issuer = val;
          }
        }),
        createField('Issue Date', cert.issueDate, 'YYYY-MM-DD', {
          datePicker: true,
          onChange: (val) => {
            cert.issueDate = val;
          }
        }),
        createField('Credential ID', cert.credentialId, 'Optional ID', {
          onChange: (val) => {
            cert.credentialId = val;
          }
        })
      );

      const urlField = createField('Credential URL', cert.credentialUrl, 'https://...', {
        type: 'url',
        onChange: (val) => {
          cert.credentialUrl = val;
        }
      });

      card.append(header, grid, urlField);
      if (Array.isArray(cert.extraFields) && cert.extraFields.length > 0) {
        const extraBox = document.createElement('div');
        extraBox.className = 'repeatable-list';
        renderKeyValueList(extraBox, cert.extraFields, { label: 'Field', value: 'Value' });
        card.appendChild(extraBox);
      }
      els.certificationsList.appendChild(card);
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
    renderProjectsEditor();
    renderOssEditor();
    renderCertificationsEditor();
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
      const active = getActiveProfileEntry();
      const saved = await Storage.saveProfile(state.profile);
      state.profile = saved;
      if (active) active.data = saved;
      els.saveStatus.textContent = 'Saved';
      els.saveStatus.classList.remove('saving');
      updateIndexCount();
    } catch {
      els.saveStatus.textContent = 'Save error';
      showToast('Could not save profile changes', true);
    }
  }

  function safeHttpUrl(url) {
    const s = String(url || '').trim();
    return /^https?:\/\//i.test(s) ? s : '';
  }

  function closeAllAppliedStatusMenus(exceptWrap) {
    document.querySelectorAll('.applied-status-wrap.open').forEach((wrap) => {
      if (wrap === exceptWrap) return;
      wrap.classList.remove('open');
      const menu = wrap.querySelector('.applied-status-menu');
      const trigger = wrap.querySelector('.status-pill-btn');
      closeDropdownMenu(menu, trigger);
    });
  }

  function renderAppliedLog() {
    const list = state.appliedLog || [];
    els.appliedCount.textContent = `${list.length} ${list.length === 1 ? 'application' : 'applications'}`;
    els.appliedList.replaceChildren();

    if (list.length === 0) {
      els.appliedList.classList.add('hidden');
      els.appliedEmptyState.classList.remove('hidden');
      return;
    }

    els.appliedList.classList.remove('hidden');
    els.appliedEmptyState.classList.add('hidden');

    list.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'applied-card';
      card.setAttribute('role', 'listitem');

      const info = document.createElement('div');
      info.className = 'applied-info';

      const comp = document.createElement('div');
      comp.className = 'applied-company';
      comp.textContent = item.role ? `${item.company} — ${item.role}` : item.company;

      const meta = document.createElement('div');
      meta.className = 'applied-meta';
      const dateLabel = item.appliedAt ? item.appliedAt.slice(0, 10) : '';
      meta.textContent = [item.profileName || 'Default', dateLabel].filter(Boolean).join(' · ');

      info.append(comp, meta);

      const safeUrl = safeHttpUrl(item.url);
      if (safeUrl) {
        const link = document.createElement('a');
        link.className = 'applied-url';
        link.href = safeUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = safeUrl;
        info.appendChild(link);
      }

      const actions = document.createElement('div');
      actions.className = 'applied-actions';

      const currentStatus = item.status || 'Applied';
      const statusWrap = document.createElement('div');
      statusWrap.className = 'applied-status-wrap';

      const statusBtn = document.createElement('button');
      statusBtn.type = 'button';
      statusBtn.className = 'status-pill-btn';
      statusBtn.setAttribute('data-status', currentStatus);
      statusBtn.setAttribute('aria-haspopup', 'listbox');
      statusBtn.setAttribute('aria-expanded', 'false');
      statusBtn.setAttribute('aria-label', `Status for ${item.company}`);

      const statusLabel = document.createElement('span');
      statusLabel.textContent = currentStatus;
      const chevron = createSvgFromSpecs(['<path d="m6 9 6 6 6-6"/>'], 'select-chevron');
      statusBtn.append(statusLabel, chevron);

      const statusMenu = document.createElement('div');
      statusMenu.className = 'more-menu applied-status-menu hidden';
      statusMenu.setAttribute('role', 'listbox');

      Storage.APPLICATION_STATUSES.forEach((st) => {
        const optBtn = document.createElement('button');
        optBtn.type = 'button';
        optBtn.role = 'option';
        const isCurrent = st === currentStatus;
        optBtn.className = `more-menu-item profile-menu-item${isCurrent ? ' active' : ''}`;
        optBtn.setAttribute('aria-selected', String(isCurrent));

        const check = document.createElement('span');
        check.className = 'profile-menu-check';
        check.textContent = '✓';

        const stName = document.createElement('span');
        stName.textContent = st;

        optBtn.append(check, stName);
        optBtn.addEventListener('click', async () => {
          item.status = st;
          closeAllAppliedStatusMenus();
          state.appliedLog = await Storage.saveAppliedLog(state.appliedLog);
          renderAppliedLog();
          showToast(`Status: ${st}`);
        });
        statusMenu.appendChild(optBtn);
      });

      statusBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        closeAllAppliedStatusMenus(statusWrap);
        const willOpen = statusMenu.classList.contains('hidden');
        statusMenu.classList.toggle('hidden', !willOpen);
        statusWrap.classList.toggle('open', willOpen);
        statusBtn.setAttribute('aria-expanded', String(willOpen));
      });

      statusWrap.append(statusBtn, statusMenu);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger btn-icon-sm';
      delBtn.title = `Remove ${item.company}`;
      delBtn.setAttribute('aria-label', `Remove ${item.company}`);
      delBtn.appendChild(
        createSvgFromSpecs(
          [
            '<path d="M3 6h18"/>',
            '<path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>',
            '<path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>'
          ],
          'icon-svg'
        )
      );
      delBtn.addEventListener('click', async () => {
        state.appliedLog.splice(idx, 1);
        state.appliedLog = await Storage.saveAppliedLog(state.appliedLog);
        renderAppliedLog();
      });

      actions.append(statusWrap, delBtn);
      card.append(info, actions);
      els.appliedList.appendChild(card);
    });
  }

  async function logApplicationEntry(company, role, url) {
    const cleanCompany = String(company || '').trim();
    if (!cleanCompany) {
      showToast('Enter a Company name first', true);
      return;
    }
    const active = getActiveProfileEntry();
    const entry = {
      id: uniqueId('app'),
      company: cleanCompany,
      role: String(role || '').trim(),
      url: safeHttpUrl(url),
      profileName: active ? active.name : 'Default',
      status: 'Applied',
      appliedAt: new Date().toISOString()
    };
    state.appliedLog.unshift(entry);
    state.appliedLog = await Storage.saveAppliedLog(state.appliedLog);
    renderAppliedLog();
    showToast(`Logged ${cleanCompany}`);
  }

  function renderJdAnalysis() {
    if (!AiHelpers || !els.jdInput || !els.jdResult) return;
    const jdText = els.jdInput.value.trim();
    if (!jdText) {
      els.jdResult.classList.add('hidden');
      els.jdResult.replaceChildren();
      return;
    }
    const res = AiHelpers.analyzeJobDescription(jdText, state.profile);
    els.jdResult.replaceChildren();
    els.jdResult.classList.remove('hidden');

    const score = document.createElement('div');
    score.className = 'jd-score-line';
    if (res.jdKeywords.length === 0) {
      score.textContent = 'No technical keywords detected in pasted text.';
      els.jdResult.appendChild(score);
      return;
    }

    score.textContent = `${res.matchPercent}% match (${res.matched.length}/${res.jdKeywords.length} detected keywords)`;
    els.jdResult.appendChild(score);

    const tags = document.createElement('div');
    tags.className = 'jd-tags';
    res.matched.forEach((kw) => {
      const span = document.createElement('span');
      span.className = 'jd-tag matched';
      span.textContent = `✓ ${kw}`;
      tags.appendChild(span);
    });
    res.missing.forEach((kw) => {
      const span = document.createElement('span');
      span.className = 'jd-tag missing';
      span.textContent = `+ ${kw}`;
      tags.appendChild(span);
    });
    els.jdResult.appendChild(tags);
  }

  async function getScriptableActiveTab(actionName) {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.tabs.query) {
      showToast(`Load CopyDeck as a Chrome extension to use ${actionName}`, true);
      return null;
    }
    if (!chrome.scripting || !chrome.scripting.executeScript) {
      showToast(`Reload CopyDeck in chrome://extensions to enable ${actionName}`, true);
      return null;
    }
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs && tabs[0];
    if (!tab || !tab.id) {
      showToast('No active browser tab found', true);
      return null;
    }
    if (tab.url && /^(?:chrome|chrome-extension|edge|about):/i.test(tab.url)) {
      showToast('Switch to a form webpage tab, then click the CopyDeck icon', true);
      return null;
    }
    return tab;
  }

  async function scanActivePageJd() {
    const tab = await getScriptableActiveTab('Scan Page JD');
    if (!tab) return;
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => (document.body ? document.body.innerText.slice(0, 20000) : '')
      });
      const text = results && results[0] && results[0].result ? results[0].result : '';
      if (!text.trim()) {
        showToast('No readable text found on page', true);
        return;
      }
      els.jdInput.value = text.trim();
      renderJdAnalysis();
      showToast('Scanned page for JD keywords');
    } catch {
      showToast('Cannot scan this page (restricted URL)', true);
    }
  }

  async function handleFillCurrentPage() {
    if (!Autofill) return;
    const tab = await getScriptableActiveTab('Fill');
    if (!tab) return;
    try {
      const values = Autofill.buildAutofillValues(state.profile, getRenderContext());
      const rules = Autofill.getSerializableRules();
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: Autofill.runPageAutofillInTab,
        args: [values, rules]
      });
      const res = results && results[0] && results[0].result;
      const count = res && typeof res.filledCount === 'number' ? res.filledCount : 0;
      if (count > 0) {
        showToast(`Filled ${count} ${count === 1 ? 'field' : 'fields'}`);
      } else {
        showToast('No matching empty fields found on page');
      }
    } catch {
      showToast('Cannot autofill this page (restricted URL)', true);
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
    els.tabIndexBtn.addEventListener('click', () => {
      closeMoreMenu();
      closeProfileMenu();
      setMode('index');
    });
    els.tabEditBtn.addEventListener('click', () => {
      closeMoreMenu();
      closeProfileMenu();
      closeJsonEditor();
      setMode('edit');
    });
    els.tabAppliedBtn.addEventListener('click', () => {
      closeMoreMenu();
      closeProfileMenu();
      setMode('applied');
    });
    els.openFullBtn.addEventListener('click', openFullView);

    els.expandLayoutBtn.addEventListener('click', () => {
      const nextWide = !document.body.classList.contains('wide-view');
      applyWideView(nextWide);
      try {
        window.localStorage.setItem('copydeck_wide_view', nextWide ? '1' : '0');
      } catch {
        // ignore storage errors
      }
    });

    els.profileSelectBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      closeMoreMenu();
      const willOpen = els.profileMenu.classList.contains('hidden');
      els.profileMenu.classList.toggle('hidden', !willOpen);
      els.profileSelectBtn.setAttribute('aria-expanded', String(willOpen));
    });

    els.appDialogCancelBtn.addEventListener('click', () => {
      const isInput = !els.appDialogInput.classList.contains('hidden');
      resolveActiveDialog(isInput ? null : false);
    });

    els.appDialogConfirmBtn.addEventListener('click', () => {
      const isInput = !els.appDialogInput.classList.contains('hidden');
      resolveActiveDialog(isInput ? els.appDialogInput.value : true);
    });

    els.appDialogBackdrop.addEventListener('click', (ev) => {
      if (ev.target === els.appDialogBackdrop) {
        const isInput = !els.appDialogInput.classList.contains('hidden');
        resolveActiveDialog(isInput ? null : false);
      }
    });

    els.appDialogInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        els.appDialogConfirmBtn.click();
      }
    });

    $('newProfileBtn').addEventListener('click', async () => {
      const name = await openAppDialog({
        title: 'New Profile',
        message: 'Create a separate resume/persona (e.g. Backend, ML Engineer).',
        showInput: true,
        placeholder: 'Profile name',
        confirmLabel: 'Create'
      });
      if (!name || !name.trim()) return;
      const newId = uniqueId('prof');
      state.profilesStore.profiles.push({
        id: newId,
        name: name.trim(),
        data: Core.createEmptyProfile()
      });
      state.profilesStore.activeProfileId = newId;
      await Storage.saveProfilesStore(state.profilesStore);
      state.profile = getActiveProfileEntry().data;
      renderProfileSelect();
      renderAllEditors();
      renderIndex();
      showToast(`Created "${name.trim()}"`);
    });

    $('duplicateProfileBtn').addEventListener('click', async () => {
      const active = getActiveProfileEntry();
      const suggested = `${active.name} Copy`;
      const name = await openAppDialog({
        title: 'Duplicate Profile',
        message: `Create a copy of "${active.name}".`,
        showInput: true,
        defaultValue: suggested,
        confirmLabel: 'Duplicate'
      });
      if (!name || !name.trim()) return;
      const newId = uniqueId('prof');
      state.profilesStore.profiles.push({
        id: newId,
        name: name.trim(),
        data: Core.normalizeProfile(JSON.parse(JSON.stringify(state.profile)))
      });
      state.profilesStore.activeProfileId = newId;
      await Storage.saveProfilesStore(state.profilesStore);
      state.profile = getActiveProfileEntry().data;
      renderProfileSelect();
      renderAllEditors();
      renderIndex();
      showToast(`Duplicated "${name.trim()}"`);
    });

    $('renameProfileBtn').addEventListener('click', async () => {
      const active = getActiveProfileEntry();
      const name = await openAppDialog({
        title: 'Rename Profile',
        showInput: true,
        defaultValue: active.name,
        confirmLabel: 'Save'
      });
      if (!name || !name.trim()) return;
      active.name = name.trim();
      await Storage.saveProfilesStore(state.profilesStore);
      renderProfileSelect();
      showToast(`Renamed to "${active.name}"`);
    });

    $('deleteProfileBtn').addEventListener('click', async () => {
      const active = getActiveProfileEntry();
      if (isDefaultProfile(active)) {
        showToast('Default profile cannot be deleted', true);
        return;
      }
      if (state.profilesStore.profiles.length <= 1) {
        showToast('Keep at least one profile', true);
        return;
      }
      const ok = await openAppDialog({
        title: 'Delete Profile',
        message: `Delete "${active.name}"? This cannot be undone.`,
        confirmLabel: 'Delete',
        danger: true
      });
      if (!ok) return;
      state.profilesStore.profiles = state.profilesStore.profiles.filter(
        (p) => p.id !== active.id
      );
      state.profilesStore.activeProfileId = state.profilesStore.profiles[0].id;
      await Storage.saveProfilesStore(state.profilesStore);
      state.profile = getActiveProfileEntry().data;
      renderProfileSelect();
      renderAllEditors();
      renderIndex();
      showToast(`Deleted "${active.name}"`);
    });

    els.fillPageBtn.addEventListener('click', handleFillCurrentPage);

    els.aiToggleBtn.addEventListener('click', () => {
      setAiOpen(!state.aiOpen);
    });

    $('copyAiContextBtn').addEventListener('click', async () => {
      if (!AiHelpers) return;
      const pack = AiHelpers.buildAiContextPack(state.profile, getRenderContext());
      await copyText(pack, 'ai.context.pack', 'AI Context Pack');
      setAiOpen(false);
    });

    $('scanPageJdBtn').addEventListener('click', scanActivePageJd);
    els.jdInput.addEventListener('input', renderJdAnalysis);

    $('toggleResumeParserBtn').addEventListener('click', () => {
      els.resumeParserBox.classList.toggle('hidden');
      if (!els.resumeParserBox.classList.contains('hidden')) {
        els.resumeTextInput.focus();
      }
    });

    $('parseResumeBtn').addEventListener('click', async () => {
      if (!AiHelpers) return;
      const raw = els.resumeTextInput.value.trim();
      if (!raw) {
        showToast('Paste resume text first', true);
        return;
      }
      const parsed = AiHelpers.parseResumeTextToProfile(raw);
      state.profile = AiHelpers.mergeParsedIntoProfile(state.profile, parsed);
      await persistProfileNow();
      renderAllEditors();
      renderIndex();
      els.resumeTextInput.value = '';
      els.resumeParserBox.classList.add('hidden');
      showToast('Parsed & filled empty profile fields');
    });

    $('uploadResumeBtn').addEventListener('click', () => $('resumeFileInput').click());
    $('backupUploadResumeBtn').addEventListener('click', () => $('resumeFileInput').click());

    $('resumeFileInput').addEventListener('change', async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file || !ResumeParser || !AiHelpers) return;
      try {
        showToast('Parsing resume...');
        const extractedText = await ResumeParser.extractResumeTextFromFile(file);
        if (els.resumeTextInput) {
          els.resumeTextInput.value = extractedText;
        }
        const parsed = AiHelpers.parseResumeTextToProfile(extractedText);
        state.profile = AiHelpers.mergeParsedIntoProfile(state.profile, parsed);
        await persistProfileNow();
        renderAllEditors();
        renderIndex();
        const total = Core.buildUniversalIndex(state.profile, getRenderContext()).length;
        showToast(`Resume parsed (${total} items indexed)`);
      } catch (err) {
        showToast(err && err.message ? err.message : 'Could not parse resume file', true);
      } finally {
        ev.target.value = '';
      }
    });

    els.dateFormatSelect.addEventListener('change', async () => {
      state.dateFormat = await Storage.saveDateFormat(els.dateFormatSelect.value);
      updateContextIndicator();
      renderIndex();
      showToast(`Date format: ${state.dateFormat}`);
    });

    $('quickLogAppliedBtn').addEventListener('click', async () => {
      let currentUrl = '';
      if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.query) {
        try {
          const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
          if (tabs && tabs[0] && tabs[0].url) currentUrl = tabs[0].url;
        } catch {
          // ignore
        }
      }
      await logApplicationEntry(state.context.company, state.context.role, currentUrl);
      if (String(state.context.company || '').trim()) {
        setContextOpen(false);
      }
    });

    $('appliedAddForm').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const compEl = $('appliedCompanyInput');
      const roleEl = $('appliedRoleInput');
      const urlEl = $('appliedUrlInput');
      await logApplicationEntry(compEl.value, roleEl.value, urlEl.value);
      compEl.value = '';
      roleEl.value = '';
      urlEl.value = '';
    });

    $('exportAppliedCsvBtn').addEventListener('click', () => {
      const csv = Storage.serializeAppliedLogToCsv(state.appliedLog);
      downloadTextFile(
        csv,
        `copydeck-applied-${new Date().toISOString().slice(0, 10)}.csv`,
        'text/csv;charset=utf-8'
      );
      showToast('Exported applied log CSV');
    });

    const enableHorizontalWheel = (el) => {
      if (!el) return;
      el.addEventListener(
        'wheel',
        (ev) => {
          if (el.scrollWidth <= el.clientWidth) return;
          if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
            el.scrollLeft += ev.deltaY;
            ev.preventDefault();
          }
        },
        { passive: false }
      );
    };

    enableHorizontalWheel(els.categoryChips);
    enableHorizontalWheel($('sectionJumps'));

    document.querySelectorAll('#sectionJumps .jump-link').forEach((link) => {
      link.addEventListener('click', (ev) => {
        ev.preventDefault();
        closeJsonEditor();
        const sectionId = link.getAttribute('data-section');
        const target = sectionId ? $(sectionId) : null;
        if (!target) return;
        setActiveSectionNav(sectionId);
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    els.editMoreBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const willOpen = els.editMoreMenu.classList.contains('hidden');
      els.editMoreMenu.classList.toggle('hidden', !willOpen);
      els.editMoreBtn.setAttribute('aria-expanded', String(willOpen));
    });

    document.addEventListener('click', (ev) => {
      if (els.editMoreWrap && !els.editMoreWrap.contains(ev.target)) {
        closeMoreMenu();
      }
      if (els.profileMenuWrap && !els.profileMenuWrap.contains(ev.target)) {
        closeProfileMenu();
      }
      if (!ev.target || !ev.target.closest || !ev.target.closest('.applied-status-wrap')) {
        closeAllAppliedStatusMenus();
      }
      if (
        state.aiOpen &&
        els.aiPanel &&
        !els.aiPanel.contains(ev.target) &&
        !els.aiToggleBtn.contains(ev.target)
      ) {
        setAiOpen(false);
      }
      if (
        state.contextOpen &&
        els.contextBar &&
        !els.contextBar.contains(ev.target) &&
        !els.contextToggleBtn.contains(ev.target)
      ) {
        setContextOpen(false);
      }
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (els.appDialogBackdrop && !els.appDialogBackdrop.classList.contains('hidden')) {
          const isInput = !els.appDialogInput.classList.contains('hidden');
          resolveActiveDialog(isInput ? null : false);
          return;
        }
        closeMoreMenu();
        closeProfileMenu();
        closeAllAppliedStatusMenus();
        setAiOpen(false);
        setContextOpen(false);
      }
    });

    $('moreEditJsonBtn').addEventListener('click', () => openJsonEditor({ empty: false }));
    $('morePasteJsonBtn').addEventListener('click', () => openJsonEditor({ empty: true }));
    $('moreCopyJsonBtn').addEventListener('click', () => {
      closeMoreMenu();
      copyRawWithToast(Storage.serializeExport(state.profile), 'Copied profile JSON');
    });
    $('moreCopyTemplateJsonBtn').addEventListener('click', () => {
      closeMoreMenu();
      copyRawWithToast(Storage.serializeTemplateJson(), 'Copied empty JSON template');
    });

    els.profileForm.addEventListener('scroll', updateScrollspy, { passive: true });
    window.addEventListener('scroll', updateScrollspy, { passive: true });
    window.addEventListener('resize', syncSearchPlacement, { passive: true });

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
      renderIndexList();
    });

    els.clearSearchBtn.addEventListener('click', () => {
      state.searchQuery = '';
      els.searchInput.value = '';
      els.clearSearchBtn.classList.add('hidden');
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

    els.emptyGoEditBtn.addEventListener('click', () => {
      closeJsonEditor();
      setMode('edit');
    });
    els.emptyUploadResumeBtn.addEventListener('click', () => $('resumeFileInput').click());
    els.emptyPasteJsonBtn.addEventListener('click', () => openJsonEditor({ empty: true }));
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
        description: '',
        extraFields: []
      });
      renderExperiencesEditor();
      scheduleProfileSave();
    });

    $('addProjectBtn').addEventListener('click', () => {
      state.profile.projects.push({
        id: uniqueId('proj'),
        name: '',
        techStack: '',
        liveUrl: '',
        repoUrl: '',
        description: '',
        extraFields: []
      });
      renderProjectsEditor();
      scheduleProfileSave();
    });

    $('addOssBtn').addEventListener('click', () => {
      state.profile.openSource.push({
        id: uniqueId('oss'),
        project: '',
        role: '',
        url: '',
        description: '',
        extraFields: []
      });
      renderOssEditor();
      scheduleProfileSave();
    });

    $('addCertificationBtn').addEventListener('click', () => {
      state.profile.certifications.push({
        id: uniqueId('cert'),
        name: '',
        issuer: '',
        issueDate: '',
        credentialId: '',
        credentialUrl: '',
        extraFields: []
      });
      renderCertificationsEditor();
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
        'copydeck-template.json',
        'application/json'
      );
      showToast('Downloaded empty JSON template');
    });

    $('templateCsvBtn').addEventListener('click', () => {
      downloadTextFile(
        Storage.serializeProfileToCsv(null, { isTemplate: true }),
        'copydeck-template.csv',
        'text/csv;charset=utf-8'
      );
      showToast('Downloaded empty Excel/CSV template');
    });

    $('exportJsonBtn').addEventListener('click', () => {
      downloadTextFile(
        Storage.serializeExport(state.profile),
        `copydeck-backup-${new Date().toISOString().slice(0, 10)}.json`,
        'application/json'
      );
      showToast('Exported JSON backup');
    });

    $('exportEncryptedBtn').addEventListener('click', async () => {
      const passInput = $('backupPassphrase');
      let passphrase = passInput ? passInput.value : '';
      if (!passphrase) {
        passphrase =
          (await openAppDialog({
            title: 'Encrypt Backup',
            message: 'Enter an encryption passphrase (minimum 4 characters).',
            showInput: true,
            inputType: 'password',
            placeholder: 'Passphrase',
            confirmLabel: 'Encrypt'
          })) || '';
      }
      if (!passphrase) return;
      try {
        const encrypted = await Storage.serializeEncryptedExport(state.profile, passphrase);
        downloadTextFile(
          encrypted,
          `copydeck-encrypted-${new Date().toISOString().slice(0, 10)}.json`,
          'application/json'
        );
        showToast('Exported encrypted JSON backup');
      } catch (err) {
        showToast(err && err.message ? err.message : 'Encryption failed', true);
      }
    });

    $('exportCsvBtn').addEventListener('click', () => {
      downloadTextFile(
        Storage.serializeProfileToCsv(state.profile),
        `copydeck-backup-${new Date().toISOString().slice(0, 10)}.csv`,
        'text/csv;charset=utf-8'
      );
      showToast('Exported Excel/CSV backup');
    });

    $('copyJsonBtn').addEventListener('click', () => {
      copyRawWithToast(Storage.serializeExport(state.profile), 'Copied profile JSON');
    });

    $('copyTemplateJsonBtn').addEventListener('click', () => {
      copyRawWithToast(Storage.serializeTemplateJson(), 'Copied empty JSON template');
    });

    $('backupPasteJsonBtn').addEventListener('click', () => openJsonEditor({ empty: true }));
    $('backupEditJsonBtn').addEventListener('click', () => openJsonEditor({ empty: false }));

    $('closeJsonEditorBtn').addEventListener('click', closeJsonEditor);

    els.jsonEditorInput.addEventListener('input', () => setJsonEditorError(''));

    $('jsonCopyBtn').addEventListener('click', () => {
      const content = els.jsonEditorInput.value.trim()
        ? els.jsonEditorInput.value
        : Storage.serializeExport(state.profile);
      copyRawWithToast(content, 'Copied JSON');
    });

    $('jsonCopyTemplateBtn').addEventListener('click', () => {
      copyRawWithToast(Storage.serializeTemplateJson(), 'Copied empty JSON template');
    });

    $('jsonLoadCurrentBtn').addEventListener('click', () => {
      els.jsonEditorInput.value = Storage.serializeExport(state.profile);
      setJsonEditorError('');
      showToast('Loaded current profile JSON');
    });

    $('jsonPasteClipboardBtn').addEventListener('click', async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.readText) {
          const clipText = await navigator.clipboard.readText();
          if (!clipText.trim()) {
            showToast('Clipboard is empty', true);
            return;
          }
          els.jsonEditorInput.value = clipText;
          setJsonEditorError('');
          showToast('Pasted JSON from clipboard');
          return;
        }
      } catch {
        // Fallback below if browser blocks clipboard read
      }
      els.jsonEditorInput.focus();
      showToast('Press Ctrl+V / Cmd+V in the box to paste', true);
    });

    $('jsonFormatBtn').addEventListener('click', () => {
      const raw = els.jsonEditorInput.value.trim();
      if (!raw) {
        setJsonEditorError('Nothing to format yet — paste or load JSON first.');
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        els.jsonEditorInput.value = JSON.stringify(parsed, null, 2);
        setJsonEditorError('');
        showToast('Formatted JSON');
      } catch (err) {
        setJsonEditorError(`Invalid JSON syntax: ${err && err.message ? err.message : 'Unable to parse'}`);
      }
    });

    $('jsonClearBtn').addEventListener('click', () => {
      els.jsonEditorInput.value = '';
      setJsonEditorError('');
      els.jsonEditorInput.focus();
    });

    els.jsonApplyBtn.addEventListener('click', async () => {
      const raw = els.jsonEditorInput.value.trim();
      if (!raw) {
        setJsonEditorError('Paste or enter JSON data before importing.');
        showToast('Paste JSON first', true);
        return;
      }
      try {
        JSON.parse(raw);
      } catch (err) {
        const msg = `Invalid JSON syntax: ${err && err.message ? err.message : 'Check commas and quotes.'}`;
        setJsonEditorError(msg);
        showToast('Invalid JSON syntax', true);
        return;
      }
      try {
        await importProfileText(raw);
        closeJsonEditor();
        showToast('Imported JSON data successfully');
      } catch (err) {
        const msg = err && err.message ? err.message : 'Could not import JSON';
        setJsonEditorError(msg);
        showToast(msg, true);
      }
    });

    $('importJsonInput').addEventListener('change', async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      try {
        if (file.size > Storage.MAX_IMPORT_BYTES) {
          throw new Error('File exceeds 2 MB limit.');
        }
        const text = await file.text();
        await importProfileText(text, file.name);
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
      const ok = await openAppDialog({
        title: 'Clear Profile Data',
        message: 'Clear all fields in this CopyDeck profile? Export a backup first if needed.',
        confirmLabel: 'Clear All',
        danger: true
      });
      if (!ok) {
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
      if (els.appDialogBackdrop && !els.appDialogBackdrop.classList.contains('hidden')) return;
      if (state.activeMode !== 'index') return;

      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      const isInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

      if (ev.key === '/' && !isInput) {
        ev.preventDefault();
        els.searchInput.focus();
        return;
      }

      if (!isInput && !ev.metaKey && !ev.ctrlKey && !ev.altKey && /^[1-9]$/.test(ev.key)) {
        const { filtered } = getFilteredEntries();
        const targetEntry = filtered[Number(ev.key) - 1];
        if (targetEntry) {
          ev.preventDefault();
          state.focusedIndex = Number(ev.key) - 1;
          copyText(targetEntry.value, targetEntry.id, targetEntry.title || targetEntry.label);
        }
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

  function applyWideView(enabled) {
    const active = Boolean(enabled) && document.body.classList.contains('full-mode');
    document.body.classList.toggle('wide-view', active);
    if (els.expandLayoutBtn) {
      els.expandLayoutBtn.classList.toggle('active', active);
      els.expandLayoutBtn.setAttribute('aria-pressed', String(active));
      els.expandLayoutBtn.title = active
        ? 'Return to single-column layout'
        : 'Expand to full-page grid view';
    }
    syncSearchPlacement();
  }

  async function init() {
    cacheElements();
    const params = new URLSearchParams(window.location.search);
    if (params.get('full') === '1') {
      document.body.classList.add('full-mode');
      els.openFullBtn.classList.add('hidden');
      els.expandLayoutBtn.classList.remove('hidden');
      try {
        applyWideView(window.localStorage.getItem('copydeck_wide_view') === '1');
      } catch {
        // ignore storage errors
      }
    }

    const [profilesStore, context, theme, dateFormat, appliedLog] = await Promise.all([
      Storage.loadProfilesStore(),
      Storage.loadContext(),
      Storage.loadTheme(),
      Storage.loadDateFormat(),
      Storage.loadAppliedLog()
    ]);
    state.profilesStore = profilesStore;
    state.profile = getActiveProfileEntry().data;
    state.context = context;
    state.dateFormat = dateFormat;
    state.appliedLog = appliedLog;
    els.ctxCompany.value = context.company || '';
    els.ctxRole.value = context.role || '';
    els.dateFormatSelect.value = dateFormat;
    applyTheme(theme);
    setContextOpen(false);
    renderProfileSelect();

    renderAllEditors();
    renderAppliedLog();
    updateIndexCount();
    bindGlobalListeners();

    const requestedMode =
      params.get('mode') === 'edit' || params.get('mode') === 'applied'
        ? params.get('mode')
        : 'index';
    setMode(requestedMode);
    if (requestedMode === 'index') {
      els.searchInput.focus();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
