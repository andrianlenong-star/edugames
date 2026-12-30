import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {
  parseQuestionsFromRawText,
  parseExcelOrCsvFile,
  extractStructuredTextFromWordHtml,
  inspectQuestionParseWarnings,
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
});
