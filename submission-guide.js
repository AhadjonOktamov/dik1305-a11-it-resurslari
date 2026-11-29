const $ = (selector) => document.querySelector(selector);
const realTitles = ['Loyihaning nusxasini oling', 'O‘z faylingizni saqlang', 'O‘zgarishni yuboring'];
const realNext = ['Nusxa oldim', 'Faylni saqladim', 'Taklif havolam tayyor'];
const practiceNext = [
  'O‘zgarishni saqlash',
  'GitHub’ga yuborishni sinash',
  'Qo‘shish taklifini yuborish',
  'Birlashtirish natijasini ko‘rish',
  'Mashq hisobotiga o‘tish',
];
const practiceMessages = [
  'Kartochka tayyor. O‘zgarishni tarixga saqlash uchun pastdagi tugmani bosing.',
  'O‘zgarish kompyuterdagi tarixga yozildi. Bu commit deyiladi. GitHub’da hali ko‘rinmaydi.',
  'O‘zgarish GitHub’dagi nusxaga bordi. O‘qituvchi ko‘rib chiqishi uchun endi taklif yuboring.',
  'Taklif yuborildi. Haqiqiy darsda faylni o‘qituvchi ko‘radi va tasdiqlaydi.',
  'O‘qituvchi tasdiqlagach, kartochka guruh katalogida paydo bo‘ladi.',
];

export function createSubmissionGuide({ getTask, getDraft, getRepo, parseRepo, copyDraft, onProgress, onReady }) {
  let choice = null;
  let step = 0;
  let completed = false;
  let repo = getRepo();
  const mode = () => !repo || choice === 'practice' ? 'practice' : 'real';

  function snapshot() {
    return { choice, step, completed };
  }

  function render() {
    const real = mode() === 'real';
    $('#practice-guide').hidden = real;
    $('#real-guide').hidden = !real;
    $('#terminal-alternative').hidden = !real;
    const toggle = $('#guide-mode-toggle');
    toggle.hidden = !repo;
    toggle.textContent = real ? 'Avval mashq qilish' : 'GitHub’dagi topshiriqqa qaytish';
    $('#guide-eyebrow').textContent = real ? 'HAQIQIY TOPSHIRIQ · ' + (step + 1) + '/3' : 'MASHQ · ' + step + '/4';
    $('#guide-title').textContent = real ? realTitles[step] : 'Kartochkangizning yo‘lini sinab ko‘ring';
    $('#guide-subtitle').textContent = real ? 'GitHub’da ko‘rsatilgan amalni bajaring, keyin shu sahifaga qayting.'
      : repo ? 'Mashq davomida kartochkaning qayerga o‘tishini ko‘rasiz.'
        : 'Dars reposi ulanmaguncha jarayonni shu yerda mashq qilishingiz mumkin.';
    $('#guide-back').disabled = step === 0;
    $('#guide-next').textContent = real ? realNext[step] : practiceNext[step];

    const task = getTask();
    if (task) {
      for (const node of document.querySelectorAll('.assigned-path')) node.textContent = 'resources/' + task.id + '.json';
      for (const node of document.querySelectorAll('.assigned-branch')) node.textContent = 'resurs/' + task.id;
    }
    $('#guide-base').textContent = repo;
    for (const pane of document.querySelectorAll('[data-git-panel]')) pane.hidden = Number(pane.dataset.gitPanel) !== step;
    for (const dot of document.querySelectorAll('[data-git-dot]')) {
      if (Number(dot.dataset.gitDot) === step) dot.setAttribute('aria-current', 'step');
      else dot.removeAttribute('aria-current');
    }

    $('#practice-card-name').textContent = getDraft()?.title || 'Sizning kartochkangiz';
    $('#practice-feedback').textContent = practiceMessages[step] || practiceMessages[0];
    $('#practice-local').dataset.active = String(step >= 1);
    $('#practice-fork').dataset.active = String(step >= 2);
    $('#practice-main').dataset.active = String(step >= 4);
    $('#practice-local-label').textContent = step >= 1 ? 'Commit tarixda' : 'Fayl tayyor';
    $('#practice-fork-label').textContent = step >= 3 ? 'Taklif yuborildi' : step >= 2 ? 'GitHub’da ko‘rinadi' : 'Hali yuborilmadi';
    $('#practice-main-label').textContent = step >= 4 ? 'Kartochka katalogda' : 'Kartochka kutilmoqda';
  }

  function reset(next = {}) {
    choice = next.choice === 'practice' && repo ? 'practice' : null;
    step = Math.max(0, Math.min(mode() === 'real' ? 2 : 4, Number(next.step) || 0));
    completed = Boolean(next.completed);
    if (completed) step = mode() === 'real' ? 2 : 4;
    $('#fork-url').value = '';
    $('#fork-feedback').textContent = '';
    render();
  }

  function refreshRepo() {
    const next = getRepo();
    const changed = repo.toLowerCase() !== next.toLowerCase();
    repo = next;
    if (changed) reset();
    else render();
    return changed;
  }

  $('#guide-mode-toggle').addEventListener('click', () => {
    reset({ choice: mode() === 'real' ? 'practice' : null });
    onProgress(true);
  });

  $('#guide-back').addEventListener('click', () => {
    step = Math.max(0, step - 1);
    completed = false;
    render();
    onProgress(false);
  });

  $('#guide-next').addEventListener('click', () => {
    const limit = mode() === 'real' ? 2 : 4;
    if (step >= limit) {
      completed = true;
      onReady();
      return;
    }
    step += 1;
    render();
    onProgress(false);
    $('#guide-title').focus({ preventScroll: true });
  });

  $('#copy-git-json').addEventListener('click', copyDraft);
  $('#open-fork-file').addEventListener('click', () => {
    const fork = parseRepo($('#fork-url').value);
    const feedback = $('#fork-feedback');
    if (!fork || fork.toLowerCase() === repo.toLowerCase()) {
      feedback.textContent = 'Shaxsiy nusxangiz manzilini kiriting. Masalan, github.com/foydalanuvchi/loyiha.';
      return;
    }
    feedback.textContent = '';
    window.open('https://github.com/' + fork + '/blob/main/resources/' + getTask().id + '.json', '_blank', 'noopener,noreferrer');
  });

  return { mode, snapshot, render, reset, refreshRepo };
}
