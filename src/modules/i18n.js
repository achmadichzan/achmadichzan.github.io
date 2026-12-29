import { showToast } from '../utils/dom.js';

export const TRANSLATIONS = {
  en: {
    'nav.about': 'About',
    'nav.stack': 'Stack',
    'nav.projects': 'Projects',
    'nav.experience': 'Experience',
    'nav.cta': 'Get in touch',
    'hero.headline': 'Full-stack developer',
    'hero.lead': 'I build web and Android apps, from database to interface.',
    'hero.email': 'Email me',
    'hero.whatsapp': 'WhatsApp',
    'hero.githubLabel': 'GitHub profile',
    'hero.linkedinLabel': 'LinkedIn profile',
    'hero.statusLabel': 'Status',
    'hero.status': 'Open to work and freelance',
    'hero.stackLabel': 'Stack',
    'hero.specStack': 'Laravel, Kotlin, FastAPI',
    'hero.baseLabel': 'Base',
    'hero.specBase': 'Makassar, Indonesia',
    'about.heading': 'About me',
    'about.bio': 'I build web apps with PHP/Laravel, Android apps with Kotlin, and ML tools with Python/TensorFlow, with clean code and Clean Architecture.',
    'about.specLocationKey': 'Location',
    'about.location': 'Makassar / Remote',
    'about.specFocusKey': 'Focus',
    'about.focus': 'Frontend, backend, performance, Clean Architecture',
    'about.metricsApps': 'Apps',
    'about.metricsExp': 'Experience',
    'about.metricsRepos': 'Repos',
    'tech.title': 'Tech stack',
    'tech.catCore': 'Core',
    'tech.catFrameworks': 'Frameworks',
    'tech.catDatabase': 'Database',
    'tech.catTools': 'Tools',
    'proj.title': 'Selected work',
    'proj.liveLabel': 'Live',
    'proj.activeLabel': 'Active',
    'proj.liveDemo': 'Live demo',
    'proj.viewRepo': 'View repo',
    'proj.interfaceLabel': 'Interface',
    'proj.deployLabel': 'Deploy',
    'proj.detectionLabel': 'Detection',
    'proj.engineLabel': 'Engine',
    'proj.intelLabel': 'Intelligence',
    'proj.archLabel': 'Architecture',
    'proj.audioLabel': 'Audio and storage',
    'proj.silsilahkuTitle': 'Silsilahku',
    'proj.silsilahkuDesc': 'A Figma-style family tree canvas, saved in SQLite and deployed on Cloudflare Workers.',
    'proj.silsilahkuInterface': 'Infinite draggable canvas',
    'proj.silsilahkuDeploy': 'Cloudflare Workers',
    'proj.edureflectTitle': 'EduReflect',
    'proj.edureflectDesc': 'Reads classroom videos with YOLO to detect seven expressions and suggest teaching adjustments.',
    'proj.edureflectDetection': '7 micro-expressions with YOLO',
    'proj.edureflectDeploy': 'Hugging Face Spaces',
    'proj.rangkumTitle': 'Rangkum',
    'proj.rangkumDesc': 'Records system audio, transcribes offline with Vosk, and summarizes long recordings with an LLM.',
    'proj.rangkumEngine': 'Vosk multilingual offline STT',
    'proj.rangkumIntel': 'Automated LLM summarizer',
    'proj.applockerTitle': 'App Locker',
    'proj.applockerDesc': 'Blocks Windows apps with a Rust interceptor, NT process calls, and a Slint lock screen.',
    'proj.applockerEngine': 'Low-level process interception with NtSuspendProcess',
    'proj.applockerArch': 'Cargo workspace with daemon, UI, and watchdog crates',
    'proj.unalzheimerTitle': 'Unalzheimer',
    'proj.unalzheimerDesc': 'A 100% Kotlin memory game with 3D card flips, progressive levels, and Compose state.',
    'proj.unalzheimerEngine': 'Jetpack Compose 3D flips and StateFlow',
    'proj.unalzheimerAudio': 'SoundPool and Preferences DataStore',
    'exp.title': 'Experience',
    'exp.thTimeline': 'Period',
    'exp.thDesignation': 'Role',
    'exp.thNode': 'Organization',
    'exp.thStack': 'Core stack',
    'exp.row1Time': 'Jan 2026 - Aug 2026',
    'exp.row1Desig': 'Full Stack Developer',
    'exp.row2Time': 'Jul 2025 - Nov 2025',
    'exp.row2Desig': 'Machine Learning Bootcamp Student',
    'exp.row3Time': 'Dec 2023 - Jan 2024',
    'exp.row3Desig': 'Mobile Apps Developer',
    'exp.row4Time': 'Feb 2023 - Jul 2023',
    'exp.row4Desig': 'Mobile Development Cohort',
    'contact.title': 'Let us work together.',
    'contact.lead': 'Open to full-time roles and freelance work.',
    'footer.blurb': 'Full-stack developer in Makassar. Web, Android, ML systems.',
    'footer.rights': '© 2026 Achmad Ichzan',
    'preloader.title': 'Loading'
  },
  id: {
    'nav.about': 'Tentang',
    'nav.stack': 'Keahlian',
    'nav.projects': 'Proyek',
    'nav.experience': 'Pengalaman',
    'nav.cta': 'Hubungi saya',
    'hero.headline': 'Full-stack developer',
    'hero.lead': 'Saya membangun aplikasi web dan Android, dari backend ke antarmuka.',
    'hero.email': 'Email saya',
    'hero.whatsapp': 'WhatsApp',
    'hero.githubLabel': 'Profil GitHub',
    'hero.linkedinLabel': 'Profil LinkedIn',
    'hero.statusLabel': 'Status',
    'hero.status': 'Terbuka untuk kerja dan freelance',
    'hero.stackLabel': 'Stack',
    'hero.specStack': 'Laravel, Kotlin, FastAPI',
    'hero.baseLabel': 'Domisili',
    'hero.specBase': 'Makassar, Indonesia',
    'about.heading': 'Tentang saya',
    'about.bio': 'Saya membangun aplikasi web dengan PHP/Laravel, aplikasi Android dengan Kotlin, dan tools ML dengan Python/TensorFlow, dengan kode bersih dan Clean Architecture.',
    'about.specLocationKey': 'Lokasi',
    'about.location': 'Makassar / Remote',
    'about.specFocusKey': 'Fokus',
    'about.focus': 'Frontend, backend, performa, Clean Architecture',
    'about.metricsApps': 'Aplikasi',
    'about.metricsExp': 'Pengalaman',
    'about.metricsRepos': 'Repo',
    'tech.title': 'Keahlian teknis',
    'tech.catCore': 'Core',
    'tech.catFrameworks': 'Framework',
    'tech.catDatabase': 'Database',
    'tech.catTools': 'Tools',
    'proj.title': 'Proyek pilihan',
    'proj.liveLabel': 'Live',
    'proj.activeLabel': 'Aktif',
    'proj.liveDemo': 'Demo live',
    'proj.viewRepo': 'Lihat repo',
    'proj.interfaceLabel': 'Tampilan',
    'proj.deployLabel': 'Deploy',
    'proj.detectionLabel': 'Deteksi',
    'proj.engineLabel': 'Engine',
    'proj.intelLabel': 'Kecerdasan',
    'proj.archLabel': 'Arsitektur',
    'proj.audioLabel': 'Audio dan penyimpanan',
    'proj.silsilahkuTitle': 'Silsilahku',
    'proj.silsilahkuDesc': 'Kanvas silsilah keluarga ala Figma, disimpan di SQLite dan di-deploy ke Cloudflare Workers.',
    'proj.silsilahkuInterface': 'Kanvas tak terbatas yang bisa digeser',
    'proj.silsilahkuDeploy': 'Cloudflare Workers',
    'proj.edureflectTitle': 'EduReflect',
    'proj.edureflectDesc': 'Membaca video kelas dengan YOLO untuk mendeteksi tujuh ekspresi dan menyarankan penyesuaian pengajaran.',
    'proj.edureflectDetection': '7 mikro-ekspresi dengan YOLO',
    'proj.edureflectDeploy': 'Hugging Face Spaces',
    'proj.rangkumTitle': 'Rangkum',
    'proj.rangkumDesc': 'Merekam audio sistem, mentranskripsi offline dengan Vosk, dan merangkum rekaman panjang dengan LLM.',
    'proj.rangkumEngine': 'Vosk STT offline multibahasa',
    'proj.rangkumIntel': 'Perangkum LLM otomatis',
    'proj.applockerTitle': 'App Locker',
    'proj.applockerDesc': 'Memblokir aplikasi Windows dengan interceptor Rust, panggilan proses NT, dan layar kunci Slint.',
    'proj.applockerEngine': 'Intersepsi proses tingkat rendah dengan NtSuspendProcess',
    'proj.applockerArch': 'Cargo workspace dengan crate daemon, UI, dan watchdog',
    'proj.unalzheimerTitle': 'Unalzheimer',
    'proj.unalzheimerDesc': 'Game memori 100% Kotlin dengan kartu flip 3D, level progresif, dan state Compose.',
    'proj.unalzheimerEngine': 'Flip 3D Jetpack Compose dan StateFlow',
    'proj.unalzheimerAudio': 'SoundPool dan Preferences DataStore',
    'exp.title': 'Pengalaman',
    'exp.thTimeline': 'Periode',
    'exp.thDesignation': 'Posisi',
    'exp.thNode': 'Institusi',
    'exp.thStack': 'Tech stack utama',
    'exp.row1Time': 'Jan 2026 - Agu 2026',
    'exp.row1Desig': 'Full Stack Developer',
    'exp.row2Time': 'Jul 2025 - Nov 2025',
    'exp.row2Desig': 'Siswa Bootcamp Machine Learning',
    'exp.row3Time': 'Des 2023 - Jan 2024',
    'exp.row3Desig': 'Mobile Apps Developer',
    'exp.row4Time': 'Feb 2023 - Jul 2023',
    'exp.row4Desig': 'Peserta Mobile Development',
    'contact.title': 'Mari bekerja sama.',
    'contact.lead': 'Terbuka untuk posisi penuh waktu dan pekerjaan freelance.',
    'footer.blurb': 'Full-stack developer di Makassar. Web, Android, sistem ML.',
    'footer.rights': '© 2026 Achmad Ichzan',
    'preloader.title': 'Memuat'
  }
};

export function setLanguage(lang, notify = false) {
  const selectedLang = ['en', 'id'].includes(lang) ? lang : 'en';
  document.documentElement.lang = selectedLang;

  const dict = TRANSLATIONS[selectedLang] || TRANSLATIONS.en;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) {
      el.innerHTML = dict[key];
    }
  });

  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria');
    if (dict[key]) el.setAttribute('aria-label', dict[key]);
  });

  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (dict[key]) el.setAttribute('title', dict[key]);
  });

  document.querySelectorAll('td[data-label-key]').forEach((cell) => {
    const key = cell.getAttribute('data-label-key');
    if (dict[key]) {
      cell.setAttribute('data-label', dict[key]);
    }
  });

  const langBtn = document.getElementById('langToggleBtn');
  if (langBtn) {
    const nextLabel = selectedLang === 'id' ? 'English' : 'Bahasa Indonesia';
    langBtn.textContent = nextLabel;
    langBtn.setAttribute('aria-label', selectedLang === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia');
    langBtn.setAttribute('title', selectedLang === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia');
  }

  const typewriterBio = document.getElementById('typewriterBio');
  if (typewriterBio && typewriterBio.textContent.length > 0) {
    typewriterBio.textContent = dict['about.bio'];
  }

  try {
    localStorage.setItem('portfolio_lang', selectedLang);
  } catch (e) {}

  if (notify) {
    showToast(selectedLang === 'id' ? 'Bahasa Indonesia diaktifkan' : 'Switched to English');
  }
}

export function getStoredLanguage() {
  try {
    const saved = localStorage.getItem('portfolio_lang');
    if (saved && ['en', 'id'].includes(saved)) {
      return saved;
    }
  } catch (e) {}

  const userLangs = navigator.languages || [navigator.language || ''];
  const hasIndonesian = userLangs.some((lang) => lang && lang.toLowerCase().startsWith('id'));
  return hasIndonesian ? 'id' : 'en';
}
