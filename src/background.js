importScripts('schema.js', 'crypto.js', 'storage.js');

const ROOT_MENU_ID = 'copydeck_root';

const MENU_SPECS = [
  { id: 'fullName', title: 'Full Name' },
  { id: 'firstName', title: 'First Name' },
  { id: 'lastName', title: 'Last Name' },
  { id: 'email', title: 'Email Address' },
  { id: 'mobile', title: 'Mobile Number' },
  { id: 'linkedin', title: 'LinkedIn URL' },
  { id: 'github', title: 'GitHub URL' },
  { id: 'portfolio', title: 'Portfolio URL' },
  { id: 'address', title: 'Full Address' },
  { id: 'dob', title: 'Date of Birth' },
  { id: 'college', title: 'University / College' },
  { id: 'collegeCgpa', title: 'College CGPA' },
  { id: 'tenthScore', title: '10th Score' },
  { id: 'twelfthScore', title: '12th Score' },
  { id: 'skills', title: 'All Technical Skills' },
  { id: 'whyJoin', title: 'Why I Want to Join' },
  { id: 'strengths', title: "What I'm Good At" }
];

function resolveMenuValue(key, profile, context, dateFormat) {
  const p = profile.personal;
  const fullName =
    [p.firstName, p.middleName, p.lastName, p.suffix]
      .map((s) => (s || '').trim())
      .filter(Boolean)
      .join(' ') || p.fullName.trim();

  const fullAddress =
    p.address.trim() ||
    [p.city, p.state, p.postalCode, p.country]
      .map((s) => (s || '').trim())
      .filter(Boolean)
      .join(', ');

  const Core = globalThis.MyDataCore;
  const ctx = { ...context, dateFormat };

  const map = {
    fullName,
    firstName: p.firstName.trim(),
    lastName: p.lastName.trim(),
    email: p.email.trim(),
    mobile: p.mobile.trim(),
    linkedin: profile.links.linkedin.trim(),
    github: profile.links.github.trim(),
    portfolio: profile.links.portfolio.trim(),
    address: fullAddress,
    dob: Core.formatDateByPreference(p.dob, dateFormat),
    college: (profile.education.college.institution || '').trim(),
    collegeCgpa: (profile.education.college.score || '').trim(),
    tenthScore: (profile.education.tenth.score || '').trim(),
    twelfthScore: (profile.education.twelfth.score || '').trim(),
    skills: Core.dedupeSkillsList(profile.skills, profile.sectionCustomFields.skills).join(', '),
    whyJoin: Core.applyTemplate(profile.prompts.whyJoin, ctx, profile).trim(),
    strengths: Core.applyTemplate(profile.prompts.strengths, ctx, profile).trim()
  };
  return map[key] || '';
}

function rebuildContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: ROOT_MENU_ID,
      title: 'CopyDeck — Paste Field',
      contexts: ['editable']
    });
    for (const item of MENU_SPECS) {
      chrome.contextMenus.create({
        id: `copydeck_${item.id}`,
        parentId: ROOT_MENU_ID,
        title: item.title,
        contexts: ['editable']
      });
    }
  });
}

function insertTextIntoFocusedElement(textToInsert) {
  const el = document.activeElement;
  if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA' && !el.isContentEditable)) {
    return false;
  }

  if (el.isContentEditable) {
    document.execCommand('insertText', false, textToInsert);
    return true;
  }

  const start = typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
  const end = typeof el.selectionEnd === 'number' ? el.selectionEnd : el.value.length;
  const nextVal = el.value.slice(0, start) + textToInsert + el.value.slice(end);

  const proto =
    el.tagName === 'TEXTAREA'
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor && typeof descriptor.set === 'function') {
    descriptor.set.call(el, nextVal);
  } else {
    el.value = nextVal;
  }

  const cursorPos = start + textToInsert.length;
  if (typeof el.setSelectionRange === 'function') {
    el.setSelectionRange(cursorPos, cursorPos);
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

async function syncContextMenus() {
  try {
    const Storage = globalThis.MyDataStorage;
    if (Storage && typeof Storage.loadSettings === 'function') {
      const settings = await Storage.loadSettings();
      if (settings && settings.enableContextMenu === false) {
        chrome.contextMenus.removeAll();
        return;
      }
    }
  } catch {
    // Fallback to creating menus cleanly
  }
  rebuildContextMenus();
}

chrome.runtime.onInstalled.addListener(() => {
  syncContextMenus();
});

chrome.runtime.onStartup.addListener(() => {
  syncContextMenus();
});

if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    const Storage = globalThis.MyDataStorage;
    if (areaName === 'local' && Storage && changes[Storage.SETTINGS_KEY]) {
      syncContextMenus();
    }
  });
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!info.menuItemId || !String(info.menuItemId).startsWith('copydeck_') || !tab || !tab.id) {
    return;
  }
  const key = String(info.menuItemId).slice('copydeck_'.length);
  const Storage = globalThis.MyDataStorage;
  const lockStatus = await Storage.getAppLockStatus();
  if (lockStatus.enabled && !lockStatus.unlocked) {
    return;
  }
  const [profile, context, dateFormat] = await Promise.all([
    Storage.loadProfile(),
    Storage.loadContext(),
    Storage.loadDateFormat()
  ]);
  const value = resolveMenuValue(key, profile, context, dateFormat);
  if (!value) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: info.frameId !== undefined ? [info.frameId] : undefined },
      func: insertTextIntoFocusedElement,
      args: [value]
    });
  } catch {
    // Ignore restricted chrome:// or extension pages where scripting is disallowed
  }
});
