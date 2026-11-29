import { downloadPDF } from './report.js';
import { createSubmissionGuide } from './submission-guide.js';

const storeKey = 'dik1305-a11-student-v2';
const $ = (selector) => document.querySelector(selector);
const keyNames = ['title', 'url', 'description'];
const clean = (text) => String(text ?? '').trim().replace(/\s+/g, ' ');
const jsonText = (object) => JSON.stringify(object, null, 2);

function restore() {
  try {
    return JSON.parse(sessionStorage.getItem(storeKey)) || {};
  } catch {
    return {};
  }
}

function writeSession(state) {
  try {
    sessionStorage.setItem(storeKey, JSON.stringify(state));
  } catch {
    // Students can finish the current attempt without storage permissions.
  }
}

function webURL(text) {
  try {
    const parsed = new URL(text);
    return /^https?:$/.test(parsed.protocol) && !parsed.username && !parsed.password ? parsed : null;
  } catch {
    return null;
  }
}

export function createStudentLab(options) {
  const { assignments, assignedSlot, initialSlot, onSelect, getRepo, parseRepo, parsePull, readPull, copyText, notify } = options;
  const version = restore();
  const tasksById = new Map(assignments.map((task) => [task.id, task]));
  const fields = Object.fromEntries(keyNames.map((key) => [key, $('#draft-' + key)]));
  const entrySelect = $('#entry-slot');
  $('#student-profile').noValidate = true;
  $('#draft-form').noValidate = true;
  for (const task of assignments) entrySelect.add(new Option(task.id + ' · ' + task.type + ' · ' + task.category, task.id));
  entrySelect.value = assignedSlot || initialSlot || version.taskId || (getRepo() ? '' : assignments[0].id);
  entrySelect.disabled = Boolean(assignedSlot);

  let profile = version.profile?.firstName && version.profile?.lastName && version.profile?.group ? version.profile : null;
  let task = tasksById.get(version.taskId);
  if (assignedSlot && task?.id !== assignedSlot) profile = null;
  let draft = profile && task && version.draft ? version.draft : {};
  let phase = profile && version.confirmed ? Math.min(2, Number(version.phase) || 0) : 0;
  let confirmed = Boolean(profile && version.confirmed);
  let pullReport = null;
  let pending = null;
  let downloading = false;
  const copyDraft = () => copyText(jsonText(draft));
  const guide = createSubmissionGuide({
    getTask: () => task, getDraft: () => draft, getRepo, parseRepo, copyDraft,
    onProgress(modeChanged) {
      if (modeChanged) clearVerification();
      openPhase(1, false);
    },
    onReady() { openPhase(2); },
  });
  const sameRepo = typeof version.repo !== 'string' || version.repo.toLowerCase() === getRepo().toLowerCase();
  const restoredGuide = sameRepo ? version.guide || (phase === 2 ? { completed: true } : {}) : {};
  guide.reset(profile ? restoredGuide : {});
  if (phase === 2 && !guide.snapshot().completed) phase = 1;

  function renderEntryHelp() {
    $('#entry-help').textContent = assignedSlot ? 'Vazifa sizga havola orqali biriktirilgan.'
      : getRepo() ? 'O‘qituvchi bergan raqamni tanlang.'
        : 'Mashq uchun birinchi raqam tanlangan. Boshqasini ham tanlashingiz mumkin.';
    const selected = tasksById.get(entrySelect.value);
    $('#entry-task-preview').hidden = !selected;
    if (selected) {
      $('#entry-task-title').textContent = selected.id + '-vazifa · ' + selected.prompt;
      $('#entry-task-instruction').textContent = selected.instruction;
    }
  }
  entrySelect.addEventListener('change', renderEntryHelp);
  renderEntryHelp();

  function persist() {
    if (!profile || !task) return;
    writeSession({ profile, taskId: task.id, draft, phase, confirmed, repo: getRepo(), guide: guide.snapshot(), pr: $('#report-pr').value });
  }

  function show(profileFormVisible) {
    $('#student-entry').hidden = !profileFormVisible;
    $('#student-workspace').hidden = profileFormVisible;
  }

  function showProfile() {
    $('#first-name').value = profile?.firstName || '';
    $('#last-name').value = profile?.lastName || '';
    $('#group-name').value = profile?.group || '';
    $('#student-profile-feedback').textContent = '';
    show(true);
  }

  function openPhase(next, scroll = true) {
    phase = next;
    for (const node of document.querySelectorAll('[data-lab-panel]')) {
      node.hidden = Number(node.dataset.labPanel) !== next;
    }
    for (const button of document.querySelectorAll('[data-lab-step]')) {
      const index = Number(button.dataset.labStep);
      button.disabled = index === 1 ? !confirmed : index === 2 && (!confirmed || !guide.snapshot().completed);
      if (index === next) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    }
    $('#report-resource').textContent = draft.title ? 'Resurs · ' + draft.title : '';
    const practice = guide.mode() === 'practice';
    $('#report-title').textContent = practice ? 'Mashq hisobotini yuklab oling' : 'PDF hisobotni yuklab oling';
    $('#report-intro').textContent = practice ? 'Bu PDF sinov natijasini ko‘rsatadi.'
      : 'GitHub’dagi taklif havolasini kiriting. O‘qituvchi uni ko‘rib chiqadi. PDF’ni hozir yuklab olib, Telegram guruhiga yuborishingiz mumkin.';
    $('#report-pr-fields').hidden = practice;
    $('#report-verify').hidden = practice;
    $('#report-download').hidden = practice;
    $('#report-practice').hidden = !practice;
    guide.render();
    persist();
    if (scroll) document.querySelector('.lab-steps').scrollIntoView({ block: 'nearest' });
  }

  function renderDraft() {
    $('#draft-card-title').textContent = draft.title || 'Resurs nomi';
    $('#draft-card-description').textContent = draft.description || 'Bu yerda izohingiz ko‘rinadi.';
    const link = $('#draft-card-link');
    const url = webURL(draft.url);
    link.hidden = !url;
    if (url) {
      link.href = url.href;
      link.textContent = url.hostname + ' · ochish';
    } else {
      link.removeAttribute('href');
    }
    $('#task-json').textContent = jsonText(draft);
  }

  function renderWorkspace(scroll = false) {
    const fullName = profile.firstName + ' ' + profile.lastName;
    $('#student-name').textContent = fullName;
    $('#student-group').textContent = profile.group;
    $('#student-slot-caption').textContent = task.id + ' · ' + task.type;
    $('#report-person').textContent = fullName + ' · ' + profile.group;
    $('#report-task').textContent = 'Vazifa ' + task.id + ' · ' + task.type + ' · resources/' + task.id + '.json';
    $('#task-action').textContent = task.action;
    $('#task-topic').textContent = task.prompt;
    $('#task-instruction').textContent = task.instruction;
    $('#task-criterion').textContent = task.criterion;
    $('#task-example').textContent = 'Misol: ' + task.example.title + ' — ' + task.example.description;
    $('#task-example-link').href = task.example.url;
    for (const key of keyNames) {
      fields[key].value = draft[key] || '';
      fields[key].readOnly = !task.editable.includes(key);
      $('[data-ready="' + key + '"]').hidden = !fields[key].readOnly;
    }
    $('#draft-feedback').textContent = '';
    renderDraft();
    show(false);
    openPhase(phase, scroll);
  }

  function reportFeedback(message = '', type = '') {
    const text = $('#report-feedback');
    text.textContent = message;
    text.dataset.type = type;
  }

  function clearVerification() {
    pending?.abort();
    pending = null;
    pullReport = null;
    $('#report-verify').disabled = false;
    reportFeedback();
  }

  function validPull() {
    const pull = parsePull($('#report-pr').value.trim());
    if (!pull) {
      reportFeedback('GitHub’da yuborgan taklif sahifasining to‘liq havolasini kiriting.', 'error');
      $('#report-pr').focus();
      return null;
    }
    if (getRepo() && pull.name.toLowerCase() !== getRepo().toLowerCase()) {
      reportFeedback('Havola darsga biriktirilgan repozitoriyga tegishli bo‘lishi kerak.', 'error');
      return null;
    }
    return pull;
  }

  $('#student-profile').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const nextProfile = { firstName: clean(data.firstName), lastName: clean(data.lastName), group: clean(data.group) };
    const nextTask = tasksById.get(entrySelect.value);
    if (!nextProfile.firstName || !nextProfile.lastName || !nextProfile.group || !nextTask) {
      const missing = !nextProfile.firstName ? ['#first-name', 'Ismingizni kiriting.']
        : !nextProfile.lastName ? ['#last-name', 'Familiyangizni kiriting.']
          : !nextProfile.group ? ['#group-name', 'Guruhingizni kiriting.']
            : ['#entry-slot', 'Vazifa raqamini tanlang.'];
      $('#student-profile-feedback').textContent = missing[1];
      $(missing[0]).focus();
      return;
    }
    const same = task?.id === nextTask.id && profile && JSON.stringify(nextProfile) === JSON.stringify(profile);
    profile = nextProfile;
    task = nextTask;
    if (!same) {
      draft = { ...task.starter };
      phase = 0;
      confirmed = false;
      guide.reset();
      clearVerification();
      $('#report-pr').value = '';
    }
    onSelect(task);
    renderWorkspace(true);
  });

  $('#edit-student').addEventListener('click', () => {
    showProfile();
    $('#first-name').focus();
  });

  for (const key of keyNames) {
    fields[key].addEventListener('input', () => {
      draft[key] = fields[key].value;
      confirmed = false;
      guide.reset({ choice: guide.snapshot().choice });
      clearVerification();
      renderDraft();
      openPhase(0, false);
    });
  }

  $('#draft-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const url = webURL(draft.url);
    if (!draft.title.trim() || !draft.description.trim() || !url) {
      const missing = !draft.title.trim() ? ['title', 'Resurs nomini yozing.']
        : !url ? ['url', 'Havola https:// yoki http:// bilan boshlanishi kerak.']
          : ['description', 'Resurs nima uchun foydali ekanini yozing.'];
      $('#draft-feedback').textContent = missing[1];
      fields[missing[0]].focus();
      return;
    }
    draft = Object.fromEntries(keyNames.map((key) => [key, draft[key].trim()]));
    confirmed = true;
    $('#draft-feedback').textContent = '';
    renderDraft();
    openPhase(1);
  });

  for (const button of document.querySelectorAll('[data-lab-step]')) {
    button.addEventListener('click', () => openPhase(Number(button.dataset.labStep), false));
  }
  $('#copy-task-json').addEventListener('click', copyDraft);
  $('#copy-commands').addEventListener('click', () => copyText($('#task-commands').textContent));
  $('#report-pr').addEventListener('input', () => { clearVerification(); persist(); });

  $('#report-verify').addEventListener('click', async () => {
    const pull = validPull();
    if (!pull) return;
    clearVerification();
    const request = new AbortController();
    pending = request;
    $('#report-verify').disabled = true;
    reportFeedback('GitHub’dagi holat tekshirilmoqda…');
    try {
      const result = await readPull(pull, 'resources/' + task.id + '.json', AbortSignal.any([request.signal, AbortSignal.timeout(10000)]));
      if (pending !== request) return;
      pullReport = { pull, ...result };
      reportFeedback(result.badge + (result.correct ? ' · fayl va main to‘g‘ri.' : ' · fayl yoki asosiy tarmoqni tekshiring.'), result.correct ? 'success' : 'error');
    } catch {
      if (pending !== request) return;
      reportFeedback('GitHub javob bermadi. Hisobotda PR tasdiqlanmaganini ko‘rsatamiz.', 'error');
    } finally {
      if (pending === request) $('#report-verify').disabled = false;
    }
  });

  async function makeReport(practice) {
    if (!confirmed || !profile || !task || downloading || !guide.snapshot().completed || (guide.mode() === 'practice') !== practice) return;
    const pull = practice ? null : validPull();
    if (!practice && !pull) return;
    const checked = !practice && pullReport?.pull.href === pull.href ? pullReport : null;
    if (checked && !checked.correct) {
      reportFeedback('Hisobot uchun biriktirilgan fayl va main tarmog‘iga tegishli to‘g‘ri PR kiriting.', 'error');
      return;
    }
    const status = practice ? 'Mashq. GitHub’da topshiriq yuborilgani tasdiqlanmagan.'
      : checked ? checked.badge + ' · PR fayli va main tekshirildi.'
        : 'PR havolasi kiritildi. GitHub holati tekshirilmagan.';
    const date = new Intl.DateTimeFormat('uz-Latn-UZ', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tashkent' }).format(new Date());
    downloading = true;
    $('#report-download').disabled = true;
    $('#report-practice').disabled = true;
    reportFeedback('PDF tayyorlanmoqda…');
    try {
      await downloadPDF({ profile, task, draft, pull, status, date, practice });
      reportFeedback('PDF yuklab olindi. Faylni Telegram guruhiga yuborishingiz mumkin.', 'success');
      notify('Hisobot tayyor.');
    } catch {
      reportFeedback('PDF tayyorlab bo‘lmadi. Yuklab olishni qayta bosing.', 'error');
    } finally {
      downloading = false;
      $('#report-download').disabled = false;
      $('#report-practice').disabled = false;
    }
  }

  $('#report-form').addEventListener('submit', (event) => { event.preventDefault(); makeReport(false); });
  $('#report-practice').addEventListener('click', () => makeReport(true));

  if (profile && task) {
    onSelect(task);
    $('#report-pr').value = sameRepo ? version.pr || '' : '';
    renderWorkspace();
  } else {
    showProfile();
  }

  return {
    hasProfile: () => Boolean(profile),
    refreshRepository() {
      const changed = guide.refreshRepo();
      if (changed) {
        clearVerification();
        $('#report-pr').value = '';
        if (confirmed) openPhase(1, false);
        else if (!profile && !assignedSlot && !initialSlot) entrySelect.value = getRepo() ? '' : assignments[0].id;
      }
      renderEntryHelp();
    },
  };
}
