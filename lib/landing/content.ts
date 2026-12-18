export type Status = "tersedia" | "rencana";

export const statusLabel: Record<Status, string> = {
  tersedia: "Tersedia di prototipe",
  rencana: "Dalam rencana",
};

export type Feature = { text: string; status: Status };

export type Experience = {
  slug: "play" | "connect" | "rise" | "school" | "protect";
  name: string;
  short: string;
  audience: string;
  headline: string;
  summary: string;
  tone: string;
  features: Feature[];
  // Public page that already exists for this experience, if any. Never grants a role.
  tryHref?: string;
  tryLabel?: string;
};

const ok = (text: string): Feature => ({ text, status: "tersedia" });
const planned = (text: string): Feature => ({ text, status: "rencana" });

export const experiences: Experience[] = [
  {
    slug: "play",
    name: "SAVORA Play",
    short: "SD",
    audience: "Pelajar SD kelas 1–6",
    headline: "Learn, Play, and Explore.",
    summary: "Belajar sambil bermain bersama Asha: materi sesuai kelas, permainan edukatif, dan cara meminta bantuan kepada orang dewasa tepercaya.",
    tone: "#FFF2D2",
    features: [
      ok("Materi dan kuis sesuai kelas 1–6"),
      ok("Permainan edukatif: Aman atau Tidak, Kuis Kilat"),
      ok("XP, level, dan prestasi belajar"),
      ok("Edukasi keamanan diri dan anti-perundungan"),
      ok("Bantuan dengan bahasa sederhana dan lapor"),
      planned("Kompetisi akademik ramah anak"),
    ],
    tryHref: "/sd/belajar",
    tryLabel: "Coba latihan SD",
  },
  {
    slug: "connect",
    name: "SAVORA Connect",
    short: "SMP",
    audience: "Pelajar SMP kelas 7–9",
    headline: "Connect, Discover, and Grow.",
    summary: "Belajar, berteman dengan sehat, dan menemukan dukungan: materi dan latihan, komunitas belajar yang dimoderasi, serta Safe Space.",
    tone: "#EAF4FF",
    features: [
      ok("Materi dan latihan soal per mapel"),
      ok("XP, peringkat, dan progres belajar"),
      ok("Komunitas belajar yang dimoderasi"),
      ok("Safe Space dengan moderasi manusia"),
      ok("Pelaporan rahasia dan orang tepercaya"),
      planned("Kompetisi SAVORA League"),
    ],
  },
  {
    slug: "rise",
    name: "SAVORA Rise",
    short: "SMA",
    audience: "Pelajar SMA kelas 10–12",
    headline: "Achieve, Lead, and Shape Your Future.",
    summary: "Belajar lebih dalam dan menyiapkan masa depan: latihan soal, eksplorasi minat dan jurusan, serta rencana kampus dan karier.",
    tone: "#F1EDFF",
    features: [
      ok("Materi dan latihan soal SMA"),
      ok("Refleksi minat dan kekuatan diri"),
      ok("Jelajah jurusan dan karier"),
      ok("Rencana masa depan, kampus, dan beasiswa"),
      ok("Komunitas belajar dan Safe Space"),
      planned("SAVORA Academic League"),
    ],
  },
  {
    slug: "school",
    name: "SAVORA School",
    short: "Sekolah",
    audience: "Guru BK dan admin sekolah yang berwenang",
    headline: "Educate, Support, and Protect.",
    summary: "Portal sekolah untuk mengelola siswa dan program, serta menindaklanjuti laporan yang ditugaskan dengan batas akses yang tegas.",
    tone: "#DDF5E8",
    features: [
      ok("Laporan kasus: status, risiko, dan catatan"),
      ok("Rujukan ke Pusat Perlindungan"),
      ok("Riwayat koordinasi bersama pemerintah"),
      ok("Akun siswa, impor kelas, kode aktivasi, kartu QR SD"),
      ok("Program, tugas, dan layanan BK"),
      ok("MFA wajib untuk staf"),
    ],
  },
  {
    slug: "protect",
    name: "SAVORA Protect",
    short: "Pemerintah",
    audience: "Pusat Perlindungan anak yang berwenang",
    headline: "Respond, Coordinate, and Safeguard.",
    summary: "Portal pemerintah untuk menerima rujukan dari sekolah, menugaskan petugas, dan memantau penanganan dengan jejak yang dapat dipertanggungjawabkan.",
    tone: "#FFDCE8",
    features: [
      ok("Rujukan dari sekolah"),
      ok("Triase dan penugasan petugas"),
      ok("Status, penilaian risiko, dan catatan internal"),
      ok("Permintaan informasi kepada pelapor"),
      ok("Riwayat koordinasi dan jejak audit"),
      planned("Analisis tren agregat"),
    ],
  },
];

export const experienceBySlug = (slug: string) => experiences.find((item) => item.slug === slug);

export const navLinks = [
  { label: "Beranda", href: "/beranda#beranda" },
  { label: "Fitur", href: "/beranda#fitur" },
  { label: "Cara Kerja", href: "/beranda#cara-kerja" },
  { label: "Unduh", href: "/beranda#unduh" },
  { label: "Tentang", href: "/beranda#tentang" },
] as const;

export const faqs = [
  {
    q: "Apa itu SAVORA?",
    a: "SAVORA adalah ekosistem digital yang menyatukan belajar, pengembangan diri, kesejahteraan digital, komunitas yang dimoderasi, dan perlindungan anak untuk pelajar SD, SMP, dan SMA. Filosofinya Safe, Voice, Rise: aman untuk belajar, berani bersuara, siap meraih masa depan. SAVORA adalah prototipe untuk kompetisi dan belum menjadi layanan resmi.",
  },
  {
    q: "Siapa saja yang dapat menggunakan SAVORA?",
    a: "Ada lima pengalaman: SAVORA Play (SD), SAVORA Connect (SMP), SAVORA Rise (SMA), SAVORA School untuk sekolah, dan SAVORA Protect untuk lembaga perlindungan anak. Pelajar bisa mendaftar sendiri dengan akun Google, atau memakai akun yang dibuatkan sekolah lewat kode aktivasi. Portal sekolah dan pemerintah hanya untuk akun staf yang ditugaskan.",
  },
  {
    q: "Apa maksud One App, One Account, Multiple Experiences?",
    a: "Satu akun dipakai dari SD sampai SMA. Tampilan, bahasa, materi, dan fitur menyesuaikan jenjang dan kelas. Saat naik kelas atau pindah jenjang, pelajar tetap memakai akun yang sama. Akun yang tersambung ke sekolah mengikuti jenjang dan kelas yang diatur sekolah.",
  },
  {
    q: "Apa perbedaan SD, SMP, dan SMA?",
    a: "SD belajar sambil bermain bersama Asha, dengan materi sesuai kelas dan edukasi keamanan diri. SMP dan SMA bisa memakai komunitas belajar dan Safe Space yang dimoderasi. SMP menekankan belajar bersama dan hubungan sosial yang sehat. SMA menekankan pendalaman materi serta persiapan kampus dan karier.",
  },
  {
    q: "Bagaimana identitas pengguna Safe Space dilindungi?",
    a: "Cerita memakai nama samaran yang dibuat server dan baru tampil setelah ditinjau moderator. Tidak ada pesan langsung dan tidak ada hitungan dukungan. Moderator hanya melihat isi, bukan penulis. Ini bukan jaminan anonimitas mutlak, karena isi cerita tetap bisa membuat seseorang dikenali.",
  },
  {
    q: "Bagaimana laporan ditindaklanjuti?",
    a: "Laporan mendapat nomor referensi, lalu ditangani sekolah atau peninjau independen bila sekolah terlibat. Bila perlu, sekolah merujuknya ke Pusat Perlindungan, dan supervisor menugaskan petugas. Sekolah dan petugas melihat riwayat koordinasi yang sama. Pelajar hanya melihat status dan pesan untuknya. Dalam prototipe ini semua petugas dan kasus fiktif.",
  },
  {
    q: "Apakah SAVORA sudah beroperasi secara resmi?",
    a: "Belum. SAVORA adalah prototipe tanpa kemitraan atau dukungan lembaga nyata, dan bukan layanan darurat. Jangan memasukkan data pribadi atau kejadian nyata. Jika kamu dalam bahaya, hubungi orang dewasa tepercaya atau layanan darurat setempat.",
  },
  {
    q: "Apakah SAVORA bisa digunakan melalui HP?",
    a: "Ya. Buka lewat browser seperti Chrome atau Safari, atau pasang SAVORA supaya ikonnya muncul di layar HP. Tidak perlu mengunduh dari App Store atau Google Play.",
  },
];
