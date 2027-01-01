import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { PDFParse } from 'pdf-parse';
import {
  parseQuestionsFromRawText,
  parseExcelOrCsvFile,
  extractStructuredTextFromWordHtml,
  inspectQuestionParseWarnings,
  reconstructPdfPageText,
  type PdfTextItem,
} from '../src/utils/fileQuestionParser';

describe('EduZone fileQuestionParser — state machine, long passages, options & warnings', () => {
  it('separates numbered questions without splitting embedded (1)/(2)/(3) or restarted 1..6 statement lists', () => {
    const raw = `
1. Perhatikan paragraf di bawah ini dengan saksama!
(1) Di Pulau Sumatra kebakaran terjadi di hutan rawa gambut sebanyak 49%.
(2) Alang-alang menyumbang 13% dari seluruh titik kebakaran.
(3) Hutan dataran rendah juga mengalami kerusakan yang cukup parah.
Kalimat utama paragraf tersebut adalah nomor...
A. (1)
B. (2)
C. (3)
D. (1) dan (3)
Kunci: A

2. Perhatikan pernyataan berikut:
1. Bernapas menggunakan insang sepanjang hidupnya
2. Berdarah dingin dan bertelur di air
3. Tubuh ditutupi sisik yang licin
4. Memiliki sirip untuk bergerak di dalam air
5. Mengalami metamorfosis sempurna di darat
6. Memiliki paru-paru dan kantung udara
Pernyataan yang merupakan ciri ikan ditunjukkan oleh nomor...
A. 1, 2, dan 3
B. 1, 2, 3, dan 4
C. 2, 4, dan 5
D. 3, 5, dan 6
Kunci: B

3. Ibukota negara Indonesia saat ini berada di pulau...
A. Sumatra
B. Jawa
C. Kalimantan
D. Sulawesi
Kunci: B
    `.trim();

    const result = parseQuestionsFromRawText(raw, 'soal_bernomor.txt');
    assert.equal(result.detectedCount, 3);
    assert.equal(result.expectedCount, 3);
    assert.deepEqual(result.missingQuestionNumbers, []);

    assert.match(result.questions[0].question, /\(1\) Di Pulau Sumatra/);
    assert.match(result.questions[0].question, /\(3\) Hutan dataran rendah/);
    assert.equal(result.questions[0].correctAnswer, '(1)');

    assert.match(result.questions[1].question, /1\. Bernapas menggunakan insang/);
    assert.match(result.questions[1].question, /6\. Memiliki paru-paru dan kantung udara/);
    assert.equal(result.questions[1].correctIndex, 1);

    assert.equal(result.questions[2].correctIndex, 1);
    assert.equal(result.questions[2].correctAnswer, 'Jawa');
  });

  it('preserves long multi-paragraph passages (>180 char intro) and ranges wider than 20 questions', () => {
    const longIntro =
      'Bacalah teks bacaan eksposisi yang sangat panjang mengenai pelestarian ekosistem hutan hujan tropis di wilayah Kalimantan, Sumatra, dan Papua serta dampak perubahan iklim terhadap keanekaragaman hayati nasional berikut ini dengan penuh ketelitian untuk menjawab soal nomor 1-25!';
    assert.ok(longIntro.length > 180, 'intro must exceed previous 180-char limit');

    const p1 =
      'Paragraf pertama menjelaskan bahwa hutan hujan tropis Indonesia menjadi paru-paru dunia yang menyerap jutaan ton karbon dioksida setiap tahun dan menjaga kestabilan suhu bumi.';
    const p2 =
      'Paragraf kedua menguraikan bahwa deforestasi yang tidak terkendali dapat memicu banjir bandang, tanah longsor, serta hilangnya habitat satwa langka seperti orangutan dan harimau sumatra.';

    const questionBlocks: string[] = [];
    for (let i = 1; i <= 25; i++) {
      questionBlocks.push(
        `${i}. Berdasarkan teks bacaan tersebut, pernyataan nomor ${i} manakah yang paling tepat?
A. Hutan tropis menyerap karbon dioksida
B. Deforestasi selalu menguntungkan satwa
C. Hutan tidak memengaruhi suhu bumi
D. Banjir tidak berkaitan dengan hutan
Kunci: A`
      );
    }

    const raw = `${longIntro}\n\n${p1}\n\n${p2}\n\n${questionBlocks.join('\n\n')}`;
    const result = parseQuestionsFromRawText(raw, 'bacaan_panjang_25.txt');

    assert.equal(result.detectedCount, 25);
    assert.equal(result.expectedCount, 25);
    assert.deepEqual(result.missingQuestionNumbers, []);

    // Full passage & paragraph break must exist on Q1 AND Q25 (beyond old b - a <= 20 cap)
    for (const q of [result.questions[0], result.questions[24]]) {
      assert.ok(q.question.includes(longIntro), 'long intro line should be preserved intact');
      assert.ok(q.question.includes(p1), 'paragraph 1 should be preserved');
      assert.ok(q.question.includes(p2), 'paragraph 2 should be preserved');
      assert.ok(q.question.includes(`${p1}\n\n${p2}`), 'paragraph break must be preserved');
    }

    // rawTextPreview must NOT be sliced to 1500 chars
    assert.ok((result.rawTextPreview || '').length > 1500, 'rawTextPreview should not be truncated');
  });

  it('supports discrete passage lists like "soal nomor 1, 2, dan 3" without leaking to Q4', () => {
    const raw = `
Bacalah puisi berikut untuk menjawab soal nomor 1, 2, dan 3!

Mentari pagi menyinari desa
Embun menetes di ujung dedaunan

1. Apa latar waktu pada puisi tersebut?
A. Pagi hari
B. Siang hari
C. Sore hari
D. Malam hari
Kunci: A

2. Di mana embun menetes?
A. Atap rumah
B. Ujung dedaunan
C. Atas genting
D. Dasar sungai
Kunci: B

3. Suasana yang tergambar adalah...
A. Menegangkan
B. Sejuk dan damai
C. Gelap gulita
D. Bising
Kunci: B

4. Ibukota Provinsi Jawa Barat adalah...
A. Semarang
B. Surabaya
C. Bandung
D. Yogyakarta
Kunci: C
    `.trim();

    const result = parseQuestionsFromRawText(raw, 'puisi.txt');
    assert.equal(result.detectedCount, 4);
    assert.match(result.questions[0].question, /Mentari pagi/);
    assert.match(result.questions[1].question, /Mentari pagi/);
    assert.match(result.questions[2].question, /Mentari pagi/);
    assert.doesNotMatch(result.questions[3].question, /Mentari pagi/);
  });

  it('keeps multi-line wrapped options A-E intact without losing text', () => {
    const raw = `
1. Mengapa teks eksposisi menggunakan bahasa yang lugas dan objektif?
A. Agar pembaca mudah memahami informasi penting
   berdasarkan fakta yang dapat dibuktikan kebenarannya
B. Untuk menonjolkan imajinasi penulis secara bebas
   melalui cerita fiksi yang panjang
C. Supaya pembaca merasa bingung dengan makna kata
   yang berbelit-belit di setiap paragraf
D. Karena teks eksposisi tidak boleh memiliki gagasan
   pokok maupun kalimat penjelas
E. Agar seluruh paragraf hanya berisi dialog antar
   tokoh utama dan tokoh figuran
Kunci: A
    `.trim();

    const result = parseQuestionsFromRawText(raw, 'opsi_multibaris.txt');
    assert.equal(result.detectedCount, 1);
    const opts = result.questions[0].options || [];
    assert.equal(opts.length, 5);
    assert.equal(
      opts[0],
      'Agar pembaca mudah memahami informasi penting berdasarkan fakta yang dapat dibuktikan kebenarannya'
    );
    assert.equal(
      opts[1],
      'Untuk menonjolkan imajinasi penulis secara bebas melalui cerita fiksi yang panjang'
    );
    assert.equal(
      opts[4],
      'Agar seluruh paragraf hanya berisi dialog antar tokoh utama dan tokoh figuran'
    );
    assert.equal(result.questions[0].correctIndex, 0);
    assert.equal(result.warningQuestions.length, 0);
  });

  it('converts Word HTML tables, marker cells, and ordered lists cleanly', () => {
    const wordHtml = `
      <p>Bacalah kutipan &ldquo;Energi Terbarukan&rdquo; &ndash; bagian 1&#39;s ini.</p>
      <table>
        <tr>
          <td>1</td>
          <td><p>Apa contoh energi terbarukan?</p></td>
        </tr>
        <tr>
          <td>A.</td>
          <td><p>Tenaga surya</p><p>dari matahari</p></td>
        </tr>
        <tr>
          <td>B.</td>
          <td><p>Batu bara</p></td>
        </tr>
        <tr>
          <td>C. Minyak bumi</td>
          <td>D. Gas alam</td>
        </tr>
      </table>
      <p>Kunci: A</p>
      <ol>
        <li>Pertanyaan kedua dari list Word?
          <ol type="a">
            <li>Opsi pertama</li>
            <li>Opsi kedua</li>
            <li>Opsi ketiga</li>
            <li>Opsi keempat</li>
          </ol>
        </li>
      </ol>
      <p>Kunci: B</p>
    `;

    const extracted = extractStructuredTextFromWordHtml(wordHtml);
    assert.match(extracted, /"Energi Terbarukan" - bagian 1's/);
    assert.match(extracted, /A\. Tenaga surya dari matahari/);
    assert.match(extracted, /C\. Minyak bumi\nD\. Gas alam/);
    assert.match(extracted, /1\. Pertanyaan kedua dari list Word\?/);
    assert.match(extracted, /a\. Opsi pertama/);

    const parsed = parseQuestionsFromRawText(extracted, 'word_table.docx');
    assert.equal(parsed.detectedCount, 2);
    assert.deepEqual(parsed.questions[0].options, [
      'Tenaga surya dari matahari',
      'Batu bara',
      'Minyak bumi',
      'Gas alam',
    ]);
    assert.equal(parsed.questions[0].correctIndex, 0);
    assert.equal(parsed.questions[1].options?.length, 4);
    assert.equal(parsed.questions[1].options?.[0], 'Opsi pertama');
    assert.equal(parsed.questions[1].correctIndex, 1);
  });

  it('never injects placeholder "Opsi C/D" or "Pilihan C/D" and emits warnings for incomplete options or missing key', () => {
    const raw = `
1. Soal yang hanya punya dua opsi dan tanpa kunci?
A. Opsi nyata pertama
B. Opsi nyata kedua

2. Soal yang opsi C-nya gagal terbaca?
A. Satu
B. Dua
D. Empat
Kunci: D
    `.trim();

    const result = parseQuestionsFromRawText(raw, 'opsi_kurang.txt');
    assert.equal(result.detectedCount, 2);

    // Q1: only A and B exist — NO fake Pilihan C/D or Opsi C/D!
    assert.deepEqual(result.questions[0].options, ['Opsi nyata pertama', 'Opsi nyata kedua']);
    for (const opt of result.questions[0].options || []) {
      assert.doesNotMatch(opt, /^(?:Opsi|Pilihan)\s+[A-E]$/i);
    }
    const w0 = result.warningQuestions.find((w) => w.questionIndex === 0);
    assert.ok(w0, 'Q1 must emit a warning');
    assert.ok(w0.reasons.some((r) => r.includes('kurang dari 4')));
    assert.ok(w0.reasons.some((r) => r.toLowerCase().includes('kunci jawaban belum terdeteksi')));

    // Q2: option C missing -> kept as '' to preserve D at index 3, with explicit warning!
    assert.deepEqual(result.questions[1].options, ['Satu', 'Dua', '', 'Empat']);
    assert.equal(result.questions[1].correctIndex, 3);
    assert.equal(result.questions[1].correctAnswer, 'Empat');
    const w1 = result.warningQuestions.find((w) => w.questionIndex === 1);
    assert.ok(w1, 'Q2 must emit a warning for empty option C');
    assert.ok(w1.reasons.some((r) => r.includes('Opsi C kosong')));

    // Once teacher fills option C, warning disappears!
    const fixedQ2 = { ...result.questions[1], options: ['Satu', 'Dua', 'Tiga', 'Empat'] };
    assert.deepEqual(inspectQuestionParseWarnings(fixedQ2), []);
  });

  it('reports count comparison and missing question numbers when a question is skipped', () => {
    const raw = `
1. Pertanyaan nomor satu?
A. Satu
B. Dua
C. Tiga
D. Empat
Kunci: A

3. Pertanyaan nomor tiga (nomor dua terlewat)?
A. Satu
B. Dua
C. Tiga
D. Empat
Kunci: B
    `.trim();

    const result = parseQuestionsFromRawText(raw, 'nomor_loncat.txt');
    assert.equal(result.detectedCount, 2);
    assert.equal(result.expectedCount, 3);
    assert.deepEqual(result.missingQuestionNumbers, [2]);
  });

  it('parses Excel workbooks without placeholder options and flags missing rows/options', async () => {
    const wb = XLSX.utils.book_new();
    const rows = [
      {
        No: 1,
        'Tipe Soal': 'Pilihan Ganda',
        Pertanyaan: 'Baris 1\nBaris 2 pertanyaan?',
        'Pilihan A': 'Opsi A asli',
        'Pilihan B': 'Opsi B asli',
        'Pilihan C': '',
        'Pilihan D': 'Opsi D asli',
        'Kunci Jawaban': 'D',
      },
      {
        No: 3,
        'Tipe Soal': 'Pilihan Ganda',
        Pertanyaan: 'Hanya dua opsi di Excel?',
        'Pilihan A': 'Benar sekali',
        'Pilihan B': 'Salah besar',
        'Pilihan C': '',
        'Pilihan D': '',
        'Kunci Jawaban': '',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
    const mockFile = new File([out], 'uji_excel.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    const parsed = await parseExcelOrCsvFile(mockFile);
    assert.equal(parsed.detectedCount, 2);
    assert.equal(parsed.expectedCount, 3);
    assert.deepEqual(parsed.missingQuestionNumbers, [2]);

    assert.deepEqual(parsed.questions[0].options, ['Opsi A asli', 'Opsi B asli', '', 'Opsi D asli']);
    assert.equal(parsed.questions[0].correctIndex, 3);
    assert.equal(parsed.questions[0].correctAnswer, 'Opsi D asli');

    assert.deepEqual(parsed.questions[1].options, ['Benar sekali', 'Salah besar']);
    assert.equal(parsed.warningQuestions.length, 2);
    assert.ok(parsed.warningQuestions[0].reasons.some((r) => r.includes('Opsi C kosong')));
    assert.ok(parsed.warningQuestions[1].reasons.some((r) => r.includes('kurang dari 4')));
    assert.ok(
      parsed.warningQuestions[1].reasons.some((r) => r.toLowerCase().includes('kunci jawaban belum terdeteksi'))
    );
  });

  it('Case 1: does not truncate Q8-Q20 after a mid-document KUNCI JAWABAN header with lowercase options', () => {
    const part1: string[] = [];
    for (let i = 1; i <= 7; i++) {
      part1.push(
        `${i}. Pertanyaan bagian pertama nomor ${i} tentang ciri teks fiksi?
a. Berdasarkan imajinasi dan kreativitas pengarang secara utuh
b. Disusun berdasarkan hasil penelitian laboratorium resmi
c. Selalu dilengkapi tabel statistik pemerintah terbaru
d. Tidak memiliki tokoh, latar, ataupun alur cerita`
      );
    }
    const midKey = [
      'KUNCI JAWABAN:',
      '1. A',
      '2. A',
      '3. A',
      '4. A',
      '5. A',
      '6. A',
      '7. A',
    ].join('\n');

    const part2: string[] = [];
    for (let i = 8; i <= 20; i++) {
      part2.push(
        `${i}. Pertanyaan lanjutan nomor ${i} tentang perbedaan teks fiksi dan nonfiksi yang cukup panjang untuk menguji apakah pemotong kunci jawaban salah menghapus soal?
a. Teks nonfiksi selalu memuat fakta yang dapat diverifikasi oleh pembaca dari sumber terpercaya
b. Teks fiksi hanya boleh berisi data angka dan grafik hasil survei nasional
c. Teks nonfiksi wajib menggunakan gaya bahasa kiasan yang penuh khayalan tokoh
d. Teks fiksi tidak pernah memiliki amanat maupun nilai moral bagi pembacanya
Kunci: A`
      );
    }

    const raw = `${part1.join('\n\n')}\n\n${midKey}\n\n${part2.join('\n\n')}`;
    const result = parseQuestionsFromRawText(raw, 'bi_kls6_midkey.txt');

    assert.equal(result.detectedCount, 20);
    assert.equal(result.expectedCount, 20);
    assert.deepEqual(result.missingQuestionNumbers, []);
    assert.equal(result.questions[7].options?.length, 4);
    assert.equal(
      result.questions[7].options?.[0],
      'Teks nonfiksi selalu memuat fakta yang dapat diverifikasi oleh pembaca dari sumber terpercaya'
    );
    assert.equal(result.questions[19].options?.length, 4);
  });

  it('Case 2 & 15: de-interleaves 2-column wrapped long options separated by tab or 3+ spaces', () => {
    const rawTab = `
1. Apa perbedaan utama antara teks fiksi dan teks nonfiksi?
A. Teks fiksi berisi cerita khayalan yang\tB. Teks nonfiksi hanya berupa puisi
   diciptakan dari imajinasi penulis\t   lama yang tidak memiliki fakta
C. Keduanya selalu menggunakan data\tD. Teks fiksi wajib menyertakan
   hasil penelitian ilmiah terbaru\t   daftar pustaka akademik resmi
Kunci: A
    `.trim();

    const resTab = parseQuestionsFromRawText(rawTab, '2col_tab.txt');
    assert.equal(resTab.detectedCount, 1);
    assert.deepEqual(resTab.questions[0].options, [
      'Teks fiksi berisi cerita khayalan yang diciptakan dari imajinasi penulis',
      'Teks nonfiksi hanya berupa puisi lama yang tidak memiliki fakta',
      'Keduanya selalu menggunakan data hasil penelitian ilmiah terbaru',
      'Teks fiksi wajib menyertakan daftar pustaka akademik resmi',
    ]);

    const rawSpaces = `
1. Mengapa biografi termasuk ke dalam jenis teks nonfiksi?
A. Karena menceritakan kisah hidup tokoh     B. Karena seluruh alur ceritanya
   nyata berdasarkan fakta sejarah              dibuat dari khayalan penulis
C. Karena tidak memiliki urutan waktu        D. Karena hanya ditulis untuk
   peristiwa yang dapat dibuktikan              hiburan semata tanpa fakta
Kunci: A
    `.trim();

    const resSpaces = parseQuestionsFromRawText(rawSpaces, '2col_spaces.txt');
    assert.equal(resSpaces.detectedCount, 1);
    assert.deepEqual(resSpaces.questions[0].options, [
      'Karena menceritakan kisah hidup tokoh nyata berdasarkan fakta sejarah',
      'Karena seluruh alur ceritanya dibuat dari khayalan penulis',
      'Karena tidak memiliki urutan waktu peristiwa yang dapat dibuktikan',
      'Karena hanya ditulis untuk hiburan semata tanpa fakta',
    ]);
  });

  it('Case 3: attaches inter-question reading passage without range numbers to the NEXT question', () => {
    const p1 =
      'Di sebuah desa pesisir, Raka menemukan sebuah buku catatan kuno milik kakeknya yang menyimpan peta terumbu karang dan kisah para pelaut zaman dahulu.';
    const p2 =
      'Setelah membaca seluruh catatan itu, Raka mengajak teman-temannya menjaga kebersihan pantai agar ekosistem laut tetap lestari sepanjang masa.';

    const raw = `
1. Manakah yang termasuk contoh buku nonfiksi?
A. Novel petualangan
B. Ensiklopedia hewan laut
C. Cerita rakyat Nusantara
D. Dongeng sebelum tidur
Kunci: B

Bacalah teks berikut dengan saksama!

${p1}

${p2}

2. Amanat yang dapat dipetik dari kisah Raka tersebut adalah...
A. Kita sebaiknya menyimpan buku kuno di lemari agar tidak rusak
B. Pelestarian ekosistem laut dan pantai merupakan tanggung jawab bersama
C. Peta lama tidak memiliki manfaat untuk kehidupan masa kini
D. Hanya orang dewasa yang boleh membaca kisah pelaut
Kunci: B
    `.trim();

    const result = parseQuestionsFromRawText(raw, 'inter_question_passage.txt');
    assert.equal(result.detectedCount, 2);
    // Q1 Option D must NOT swallow the reading passage
    assert.equal(result.questions[0].options?.[3], 'Dongeng sebelum tidur');
    assert.doesNotMatch(result.questions[0].options?.[3] || '', /Raka|Bacalah/);
    // Q2 must contain BOTH paragraphs of the passage
    assert.ok(result.questions[1].question.includes(p1), 'Q2 must contain paragraph 1');
    assert.ok(result.questions[1].question.includes(p2), 'Q2 must contain paragraph 2');
    assert.ok(result.questions[1].question.includes(`${p1}\n\n${p2}`), 'Q2 must preserve paragraph break');
  });

  it('Case 4: handles multi-section restarted numbering under section headers (1..10 + 1..10 = 20)', () => {
    const sec1: string[] = [];
    for (let i = 1; i <= 10; i++) {
      sec1.push(
        `${i}. Soal pilihan ganda bagian A nomor ${i}?
A. Opsi satu benar
B. Opsi dua salah
C. Opsi tiga salah
D. Opsi empat salah
Kunci: A`
      );
    }
    const sec2: string[] = [];
    for (let i = 1; i <= 10; i++) {
      sec2.push(
        `${i}. Jelaskan contoh ciri teks nonfiksi bagian B nomor ${i}!`
      );
    }

    const raw = `A. Pilihlah jawaban yang paling tepat!\n\n${sec1.join('\n\n')}\n\nB. Jawablah pertanyaan berikut dengan tepat!\n\n${sec2.join('\n\n')}`;
    const result = parseQuestionsFromRawText(raw, 'multi_section_20.txt');

    assert.equal(result.detectedCount, 20);
    assert.equal(result.expectedCount, 20);
  });

  it('Case 5: merges standalone question numbers and standalone option markers onto the next line', () => {
    const raw = `
1.
Unsur intrinsik yang menunjukkan tempat dan waktu terjadinya cerita disebut...
A.
Latar atau setting yang menggambarkan suasana cerita secara lengkap
B.
Amanat yang disampaikan oleh pengarang kepada para pembaca
C.
Sudut pandang penulis dalam menceritakan tokoh utama
D.
Tema pokok yang menjadi dasar pengembangan cerita fiksi
Kunci: A
    `.trim();

    const result = parseQuestionsFromRawText(raw, 'standalone_markers.txt');
    assert.equal(result.detectedCount, 1);
    assert.deepEqual(result.questions[0].options, [
      'Latar atau setting yang menggambarkan suasana cerita secara lengkap',
      'Amanat yang disampaikan oleh pengarang kepada para pembaca',
      'Sudut pandang penulis dalam menceritakan tokoh utama',
      'Tema pokok yang menjadi dasar pengembangan cerita fiksi',
    ]);
    assert.equal(result.questions[0].correctIndex, 0);
  });

  it('Case 7: protects name initials like B. J. Habibie, H. B. Jassin, and Dr. A. Yani inside options', () => {
    const raw = `
1. Manakah contoh buku biografi tokoh bangsa yang termasuk teks nonfiksi?
A. Kisah inspiratif yang ditulis oleh B. J. Habibie tentang teknologi dirgantara Indonesia
B. Kumpulan kritik sastra karya H. B. Jassin sepanjang abad kedua puluh
C. Catatan perjuangan kepahlawanan Dr. A. Yani di masa revolusi kemerdekaan
D. Cerita fantasi negeri awan tanpa tokoh sejarah nyata
Kunci: A
    `.trim();

    const result = parseQuestionsFromRawText(raw, 'initials_safe.txt');
    assert.equal(result.detectedCount, 1);
    assert.deepEqual(result.questions[0].options, [
      'Kisah inspiratif yang ditulis oleh B. J. Habibie tentang teknologi dirgantara Indonesia',
      'Kumpulan kritik sastra karya H. B. Jassin sepanjang abad kedua puluh',
      'Catatan perjuangan kepahlawanan Dr. A. Yani di masa revolusi kemerdekaan',
      'Cerita fantasi negeri awan tanpa tokoh sejarah nyata',
    ]);
    assert.equal(result.questions[0].correctIndex, 0);
  });

  it('Case 8: parses 20 Wayground/Quizizz questions with 2-column ○ bullet options into 4 separate options each', () => {
    const blocks: string[] = [];
    for (let i = 1; i <= 20; i++) {
      blocks.push(
        `${i}. MULTIPLE CHOICE • 1 min • 1 pt
Pertanyaan Wayground nomor ${i} tentang teks fiksi dan nonfiksi?
○ Pilihan pertama yang lengkap dan jelas\t○ Pilihan kedua yang berbeda makna
○ Pilihan ketiga tentang fakta sejarah\t○ Pilihan keempat tentang imajinasi penulis`
      );
    }
    const raw = `20 Questions\n\n${blocks.join('\n\n')}`;
    const result = parseQuestionsFromRawText(raw, 'wayground_20.txt');

    assert.equal(result.detectedCount, 20);
    assert.equal(result.expectedCount, 20);
    assert.deepEqual(result.missingQuestionNumbers, []);
    for (const q of result.questions) {
      assert.equal(q.options?.length, 4, `Expected 4 options for: ${q.question}`);
      for (const opt of q.options || []) {
        assert.doesNotMatch(opt, /○|\t/, `Option must be cleanly split: ${opt}`);
      }
    }
  });

  it('Case 9: attaches passage range header (nomor 3-10) after questions with lowercase a.-d. options', () => {
    const passage =
      'Teks bacaan ini mengisahkan perjalanan tim peneliti muda mengamati satwa endemik di Taman Nasional Komodo selama dua pekan penuh.';
    const blocks: string[] = [];
    for (let i = 1; i <= 2; i++) {
      blocks.push(
        `${i}. Pertanyaan pembuka nomor ${i}?
a. Jawaban a
b. Jawaban b
c. Jawaban c
d. Jawaban d
Kunci: A`
      );
    }
    blocks.push(`Bacalah teks berikut untuk menjawab soal nomor 3-10!\n\n${passage}`);
    for (let i = 3; i <= 10; i++) {
      blocks.push(
        `${i}. Pertanyaan berdasarkan bacaan nomor ${i}?
a. Satwa endemik
b. Pegunungan es
c. Gurun pasir
d. Kota metropolitan
Kunci: A`
      );
    }

    const result = parseQuestionsFromRawText(blocks.join('\n\n'), 'range_lowercase_opts.txt');
    assert.equal(result.detectedCount, 10);
    assert.doesNotMatch(result.questions[0].question, /Taman Nasional Komodo/);
    assert.doesNotMatch(result.questions[1].question, /Taman Nasional Komodo/);
    for (let idx = 2; idx < 10; idx++) {
      assert.ok(
        result.questions[idx].question.includes(passage),
        `Q${idx + 1} must include the range passage`
      );
    }
  });

  it('Case 12: respects header-declared question count ("20 Questions" / "Jumlah Soal: 20") when fewer parse', () => {
    const raw = `
20 Questions
1. Soal pertama?
A. Ya
B. Tidak
C. Mungkin
D. Tidak tahu
Kunci: A

2. Soal kedua?
A. Satu
B. Dua
C. Tiga
D. Empat
Kunci: B

3. Soal ketiga?
A. Merah
B. Kuning
C. Hijau
D. Biru
Kunci: C
    `.trim();

    const result = parseQuestionsFromRawText(raw, 'declared_20.txt');
    assert.equal(result.detectedCount, 3);
    assert.equal(result.expectedCount, 20);
    assert.equal(result.missingQuestionNumbers.length, 17);
    assert.ok(result.missingQuestionNumbers.includes(4));
    assert.ok(result.missingQuestionNumbers.includes(20));

    const rawIndo = raw.replace('20 Questions', 'Jumlah Soal: 20');
    const resultIndo = parseQuestionsFromRawText(rawIndo, 'declared_20_id.txt');
    assert.equal(resultIndo.expectedCount, 20);
    assert.equal(resultIndo.missingQuestionNumbers.length, 17);
  });

  it('Case 10 (real PDF end-to-end): extracts 20-question multi-page jsPDF ("BI KLS 6 BAB 8 Teks Fiksi dan Nonfiksi") via pdf-parse with intact passages & long options', async () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 45;
    const maxW = pageW - margin * 2;
    let y = 55;

    const ensureSpace = (needed: number) => {
      if (y + needed > pageH - 55) {
        doc.addPage();
        y = 55;
      }
    };

    const writeWrapped = (text: string, fontSize = 10.5, extraAfter = 4, indent = 0) => {
      doc.setFontSize(fontSize);
      const lines = doc.splitTextToSize(text, maxW - indent);
      ensureSpace(lines.length * (fontSize * 1.35) + extraAfter);
      doc.text(lines, margin + indent, y);
      y += lines.length * (fontSize * 1.35) + extraAfter;
    };

    writeWrapped('BI KLS 6 BAB 8 Teks Fiksi dan Nonfiksi', 14, 6);
    writeWrapped('Jumlah Soal: 20 Pilihan Ganda', 11, 10);

    const longPassageP1 =
      'Teks fiksi adalah karya sastra yang dibangun dari imajinasi pengarang sehingga tokoh, konflik, maupun latar tempatnya dapat bersifat khayalan meskipun tetap mengandung pesan moral yang dekat dengan kehidupan sehari-hari pembaca.';
    const longPassageP2 =
      'Sebaliknya, teks nonfiksi disusun berdasarkan fakta, data lapangan, atau peristiwa sejarah nyata yang dapat dibuktikan kebenarannya. Contoh teks nonfiksi antara lain biografi tokoh, buku pelajaran, artikel ilmiah, dan laporan pengamatan.';

    writeWrapped('Bacalah teks berikut dengan saksama untuk menjawab soal nomor 1-5!', 10.5, 4);
    writeWrapped(longPassageP1, 10.5, 8);
    writeWrapped(longPassageP2, 10.5, 10);

    const longOptA =
      'Menyajikan cerita berbasis imajinasi pengarang dengan alur yang menggugah emosi serta menyisipkan amanat moral bagi para pembaca';
    const longOptB =
      'Melaporkan data statistik hasil penelitian laboratorium pemerintah yang telah diverifikasi oleh tim ahli independen';
    const longOptC =
      'Merangkum tabel angka pertumbuhan penduduk Indonesia selama sepuluh tahun terakhir tanpa unsur dialog tokoh';
    const longOptD =
      'Mencatat kronologi resmi peristiwa sejarah bangsa sesuai arsip negara yang tersimpan di museum nasional';

    for (let i = 1; i <= 20; i++) {
      ensureSpace(120);
      writeWrapped(
        `${i}. Berdasarkan bacaan panjang nomor ${i}: manakah pernyataan yang paling sesuai dengan ciri teks ${i % 2 === 1 ? 'fiksi' : 'nonfiksi'}?`,
        10.5,
        3
      );
      writeWrapped(`A. ${longOptA}`, 10, 2, 10);
      writeWrapped(`B. ${longOptB}`, 10, 2, 10);
      writeWrapped(`C. ${longOptC}`, 10, 2, 10);
      writeWrapped(`D. ${longOptD}`, 10, 2, 10);
      writeWrapped(`Kunci: ${i % 2 === 1 ? 'A' : 'B'}`, 10, 10, 10);
    }

    const pdfArrayBuffer = doc.output('arraybuffer');
    const pdfBuffer = Buffer.from(pdfArrayBuffer);
    const parser = new PDFParse({ data: pdfBuffer, verbosity: 0 });
    const extracted = await parser.getText();
    const rawPdfText = typeof extracted === 'string' ? extracted : extracted?.text || '';
    assert.ok(rawPdfText.length > 500, 'pdf-parse must extract substantial text');

    const result = parseQuestionsFromRawText(
      rawPdfText,
      'BI KLS 6 BAB 8 Teks Fiksi dan Nonfiksi.pdf'
    );

    assert.equal(result.detectedCount, 20, `Expected 20 questions, got ${result.detectedCount}`);
    assert.equal(result.expectedCount, 20);
    assert.deepEqual(result.missingQuestionNumbers, []);

    // Verify Q1..Q5 include the FULL multi-paragraph passage without truncation
    for (let idx = 0; idx < 5; idx++) {
      assert.ok(
        result.questions[idx].question.includes('imajinasi pengarang sehingga tokoh'),
        `Q${idx + 1} missing passage paragraph 1`
      );
      assert.ok(
        result.questions[idx].question.includes('laporan pengamatan'),
        `Q${idx + 1} missing passage paragraph 2`
      );
    }

    // Verify NO question options are truncated and NO "-- X of Y --" footers leaked onto options
    for (let idx = 0; idx < 20; idx++) {
      const q = result.questions[idx];
      assert.equal(q.options?.length, 4, `Q${idx + 1} must have 4 options`);
      assert.equal(q.options?.[0], longOptA, `Q${idx + 1} Option A must be intact`);
      assert.equal(q.options?.[1], longOptB, `Q${idx + 1} Option B must be intact`);
      assert.equal(q.options?.[2], longOptC, `Q${idx + 1} Option C must be intact`);
      assert.equal(q.options?.[3], longOptD, `Q${idx + 1} Option D must be intact`);
      for (const opt of q.options || []) {
        assert.doesNotMatch(opt, /--\s*\d+\s*of\s*\d+\s*--/i, `Footer leaked into Q${idx + 1} option`);
      }
      assert.equal(q.correctIndex, (idx + 1) % 2 === 1 ? 0 : 1);
    }
  });

  it('reconstructPdfPageText: reads 2-column question pages left-to-right, preserves right-only continuations, emits paragraph breaks, and deduplicates faux-bold', () => {
    // (a) 2-column question page: must read Q1, Q2 (left) BEFORE Q3, Q4 (right)
    const twoColQItems: PdfTextItem[] = [
      { x: 40, y: 700, width: 120, height: 12, str: '1. Soal kiri satu?' },
      { x: 320, y: 700, width: 130, height: 12, str: '3. Soal kanan tiga?' },
      { x: 40, y: 682, width: 80, height: 12, str: 'A. Opsi 1A' },
      { x: 320, y: 682, width: 80, height: 12, str: 'A. Opsi 3A' },
      { x: 40, y: 640, width: 120, height: 12, str: '2. Soal kiri dua?' },
      { x: 320, y: 640, width: 130, height: 12, str: '4. Soal kanan empat?' },
      { x: 40, y: 622, width: 80, height: 12, str: 'A. Opsi 2A' },
      { x: 320, y: 622, width: 80, height: 12, str: 'A. Opsi 4A' },
    ];
    const twoColText = reconstructPdfPageText(twoColQItems);
    const idx1 = twoColText.indexOf('1. Soal kiri satu?');
    const idx2 = twoColText.indexOf('2. Soal kiri dua?');
    const idx3 = twoColText.indexOf('3. Soal kanan tiga?');
    const idx4 = twoColText.indexOf('4. Soal kanan empat?');
    assert.ok(idx1 >= 0 && idx2 > idx1 && idx3 > idx2 && idx4 > idx3, `Bad 2-col order:\n${twoColText}`);

    // (b) Right-column-only wrapped continuation gets '\t' prefix so Option B receives it (not A)
    // (c) Faux-bold duplicate items removed
    // (d) Large Y gap emits '\n\n' paragraph break
    const pageItems: PdfTextItem[] = [
      // Faux-bold duplicate on title line
      { x: 40, y: 740, width: 100, height: 12, str: 'Judul Bacaan' },
      { x: 40.5, y: 740.3, width: 100, height: 12, str: 'Judul Bacaan' },
      { x: 40, y: 724, width: 200, height: 12, str: 'Baris pertama paragraf satu.' },
      { x: 40, y: 708, width: 200, height: 12, str: 'Baris kedua paragraf satu.' },
      // Large Y gap (34pt vs median 16pt) -> \n\n
      { x: 40, y: 674, width: 220, height: 12, str: '1. Manakah pernyataan yang tepat?' },
      { x: 40, y: 658, width: 150, height: 12, str: 'A. Opsi kiri lengkap' },
      { x: 300, y: 658, width: 150, height: 12, str: 'B. Opsi kanan baris pertama' },
      // Right-column-only wrapped line
      { x: 300, y: 642, width: 140, height: 12, str: 'lanjutan opsi kanan' },
      { x: 40, y: 626, width: 100, height: 12, str: 'C. Opsi C' },
      { x: 300, y: 626, width: 100, height: 12, str: 'D. Opsi D' },
    ];
    const pageText = reconstructPdfPageText(pageItems);
    assert.equal(pageText.match(/Judul Bacaan/g)?.length, 1, 'Faux-bold duplicate must be removed');
    assert.match(pageText, /Baris kedua paragraf satu\.\n\n1\. Manakah/);
    assert.match(pageText, /\n\tlanjutan opsi kanan/);

    const parsed = parseQuestionsFromRawText(pageText, 'reconstructed_2col_opts.pdf');
    assert.equal(parsed.detectedCount, 1);
    assert.deepEqual(parsed.questions[0].options, [
      'Opsi kiri lengkap',
      'Opsi kanan baris pertama lanjutan opsi kanan',
      'Opsi C',
      'Opsi D',
    ]);
  });
});
