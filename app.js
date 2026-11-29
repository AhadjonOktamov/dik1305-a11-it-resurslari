import { assignments, demo } from './assignments.js';
import { createStudentLab } from './student-lab.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const sections = all('[data-page]');
const params = new URLSearchParams(location.search);
const storageKey = 'dik1305-a11-v1';

function readPreference(key) {
  try {
    return localStorage.getItem(storageKey + key);
  } catch {
    return null;
  }
}

function savePreference(key, value) {
  try {
    if (value) localStorage.setItem(storageKey + key, value);
    else localStorage.removeItem(storageKey + key);
  } catch {
    // The current page remains usable when browser storage is unavailable.
  }
}

function normalizeRepo(input = '') {
  const name = input.trim().replace(/^https:\/\/github\.com\//i, '').replace(/\/$/, '').replace(/\.git$/i, '');
  return /^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9._-]{1,100}$/i.test(name) && !name.endsWith('/.') && !name.endsWith('/..')
    ? name
    : '';
}

function pagesRepo() {
  const match = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
  if (!match) return '';
  const root = location.pathname.split('/')[1];
  return normalizeRepo(match[1] + '/' + (root && root !== 'index.html' ? root : location.hostname));
}

const siteRepo = location.hostname === 'dik1305-a11-git-lab.ergashevmuhammadsodi.chatgpt.site'
  ? 'MrErgashev/dik1305-a11-it-resurslari'
  : '';
const defaultRepo = pagesRepo() || siteRepo;
let repo = normalizeRepo(params.get('repo') ?? '') || normalizeRepo(readPreference('repo') ?? '') || defaultRepo;
const starterCards = [
  { id: 'starter-git', category: 'Git' },
  { id: 'starter-python', category: 'Python' },
  { id: 'starter-ui', category: 'UI/UX' },
];
const assignedSlot = assignments.find((item) => item.id === params.get('assignment'))?.id || '';
const initialSlot = assignments.find((item) => item.id === params.get('slot'))?.id || '';
let slot = assignments.find((item) => item.id === (assignedSlot || initialSlot || readPreference('slot'))) || assignments[0];
let currentPage = '';
let demoStep = 0;
let noticeTimer;
let catalogRequest;
let prRequest;
let studentLab;

const repositoryURL = () => repo ? 'https://github.com/' + repo : '';
const resourcePath = (id) => 'resources/' + id + '.json';
const jsonExample = (object) => JSON.stringify(object, null, 2);

let trainerStep = 0;
const trainerMessages = [
  'Pro Git kartochkasi tayyor. Avval o‘zgarishni tarixga yozamiz.',
  'O‘zgarish kompyuterdagi tarixga yozildi. Bu commit. Endi uni GitHub’ga yuboramiz.',
  'Kartochka GitHub’dagi nusxangizda ko‘rindi. Bu yuborish push deyiladi. Guruh saytiga qo‘shish uchun taklif yuboramiz.',
  'Qo‘shish taklifi yuborildi. Bu Pull Request. O‘qituvchi faylni ko‘rib chiqadi.',
  'Taklif birlashtirildi. Bu merge. Pro Git kartochkasi endi umumiy katalogda.',
];
const trainerButtons = all('[data-trainer]');

function renderTrainer() {
  $('#trainer-local').textContent = trainerStep >= 1 ? 'Pro Git tarixda saqlandi' : 'Pro Git fayli tayyor';
  $('#trainer-branch').textContent = trainerStep >= 3 ? 'O‘qituvchiga taklif yuborildi' : trainerStep >= 2 ? 'Pro Git nusxada ko‘rinadi' : 'O‘zgarish kutilmoqda';
  $('#trainer-main').textContent = trainerStep >= 4 ? 'Pro Git katalogda' : 'Kartochka kutilmoqda';
  $('#trainer-status').textContent = trainerMessages[trainerStep];
  for (const node of all('[data-trainer-node]')) {
    node.dataset.active = String(trainerStep >= Number(node.dataset.trainerNode));
  }
  for (const button of trainerButtons) {
    const step = Number(button.dataset.trainer);
    button.hidden = step ? step !== trainerStep + 1 : trainerStep === 0;
  }
  $('#trainer-start-task').hidden = trainerStep !== 4;
}
for (const button of trainerButtons) {
  button.addEventListener('click', () => {
    trainerStep = Number(button.dataset.trainer);
    renderTrainer();
    (trainerStep === 4 ? $('#trainer-start-task') : $('[data-trainer="' + (trainerStep + 1) + '"]')).focus({ preventScroll: true });
  });
}
function showIntroSection(heading, section) {
  $(heading).focus({ preventScroll: true });
  $(section).scrollIntoView({ block: 'start', behavior: 'instant' });
}
$('#open-project-brief').addEventListener('click', () => showIntroSection('#project-brief-title', '#project-brief'));
$('#start-demo').addEventListener('click', () => showIntroSection('#trainer-title', '#quick-demo'));
renderTrainer();

function syncURL(key, value) {
  const next = new URL(location.href);
  if (value) next.searchParams.set(key, value);
  else next.searchParams.delete(key);
  history.replaceState(null, '', next);
}

function notify(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { toast.hidden = true; }, 2900);
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    notify('Nusxalandi.');
  } catch {
    window.prompt('Nusxalash uchun matnni belgilang.', value);
  }
}

function setupTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const dark = theme === 'dark';
  $('.logo').src = 'assets/CyberUniversity_logo_' + (dark ? 'dark' : 'light') + '.svg';
  const button = $('#theme-toggle');
  button.textContent = dark ? '☀' : '☾';
  const label = dark ? 'Kunduzgi rejimga o‘tish' : 'Tungi rejimga o‘tish';
  button.setAttribute('aria-label', label);
  button.title = label;
}

$('#theme-toggle').addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setupTheme(theme);
  savePreference('theme', theme);
});
setupTheme(readPreference('theme') === 'dark' ? 'dark' : 'light');

function renderPage(focusTitle = false) {
  const next = location.hash.slice(1);
  if (next === 'dars') {
    $('#dars').scrollIntoView();
    return;
  }
  const section = sections.find((panel) => panel.dataset.page === next) || sections[0];
  const active = sections.indexOf(section);
  for (const panel of sections) panel.hidden = panel !== section;
  all('[data-nav]').forEach((link, index) => {
    link.classList.toggle('active', index === active);
    link.classList.toggle('done', index < active);
    link.querySelector('.step-bubble').textContent = index < active ? '✓' : String(index + 1).padStart(2, '0');
    if (index === active) link.setAttribute('aria-current', 'step');
    else link.removeAttribute('aria-current');
  });
  if (focusTitle) {
    section.querySelector('h1').focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }
  if (section.dataset.page === 'natija' && currentPage !== 'natija') loadCatalog();
  currentPage = section.dataset.page;
}
window.addEventListener('hashchange', () => renderPage(true));

for (const answer of all('[data-answer]')) {
  answer.setAttribute('aria-pressed', 'false');
  answer.addEventListener('click', () => {
    for (const other of all('[data-answer]')) other.setAttribute('aria-pressed', String(other === answer));
    const feedback = $('#quiz-feedback');
    feedback.hidden = false;
    feedback.textContent = answer.dataset.answer === 'push'
      ? 'To‘g‘ri. Push tarmoqni GitHub’ga yuboradi. Sherigingiz yuborilgan tarmoqdagi commitni ko‘radi.'
      : 'Commit kompyuteringizdagi tarixni yangilaydi. GitHub’da ko‘rinishi uchun tarmoqni push qiling.';
  });
}

const repoDialog = $('#repo-dialog');
const repoInput = $('#repo-input');
for (const button of all('[data-open-repo]')) {
  button.addEventListener('click', () => {
    repoInput.value = repositoryURL();
    $('#repo-feedback').textContent = '';
    $('#clear-repo').hidden = !repo || repo === defaultRepo;
    repoDialog.showModal();
    repoInput.focus();
  });
}
$('#close-repo').addEventListener('click', () => repoDialog.close());

function updateRepo() {
  for (const link of all('[data-repo-link]')) {
    link.hidden = !repo;
    if (repo) {
      link.href = repositoryURL() + (link.dataset.repoSuffix || '');
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    } else {
      link.removeAttribute('href');
    }
  }
  for (const button of all('[data-repo-empty]')) button.hidden = Boolean(repo);
  const headerButton = $('.course-id [data-open-repo]');
  headerButton.textContent = repo ? 'GitHub reposi ✓' : 'GitHub reposi';
  headerButton.title = repo ? repositoryURL() : 'Public repozitoriy havolasini bog‘lash';
  renderTask();
  renderDemo();
  studentLab?.refreshRepository();
  if (currentPage === 'natija') loadCatalog();
}

$('#repo-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const configured = normalizeRepo(repoInput.value);
  if (!configured) {
    $('#repo-feedback').textContent = 'github.com/egasi/repo shaklidagi havolani kiriting.';
    repoInput.focus();
    return;
  }
  repo = configured;
  syncURL('repo', configured);
  savePreference('repo', configured);
  clearPullResult();
  updateRepo();
  repoDialog.close();
  notify('Repozitoriy havolasi saqlandi.');
});

$('#clear-repo').addEventListener('click', () => {
  repo = defaultRepo;
  syncURL('repo', '');
  savePreference('repo', '');
  clearPullResult();
  updateRepo();
  repoDialog.close();
  notify('Asosiy repo sozlamasiga qaytildi.');
});

function renderDemo() {
  const [, name] = repo.split('/');
  const demoSteps = [
    {
      command: [
        ...(name ? ['# Birinchi marta', 'git clone ' + repositoryURL() + '.git', 'cd ' + name, ''] : []),
        'git switch main',
        'git pull --ff-only',
        'git switch -c docs/demo',
        '# resources/demo.json faylini tahrirlang va saqlang.',
      ].join('\n'),
      title: 'Alohida tarmoq oching',
      detail: name
        ? 'Repo avval klonlangan bo‘lsa, uning papkasida git switch main qatoridan boshlang.'
        : 'Terminalda dars uchun tayyorlangan repozitoriy papkasini oching.',
    },
    {
      command: 'git status\ngit add resources/demo.json\ngit commit -m "GitHub Skills resursi"\ngit log -1 --oneline',
      title: 'Commit mahalliy tarixda',
      detail: 'GitHub sahifasini ochishdan avval so‘rang. Sherigingiz commitni hozir ko‘radimi?',
    },
    {
      command: 'git push -u origin docs/demo',
      title: 'Tarmoq GitHub’ga yuborildi',
      detail: 'GitHub’da docs/demo tarmog‘ini tanlang. Undagi o‘zgarishni main bilan solishtiring.',
    },
    {
      command: 'Pull requests → New pull request\nBase: main\nCompare: docs/demo',
      title: 'O‘zgargan faylni ko‘rsating',
      detail: 'GitHub’dagi Files changed bo‘limida faqat resources/demo.json o‘zgarganini tekshiring.',
    },
    {
      command: 'Files changed → Review\nMerge pull request → Confirm merge\nNatija → Katalogni yangilash',
      title: 'Katalogdan natijani toping',
      detail: 'PR birlashtirilgach, yangi GitHub Skills kartochkasini ko‘rish uchun katalogni yangilang.',
    },
  ];
  const stage = demoSteps[demoStep];
  $('#demo-heading').textContent = demoStep > 2 ? 'GitHub' : 'Terminal';
  $('#demo-meta').textContent = demoStep > 2 ? 'Jamoaning onlayn reposi' : 'Kompyuterdagi Git';
  $('#demo-command').textContent = stage.command;
  $('#demo-explain-title').textContent = stage.title;
  $('#demo-explain').textContent = stage.detail;
  $('#teacher-slide-title').textContent = stage.title;
  $('#teacher-slide-text').textContent = ['Fayldan boshlang. O‘zgarish alohida branch’da ketadi.',
    'Kompyuterdagi tarixni ko‘rsating. Kartochka hali GitHub’ga bormagan.',
    'GitHub’da faqat demo tarmog‘idagi o‘zgarishni oching.',
    'PR orqali tahrirlangan satrlarni ko‘rsating.',
    'Merge’dan keyin katalogni yangilang va yangi kartochkani oching.'][demoStep];
  $('#demo-prev').disabled = demoStep === 0;
  $('#demo-next').textContent = demoStep >= 4 ? 'Umumiy katalogni ochish' : 'Keyingi qadam';
  $('#demo-start-task').hidden = demoStep !== 4;
  $('#demo-after').dataset.active = String(demoStep === 4);
  for (const button of all('[data-demo]')) {
    const index = Number(button.dataset.demo);
    button.dataset.complete = String(index < demoStep);
    if (index === demoStep) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
}

$('#demo-json').textContent = jsonExample(demo.example);
$('#copy-demo-json').addEventListener('click', () => copyText(jsonExample(demo.example)));
for (const button of all('[data-demo]')) {
  button.addEventListener('click', () => {
    demoStep = Number(button.dataset.demo);
    renderDemo();
  });
}
$('#demo-prev').addEventListener('click', () => { demoStep = Math.max(0, demoStep - 1); renderDemo(); });
$('#demo-next').addEventListener('click', () => {
  if (demoStep >= 4) location.hash = 'natija';
  else { demoStep++; renderDemo(); }
});

function renderTask() {
  const file = resourcePath(slot.id);
  $('#task-path').textContent = file;
  $('#review-file').textContent = file;
  $('#task-filename').textContent = slot.id + '.json';
  $('#task-category').textContent = slot.category;
  $('#task-commands').textContent = [
    'git switch -c resurs/' + slot.id,
    '# ' + file + ' fayliga tayyor JSON’ni yozing.',
    'git status',
    'git add ' + file,
    'git commit -m "Resurs ' + slot.id + ' kartochkasini to‘ldir"',
    'git push -u origin resurs/' + slot.id,
  ].join('\n');
  $('#share-task').hidden = false;
  if (studentLab) refreshCatalogFilter();
}

function taskURL(id) {
  const url = new URL(location.pathname, location.origin);
  if (repo) url.searchParams.set('repo', repo);
  url.searchParams.set('assignment', id);
  url.hash = 'vazifa';
  return url.href;
}
for (const task of assignments) {
  $('#assign-picker').add(new Option(task.id + ' · ' + task.type + ' · ' + task.category, task.id));
}
$('#copy-assignment').addEventListener('click', () => copyText(taskURL($('#assign-picker').value)));
$('#share-task').addEventListener('click', () => copyText(taskURL(slot.id)));

function validResource(value) {
  if (!value || typeof value !== 'object' || typeof value.title !== 'string' ||
      typeof value.description !== 'string' || typeof value.url !== 'string') return null;
  const title = value.title.trim();
  const description = value.description.trim();
  if (!title || !description || title.length > 120 || description.length > 360 || value.url.length > 2048) return null;
  try {
    const url = new URL(value.url);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    return { title, description, url };
  } catch {
    return null;
  }
}

function element(tag, className, value) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (value) result.textContent = value;
  return result;
}

function appendResource(item, resource) {
  const card = element('article', 'resource' + (item.id === slot.id ? ' latest' : ''));
  card.dataset.slot = item.id;
  card.dataset.search = [resource.title, item.category, resource.description, item.id].join(' ').toLocaleLowerCase('uz');
  const icon = item.id.startsWith('starter-') ? 'IT' : item.id === 'demo' ? 'GH' : item.id;
  const mark = element('div', 'resource-icon', icon);
  mark.setAttribute('aria-hidden', 'true');
  const body = element('div', 'resource-text');
  body.append(element('p', 'eyebrow', item.category.toUpperCase()), element('h3', '', resource.title),
    element('p', '', resource.description));
  const link = element('a', 'resource-link', resource.url.hostname);
  link.href = resource.url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  card.append(mark, body, link);
  $('#catalog').append(card);
}

let filterMine = false;

function refreshCatalogFilter() {
  const mine = $('#catalog-mine');
  mine.hidden = !repo || !studentLab?.hasProfile();
  if (mine.hidden) filterMine = false;
  mine.setAttribute('aria-pressed', String(filterMine));
  const text = $('#catalog-search').value.trim().toLocaleLowerCase('uz');
  const cards = all('#catalog .resource');
  for (const card of cards) {
    card.hidden = (filterMine && card.dataset.slot !== slot.id) || !card.dataset.search.includes(text);
  }
  const empty = $('#catalog-no-results');
  empty.hidden = !cards.length || cards.some((item) => !item.hidden);
  empty.textContent = filterMine ? 'Sizning kartochkangiz katalogda hozircha ko‘rinmayapti.' : 'Mos kartochka topilmadi.';
}
$('#catalog-search').addEventListener('input', refreshCatalogFilter);
$('#catalog-mine').addEventListener('click', () => {
  filterMine = !filterMine;
  refreshCatalogFilter();
});

async function loadCatalog(bustCache = false) {
  catalogRequest?.abort();
  const request = new AbortController();
  catalogRequest = request;
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(18000)]);
  const catalog = $('#catalog');
  const status = $('#catalog-status');
  const refresh = $('#refresh-catalog');
  const activeRepo = repo;
  if (!activeRepo) {
    catalog.replaceChildren();
    refresh.disabled = false;
    status.textContent = 'Bu namuna katalogi. Dars reposi ulanganida guruhning kartochkalari chiqadi.';
    for (const item of [...assignments.slice(0, 3), demo]) appendResource(item, validResource(item.example));
    refreshCatalogFilter();
    return;
  }
  const revision = bustCache ? '?a11=' + Date.now() : '';
  refresh.disabled = true;
  status.textContent = 'Katalog yuklanmoqda…';
  catalog.replaceChildren();
  const items = [...starterCards, ...assignments, demo];
  async function read(item) {
    const filename = resourcePath(item.id);
    const path = 'https://raw.githubusercontent.com/' + activeRepo + '/main/' + filename + revision;
    const response = await fetch(path, { cache: 'no-store', signal });
    if (response.status === 404 && item.id.startsWith('starter-')) return null;
    if (!response.ok) throw new Error(String(response.status));
    return validResource(await response.json());
  }
  const results = [];
  for (let index = 0; index < items.length; index += 15) {
    if (catalogRequest !== request) return;
    results.push(...await Promise.allSettled(items.slice(index, index + 15).map(read)));
  }
  if (catalogRequest !== request) return;
  refresh.disabled = false;

  let published = 0;
  let readErrors = 0;
  results.forEach((result, index) => {
    if (result.status === 'rejected') readErrors++;
    else if (result.value) {
      appendResource(items[index], result.value);
      published++;
    }
  });

  status.textContent = (activeRepo ? activeRepo + ' / main · ' : '') + published + ' ta kartochka';
  if (readErrors) status.textContent += ' · ' + readErrors + ' ta faylni o‘qib bo‘lmadi.';
  if (!published) {
    catalog.append(element('p', 'card empty', readErrors
      ? 'Repo havolasi va main tarmog‘idagi resources/ papkasini tekshiring.'
      : 'O‘qituvchi birinchi taklifni birlashtirgach, kartochka shu yerda chiqadi.'));
  }
  refreshCatalogFilter();
}
$('#refresh-catalog').addEventListener('click', () => loadCatalog(true));

function parsePullURL(input) {
  try {
    const url = new URL(input);
    if (url.origin !== 'https://github.com' || url.username || url.password) return null;
    const match = url.pathname.match(/^\/([^/]+\/[^/]+)\/pull\/([1-9]\d*)\/?$/);
    const name = match ? normalizeRepo(match[1]) : '';
    if (name) return { name, number: match[2], href: 'https://github.com/' + name + '/pull/' + match[2] };
  } catch {
    return null;
  }
  return null;
}

function setPullFeedback(message = '', type = '') {
  const node = $('#pr-feedback');
  node.textContent = message;
  node.dataset.type = type;
}

function clearPullResult() {
  prRequest?.abort();
  prRequest = null;
  $('#pr-verify').disabled = false;
  $('#pr-link').hidden = true;
  setPullFeedback();
}

async function readPullState(pull, file, signal) {
  const api = 'https://api.github.com/repos/' + pull.name + '/pulls/' + pull.number;
  async function get(path = '') {
    const response = await fetch(api + path, { signal, headers: { Accept: 'application/vnd.github+json' } });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }
  const data = await get();
  const files = data.changed_files === 1 ? await get('/files?per_page=1') : [];
  const correct = data.base?.ref === 'main' && Array.isArray(files) && files.length === 1
    && files[0].filename === file && files[0].status === 'modified';
  const badge = data.merged ? 'Birlashtirildi' : data.state === 'open' ? 'Ochiq' : 'Yopilgan';
  return { correct, badge, merged: Boolean(data.merged) };
}

$('#pr-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  clearPullResult();
  const pull = parsePullURL($('#pr-input').value.trim());
  if (!pull) {
    setPullFeedback('github.com/egasi/repo/pull/7 shaklidagi PR havolasini kiriting.', 'error');
    return;
  }
  if (repo && pull.name.toLowerCase() !== repo.toLowerCase()) {
    setPullFeedback('Bu PR darsga bog‘langan repozitoriyga tegishli emas.', 'error');
    return;
  }
  const link = $('#pr-link');
  link.href = pull.href;
  link.hidden = false;
  const activePath = resourcePath(slot.id);
  const request = new AbortController();
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(10000)]);
  prRequest = request;
  $('#pr-verify').disabled = true;
  setPullFeedback('GitHub’dagi holat tekshirilmoqda…');

  try {
    const result = await readPullState(pull, activePath, signal);
    if (request !== prRequest) return;
    setPullFeedback(result.badge + (result.correct
      ? ' · main tarmog‘i va belgilangan fayl to‘g‘ri.'
      : ' · main tarmog‘i va o‘zgargan fayllarni tekshiring.'), result.correct ? 'success' : 'error');
    if (result.merged && result.correct) loadCatalog(true);
  } catch (error) {
    if (request !== prRequest) return;
    const reason = ['403', '429'].includes(error.message)
      ? 'GitHub so‘rovlar chegarasi vaqtincha to‘ldi.'
      : 'PR holatini olib bo‘lmadi.';
    setPullFeedback(reason + ' Pull Request’ni GitHub’da ochib tekshiring.', 'error');
  } finally {
    if (request === prRequest) $('#pr-verify').disabled = false;
  }
});

studentLab = createStudentLab({
  assignments, assignedSlot, initialSlot, getRepo: () => repo, parseRepo: normalizeRepo, parsePull: parsePullURL, readPull: readPullState, copyText, notify,
  onSelect(task) {
    slot = task;
    savePreference('slot', task.id);
    syncURL('slot', task.id);
    clearPullResult();
    renderTask();
  },
});
updateRepo();
renderPage();
