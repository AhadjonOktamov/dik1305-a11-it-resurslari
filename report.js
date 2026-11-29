let libraryPromise;

function loadLibrary() {
  if (!libraryPromise) {
    libraryPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('./assets/pdf/jspdf.umd.min.js', import.meta.url).href;
      script.onload = () => window.jspdf?.jsPDF ? resolve(window.jspdf.jsPDF) : reject(new Error('PDF library'));
      script.onerror = reject;
      document.head.append(script);
    }).catch((error) => {
      libraryPromise = null;
      throw error;
    });
  }
  return libraryPromise;
}

async function loadFont() {
  const file = await fetch(new URL('./assets/pdf/DejaVuSans.ttf', import.meta.url));
  if (!file.ok) throw new Error('PDF font');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const chunks = [];
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 8192)));
  }
  return btoa(chunks.join(''));
}

const filenamePart = (value) => value.normalize('NFC').replace(/[^\p{L}\p{N}-]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 36);

export function buildPDF(PDF, font, report) {
  const doc = new PDF({ format: 'a4', unit: 'mm', compress: true });
  doc.addFileToVFS('DejaVuSans.ttf', font);
  doc.addFont('DejaVuSans.ttf', 'DejaVu', 'normal');
  doc.setFont('DejaVu');
  doc.setProperties({ title: 'DIK1305 A11 · Amaliyot hisoboti', author: 'Cyber University' });

  doc.setFillColor(14, 22, 33);
  doc.rect(0, 0, 210, 43, 'F');
  doc.setTextColor(121, 213, 255);
  doc.setFontSize(10);
  doc.text('CYBER UNIVERSITY   /   DIK1305 • A11', 16, 14);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(19);
  doc.text(report.practice ? 'Mashq hisoboti' : 'Git va GitHub · Amaliyot hisoboti', 16, 26);
  doc.setFontSize(9);
  doc.text('Dasturiy injiniringga kirish', 16, 35);

  let y = 54;
  function field(label, value, href) {
    doc.setTextColor(62, 86, 109);
    doc.setFontSize(8.5);
    doc.text(label, 16, y);
    doc.setTextColor(20, 32, 43);
    doc.setFontSize(10.5);
    const text = doc.splitTextToSize(value, 177);
    doc.text(text, 16, y + 5);
    if (href) doc.link(16, y + 1, 177, 4.5 * text.length + 2, { url: href });
    y += 9 + 4.5 * text.length;
  }

  field('Talaba', report.profile.firstName + ' ' + report.profile.lastName);
  field('Guruh', report.profile.group);
  field('Vazifa va fayl', report.task.id + ' · ' + report.task.type + ' · resources/' + report.task.id + '.json');
  field('Mavzu', report.task.prompt);
  field('Resurs nomi', report.draft.title);
  field('Resurs havolasi', report.draft.url, report.draft.url);
  field('Resurs nima uchun foydali?', report.draft.description);
  field('Pull Request', report.pull?.href || 'Mashq rejimi', report.pull?.href);
  field('Holat', report.status);
  field('Tuzilgan vaqt (Toshkent)', report.date);
  doc.setDrawColor(184, 202, 218);
  doc.line(16, 277, 194, 277);
  doc.setTextColor(62, 86, 109);
  doc.setFontSize(8.5);
  doc.text('11-amaliy mashg‘ulot  •  Versiyalarni boshqarish', 16, 283);
  return doc;
}

export async function downloadPDF(report) {
  const [PDF, font] = await Promise.all([loadLibrary(), loadFont()]);
  const doc = buildPDF(PDF, font, report);
  const { group, lastName, firstName } = report.profile;
  const parts = [report.practice ? 'A11_Mashq' : 'A11', ...[group, lastName, firstName].map(filenamePart), report.task.id];
  doc.save(parts.join('_') + '.pdf');
}
