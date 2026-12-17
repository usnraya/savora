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
    name: "Savora Play",
    short: "SD",
    audience: "Pelajar SD",
    headline: "Belajar jadi petualangan.",
    summary: "Latihan interaktif yang ramah untuk anak SD, dengan panduan bantuan yang selalu mudah ditemukan.",
    tone: "#FFF2D2",
    features: [
      ok("Latihan interaktif kelas 6 (4 topik)"),
      ok("Edukasi anti-perundungan"),
      ok("Panduan bantuan"),
      planned("Pembelajaran per kelas lengkap"),
      planned("Learning Quest"),
      ok("XP dan level pribadi"),
      ok("Tantangan individu"),
      planned("Turnamen akademik opsional"),
    ],
    tryHref: "/sd",
    tryLabel: "Coba latihan SD",
  },
  {
    slug: "connect",
    name: "Savora Connect",
    short: "SMP",
    audience: "Pelajar SMP",
    headline: "Temukan ruangmu.",
    summary: "Ruang bercerita yang dimoderasi manusia, plus jalur bantuan dan pelaporan rahasia.",
    tone: "#EAF4FF",
    features: [
      ok("Safe Space dengan moderasi"),
      ok("Bantuan dan pelaporan rahasia"),
      ok("Materi dan latihan enam topik"),
      ok("Study Circle: tanya-jawab belajar yang dimoderasi"),
      ok("Edukasi keamanan digital untuk SMP"),
      ok("XP, level, dan tantangan pribadi"),
    ],
  },
  {
    slug: "rise",
    name: "Savora Rise",
    short: "SMA",
    audience: "Pelajar SMA",
    headline: "Bangun masa depanmu.",
    summary: "Ruang untuk bertumbuh: Safe Space, bantuan rahasia, dan rencana pengembangan diri.",
    tone: "#F1EDFF",
    features: [
      ok("Safe Space dengan moderasi"),
      ok("Bantuan dan pelaporan rahasia"),
      ok("Refleksi minat dan kekuatan"),
      ok("Jelajah jurusan dan karier"),
      ok("Rencana masa depan dan jurnal refleksi"),
      planned("Materi dan latihan khusus SMA"),
    ],
  },
  {
    slug: "school",
    name: "Savora School",
    short: "Sekolah",
    audience: "Personel sekolah yang berwenang",
    headline: "Menangani dengan tertib dan terukur.",
    summary: "Pusat kerja untuk kasus yang ditugaskan, dengan batas akses yang tegas.",
    tone: "#DDF5E8",
    features: [
      ok("Laporan yang ditugaskan"),
      ok("Tindak lanjut kasus"),
      ok("Rujukan (simulasi)"),
      ok("Akun siswa, kode aktivasi, dan kartu QR"),
      ok("Izin komputer kelas"),
      planned("Program edukasi"),
    ],
  },
  {
    slug: "protect",
    name: "Savora Protect",
    short: "Pemerintah",
    audience: "Lembaga perlindungan anak yang berwenang",
    headline: "Koordinasi yang akuntabel.",
    summary: "Penerimaan rujukan, penugasan petugas, dan statistik agregat yang melindungi kelompok kecil.",
    tone: "#FFDCE8",
    features: [
      ok("Rujukan yang berwenang (simulasi)"),
      ok("Koordinasi dan penugasan kasus"),
      ok("Statistik agregat dengan penyembunyian kelompok kecil"),
      ok("Jejak audit di basis data"),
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
    a: "SAVORA adalah prototipe ekosistem belajar dan perlindungan pelajar di Indonesia. Ia menggabungkan latihan interaktif, ruang bercerita yang dimoderasi, pelaporan rahasia, dan alat kerja bagi pihak berwenang. Prototipe ini dibuat untuk kompetisi dan belum menjadi layanan resmi.",
  },
  {
    q: "Siapa saja yang dapat menggunakan SAVORA?",
    a: "Lima pengalaman: pelajar SD, SMP, dan SMA, personel sekolah yang berwenang, serta lembaga perlindungan anak yang berwenang. Latihan SD terbuka untuk dicoba tanpa akun. Fitur lain memerlukan akun dari sekolah: sekolah membuat akun dan memberi kode aktivasi. Siswa tidak bisa mendaftar sendiri.",
  },
  {
    q: "Apa perbedaan SD, SMP, dan SMA?",
    a: "SD berfokus pada belajar dan edukasi dasar tentang pertemanan serta keamanan digital. SMP dan SMA (usia 13 tahun ke atas) dapat memakai Safe Space yang dimoderasi. SMP menekankan belajar bersama lewat materi, latihan, dan Study Circle. SMA menekankan pengembangan diri: refleksi minat, jelajah jurusan dan karier, serta rencana masa depan.",
  },
  {
    q: "Bagaimana jenjang pendidikan diverifikasi?",
    a: "Jenjang tidak dipilih sendiri. Sekolah memasukkan siswa ke kelasnya, mencatat izin pemakaian data, lalu memberi kode aktivasi. Server memeriksa jenjang dari data sekolah setiap kali, dan prototipe tidak mengumpulkan dokumen identitas anak.",
  },
  {
    q: "Bagaimana identitas pengguna Safe Space dilindungi?",
    a: "Cerita memakai nama samaran acak yang dibuat server, tanpa pesan langsung dan tanpa hitungan dukungan. Moderator hanya melihat isi, bukan penulis. Ini bukan jaminan anonimitas mutlak: isi cerita bisa membuat seseorang dikenali, dan pihak berwenang tertentu dapat mengakses data sesuai prosedur.",
  },
  {
    q: "Bagaimana laporan ditindaklanjuti?",
    a: "Dalam demonstrasi, laporan mendapat nomor referensi, ditinjau tim penerima, lalu diarahkan ke sekolah atau jalur independen. Risiko ditetapkan manusia, bukan otomatis. Pelajar hanya melihat status dan pesan untuknya. Semua ini simulasi dengan data fiktif; tidak ada petugas atau lembaga nyata yang menerima laporan.",
  },
  {
    q: "Apakah SAVORA sudah beroperasi secara resmi?",
    a: "Belum. SAVORA adalah prototipe pengembangan tanpa kemitraan atau dukungan lembaga nyata, dan bukan layanan darurat. Jangan memasukkan data pribadi atau kejadian nyata. Jika kamu dalam bahaya, hubungi orang dewasa tepercaya atau layanan darurat setempat.",
  },
  {
    q: "Apakah SAVORA bisa digunakan melalui HP?",
    a: "Ya. Buka lewat browser seperti Chrome atau Safari, atau pasang SAVORA supaya ikonnya muncul di layar HP. Tidak perlu mengunduh dari App Store atau Google Play.",
  },
];
