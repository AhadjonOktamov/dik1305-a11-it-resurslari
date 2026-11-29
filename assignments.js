const topics = [
  ['Git', 'Git bo‘yicha boshlang‘ich qo‘llanma', 'Pro Git', 'https://git-scm.com/book', 'Commit va branch misollari.'],
  ['Python', 'Python mashqlari uchun platforma', 'Exercism Python', 'https://exercism.org/tracks/python', 'Python mashqlarini ketma-ket bajarish.'],
  ['UI/UX', 'Interaktiv prototiplash vositasi', 'Figma Learn', 'https://help.figma.com/', 'Prototip va komponentlar bo‘yicha qo‘llanmalar.'],
  ['HTML', 'HTML darsligi', 'MDN HTML', 'https://developer.mozilla.org/docs/Web/HTML', 'HTML elementlari uchun misollar.'],
  ['CSS', 'CSS joylashuv qo‘llanmasi', 'MDN CSS', 'https://developer.mozilla.org/docs/Web/CSS', 'Grid va Flexbox xususiyatlarini o‘rganish.'],
  ['JavaScript', 'JavaScript boshlang‘ich kursi', 'JavaScript.info', 'https://javascript.info/', 'JavaScript sintaksisi va brauzer asoslari.'],
  ['SQL', 'SQL amaliy mashqlari', 'SQLBolt', 'https://sqlbolt.com/', 'Interaktiv SQL so‘rovlarini bajarish.'],
  ['SQLite', 'SQLite hujjatlari', 'SQLite Documentation', 'https://sqlite.org/docs.html', 'SQLite buyruqlarini misollar orqali izlash.'],
  ['API', 'API bilan ishlash qo‘llanmasi', 'Postman Learning Center', 'https://learning.postman.com/', 'API so‘rovlarini yuborish va javobni tekshirish.'],
  ['UML', 'UML diagrammasini yaratish vositasi', 'PlantUML', 'https://plantuml.com/', 'Matn orqali UML diagrammalarini chizish.'],
  ['Diagramma', 'Tizim diagrammasi vositasi', 'diagrams.net', 'https://www.diagrams.net/', 'Komponentlar orasidagi bog‘lanishni chizish.'],
  ['Terminal', 'Terminal asoslari bo‘yicha dars', 'The Missing Semester', 'https://missing.csail.mit.edu/', 'Terminal vositalari va ish jarayonlari.'],
  ['Testlash', 'JavaScript testlash manbasi', 'Vitest Guide', 'https://vitest.dev/guide/', 'JavaScript loyihasida test yozishni boshlash.'],
  ['Accessibility', 'Web accessibility qo‘llanmasi', 'W3C WAI Tutorials', 'https://www.w3.org/WAI/tutorials/', 'Veb sahifalarni qulayroq qilish bo‘yicha misollar.'],
  ['Markdown', 'Markdown sintaksisi manbasi', 'Markdown Guide', 'https://www.markdownguide.org/', 'README formatlash uchun ishlatiladigan sintaksis.'],
  ['JSON', 'JSON formatini tushuntiradigan manba', 'Introducing JSON', 'https://www.json.org/', 'JSON obyektlari va qiymatlari tuzilishi.'],
  ['HTTP', 'HTTP so‘rovlarini o‘rganish manbasi', 'MDN HTTP', 'https://developer.mozilla.org/docs/Web/HTTP', 'HTTP metodlari va status kodlari.'],
  ['Node.js', 'Node.js boshlang‘ich qo‘llanmasi', 'Node.js Learn', 'https://nodejs.org/en/learn', 'JavaScript’ni serverda ishlatishni boshlash.'],
  ['Backend', 'Express uchun qo‘llanma', 'Express', 'https://expressjs.com/', 'Marshrutlar va middleware bilan tanishish.'],
  ['Docker', 'Docker boshlang‘ich qo‘llanmasi', 'Docker Get Started', 'https://docs.docker.com/get-started/', 'Konteyner va image tushunchalari.'],
  ['Scrum', 'Scrum asoslari uchun manba', 'Scrum Guide', 'https://scrumguides.org/', 'Scrum rollari, hodisalari va artefaktlari.'],
  ['Agile', 'Agile qadriyatlari manbasi', 'Agile Manifesto', 'https://agilemanifesto.org/', 'Agile qadriyatlari va tamoyillari.'],
  ['Arxitektura', 'Dasturiy arxitektura diagrammalari manbasi', 'C4 Model', 'https://c4model.com/', 'Tizimni bir nechta darajada tasvirlash.'],
  ['Hujjat', 'Texnik hujjat yozish kursi', 'Technical Writing', 'https://developers.google.com/tech-writing', 'Texnik fikrni aniq va qisqa yozish.'],
  ['CI/CD', 'GitHub Actions boshlang‘ich qo‘llanmasi', 'GitHub Actions Docs', 'https://docs.github.com/actions', 'Workflow va tekshiruvlar bilan tanishish.'],
  ['Debugging', 'Brauzerda xato topish manbasi', 'Chrome DevTools', 'https://developer.chrome.com/docs/devtools/', 'Console va Network panellaridan foydalanish.'],
  ['Web', 'Boshlovchilar uchun web kursi', 'Learn web development', 'https://developer.mozilla.org/docs/Learn_web_development', 'HTML, CSS va JavaScript’ni tartib bilan o‘rganish.'],
  ['GitHub', 'Jamoaviy GitHub ish oqimi manbasi', 'GitHub Flow', 'https://docs.github.com/en/get-started/using-github/github-flow', 'Branch, Pull Request va review jarayoniga misol.'],
  ['Ochiq kod', 'Ochiq kodli loyihaga hissa qo‘shish manbasi', 'Open Source Guides', 'https://opensource.guide/', 'Ochiq loyihalar va hissa qo‘shish qoidalari.'],
  ['Algoritm', 'Algoritm mashqlari platformasi', 'CSES Problem Set', 'https://cses.fi/problemset/', 'Algoritmik masalalar orqali yechimlarni mashq qilish.'],
];

const variants = [
  {
    type: 'Yangi resurs',
    action: 'Bitta yangi manba toping',
    instruction: () => 'Manbaning nomi, havolasi va foydasini kiriting.',
    criterion: 'Foydasi bo‘limida undan aynan nima o‘rganish mumkinligini bir jumlada ayting.',
    editable: ['title', 'url', 'description'],
    starter: () => ({ title: '', url: '', description: '' }),
  },
  {
    type: 'Havolani tiklash',
    action: 'To‘g‘ri havolani toping',
    instruction: (title) => '«' + title + '» manbasining nomi va izohi tayyor. Siz faqat havolani kiriting.',
    criterion: 'Havolani ochib, aynan shu manbaning rasmiy sahifasiga olib borishini tekshiring.',
    editable: ['url'],
    starter: (example) => ({ ...example, url: '' }),
  },
  {
    type: 'Izohni yaxshilash',
    action: 'Bitta jumla izoh yozing',
    instruction: (title) => '«' + title + '» manbasining nomi va havolasi tayyor. Siz faqat foydasini yozing.',
    criterion: 'Manbani oching va undan o‘rganish mumkin bo‘lgan aniq bir ko‘nikmani ayting.',
    editable: ['description'],
    starter: (example) => ({ ...example, description: '' }),
  },
];

export const assignments = variants.flatMap((variant, group) => topics.map(([category, prompt, title, url, description], index) => {
  const example = { title, url, description };
  return {
    id: String(group * topics.length + index + 1).padStart(2, '0'),
    category, prompt, example, type: variant.type, action: variant.action,
    instruction: variant.instruction(title), criterion: variant.criterion,
    editable: variant.editable, starter: variant.starter(example),
  };
}));

export const demo = {
  id: 'demo',
  category: 'O‘qituvchi namunasi',
  example: {
    title: 'GitHub Skills',
    url: 'https://skills.github.com/',
    description: 'GitHub’da amaliy mashqlarni bajarish.',
  },
};
