import React, { useRef, useState } from "react";

// ─── Story Content ────────────────────────────────────────────────────────────
// Arc emosional: [TEGANGAN] pembukaan mencekam → [PENYESALAN] menghantam →
//                [DIALEKTIKA] membalik logika → [SEMANGAT] meledak di akhir
const story = [
  // ── BABAK I: TEGANGAN — Pembukaan yang mencekam ──────────────────────────
  {
    type: "tension",
    text: "Ada sesuatu yang tidak pernah diajarkan di sekolah mana pun.",
  },
  {
    type: "normal",
    text: "Bukan rumus.\nBukan sejarah.\nBukan cara mencari kerja.\n\nTapi ini:",
  },
  {
    type: "highlight",
    text: "Kamu sudah diberi batas waktu.\nSejak hari pertama kamu ada.",
  },
  {
    type: "normal",
    text: "Waktu kelahiranmu sudah tercatat.\nHari kematianmu sudah ditetapkan.\nSetiap napas di antaranya — sudah dihitung.\n\nDan kamu tidak tahu kapan hitungan itu habis.",
  },
  {
    type: "question",
    text: "Tapi kamu tetap di sini.\nMembaca ini.\nSeolah-olah masih banyak waktu.",
  },
  {
    type: "normal",
    text: "Berhenti sebentar.\n\nCoba rasakan — bukan pikirkan, tapi rasakan — bahwa hari ini bisa saja adalah salah satu dari sedikit hari yang tersisa.\n\nBukan untuk menakut-nakutimu.\n\nTapi karena satu kalimat ini akan mengubah cara kamu membaca sisa tulisan ini:",
  },
  {
    type: "highlight",
    text: "Kamu tidak tahu berapa banyak \"besok\" yang masih kamu punya.",
  },

  // ── BABAK II: PENYESALAN — Bagian yang menghantam ────────────────────────
  {
    type: "label",
    text: "Sekarang kita masuk ke bagian yang berat:",
  },
  {
    type: "normal",
    text: "Ada orang yang pernah kamu tunda.\n\nTelepon yang belum kamu balas.\nPercakapan yang kamu simpan untuk \"nanti\".\nPelukan yang kamu pikir masih bisa diulang.\n\nDan suatu hari — nanti itu tidak datang.",
  },
  {
    type: "question",
    text: "Kamu menyesal.\n\nTapi tunggu — bukankah semua sudah ditentukan?\nBukankah bahwa pertemuan itu berakhir di sana memang sudah digariskan?\n\nLalu mengapa penyesalan itu terasa begitu nyata?",
  },
  {
    type: "normal",
    text: "Karena penyesalan bukan soal apakah kamu bisa mengubah takdir.\n\nPenyesalan adalah bukti bahwa kamu tahu perbedaan antara yang kamu lakukan dan yang seharusnya bisa kamu lakukan.",
  },
  {
    type: "highlight",
    text: "Penyesalan adalah cara hatimu menghormati apa yang seharusnya lebih kamu jaga.",
  },
  {
    type: "normal",
    text: "Tapi di sinilah dialektikanya mulai terbuka.\n\nKalau semua sudah ditentukan — termasuk bahwa kamu akan menyesal — maka penyesalanmu pun bagian dari rencana itu.\n\nDan kalau penyesalanmu bagian dari rencana, maka ada kemungkinan yang lebih besar:",
  },
  {
    type: "question",
    text: "Mungkin penyesalan itu bukan hukuman.\n\nMungkin itu pelajaran yang memang harus kamu rasakan — supaya kamu tahu cara mencintai yang lebih baik mulai hari ini.",
  },

  // ── BABAK III: DIALEKTIKA — Logika yang membalik dirinya sendiri ─────────
  {
    type: "label",
    text: "Ini titik baliknya:",
  },
  {
    type: "normal",
    text: "Kebanyakan orang membaca takdir sebagai alasan untuk diam.\n\n\"Sudah ditentukan.\" → Jadi untuk apa usaha?\n\"Sudah digariskan.\" → Jadi untuk apa berjuang?\n\nTapi ada cara lain membacanya yang jarang sekali orang berani lakukan:",
  },
  {
    type: "highlight",
    text: "Kalau semuanya sudah ditentukan —\nmaka usahamu sudah ditentukan untuk ada.\nPerjuanganmu sudah ditentukan untuk terjadi.\nCintamu sudah ditentukan untuk diberikan.\n\nKamu bukan pengecualian dari takdir.\nKamu adalah takdir itu yang sedang berjalan.",
  },
  {
    type: "normal",
    text: "Pikirkan itu.\n\nBukan kamu yang melawan takdir.\nBukan kamu yang pasrah pada takdir.\n\nKamu adalah cara takdir itu mewujudkan dirinya.",
  },
  {
    type: "question",
    text: "Lalu pertanyaannya bukan lagi:\n\"Bisakah aku mengubah takdir?\"\n\nPertanyaannya menjadi:\n\"Apakah aku sudah menjalani bagianku sepenuhnya?\"",
  },
  {
    type: "normal",
    text: "Dan itu pertanyaan yang berbeda.\nYang lebih dalam.\nYang tidak bisa dijawab dengan pasrah.",
  },

  // ── BABAK IV: AYAT & API — Gemetar lalu menyala ──────────────────────────
  {
    type: "label",
    text: "Dan inilah bagian yang tidak banyak orang sampai ke sini untuk membacanya:",
  },
  {
    type: "normal",
    text: "Waktu sudah ditentukan.\n\nTapi cara kamu mengisi waktu itu — juga sudah ditentukan untuk menjadi pilihanmu.\n\nKematian sudah ditentukan.\n\nTapi kedalaman cara kamu hidup sebelum itu — juga sudah ditentukan untuk menjadi taruhanmu.",
  },
  {
    type: "highlight",
    text: "Takdir bukan tembok yang menghentikanmu.\n\nTakdir adalah rel yang membawamu — dan kamu yang memutuskan seberapa penuh kamu hadir di atasnya.",
  },
  {
    type: "normal",
    text: "Lalu ada satu momen dalam hidup yang sering datang terlambat.\n\nMomen ketika kamu duduk diam.\nDan tiba-tiba sadar:\n\nBetapa banyak waktu yang sudah lewat.\nBetapa banyak yang sudah kamu tunda.\nBetapa kamu belum benar-benar hidup sepenuhnya.",
  },
  {
    type: "question",
    text: "Di momen itu — kamu merasa apa?\n\nBersyukur karena masih ada?\nAtau menyesal karena belum cukup?",
  },
  {
    type: "normal",
    text: "Dua-duanya mungkin benar.\n\nTapi ada satu suara yang jauh lebih tua dari pertanyaan itu.\nSuara yang sudah ada ribuan tahun sebelum kamu lahir.\nYang berbicara tepat tentang momen ini.",
  },
  {
    type: "verse",
    arabic: "مَآ أَصَابَ مِن مُّصِيبَةٍ فِى ٱلْأَرْضِ وَلَا فِىٓ أَنفُسِكُمْ إِلَّا فِى كِتَٰبٍ مِّن قَبْلِ أَن نَّبْرَأَهَآ",
    translation: "Tidak ada suatu musibah pun yang menimpa di bumi dan tidak pula pada dirimu, melainkan telah tertulis dalam kitab sebelum Kami menciptakannya.",
    source: "QS. Al-Hadid: 22",
  },
  {
    type: "normal",
    text: "Bukan untuk membuatmu pasrah.\n\nBukan untuk menyuruhmu berhenti bertanya.\n\nTapi untuk mengingatkan satu hal kecil yang sering terlupakan di tengah semua kebingungan itu:",
  },
  {
    type: "verse",
    arabic: "لِّكَيْلَا تَأْسَوْا۟ عَلَىٰ مَا فَاتَكُمْ وَلَا تَفْرَحُوا۟ بِمَآ ءَاتَىٰكُمْ",
    translation: "Agar kamu tidak bersedih atas apa yang luput darimu, dan tidak pula terlalu gembira atas apa yang diberikan kepadamu.",
    source: "QS. Al-Hadid: 23",
  },
  {
    type: "normal",
    text: "Bukan berarti jangan merasa.\n\nBukan berarti jangan berduka atau bersyukur.\n\nTapi ada ruang di antara kehilangan dan kegembiraan — ruang di mana kamu tidak perlu hancur oleh yang pergi, dan tidak perlu genggam terlalu erat yang datang.\n\nRuang itu namanya: hadir.",
  },
  {
    type: "label",
    text: "Jadi sekarang:",
  },
  {
    type: "normal",
    text: "Berhentilah meminta izin dari ketidakpastian.\nBerhentilah menunggu sampai semuanya sempurna.\nBerhentilah menyimpan yang terbaik dari dirimu untuk momen yang mungkin tidak pernah datang.",
  },
  {
    type: "question",
    text: "Orang yang kamu cintai — apakah mereka tahu?\nMimpi yang kamu tunda — apakah masih ada waktu?\nVersi dirimu yang lebih hidup — kapan terakhir kamu izinkan dia keluar?",
  },
  {
    type: "normal",
    text: "Kamu tidak tahu kapan hitungan itu habis.\n\nTapi kamu tahu bahwa hari ini masih ada.\n\nDan hari ini adalah satu-satunya modal yang benar-benar kamu pegang.",
  },
  {
    type: "highlight",
    text: "Semua sudah ditentukan.\n\nTermasuk bahwa kamu membaca ini hari ini.\nTermasuk bahwa sesuatu di dalam dirimu mulai bergerak.\nTermasuk bahwa kamu masih punya waktu untuk melakukan yang belum kamu lakukan.\n\nGunakan itu.",
  },
  {
    type: "tension",
    text: "Bukan besok.\n\nSekarang.",
  },
];

// ─── Component ────────────────────────────────────────────────────────────────
export default function FatedFire() {
  const audioRef = useRef(null);
  const [started, setStarted] = useState(false);

  const handleStart = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = 0.6;
      audio.play().catch(() => {});
    }
    setStarted(true);
  };

  return (
    <>
      <audio
        ref={audioRef}
        src="/audio/ambient.mp3"
        preload="auto"
        loop
        style={{ display: "none" }}
      />
      <style>{GLOBAL_STYLE}</style>

      {!started ? (
        <SplashScreen onStart={handleStart} />
      ) : (
        <ArticlePage />
      )}
    </>
  );
}

// ─── Splash Screen ────────────────────────────────────────────────────────────
function SplashScreen({ onStart }) {
  return (
    <div style={styles.splash}>
      <div style={styles.splashBox}>
        <p style={styles.eyebrow}>Fragmen Dialektika</p>
        <p style={styles.splashTitle}>Takdir</p>
        <p style={styles.splashSubtitle}>
          Semua sudah ditentukan. Tapi mengapa kita masih bertanya?
        </p>
        <p style={styles.splashMeta}>Bacaan 7 menit · Kontradiksi Eksistensial</p>
        <button style={styles.startBtn} onClick={onStart}>
          ▶&nbsp;&nbsp;Mulai Membaca
        </button>
      </div>
    </div>
  );
}

// ─── Article Page ─────────────────────────────────────────────────────────────
function ArticlePage() {
  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <ArticleHeader />
        <article style={styles.article}>
          {story.map((block, i) => (
            <StoryBlock key={i} block={block} />
          ))}
        </article>
        <ArticleFooter />
      </div>
    </div>
  );
}

// ─── Article Header ───────────────────────────────────────────────────────────
function ArticleHeader() {
  return (
    <header style={styles.header}>
      <p style={styles.eyebrow}>Fragmen Dialektika</p>
      <h1 style={styles.title}>Takdir</h1>
      <p style={styles.titleSub}>
        Semua sudah ditentukan. Tapi mengapa kita masih bertanya?
      </p>
      <p style={styles.subtitle}>Kontradiksi Eksistensial · 7 menit</p>
      <hr style={styles.hr} />
    </header>
  );
}

// ─── Story Block ──────────────────────────────────────────────────────────────
function StoryBlock({ block }) {
  if (block.type === "verse") {
    return (
      <div style={styles.verseBlock}>
        <p style={styles.verseArabic}>{block.arabic}</p>
        <p style={styles.verseTranslation}>{block.translation}</p>
        <p style={styles.verseSource}>{block.source}</p>
      </div>
    );
  }

  const blockStyles = {
    normal: styles.p,
    question: { ...styles.p, ...styles.pQuestion },
    highlight: { ...styles.p, ...styles.pHighlight },
    label: { ...styles.p, ...styles.pLabel },
    tension: { ...styles.p, ...styles.pTension },
  };

  const pStyle = blockStyles[block.type] || styles.p;

  return (
    <p style={pStyle}>
      {block.text.split("\n").map((line, i, arr) => (
        <React.Fragment key={i}>
          {line}
          {i < arr.length - 1 && <br />}
        </React.Fragment>
      ))}
    </p>
  );
}

// ─── Article Footer ───────────────────────────────────────────────────────────
function ArticleFooter() {
  return (
    <footer style={styles.footer}>
      <hr style={styles.hr} />
      <div style={styles.nextArticle}>
        <p style={styles.nextLabel}>Fragmen berikutnya</p>
        <p style={styles.nextTitle}>
          Antinomi Kehendak — Kebebasan yang terasa nyata, di dalam dunia yang sudah
          ditulis.
        </p>
      </div>
      <p style={styles.footerText}>
        Fragmen Dialektika. Pemikiran padat untuk pertanyaan yang tidak mudah.
      </p>
    </footer>
  );
}

// ─── Global Style ─────────────────────────────────────────────────────────────
const GLOBAL_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Inter:wght@300;400;500&family=Amiri:ital,wght@0,400;0,700;1,400&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #fafaf8; }
`;

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = {
  // Shared
  eyebrow: {
    fontSize: "0.72rem",
    letterSpacing: "0.18em",
    textTransform: "uppercase",
    color: "#aaaaaa",
    marginBottom: "0.8rem",
    fontFamily: "'Inter', sans-serif",
    fontWeight: 500,
  },
  hr: {
    border: "none",
    borderTop: "1px solid #e4e4e0",
  },

  // Splash
  splash: {
    minHeight: "100vh",
    background: "#fafaf8",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "'Inter', sans-serif",
    padding: "2rem",
  },
  splashBox: {
    textAlign: "center",
    maxWidth: "480px",
  },
  splashTitle: {
    fontSize: "2rem",
    fontWeight: 600,
    color: "#111111",
    marginBottom: "0.3rem",
    fontFamily: "'Lora', serif",
    fontStyle: "italic",
    lineHeight: 1.2,
  },
  splashSubtitle: {
    fontSize: "1rem",
    color: "#666666",
    marginBottom: "1rem",
    fontFamily: "'Lora', serif",
    fontStyle: "italic",
    lineHeight: 1.65,
  },
  splashMeta: {
    fontSize: "0.75rem",
    color: "#bbbbbb",
    marginBottom: "2rem",
    fontFamily: "'Inter', sans-serif",
    letterSpacing: "0.05em",
  },
  startBtn: {
    padding: "0.75rem 2.2rem",
    fontSize: "0.9rem",
    fontFamily: "'Inter', sans-serif",
    fontWeight: 500,
    background: "#111111",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    letterSpacing: "0.03em",
  },

  // Page
  page: {
    minHeight: "100vh",
    background: "#fafaf8",
    fontFamily: "'Inter', sans-serif",
    color: "#1a1a1a",
  },
  container: {
    maxWidth: "660px",
    margin: "0 auto",
    padding: "3.5rem 1.5rem 6rem",
  },

  // Header
  header: {
    marginBottom: "2.5rem",
  },
  title: {
    fontSize: "2.2rem",
    fontWeight: 600,
    color: "#111111",
    lineHeight: 1.2,
    marginBottom: "0.25rem",
    fontFamily: "'Lora', serif",
    fontStyle: "italic",
  },
  titleSub: {
    fontSize: "1rem",
    color: "#888888",
    marginBottom: "0.6rem",
    fontFamily: "'Lora', serif",
    fontStyle: "italic",
  },
  subtitle: {
    fontSize: "0.88rem",
    color: "#999999",
    marginBottom: "1.5rem",
    lineHeight: 1.65,
    fontFamily: "'Inter', sans-serif",
  },

  // Article blocks
  article: {
    display: "flex",
    flexDirection: "column",
    gap: "1.6rem",
    marginTop: "2.2rem",
  },
  p: {
    fontSize: "1.05rem",
    lineHeight: 2,
    color: "#2a2a2a",
    fontWeight: 400,
    fontFamily: "'Lora', serif",
  },
  pQuestion: {
    color: "#111111",
    fontWeight: 500,
    fontStyle: "italic",
  },
  pHighlight: {
    color: "#111111",
    borderLeft: "2px solid #c8c8c0",
    paddingLeft: "1.2rem",
  },
  pTension: {
    fontSize: "1.25rem",
    lineHeight: 1.75,
    color: "#111111",
    fontWeight: 600,
    fontFamily: "'Lora', serif",
    letterSpacing: "-0.01em",
  },
  pLabel: {
    fontSize: "0.68rem",
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    color: "#bbbbbb",
    marginBottom: "-0.6rem",
    fontFamily: "'Inter', sans-serif",
    fontWeight: 500,
  },

  // Verse block
  verseBlock: {
    borderLeft: "3px solid #b8a98a",
    paddingLeft: "1.4rem",
    paddingTop: "0.6rem",
    paddingBottom: "0.6rem",
    background: "linear-gradient(to right, #f5f0e8, transparent)",
    borderRadius: "0 4px 4px 0",
  },
  verseArabic: {
    fontSize: "1.55rem",
    lineHeight: 2.2,
    color: "#2a1f0e",
    fontFamily: "'Amiri', serif",
    textAlign: "right",
    direction: "rtl",
    marginBottom: "0.5rem",
    letterSpacing: "0.02em",
  },
  verseTranslation: {
    fontSize: "0.98rem",
    lineHeight: 1.85,
    color: "#4a3f2f",
    fontFamily: "'Lora', serif",
    fontStyle: "italic",
    marginBottom: "0.35rem",
  },
  verseSource: {
    fontSize: "0.7rem",
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "#b8a98a",
    fontFamily: "'Inter', sans-serif",
    fontWeight: 500,
  },

  // Footer
  footer: {
    marginTop: "3.5rem",
  },
  nextArticle: {
    padding: "1.8rem 0",
    borderBottom: "1px solid #e4e4e0",
    marginBottom: "1.5rem",
  },
  nextLabel: {
    fontSize: "0.68rem",
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    color: "#bbbbbb",
    fontFamily: "'Inter', sans-serif",
    fontWeight: 500,
    marginBottom: "0.6rem",
  },
  nextTitle: {
    fontSize: "1rem",
    color: "#333333",
    lineHeight: 1.65,
    fontFamily: "'Lora', serif",
    fontStyle: "italic",
    cursor: "pointer",
  },
  footerText: {
    fontSize: "0.8rem",
    color: "#bbbbbb",
    fontFamily: "'Inter', sans-serif",
    textAlign: "center",
    marginTop: "0.5rem",
  },
};