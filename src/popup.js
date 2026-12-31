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
    settings: Storage.normalizeSettings ? Storage.normalizeSettings({}) : {},
    contextOpen: false,
    aiOpen: false,
    activeMode: 'index',
    lastNonSettingsMode: 'index',
    activeSettingsTab: 'privacy',
    activeCategory: 'all',
    searchQuery: '',
    focusedIndex: -1,
    expandedIds: new Set(),
    collapsedIds: new Set(),
    expandedBlurGroups: new Set(),
    blurPickerOpen: false,
    contextMenuPickerOpen: false,
    activePromptVariants: { whyJoin: 'default', strengths: 'default' },
    cmdPaletteOpen: false,
    cmdSelectedIndex: 0,
    activeTabUrl: '',
    activeTabId: null,
    currentWindowId: null,
    copiedId: null,
    appliedFilterStatus: 'all',
    appliedSearchQuery: '',
    appliedViewMode: 'list',
    collapsedEditSections: new Set(),
    saveTimer: null,
    profileDirty: false,
    saveInFlightPromise: null,
    contextSaveTimer: null,
    contextDirty: false,
    lastSyncedUpdatedAt: '',
    lastSyncedProfileNamesSig: '',
    toastTimer: null,
    clipboardClearTimer: null,
    autoLockTimer: null,
    appLockEnabled: false,
    lastCopiedText: ''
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
    els.privacyBlurBtn = $('privacyBlurBtn');
    els.lockAppBtn = $('lockAppBtn');
    els.themeToggleBtn = $('themeToggleBtn');
    els.openFullBtn = $('openFullBtn');
    els.expandLayoutBtn = $('expandLayoutBtn');
    els.openSidePanelBtn = $('openSidePanelBtn');
    els.openHelpBtn = $('openHelpBtn');
    els.openSettingsBtn = $('openSettingsBtn');
    els.topbarActions = $('topbarActions');
    els.topbarOverflowWrap = $('topbarOverflowWrap');
    els.topbarOverflowBtn = $('topbarOverflowBtn');
    els.topbarOverflowMenu = $('topbarOverflowMenu');
    els.whatsNewBanner = $('whatsNewBanner');
    els.whatsNewText = $('whatsNewText');
    els.whatsNewLearnBtn = $('whatsNewLearnBtn');
    els.whatsNewDismissBtn = $('whatsNewDismissBtn');
    els.autofillReportBanner = $('autofillReportBanner');
    els.autofillReportText = $('autofillReportText');
    els.autofillReportCloseBtn = $('autofillReportCloseBtn');
    els.autofillUnmatchedChips = $('autofillUnmatchedChips');
    els.topbar = document.querySelector('.topbar');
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
    els.editSearchEmptyState = $('editSearchEmptyState');
    els.editEmptySubtitle = $('editEmptySubtitle');
    els.editClearSearchBtn = $('editClearSearchBtn');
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
    els.appliedStatsRow = $('appliedStatsRow');
    els.appliedList = $('appliedList');
    els.appliedEmptyState = $('appliedEmptyState');
    els.appliedExtractBtn = $('appliedExtractBtn');
    els.appliedFollowUpInput = $('appliedFollowUpInput');
    els.appliedDuplicateBanner = $('appliedDuplicateBanner');
    els.cmdPaletteBtn = $('cmdPaletteBtn');
    els.detectJobBtn = $('detectJobBtn');
    els.duplicateWarningBanner = $('duplicateWarningBanner');
    els.whyJoinCounter = $('whyJoinCounter');
    els.strengthsCounter = $('strengthsCounter');
    els.addVariantBtn = $('addVariantBtn');
    els.addCoverLetterStarterBtn = $('addCoverLetterStarterBtn');
    els.promptVariantsList = $('promptVariantsList');
    els.exportPublicJsonBtn = $('exportPublicJsonBtn');
    els.clearClipboardNowBtn = $('clearClipboardNowBtn');
    els.toggleContextMenuPickerBtn = $('toggleContextMenuPickerBtn');
    els.contextMenuSummaryPill = $('contextMenuSummaryPill');
    els.contextMenuPickerBody = $('contextMenuPickerBody');
    els.contextMenuChips = $('contextMenuChips');
    els.set_autoSwitchProfileByDomain = $('set_autoSwitchProfileByDomain');
    els.autofillMappingsList = $('autofillMappingsList');
    els.addAutofillMappingBtn = $('addAutofillMappingBtn');
    els.domainProfileRulesList = $('domainProfileRulesList');
    els.addDomainRuleBtn = $('addDomainRuleBtn');
    els.cmdPaletteBackdrop = $('cmdPaletteBackdrop');
    els.cmdPaletteInput = $('cmdPaletteInput');
    els.cmdPaletteList = $('cmdPaletteList');
    els.toast = $('toast');
    els.toastText = $('toastText');
    els.toastActionBtn = $('toastActionBtn');
    els.addOutreachBtn = $('addOutreachBtn');
    els.outreachMenuWrap = $('outreachMenuWrap');
    els.outreachMenu = $('outreachMenu');
    els.saveSnapshotBtn = $('saveSnapshotBtn');
    els.snapshotsList = $('snapshotsList');
    els.appliedViewToggleBtn = $('appliedViewToggleBtn');
    els.appliedSearchInput = $('appliedSearchInput');
    els.appliedFilterChips = $('appliedFilterChips');
    els.appliedKanbanBoard = $('appliedKanbanBoard');
    els.set_autofillCustomFields = $('set_autofillCustomFields');
    els.set_autofillPhoneDigits = $('set_autofillPhoneDigits');
    els.hiddenSectionsChips = $('hiddenSectionsChips');
    els.helpModalBackdrop = $('helpModalBackdrop');
    els.helpModalVersion = $('helpModalVersion');
    els.closeHelpModalBtn = $('closeHelpModalBtn');
    els.appDialogBackdrop = $('appDialogBackdrop');
    els.appDialog = $('appDialog');
    els.appDialogTitle = $('appDialogTitle');
    els.appDialogMessage = $('appDialogMessage');
    els.appDialogInputWrap = $('appDialogInputWrap');
    els.appDialogInput = $('appDialogInput');
    els.appDialogDatePickerBtn = $('appDialogDatePickerBtn');
    els.appDialogDatePicker = $('appDialogDatePicker');
    els.appDialogCancelBtn = $('appDialogCancelBtn');
    els.appDialogConfirmBtn = $('appDialogConfirmBtn');
    els.lockOverlay = $('lockOverlay');
    els.unlockVaultForm = $('unlockVaultForm');
    els.unlockPassInput = $('unlockPassInput');
    els.unlockError = $('unlockError');
    els.appLockStatusBadge = $('appLockStatusBadge');
    els.enableAppLockBtn = $('enableAppLockBtn');
    els.changeAppLockBtn = $('changeAppLockBtn');
    els.lockNowBtn = $('lockNowBtn');
    els.disableAppLockBtn = $('disableAppLockBtn');
    els.settingsView = $('settingsView');
    els.settingsNav = $('settingsNav');
    els.closeSettingsBtn = $('closeSettingsBtn');
    els.settingsLockBadge = $('settingsLockBadge');
    els.settingsEnableLockBtn = $('settingsEnableLockBtn');
    els.settingsChangeLockBtn = $('settingsChangeLockBtn');
    els.settingsLockNowBtn = $('settingsLockNowBtn');
    els.settingsDisableLockBtn = $('settingsDisableLockBtn');
    els.settingsPrivacyKeyBtn = $('settingsPrivacyKeyBtn');
    els.settingsClearPrivacyKeyBtn = $('settingsClearPrivacyKeyBtn');
    els.set_privacyBlur = $('set_privacyBlur');
    els.toggleBlurPickerBtn = $('toggleBlurPickerBtn');
    els.blurSummaryPill = $('blurSummaryPill');
    els.blurPickerBody = $('blurPickerBody');
    els.privacyBlurChips = $('privacyBlurChips');
    els.blurSelectAllBtn = $('blurSelectAllBtn');
    els.blurDefaultsBtn = $('blurDefaultsBtn');
    els.blurSelectNoneBtn = $('blurSelectNoneBtn');
    els.set_blockBlurredCopy = $('set_blockBlurredCopy');
    els.set_blurOnOpen = $('set_blurOnOpen');
    els.set_autoLockTimeoutMin = $('set_autoLockTimeoutMin');
    els.set_copyToastMode = $('set_copyToastMode');
    els.set_autoClearClipboardSec = $('set_autoClearClipboardSec');
    els.set_skipSensitiveAutofill = $('set_skipSensitiveAutofill');
    els.set_enableContextMenu = $('set_enableContextMenu');
    els.set_theme = $('set_theme');
    els.set_defaultView = $('set_defaultView');
    els.set_defaultCategory = $('set_defaultCategory');
    els.set_dateFormat = $('set_dateFormat');
    els.set_uiScale = $('set_uiScale');
    els.set_compactDensity = $('set_compactDensity');
    els.set_showShortcutBadges = $('set_showShortcutBadges');
    els.set_showCategoryBar = $('set_showCategoryBar');
    els.set_openContextOnStart = $('set_openContextOnStart');
    els.set_expandMultilineByDefault = $('set_expandMultilineByDefault');
    els.set_hideEmptyFields = $('set_hideEmptyFields');
    els.set_wideView = $('set_wideView');
    els.set_trimCopiedText = $('set_trimCopiedText');
    els.set_singleLineCopy = $('set_singleLineCopy');
    els.set_enableNumberShortcuts = $('set_enableNumberShortcuts');
    els.set_autofillPrompts = $('set_autofillPrompts');
    els.set_autofillOverwrite = $('set_autofillOverwrite');
    els.set_confirmOverwriteFill = $('set_confirmOverwriteFill');
    els.set_closePopupAfterFill = $('set_closePopupAfterFill');
    els.set_autoLogOnFill = $('set_autoLogOnFill');
    els.set_respectBlurOnAutofill = $('set_respectBlurOnAutofill');
    els.set_skipExperienceAutofill = $('set_skipExperienceAutofill');
    els.set_autoSwitchProfileByDomain = $('set_autoSwitchProfileByDomain');
    els.set_formSuggestMode = $('set_formSuggestMode');
    els.set_suggestBanner = $('set_suggestBanner');
    els.set_suggestInlineChip = $('set_suggestInlineChip');
    els.allowedSuggestRow = $('allowedSuggestRow');
    els.grantCurrentSiteBtn = $('grantCurrentSiteBtn');
    els.addSuggestDomainInput = $('addSuggestDomainInput');
    els.addSuggestDomainBtn = $('addSuggestDomainBtn');
    els.atsPresetChips = $('atsPresetChips');
    els.allowedSuggestList = $('allowedSuggestList');
    els.ignoredSuggestRow = $('ignoredSuggestRow');
    els.ignoredSuggestList = $('ignoredSuggestList');
    els.resetSettingsBtn = $('resetSettingsBtn');
  }

  function showToast(message, optsOrIsError) {
    const opts =
      typeof optsOrIsError === 'object' && optsOrIsError !== null
        ? optsOrIsError
        : { isError: Boolean(optsOrIsError) };
    if (els.toastText) {
      els.toastText.textContent = message;
    } else {
      els.toast.textContent = message;
    }
    els.toast.classList.toggle('error', Boolean(opts.isError));
    if (els.toastActionBtn) {
      if (opts.actionLabel && typeof opts.onAction === 'function') {
        els.toastActionBtn.textContent = opts.actionLabel;
        els.toastActionBtn.classList.remove('hidden');
        els.toastActionBtn.onclick = () => {
          els.toast.classList.remove('show');
          clearTimeout(state.toastTimer);
          opts.onAction();
        };
      } else {
        els.toastActionBtn.classList.add('hidden');
        els.toastActionBtn.onclick = null;
      }
    }
    els.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.classList.remove('show');
    }, opts.durationMs || (opts.actionLabel ? 5000 : 1700));
  }

  function removeItemWithUndo(listArray, idx, label, onRender, persistFn) {
    if (!Array.isArray(listArray) || idx < 0 || idx >= listArray.length) return;
    const [removed] = listArray.splice(idx, 1);
    onRender();
    const persist = persistFn || scheduleProfileSave;
    persist();
    showToast(`Removed ${label}`, {
      actionLabel: 'Undo',
      durationMs: 5000,
      onAction: () => {
        listArray.splice(Math.min(idx, listArray.length), 0, removed);
        onRender();
        persist();
      }
    });
  }

  function scheduleClipboardAutoClear(copiedText) {
    clearTimeout(state.clipboardClearTimer);
    const sec = Number(state.settings && state.settings.autoClearClipboardSec) || 0;
    if (!sec || !copiedText) return;
    state.lastCopiedText = copiedText;
    state.clipboardClearTimer = setTimeout(async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.readText) {
          const current = await navigator.clipboard.readText();
          if (current !== state.lastCopiedText) return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText('');
        }
        state.lastCopiedText = '';
      } catch {
        // Ignore if clipboard read/write is unavailable in backgrounded popup
      }
    }, sec * 1000);
  }

  async function writeClipboardText(text) {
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
    scheduleClipboardAutoClear(text);
  }

  function getEffectiveCopyToastMode() {
    const s = state.settings || {};
    if (s.copyToastMode === 'off' || s.copyToastMode === 'generic' || s.copyToastMode === 'full') {
      return s.copyToastMode;
    }
    return s.redactCopyToasts ? 'generic' : 'full';
  }

  async function copyRawWithToast(text, successMessage) {
    try {
      await writeClipboardText(text);
      const toastMode = getEffectiveCopyToastMode();
      if (toastMode !== 'off') {
        showToast(toastMode === 'generic' ? 'Copied to clipboard' : successMessage);
      }
    } catch {
      showToast('Failed to copy to clipboard', true);
    }
  }

  async function copyText(text, entryId, label, options) {
    const opts = options || {};
    const s = state.settings || {};
    if (opts.sensitive && s.privacyBlur && s.blockBlurredCopy) {
      await promptTurnOffPrivacyBlur(
        'Privacy Blur is ON and "Block Copying Blurred Fields" is enabled. Enter your Privacy Key to turn off blur and copy.'
      );
      return;
    }
    let payload = String(text || '');
    if (s.singleLineCopy) {
      payload = payload.replace(/\s*\r?\n+\s*/g, ' ');
    }
    if (s.trimCopiedText !== false) {
      payload = payload.trim();
    }
    try {
      await writeClipboardText(payload);
      state.copiedId = entryId;
      renderIndexList();
      const toastMode = getEffectiveCopyToastMode();
      if (toastMode !== 'off') {
        showToast(toastMode === 'generic' ? 'Copied to clipboard' : `Copied "${label}"`);
      }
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
    syncTopbarOverflow();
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
    await flushProfileSave();
    state.profilesStore.activeProfileId = profileId;
    const savedStore = await Storage.saveProfilesStore(state.profilesStore);
    state.profilesStore = savedStore;
    const active = getActiveProfileEntry();
    state.profile = active.data;
    recordSyncedStoreState(state.profilesStore);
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
    syncTopbarOverflow();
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

  function collectElementSearchText(el, excludeNestedSubcards) {
    if (!el) return '';
    const parts = [];
    const textEls = el.querySelectorAll('h2, .section-hint, .subcard-title, label, .security-lock-title, .btn');
    textEls.forEach((node) => {
      if (excludeNestedSubcards && node.closest('.subcard') && node.closest('.subcard') !== el) {
        return;
      }
      const txt = (node.textContent || '').trim();
      if (txt) parts.push(txt);
    });
    const inputEls = el.querySelectorAll('input, textarea');
    inputEls.forEach((inp) => {
      if (excludeNestedSubcards && inp.closest('.subcard') && inp.closest('.subcard') !== el) {
        return;
      }
      if (inp.value) parts.push(inp.value);
      if (inp.placeholder) parts.push(inp.placeholder);
    });
    return parts.join(' ').toLowerCase();
  }

  function matchesEditTokens(textLower, tokens) {
    return tokens.every((tok) => Core.tokenMatchesText(tok, textLower));
  }

  function filterEditView() {
    if (!els.profileForm) return;
    const rawQuery = (state.searchQuery || '').trim();
    const tokens = rawQuery ? rawQuery.toLowerCase().split(/\s+/).filter(Boolean) : [];

    els.profileForm.querySelectorAll('.edit-search-hidden').forEach((el) => {
      el.classList.remove('edit-search-hidden');
    });
    document.querySelectorAll('#sectionJumps .jump-link.is-dimmed').forEach((el) => {
      el.classList.remove('is-dimmed');
    });

    if (els.editSearchEmptyState) {
      els.editSearchEmptyState.classList.add('hidden');
    }

    if (tokens.length === 0) {
      updateScrollspy();
      return;
    }

    let visibleSectionCount = 0;
    const sections = els.profileForm.querySelectorAll(':scope > .form-section');
    sections.forEach((sec) => {
      const h2 = sec.querySelector(':scope > .section-header h2');
      const hint = sec.querySelector(':scope > .section-hint');
      const secHeaderText = `${h2 ? h2.textContent : ''} ${hint ? hint.textContent : ''}`.toLowerCase();
      const wholeSectionMatches = matchesEditTokens(secHeaderText, tokens);

      if (wholeSectionMatches) {
        visibleSectionCount += 1;
        return;
      }

      let hasVisibleChild = false;
      const children = Array.from(sec.children);
      for (const child of children) {
        if (child.classList.contains('section-header') || child.classList.contains('section-hint')) {
          continue;
        }
        if (child.classList.contains('field')) {
          const match = matchesEditTokens(collectElementSearchText(child, false), tokens);
          child.classList.toggle('edit-search-hidden', !match);
          if (match) hasVisibleChild = true;
        } else if (child.classList.contains('grid-2')) {
          const fields = Array.from(child.querySelectorAll(':scope > .field'));
          let gridVisible = 0;
          fields.forEach((f) => {
            const match = matchesEditTokens(collectElementSearchText(f, false), tokens);
            f.classList.toggle('edit-search-hidden', !match);
            if (match) gridVisible += 1;
          });
          child.classList.toggle('edit-search-hidden', gridVisible === 0);
          if (gridVisible > 0) hasVisibleChild = true;
        } else if (child.classList.contains('repeatable-list')) {
          const cards = Array.from(child.querySelectorAll(':scope > .subcard'));
          let cardsVisible = 0;
          cards.forEach((card) => {
            const nestedCards = Array.from(card.querySelectorAll(':scope > .repeatable-list > .subcard'));
            const cardOwnText = collectElementSearchText(card, nestedCards.length > 0);
            if (matchesEditTokens(cardOwnText, tokens)) {
              cardsVisible += 1;
            } else if (nestedCards.length > 0) {
              let nestedVisible = 0;
              nestedCards.forEach((nc) => {
                const match = matchesEditTokens(collectElementSearchText(nc, false), tokens);
                nc.classList.toggle('edit-search-hidden', !match);
                if (match) nestedVisible += 1;
              });
              card.classList.toggle('edit-search-hidden', nestedVisible === 0);
              if (nestedVisible > 0) cardsVisible += 1;
            } else {
              card.classList.add('edit-search-hidden');
            }
          });
          child.classList.toggle('edit-search-hidden', cardsVisible === 0);
          if (cardsVisible > 0) hasVisibleChild = true;
        } else if (
          child.classList.contains('backup-actions') ||
          child.classList.contains('security-lock-card')
        ) {
          const match = matchesEditTokens(collectElementSearchText(child, false), tokens);
          child.classList.toggle('edit-search-hidden', !match);
          if (match) hasVisibleChild = true;
        }
      }

      if (!hasVisibleChild && sec.id === 'sec-profiles') {
        const profText = `${secHeaderText} ${(els.profileSelectLabel && els.profileSelectLabel.textContent) || ''}`.toLowerCase();
        hasVisibleChild = matchesEditTokens(profText, tokens);
      }

      sec.classList.toggle('edit-search-hidden', !hasVisibleChild);
      const jump = sec.id ? document.querySelector(`#sectionJumps .jump-link[data-section="${sec.id}"]`) : null;
      if (jump) jump.classList.toggle('is-dimmed', !hasVisibleChild);
      if (hasVisibleChild) {
        visibleSectionCount += 1;
      }
    });

    if (els.editSearchEmptyState) {
      els.editSearchEmptyState.classList.toggle('hidden', visibleSectionCount > 0);
      if (els.editEmptySubtitle) {
        els.editEmptySubtitle.textContent = `No edit fields matched "${rawQuery}".`;
      }
    }
    updateScrollspy();
  }

  function syncSearchPlacement() {
    if (!els.searchRow || !els.searchPanel || !els.topbarSearchSlot) return;
    const isFull = document.body.classList.contains('full-mode');
    const isSidePanel = document.body.classList.contains('sidepanel-mode');
    const isEdit = state.activeMode === 'edit';
    const isIndex = state.activeMode === 'index';
    const shouldMoveToHeader =
      (isFull || isSidePanel) && ((isIndex && window.innerWidth >= 860) || isEdit);
    const wasFocused = document.activeElement === els.searchInput;
    const targetParent = shouldMoveToHeader ? els.topbarSearchSlot : els.searchPanel;

    if (els.searchInput) {
      els.searchInput.placeholder = isEdit
        ? 'Search edit fields & sections (/)...'
        : 'Search or press 1–9...';
    }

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
    document.body.classList.toggle('edit-mode', isEdit);
    if (isFull && els.topbar) {
      document.documentElement.style.setProperty('--topbar-height', `${els.topbar.offsetHeight}px`);
    }
    syncTopbarOverflow();
  }

  let isSyncingOverflow = false;

  function isTopbarOverflowing() {
    if (!els.topbar || !els.topbarActions) return false;
    const viewW = window.innerWidth || els.topbar.clientWidth;
    const barRect = els.topbar.getBoundingClientRect();
    const maxW = Math.min(els.topbar.clientWidth, viewW);
    const maxRight = Math.min(barRect.right, viewW);
    if (els.topbar.scrollWidth > maxW + 1) return true;
    const actRect = els.topbarActions.getBoundingClientRect();
    return maxRight > 0 && actRect.right > maxRight - 6;
  }

  function renderTopbarOverflowMenu(overflowed) {
    if (!els.topbarOverflowMenu || !els.topbarOverflowWrap) return;
    els.topbarOverflowMenu.replaceChildren();
    if (!overflowed || overflowed.length === 0) {
      els.topbarOverflowWrap.classList.add('hidden');
      closeDropdownMenu(els.topbarOverflowMenu, els.topbarOverflowBtn);
      return;
    }
    els.topbarOverflowWrap.classList.remove('hidden');

    // Display items in natural visual toolbar order (reverse of hide-order)
    const displayList = [...overflowed].reverse();
    displayList.forEach((spec) => {
      const btn = spec.el;
      if (!btn) return;
      const item = document.createElement('button');
      item.type = 'button';
      item.role = 'menuitem';
      const isActive = btn.classList.contains('active');
      item.className = `more-menu-item topbar-overflow-item${isActive ? ' active' : ''}`;

      const svgs = Array.from(btn.querySelectorAll('svg'));
      const visibleSvg = svgs.find((s) => window.getComputedStyle(s).display !== 'none') || svgs[0];
      if (visibleSvg) {
        item.appendChild(visibleSvg.cloneNode(true));
      }

      const labelSpan = document.createElement('span');
      labelSpan.textContent = spec.getLabel();
      item.appendChild(labelSpan);

      const badge = spec.getBadge ? spec.getBadge() : '';
      if (badge) {
        const pill = document.createElement('span');
        pill.className = 'topbar-overflow-state';
        pill.textContent = badge;
        item.appendChild(pill);
      }

      item.addEventListener('click', (ev) => {
        ev.stopPropagation();
        closeDropdownMenu(els.topbarOverflowMenu, els.topbarOverflowBtn);
        btn.click();
      });
      els.topbarOverflowMenu.appendChild(item);
    });
  }

  function syncTopbarOverflow() {
    if (isSyncingOverflow || !els.topbar || !els.topbarActions || !els.topbarOverflowWrap) return;
    isSyncingOverflow = true;
    try {
      const specs = [
        {
          el: els.openHelpBtn,
          getLabel: () => "Shortcuts & What's New (?)"
        },
        {
          el: els.cmdPaletteBtn,
          getLabel: () => 'Command Palette (⌘K)'
        },
        {
          el: els.expandLayoutBtn,
          getLabel: () =>
            document.body.classList.contains('wide-view') ? 'Collapse Grid View' : 'Expand Grid View'
        },
        {
          el: els.themeToggleBtn,
          getLabel: () =>
            resolveEffectiveTheme(state.theme) === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
        },
        {
          el: els.openFullBtn,
          getLabel: () => 'Open in Full Tab'
        },
        {
          el: els.openSidePanelBtn,
          getLabel: () => 'Open in Side Panel'
        },
        {
          el: els.lockAppBtn,
          getLabel: () => (state.appLockEnabled ? 'Lock Vault Now' : 'App Lock'),
          getBadge: () => (state.appLockEnabled ? 'On' : '')
        },
        {
          el: els.privacyBlurBtn,
          getLabel: () => 'Privacy Blur',
          getBadge: () => (document.body.classList.contains('privacy-blur') ? 'On' : '')
        },
        {
          el: els.openSettingsBtn,
          getLabel: () => 'Settings & Privacy'
        }
      ];

      document.body.classList.remove('compact-brand');
      specs.forEach((s) => {
        if (s.el) s.el.classList.remove('topbar-overflow-hidden');
      });
      els.topbarOverflowWrap.classList.add('hidden');

      const overflowed = [];
      if (isTopbarOverflowing()) {
        els.topbarOverflowWrap.classList.remove('hidden');
        for (const spec of specs) {
          if (!spec.el || spec.el.classList.contains('hidden')) continue;
          spec.el.classList.add('topbar-overflow-hidden');
          overflowed.push(spec);
          if (!isTopbarOverflowing()) break;
        }
        if (isTopbarOverflowing()) {
          document.body.classList.add('compact-brand');
        }
      }
      renderTopbarOverflowMenu(overflowed);
    } finally {
      isSyncingOverflow = false;
    }
  }

  function setMode(mode) {
    const validModes = new Set(['index', 'edit', 'applied', 'settings']);
    const nextMode = validModes.has(mode) ? mode : 'index';
    const prevMode = state.activeMode;
    if (prevMode === 'edit' && nextMode !== 'edit' && (state.saveTimer || state.profileDirty)) {
      flushProfileSave();
    }
    if (nextMode === 'settings' && state.activeMode !== 'settings') {
      state.lastNonSettingsMode = state.activeMode || 'index';
    }
    state.activeMode = nextMode;
    const isIndex = state.activeMode === 'index';
    const isEdit = state.activeMode === 'edit';
    const isApplied = state.activeMode === 'applied';
    const isSettings = state.activeMode === 'settings';

    els.tabIndexBtn.classList.toggle('active', isIndex);
    els.tabIndexBtn.setAttribute('aria-selected', String(isIndex));
    els.tabEditBtn.classList.toggle('active', isEdit);
    els.tabEditBtn.setAttribute('aria-selected', String(isEdit));
    els.tabAppliedBtn.classList.toggle('active', isApplied);
    els.tabAppliedBtn.setAttribute('aria-selected', String(isApplied));

    if (els.openSettingsBtn) {
      els.openSettingsBtn.classList.toggle('active', isSettings);
      els.openSettingsBtn.setAttribute('aria-pressed', String(isSettings));
    }

    els.indexView.classList.toggle('active', isIndex);
    els.editView.classList.toggle('active', isEdit);
    els.appliedView.classList.toggle('active', isApplied);
    if (els.settingsView) {
      els.settingsView.classList.toggle('active', isSettings);
    }
    syncSearchPlacement();

    if (isIndex) {
      renderIndex();
      els.searchInput.focus();
    } else if (isEdit) {
      updateIndexCount();
      filterEditView();
    } else if (isApplied) {
      updateIndexCount();
      renderAppliedLog();
    } else if (isSettings) {
      applySettingsToUi();
    }
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(syncTopbarOverflow);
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

  const customSelectRegistry = new Map();

  function closeAllCustomSelects(exceptWrap) {
    document.querySelectorAll('.custom-select-wrap.open').forEach((wrap) => {
      if (wrap === exceptWrap) return;
      wrap.classList.remove('open');
      const row = wrap.closest('.settings-row');
      if (row) row.classList.remove('menu-open');
      const ctxField = wrap.closest('.context-field');
      if (ctxField) ctxField.classList.remove('menu-open');
      const menu = wrap.querySelector('.custom-select-menu');
      const trigger = wrap.querySelector('.custom-select-trigger');
      closeDropdownMenu(menu, trigger);
    });
  }

  function syncCustomSelect(selectEl) {
    const entry = customSelectRegistry.get(selectEl);
    if (!entry) return;
    const { labelEl, menuEl } = entry;
    const selectedOpt = selectEl.options[selectEl.selectedIndex] || selectEl.options[0];
    if (labelEl) {
      labelEl.textContent = selectedOpt ? selectedOpt.textContent : '';
    }
    if (menuEl) {
      menuEl.querySelectorAll('[data-select-value]').forEach((btn) => {
        const match = btn.getAttribute('data-select-value') === selectEl.value;
        btn.classList.toggle('active', match);
        btn.setAttribute('aria-selected', String(match));
      });
    }
  }

  function enhanceCustomSelect(selectEl) {
    if (!selectEl || customSelectRegistry.has(selectEl)) return;
    const isInline = selectEl.classList.contains('inline-select');

    const wrap = document.createElement('div');
    wrap.className = `custom-select-wrap${isInline ? ' is-inline' : ''}`;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = isInline ? 'custom-select-trigger inline' : 'custom-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    if (selectEl.getAttribute('aria-label')) {
      trigger.setAttribute('aria-label', selectEl.getAttribute('aria-label'));
    }

    const labelEl = document.createElement('span');
    labelEl.className = 'custom-select-label';
    const chevron = createSvgFromSpecs(['<path d="m6 9 6 6 6-6"/>'], 'select-chevron');
    trigger.append(labelEl, chevron);

    const menuEl = document.createElement('div');
    menuEl.className = 'more-menu custom-select-menu hidden';
    menuEl.setAttribute('role', 'listbox');

    Array.from(selectEl.options).forEach((opt) => {
      const itemBtn = document.createElement('button');
      itemBtn.type = 'button';
      itemBtn.role = 'option';
      itemBtn.className = 'more-menu-item profile-menu-item';
      itemBtn.setAttribute('data-select-value', opt.value);

      const check = document.createElement('span');
      check.className = 'profile-menu-check';
      check.textContent = '✓';

      const textSpan = document.createElement('span');
      textSpan.className = 'profile-menu-name';
      textSpan.textContent = opt.textContent;

      itemBtn.append(check, textSpan);
      itemBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (selectEl.value !== opt.value) {
          selectEl.value = opt.value;
          selectEl.dispatchEvent(new Event('change', { bubbles: true }));
        }
        syncCustomSelect(selectEl);
        closeAllCustomSelects();
      });
      menuEl.appendChild(itemBtn);
    });

    const toggleMenu = (ev) => {
      ev.stopPropagation();
      const willOpen = menuEl.classList.contains('hidden');
      closeAllCustomSelects(willOpen ? wrap : null);
      closeAllAppliedStatusMenus();
      closeMoreMenu();
      closeProfileMenu();
      menuEl.classList.toggle('hidden', !willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));
      wrap.classList.toggle('open', willOpen);
      const row = wrap.closest('.settings-row');
      if (row) row.classList.toggle('menu-open', willOpen);
      const ctxField = wrap.closest('.context-field');
      if (ctxField) ctxField.classList.toggle('menu-open', willOpen);
    };

    trigger.addEventListener('click', toggleMenu);
    if (selectEl.id) {
      document.querySelectorAll(`label[for="${selectEl.id}"]`).forEach((lbl) => {
        lbl.addEventListener('click', (ev) => {
          ev.preventDefault();
          toggleMenu(ev);
        });
      });
    }

    selectEl.classList.add('native-select-hidden');
    selectEl.tabIndex = -1;
    selectEl.setAttribute('aria-hidden', 'true');
    selectEl.parentNode.insertBefore(wrap, selectEl.nextSibling);
    wrap.append(trigger, menuEl);

    customSelectRegistry.set(selectEl, { wrap, trigger, labelEl, menuEl });
    selectEl.addEventListener('change', () => syncCustomSelect(selectEl));
    syncCustomSelect(selectEl);
  }

  function initCustomSelects() {
    document.querySelectorAll('select.settings-select, select.inline-select').forEach((sel) => {
      enhanceCustomSelect(sel);
    });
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

  async function openJsonEditor({ empty = false } = {}) {
    closeMoreMenu();
    if (!empty && state.settings && state.settings.privacyBlur) {
      const ok = await promptTurnOffPrivacyBlur('Turn off Privacy Blur to view and edit raw profile JSON.');
      if (!ok) return;
    }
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
    showDatePicker = false,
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
    if (els.appDialogInputWrap) {
      els.appDialogInputWrap.classList.toggle('hidden', !showInput);
    }
    const useDatePicker = Boolean(showInput && showDatePicker);
    if (els.appDialogDatePickerBtn) {
      els.appDialogDatePickerBtn.classList.toggle('hidden', !useDatePicker);
    }
    if (els.appDialogDatePicker) {
      els.appDialogDatePicker.value = /^\d{4}-\d{2}-\d{2}$/.test(String(defaultValue).trim())
        ? String(defaultValue).trim()
        : '';
    }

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
    await saveAutoSnapshotIfNonEmpty('Before Import');
    state.profile = imported;
    await persistProfileNow(true);
    renderAllEditors();
    renderIndex();
    return imported;
  }

  function getExtensionVersion() {
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest) {
        return chrome.runtime.getManifest().version || '1.3.0';
      }
    } catch {
      // ignore non-extension environments
    }
    return '1.3.0';
  }

  async function saveAutoSnapshotIfNonEmpty(label) {
    try {
      const idx = Core.buildUniversalIndex(state.profile, getRenderContext());
      if (idx.length === 0) return;
      const active = getActiveProfileEntry();
      await Storage.createSnapshot(label, state.profile, active ? active.name : 'Default');
      await renderSnapshotsList();
    } catch {
      // Ignore snapshot failures when vault locked
    }
  }

  async function renderSnapshotsList() {
    if (!els.snapshotsList || !Storage.loadSnapshots) return;
    try {
      const snaps = await Storage.loadSnapshots();
      els.snapshotsList.replaceChildren();
      if (!snaps || snaps.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'settings-desc';
        empty.textContent = 'No local restore snapshots saved yet.';
        els.snapshotsList.appendChild(empty);
        return;
      }
      snaps.forEach((snap) => {
        const row = document.createElement('div');
        row.className = 'snapshot-row';
        const meta = document.createElement('div');
        meta.className = 'snapshot-meta';
        const title = document.createElement('span');
        title.className = 'snapshot-title';
        title.textContent = `${snap.label} (${snap.profileName || 'Default'})`;
        const sub = document.createElement('span');
        sub.className = 'snapshot-sub';
        sub.textContent = (snap.createdAt || '').replace('T', ' ').slice(0, 16);
        meta.append(title, sub);

        const acts = document.createElement('div');
        acts.className = 'section-actions';
        const restoreBtn = document.createElement('button');
        restoreBtn.type = 'button';
        restoreBtn.className = 'btn btn-sm btn-secondary';
        restoreBtn.textContent = 'Restore';
        restoreBtn.addEventListener('click', async () => {
          const ok = await openAppDialog({
            title: 'Restore Snapshot?',
            message: `Replace active profile "${(getActiveProfileEntry() || {}).name || 'Default'}" with snapshot "${snap.label}"?`,
            confirmLabel: 'Restore'
          });
          if (!ok) return;
          await saveAutoSnapshotIfNonEmpty('Before Restore');
          state.profile = Core.normalizeProfile(JSON.parse(JSON.stringify(snap.data)));
          await persistProfileNow(true);
          renderAllEditors();
          renderIndex();
          showToast(`Restored "${snap.label}"`);
        });
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-sm btn-danger';
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', async () => {
          await Storage.deleteSnapshot(snap.id);
          await renderSnapshotsList();
        });
        acts.append(restoreBtn, delBtn);
        row.append(meta, acts);
        els.snapshotsList.appendChild(row);
      });
    } catch {
      // Ignore if App Lock is currently locked
    }
  }

  function renderAutofillReportBanner(filledCount, unmatchedLabels) {
    if (!els.autofillReportBanner || !els.autofillReportText || !els.autofillUnmatchedChips) return;
    const list = Array.isArray(unmatchedLabels) ? unmatchedLabels.filter(Boolean) : [];
    if (list.length === 0) {
      els.autofillReportBanner.classList.add('hidden');
      return;
    }
    els.autofillReportText.textContent = `Filled ${filledCount} · Unmatched fields (click to teach mapping):`;
    els.autofillUnmatchedChips.replaceChildren();
    list.forEach((label) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'blur-chip';
      chip.textContent = `+ ${label}`;
      chip.addEventListener('click', async () => {
        const answer = await openAppDialog({
          title: 'Save Autofill Mapping',
          message: `Default answer whenever a form asks "${label}":`,
          showInput: true,
          placeholder: 'e.g. Authorized to work without sponsorship',
          confirmLabel: 'Save Mapping'
        });
        if (!answer || !answer.trim()) return;
        const next = [
          ...(state.settings.autofillMappings || []),
          { id: uniqueId('map'), pattern: label.toLowerCase(), value: answer.trim() }
        ];
        await updateSetting({ autofillMappings: next });
        chip.remove();
        if (els.autofillUnmatchedChips.children.length === 0) {
          els.autofillReportBanner.classList.add('hidden');
        }
        showToast(`Saved mapping for "${label}"`);
      });
      els.autofillUnmatchedChips.appendChild(chip);
    });
    els.autofillReportBanner.classList.remove('hidden');
  }

  function openSidePanelView() {
    if (typeof chrome === 'undefined' || !chrome.sidePanel || typeof chrome.sidePanel.open !== 'function') {
      showToast('Side Panel API unavailable in this browser', true);
      return;
    }

    const target =
      state.currentWindowId !== null && state.currentWindowId !== undefined
        ? { windowId: state.currentWindowId }
        : state.activeTabId !== null && state.activeTabId !== undefined
          ? { tabId: state.activeTabId }
          : null;

    if (!target) {
      if (chrome.windows && chrome.windows.getCurrent) {
        chrome.windows.getCurrent((win) => {
          if (win && win.id !== undefined) {
            state.currentWindowId = win.id;
            showToast('Ready — click Side Panel icon again, or right-click CopyDeck → Open side panel');
          } else {
            showToast('Right-click CopyDeck icon → Open side panel', true);
          }
        });
        return;
      }
      showToast('Right-click CopyDeck icon → Open side panel', true);
      return;
    }

    try {
      // Must call chrome.sidePanel.open synchronously inside click gesture before any await
      const openPromise = chrome.sidePanel.open(target);
      flushProfileSave();
      flushContextSave();
      Promise.resolve(openPromise)
        .then(() => {
          if (!document.body.classList.contains('full-mode') && !document.body.classList.contains('sidepanel-mode')) {
            window.close();
          }
        })
        .catch((err) => {
          const msg = err && err.message ? err.message : 'Right-click CopyDeck icon → Open side panel';
          showToast(msg, true);
        });
    } catch (err) {
      const msg = err && err.message ? err.message : 'Right-click CopyDeck icon → Open side panel';
      showToast(msg, true);
    }
  }

  function openHelpModal() {
    if (!els.helpModalBackdrop) return;
    if (els.helpModalVersion) {
      els.helpModalVersion.textContent = `CopyDeck v${getExtensionVersion()} · 100% Offline Vault`;
    }
    els.helpModalBackdrop.classList.remove('hidden');
  }

  function closeHelpModal() {
    if (els.helpModalBackdrop) {
      els.helpModalBackdrop.classList.add('hidden');
    }
  }

  function updateWhatsNewBanner() {
    if (!els.whatsNewBanner || !els.whatsNewText) return;
    const ver = getExtensionVersion();
    const seen = state.settings && state.settings.lastSeenVersion;
    if (seen === ver) {
      els.whatsNewBanner.classList.add('hidden');
      return;
    }
    els.whatsNewText.textContent = `New in v${ver}: Select/radio autofill, Side Panel, Kanban Applied view, Undo & Snapshots`;
    els.whatsNewBanner.classList.remove('hidden');
  }

  async function openFullView() {
    await Promise.all([flushProfileSave(), flushContextSave()]);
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
    const rawAll = Core.buildUniversalIndex(state.profile, getRenderContext());
    const hiddenSet = new Set(
      (state.settings && Array.isArray(state.settings.hiddenSections)
        ? state.settings.hiddenSections
        : [])
    );
    const allEntries =
      hiddenSet.size === 0
        ? rawAll
        : rawAll.filter((entry) => {
            if (hiddenSet.has(entry.category)) return false;
            if (entry.id === 'education.tenth' && hiddenSet.has('tenth')) return false;
            if (entry.id === 'education.twelfth' && hiddenSet.has('twelfth')) return false;
            return true;
          });
    const filtered = Core.filterIndexEntries(allEntries, state.searchQuery, state.activeCategory);
    return { allEntries, filtered };
  }

  function renderIndex() {
    const { allEntries } = getFilteredEntries();
    els.indexCount.textContent = formatItemCount(allEntries.length);
    renderCategoryChips(allEntries);
    renderIndexList();
  }

  function createExpandToggleBtn(entry, isExpanded, autoExpand) {
    const expandBtn = document.createElement('button');
    expandBtn.type = 'button';
    expandBtn.className = 'expand-toggle';
    expandBtn.textContent = isExpanded ? 'Show less' : 'Show full text';
    expandBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (autoExpand) {
        if (state.collapsedIds.has(entry.id)) {
          state.collapsedIds.delete(entry.id);
        } else {
          state.collapsedIds.add(entry.id);
        }
      } else if (state.expandedIds.has(entry.id)) {
        state.expandedIds.delete(entry.id);
      } else {
        state.expandedIds.add(entry.id);
      }
      renderIndexList();
    });
    return expandBtn;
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
      const autoExpand = Boolean(state.settings && state.settings.expandMultilineByDefault);
      const isCardExpanded = autoExpand
        ? !state.collapsedIds.has(entry.id)
        : state.expandedIds.has(entry.id);
      if (idx === state.focusedIndex) card.classList.add('focused');
      if (state.copiedId === entry.id) card.classList.add('copied');
      if (isCardExpanded) card.classList.add('expanded');

      const top = document.createElement('div');
      top.className = 'card-top';

      const meta = document.createElement('div');
      meta.className = 'card-meta';

      const hasSubItems = Array.isArray(entry.subItems) && entry.subItems.length > 0;
      if (hasSubItems) card.classList.add('has-subitems');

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

      if (!hasSubItems || !entry.title) {
        const labelEl = document.createElement('span');
        labelEl.className = 'card-label';
        labelEl.textContent = entry.label;
        meta.appendChild(labelEl);
      }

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
      copyBtn.textContent = state.copiedId === entry.id ? 'Copied!' : hasSubItems ? 'Copy All' : 'Copy';
      copyBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const hasSensitive = Boolean(card.querySelector('[data-sensitive="true"]'));
        copyText(entry.value, entry.id, entry.label, { sensitive: hasSensitive });
      });

      actions.append(pinBtn, copyBtn);
      top.append(meta, actions);
      card.appendChild(top);

      if (hasSubItems) {
        const blurFieldsSet = getBlurFieldsSet();
        const titleEl = document.createElement('div');
        titleEl.className = 'card-title';
        titleEl.textContent = entry.title || entry.label;
        const titleBlurCat = getCardTitleBlurCategory(entry);
        if (titleBlurCat && blurFieldsSet.has(titleBlurCat)) {
          titleEl.setAttribute('data-sensitive', 'true');
        }
        card.appendChild(titleEl);

        if (entry.id === 'prompts.card' && Array.isArray(entry.variants) && entry.variants.length > 0) {
          const variantRow = document.createElement('div');
          variantRow.className = 'variant-pills-row';
          const targets = Array.from(new Set(entry.variants.map((v) => v.target)));
          targets.forEach((targetKey) => {
            const groupVars = entry.variants.filter((v) => v.target === targetKey);
            const activeId = state.activePromptVariants[targetKey] || 'default';
            const defPill = document.createElement('button');
            defPill.type = 'button';
            defPill.className = `variant-pill${activeId === 'default' ? ' active' : ''}`;
            defPill.textContent = targetKey === 'whyJoin' ? 'Why Join: Default' : 'Strengths: Default';
            defPill.addEventListener('click', (ev) => {
              ev.stopPropagation();
              state.activePromptVariants[targetKey] = 'default';
              renderIndexList();
            });
            variantRow.appendChild(defPill);
            groupVars.forEach((v) => {
              const vPill = document.createElement('button');
              vPill.type = 'button';
              vPill.className = `variant-pill${activeId === v.id ? ' active' : ''}`;
              vPill.textContent = v.label;
              vPill.addEventListener('click', (ev) => {
                ev.stopPropagation();
                state.activePromptVariants[targetKey] = v.id;
                renderIndexList();
              });
              variantRow.appendChild(vPill);
            });
          });
          card.appendChild(variantRow);
        }

        const subList = document.createElement('div');
        subList.className = 'subitems-list';

        let visibleSubItems = entry.subItems.map((sub) => {
          if (entry.id === 'prompts.card' && (sub.key === 'whyJoin' || sub.key === 'strengths')) {
            const activeVarId = state.activePromptVariants[sub.key];
            if (activeVarId && activeVarId !== 'default' && Array.isArray(entry.variants)) {
              const chosen = entry.variants.find((v) => v.id === activeVarId && v.target === sub.key);
              if (chosen) {
                return { ...sub, value: chosen.value, displayValue: chosen.value };
              }
            }
          }
          return sub;
        });
        const qTokens = state.searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
        if (qTokens.length > 0) {
          const cardText = `${entry.label} ${entry.title} ${entry.categoryLabel}`.toLowerCase();
          const cardMatchesAll = qTokens.every((t) => Core.tokenMatchesText(t, cardText));
          if (!cardMatchesAll) {
            const matchedSubs = visibleSubItems.filter((sub) => {
              const subText = `${sub.label} ${sub.value} ${sub.displayValue || ''}`.toLowerCase();
              return qTokens.every((t) => Core.tokenMatchesText(t, subText));
            });
            if (matchedSubs.length > 0) {
              visibleSubItems = matchedSubs;
            }
          }
        }

        let hasLongSubItem = false;
        visibleSubItems.forEach((sub) => {
          const row = document.createElement('button');
          row.type = 'button';
          row.className = `subitem-row${state.copiedId === sub.id ? ' copied' : ''}`;
          row.title = `Copy ${sub.label}`;
          const blurCat = getEntryBlurCategory(entry, sub);
          if (blurCat && blurFieldsSet.has(blurCat)) {
            row.setAttribute('data-sensitive', 'true');
          }

          const subMeta = document.createElement('span');
          subMeta.className = 'subitem-meta';

          const subLabel = document.createElement('span');
          subLabel.className = 'subitem-label';
          subLabel.textContent = sub.label;

          const subVal = document.createElement('span');
          subVal.className = 'subitem-value';
          const displayText = sub.displayValue || sub.value;
          subVal.textContent = displayText;
          if (displayText.length > 220 || (/\n/.test(displayText) && displayText.length > 140)) {
            subVal.classList.add('is-clamped');
            hasLongSubItem = true;
          }

          subMeta.append(subLabel, subVal);

          if (entry.id === 'personal.card' && sub.key === 'mobile' && Autofill && Autofill.stripPhoneCountryCode) {
            const rawDigits = Autofill.stripPhoneCountryCode(sub.value);
            if (rawDigits && rawDigits !== sub.value) {
              const rawBtn = document.createElement('span');
              rawBtn.className = 'subitem-raw-btn';
              rawBtn.role = 'button';
              rawBtn.tabIndex = 0;
              rawBtn.title = `Copy digits only (${rawDigits})`;
              rawBtn.textContent = 'Digits';
              const copyDigits = (ev) => {
                ev.stopPropagation();
                state.focusedIndex = idx;
                copyText(rawDigits, `${sub.id}.raw`, `${sub.label} (Digits)`, {
                  sensitive: row.getAttribute('data-sensitive') === 'true'
                });
              };
              rawBtn.addEventListener('click', copyDigits);
              rawBtn.addEventListener('keydown', (ev) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                  ev.preventDefault();
                  copyDigits(ev);
                }
              });
              row.appendChild(subMeta);
              row.appendChild(rawBtn);
            } else {
              row.appendChild(subMeta);
            }
          } else {
            row.appendChild(subMeta);
          }

          const subCopy = document.createElement('span');
          subCopy.className = 'subitem-copy';
          subCopy.textContent = state.copiedId === sub.id ? 'Copied!' : 'Copy';

          row.appendChild(subCopy);
          row.addEventListener('click', (ev) => {
            ev.stopPropagation();
            state.focusedIndex = idx;
            copyText(sub.value, sub.id, `${entry.title || entry.label} — ${sub.label}`, {
              sensitive: row.getAttribute('data-sensitive') === 'true'
            });
          });
          subList.appendChild(row);
        });

        const isEducationDegreeCard =
          entry.category === 'education' && entry.id !== 'education.custom';
        const hideEmpty = Boolean(state.settings && state.settings.hideEmptyFields);
        if (
          !hideEmpty &&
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
        if (hasLongSubItem || entry.id === 'prompts.card') {
          const footerRow = document.createElement('div');
          footerRow.className = 'card-footer-row';
          const links = document.createElement('div');
          links.className = 'card-action-links';
          if (hasLongSubItem) {
            links.appendChild(createExpandToggleBtn(entry, isCardExpanded, autoExpand));
          }
          if (entry.id === 'prompts.card') {
            const dlBtn = document.createElement('button');
            dlBtn.type = 'button';
            dlBtn.className = 'expand-toggle';
            dlBtn.textContent = 'Download .txt';
            dlBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              const activeText = visibleSubItems.map((s) => `${s.label}:\n${s.value}`).join('\n\n');
              downloadTextFile(activeText, 'copydeck-answers.txt', 'text/plain;charset=utf-8');
              showToast('Downloaded prompts as .txt');
            });
            links.appendChild(dlBtn);
          }
          footerRow.appendChild(links);
          if (entry.id === 'prompts.card' || hasLongSubItem) {
            const stats = Core.countWordsAndChars(visibleSubItems.map((s) => s.value).join(' '));
            const countSpan = document.createElement('span');
            countSpan.className = 'char-counter';
            countSpan.textContent = `${stats.chars} chars · ${stats.words} words`;
            footerRow.appendChild(countSpan);
          }
          card.appendChild(footerRow);
        }
      } else {
        const valEl = document.createElement('div');
        valEl.className = 'card-value';
        valEl.textContent = entry.value;
        const blurCat = getEntryBlurCategory(entry, null);
        if (blurCat && getBlurFieldsSet().has(blurCat)) {
          valEl.setAttribute('data-sensitive', 'true');
        }
        card.appendChild(valEl);

        if (entry.multiline) {
          const footerRow = document.createElement('div');
          footerRow.className = 'card-footer-row';
          footerRow.appendChild(createExpandToggleBtn(entry, isCardExpanded, autoExpand));
          const stats = Core.countWordsAndChars(entry.value);
          const countSpan = document.createElement('span');
          countSpan.className = 'char-counter';
          countSpan.textContent = `${stats.chars} chars · ${stats.words} words`;
          footerRow.appendChild(countSpan);
          card.appendChild(footerRow);
        }
      }

      card.addEventListener('click', () => {
        state.focusedIndex = idx;
        if (!hasSubItems) {
          const hasSens = Boolean(card.querySelector('[data-sensitive="true"]'));
          copyText(entry.value, entry.id, entry.label, { sensitive: hasSens });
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

  function updateCharCounterEl(counterEl, textVal) {
    if (!counterEl) return;
    const stats = Core.countWordsAndChars(textVal);
    counterEl.textContent = `${stats.chars} chars · ${stats.words} words`;
  }

  function createField(labelText, value, placeholder, options) {
    const opts = options || {};
    const wrap = document.createElement('div');
    wrap.className = 'field';
    const label = document.createElement('label');
    label.textContent = labelText;
    const counterEl = opts.multiline ? document.createElement('span') : null;
    if (counterEl) {
      counterEl.className = 'char-counter';
      updateCharCounterEl(counterEl, value || '');
    }
    const input = opts.multiline ? document.createElement('textarea') : document.createElement('input');
    if (opts.multiline) {
      input.rows = opts.rows || 3;
    } else {
      input.type = opts.type || 'text';
    }
    input.value = value || '';
    input.placeholder = placeholder || '';
    if (opts.blurCat) {
      input.setAttribute('data-blur-cat', opts.blurCat);
    }
    input.addEventListener('input', () => {
      if (counterEl) updateCharCounterEl(counterEl, input.value);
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

    if (counterEl) {
      const labelRow = document.createElement('div');
      labelRow.className = 'field-label-row';
      labelRow.append(label, counterEl);
      wrap.append(labelRow, input);
    } else {
      wrap.append(label, input);
    }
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
        removeItemWithUndo(
          state.profile.links.otherLinks,
          idx,
          item.platform.trim() || 'link',
          renderOtherLinksEditor
        );
      });
      header.append(title, delBtn);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      grid.append(
        createField('Platform Name', item.platform, 'e.g. LeetCode, Kaggle, Medium', {
          blurCat: 'links.other',
          onChange: (val) => {
            item.platform = val;
            title.textContent = val.trim() || `Social Link ${idx + 1}`;
          }
        }),
        createField('Profile URL', item.url, 'https://...', {
          type: 'url',
          blurCat: 'links.other',
          onChange: (val) => {
            item.url = val;
          }
        })
      );

      card.append(header, grid);
      els.otherLinksList.appendChild(card);
    });
  }

  const PERSONAL_SUBKEY_TO_BLUR_CAT = {
    title: 'personal.title',
    fullName: 'personal.name',
    firstName: 'personal.name',
    middleName: 'personal.name',
    lastName: 'personal.name',
    suffix: 'personal.name',
    email: 'personal.email',
    mobile: 'personal.mobile',
    dob: 'personal.dob',
    address: 'personal.address',
    city: 'personal.city',
    state: 'personal.state',
    postalCode: 'personal.postalCode',
    country: 'personal.country'
  };

  function getBlurFieldsSet() {
    const fields =
      state.settings && Array.isArray(state.settings.privacyBlurFields)
        ? state.settings.privacyBlurFields
        : Storage.DEFAULT_SETTINGS.privacyBlurFields;
    return new Set(fields);
  }

  function getCardTitleBlurCategory(entry) {
    switch (entry.category) {
      case 'personal':
        return 'personal.name';
      case 'education':
        return 'edu.institution';
      case 'experience':
        return 'exp.company';
      case 'projects':
        return 'proj.name';
      case 'oss':
        return 'oss.project';
      case 'certifications':
        return 'cert.name';
      case 'custom':
        return String(entry.id || '').startsWith('extraSection.') ? 'custom.sections' : 'custom.fields';
      default:
        return null;
    }
  }

  function getEntryBlurCategory(entry, sub) {
    if (sub && sub.key) {
      if (
        sub.key.startsWith('custom.') ||
        sub.key.startsWith('field.') ||
        sub.key.startsWith('cf-') ||
        sub.key.startsWith('extra.')
      ) {
        return entry.category === 'prompts' && sub.key.startsWith('custom.')
          ? 'prompts.custom'
          : 'custom.fields';
      }
      if (entry.category === 'personal') {
        return PERSONAL_SUBKEY_TO_BLUR_CAT[sub.key] || null;
      }
      if (entry.category === 'links') {
        if (sub.key === 'linkedin') return 'links.linkedin';
        if (sub.key === 'github') return 'links.github';
        if (sub.key === 'portfolio') return 'links.portfolio';
        if (sub.key === 'twitter') return 'links.twitter';
        return 'links.other';
      }
      if (entry.category === 'education') {
        if (sub.key === 'institution') return 'edu.institution';
        if (sub.key === 'location') return 'edu.location';
        if (sub.key === 'degree' || sub.key === 'branch') return 'edu.degree';
        if (sub.key === 'joiningDate' || sub.key === 'passingDate') return 'edu.dates';
        if (sub.key === 'score') return 'edu.score';
        if (sub.key === 'subjectMarks') return 'edu.subjectMarks';
      }
      if (entry.category === 'experience') {
        if (sub.key === 'company') return 'exp.company';
        if (sub.key === 'role') return 'exp.role';
        if (sub.key === 'startDate' || sub.key === 'endDate' || sub.key === 'duration') return 'exp.dates';
        if (sub.key === 'location') return 'exp.location';
        if (sub.key === 'description') return 'exp.description';
      }
      if (entry.category === 'skills') {
        if (sub.key === 'all') return 'skills.all';
        if (sub.key === 'languages') return 'skills.languages';
        if (sub.key === 'frontend') return 'skills.frontend';
        if (sub.key === 'backend') return 'skills.backend';
        if (sub.key === 'frameworks') return 'skills.frameworks';
        if (sub.key === 'tools') return 'skills.tools';
        if (sub.key === 'coreCs') return 'skills.coreCs';
        if (sub.key === 'other') return 'skills.other';
      }
      if (entry.category === 'projects') {
        if (sub.key === 'name') return 'proj.name';
        if (sub.key === 'techStack') return 'proj.techStack';
        if (sub.key === 'liveUrl' || sub.key === 'repoUrl') return 'proj.urls';
        if (sub.key === 'description') return 'proj.description';
      }
      if (entry.category === 'oss') {
        if (sub.key === 'project') return 'oss.project';
        if (sub.key === 'role') return 'oss.role';
        if (sub.key === 'url') return 'oss.url';
        if (sub.key === 'description') return 'oss.description';
      }
      if (entry.category === 'certifications') {
        if (sub.key === 'name') return 'cert.name';
        if (sub.key === 'issuer') return 'cert.issuer';
        if (sub.key === 'issueDate') return 'cert.issueDate';
        if (sub.key === 'credentialId') return 'cert.credentialId';
        if (sub.key === 'credentialUrl') return 'cert.credentialUrl';
      }
      if (entry.category === 'prompts') {
        if (sub.key === 'whyJoin') return 'prompts.whyJoin';
        if (sub.key === 'strengths') return 'prompts.strengths';
        return 'prompts.custom';
      }
      if (entry.category === 'custom') {
        return String(entry.id || '').startsWith('extraSection.') ? 'custom.sections' : 'custom.fields';
      }
    }

    const eid = String(entry.id || '');
    switch (entry.category) {
      case 'personal': {
        const subKey = eid.includes('.') ? eid.split('.')[1] : '';
        return PERSONAL_SUBKEY_TO_BLUR_CAT[subKey] || null;
      }
      case 'links': {
        if (eid === 'links.linkedin') return 'links.linkedin';
        if (eid === 'links.github') return 'links.github';
        if (eid === 'links.portfolio') return 'links.portfolio';
        if (eid === 'links.twitter') return 'links.twitter';
        return 'links.other';
      }
      case 'education':
        return 'edu.score';
      case 'experience':
        return 'exp.description';
      case 'skills':
        return 'skills.all';
      case 'projects':
        return 'proj.description';
      case 'oss':
        return 'oss.description';
      case 'certifications':
        return 'cert.name';
      case 'prompts':
        if (eid === 'prompts.whyJoin') return 'prompts.whyJoin';
        if (eid === 'prompts.strengths') return 'prompts.strengths';
        return 'prompts.custom';
      case 'custom':
        return eid.startsWith('extraSection.') ? 'custom.sections' : 'custom.fields';
      default:
        return null;
    }
  }

  function isEntrySensitive(entry) {
    if (!entry) return false;
    const blurSet = getBlurFieldsSet();
    if (Array.isArray(entry.subItems) && entry.subItems.length > 0) {
      const titleCat = getCardTitleBlurCategory(entry);
      if (titleCat && blurSet.has(titleCat)) return true;
      return entry.subItems.some((sub) => {
        const cat = getEntryBlurCategory(entry, sub);
        return Boolean(cat && blurSet.has(cat));
      });
    }
    const cat = getEntryBlurCategory(entry, null);
    return Boolean(cat && blurSet.has(cat));
  }

  function tagEditBlurCategories() {
    const staticFieldMap = {
      personal_title: 'personal.title',
      personal_firstName: 'personal.name',
      personal_middleName: 'personal.name',
      personal_lastName: 'personal.name',
      personal_suffix: 'personal.name',
      personal_fullName: 'personal.name',
      personal_email: 'personal.email',
      personal_mobile: 'personal.mobile',
      personal_dob: 'personal.dob',
      personal_address: 'personal.address',
      personal_city: 'personal.city',
      personal_state: 'personal.state',
      personal_postalCode: 'personal.postalCode',
      personal_country: 'personal.country',
      links_linkedin: 'links.linkedin',
      links_github: 'links.github',
      links_portfolio: 'links.portfolio',
      links_twitter: 'links.twitter',
      skills_languages: 'skills.languages',
      skills_frontend: 'skills.frontend',
      skills_backend: 'skills.backend',
      skills_frameworks: 'skills.frameworks',
      skills_tools: 'skills.tools',
      skills_coreCs: 'skills.coreCs',
      skills_other: 'skills.other',
      prompts_whyJoin: 'prompts.whyJoin',
      prompts_strengths: 'prompts.strengths'
    };
    Object.entries(staticFieldMap).forEach(([id, cat]) => {
      const el = $(id);
      if (el) el.setAttribute('data-blur-cat', cat);
    });
  }

  let activeDragState = null;

  function attachCardDragReorder(card, titleGroup, listArray, idx, onAfterReorder) {
    if (!Array.isArray(listArray) || listArray.length < 2) return;
    card.draggable = true;

    const handle = document.createElement('span');
    handle.className = 'drag-handle';
    handle.title = 'Drag to reorder';
    handle.setAttribute('aria-hidden', 'true');
    handle.appendChild(
      createSvgFromSpecs(
        [
          '<circle cx="9" cy="6" r="1"/>',
          '<circle cx="15" cy="6" r="1"/>',
          '<circle cx="9" cy="12" r="1"/>',
          '<circle cx="15" cy="12" r="1"/>',
          '<circle cx="9" cy="18" r="1"/>',
          '<circle cx="15" cy="18" r="1"/>'
        ],
        'icon-svg'
      )
    );
    titleGroup.prepend(handle);

    card.addEventListener('dragstart', (ev) => {
      ev.stopPropagation();
      activeDragState = { listArray, fromIdx: idx };
      card.classList.add('dragging');
      if (ev.dataTransfer) {
        ev.dataTransfer.effectAllowed = 'move';
        ev.dataTransfer.setData('text/plain', String(idx));
      }
    });

    card.addEventListener('dragover', (ev) => {
      if (!activeDragState || activeDragState.listArray !== listArray || activeDragState.fromIdx === idx) {
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
      const rect = card.getBoundingClientRect();
      const before = ev.clientY < rect.top + rect.height / 2;
      card.classList.toggle('drag-over-above', before);
      card.classList.toggle('drag-over-below', !before);
    });

    card.addEventListener('dragleave', () => {
      card.classList.remove('drag-over-above', 'drag-over-below');
    });

    card.addEventListener('drop', (ev) => {
      if (!activeDragState || activeDragState.listArray !== listArray) return;
      ev.preventDefault();
      ev.stopPropagation();
      const fromIdx = activeDragState.fromIdx;
      const rect = card.getBoundingClientRect();
      const before = ev.clientY < rect.top + rect.height / 2;
      card.classList.remove('drag-over-above', 'drag-over-below');
      if (fromIdx === idx) return;

      let toIdx = before ? idx : idx + 1;
      if (fromIdx < toIdx) toIdx -= 1;
      if (fromIdx === toIdx) return;

      const [moved] = listArray.splice(fromIdx, 1);
      listArray.splice(toIdx, 0, moved);
      activeDragState = null;
      onAfterReorder();
      scheduleProfileSave();
    });

    card.addEventListener('dragend', (ev) => {
      ev.stopPropagation();
      activeDragState = null;
      document.querySelectorAll('.subcard.dragging, .subcard.drag-over-above, .subcard.drag-over-below').forEach((el) => {
        el.classList.remove('dragging', 'drag-over-above', 'drag-over-below');
      });
    });
  }

  function renderExperiencesEditor() {
    els.experiencesList.replaceChildren();
    state.profile.experiences.forEach((exp, idx) => {
      const card = document.createElement('div');
      card.className = 'subcard';

      const header = document.createElement('div');
      header.className = 'subcard-header';
      const titleGroup = document.createElement('div');
      titleGroup.className = 'subcard-title-group';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = exp.company.trim() || `Experience ${idx + 1}`;
      titleGroup.appendChild(title);

      attachCardDragReorder(card, titleGroup, state.profile.experiences, idx, renderExperiencesEditor);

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
        removeItemWithUndo(
          state.profile.experiences,
          idx,
          exp.company.trim() || 'experience',
          renderExperiencesEditor
        );
      });
      btnRow.appendChild(delBtn);

      header.append(titleGroup, btnRow);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      grid.append(
        createField('Company / Organization', exp.company, 'Company name', {
          blurCat: 'exp.company',
          onChange: (val) => {
            exp.company = val;
            title.textContent = val.trim() || `Experience ${idx + 1}`;
          }
        }),
        createField('Role / Title', exp.role, 'Software Engineer', {
          blurCat: 'exp.role',
          onChange: (val) => {
            exp.role = val;
          }
        }),
        createField('Start Date', exp.startDate, 'YYYY-MM-DD (e.g. 2023-07-01)', {
          datePicker: true,
          blurCat: 'exp.dates',
          onChange: (val) => {
            exp.startDate = val;
          }
        }),
        createField('End Date', exp.endDate, 'YYYY-MM-DD or Present', {
          datePicker: true,
          blurCat: 'exp.dates',
          onChange: (val) => {
            exp.endDate = val;
          }
        })
      );

      const locationField = createField('Location', exp.location, 'Bengaluru / Remote', {
        blurCat: 'exp.location',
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
          blurCat: 'exp.description',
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
        removeItemWithUndo(
          state.profile.openSource,
          idx,
          oss.project.trim() || 'contribution',
          renderOssEditor
        );
      });
      header.append(title, delBtn);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      grid.append(
        createField('Project / Repository', oss.project, 'org/repo-name', {
          blurCat: 'oss.project',
          onChange: (val) => {
            oss.project = val;
            title.textContent = val.trim() || `Contribution ${idx + 1}`;
          }
        }),
        createField('Role / Type', oss.role, 'Contributor / Maintainer', {
          blurCat: 'oss.role',
          onChange: (val) => {
            oss.role = val;
          }
        })
      );

      const urlField = createField('PR / Repository URL', oss.url, 'https://github.com/...', {
        type: 'url',
        blurCat: 'oss.url',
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
          blurCat: 'oss.description',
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
      const titleGroup = document.createElement('div');
      titleGroup.className = 'subcard-title-group';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = proj.name.trim() || `Project ${idx + 1}`;
      titleGroup.appendChild(title);

      attachCardDragReorder(card, titleGroup, state.profile.projects, idx, renderProjectsEditor);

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
          const prev = state.profile.projects[idx - 1];
          state.profile.projects[idx - 1] = proj;
          state.profile.projects[idx] = prev;
          renderProjectsEditor();
          scheduleProfileSave();
        });
        btnRow.appendChild(upBtn);
      }

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        removeItemWithUndo(
          state.profile.projects,
          idx,
          proj.name.trim() || 'project',
          renderProjectsEditor
        );
      });
      btnRow.appendChild(delBtn);

      header.append(titleGroup, btnRow);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      grid.append(
        createField('Project Name', proj.name, 'e.g. CopyDeck', {
          blurCat: 'proj.name',
          onChange: (val) => {
            proj.name = val;
            title.textContent = val.trim() || `Project ${idx + 1}`;
          }
        }),
        createField('Tech Stack', proj.techStack, 'e.g. Go, React, PostgreSQL', {
          blurCat: 'proj.techStack',
          onChange: (val) => {
            proj.techStack = val;
          }
        }),
        createField('Live URL', proj.liveUrl, 'https://...', {
          type: 'url',
          blurCat: 'proj.urls',
          onChange: (val) => {
            proj.liveUrl = val;
          }
        }),
        createField('Repository URL', proj.repoUrl, 'https://github.com/...', {
          type: 'url',
          blurCat: 'proj.urls',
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
          blurCat: 'proj.description',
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
        removeItemWithUndo(
          state.profile.certifications,
          idx,
          cert.name.trim() || 'certification',
          renderCertificationsEditor
        );
      });
      header.append(title, delBtn);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      grid.append(
        createField('Certification Name', cert.name, 'e.g. AWS Solutions Architect', {
          blurCat: 'cert.name',
          onChange: (val) => {
            cert.name = val;
            title.textContent = val.trim() || `Certification ${idx + 1}`;
          }
        }),
        createField('Issuing Organization', cert.issuer, 'e.g. Amazon Web Services', {
          blurCat: 'cert.issuer',
          onChange: (val) => {
            cert.issuer = val;
          }
        }),
        createField('Issue Date', cert.issueDate, 'YYYY-MM-DD', {
          datePicker: true,
          blurCat: 'cert.issueDate',
          onChange: (val) => {
            cert.issueDate = val;
          }
        }),
        createField('Credential ID', cert.credentialId, 'Optional ID', {
          blurCat: 'cert.credentialId',
          onChange: (val) => {
            cert.credentialId = val;
          }
        })
      );

      const urlField = createField('Credential URL', cert.credentialUrl, 'https://...', {
        type: 'url',
        blurCat: 'cert.credentialUrl',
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

  function renderPromptVariantsEditor() {
    if (!els.promptVariantsList) return;
    els.promptVariantsList.replaceChildren();
    const variants = state.profile.prompts.variants || [];
    variants.forEach((v, idx) => {
      const card = document.createElement('div');
      card.className = 'subcard';

      const header = document.createElement('div');
      header.className = 'subcard-header';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = `${v.label.trim() || `Variant ${idx + 1}`} (${v.target === 'strengths' ? 'Strengths' : 'Why Join'})`;
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        removeItemWithUndo(
          state.profile.prompts.variants,
          idx,
          v.label.trim() || 'variant',
          renderPromptVariantsEditor
        );
      });
      header.append(title, delBtn);

      const targetSelectWrap = document.createElement('div');
      targetSelectWrap.className = 'field';
      const targetLbl = document.createElement('label');
      targetLbl.textContent = 'Applies To Prompt';
      const targetBtn = document.createElement('button');
      targetBtn.type = 'button';
      targetBtn.className = 'btn btn-sm btn-secondary';
      targetBtn.textContent = v.target === 'strengths' ? "What I'm Good At" : 'Why I Want to Join';
      targetBtn.addEventListener('click', () => {
        v.target = v.target === 'strengths' ? 'whyJoin' : 'strengths';
        renderPromptVariantsEditor();
        scheduleProfileSave();
      });
      targetSelectWrap.append(targetLbl, targetBtn);

      card.append(
        header,
        createField('Variant Label', v.label, 'e.g. Startup / Enterprise / AI Focus', {
          blurCat: 'prompts.custom',
          onChange: (val) => {
            v.label = val;
            title.textContent = `${val.trim() || `Variant ${idx + 1}`} (${v.target === 'strengths' ? 'Strengths' : 'Why Join'})`;
          }
        }),
        targetSelectWrap,
        createField('Variant Answer', v.answer, 'Write alternate tailored response using {company}, {role}, {topSkills}...', {
          multiline: true,
          rows: 2,
          blurCat: 'prompts.custom',
          onChange: (val) => {
            v.answer = val;
          }
        })
      );
      els.promptVariantsList.appendChild(card);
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
        removeItemWithUndo(
          state.profile.prompts.customPrompts,
          idx,
          cp.title.trim() || 'prompt',
          renderCustomPromptsEditor
        );
      });
      header.append(title, delBtn);

      card.append(
        header,
        createField('Prompt Title / Question', cp.title, 'e.g. Tell me about yourself', {
          blurCat: 'prompts.custom',
          onChange: (val) => {
            cp.title = val;
            title.textContent = val.trim() || `Prompt ${idx + 1}`;
          }
        }),
        createField('Answer', cp.answer, 'Your saved response...', {
          multiline: true,
          rows: 2,
          blurCat: 'prompts.custom',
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

  function focusFirstInputInCard(cardEl) {
    if (!cardEl) return;
    const inp = cardEl.querySelector('input:not([type="hidden"]):not([type="date"]), textarea');
    if (inp && typeof inp.focus === 'function') {
      inp.focus();
    }
  }

  function renderKeyValueList(containerEl, list, placeholders) {
    if (!containerEl) return;
    const ph = placeholders || {};
    containerEl.replaceChildren();
    const safeList = Array.isArray(list) ? list : [];
    safeList.forEach((cf, idx) => {
      const card = document.createElement('div');
      card.className = 'subcard';

      const header = document.createElement('div');
      header.className = 'subcard-header';
      const titleGroup = document.createElement('div');
      titleGroup.className = 'subcard-title-group';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = (cf.label || '').trim() || `Field ${idx + 1}`;
      titleGroup.appendChild(title);

      attachCardDragReorder(card, titleGroup, safeList, idx, () =>
        renderKeyValueList(containerEl, safeList, ph)
      );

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
          const prev = safeList[idx - 1];
          safeList[idx - 1] = cf;
          safeList[idx] = prev;
          renderKeyValueList(containerEl, safeList, ph);
          scheduleProfileSave();
        });
        btnRow.appendChild(upBtn);
      }

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        removeItemWithUndo(
          safeList,
          idx,
          (cf.label || '').trim() || 'field',
          () => renderKeyValueList(containerEl, safeList, ph)
        );
      });
      btnRow.appendChild(delBtn);

      header.append(titleGroup, btnRow);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      const kvBlurCat = ph.blurCat || 'custom.fields';
      grid.append(
        createField('Label', cf.label, ph.label || 'e.g. Notice Period / Expected CTC', {
          blurCat: kvBlurCat,
          onChange: (val) => {
            cf.label = val;
            title.textContent = val.trim() || `Field ${idx + 1}`;
          }
        }),
        createField('Value', cf.value, ph.value || 'e.g. Immediate / 30 days', {
          multiline: Boolean(ph.multiline),
          rows: 2,
          blurCat: kvBlurCat,
          onChange: (val) => {
            cf.value = val;
          }
        })
      );

      card.append(header, grid);
      containerEl.appendChild(card);
    });
    applySensitiveEditLocks(Boolean(state.settings && state.settings.privacyBlur));
  }

  function renderCustomFieldsEditor() {
    if (!Array.isArray(state.profile.customFields)) {
      state.profile.customFields = [];
    }
    renderKeyValueList(els.customFieldsList, state.profile.customFields);
  }

  function renderExtraSectionsEditor() {
    if (!els.extraSectionsList) return;
    els.extraSectionsList.replaceChildren();
    if (!Array.isArray(state.profile.extraSections)) {
      state.profile.extraSections = [];
    }
    const sections = state.profile.extraSections;
    sections.forEach((sec, idx) => {
      if (!Array.isArray(sec.items)) {
        sec.items = [];
      }
      const card = document.createElement('div');
      card.className = 'subcard';
      card.setAttribute('data-extra-section-id', sec.id || '');

      const header = document.createElement('div');
      header.className = 'subcard-header';
      const titleGroup = document.createElement('div');
      titleGroup.className = 'subcard-title-group';
      const title = document.createElement('h3');
      title.className = 'subcard-title';
      title.textContent = (sec.title || '').trim() || `Custom Section ${idx + 1}`;
      titleGroup.appendChild(title);

      attachCardDragReorder(card, titleGroup, sections, idx, renderExtraSectionsEditor);

      const btnRow = document.createElement('div');
      btnRow.className = 'section-actions';

      const itemsContainer = document.createElement('div');
      itemsContainer.className = 'repeatable-list';
      const itemPlaceholders = {
        label: 'Field (e.g. Event / Paper)',
        value: 'Value / Details',
        blurCat: 'custom.sections'
      };

      const addItemBtn = document.createElement('button');
      addItemBtn.type = 'button';
      addItemBtn.className = 'btn btn-sm btn-secondary';
      addItemBtn.textContent = '+ Add Item';
      addItemBtn.addEventListener('click', () => {
        if (!Array.isArray(sec.items)) sec.items = [];
        sec.items.push({ id: uniqueId('ext-item'), label: '', value: '' });
        renderKeyValueList(itemsContainer, sec.items, itemPlaceholders);
        focusFirstInputInCard(itemsContainer.lastElementChild);
        scheduleProfileSave();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        removeItemWithUndo(
          sections,
          idx,
          (sec.title || '').trim() || 'custom section',
          renderExtraSectionsEditor
        );
      });

      btnRow.append(addItemBtn, delBtn);
      header.append(titleGroup, btnRow);

      const titleField = createField(
        'Section Title',
        sec.title,
        'e.g. Hackathons, Publications, Volunteering',
        {
          blurCat: 'custom.sections',
          onChange: (val) => {
            sec.title = val;
            title.textContent = val.trim() || `Custom Section ${idx + 1}`;
          }
        }
      );

      renderKeyValueList(itemsContainer, sec.items, itemPlaceholders);

      card.append(header, titleField, itemsContainer);
      els.extraSectionsList.appendChild(card);
    });
    applySensitiveEditLocks(Boolean(state.settings && state.settings.privacyBlur));
  }

  function renderSectionCustomFieldsEditors() {
    if (!state.profile.sectionCustomFields || typeof state.profile.sectionCustomFields !== 'object') {
      state.profile.sectionCustomFields = Core.normalizeProfile({}).sectionCustomFields;
    }
    const scf = state.profile.sectionCustomFields;
    for (const key of Core.SECTION_CUSTOM_KEYS) {
      const container = $(`secCustom_${key}`);
      if (!Array.isArray(scf[key])) scf[key] = [];
      renderKeyValueList(container, scf[key], {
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
    if (opts.eduSectionKey) {
      card.setAttribute('data-edu-section', opts.eduSectionKey);
    }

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
          blurCat: 'edu.degree',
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
        blurCat: 'edu.institution',
        onChange: (val) => {
          eduObj.institution = val;
        }
      }),
      createField('Location', eduObj.location, 'e.g. Bengaluru, Karnataka', {
        blurCat: 'edu.location',
        onChange: (val) => {
          eduObj.location = val;
        }
      }),
      createField('Degree', eduObj.degree, opts.degreePlaceholder || 'e.g. 10th / 12th / B.Tech', {
        blurCat: 'edu.degree',
        onChange: (val) => {
          eduObj.degree = val;
        }
      }),
      createField('Branch / Stream', eduObj.branch, opts.branchPlaceholder || 'e.g. Science / CSE', {
        blurCat: 'edu.degree',
        onChange: (val) => {
          eduObj.branch = val;
        }
      }),
      createField('Date of Joining', eduObj.joiningDate, 'YYYY-MM-DD (e.g. 2019-08-01)', {
        datePicker: true,
        blurCat: 'edu.dates',
        onChange: (val) => {
          eduObj.joiningDate = val;
        }
      }),
      createField('Date of Passing', eduObj.passingDate, 'YYYY-MM-DD (e.g. 2023-05-30)', {
        datePicker: true,
        blurCat: 'edu.dates',
        onChange: (val) => {
          eduObj.passingDate = val;
        }
      })
    );

    const scoreField = createField('CGPA or Percentage', eduObj.score, 'e.g. 8.92 CGPA or 95.4%', {
      blurCat: 'edu.score',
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
        blurCat: 'edu.subjectMarks',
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
        eduSectionKey: 'tenth',
        institutionPlaceholder: 'School / Board name',
        degreePlaceholder: 'e.g. Class 10th (CBSE / ICSE)',
        branchPlaceholder: 'e.g. General'
      }),
      createEducationCard('12th Standard', ed.twelfth, {
        eduSectionKey: 'twelfth',
        institutionPlaceholder: 'School / Junior College',
        degreePlaceholder: 'e.g. Class 12th (CBSE / ISC)',
        branchPlaceholder: 'e.g. PCM / Commerce'
      }),
      createEducationCard('University / College', ed.college, {
        eduSectionKey: 'college',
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
            removeItemWithUndo(
              ed.additional,
              idx,
              extra.level.trim() || fallback,
              renderEducationEditor
            );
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
    updateCharCounterEl(els.whyJoinCounter, p.prompts.whyJoin);
    updateCharCounterEl(els.strengthsCounter, p.prompts.strengths);
  }

  function renderAllEditors() {
    syncStaticInputsFromProfile();
    renderOtherLinksEditor();
    renderEducationEditor();
    renderExperiencesEditor();
    renderProjectsEditor();
    renderOssEditor();
    renderCertificationsEditor();
    renderPromptVariantsEditor();
    renderCustomPromptsEditor();
    renderCustomFieldsEditor();
    renderExtraSectionsEditor();
    renderSectionCustomFieldsEditors();
    tagEditBlurCategories();
    applySensitiveEditLocks(Boolean(state.settings && state.settings.privacyBlur));
    applyHiddenSectionsUi();
  }

  function getProfilesMetaSignature(store) {
    if (!store || !Array.isArray(store.profiles)) return '';
    return `${store.activeProfileId || ''}|${store.profiles.map((p) => `${p.id}:${p.name}`).join(',')}`;
  }

  function recordSyncedStoreState(store) {
    const active =
      store && Array.isArray(store.profiles)
        ? store.profiles.find((p) => p.id === store.activeProfileId) || store.profiles[0]
        : null;
    state.lastSyncedUpdatedAt = (active && active.data && active.data.updatedAt) || '';
    state.lastSyncedProfileNamesSig = getProfilesMetaSignature(store);
  }

  function scheduleProfileSave() {
    state.profileDirty = true;
    els.saveStatus.textContent = 'Saving...';
    els.saveStatus.classList.add('saving');
    updateIndexCount();
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => {
      state.saveTimer = null;
      persistProfileNow();
    }, 220);
  }

  async function persistProfileNow(forceImmediate) {
    clearTimeout(state.saveTimer);
    state.saveTimer = null;
    if (forceImmediate) {
      state.profileDirty = true;
    }
    if (state.saveInFlightPromise) {
      state.profileDirty = true;
      return state.saveInFlightPromise;
    }

    state.saveInFlightPromise = (async () => {
      try {
        while (true) {
          state.profileDirty = false;
          const active = getActiveProfileEntry();
          if (active) active.data = state.profile;
          const targetProfileId = state.profilesStore.activeProfileId;
          const saved = await Storage.saveProfile(state.profile);
          if (state.profilesStore.activeProfileId === targetProfileId) {
            // Keep live object & nested array references intact so Edit closures never detach
            state.profile.updatedAt = saved.updatedAt;
            if (active) active.data = state.profile;
            recordSyncedStoreState(state.profilesStore);
          }
          if (!state.profileDirty) break;
        }
        els.saveStatus.textContent = 'Saved';
        els.saveStatus.classList.remove('saving');
        updateIndexCount();
      } catch {
        els.saveStatus.textContent = 'Save error';
        showToast('Could not save profile changes', true);
      } finally {
        state.saveInFlightPromise = null;
      }
    })();

    return state.saveInFlightPromise;
  }

  async function flushProfileSave() {
    if (state.saveTimer) {
      clearTimeout(state.saveTimer);
      state.saveTimer = null;
      state.profileDirty = true;
    }
    if (state.profileDirty || state.saveInFlightPromise) {
      await persistProfileNow();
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

  function renderDuplicateBanner(bannerEl, matches) {
    if (!bannerEl) return;
    if (!Array.isArray(matches) || matches.length === 0) {
      bannerEl.classList.add('hidden');
      bannerEl.textContent = '';
      return;
    }
    const latest = matches[0];
    const datePart = latest.appliedAt ? ` on ${latest.appliedAt.slice(0, 10)}` : '';
    const rolePart = latest.role ? ` (${latest.role})` : '';
    bannerEl.textContent = `Already logged: ${latest.company}${rolePart}${datePart} · Status: ${latest.status || 'Applied'}`;
    bannerEl.classList.remove('hidden');
  }

  function updateDuplicateWarnings() {
    const tabMatches = Storage.findDuplicateApplications(state.appliedLog, {
      url: state.activeTabUrl,
      company: state.context.company,
      role: state.context.role
    });
    renderDuplicateBanner(els.duplicateWarningBanner, tabMatches);

    if (els.appliedDuplicateBanner) {
      const comp = $('appliedCompanyInput') ? $('appliedCompanyInput').value : '';
      const role = $('appliedRoleInput') ? $('appliedRoleInput').value : '';
      const url = $('appliedUrlInput') ? $('appliedUrlInput').value : '';
      const formMatches =
        comp || url ? Storage.findDuplicateApplications(state.appliedLog, { company: comp, role, url }) : [];
      renderDuplicateBanner(els.appliedDuplicateBanner, formMatches);
    }
  }

  function renderAppliedStats() {
    if (!els.appliedStatsRow) return;
    const stats = Storage.computeAppliedStats(state.appliedLog);
    els.appliedStatsRow.replaceChildren();
    const cards = [
      { label: 'Total', value: String(stats.total) },
      { label: 'Last 7 Days', value: String(stats.last7Days) },
      { label: 'Response Rate', value: `${stats.responseRatePct}%` },
      { label: 'Follow-ups Due', value: String(stats.dueFollowUps) }
    ];
    cards.forEach((c) => {
      const box = document.createElement('div');
      box.className = 'applied-stat-box';
      const val = document.createElement('span');
      val.className = 'applied-stat-value';
      val.textContent = c.value;
      const lbl = document.createElement('span');
      lbl.className = 'applied-stat-label';
      lbl.textContent = c.label;
      box.append(val, lbl);
      els.appliedStatsRow.appendChild(box);
    });
  }

  function renderAppliedFilterChips(allList, todayStr) {
    if (!els.appliedFilterChips) return;
    els.appliedFilterChips.replaceChildren();
    const dueCount = allList.filter(
      (it) =>
        it.followUpDate &&
        it.followUpDate <= todayStr &&
        it.status !== 'Offer' &&
        it.status !== 'Rejected'
    ).length;
    const filters = [
      { id: 'all', label: `All (${allList.length})` },
      ...Storage.APPLICATION_STATUSES.map((st) => ({
        id: st,
        label: `${st} (${allList.filter((it) => (it.status || 'Applied') === st).length})`
      })),
      { id: 'due', label: `Due (${dueCount})` }
    ];
    filters.forEach((f) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = state.appliedFilterStatus === f.id;
      btn.className = `blur-chip${active ? ' active' : ''}`;
      btn.textContent = f.label;
      btn.addEventListener('click', () => {
        state.appliedFilterStatus = f.id;
        renderAppliedLog();
      });
      els.appliedFilterChips.appendChild(btn);
    });
  }

  function createAppliedCardElement(item, blurFlags, todayStr) {
    const card = document.createElement('div');
    card.className = 'applied-card';
    card.setAttribute('role', 'listitem');

    const info = document.createElement('div');
    info.className = 'applied-info';

    const comp = document.createElement('div');
    comp.className = 'applied-company';
    comp.textContent = item.role ? `${item.company} — ${item.role}` : item.company;
    if (blurFlags.company) comp.setAttribute('data-sensitive', 'true');

    const meta = document.createElement('div');
    meta.className = 'applied-meta';
    const dateLabel = item.appliedAt ? item.appliedAt.slice(0, 10) : '';
    meta.textContent = [item.profileName || 'Default', dateLabel].filter(Boolean).join(' · ');
    if (blurFlags.meta) meta.setAttribute('data-sensitive', 'true');

    info.append(comp, meta);

    if (Array.isArray(item.stageHistory) && item.stageHistory.length > 1) {
      const trail = document.createElement('div');
      trail.className = 'applied-stage-trail';
      trail.textContent = item.stageHistory
        .map((st) => `${st.status} (${(st.at || '').slice(5, 10)})`)
        .join(' → ');
      info.appendChild(trail);
    }

    const safeUrl = safeHttpUrl(item.url);
    if (safeUrl) {
      const link = document.createElement('a');
      link.className = 'applied-url';
      link.href = safeUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = safeUrl;
      if (blurFlags.url) link.setAttribute('data-sensitive', 'true');
      info.appendChild(link);
    }

    if (item.notes) {
      const notesEl = document.createElement('div');
      notesEl.className = 'applied-notes-text';
      notesEl.textContent = item.notes;
      info.appendChild(notesEl);
    }

    const actions = document.createElement('div');
    actions.className = 'applied-actions';

    const notesBtn = document.createElement('button');
    notesBtn.type = 'button';
    notesBtn.className = 'applied-followup-btn';
    notesBtn.textContent = item.notes ? 'Edit Note' : '+ Note';
    notesBtn.title = 'Add recruiter, referral, salary, or interview notes';
    notesBtn.addEventListener('click', async () => {
      const nextNotes = await openAppDialog({
        title: `Application Notes (${item.company})`,
        message: 'Add recruiter contact, referral, compensation, or interview feedback:',
        showInput: true,
        defaultValue: item.notes || '',
        placeholder: 'e.g. Referred by Alex · Round 1 on Friday',
        confirmLabel: 'Save Notes'
      });
      if (nextNotes === null) return;
      item.notes = nextNotes.trim();
      state.appliedLog = await Storage.saveAppliedLog(state.appliedLog);
      renderAppliedLog();
    });

    const followBtn = document.createElement('button');
    followBtn.type = 'button';
    const isDue = Boolean(
      item.followUpDate &&
        item.followUpDate <= todayStr &&
        item.status !== 'Offer' &&
        item.status !== 'Rejected'
    );
    followBtn.className = `applied-followup-btn${isDue ? ' due' : ''}`;
    followBtn.textContent = item.followUpDate ? `Follow-up ${item.followUpDate.slice(5)}` : '+ Reminder';
    followBtn.title = 'Set follow-up date';
    followBtn.addEventListener('click', async () => {
      const nextDate = await openAppDialog({
        title: `Follow-up Date (${item.company})`,
        message: 'Type a date (YYYY-MM-DD) or pick from calendar (leave blank to clear):',
        showInput: true,
        showDatePicker: true,
        defaultValue: item.followUpDate || '',
        placeholder: 'YYYY-MM-DD',
        confirmLabel: 'Save Date'
      });
      if (nextDate === null) return;
      item.followUpDate = nextDate.trim();
      state.appliedLog = await Storage.saveAppliedLog(state.appliedLog);
      renderAppliedLog();
    });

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
        if (item.status !== st) {
          item.status = st;
          item.stageHistory = Array.isArray(item.stageHistory) ? item.stageHistory : [];
          item.stageHistory.push({ status: st, at: new Date().toISOString() });
        }
        closeAllAppliedStatusMenus();
        state.appliedLog = await Storage.saveAppliedLog(state.appliedLog);
        renderAppliedLog();
        showToast(`Status: ${st}`);
      });
      statusMenu.appendChild(optBtn);
    });

    statusBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      closeAllCustomSelects();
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
    delBtn.addEventListener('click', () => {
      const idx = state.appliedLog.indexOf(item);
      if (idx < 0) return;
      removeItemWithUndo(
        state.appliedLog,
        idx,
        item.company || 'application',
        renderAppliedLog,
        () => {
          Storage.saveAppliedLog(state.appliedLog).then((saved) => {
            state.appliedLog = saved;
          });
        }
      );
    });

    actions.append(notesBtn, followBtn, statusWrap, delBtn);
    card.append(info, actions);
    return card;
  }

  function renderAppliedLog() {
    const allList = state.appliedLog || [];
    els.appliedCount.textContent = `${allList.length} ${allList.length === 1 ? 'application' : 'applications'}`;
    renderAppliedStats();
    updateDuplicateWarnings();
    const todayStr = new Date().toISOString().slice(0, 10);
    renderAppliedFilterChips(allList, todayStr);

    const q = (state.appliedSearchQuery || '').trim().toLowerCase();
    const list = allList.filter((item) => {
      if (state.appliedFilterStatus === 'due') {
        const isDue = Boolean(
          item.followUpDate &&
            item.followUpDate <= todayStr &&
            item.status !== 'Offer' &&
            item.status !== 'Rejected'
        );
        if (!isDue) return false;
      } else if (state.appliedFilterStatus !== 'all') {
        if ((item.status || 'Applied') !== state.appliedFilterStatus) return false;
      }
      if (!q) return true;
      const hay = `${item.company} ${item.role} ${item.notes} ${item.profileName} ${item.url}`.toLowerCase();
      return hay.includes(q);
    });

    els.appliedList.replaceChildren();
    if (els.appliedKanbanBoard) els.appliedKanbanBoard.replaceChildren();

    if (els.appliedViewToggleBtn) {
      els.appliedViewToggleBtn.textContent = state.appliedViewMode === 'board' ? 'List' : 'Board';
    }

    if (list.length === 0) {
      els.appliedList.classList.add('hidden');
      if (els.appliedKanbanBoard) els.appliedKanbanBoard.classList.add('hidden');
      els.appliedEmptyState.classList.remove('hidden');
      return;
    }

    els.appliedEmptyState.classList.add('hidden');

    const blurSet = getBlurFieldsSet();
    const blurFlags = {
      company: blurSet.has('applied.company'),
      meta: blurSet.has('applied.meta'),
      url: blurSet.has('applied.url')
    };

    if (state.appliedViewMode === 'board' && els.appliedKanbanBoard) {
      els.appliedList.classList.add('hidden');
      els.appliedKanbanBoard.classList.remove('hidden');
      Storage.APPLICATION_STATUSES.forEach((statusName) => {
        const col = document.createElement('div');
        col.className = 'kanban-col';
        const colItems = list.filter((it) => (it.status || 'Applied') === statusName);
        const head = document.createElement('div');
        head.className = 'kanban-col-head';
        const title = document.createElement('span');
        title.textContent = statusName;
        const countBadge = document.createElement('span');
        countBadge.className = 'kanban-col-count';
        countBadge.textContent = String(colItems.length);
        head.append(title, countBadge);
        col.appendChild(head);
        colItems.forEach((it) => {
          col.appendChild(createAppliedCardElement(it, blurFlags, todayStr));
        });
        els.appliedKanbanBoard.appendChild(col);
      });
      return;
    }

    if (els.appliedKanbanBoard) els.appliedKanbanBoard.classList.add('hidden');
    els.appliedList.classList.remove('hidden');
    list.forEach((item) => {
      els.appliedList.appendChild(createAppliedCardElement(item, blurFlags, todayStr));
    });
  }

  async function logApplicationEntry(company, role, url, followUpDate) {
    const cleanCompany = String(company || '').trim();
    if (!cleanCompany) {
      showToast('Enter a Company name first', true);
      return;
    }
    const active = getActiveProfileEntry();
    const nowIso = new Date().toISOString();
    const entry = {
      id: uniqueId('app'),
      company: cleanCompany,
      role: String(role || '').trim(),
      url: safeHttpUrl(url),
      profileName: active ? active.name : 'Default',
      status: 'Applied',
      appliedAt: nowIso,
      followUpDate: typeof followUpDate === 'string' ? followUpDate.trim() : '',
      notes: '',
      stageHistory: [{ status: 'Applied', at: nowIso }]
    };
    state.appliedLog.unshift(entry);
    state.appliedLog = await Storage.saveAppliedLog(state.appliedLog);
    renderAppliedLog();
    showToast(`Logged ${cleanCompany}`);
  }

  async function detectJobInfoIntoTarget(targetMode) {
    const tab = await getScriptableActiveTab('Detect Page');
    if (!tab) return;
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: Autofill.extractJobInfoFromTab
      });
      const info = (results && results[0] && results[0].result) || {};
      if (targetMode === 'applied') {
        if ($('appliedCompanyInput') && info.company) $('appliedCompanyInput').value = info.company;
        if ($('appliedRoleInput') && info.role) $('appliedRoleInput').value = info.role;
        if ($('appliedUrlInput') && info.url) $('appliedUrlInput').value = info.url;
        updateDuplicateWarnings();
      } else {
        if (info.company) {
          state.context.company = info.company;
          els.ctxCompany.value = info.company;
        }
        if (info.role) {
          state.context.role = info.role;
          els.ctxRole.value = info.role;
        }
        if (info.url) state.activeTabUrl = info.url;
        scheduleContextSave();
        updateContextIndicator();
        updateDuplicateWarnings();
        renderIndexList();
      }
      showToast(info.company ? `Detected ${info.company}` : 'Extracted page details');
    } catch {
      showToast('Cannot inspect this page (restricted URL)', true);
    }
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

  async function requestOriginsPermission(origins) {
    if (typeof chrome === 'undefined' || !chrome.permissions || !chrome.permissions.request) {
      return true;
    }
    return new Promise((resolve) => {
      try {
        chrome.permissions.request({ origins }, (granted) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            resolve(false);
            return;
          }
          resolve(Boolean(granted));
        });
      } catch {
        resolve(false);
      }
    });
  }

  async function addAllowedSuggestDomain(rawHost) {
    const host = Storage.normalizeDomainHost(rawHost);
    if (!host) {
      showToast('Enter a valid domain (e.g. greenhouse.io)', true);
      return;
    }
    const granted = await requestOriginsPermission([`https://${host}/*`, `https://*.${host}/*`]);
    if (!granted) {
      showToast('Site permission not granted', true);
      return;
    }
    const current = Array.isArray(state.settings.allowedSuggestDomains)
      ? state.settings.allowedSuggestDomains
      : [];
    const next = Array.from(new Set([...current, host]));
    await updateSetting({
      formSuggestMode: state.settings.formSuggestMode === 'off' ? 'selected_sites' : state.settings.formSuggestMode,
      allowedSuggestDomains: next
    });
    showToast(`Enabled form suggestions on ${host}`);
  }

  async function removeAllowedSuggestDomain(host) {
    const current = Array.isArray(state.settings.allowedSuggestDomains)
      ? state.settings.allowedSuggestDomains
      : [];
    await updateSetting({
      allowedSuggestDomains: current.filter((d) => d !== host)
    });
  }

  function renderSuggestSiteLists() {
    const s = state.settings || Storage.DEFAULT_SETTINGS;
    const mode = s.formSuggestMode || 'off';
    const allowed = Array.isArray(s.allowedSuggestDomains) ? s.allowedSuggestDomains : [];
    const ignored = Array.isArray(s.ignoredSuggestDomains) ? s.ignoredSuggestDomains : [];

    if (els.allowedSuggestRow) {
      els.allowedSuggestRow.classList.toggle('hidden', mode !== 'selected_sites');
    }
    if (els.atsPresetChips && Array.isArray(Storage.SUGGEST_ATS_PRESETS)) {
      const allowedSet = new Set(allowed);
      els.atsPresetChips.replaceChildren();
      Storage.SUGGEST_ATS_PRESETS.forEach((host) => {
        const active = allowedSet.has(host);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `blur-chip${active ? ' active' : ''}`;
        btn.textContent = active ? `✓ ${host}` : `+ ${host}`;
        btn.addEventListener('click', () => {
          if (active) {
            removeAllowedSuggestDomain(host);
          } else {
            addAllowedSuggestDomain(host);
          }
        });
        els.atsPresetChips.appendChild(btn);
      });
    }
    if (els.allowedSuggestList) {
      const presetSet = new Set(Storage.SUGGEST_ATS_PRESETS || []);
      const customAllowed = allowed.filter((d) => !presetSet.has(d));
      els.allowedSuggestList.replaceChildren();
      customAllowed.forEach((host) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'blur-chip active';
        chip.title = `Remove ${host}`;
        chip.textContent = `✓ ${host} ×`;
        chip.addEventListener('click', () => removeAllowedSuggestDomain(host));
        els.allowedSuggestList.appendChild(chip);
      });
    }
    if (els.ignoredSuggestRow && els.ignoredSuggestList) {
      els.ignoredSuggestRow.classList.toggle('hidden', ignored.length === 0);
      els.ignoredSuggestList.replaceChildren();
      ignored.forEach((host) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'blur-chip';
        chip.title = `Allow form suggestions on ${host} again`;
        chip.textContent = `${host} ×`;
        chip.addEventListener('click', () => {
          updateSetting({
            ignoredSuggestDomains: ignored.filter((d) => d !== host)
          });
        });
        els.ignoredSuggestList.appendChild(chip);
      });
    }
  }

  async function handleFillCurrentPage() {
    if (!Autofill) return;
    const tab = await getScriptableActiveTab('Fill');
    if (!tab) return;
    try {
      const s = state.settings || {};
      if (s.autofillOverwrite && s.confirmOverwriteFill) {
        const proceed = await openAppDialog({
          title: 'Overwrite Existing Form Values?',
          message: 'This will replace inputs that already have text on this page.',
          confirmLabel: 'Overwrite & Fill'
        });
        if (!proceed) return;
      }
      const renderCtx = getRenderContext();
      const rawValues = Autofill.buildAutofillValues(state.profile, renderCtx);
      // Apply active prompt tone variant if selected on Index card
      if (Array.isArray(state.profile.prompts.variants)) {
        ['whyJoin', 'strengths'].forEach((k) => {
          const vid = state.activePromptVariants[k];
          if (vid && vid !== 'default') {
            const matchedVar = state.profile.prompts.variants.find((v) => v.id === vid && v.target === k);
            if (matchedVar && matchedVar.answer) {
              rawValues[k] = Core.applyTemplate(matchedVar.answer, renderCtx, state.profile).trim();
            }
          }
        });
      }
      const values = Autofill.filterAutofillValues(
        rawValues,
        s,
        Array.from(getBlurFieldsSet())
      );
      const rules = Autofill.getSerializableRules();
      const customRules = Autofill.buildCustomMappingRules(
        state.profile,
        s,
        renderCtx,
        Array.from(getBlurFieldsSet())
      );
      const fillOptions = {
        overwriteExisting: Boolean(s.autofillOverwrite),
        preferRawPhone: Boolean(s.autofillPhoneDigits),
        customRules
      };
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: Autofill.runPageAutofillInTab,
        args: [values, rules, fillOptions]
      });
      const res = results && results[0] && results[0].result;
      const count = res && typeof res.filledCount === 'number' ? res.filledCount : 0;
      const unmatchedLabels = (res && Array.isArray(res.unmatchedLabels) ? res.unmatchedLabels : []).slice(0, 6);
      renderAutofillReportBanner(count, unmatchedLabels);
      if (count > 0) {
        if (s.autoLogOnFill) {
          let hostCompany = state.context.company.trim();
          if (!hostCompany && tab.url) {
            try {
              hostCompany = new URL(tab.url).hostname.replace(/^www\./, '');
            } catch {
              hostCompany = '';
            }
          }
          if (hostCompany) {
            await logApplicationEntry(hostCompany, state.context.role, tab.url);
          }
        }
        showToast(`Filled ${count} ${count === 1 ? 'field' : 'fields'}`);
        if (s.closePopupAfterFill && !document.body.classList.contains('full-mode')) {
          setTimeout(() => window.close(), 350);
        }
      } else {
        showToast(
          fillOptions.overwriteExisting
            ? 'No matching fields found on page'
            : 'No matching empty fields found on page'
        );
      }
    } catch {
      showToast('Cannot autofill this page (restricted URL)', true);
    }
  }

  function scheduleContextSave() {
    state.contextDirty = true;
    clearTimeout(state.contextSaveTimer);
    state.contextSaveTimer = setTimeout(() => {
      flushContextSave();
    }, 200);
  }

  async function flushContextSave() {
    if (state.contextSaveTimer) {
      clearTimeout(state.contextSaveTimer);
      state.contextSaveTimer = null;
      state.contextDirty = true;
    }
    if (!state.contextDirty) return;
    state.contextDirty = false;
    try {
      await Storage.saveContext(state.context);
    } catch {
      // Ignore context save failures cleanly
    }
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
    if (els.openSidePanelBtn) {
      els.openSidePanelBtn.addEventListener('click', openSidePanelView);
    }
    if (els.openHelpBtn) {
      els.openHelpBtn.addEventListener('click', openHelpModal);
    }
    if (els.closeHelpModalBtn) {
      els.closeHelpModalBtn.addEventListener('click', closeHelpModal);
    }
    if (els.helpModalBackdrop) {
      els.helpModalBackdrop.addEventListener('click', (ev) => {
        if (ev.target === els.helpModalBackdrop) closeHelpModal();
      });
    }
    if (els.whatsNewDismissBtn) {
      els.whatsNewDismissBtn.addEventListener('click', () => {
        updateSetting({ lastSeenVersion: getExtensionVersion() });
      });
    }
    if (els.whatsNewLearnBtn) {
      els.whatsNewLearnBtn.addEventListener('click', () => {
        updateSetting({ lastSeenVersion: getExtensionVersion() });
        openHelpModal();
      });
    }
    if (els.autofillReportCloseBtn && els.autofillReportBanner) {
      els.autofillReportCloseBtn.addEventListener('click', () => {
        els.autofillReportBanner.classList.add('hidden');
      });
    }
    if (els.appliedViewToggleBtn) {
      els.appliedViewToggleBtn.addEventListener('click', () => {
        state.appliedViewMode = state.appliedViewMode === 'board' ? 'list' : 'board';
        renderAppliedLog();
      });
    }
    if (els.appliedSearchInput) {
      els.appliedSearchInput.addEventListener('input', () => {
        state.appliedSearchQuery = els.appliedSearchInput.value;
        renderAppliedLog();
      });
    }
    if (els.saveSnapshotBtn) {
      els.saveSnapshotBtn.addEventListener('click', async () => {
        await flushProfileSave();
        const active = getActiveProfileEntry();
        await Storage.createSnapshot('Manual Snapshot', state.profile, active ? active.name : 'Default');
        await renderSnapshotsList();
        showToast('Saved local restore snapshot');
      });
    }
    if (els.addOutreachBtn && els.outreachMenu && Array.isArray(Core.OUTREACH_STARTERS)) {
      els.outreachMenu.replaceChildren();
      Core.OUTREACH_STARTERS.forEach((tpl) => {
        const itemBtn = document.createElement('button');
        itemBtn.type = 'button';
        itemBtn.className = 'more-menu-item';
        itemBtn.role = 'menuitem';
        itemBtn.textContent = tpl.label;
        itemBtn.addEventListener('click', () => {
          closeDropdownMenu(els.outreachMenu, els.addOutreachBtn);
          if (!Array.isArray(state.profile.prompts.customPrompts)) {
            state.profile.prompts.customPrompts = [];
          }
          state.profile.prompts.customPrompts.push({
            id: uniqueId('prm'),
            title: tpl.title,
            answer: tpl.answer
          });
          renderCustomPromptsEditor();
          scheduleProfileSave();
          showToast(`Added ${tpl.label} snippet`);
        });
        els.outreachMenu.appendChild(itemBtn);
      });
      els.addOutreachBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const willOpen = els.outreachMenu.classList.contains('hidden');
        els.outreachMenu.classList.toggle('hidden', !willOpen);
        els.addOutreachBtn.setAttribute('aria-expanded', String(willOpen));
      });
    }

    els.expandLayoutBtn.addEventListener('click', () => {
      const nextWide = !document.body.classList.contains('wide-view');
      updateSetting({ wideView: nextWide });
    });

    els.openSettingsBtn.addEventListener('click', () => {
      closeMoreMenu();
      closeProfileMenu();
      if (state.activeMode === 'settings') {
        closeSettingsView();
      } else {
        openSettingsView();
      }
    });

    els.closeSettingsBtn.addEventListener('click', closeSettingsView);

    if (els.settingsNav) {
      els.settingsNav.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-settings-tab]') : null;
        if (!btn) return;
        setSettingsTab(btn.getAttribute('data-settings-tab'));
      });
    }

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

    if (els.appDialogDatePicker) {
      els.appDialogDatePicker.addEventListener('change', () => {
        if (!els.appDialogDatePicker.value) return;
        els.appDialogInput.value = els.appDialogDatePicker.value;
        els.appDialogInput.focus();
      });
      els.appDialogInput.addEventListener('input', () => {
        const val = els.appDialogInput.value.trim();
        els.appDialogDatePicker.value = /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : '';
      });
    }

    $('newProfileBtn').addEventListener('click', async () => {
      const name = await openAppDialog({
        title: 'New Profile',
        message: 'Create a separate resume/persona (e.g. Backend, ML Engineer).',
        showInput: true,
        placeholder: 'Profile name',
        confirmLabel: 'Create'
      });
      if (!name || !name.trim()) return;
      await flushProfileSave();
      const newId = uniqueId('prof');
      state.profilesStore.profiles.push({
        id: newId,
        name: name.trim(),
        data: Core.createEmptyProfile()
      });
      state.profilesStore.activeProfileId = newId;
      state.profilesStore = await Storage.saveProfilesStore(state.profilesStore);
      state.profile = getActiveProfileEntry().data;
      recordSyncedStoreState(state.profilesStore);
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
      await flushProfileSave();
      const newId = uniqueId('prof');
      state.profilesStore.profiles.push({
        id: newId,
        name: name.trim(),
        data: Core.normalizeProfile(JSON.parse(JSON.stringify(state.profile)))
      });
      state.profilesStore.activeProfileId = newId;
      state.profilesStore = await Storage.saveProfilesStore(state.profilesStore);
      state.profile = getActiveProfileEntry().data;
      recordSyncedStoreState(state.profilesStore);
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
      await flushProfileSave();
      active.name = name.trim();
      state.profilesStore = await Storage.saveProfilesStore(state.profilesStore);
      state.profile = getActiveProfileEntry().data;
      recordSyncedStoreState(state.profilesStore);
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
      await flushProfileSave();
      await saveAutoSnapshotIfNonEmpty(`Deleted Profile "${active.name}"`);
      state.profilesStore.profiles = state.profilesStore.profiles.filter(
        (p) => p.id !== active.id
      );
      state.profilesStore.activeProfileId = state.profilesStore.profiles[0].id;
      state.profilesStore = await Storage.saveProfilesStore(state.profilesStore);
      state.profile = getActiveProfileEntry().data;
      recordSyncedStoreState(state.profilesStore);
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
      await persistProfileNow(true);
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
        await persistProfileNow(true);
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
      if (els.set_dateFormat) {
        els.set_dateFormat.value = state.dateFormat;
        syncCustomSelect(els.set_dateFormat);
      }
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
      const followEl = els.appliedFollowUpInput;
      await logApplicationEntry(
        compEl.value,
        roleEl.value,
        urlEl.value,
        followEl ? followEl.value : ''
      );
      compEl.value = '';
      roleEl.value = '';
      urlEl.value = '';
      if (followEl) followEl.value = '';
    });

    if (els.detectJobBtn) {
      els.detectJobBtn.addEventListener('click', () => detectJobInfoIntoTarget('context'));
    }
    if (els.appliedExtractBtn) {
      els.appliedExtractBtn.addEventListener('click', () => detectJobInfoIntoTarget('applied'));
    }
    ['appliedCompanyInput', 'appliedRoleInput', 'appliedUrlInput'].forEach((id) => {
      const inp = $(id);
      if (inp) inp.addEventListener('input', updateDuplicateWarnings);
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
        if (target.classList.contains('edit-search-hidden')) {
          state.searchQuery = '';
          els.searchInput.value = '';
          els.clearSearchBtn.classList.add('hidden');
          filterEditView();
        }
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

    if (els.topbarOverflowBtn && els.topbarOverflowMenu) {
      els.topbarOverflowBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        closeMoreMenu();
        closeProfileMenu();
        closeAllCustomSelects();
        closeAllAppliedStatusMenus();
        const willOpen = els.topbarOverflowMenu.classList.contains('hidden');
        els.topbarOverflowMenu.classList.toggle('hidden', !willOpen);
        els.topbarOverflowBtn.setAttribute('aria-expanded', String(willOpen));
      });
    }

    if (typeof ResizeObserver === 'function' && els.topbar) {
      let overflowRaf = 0;
      const topbarObserver = new ResizeObserver(() => {
        if (overflowRaf) cancelAnimationFrame(overflowRaf);
        overflowRaf = requestAnimationFrame(() => {
          syncSearchPlacement();
          syncTopbarOverflow();
        });
      });
      topbarObserver.observe(els.topbar);
    }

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
      if (!ev.target || !ev.target.closest || !ev.target.closest('.custom-select-wrap')) {
        closeAllCustomSelects();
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
      if (els.outreachMenuWrap && !els.outreachMenuWrap.contains(ev.target)) {
        closeDropdownMenu(els.outreachMenu, els.addOutreachBtn);
      }
      if (els.topbarOverflowWrap && !els.topbarOverflowWrap.contains(ev.target)) {
        closeDropdownMenu(els.topbarOverflowMenu, els.topbarOverflowBtn);
      }
    });

    document.addEventListener('keydown', (ev) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        if (state.cmdPaletteOpen) {
          closeCommandPalette();
        } else {
          openCommandPalette();
        }
        return;
      }
      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      const isField = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
      if (ev.key === '?' && !isField && !ev.metaKey && !ev.ctrlKey) {
        ev.preventDefault();
        if (els.helpModalBackdrop && !els.helpModalBackdrop.classList.contains('hidden')) {
          closeHelpModal();
        } else {
          openHelpModal();
        }
        return;
      }
      if (ev.key === 'Escape') {
        if (els.helpModalBackdrop && !els.helpModalBackdrop.classList.contains('hidden')) {
          closeHelpModal();
          return;
        }
        if (state.cmdPaletteOpen) {
          closeCommandPalette();
          return;
        }
        if (els.appDialogBackdrop && !els.appDialogBackdrop.classList.contains('hidden')) {
          const isInput = !els.appDialogInput.classList.contains('hidden');
          resolveActiveDialog(isInput ? null : false);
          return;
        }
        if (state.activeMode === 'settings') {
          closeSettingsView();
          return;
        }
        closeMoreMenu();
        closeProfileMenu();
        closeDropdownMenu(els.outreachMenu, els.addOutreachBtn);
        closeDropdownMenu(els.topbarOverflowMenu, els.topbarOverflowBtn);
        closeAllAppliedStatusMenus();
        closeAllCustomSelects();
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
    $('moreCopyEncryptedJsonBtn').addEventListener('click', () => {
      closeMoreMenu();
      copyEncryptedProfileJson();
    });
    $('moreCopyTemplateJsonBtn').addEventListener('click', () => {
      closeMoreMenu();
      copyRawWithToast(Storage.serializeTemplateJson(), 'Copied empty JSON template');
    });

    els.profileForm.addEventListener('scroll', updateScrollspy, { passive: true });
    window.addEventListener('scroll', updateScrollspy, { passive: true });
    window.addEventListener('resize', syncSearchPlacement, { passive: true });

    els.privacyBlurBtn.addEventListener('click', async () => {
      const nextBlur = !document.body.classList.contains('privacy-blur');
      await togglePrivacyBlurWithKey(nextBlur);
    });

    els.profileForm.addEventListener('click', (ev) => {
      if (!state.settings || !state.settings.privacyBlur) return;
      const target = ev.target && ev.target.closest ? ev.target.closest('[data-sensitive-input="true"]') : null;
      if (!target) return;
      ev.preventDefault();
      promptTurnOffPrivacyBlur('Turn off Privacy Blur to view and edit this field.', target);
    });

    els.profileForm.addEventListener('keydown', (ev) => {
      if (!state.settings || !state.settings.privacyBlur) return;
      const target = ev.target && ev.target.closest ? ev.target.closest('[data-sensitive-input="true"]') : null;
      if (!target) return;
      if (ev.key === 'Tab' || ev.key === 'Escape') return;
      ev.preventDefault();
      promptTurnOffPrivacyBlur('Turn off Privacy Blur to view and edit this field.', target);
    });

    els.lockAppBtn.addEventListener('click', async () => {
      const status = await Storage.getAppLockStatus();
      if (status.enabled) {
        await lockVaultNow();
      } else {
        await handleEnableAppLock(false);
      }
    });

    els.enableAppLockBtn.addEventListener('click', () => handleEnableAppLock(false));
    els.changeAppLockBtn.addEventListener('click', () => handleEnableAppLock(true));
    els.lockNowBtn.addEventListener('click', lockVaultNow);
    els.disableAppLockBtn.addEventListener('click', handleDisableAppLock);

    els.settingsEnableLockBtn.addEventListener('click', () => handleEnableAppLock(false));
    els.settingsChangeLockBtn.addEventListener('click', () => handleEnableAppLock(true));
    els.settingsLockNowBtn.addEventListener('click', async () => {
      await lockVaultNow();
    });
    els.settingsDisableLockBtn.addEventListener('click', handleDisableAppLock);
    els.settingsPrivacyKeyBtn.addEventListener('click', handleChangePrivacyKey);
    if (els.settingsClearPrivacyKeyBtn) {
      els.settingsClearPrivacyKeyBtn.addEventListener('click', handleClearPrivacyKey);
    }
    if (els.blurSelectAllBtn) {
      els.blurSelectAllBtn.addEventListener('click', () => {
        setBlurFieldsSelection(Storage.PRIVACY_BLUR_OPTIONS.map((o) => o.id));
      });
    }
    if (els.blurDefaultsBtn) {
      els.blurDefaultsBtn.addEventListener('click', () => {
        setBlurFieldsSelection(Storage.DEFAULT_SETTINGS.privacyBlurFields);
      });
    }
    if (els.blurSelectNoneBtn) {
      els.blurSelectNoneBtn.addEventListener('click', () => {
        setBlurFieldsSelection([]);
      });
    }

    els.set_privacyBlur.addEventListener('change', async () => {
      const wantBlur = els.set_privacyBlur.checked;
      await togglePrivacyBlurWithKey(wantBlur);
    });
    if (els.toggleBlurPickerBtn) {
      els.toggleBlurPickerBtn.addEventListener('click', () => {
        setBlurPickerOpen(!state.blurPickerOpen);
      });
    }
    if (els.set_blockBlurredCopy) {
      els.set_blockBlurredCopy.addEventListener('change', () => {
        updateSetting({ blockBlurredCopy: els.set_blockBlurredCopy.checked });
      });
    }
    if (els.set_blurOnOpen) {
      els.set_blurOnOpen.addEventListener('change', async () => {
        const wantOnOpen = els.set_blurOnOpen.checked;
        if (wantOnOpen) {
          const ok = await ensurePrivacyKeySet();
          if (!ok) {
            els.set_blurOnOpen.checked = false;
            return;
          }
        }
        await updateSetting({ blurOnOpen: wantOnOpen });
      });
    }
    if (els.set_autoLockTimeoutMin) {
      els.set_autoLockTimeoutMin.addEventListener('change', () => {
        updateSetting({ autoLockTimeoutMin: Number(els.set_autoLockTimeoutMin.value) });
      });
    }
    if (els.set_copyToastMode) {
      els.set_copyToastMode.addEventListener('change', () => {
        const mode = els.set_copyToastMode.value;
        updateSetting({
          copyToastMode: mode,
          redactCopyToasts: mode === 'generic'
        });
      });
    }
    els.set_autoClearClipboardSec.addEventListener('change', () => {
      updateSetting({ autoClearClipboardSec: Number(els.set_autoClearClipboardSec.value) });
    });
    els.set_skipSensitiveAutofill.addEventListener('change', () => {
      updateSetting({ skipSensitiveAutofill: els.set_skipSensitiveAutofill.checked });
    });
    els.set_enableContextMenu.addEventListener('change', () => {
      updateSetting({ enableContextMenu: els.set_enableContextMenu.checked });
    });
    els.set_theme.addEventListener('change', async () => {
      const nextTheme = els.set_theme.value;
      applyTheme(nextTheme);
      await Storage.saveTheme(nextTheme).catch(() => {});
    });
    els.set_defaultView.addEventListener('change', () => {
      updateSetting({ defaultView: els.set_defaultView.value });
    });
    if (els.set_defaultCategory) {
      els.set_defaultCategory.addEventListener('change', () => {
        const cat = els.set_defaultCategory.value;
        state.activeCategory = cat;
        updateSetting({ defaultCategory: cat });
        renderCategoryChips();
        renderIndexList();
      });
    }
    els.set_dateFormat.addEventListener('change', async () => {
      state.dateFormat = await Storage.saveDateFormat(els.set_dateFormat.value);
      els.dateFormatSelect.value = state.dateFormat;
      syncCustomSelect(els.dateFormatSelect);
      updateContextIndicator();
      renderIndex();
      showToast(`Date format: ${state.dateFormat}`);
    });
    els.set_compactDensity.addEventListener('change', () => {
      updateSetting({ compactDensity: els.set_compactDensity.checked });
    });
    if (els.set_uiScale) {
      els.set_uiScale.addEventListener('change', () => {
        updateSetting({ uiScale: els.set_uiScale.value });
      });
    }
    if (els.set_showCategoryBar) {
      els.set_showCategoryBar.addEventListener('change', () => {
        updateSetting({ showCategoryBar: els.set_showCategoryBar.checked });
      });
    }
    if (els.set_openContextOnStart) {
      els.set_openContextOnStart.addEventListener('change', () => {
        updateSetting({ openContextOnStart: els.set_openContextOnStart.checked });
      });
    }
    els.set_showShortcutBadges.addEventListener('change', () => {
      updateSetting({ showShortcutBadges: els.set_showShortcutBadges.checked });
    });
    if (els.set_expandMultilineByDefault) {
      els.set_expandMultilineByDefault.addEventListener('change', () => {
        state.expandedIds.clear();
        state.collapsedIds.clear();
        updateSetting({ expandMultilineByDefault: els.set_expandMultilineByDefault.checked });
      });
    }
    if (els.set_hideEmptyFields) {
      els.set_hideEmptyFields.addEventListener('change', () => {
        updateSetting({ hideEmptyFields: els.set_hideEmptyFields.checked });
      });
    }
    els.set_wideView.addEventListener('change', () => {
      updateSetting({ wideView: els.set_wideView.checked });
    });
    els.set_autofillPrompts.addEventListener('change', () => {
      updateSetting({ autofillPrompts: els.set_autofillPrompts.checked });
    });
    if (els.set_autofillCustomFields) {
      els.set_autofillCustomFields.addEventListener('change', () => {
        updateSetting({ autofillCustomFields: els.set_autofillCustomFields.checked });
      });
    }
    if (els.set_autofillPhoneDigits) {
      els.set_autofillPhoneDigits.addEventListener('change', () => {
        updateSetting({ autofillPhoneDigits: els.set_autofillPhoneDigits.checked });
      });
    }
    if (els.set_trimCopiedText) {
      els.set_trimCopiedText.addEventListener('change', () => {
        updateSetting({ trimCopiedText: els.set_trimCopiedText.checked });
      });
    }
    if (els.set_singleLineCopy) {
      els.set_singleLineCopy.addEventListener('change', () => {
        updateSetting({ singleLineCopy: els.set_singleLineCopy.checked });
      });
    }
    if (els.set_enableNumberShortcuts) {
      els.set_enableNumberShortcuts.addEventListener('change', () => {
        updateSetting({ enableNumberShortcuts: els.set_enableNumberShortcuts.checked });
      });
    }
    els.set_autofillOverwrite.addEventListener('change', () => {
      updateSetting({ autofillOverwrite: els.set_autofillOverwrite.checked });
    });
    if (els.set_confirmOverwriteFill) {
      els.set_confirmOverwriteFill.addEventListener('change', () => {
        updateSetting({ confirmOverwriteFill: els.set_confirmOverwriteFill.checked });
      });
    }
    if (els.set_closePopupAfterFill) {
      els.set_closePopupAfterFill.addEventListener('change', () => {
        updateSetting({ closePopupAfterFill: els.set_closePopupAfterFill.checked });
      });
    }
    if (els.set_autoLogOnFill) {
      els.set_autoLogOnFill.addEventListener('change', () => {
        updateSetting({ autoLogOnFill: els.set_autoLogOnFill.checked });
      });
    }
    if (els.set_respectBlurOnAutofill) {
      els.set_respectBlurOnAutofill.addEventListener('change', () => {
        updateSetting({ respectBlurOnAutofill: els.set_respectBlurOnAutofill.checked });
      });
    }
    if (els.set_skipExperienceAutofill) {
      els.set_skipExperienceAutofill.addEventListener('change', () => {
        updateSetting({ skipExperienceAutofill: els.set_skipExperienceAutofill.checked });
      });
    }
    if (els.set_autoSwitchProfileByDomain) {
      els.set_autoSwitchProfileByDomain.addEventListener('change', () => {
        updateSetting({ autoSwitchProfileByDomain: els.set_autoSwitchProfileByDomain.checked });
      });
    }
    if (els.set_formSuggestMode) {
      els.set_formSuggestMode.addEventListener('change', async () => {
        const nextMode = els.set_formSuggestMode.value;
        if (nextMode === 'all_sites') {
          const granted = await requestOriginsPermission(['https://*/*', 'http://*/*']);
          if (!granted) {
            els.set_formSuggestMode.value = state.settings.formSuggestMode || 'off';
            syncCustomSelect(els.set_formSuggestMode);
            showToast('Website permission is required for All Websites mode', true);
            return;
          }
        }
        await updateSetting({ formSuggestMode: nextMode });
        showToast(
          nextMode === 'off'
            ? 'Form suggestions turned off'
            : nextMode === 'all_sites'
              ? 'Form suggestions enabled on all sites'
              : 'Form suggestions set to selected sites'
        );
      });
    }
    if (els.set_suggestBanner) {
      els.set_suggestBanner.addEventListener('change', () => {
        updateSetting({ suggestBanner: els.set_suggestBanner.checked });
      });
    }
    if (els.set_suggestInlineChip) {
      els.set_suggestInlineChip.addEventListener('change', () => {
        updateSetting({ suggestInlineChip: els.set_suggestInlineChip.checked });
      });
    }
    if (els.grantCurrentSiteBtn) {
      els.grantCurrentSiteBtn.addEventListener('click', async () => {
        const tab = await getScriptableActiveTab('Grant Site');
        if (!tab || !tab.url) return;
        await addAllowedSuggestDomain(tab.url);
      });
    }
    if (els.addSuggestDomainBtn && els.addSuggestDomainInput) {
      els.addSuggestDomainBtn.addEventListener('click', async () => {
        await addAllowedSuggestDomain(els.addSuggestDomainInput.value);
        els.addSuggestDomainInput.value = '';
      });
      els.addSuggestDomainInput.addEventListener('keydown', async (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          await addAllowedSuggestDomain(els.addSuggestDomainInput.value);
          els.addSuggestDomainInput.value = '';
        }
      });
    }
    if (els.clearClipboardNowBtn) {
      els.clearClipboardNowBtn.addEventListener('click', clearClipboardImmediately);
    }
    if (els.toggleContextMenuPickerBtn) {
      els.toggleContextMenuPickerBtn.addEventListener('click', () => {
        setContextMenuPickerOpen(!state.contextMenuPickerOpen);
      });
    }
    if (els.addAutofillMappingBtn) {
      els.addAutofillMappingBtn.addEventListener('click', () => {
        const list = Array.isArray(state.settings.autofillMappings)
          ? [...state.settings.autofillMappings]
          : [];
        list.push({ id: uniqueId('map'), pattern: 'work authorization', value: 'Authorized to work' });
        updateSetting({ autofillMappings: list });
      });
    }
    if (els.addDomainRuleBtn) {
      els.addDomainRuleBtn.addEventListener('click', () => {
        const list = Array.isArray(state.settings.domainProfileRules)
          ? [...state.settings.domainProfileRules]
          : [];
        const firstProf = (state.profilesStore.profiles && state.profilesStore.profiles[0]) || { id: 'default' };
        list.push({ id: uniqueId('dom'), hostPattern: 'greenhouse.io', profileId: firstProf.id });
        updateSetting({ domainProfileRules: list });
      });
    }
    if (els.cmdPaletteBtn) {
      els.cmdPaletteBtn.addEventListener('click', openCommandPalette);
    }
    if (els.cmdPaletteBackdrop) {
      els.cmdPaletteBackdrop.addEventListener('click', (ev) => {
        if (ev.target === els.cmdPaletteBackdrop) closeCommandPalette();
      });
    }
    if (els.cmdPaletteInput) {
      els.cmdPaletteInput.addEventListener('input', () => {
        state.cmdSelectedIndex = 0;
        renderCommandPaletteList();
      });
      els.cmdPaletteInput.addEventListener('keydown', (ev) => {
        const items = getCommandPaletteItems();
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          state.cmdSelectedIndex = Math.min(Math.max(0, items.length - 1), state.cmdSelectedIndex + 1);
          renderCommandPaletteList();
        } else if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          state.cmdSelectedIndex = Math.max(0, state.cmdSelectedIndex - 1);
          renderCommandPaletteList();
        } else if (ev.key === 'Enter' && items[state.cmdSelectedIndex]) {
          ev.preventDefault();
          executeCommandPaletteItem(items[state.cmdSelectedIndex]);
        }
      });
    }
    els.resetSettingsBtn.addEventListener('click', async () => {
      if (state.settings && state.settings.privacyBlur) {
        const unlocked = await promptTurnOffPrivacyBlur('Enter your Privacy Key to disable Privacy Blur before resetting preferences.');
        if (!unlocked) return;
      }
      const ok = await openAppDialog({
        title: 'Reset Preferences',
        message: 'Reset all display, privacy, and autofill preferences to defaults? Your saved profile data stays intact.',
        confirmLabel: 'Reset',
        danger: true
      });
      if (!ok) return;
      if (state.settings && state.settings.privacyBlur) {
        const verified = await verifyPrivacyKeyWithDialog(
          'Verify Privacy Key',
          'Privacy Blur is ON. Enter your Privacy Key / PIN before resetting preferences.',
          'Verify & Reset'
        );
        if (!verified) return;
      }
      state.settings = await Storage.saveSettings(Storage.DEFAULT_SETTINGS);
      state.dateFormat = await Storage.saveDateFormat('YYYY-MM-DD');
      els.dateFormatSelect.value = state.dateFormat;
      syncCustomSelect(els.dateFormatSelect);
      applyTheme('system');
      await Storage.saveTheme('system').catch(() => {});
      applySettingsToUi();
      renderIndex();
      renderAppliedLog();
      showToast('Preferences reset to defaults');
    });

    els.unlockPassInput.addEventListener('input', () => {
      els.unlockError.textContent = '';
      els.unlockError.classList.add('hidden');
    });

    els.unlockVaultForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const pass = els.unlockPassInput.value;
      if (!pass) return;
      try {
        const vault = await Storage.unlockApp(pass);
        const dateFormat = await Storage.loadDateFormat();
        els.unlockPassInput.value = '';
        els.unlockError.textContent = '';
        els.unlockError.classList.add('hidden');
        els.lockOverlay.classList.add('hidden');
        hydrateUnlockedVault(vault.profilesStore, vault.context, dateFormat, vault.appliedLog);
        renderAppLockStatus({ enabled: true, unlocked: true });
        showToast('Vault unlocked');
      } catch {
        els.unlockError.textContent = 'Incorrect passphrase or PIN.';
        els.unlockError.classList.remove('hidden');
        els.unlockPassInput.select();
        els.unlockPassInput.focus();
      }
    });

    els.themeToggleBtn.addEventListener('click', () => {
      const currentEffective = resolveEffectiveTheme(state.theme);
      const nextTheme = currentEffective === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      if (els.set_theme) els.set_theme.value = nextTheme;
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
      if (state.activeMode === 'edit') {
        filterEditView();
      } else {
        renderIndexList();
      }
    });

    function clearActiveSearch(focusInput) {
      state.searchQuery = '';
      els.searchInput.value = '';
      els.clearSearchBtn.classList.add('hidden');
      state.focusedIndex = -1;
      if (state.activeMode === 'edit') {
        filterEditView();
      } else {
        renderIndexList();
      }
      if (focusInput) {
        els.searchInput.focus();
      }
    }

    els.clearSearchBtn.addEventListener('click', () => {
      clearActiveSearch(true);
    });
    if (els.editClearSearchBtn) {
      els.editClearSearchBtn.addEventListener('click', () => {
        clearActiveSearch(true);
      });
    }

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
      await persistProfileNow(true);
      renderAllEditors();
      renderIndex();
      showToast('Loaded sample profile');
    });

    $('addOtherLinkBtn').addEventListener('click', () => {
      if (!Array.isArray(state.profile.links.otherLinks)) {
        state.profile.links.otherLinks = [];
      }
      state.profile.links.otherLinks.push({ id: uniqueId('link'), platform: '', url: '' });
      renderOtherLinksEditor();
      applySensitiveEditLocks(Boolean(state.settings && state.settings.privacyBlur));
      focusFirstInputInCard(els.otherLinksList && els.otherLinksList.lastElementChild);
      scheduleProfileSave();
    });

    $('addEducationBtn').addEventListener('click', () => {
      if (!Array.isArray(state.profile.education.additional)) {
        state.profile.education.additional = [];
      }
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
      applySensitiveEditLocks(Boolean(state.settings && state.settings.privacyBlur));
      focusFirstInputInCard(els.educationList && els.educationList.lastElementChild);
      scheduleProfileSave();
    });

    $('addExperienceBtn').addEventListener('click', () => {
      if (!Array.isArray(state.profile.experiences)) {
        state.profile.experiences = [];
      }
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
      applySensitiveEditLocks(Boolean(state.settings && state.settings.privacyBlur));
      focusFirstInputInCard(els.experiencesList && els.experiencesList.lastElementChild);
      scheduleProfileSave();
    });

    $('addProjectBtn').addEventListener('click', () => {
      if (!Array.isArray(state.profile.projects)) {
        state.profile.projects = [];
      }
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
      applySensitiveEditLocks(Boolean(state.settings && state.settings.privacyBlur));
      focusFirstInputInCard(els.projectsList && els.projectsList.lastElementChild);
      scheduleProfileSave();
    });

    $('addOssBtn').addEventListener('click', () => {
      if (!Array.isArray(state.profile.openSource)) {
        state.profile.openSource = [];
      }
      state.profile.openSource.push({
        id: uniqueId('oss'),
        project: '',
        role: '',
        url: '',
        description: '',
        extraFields: []
      });
      renderOssEditor();
      applySensitiveEditLocks(Boolean(state.settings && state.settings.privacyBlur));
      focusFirstInputInCard(els.ossList && els.ossList.lastElementChild);
      scheduleProfileSave();
    });

    $('addCertificationBtn').addEventListener('click', () => {
      if (!Array.isArray(state.profile.certifications)) {
        state.profile.certifications = [];
      }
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
      applySensitiveEditLocks(Boolean(state.settings && state.settings.privacyBlur));
      focusFirstInputInCard(els.certificationsList && els.certificationsList.lastElementChild);
      scheduleProfileSave();
    });

    $('addPromptBtn').addEventListener('click', () => {
      if (!Array.isArray(state.profile.prompts.customPrompts)) {
        state.profile.prompts.customPrompts = [];
      }
      state.profile.prompts.customPrompts.push({
        id: uniqueId('prm'),
        title: '',
        answer: ''
      });
      renderCustomPromptsEditor();
      applySensitiveEditLocks(Boolean(state.settings && state.settings.privacyBlur));
      focusFirstInputInCard(els.customPromptsList && els.customPromptsList.lastElementChild);
      scheduleProfileSave();
    });

    $('addCustomFieldBtn').addEventListener('click', () => {
      if (!Array.isArray(state.profile.customFields)) {
        state.profile.customFields = [];
      }
      state.profile.customFields.push({
        id: uniqueId('cust'),
        label: '',
        value: ''
      });
      renderCustomFieldsEditor();
      focusFirstInputInCard(els.customFieldsList && els.customFieldsList.lastElementChild);
      scheduleProfileSave();
    });

    $('addCustomSectionBtn').addEventListener('click', async () => {
      const name = await openAppDialog({
        title: 'New Custom Section',
        message: 'Name your custom section (e.g. Hackathons, Publications, Volunteering, References).',
        showInput: true,
        placeholder: 'Section title',
        confirmLabel: 'Create Section'
      });
      if (!name || !name.trim()) return;
      const cleanTitle = name.trim();
      if (!Array.isArray(state.profile.extraSections)) {
        state.profile.extraSections = [];
      }
      state.profile.extraSections.push({
        id: uniqueId('sec'),
        title: cleanTitle,
        items: [{ id: uniqueId('ext-item'), label: '', value: '' }]
      });
      renderExtraSectionsEditor();
      scheduleProfileSave();
      const lastCard = els.extraSectionsList && els.extraSectionsList.lastElementChild;
      if (lastCard) {
        lastCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        const itemContainer = lastCard.querySelector('.repeatable-list');
        focusFirstInputInCard((itemContainer && itemContainer.lastElementChild) || lastCard);
      }
      showToast(`Added section "${cleanTitle}"`);
    });

    document.querySelectorAll('[data-section-custom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-section-custom');
        if (!Core.SECTION_CUSTOM_KEYS.includes(key)) return;
        if (!state.profile.sectionCustomFields || typeof state.profile.sectionCustomFields !== 'object') {
          state.profile.sectionCustomFields = Core.normalizeProfile({}).sectionCustomFields;
        }
        if (!Array.isArray(state.profile.sectionCustomFields[key])) {
          state.profile.sectionCustomFields[key] = [];
        }
        state.profile.sectionCustomFields[key].push({
          id: uniqueId(`${key}-cf`),
          label: '',
          value: ''
        });
        renderSectionCustomFieldsEditors();
        const container = $(`secCustom_${key}`);
        focusFirstInputInCard(container && container.lastElementChild);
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

    if (els.addVariantBtn) {
      els.addVariantBtn.addEventListener('click', () => {
        state.profile.prompts.variants = state.profile.prompts.variants || [];
        state.profile.prompts.variants.push({
          id: uniqueId('var'),
          target: 'whyJoin',
          label: '',
          answer: ''
        });
        renderPromptVariantsEditor();
        scheduleProfileSave();
      });
    }
    if (els.addCoverLetterStarterBtn) {
      els.addCoverLetterStarterBtn.addEventListener('click', () => {
        state.profile.prompts.customPrompts.push({
          id: uniqueId('prm'),
          title: 'Short Cover Letter ({company})',
          answer:
            'Hi {company} team,\n\nI am {fullName}, a {university} graduate ({cgpa}) experienced in {topSkills}. I am excited to apply for the {role} role and bring strong ownership and production reliability.\n\nThank you,\n{fullName}'
        });
        renderCustomPromptsEditor();
        scheduleProfileSave();
        showToast('Added cover letter snippet');
      });
    }
    const whyJoinInp = $('prompts_whyJoin');
    if (whyJoinInp) {
      whyJoinInp.addEventListener('input', () => updateCharCounterEl(els.whyJoinCounter, whyJoinInp.value));
    }
    const strengthsInp = $('prompts_strengths');
    if (strengthsInp) {
      strengthsInp.addEventListener('input', () => updateCharCounterEl(els.strengthsCounter, strengthsInp.value));
    }

    $('exportJsonBtn').addEventListener('click', () => {
      downloadTextFile(
        Storage.serializeExport(state.profile),
        `copydeck-backup-${new Date().toISOString().slice(0, 10)}.json`,
        'application/json'
      );
      showToast('Exported JSON backup');
    });

    if (els.exportPublicJsonBtn) {
      els.exportPublicJsonBtn.addEventListener('click', () => {
        downloadTextFile(
          Storage.serializePublicExport(state.profile, Array.from(getBlurFieldsSet())),
          `copydeck-public-${new Date().toISOString().slice(0, 10)}.json`,
          'application/json'
        );
        showToast('Exported public sanitized JSON');
      });
    }

    $('exportEncryptedBtn').addEventListener('click', async () => {
      const passphrase = await getBackupPassphraseOrPrompt('Encrypt Backup', 'Encrypt');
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

    $('copyEncryptedJsonBtn').addEventListener('click', copyEncryptedProfileJson);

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
      await saveAutoSnapshotIfNonEmpty('Before Sample Load');
      state.profile = Core.createSampleProfile();
      await persistProfileNow(true);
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
      await saveAutoSnapshotIfNonEmpty('Before Clear All');
      state.profile = Core.createEmptyProfile();
      await persistProfileNow(true);
      renderAllEditors();
      renderIndex();
      showToast('All data cleared');
    });

    // Keyboard shortcuts in Universal Index & Edit Mode search
    document.addEventListener('keydown', (ev) => {
      if (els.appDialogBackdrop && !els.appDialogBackdrop.classList.contains('hidden')) return;
      if (state.activeMode !== 'index' && state.activeMode !== 'edit') return;

      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      const isInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

      if (ev.key === '/' && !isInput) {
        const searchVisible =
          state.activeMode === 'index' ||
          document.body.classList.contains('search-in-header');
        if (searchVisible) {
          ev.preventDefault();
          els.searchInput.focus();
          return;
        }
      }

      if (ev.key === 'Escape' && document.activeElement === els.searchInput && state.searchQuery) {
        ev.preventDefault();
        els.clearSearchBtn.click();
        return;
      }

      if (state.activeMode !== 'index') return;

      if (!isInput && !ev.metaKey && !ev.ctrlKey && !ev.altKey && /^[1-9]$/.test(ev.key)) {
        if (state.settings && state.settings.enableNumberShortcuts === false) return;
        const { filtered } = getFilteredEntries();
        const targetEntry = filtered[Number(ev.key) - 1];
        if (targetEntry) {
          ev.preventDefault();
          state.focusedIndex = Number(ev.key) - 1;
          copyText(targetEntry.value, targetEntry.id, targetEntry.title || targetEntry.label, {
            sensitive: isEntrySensitive(targetEntry)
          });
        }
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
          copyText(item.value, item.id, item.label, { sensitive: isEntrySensitive(item) });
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

  function applySensitiveEditLocks(isBlurred) {
    const active = Boolean(isBlurred);
    const blurSet = getBlurFieldsSet();
    document.querySelectorAll('[data-blur-cat]').forEach((el) => {
      const cat = el.getAttribute('data-blur-cat');
      const locked = active && Boolean(cat && blurSet.has(cat));
      el.readOnly = locked || el.id === 'personal_fullName';
      el.setAttribute('aria-readonly', String(el.readOnly));
      if (locked) {
        el.setAttribute('data-sensitive-input', 'true');
        el.title = 'Privacy Blur is ON — click and enter your key to edit';
      } else {
        el.removeAttribute('data-sensitive-input');
        el.removeAttribute('title');
      }
    });
  }

  function applyPrivacyBlur(enabled) {
    const active = Boolean(enabled);
    document.body.classList.toggle('privacy-blur', active);
    applySensitiveEditLocks(active);
    if (els.privacyBlurBtn) {
      els.privacyBlurBtn.classList.toggle('active', active);
      els.privacyBlurBtn.setAttribute('aria-pressed', String(active));
      els.privacyBlurBtn.title = active
        ? 'Privacy Blur ON (key required to turn off)'
        : 'Privacy Blur (hide & lock sensitive fields)';
    }
  }

  async function ensurePrivacyKeySet() {
    if (await Storage.hasPrivacyKey()) return true;
    const k1 = await openAppDialog({
      title: 'Set Privacy Key',
      message: 'Create a key/PIN (min 4 characters) required to turn off Privacy Blur or edit hidden fields.',
      showInput: true,
      inputType: 'password',
      placeholder: 'Privacy key / PIN',
      confirmLabel: 'Next'
    });
    if (!k1) return false;
    if (k1.length < 4) {
      showToast('Privacy key must be at least 4 characters', true);
      return false;
    }
    const k2 = await openAppDialog({
      title: 'Confirm Privacy Key',
      message: 'Re-enter your Privacy Key to confirm.',
      showInput: true,
      inputType: 'password',
      placeholder: 'Confirm key / PIN',
      confirmLabel: 'Save Key'
    });
    if (!k2) return false;
    if (k1 !== k2) {
      showToast('Keys did not match', true);
      return false;
    }
    await Storage.setPrivacyKey(k1);
    refreshPrivacyKeyControls();
    showToast('Privacy Key saved');
    return true;
  }

  async function handleClearPrivacyKey() {
    if (await Storage.isAppLockEnabled()) {
      showToast('Disable App Lock to clear the shared passphrase', true);
      return;
    }
    const current = await openAppDialog({
      title: 'Clear Privacy Key',
      message: 'Enter your current Privacy Key to remove key protection from Privacy Blur.',
      showInput: true,
      inputType: 'password',
      placeholder: 'Current Privacy Key',
      confirmLabel: 'Clear Key',
      danger: true
    });
    if (!current) return;
    try {
      await Storage.clearPrivacyKey(current);
      if (state.settings && state.settings.blurOnOpen) {
        await updateSetting({ blurOnOpen: false });
      }
      refreshPrivacyKeyControls();
      showToast('Privacy Key cleared');
    } catch {
      showToast('Incorrect Privacy Key', true);
    }
  }

  async function refreshPrivacyKeyControls() {
    if (!els.settingsClearPrivacyKeyBtn) return;
    const [lockEnabled, hasKey] = await Promise.all([
      Storage.isAppLockEnabled(),
      Storage.hasPrivacyKey()
    ]);
    els.settingsClearPrivacyKeyBtn.classList.toggle('hidden', lockEnabled || !hasKey);
  }

  function resetAutoLockTimer() {
    clearTimeout(state.autoLockTimer);
    const mins = Number(state.settings && state.settings.autoLockTimeoutMin) || 0;
    if (!mins || !state.appLockEnabled) return;
    if (els.lockOverlay && !els.lockOverlay.classList.contains('hidden')) return;
    state.autoLockTimer = setTimeout(() => {
      if (state.appLockEnabled) {
        lockVaultNow();
      }
    }, mins * 60 * 1000);
  }

  async function handleChangePrivacyKey() {
    const hasExisting = await Storage.hasPrivacyKey();
    const lockEnabled = await Storage.isAppLockEnabled();
    if (lockEnabled) {
      showToast('App Lock PIN is used as your Privacy Key while App Lock is enabled');
      return;
    }
    if (hasExisting) {
      const current = await openAppDialog({
        title: 'Verify Current Privacy Key',
        message: 'Enter your current Privacy Key to change it.',
        showInput: true,
        inputType: 'password',
        placeholder: 'Current Privacy Key',
        confirmLabel: 'Verify'
      });
      if (!current) return;
      const valid = await Storage.verifyPrivacyKey(current);
      if (!valid) {
        showToast('Incorrect Privacy Key', true);
        return;
      }
    }
    const k1 = await openAppDialog({
      title: hasExisting ? 'New Privacy Key' : 'Set Privacy Key',
      message: 'Enter a Privacy Key / PIN (min 4 characters) for Privacy Blur.',
      showInput: true,
      inputType: 'password',
      placeholder: 'New Privacy Key',
      confirmLabel: 'Next'
    });
    if (!k1) return;
    if (k1.length < 4) {
      showToast('Privacy key must be at least 4 characters', true);
      return;
    }
    const k2 = await openAppDialog({
      title: 'Confirm Privacy Key',
      showInput: true,
      inputType: 'password',
      placeholder: 'Confirm Privacy Key',
      confirmLabel: 'Save Key'
    });
    if (!k2 || k1 !== k2) {
      if (k2) showToast('Keys did not match', true);
      return;
    }
    await Storage.setPrivacyKey(k1);
    showToast('Privacy Key updated');
  }

  async function verifyPrivacyKeyWithDialog(title, message, confirmLabel) {
    if (!(await Storage.hasPrivacyKey())) return true;
    const lockEnabled = await Storage.isAppLockEnabled();
    const entered = await openAppDialog({
      title,
      message:
        message ||
        (lockEnabled
          ? 'Enter your App Lock PIN/passphrase to continue.'
          : 'Enter your Privacy Key to continue.'),
      showInput: true,
      inputType: 'password',
      placeholder: 'Enter key / PIN',
      confirmLabel: confirmLabel || 'Verify'
    });
    if (!entered) return false;
    const valid = await Storage.verifyPrivacyKey(entered);
    if (!valid) {
      showToast('Incorrect key — changes were not applied', true);
      return false;
    }
    return true;
  }

  async function togglePrivacyBlurWithKey(nextBlur) {
    if (nextBlur) {
      const keyReady = await ensurePrivacyKeySet();
      if (!keyReady) {
        if (els.set_privacyBlur) els.set_privacyBlur.checked = false;
        return false;
      }
      await updateSetting({ privacyBlur: true });
      showToast('Privacy Blur enabled');
      return true;
    }

    const lockEnabled = await Storage.isAppLockEnabled();
    const verified = await verifyPrivacyKeyWithDialog(
      'Turn Off Privacy Blur',
      lockEnabled
        ? 'Enter your App Lock PIN/passphrase to reveal and unlock sensitive fields.'
        : 'Enter your Privacy Key to reveal and unlock sensitive fields.',
      'Turn Off Blur'
    );
    if (!verified) {
      if (els.set_privacyBlur) els.set_privacyBlur.checked = true;
      return false;
    }

    await updateSetting({ privacyBlur: false });
    showToast('Privacy Blur turned off');
    return true;
  }

  async function setBlurFieldsSelection(nextFields) {
    const currentSet = getBlurFieldsSet();
    const nextList = Array.isArray(nextFields) ? nextFields : [];
    const nextSet = new Set(nextList);
    const removesActive = Array.from(currentSet).some((id) => !nextSet.has(id));
    if (removesActive && state.settings && state.settings.privacyBlur) {
      const ok = await verifyPrivacyKeyWithDialog(
        'Unblur Categories',
        'Privacy Blur is ON. Enter your Privacy Key / PIN to reveal and unlock categories.',
        'Apply'
      );
      if (!ok) return;
    }
    await updateSetting({ privacyBlurFields: nextList });
  }

  async function handleToggleBlurField(fieldId) {
    const current = Array.from(getBlurFieldsSet());
    const isRemoving = current.includes(fieldId);
    const next = isRemoving ? current.filter((id) => id !== fieldId) : [...current, fieldId];
    await setBlurFieldsSelection(next);
  }

  async function handleToggleBlurGroup(group) {
    const currentSet = getBlurFieldsSet();
    const groupIds = group.fields.map((f) => f.id);
    const allSelected = groupIds.every((id) => currentSet.has(id));
    const groupIdSet = new Set(groupIds);
    const next = allSelected
      ? Array.from(currentSet).filter((id) => !groupIdSet.has(id))
      : Array.from(new Set([...currentSet, ...groupIds]));
    await setBlurFieldsSelection(next);
  }

  function setBlurPickerOpen(open) {
    state.blurPickerOpen = Boolean(open);
    if (els.blurPickerBody) {
      els.blurPickerBody.classList.toggle('hidden', !state.blurPickerOpen);
    }
    if (els.toggleBlurPickerBtn) {
      els.toggleBlurPickerBtn.setAttribute('aria-expanded', String(state.blurPickerOpen));
    }
  }

  function renderPrivacyBlurChips() {
    if (!els.privacyBlurChips || !Array.isArray(Storage.PRIVACY_BLUR_GROUPS)) return;
    const activeSet = getBlurFieldsSet();
    if (els.blurSummaryPill && Array.isArray(Storage.PRIVACY_BLUR_OPTIONS)) {
      els.blurSummaryPill.textContent = `${activeSet.size}/${Storage.PRIVACY_BLUR_OPTIONS.length}`;
    }
    els.privacyBlurChips.replaceChildren();
    Storage.PRIVACY_BLUR_GROUPS.forEach((group) => {
      const isExpanded = state.expandedBlurGroups.has(group.id);
      const groupWrap = document.createElement('div');
      groupWrap.className = `blur-group${isExpanded ? ' expanded' : ''}`;

      const selectedCount = group.fields.filter((f) => activeSet.has(f.id)).length;
      const allSelected = selectedCount === group.fields.length;

      const header = document.createElement('div');
      header.className = 'blur-group-header';
      header.setAttribute('role', 'button');
      header.tabIndex = 0;
      header.setAttribute('aria-expanded', String(isExpanded));

      const titleWrap = document.createElement('div');
      titleWrap.className = 'blur-group-title-wrap';

      const chevron = createSvgFromSpecs(['<path d="m9 6 6 6-6 6"/>'], 'blur-group-chevron');

      const title = document.createElement('span');
      title.className = 'blur-group-title';
      title.textContent = group.label;

      const count = document.createElement('span');
      count.className = 'blur-group-count';
      count.textContent = `${selectedCount}/${group.fields.length}`;

      titleWrap.append(chevron, title, count);

      const groupToggleBtn = document.createElement('button');
      groupToggleBtn.type = 'button';
      groupToggleBtn.className = `blur-group-toggle${allSelected ? ' active' : ''}`;
      groupToggleBtn.textContent = allSelected ? 'Section ✓' : 'Blur section';
      groupToggleBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        handleToggleBlurGroup(group);
      });

      header.append(titleWrap, groupToggleBtn);

      const toggleGroupExpand = () => {
        if (state.expandedBlurGroups.has(group.id)) {
          state.expandedBlurGroups.delete(group.id);
        } else {
          state.expandedBlurGroups.add(group.id);
        }
        renderPrivacyBlurChips();
      };
      header.addEventListener('click', toggleGroupExpand);
      header.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          toggleGroupExpand();
        }
      });

      const chipsGrid = document.createElement('div');
      chipsGrid.className = `blur-group-chips${isExpanded ? '' : ' hidden'}`;

      group.fields.forEach((opt) => {
        const active = activeSet.has(opt.id);
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `blur-chip${active ? ' active' : ''}`;
        chip.setAttribute('aria-pressed', String(active));

        const check = document.createElement('span');
        check.className = 'blur-chip-check';
        check.textContent = active ? '✓' : '+';

        const label = document.createElement('span');
        label.textContent = opt.label;

        chip.append(check, label);
        chip.addEventListener('click', () => handleToggleBlurField(opt.id));
        chipsGrid.appendChild(chip);
      });

      groupWrap.append(header, chipsGrid);
      els.privacyBlurChips.appendChild(groupWrap);
    });
  }

  async function promptTurnOffPrivacyBlur(reasonMessage, focusElAfterUnlock) {
    const confirmOff = await openAppDialog({
      title: 'Privacy Blur is ON',
      message: reasonMessage || 'Turn off Privacy Blur to view and edit this content.',
      confirmLabel: 'Turn Off Privacy Blur'
    });
    if (!confirmOff) return false;
    const turnedOff = await togglePrivacyBlurWithKey(false);
    if (turnedOff && focusElAfterUnlock && typeof focusElAfterUnlock.focus === 'function') {
      focusElAfterUnlock.focus();
    }
    return turnedOff;
  }

  async function getBackupPassphraseOrPrompt(title, confirmLabel) {
    const passInput = $('backupPassphrase');
    const existing = passInput ? passInput.value : '';
    if (existing) return existing;
    return (
      (await openAppDialog({
        title,
        message: 'Enter an encryption passphrase (minimum 4 characters).',
        showInput: true,
        inputType: 'password',
        placeholder: 'Passphrase',
        confirmLabel
      })) || ''
    );
  }

  async function copyEncryptedProfileJson() {
    const passphrase = await getBackupPassphraseOrPrompt('Copy Encrypted JSON', 'Copy Encrypted');
    if (!passphrase) return;
    try {
      const encrypted = await Storage.serializeEncryptedExport(state.profile, passphrase);
      await copyRawWithToast(encrypted, 'Copied encrypted JSON');
    } catch (err) {
      showToast(err && err.message ? err.message : 'Encryption failed', true);
    }
  }

  function applySettingsToUi() {
    const s = state.settings || Storage.DEFAULT_SETTINGS;
    applyPrivacyBlur(s.privacyBlur);
    applyWideView(s.wideView);
    document.body.classList.toggle('compact-density', Boolean(s.compactDensity));
    document.body.classList.toggle('hide-shortcuts', s.showShortcutBadges === false);
    document.body.classList.toggle('hide-category-bar', s.showCategoryBar === false);
    document.documentElement.setAttribute('data-ui-scale', s.uiScale || 'default');

    if (els.set_privacyBlur) els.set_privacyBlur.checked = Boolean(s.privacyBlur);
    if (els.set_blockBlurredCopy) els.set_blockBlurredCopy.checked = Boolean(s.blockBlurredCopy);
    if (els.set_blurOnOpen) els.set_blurOnOpen.checked = Boolean(s.blurOnOpen);
    if (els.set_autoLockTimeoutMin) {
      els.set_autoLockTimeoutMin.value = String(s.autoLockTimeoutMin || 0);
      syncCustomSelect(els.set_autoLockTimeoutMin);
    }
    if (els.set_copyToastMode) {
      els.set_copyToastMode.value = s.copyToastMode || (s.redactCopyToasts ? 'generic' : 'full');
      syncCustomSelect(els.set_copyToastMode);
    }
    if (els.set_autoClearClipboardSec) {
      els.set_autoClearClipboardSec.value = String(s.autoClearClipboardSec || 0);
      syncCustomSelect(els.set_autoClearClipboardSec);
    }
    if (els.set_skipSensitiveAutofill) {
      els.set_skipSensitiveAutofill.checked = Boolean(s.skipSensitiveAutofill);
    }
    if (els.set_enableContextMenu) {
      els.set_enableContextMenu.checked = s.enableContextMenu !== false;
    }
    if (els.set_theme) {
      els.set_theme.value = state.theme || 'system';
      syncCustomSelect(els.set_theme);
    }
    if (els.set_defaultView) {
      els.set_defaultView.value = s.defaultView || 'index';
      syncCustomSelect(els.set_defaultView);
    }
    if (els.set_defaultCategory) {
      els.set_defaultCategory.value = s.defaultCategory || 'all';
      syncCustomSelect(els.set_defaultCategory);
    }
    if (els.set_dateFormat) {
      els.set_dateFormat.value = state.dateFormat || 'YYYY-MM-DD';
      syncCustomSelect(els.set_dateFormat);
    }
    if (els.set_uiScale) {
      els.set_uiScale.value = s.uiScale || 'default';
      syncCustomSelect(els.set_uiScale);
    }
    if (els.set_compactDensity) els.set_compactDensity.checked = Boolean(s.compactDensity);
    if (els.set_showShortcutBadges) {
      els.set_showShortcutBadges.checked = s.showShortcutBadges !== false;
    }
    if (els.set_showCategoryBar) {
      els.set_showCategoryBar.checked = s.showCategoryBar !== false;
    }
    if (els.set_openContextOnStart) {
      els.set_openContextOnStart.checked = Boolean(s.openContextOnStart);
    }
    if (els.set_expandMultilineByDefault) {
      els.set_expandMultilineByDefault.checked = Boolean(s.expandMultilineByDefault);
    }
    if (els.set_hideEmptyFields) {
      els.set_hideEmptyFields.checked = Boolean(s.hideEmptyFields);
    }
    if (els.set_wideView) els.set_wideView.checked = Boolean(s.wideView);
    if (els.set_trimCopiedText) {
      els.set_trimCopiedText.checked = s.trimCopiedText !== false;
    }
    if (els.set_singleLineCopy) els.set_singleLineCopy.checked = Boolean(s.singleLineCopy);
    if (els.set_enableNumberShortcuts) {
      els.set_enableNumberShortcuts.checked = s.enableNumberShortcuts !== false;
    }
    if (els.set_autofillPrompts) els.set_autofillPrompts.checked = s.autofillPrompts !== false;
    if (els.set_autofillCustomFields) {
      els.set_autofillCustomFields.checked = s.autofillCustomFields !== false;
    }
    if (els.set_autofillPhoneDigits) {
      els.set_autofillPhoneDigits.checked = Boolean(s.autofillPhoneDigits);
    }
    if (els.set_autofillOverwrite) els.set_autofillOverwrite.checked = Boolean(s.autofillOverwrite);
    if (els.set_confirmOverwriteFill) {
      els.set_confirmOverwriteFill.checked = Boolean(s.confirmOverwriteFill);
    }
    if (els.set_closePopupAfterFill) {
      els.set_closePopupAfterFill.checked = Boolean(s.closePopupAfterFill);
    }
    if (els.set_autoLogOnFill) els.set_autoLogOnFill.checked = Boolean(s.autoLogOnFill);
    if (els.set_respectBlurOnAutofill) {
      els.set_respectBlurOnAutofill.checked = Boolean(s.respectBlurOnAutofill);
    }
    if (els.set_skipExperienceAutofill) {
      els.set_skipExperienceAutofill.checked = Boolean(s.skipExperienceAutofill);
    }
    if (els.set_autoSwitchProfileByDomain) {
      els.set_autoSwitchProfileByDomain.checked = s.autoSwitchProfileByDomain !== false;
    }
    if (els.set_formSuggestMode) {
      els.set_formSuggestMode.value = s.formSuggestMode || 'off';
      syncCustomSelect(els.set_formSuggestMode);
    }
    if (els.set_suggestBanner) {
      els.set_suggestBanner.checked = s.suggestBanner !== false;
    }
    if (els.set_suggestInlineChip) {
      els.set_suggestInlineChip.checked = s.suggestInlineChip !== false;
    }
    setBlurPickerOpen(state.blurPickerOpen);
    setContextMenuPickerOpen(state.contextMenuPickerOpen);
    renderPrivacyBlurChips();
    renderContextMenuChips();
    renderHiddenSectionsChips();
    applyHiddenSectionsUi();
    updateWhatsNewBanner();
    renderSuggestSiteLists();
    renderAutofillMappingsEditor();
    renderDomainRulesEditor();
    resetAutoLockTimer();
  }

  function renderHiddenSectionsChips() {
    if (!els.hiddenSectionsChips || !Array.isArray(Storage.HIDEABLE_SECTIONS)) return;
    const hiddenSet = new Set(
      state.settings && Array.isArray(state.settings.hiddenSections)
        ? state.settings.hiddenSections
        : []
    );
    els.hiddenSectionsChips.replaceChildren();
    Storage.HIDEABLE_SECTIONS.forEach((sec) => {
      const hidden = hiddenSet.has(sec.id);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `blur-chip${hidden ? ' active' : ''}`;
      chip.setAttribute('aria-pressed', String(hidden));
      chip.textContent = hidden ? `Hidden: ${sec.label}` : `Visible: ${sec.label}`;
      chip.addEventListener('click', () => {
        const next = hidden
          ? Array.from(hiddenSet).filter((id) => id !== sec.id)
          : [...Array.from(hiddenSet), sec.id];
        updateSetting({ hiddenSections: next });
        renderIndex();
      });
      els.hiddenSectionsChips.appendChild(chip);
    });
  }

  function applyHiddenSectionsUi() {
    const hiddenSet = new Set(
      state.settings && Array.isArray(state.settings.hiddenSections)
        ? state.settings.hiddenSections
        : []
    );
    const sectionMap = {
      experience: 'sec-experience',
      skills: 'sec-skills',
      projects: 'sec-projects',
      oss: 'sec-oss',
      certifications: 'sec-certifications',
      prompts: 'sec-prompts',
      custom: 'sec-custom'
    };
    Object.entries(sectionMap).forEach(([key, secId]) => {
      const hide = hiddenSet.has(key);
      const secEl = $(secId);
      if (secEl) secEl.classList.toggle('hidden', hide);
      const jump = document.querySelector(`#sectionJumps .jump-link[data-section="${secId}"]`);
      if (jump) jump.classList.toggle('hidden', hide);
    });
    document.querySelectorAll('[data-edu-section]').forEach((card) => {
      const eduKey = card.getAttribute('data-edu-section');
      card.classList.toggle('hidden', Boolean(eduKey && hiddenSet.has(eduKey)));
    });
  }

  function initSectionCollapseButtons() {
    if (!els.profileForm) return;
    els.profileForm.querySelectorAll(':scope > .form-section').forEach((sec) => {
      const header = sec.querySelector(':scope > .section-header');
      if (!header || header.querySelector('.sec-collapse-btn')) return;
      let actions = header.querySelector(':scope > .section-actions');
      if (!actions) {
        actions = document.createElement('div');
        actions.className = 'section-actions';
        header.appendChild(actions);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-sm btn-secondary sec-collapse-btn';
      btn.textContent = '▾';
      btn.title = 'Collapse or expand section';
      btn.setAttribute('aria-expanded', 'true');
      btn.addEventListener('click', () => {
        const collapsed = sec.classList.toggle('is-collapsed');
        btn.textContent = collapsed ? '▸' : '▾';
        btn.setAttribute('aria-expanded', String(!collapsed));
      });
      actions.appendChild(btn);
    });
  }

  async function clearClipboardImmediately() {
    clearTimeout(state.clipboardClearTimer);
    state.lastCopiedText = '';
    try {
      await writeClipboardText('');
      showToast('Clipboard cleared');
    } catch {
      showToast('Could not clear clipboard', true);
    }
  }

  function setContextMenuPickerOpen(open) {
    state.contextMenuPickerOpen = Boolean(open);
    if (els.contextMenuPickerBody) {
      els.contextMenuPickerBody.classList.toggle('hidden', !state.contextMenuPickerOpen);
    }
    if (els.toggleContextMenuPickerBtn) {
      els.toggleContextMenuPickerBtn.setAttribute('aria-expanded', String(state.contextMenuPickerOpen));
    }
  }

  function renderContextMenuChips() {
    if (!els.contextMenuChips || !Array.isArray(Storage.CONTEXT_MENU_OPTIONS)) return;
    const selected =
      state.settings && Array.isArray(state.settings.contextMenuFields)
        ? state.settings.contextMenuFields
        : Storage.CONTEXT_MENU_OPTIONS.map((o) => o.id);
    const activeSet = new Set(selected);
    if (els.contextMenuSummaryPill) {
      els.contextMenuSummaryPill.textContent = `${activeSet.size}/${Storage.CONTEXT_MENU_OPTIONS.length}`;
    }
    els.contextMenuChips.replaceChildren();
    Storage.CONTEXT_MENU_OPTIONS.forEach((opt) => {
      const active = activeSet.has(opt.id);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `blur-chip${active ? ' active' : ''}`;
      chip.setAttribute('aria-pressed', String(active));
      const check = document.createElement('span');
      check.textContent = active ? '✓' : '+';
      const lbl = document.createElement('span');
      lbl.textContent = opt.label;
      chip.append(check, lbl);
      chip.addEventListener('click', () => {
        const next = active
          ? selected.filter((id) => id !== opt.id)
          : [...selected, opt.id];
        updateSetting({ contextMenuFields: next });
      });
      els.contextMenuChips.appendChild(chip);
    });
  }

  function renderAutofillMappingsEditor() {
    if (!els.autofillMappingsList) return;
    els.autofillMappingsList.replaceChildren();
    const list = (state.settings && state.settings.autofillMappings) || [];
    list.forEach((m, idx) => {
      const row = document.createElement('div');
      row.className = 'rule-item-row';
      const patInp = document.createElement('input');
      patInp.type = 'text';
      patInp.value = m.pattern || '';
      patInp.placeholder = 'Keyword (e.g. work authorization)';
      patInp.addEventListener('change', () => {
        const next = [...list];
        next[idx] = { ...m, pattern: patInp.value.trim() };
        updateSetting({ autofillMappings: next });
      });
      const valInp = document.createElement('input');
      valInp.type = 'text';
      valInp.value = m.value || '';
      valInp.placeholder = 'Answer (supports {company})';
      valInp.addEventListener('change', () => {
        const next = [...list];
        next[idx] = { ...m, value: valInp.value };
        updateSetting({ autofillMappings: next });
      });
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        updateSetting({ autofillMappings: list.filter((_, i) => i !== idx) });
      });
      row.append(patInp, valInp, delBtn);
      els.autofillMappingsList.appendChild(row);
    });
  }

  function renderDomainRulesEditor() {
    if (!els.domainProfileRulesList) return;
    els.domainProfileRulesList.replaceChildren();
    const rules = (state.settings && state.settings.domainProfileRules) || [];
    const profiles = (state.profilesStore && state.profilesStore.profiles) || [];
    rules.forEach((r, idx) => {
      const row = document.createElement('div');
      row.className = 'rule-item-row';
      const hostInp = document.createElement('input');
      hostInp.type = 'text';
      hostInp.value = r.hostPattern || '';
      hostInp.placeholder = 'Domain (e.g. greenhouse.io)';
      hostInp.addEventListener('change', () => {
        const next = [...rules];
        next[idx] = { ...r, hostPattern: hostInp.value.trim().toLowerCase() };
        updateSetting({ domainProfileRules: next });
      });
      const profBtn = document.createElement('button');
      profBtn.type = 'button';
      profBtn.className = 'btn btn-sm btn-secondary';
      const currentIdx = Math.max(
        0,
        profiles.findIndex((p) => p.id === r.profileId)
      );
      const currentProf = profiles[currentIdx] || profiles[0];
      profBtn.textContent = currentProf ? `Profile: ${currentProf.name}` : 'Default';
      profBtn.title = 'Click to cycle profile';
      profBtn.addEventListener('click', () => {
        if (profiles.length === 0) return;
        const nextProf = profiles[(currentIdx + 1) % profiles.length];
        const next = [...rules];
        next[idx] = { ...r, profileId: nextProf.id };
        updateSetting({ domainProfileRules: next });
      });
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        updateSetting({ domainProfileRules: rules.filter((_, i) => i !== idx) });
      });
      row.append(hostInp, profBtn, delBtn);
      els.domainProfileRulesList.appendChild(row);
    });
  }

  function getCommandPaletteItems() {
    const q = els.cmdPaletteInput ? els.cmdPaletteInput.value.trim().toLowerCase() : '';
    const tokens = q.split(/\s+/).filter(Boolean);
    const matchesQ = (text) => tokens.every((t) => Core.tokenMatchesText(t, text.toLowerCase()));

    const items = [];
    const actions = [
      { id: 'act.fill', title: '1-Click Fill Current Page', sub: 'Autofill visible inputs on active tab', kind: 'Action', run: handleFillCurrentPage },
      { id: 'act.detect', title: 'Detect Page Job Info', sub: 'Extract Company, Role & URL into Context', kind: 'Action', run: () => detectJobInfoIntoTarget('context') },
      { id: 'act.blur', title: document.body.classList.contains('privacy-blur') ? 'Turn Off Privacy Blur' : 'Turn On Privacy Blur', sub: 'Hide & lock selected fields', kind: 'Action', run: () => togglePrivacyBlurWithKey(!document.body.classList.contains('privacy-blur')) },
      { id: 'act.clearclip', title: 'Clear Clipboard Now', sub: 'Wipe copied text immediately', kind: 'Action', run: clearClipboardImmediately },
      { id: 'act.settings', title: 'Open Settings', sub: 'Privacy, display, copy & autofill preferences', kind: 'Navigate', run: openSettingsView },
      { id: 'act.applied', title: 'Open Applied Tracker', sub: 'View stats, stage history & reminders', kind: 'Navigate', run: () => setMode('applied') },
      { id: 'act.edit', title: 'Open Edit Data', sub: 'Modify your saved profile fields', kind: 'Navigate', run: () => setMode('edit') }
    ];
    actions.forEach((a) => {
      if (matchesQ(`${a.title} ${a.sub} ${a.kind}`)) items.push(a);
    });

    (state.profilesStore.profiles || []).forEach((p) => {
      if (p.id !== state.profilesStore.activeProfileId && matchesQ(`switch profile ${p.name}`)) {
        items.push({
          id: `prof.${p.id}`,
          title: `Switch Profile: ${p.name}`,
          sub: 'Activate this career profile',
          kind: 'Profile',
          run: () => selectProfileById(p.id)
        });
      }
    });

    const entries = Core.buildUniversalIndex(state.profile, getRenderContext());
    entries.forEach((entry) => {
      if (Array.isArray(entry.subItems) && entry.subItems.length > 0) {
        entry.subItems.forEach((sub) => {
          const title = `${entry.title || entry.label} — ${sub.label}`;
          if (matchesQ(`${title} ${sub.value}`)) {
            items.push({
              id: `copy.${sub.id}`,
              title,
              sub: String(sub.displayValue || sub.value).slice(0, 80),
              kind: 'Copy',
              run: () => copyText(sub.value, sub.id, title, { sensitive: getBlurFieldsSet().has(getEntryBlurCategory(entry, sub)) })
            });
          }
        });
      } else if (matchesQ(`${entry.label} ${entry.value}`)) {
        items.push({
          id: `copy.${entry.id}`,
          title: entry.label,
          sub: String(entry.value).slice(0, 80),
          kind: 'Copy',
          run: () => copyText(entry.value, entry.id, entry.label, { sensitive: isEntrySensitive(entry) })
        });
      }
    });
    return items.slice(0, 40);
  }

  function renderCommandPaletteList() {
    if (!els.cmdPaletteList) return;
    const items = getCommandPaletteItems();
    if (state.cmdSelectedIndex >= items.length) {
      state.cmdSelectedIndex = Math.max(0, items.length - 1);
    }
    els.cmdPaletteList.replaceChildren();
    items.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'option';
      btn.className = `cmd-item${idx === state.cmdSelectedIndex ? ' active' : ''}`;
      const main = document.createElement('span');
      main.className = 'cmd-item-main';
      const t = document.createElement('span');
      t.className = 'cmd-item-title';
      t.textContent = item.title;
      const s = document.createElement('span');
      s.className = 'cmd-item-sub';
      s.textContent = item.sub;
      main.append(t, s);
      const kind = document.createElement('span');
      kind.className = 'cmd-item-kind';
      kind.textContent = item.kind;
      btn.append(main, kind);
      btn.addEventListener('click', () => executeCommandPaletteItem(item));
      els.cmdPaletteList.appendChild(btn);
    });
  }

  function executeCommandPaletteItem(item) {
    closeCommandPalette();
    if (item && typeof item.run === 'function') {
      item.run();
    }
  }

  function openCommandPalette() {
    if (!els.cmdPaletteBackdrop) return;
    state.cmdPaletteOpen = true;
    state.cmdSelectedIndex = 0;
    els.cmdPaletteBackdrop.classList.remove('hidden');
    if (els.cmdPaletteInput) {
      els.cmdPaletteInput.value = '';
      renderCommandPaletteList();
      els.cmdPaletteInput.focus();
    }
  }

  function closeCommandPalette() {
    if (!els.cmdPaletteBackdrop) return;
    state.cmdPaletteOpen = false;
    els.cmdPaletteBackdrop.classList.add('hidden');
  }

  async function updateSetting(patch) {
    state.settings = await Storage.saveSettings({
      ...state.settings,
      ...patch
    });
    applySettingsToUi();
    if (
      patch &&
      (Object.prototype.hasOwnProperty.call(patch, 'privacyBlur') ||
        Object.prototype.hasOwnProperty.call(patch, 'privacyBlurFields') ||
        Object.prototype.hasOwnProperty.call(patch, 'expandMultilineByDefault') ||
        Object.prototype.hasOwnProperty.call(patch, 'hideEmptyFields'))
    ) {
      renderIndexList();
      renderAppliedLog();
    }
  }

  function setSettingsTab(tab) {
    const validTabs = new Set(['privacy', 'appearance', 'copy', 'autofill']);
    const next = validTabs.has(tab) ? tab : 'privacy';
    state.activeSettingsTab = next;
    document.querySelectorAll('[data-settings-tab]').forEach((btn) => {
      const isMatch = btn.getAttribute('data-settings-tab') === next;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });
    document.querySelectorAll('[data-settings-panel]').forEach((panel) => {
      const isMatch = panel.getAttribute('data-settings-panel') === next;
      panel.classList.toggle('active', isMatch);
      panel.classList.toggle('hidden', !isMatch);
    });
  }

  function openSettingsView() {
    setSettingsTab(state.activeSettingsTab);
    setMode('settings');
  }

  function closeSettingsView() {
    if (state.activeMode !== 'settings') return;
    setMode(state.lastNonSettingsMode || 'index');
  }

  function renderAppLockStatus(status) {
    const enabled = Boolean(status && status.enabled);
    state.appLockEnabled = enabled;
    const badgePairs = [
      [els.appLockStatusBadge, els.enableAppLockBtn, els.changeAppLockBtn, els.lockNowBtn, els.disableAppLockBtn],
      [els.settingsLockBadge, els.settingsEnableLockBtn, els.settingsChangeLockBtn, els.settingsLockNowBtn, els.settingsDisableLockBtn]
    ];
    badgePairs.forEach(([badge, enableBtn, changeBtn, lockBtn, disableBtn]) => {
      if (badge) {
        badge.textContent = enabled ? 'Enabled (Encrypted at Rest)' : 'Disabled';
        badge.classList.toggle('enabled', enabled);
      }
      if (enableBtn) enableBtn.classList.toggle('hidden', enabled);
      if (changeBtn) changeBtn.classList.toggle('hidden', !enabled);
      if (lockBtn) lockBtn.classList.toggle('hidden', !enabled);
      if (disableBtn) disableBtn.classList.toggle('hidden', !enabled);
    });
    if (els.lockAppBtn) {
      els.lockAppBtn.classList.toggle('active', enabled);
      els.lockAppBtn.title = enabled ? 'Lock CopyDeck Vault Now' : 'Enable App Lock (At-Rest Encryption)';
    }
    refreshPrivacyKeyControls();
    resetAutoLockTimer();
  }

  async function handleEnableAppLock(isChange) {
    const pass1 = await openAppDialog({
      title: isChange ? 'Change App Lock PIN' : 'Enable App Lock',
      message: 'Encrypt local storage at rest with a passphrase or PIN (min 4 characters).',
      showInput: true,
      inputType: 'password',
      placeholder: 'New passphrase / PIN',
      confirmLabel: 'Next'
    });
    if (!pass1) return;
    if (pass1.length < 4) {
      showToast('Passphrase or PIN must be at least 4 characters', true);
      return;
    }
    const pass2 = await openAppDialog({
      title: 'Confirm Passphrase / PIN',
      message: 'Re-enter your passphrase/PIN. If forgotten, encrypted local data cannot be recovered.',
      showInput: true,
      inputType: 'password',
      placeholder: 'Confirm passphrase / PIN',
      confirmLabel: isChange ? 'Update PIN' : 'Enable Lock'
    });
    if (!pass2) return;
    if (pass1 !== pass2) {
      showToast('Passphrases did not match', true);
      return;
    }
    try {
      await Storage.enableAppLock(pass1);
      renderAppLockStatus({ enabled: true, unlocked: true });
      showToast(isChange ? 'Updated App Lock PIN' : 'App Lock enabled (encrypted at rest)');
    } catch (err) {
      showToast(err && err.message ? err.message : 'Could not enable App Lock', true);
    }
  }

  async function handleDisableAppLock() {
    const pass = await openAppDialog({
      title: 'Disable App Lock',
      message: 'Enter your current passphrase/PIN to decrypt and store your vault normally.',
      showInput: true,
      inputType: 'password',
      placeholder: 'Current passphrase / PIN',
      confirmLabel: 'Disable Lock',
      danger: true
    });
    if (!pass) return;
    try {
      await Storage.disableAppLock(pass);
      renderAppLockStatus({ enabled: false, unlocked: true });
      showToast('App Lock disabled');
    } catch {
      showToast('Incorrect passphrase or PIN', true);
    }
  }

  async function lockVaultNow() {
    clearTimeout(state.saveTimer);
    state.saveTimer = null;
    clearTimeout(state.contextSaveTimer);
    state.contextSaveTimer = null;
    state.profileDirty = false;
    state.contextDirty = false;
    await Storage.lockAppNow();
    const empty = Core.createEmptyProfile();
    state.profilesStore = {
      activeProfileId: 'default',
      profiles: [{ id: 'default', name: 'Default', data: empty }]
    };
    state.profile = empty;
    state.context = { company: '', role: '' };
    state.appliedLog = [];
    recordSyncedStoreState(state.profilesStore);
    els.ctxCompany.value = '';
    els.ctxRole.value = '';
    renderProfileSelect();
    renderAllEditors();
    renderAppliedLog();
    renderIndex();
    if (els.unlockPassInput) els.unlockPassInput.value = '';
    if (els.unlockError) {
      els.unlockError.textContent = '';
      els.unlockError.classList.add('hidden');
    }
    if (els.lockOverlay) els.lockOverlay.classList.remove('hidden');
    if (els.unlockPassInput) els.unlockPassInput.focus();
  }

  function hydrateUnlockedVault(profilesStore, context, dateFormat, appliedLog) {
    state.profilesStore = profilesStore;
    state.profile = getActiveProfileEntry().data;
    state.profileDirty = false;
    state.context = context;
    state.contextDirty = false;
    state.dateFormat = dateFormat;
    state.appliedLog = appliedLog;
    recordSyncedStoreState(profilesStore);
    els.ctxCompany.value = context.company || '';
    els.ctxRole.value = context.role || '';
    els.dateFormatSelect.value = dateFormat;
    syncCustomSelect(els.dateFormatSelect);
    setContextOpen(false);
    renderProfileSelect();
    renderAllEditors();
    renderAppliedLog();
    renderIndex();
    updateIndexCount();
  }

  let syncPollPromise = null;

  async function syncProfilesFromStorageIfChanged() {
    if (state.profileDirty || state.saveInFlightPromise) return;
    const lockStatus = await Storage.getAppLockStatus();
    if (lockStatus.enabled && !lockStatus.unlocked) return;
    const freshStore = await Storage.loadProfilesStore();
    const active =
      freshStore.profiles.find((p) => p.id === freshStore.activeProfileId) || freshStore.profiles[0];
    const nextUpdatedAt = (active && active.data && active.data.updatedAt) || '';
    const nextMetaSig = getProfilesMetaSignature(freshStore);
    if (nextUpdatedAt === state.lastSyncedUpdatedAt && nextMetaSig === state.lastSyncedProfileNamesSig) {
      return;
    }
    state.profilesStore = freshStore;
    state.profile = getActiveProfileEntry().data;
    recordSyncedStoreState(freshStore);
    renderProfileSelect();
    renderAllEditors();
    renderIndex();
  }

  async function syncAllFromStorageSafe() {
    if (syncPollPromise) return syncPollPromise;
    syncPollPromise = (async () => {
      try {
        const lockStatus = await Storage.getAppLockStatus();
        renderAppLockStatus(lockStatus);
        if (lockStatus.enabled && !lockStatus.unlocked) {
          if (els.lockOverlay && els.lockOverlay.classList.contains('hidden')) {
            await lockVaultNow();
          }
          return;
        }
        if (els.lockOverlay && !els.lockOverlay.classList.contains('hidden')) {
          const [profilesStore, context, dateFormat, appliedLog] = await Promise.all([
            Storage.loadProfilesStore(),
            Storage.loadContext(),
            Storage.loadDateFormat(),
            Storage.loadAppliedLog()
          ]);
          els.lockOverlay.classList.add('hidden');
          hydrateUnlockedVault(profilesStore, context, dateFormat, appliedLog);
          return;
        }

        const [theme, dateFormat, loadedSettings, context, appliedLog] = await Promise.all([
          Storage.loadTheme(),
          Storage.loadDateFormat(),
          Storage.loadSettings(),
          state.contextDirty ? Promise.resolve(state.context) : Storage.loadContext(),
          Storage.loadAppliedLog()
        ]);
        state.settings = loadedSettings;
        state.dateFormat = dateFormat;
        applyTheme(theme);
        if (!state.contextDirty) {
          state.context = context;
          if (document.activeElement !== els.ctxCompany) els.ctxCompany.value = context.company || '';
          if (document.activeElement !== els.ctxRole) els.ctxRole.value = context.role || '';
          updateContextIndicator();
        }
        state.appliedLog = appliedLog;
        applySettingsToUi();
        await syncProfilesFromStorageIfChanged();
        renderAppliedLog();
        renderIndex();
      } catch {
        // Ignore transient sync errors cleanly
      } finally {
        syncPollPromise = null;
      }
    })();
    return syncPollPromise;
  }

  function initStorageSyncListeners() {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushProfileSave();
        flushContextSave();
      } else {
        syncAllFromStorageSafe();
      }
    });
    window.addEventListener('pagehide', () => {
      flushProfileSave();
      flushContextSave();
    });
    window.addEventListener('beforeunload', () => {
      flushProfileSave();
      flushContextSave();
    });

    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener(async (changes, areaName) => {
        try {
          if (areaName === 'session' && changes[Storage.SESSION_PASS_KEY]) {
            await syncAllFromStorageSafe();
            return;
          }
          if (areaName !== 'local') return;

          if (changes[Storage.LOCK_META_KEY] || changes[Storage.LOCKED_VAULT_KEY]) {
            await syncAllFromStorageSafe();
            return;
          }
          if (changes[Storage.SETTINGS_KEY]) {
            state.settings = await Storage.loadSettings();
            applySettingsToUi();
            renderIndex();
            renderAppliedLog();
          }
          if (changes[Storage.THEME_KEY]) {
            applyTheme(await Storage.loadTheme());
          }
          if (changes[Storage.DATE_FORMAT_KEY]) {
            state.dateFormat = await Storage.loadDateFormat();
            if (els.dateFormatSelect) {
              els.dateFormatSelect.value = state.dateFormat;
              syncCustomSelect(els.dateFormatSelect);
            }
            updateContextIndicator();
            renderIndex();
          }
          if (changes[Storage.CONTEXT_KEY] && !state.contextDirty) {
            state.context = await Storage.loadContext();
            if (document.activeElement !== els.ctxCompany) {
              els.ctxCompany.value = state.context.company || '';
            }
            if (document.activeElement !== els.ctxRole) {
              els.ctxRole.value = state.context.role || '';
            }
            updateContextIndicator();
            renderIndex();
          }
          if (changes[Storage.APPLIED_LOG_KEY]) {
            state.appliedLog = await Storage.loadAppliedLog();
            renderAppliedLog();
            updateDuplicateWarnings();
          }
          if (changes[Storage.PROFILES_KEY] || changes[Storage.STORAGE_KEY]) {
            await syncProfilesFromStorageIfChanged();
          }
        } catch {
          // Ignore sync listener errors if locked or closing
        }
      });
    }
  }

  async function init() {
    cacheElements();
    initCustomSelects();
    const params = new URLSearchParams(window.location.search);
    if (params.get('full') === '1') {
      document.body.classList.add('full-mode');
      els.openFullBtn.classList.add('hidden');
      els.expandLayoutBtn.classList.remove('hidden');
    }
    if (params.get('sidepanel') === '1') {
      document.body.classList.add('sidepanel-mode');
      if (els.openSidePanelBtn) els.openSidePanelBtn.classList.add('hidden');
    }

    const [theme, dateFormat, lockStatus, loadedSettings, hasKey] = await Promise.all([
      Storage.loadTheme(),
      Storage.loadDateFormat(),
      Storage.getAppLockStatus(),
      Storage.loadSettings(),
      Storage.hasPrivacyKey()
    ]);
    state.settings = loadedSettings;
    if (state.settings.blurOnOpen && hasKey && !state.settings.privacyBlur) {
      state.settings = await Storage.saveSettings({ ...state.settings, privacyBlur: true });
    }
    state.activeCategory = state.settings.defaultCategory || 'all';
    state.dateFormat = dateFormat;
    applyTheme(theme);
    applySettingsToUi();
    renderAppLockStatus(lockStatus);
    bindGlobalListeners();
    initSectionCollapseButtons();
    initStorageSyncListeners();

    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (chrome.runtime && chrome.runtime.lastError) return;
        const t = tabs && tabs[0];
        if (t) {
          if (t.id !== undefined) state.activeTabId = t.id;
          if (t.windowId !== undefined) state.currentWindowId = t.windowId;
          if (t.url) state.activeTabUrl = t.url;
        }
      });
    }
    if (typeof chrome !== 'undefined' && chrome.windows && chrome.windows.getCurrent) {
      chrome.windows.getCurrent((win) => {
        if (chrome.runtime && chrome.runtime.lastError) return;
        if (win && win.id !== undefined) state.currentWindowId = win.id;
      });
    }

    const modeParam = params.get('mode');
    const requestedMode =
      modeParam === 'edit' || modeParam === 'applied' || modeParam === 'index' || modeParam === 'settings'
        ? modeParam
        : state.settings.defaultView || 'index';

    if (lockStatus.enabled && !lockStatus.unlocked) {
      els.lockOverlay.classList.remove('hidden');
      setMode(requestedMode);
      els.unlockPassInput.focus();
      return;
    }

    const [profilesStore, context, appliedLog] = await Promise.all([
      Storage.loadProfilesStore(),
      Storage.loadContext(),
      Storage.loadAppliedLog()
    ]);
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.query) {
      try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        const tabUrl = tabs && tabs[0] && tabs[0].url ? tabs[0].url : '';
        if (tabs && tabs[0]) {
          if (tabs[0].id !== undefined) state.activeTabId = tabs[0].id;
          if (tabs[0].windowId !== undefined) state.currentWindowId = tabs[0].windowId;
        }
        state.activeTabUrl = tabUrl;
        if (tabUrl && state.settings.autoSwitchProfileByDomain !== false) {
          const lowerUrl = tabUrl.toLowerCase();
          const hit = (state.settings.domainProfileRules || []).find(
            (r) => r.hostPattern && lowerUrl.includes(r.hostPattern.toLowerCase())
          );
          if (hit && hit.profileId && hit.profileId !== profilesStore.activeProfileId) {
            const exists = (profilesStore.profiles || []).some((p) => p.id === hit.profileId);
            if (exists) {
              profilesStore.activeProfileId = hit.profileId;
              await Storage.saveProfilesStore(profilesStore);
            }
          }
        }
      } catch {
        // ignore tab query errors in non-tab contexts
      }
    }
    hydrateUnlockedVault(profilesStore, context, dateFormat, appliedLog);
    renderSnapshotsList();
    if (state.settings.openContextOnStart) {
      setContextOpen(true);
    }
    applySettingsToUi();
    document.addEventListener('pointerdown', resetAutoLockTimer, { passive: true });
    document.addEventListener('keydown', resetAutoLockTimer, { passive: true });
    setMode(requestedMode);
    syncTopbarOverflow();
    if (requestedMode === 'index') {
      els.searchInput.focus();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
