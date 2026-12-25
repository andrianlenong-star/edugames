import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { Question, QuestionType, QuizSet, MatchingPair, Jenjang, MataPelajaran, Difficulty } from '../types';

export interface ParsedFileResult {
  title: string;
  description: string;
  category: MataPelajaran;
  grade: Jenjang;
  targetClass?: string;
  difficulty: Difficulty;
  questions: Question[];
  rawTextPreview?: string;
  sourceFileName: string;
  detectedCount: number;
  typeBreakdown: {
    multiple_choice: number;
    complex_multiple_choice: number;
    true_false: number;
    fill_blank: number;
    matching: number;
  };
}

/**
 * Downloads a pre-formatted Excel template (.xlsx) for teachers
 * containing sample questions of ALL 5 types: Multiple Choice, Complex Multiple Choice, True/False, Fill in Blank, and Matching.
 */
export function downloadExcelTemplate(): void {
  const sampleData = [
    {
      No: 1,
      'Tipe Soal': 'Pilihan Ganda',
      Pertanyaan: 'Organel sel yang berfungsi sebagai pusat penghasil energi seluler (ATP) adalah...',
      'Pilihan A': 'Ribosom',
      'Pilihan B': 'Mitokondria',
      'Pilihan C': 'Badan Golgi',
      'Pilihan D': 'Retikulum Endoplasma',
      'Kunci Jawaban': 'B',
      Pembahasan: 'Mitokondria dijuluki The Powerhouse of Cell karena menghasilkan energi ATP melalui respirasi sel.',
      Petunjuk: 'Dikenal sebagai pabrik energi sel.',
    },
    {
      No: 2,
      'Tipe Soal': 'Pilihan Ganda Kompleks',
      Pertanyaan: 'Manakah dari pernyataan berikut yang merupakan ciri-ciri makhluk hidup? (Pilih lebih dari satu)',
      'Pilihan A': 'Bernapas dan memerlukan nutrisi',
      'Pilihan B': 'Tumbuh dan berkembang biak',
      'Pilihan C': 'Tidak peka terhadap rangsangan lingkungan',
      'Pilihan D': 'Mampu beradaptasi dengan habitat',
      'Kunci Jawaban': 'A, B, D',
      Pembahasan: 'Ciri-ciri makhluk hidup antara lain bernapas, makan, tumbuh, berkembang biak, peka rangsang, dan adaptasi.',
      Petunjuk: 'Ada 3 pilihan yang benar.',
    },
    {
      No: 3,
      'Tipe Soal': 'Benar / Salah',
      Pertanyaan: 'Gas oksigen yang dihirup manusia merupakan hasil dari proses fotosintesis pada tumbuhan hijau.',
      'Pilihan A': 'Benar',
      'Pilihan B': 'Salah',
      'Pilihan C': '',
      'Pilihan D': '',
      'Kunci Jawaban': 'Benar',
      Pembahasan: 'Fotosintesis menghasilkan glukosa dan melepaskan gas oksigen (O2) ke atmosfer sebagai produk sampingan.',
      Petunjuk: 'Tumbuhan menghasilkan gas yang dibutuhkan pernapasan.',
    },
    {
      No: 4,
      'Tipe Soal': 'Isian Singkat',
      Pertanyaan: 'Ibukota negara Indonesia yang berada di wilayah pulau Jawa adalah kota...',
      'Pilihan A': '',
      'Pilihan B': '',
      'Pilihan C': '',
      'Pilihan D': '',
      'Kunci Jawaban': 'Jakarta',
      Pembahasan: 'DKI Jakarta adalah pusat perekonomian dan ibukota negara Indonesia di pulau Jawa.',
      Petunjuk: 'Kota metropolitan terbesar di Indonesia.',
    },
    {
      No: 5,
      'Tipe Soal': 'Menjodohkan',
      Pertanyaan: 'Jodohkan zat biologis berikut dengan peran utamanya dalam tubuh:',
      'Pilihan A': '',
      'Pilihan B': '',
      'Pilihan C': '',
      'Pilihan D': '',
      'Kunci Jawaban': 'Klorofil = Zat hijau daun; Hemoglobin = Pengikat oksigen darah; Insulin = Pengatur gula darah',
      Pembahasan: 'Klorofil terdapat pada tumbuhan, hemoglobin pada sel darah merah, insulin dihasilkan oleh pankreas.',
      Petunjuk: 'Hubungkan istilah dengan fungsinya.',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);

  ws['!cols'] = [
    { wch: 6 },  // No
    { wch: 22 }, // Tipe Soal
    { wch: 55 }, // Pertanyaan
    { wch: 25 }, // Pilihan A
    { wch: 25 }, // Pilihan B
    { wch: 25 }, // Pilihan C
    { wch: 25 }, // Pilihan D
    { wch: 35 }, // Kunci
    { wch: 50 }, // Pembahasan
    { wch: 25 }, // Petunjuk
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template Soal EduZone');
  XLSX.writeFile(wb, 'Template_Soal_EduZone.xlsx');
}

/**
 * Downloads a pre-formatted CSV template
 */
export function downloadCsvTemplate(): void {
  const csvContent =
    'No,Tipe Soal,Pertanyaan,Pilihan A,Pilihan B,Pilihan C,Pilihan D,Kunci Jawaban,Pembahasan,Petunjuk\n' +
    '1,"Pilihan Ganda","Apa organel penghasil energi ATP?","Ribosom","Mitokondria","Badan Golgi","Nukleus","B","Mitokondria menghasilkan ATP","Pabrik energi"\n' +
    '2,"Pilihan Ganda Kompleks","Pilihlah ciri makhluk hidup!","Bernapas","Tumbuh","Batu diam","Adaptasi","A, B, D","Makhluk hidup bernapas dan beradaptasi","Pilih lebih dari satu"\n' +
    '3,"Benar / Salah","Fotosintesis menghasilkan gas oksigen.","Benar","Salah","","","Benar","Fotosintesis melepas O2","Tumbuhan hijau"\n' +
    '4,"Isian Singkat","Sebutkan nama ibukota negara Indonesia di Pulau Jawa!","","","","","Jakarta","DKI Jakarta","Ibukota RI"\n' +
    '5,"Menjodohkan","Pasangkan organ dengan fungsinya:","","","","","Jantung = Memompa darah; Paru-paru = Menukar oksigen","Jantung memompa darah ke seluruh tubuh","Organ vital"\n';

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Template_Soal_EduZone.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function cleanStr(val: any): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

/**
 * Normalize string for fuzzy comparison
 */
function normKey(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Detects if a cell/text represents an explicit question type
 */
function classifyTypeString(raw: string): QuestionType | null {
  const s = raw.toLowerCase().trim();
  if (!s) return null;

  // Complex Multiple Choice / Pilihan Ganda Kompleks (Check FIRST before regular multiple choice)
  if (
    s.includes('kompleks') ||
    s.includes('complex') ||
    s.includes('pg kompleks') ||
    s.includes('lebih dari satu') ||
    s.includes('jamak') ||
    s.includes('multi-select') ||
    s.includes('multiple response') ||
    s.includes('jawaban ganda')
  ) {
    return 'complex_multiple_choice';
  }

  // True / False
  if (
    s === 'benar salah' ||
    s === 'benar / salah' ||
    s === 'benar-salah' ||
    s === 'bs' ||
    s === 'b/s' ||
    s === 'b-s' ||
    s === 'tf' ||
    s === 'true/false' ||
    s === 'true false' ||
    s === 'benar' ||
    s === 'salah' ||
    s.includes('benar') ||
    s.includes('salah') ||
    s.includes('true') ||
    s.includes('false')
  ) {
    return 'true_false';
  }

  // Matching / Menjodohkan
  if (
    s.includes('jodoh') ||
    s.includes('match') ||
    s.includes('pasang') ||
    s.includes('cocok')
  ) {
    return 'matching';
  }

  // Fill in blank / Isian
  if (
    s.includes('isian') ||
    s.includes('singkat') ||
    s.includes('fill') ||
    s.includes('short') ||
    s.includes('uraian') ||
    s.includes('essay') ||
    s.includes('melengkapi')
  ) {
    return 'fill_blank';
  }

  // Multiple Choice / Pilihan Ganda
  if (
    s.includes('pilgan') ||
    s.includes('pg') ||
    s.includes('ganda') ||
    s.includes('choice') ||
    s.includes('pilihan')
  ) {
    return 'multiple_choice';
  }

  return null;
}

/**
 * Parse Excel (.xlsx, .xls) or CSV file
 * Supports multi-sheet workbooks and dynamic header recognition across sheets.
 */
export async function parseExcelOrCsvFile(file: File): Promise<ParsedFileResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  
  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('File spreadsheet tidak memiliki sheet yang dapat dibaca.');
  }

  const baseTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
  const questions: Question[] = [];

  const headerKeywords = [
    'soal',
    'pertanyaan',
    'pernyataan',
    'tanya',
    'question',
    'tipe',
    'jenis',
    'bentuk',
    'format',
    'pilihan',
    'opsi',
    'kunci',
    'jawaban',
    'nomor',
    'no',
  ];

  // Process all sheets in workbook (combine questions from multiple sheets if present)
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const rawRows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    if (!rawRows || rawRows.length === 0) continue;

    // Detect if sheet name itself indicates question type (e.g., "Pilihan Ganda", "Benar-Salah", "Isian")
    const sheetTypeHint = classifyTypeString(sheetName);

    // 1. Locate header row dynamically (within the first 15 rows)
    let headerRowIdx = 0;
    let maxHeaderMatches = 0;

    for (let r = 0; r < Math.min(15, rawRows.length); r++) {
      const row = rawRows[r] || [];
      let matches = 0;
      for (const cell of row) {
        const cStr = cleanStr(cell).toLowerCase();
        if (headerKeywords.some((kw) => cStr.includes(kw))) {
          matches++;
        }
      }
      if (matches > maxHeaderMatches) {
        maxHeaderMatches = matches;
        headerRowIdx = r;
      }
    }

    const headerRow = (rawRows[headerRowIdx] || []).map((c: any) => cleanStr(c));
    const dataRows: any[] = [];

    for (let r = headerRowIdx + 1; r < rawRows.length; r++) {
      const rowArr = rawRows[r];
      if (!rowArr || rowArr.length === 0) continue;
      const rowObj: Record<string, string> = {};
      let hasAnyData = false;

      headerRow.forEach((colName, cIdx) => {
        const val = cleanStr(rowArr[cIdx]);
        if (val) hasAnyData = true;
        const keyName = colName || `Col_${cIdx}`;
        rowObj[keyName] = val;
      });

      if (hasAnyData) {
        dataRows.push(rowObj);
      }
    }

    let activeSectionType: QuestionType | null = sheetTypeHint;

    dataRows.forEach((row, rowIndex) => {
      // Safe column getter: avoids accidental substring matching for short keys like 'a', 'b'
      const getVal = (patterns: string[]): string => {
        const keys = Object.keys(row);

        // 1. Exact match (case insensitive)
        for (const pattern of patterns) {
          const pLower = pattern.toLowerCase().trim();
          const found = keys.find((k) => k.toLowerCase().trim() === pLower);
          if (found && cleanStr(row[found])) return cleanStr(row[found]);
        }

        // 2. Normalized match (without spaces or symbols)
        for (const pattern of patterns) {
          const pNorm = normKey(pattern);
          const found = keys.find((k) => normKey(k) === pNorm);
          if (found && cleanStr(row[found])) return cleanStr(row[found]);
        }

        // 3. Substring match ONLY for longer descriptive patterns (len >= 3)
        // Strictly prevents single letter 'a' or 'b' from matching 'Pertanyaan' or 'Jawaban'!
        for (const pattern of patterns) {
          if (pattern.length < 3) continue;
          const pNorm = normKey(pattern);
          const found = keys.find((k) => {
            const kNorm = normKey(k);
            return kNorm.length >= 3 && kNorm.includes(pNorm);
          });
          if (found && cleanStr(row[found])) return cleanStr(row[found]);
        }

        return '';
      };

      // Check if row is a section divider row (e.g. single cell: "BAGIAN I: PILIHAN GANDA")
      const valuesInRow = Object.values(row).filter((v) => cleanStr(v).length > 0);
      if (valuesInRow.length === 1) {
        const singleText = String(valuesInRow[0] || '');
        const sectionType = classifyTypeString(singleText);
        if (sectionType) {
          activeSectionType = sectionType;
          return; // Skip section title row
        }
      }

      let questionText = getVal([
        'pertanyaan',
        'soal',
        'pernyataan',
        'soal pertanyaan',
        'question',
        'tanya',
        'isi soal',
        'teks soal',
        'kalimat',
        'deskripsi',
        'item',
        'materi',
        'soal no',
        'teks',
      ]);

      // If questionText empty, look for longest text cell in row
      if (!questionText) {
        const keys = Object.keys(row);
        let longestVal = '';
        for (const k of keys) {
          const v = cleanStr(row[k]);
          if (v.length > longestVal.length && isNaN(Number(v))) {
            longestVal = v;
          }
        }
        if (longestVal.length >= 8) {
          questionText = longestVal;
        }
      }

      if (!questionText) return;

      const rawType = getVal([
        'tipe soal',
        'jenis soal',
        'bentuk soal',
        'tipe',
        'jenis',
        'type',
        'format',
        'model soal',
        'kategori soal',
      ]);

      const optA = getVal([
        'pilihan a',
        'opsi a',
        'jawaban a',
        'option a',
        'a',
        'opsi 1',
        'pilihan 1',
        '(a)',
        '[a]',
        'a.',
        'a)',
      ]);
      const optB = getVal([
        'pilihan b',
        'opsi b',
        'jawaban b',
        'option b',
        'b',
        'opsi 2',
        'pilihan 2',
        '(b)',
        '[b]',
        'b.',
        'b)',
      ]);
      const optC = getVal([
        'pilihan c',
        'opsi c',
        'jawaban c',
        'option c',
        'c',
        'opsi 3',
        'pilihan 3',
        '(c)',
        '[c]',
        'c.',
        'c)',
      ]);
      const optD = getVal([
        'pilihan d',
        'opsi d',
        'jawaban d',
        'option d',
        'd',
        'opsi 4',
        'pilihan 4',
        '(d)',
        '[d]',
        'd.',
        'd)',
      ]);
      const optE = getVal([
        'pilihan e',
        'opsi e',
        'jawaban e',
        'option e',
        'e',
        'opsi 5',
        'pilihan 5',
        '(e)',
        '[e]',
        'e.',
        'e)',
      ]);

      const rawKey = getVal([
        'kunci jawaban',
        'kunci',
        'jawaban benar',
        'jawaban',
        'answer',
        'key',
        'benar',
        'kunci_jawaban',
        'kunci/jawaban',
      ]);
      const explanation =
        getVal(['pembahasan', 'penjelasan', 'explanation', 'alasan']) ||
        'Pembahasan materi konsep pembelajaran.';
      const hint =
        getVal(['petunjuk', 'hint', 'clue', 'tips']) || 'Perhatikan kata kunci pada pertanyaan.';

      // Determine Question Type
      let type: QuestionType = 'multiple_choice';

      const explicitType = classifyTypeString(rawType);
      if (explicitType) {
        type = explicitType;
      } else if (activeSectionType) {
        type = activeSectionType;
      } else {
        // Auto-detect based on options and key content
        const keyLow = rawKey.toLowerCase().trim();
        const aLow = optA.toLowerCase().trim();
        const bLow = optB.toLowerCase().trim();

        if (
          (aLow === 'benar' && bLow === 'salah') ||
          (aLow === 'salah' && bLow === 'benar') ||
          (aLow === 'true' && bLow === 'false') ||
          (['benar', 'salah', 'true', 'false', 'bs', 'b/s'].includes(keyLow) && !optC && !optD)
        ) {
          type = 'true_false';
        } else if (
          rawKey.includes('=') ||
          rawKey.includes('->') ||
          rawKey.includes('↔') ||
          rawKey.includes(';') ||
          questionText.toLowerCase().includes('jodohkan') ||
          questionText.toLowerCase().includes('pasangkan')
        ) {
          type = 'matching';
        } else if (!optA && !optB && rawKey) {
          type = 'fill_blank';
        } else {
          type = 'multiple_choice';
        }
      }

      // Check if key or text indicates complex multiple choice (multi-select)
      const keyLow = rawKey.toLowerCase().trim();
      const isMultiKey =
        keyLow.includes(',') ||
        keyLow.includes('dan') ||
        keyLow.includes('&') ||
        keyLow.includes(';') ||
        (rawKey.toUpperCase().match(/[A-D]/g) || []).length > 1;

      if (
        type === 'complex_multiple_choice' ||
        (type === 'multiple_choice' &&
          (isMultiKey ||
            questionText.toLowerCase().includes('kompleks') ||
            questionText.toLowerCase().includes('lebih dari satu') ||
            questionText.toLowerCase().includes('pilihlah 2') ||
            questionText.toLowerCase().includes('centang')))
      ) {
        type = 'complex_multiple_choice';
      }

      let options: string[] | undefined = undefined;
      let correctIndex = 0;
      let correctIndices: number[] | undefined = undefined;
      let isTrue = true;
      let correctAnswer = rawKey || optA || 'Benar';
      let acceptableAnswers: string[] | undefined = undefined;
      let matchingPairs: MatchingPair[] | undefined = undefined;

      if (type === 'complex_multiple_choice') {
        const opts = [optA, optB, optC, optD, optE].filter(Boolean);
        while (opts.length < 4) {
          opts.push(`Pilihan ${String.fromCharCode(65 + opts.length)}`);
        }
        options = opts.slice(0, 5);

        const letters = rawKey.toUpperCase().match(/[A-E]/g) || [];
        if (letters.length > 0) {
          correctIndices = Array.from(
            new Set(letters.map((l) => l.charCodeAt(0) - 65).filter((i) => i < options!.length))
          );
        } else {
          correctIndices = [0, 1];
        }
        correctIndex = correctIndices[0] || 0;
        correctAnswer = correctIndices.map((i) => options![i] || `Pilihan ${String.fromCharCode(65 + i)}`).join(', ');
      } else if (type === 'multiple_choice') {
        const opts = [optA, optB, optC, optD, optE].filter(Boolean);
        while (opts.length < 4) {
          opts.push(`Pilihan ${String.fromCharCode(65 + opts.length)}`);
        }
        options = opts.slice(0, 5);

        const keyTrimmed = rawKey.trim();
        const keyTokenMatch = keyTrimmed.match(/^(?:opsi|pilihan|jawaban|kunci)?\s*[\(\[]?\s*([A-E])\s*[\)\.\]]?$/i);
        const keyNumMatch = keyTrimmed.match(/^([0-4])$/);

        if (keyTokenMatch) {
          const idx = keyTokenMatch[1].toUpperCase().charCodeAt(0) - 65;
          correctIndex = idx < options.length ? idx : 0;
        } else if (keyNumMatch) {
          const idx = Number(keyNumMatch[1]);
          correctIndex = idx < options.length ? idx : 0;
        } else {
          const exactIdx = options.findIndex(
            (o) => o.toLowerCase().trim() === keyTrimmed.toLowerCase()
          );
          if (exactIdx >= 0) {
            correctIndex = exactIdx;
          } else {
            const leadingLetterMatch = keyTrimmed.match(/^([A-E])[\.\)]\s+/i);
            if (leadingLetterMatch) {
              const idx = leadingLetterMatch[1].toUpperCase().charCodeAt(0) - 65;
              correctIndex = idx < options.length ? idx : 0;
            } else {
              correctIndex = 0;
            }
          }
        }
        correctAnswer = options[correctIndex] || options[0];
      } else if (type === 'true_false') {
        options = ['Benar', 'Salah'];
        const keyLower = rawKey.toLowerCase().trim();
        if (keyLower === 'a' && optA.toLowerCase().includes('benar')) isTrue = true;
        else if (keyLower === 'b' && optB.toLowerCase().includes('salah')) isTrue = false;
        else if (keyLower === 'salah' || keyLower === 'false' || keyLower === 's' || keyLower === '0') isTrue = false;
        else isTrue = true;
        correctAnswer = isTrue ? 'Benar' : 'Salah';
      } else if (type === 'fill_blank') {
        correctAnswer = rawKey || 'Jawaban Tepat';
        acceptableAnswers = [correctAnswer, correctAnswer.toLowerCase()];
      } else if (type === 'matching') {
        const rawPairStr = rawKey || questionText;
        const pairTokens = rawPairStr.split(/[;\n]/).map((t) => t.trim()).filter(Boolean);
        const parsedPairs: MatchingPair[] = [];

        pairTokens.forEach((tok, pIdx) => {
          const parts = tok.split(/[=->↔:]+/);
          if (parts.length >= 2 && parts[0].trim() && parts[1].trim()) {
            parsedPairs.push({
              id: `pair-${questions.length}-${pIdx}`,
              left: parts[0].trim().replace(/^\d+[\.\)]\s*/, ''),
              right: parts[1].trim(),
            });
          }
        });

        if (parsedPairs.length >= 2) {
          matchingPairs = parsedPairs;
          correctAnswer = matchingPairs.map((p) => `${p.left} ↔ ${p.right}`).join(', ');
        } else {
          matchingPairs = [
            { id: `p1-${questions.length}`, left: 'Konsep A', right: 'Definisi A' },
            { id: `p2-${questions.length}`, left: 'Konsep B', right: 'Definisi B' },
          ];
          correctAnswer = 'Konsep A ↔ Definisi A, Konsep B ↔ Definisi B';
        }
      }

      questions.push({
        id: `imported-q-${Date.now()}-${questions.length + 1}`,
        type,
        question: questionText,
        options,
        correctIndex,
        correctIndices,
        isTrue,
        correctAnswer,
        acceptableAnswers,
        matchingPairs,
        explanation,
        hint,
        anagramWord: 'KUIS',
      });
    });
  }

  if (questions.length === 0) {
    throw new Error('Tidak ditemukan baris data soal yang valid pada file spreadsheet ini.');
  }

  const typeBreakdown = {
    multiple_choice: questions.filter((q) => q.type === 'multiple_choice').length,
    complex_multiple_choice: questions.filter((q) => q.type === 'complex_multiple_choice').length,
    true_false: questions.filter((q) => q.type === 'true_false').length,
    fill_blank: questions.filter((q) => q.type === 'fill_blank').length,
    matching: questions.filter((q) => q.type === 'matching').length,
  };

  return {
    title: `Paket Soal: ${baseTitle}`,
    description: `Paket ${questions.length} butir soal • Sumber: EduZone Gamification Mode`,
    category: 'Pengetahuan Umum',
    grade: 'SMP',
    targetClass: 'Kelas 7 SMP',
    difficulty: 'Sedang',
    questions,
    sourceFileName: file.name,
    detectedCount: questions.length,
    typeBreakdown,
  };
}

/**
 * Intelligent regex-based text parser for Indonesian question formats.
 * Works seamlessly with Word (.docx), PDF text, or any pasted document text.
 * Strictly guarantees EACH question is separated into an individual,
 * independently editable question card by its specific type.
 */
export function parseQuestionsFromRawText(
  rawText: string,
  fileName = 'Dokumen'
): ParsedFileResult {
  const baseTitle = fileName.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');

  // 1. Normalize line endings and whitespace characters
  let text = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u00A0/g, ' ') // Non-breaking spaces
    .replace(/[\u200B-\u200D\uFEFF]/g, '') // Zero-width spaces
    .replace(/[–—]/g, '-') // Em-dashes to standard hyphen
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");

  // 2. Extract separate bottom answer key table if present at the end of the document
  // e.g., "\nKUNCI JAWABAN:\n1. A, 2. B, 3. Benar"
  const bottomKeyMap = new Map<number, string>();
  const bottomKeyHeaderMatch = text.match(
    /(?:^|\n)[ \t]*(?:KUNCI\s+JAWABAN|KUNCI\s+SOAL|ANSWER\s+KEYS?|KUNCI\s+DAN\s+PEMBAHASAN)[ \t]*(?:[:\-][ \t]*)?(?:\n|$)([\s\S]+)$/i
  );

  if (bottomKeyHeaderMatch) {
    const bottomKeySection = bottomKeyHeaderMatch[1];
    const looksLikeInlineQuestions =
      /\n[ \t]*[A-E][\.\)][ \t]+/.test(bottomKeySection) ||
      /\n[ \t]*(?:Kunci(?:\s*Jawaban)?|Jawaban(?:\s*Benar)?|Pembahasan)[ \t]*[:=]/i.test(bottomKeySection);

    if (!looksLikeInlineQuestions) {
      const keyPairRegex =
        /(?:(?:No\.?|Nomor)?\s*(\d{1,3})[\.\:\)]\s*([^\n;]+?))(?=(?:[ \t]*,?[ \t]*(?:No\.?|Nomor)?\s*\d{1,3}[\.\:\)]\s|[;\n]|$))/gi;
      const parsedPairs: { num: number; val: string }[] = [];
      let km: RegExpExecArray | null;
      while ((km = keyPairRegex.exec(bottomKeySection)) !== null) {
        const qNum = parseInt(km[1], 10);
        const qKeyVal = km[2].replace(/,\s*$/, '').trim();
        if (!isNaN(qNum) && qKeyVal) {
          parsedPairs.push({ num: qNum, val: qKeyVal });
        }
      }
      if (parsedPairs.length > 0) {
        parsedPairs.forEach((p) => bottomKeyMap.set(p.num, p.val));
        text = text.slice(0, bottomKeyHeaderMatch.index);
      }
    }
  }

  // 3. Ensure explicit section headers have clear preceding newlines
  text = text.replace(
    /([^\n\r])[ \t]+(?=(?:BAGIAN|ROMAWI|PART)\s+(?:[IVX]+|[A-D]|\d+)[\.\:\-\s]+)/gi,
    '$1\n\n'
  );

  // 4. Ensure explicit question labels have clear preceding newlines without breaking inline (1) (2) lists or years/ratios
  text = text.replace(
    /([^\n\r])[ \t]+(?=(?:(?:Soal|Pertanyaan|Nomor|Butir)\s+(?:ke-?\d+|\d+)[\.\:\)]?|No\.?\s*\d{1,3}[\.\:\)])\s+[^\n\r])/gi,
    '$1\n'
  );

  // 5. Ensure inline/2-column options A-E (uppercase, plus unambiguous lowercase paren/bracket or multi-space dot markers) have clear preceding newlines.
  // Preserves Indonesian abbreviations like "a.l.", "s.d.", "d.a." and prose like "Vitamin A".
  const NON_OPTION_PREFIX_RE =
    /(?:Vitamin|Huruf|Golongan|Kelas|Blok|Tipe|Bagian|Poin|Opsi|Pilihan|Ruang|Kelompok|Grup|Tabel|Gambar|Lampiran|Seksi|Bab|Subbab|Halaman)\s*$/i;
  const LOWER_ABBREV_PREFIX_RE = /(?:^|[\s(])[a-z]\.\s*$/i;

  const isLineStartingWithOption = (lineStr: string): boolean =>
    /^[ \t]*\*?(?:[A-Ea-e][\.\)]|\([A-Ea-e]\)|\[[A-Ea-e]\])[ \t]+/.test(lineStr);

  // Split line-by-line so we know whether the line itself starts with an option marker (safer for trailing commas & sequential lowercase options).
  text = text
    .split('\n')
    .map((rawLine) => {
      const lineStartsOpt = isLineStartingWithOption(rawLine);

      // 5a. Uppercase A-E (., ), [], ()) and lowercase unambiguous a-e (), [], ())
      let updated = rawLine.replace(
        /([^\n\r])[ \t]+(?=(?:\*?[A-E][\.\)]|\*?[a-e]\)|\*?\[[A-Ea-e]\]|\*?\([A-Ea-e]\))[ \t]+[^\n\r])/g,
        (match, prevChar, offset, full) => {
          const before = full.slice(Math.max(0, offset - 35), offset + 1);
          const rest = full.slice(offset + match.length);
          if (NON_OPTION_PREFIX_RE.test(before)) return match;
          // Guard against "s. d. " / "a. n. "
          if (LOWER_ABBREV_PREFIX_RE.test(before)) return match;
          // Avoid splitting standalone math/list phrases like "(a) dan (b)" or "antara (a)"
          if (
            /^\([a-e]\)[ \t]+(?:dan|atau|serta)\b/i.test(rest) ||
            (/(?:^|\s)(?:dan|atau|serta|antara|maupun|hingga|sampai|dengan|dari|ke|pada|untuk)$/i.test(before) &&
              /^\([a-e]\)/i.test(rest))
          ) {
            return match;
          }
          // When splitting inside an option line on a comma delimiter (e.g. "struktur, b) Untuk..."), trim the separator comma
          if (lineStartsOpt && prevChar === ',') {
            return '\n';
          }
          return `${prevChar}\n`;
        }
      );

      // 5b. Comma-adjacent inline lowercase/uppercase paren/bracket options without space (e.g. "struktur,b) Untuk...")
      updated = updated.replace(
        /([,;])[ \t]*(?=(?:\*?[a-e]\)|\*?\[[A-Ea-e]\]|\*?\([A-Ea-e]\))[ \t]+[^\n\r])/g,
        (match, prevChar, offset, full) => {
          const before = full.slice(Math.max(0, offset - 35), offset + 1);
          if (NON_OPTION_PREFIX_RE.test(before)) return match;
          if (lineStartsOpt && prevChar === ',') {
            return '\n';
          }
          return `${prevChar}\n`;
        }
      );

      // 5c. Lowercase dot options (a. ...   b. ...) separated by tabs or 2+ spaces (typical Word/PDF 2-column extraction)
      updated = updated
        .split('\n')
        .map((subLine) =>
          subLine.replace(
            /([^\n\r])(?:[ \t]{2,}|\t+)(?=\*?[a-e]\.[ \t]+(?!\w\.)[^\n\r])/g,
            (match, prevChar, offset, full) => {
              const before = full.slice(Math.max(0, offset - 35), offset + 1);
              if (NON_OPTION_PREFIX_RE.test(before)) return match;
              if (LOWER_ABBREV_PREFIX_RE.test(before)) return match;
              if (lineStartsOpt && prevChar === ',') {
                return '\n';
              }
              return `${prevChar}\n`;
            }
          )
        )
        .join('\n');

      return updated;
    })
    .join('\n');

  // 6. Ensure explicit metadata keywords WITH colon/equals have newlines (do NOT break Indonesian sentences containing "jawaban", "kunci", "petunjuk", "penjelasan"!)
  text = text.replace(
    /([^\n\r])[ \t]+(?=(?:Kunci\s*Jawaban|Jawab(?:an)?\s*Benar|Kunci|Jawaban|Answer|Key|Jwb|Pembahasan|Penjelasan|Petunjuk|Hint)[ \t]*[:=][ \t]*)/gi,
    '$1\n'
  );

  const lines = text.split('\n');

  // Detect Section Headers strictly (avoid deleting real question lines that mention "benar atau salah", "pasangkan", "melengkapi", etc.)
  const isSectionHeader = (line: string): QuestionType | null => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length > 70) return null;

    // Never treat a numbered question or question ending with '?' as a section header
    if (/^\d{1,3}[\.\)]\s+/.test(trimmed)) return null;
    if (trimmed.endsWith('?') || /\.\.\.|…/.test(trimmed)) return null;

    const lower = trimmed.toLowerCase();

    // Reject full prose sentences
    if (
      /\b(adalah|merupakan|sebutkan|tentukan|perhatikan|bacalah|manakah|berikut\s+ini|di\s+atas|di\s+bawah|dengan\s+tepat|yang\s+benar|yang\s+tepat)\b/i.test(
        lower
      )
    ) {
      return null;
    }

    const stripped = trimmed
      .replace(/^(?:(?:bagian|romawi|part)\s+)?(?:[ivx]+|[a-e]|\d+)[\.\)\-\:\s]+/i, '')
      .replace(/[\:\-\s]+$/, '')
      .trim()
      .toLowerCase();

    if (
      /^(?:soal\s+)?(?:pilihan\s+ganda\s+kompleks|pg\s*kompleks|multiple\s*response|multi-select)(?:\s*\(.*\))?$/i.test(
        stripped
      )
    ) {
      return 'complex_multiple_choice';
    }

    if (
      /^(?:soal\s+)?(?:pilihan\s+ganda|pilgan|multiple\s*choice)(?:\s*\(.*\))?$/i.test(stripped)
    ) {
      return 'multiple_choice';
    }

    if (
      /^(?:soal\s+)?(?:benar\s*[\/\-]?\s*salah|true\s*[\/\-]?\s*false|benar\s+atau\s+salah|b\s*[\/\-]\s*s)(?:\s*\(.*\))?$/i.test(
        stripped
      )
    ) {
      return 'true_false';
    }

    if (
      /^(?:soal\s+)?(?:isian\s*singkat|isian|fill\s*in(?:\s+the\s+blanks?)?|jawaban\s*singkat|uraian\s*singkat)(?:\s*\(.*\))?$/i.test(
        stripped
      )
    ) {
      return 'fill_blank';
    }

    if (/^(?:soal\s+)?(?:menjodohkan|jodohkan|matching)(?:\s*\(.*\))?$/i.test(stripped)) {
      return 'matching';
    }

    return null;
  };

  // Detect Question Start Lines strictly (prevent "10.000", "1.500", "07:30", "12-5" from creating fake questions!)
  const isQuestionStart = (line: string): boolean => {
    const trimmed = line.trim();
    if (!trimmed) return false;

    // Require whitespace after delimiter (e.g. "1. Soal", "1) Soal", "1: Soal", "1 - Soal")
    if (/^\d{1,3}[\.\)\:]\s+\S/.test(trimmed)) return true;
    if (/^\d{1,3}\s+[-]\s+\S/.test(trimmed)) return true;
    if (/^\(\d{1,3}\)\s+\S/.test(trimmed)) return true;
    if (/^\[\d{1,3}\]\s+\S/.test(trimmed)) return true;

    // e.g. "No. 1 ", "Nomor 1:", "Soal 1.", "Pertanyaan 1:", "Butir 1:"
    if (/^(?:Soal|Pertanyaan|No\.?|Nomor|Butir)\s*(?:ke-?\d+|\d+)\s*[\.\:\)]?\s+/i.test(trimmed)) {
      return true;
    }

    // e.g. "Q1: ", "Q.1 "
    if (/^q\s*\.?\s*\d{1,3}[\.\:\)]\s+\S/i.test(trimmed)) return true;

    return false;
  };

  // Filter out top document banners and general instructions before question 1
  const isDocumentMetadata = (line: string): boolean => {
    const l = line.toLowerCase().trim();
    return (
      l.includes('kementerian') ||
      l.includes('dinas pendidikan') ||
      l.includes('penilaian akhir') ||
      l.includes('ujian akhir') ||
      l.includes('ulangan harian') ||
      l.includes('tahun ajaran') ||
      l.includes('semester') ||
      l.includes('mata pelajaran') ||
      l.includes('nama siswa') ||
      l.includes('kelas /') ||
      l.includes('petunjuk umum') ||
      l.includes('petunjuk khusus') ||
      l.includes('waktu :') ||
      l.includes('hari / tanggal') ||
      l.startsWith('nama:')
    );
  };

  interface RawQuestionBlock {
    questionNumber?: number;
    sectionType: QuestionType | null;
    rawLines: string[];
  }

  const questionBlocks: RawQuestionBlock[] = [];
  let currentBlockLines: string[] = [];
  let currentSectionType: QuestionType | null = null;
  let hasFoundFirstQuestion = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Check if this line is a Section Header
    const sectionType = isSectionHeader(trimmed);
    if (sectionType) {
      if (currentBlockLines.length > 0) {
        questionBlocks.push({
          sectionType: currentSectionType,
          rawLines: currentBlockLines,
        });
        currentBlockLines = [];
      }
      currentSectionType = sectionType;
      continue;
    }

    // Check question start BEFORE metadata check so Question #1 is never skipped
    if (isQuestionStart(trimmed)) {
      hasFoundFirstQuestion = true;
      if (currentBlockLines.length > 0) {
        questionBlocks.push({
          sectionType: currentSectionType,
          rawLines: currentBlockLines,
        });
      }
      currentBlockLines = [trimmed];
    } else if (!hasFoundFirstQuestion && isDocumentMetadata(trimmed)) {
      continue;
    } else {
      if (hasFoundFirstQuestion && currentBlockLines.length > 0) {
        currentBlockLines.push(trimmed);
      }
    }
  }

  if (currentBlockLines.length > 0) {
    questionBlocks.push({
      sectionType: currentSectionType,
      rawLines: currentBlockLines,
    });
  }

  // Fallback: If no numbered question blocks found, split by double newlines
  if (questionBlocks.length === 0) {
    const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 15);
    paragraphs.forEach((p) => {
      const pLines = p.split('\n').map((l) => l.trim()).filter(Boolean);
      if (pLines.length > 0 && !isDocumentMetadata(pLines[0])) {
        questionBlocks.push({
          sectionType: currentSectionType,
          rawLines: pLines,
        });
      }
    });
  }

  const questions: Question[] = [];

  questionBlocks.forEach((block, index) => {
    const blockLines = block.rawLines;
    if (blockLines.length === 0) return;

    let questionText = '';
    const rawOptions: { letter: string; text: string; isMarkedCorrect?: boolean }[] = [];
    let detectedKey = '';
    let explanation = '';
    let hint = '';
    let lastField: 'question' | 'option' | 'key' | 'explanation' | 'hint' | null = null;

    // Extract question number from first line if available
    let questionNumber = index + 1;
    const numMatch = blockLines[0].match(/^(?:(?:Soal|No\.?|Nomor|Pertanyaan|Butir)?\s*(\d{1,3}))[\.\:\)]/i);
    if (numMatch) {
      const parsedNum = parseInt(numMatch[1], 10);
      if (!isNaN(parsedNum)) questionNumber = parsedNum;
    }

    for (const line of blockLines) {
      // 1. Answer Key Line (require ':' or '=' so normal prose sentences containing "jawaban"/"kunci" are NEVER truncated!)
      const keyMatch = line.match(
        /^(?:Kunci\s*Jawaban|Jawab(?:an)?\s*Benar|Kunci|Jawaban|Answer|Key|Jwb)[ \t]*[:=][ \t]*(.+)$/i
      );
      if (keyMatch) {
        detectedKey = keyMatch[1].trim();
        lastField = 'key';
        continue;
      }

      // 2. Explanation Line
      const expMatch = line.match(/^(?:Pembahasan|Penjelasan|Explanation|Catatan)[ \t]*[:=][ \t]*(.+)$/i);
      if (expMatch) {
        explanation = expMatch[1].trim();
        lastField = 'explanation';
        continue;
      }

      // 3. Hint Line
      const hintMatch = line.match(/^(?:Petunjuk|Hint|Tips|Clue)[ \t]*[:=][ \t]*(.+)$/i);
      if (hintMatch) {
        hint = hintMatch[1].trim();
        lastField = 'hint';
        continue;
      }

      // Helper to clean individual option text & detect inline answer marker
      const parseOptionSegment = (rawMarkerStar: string, rawText: string) => {
        const cleanedRaw = rawText.trim();
        const isMarked =
          rawMarkerStar === '*' || cleanedRaw.endsWith('*') || /\(benar\)$/i.test(cleanedRaw);
        const text = cleanedRaw
          .replace(/\*$/, '')
          .replace(/\(benar\)$/i, '')
          .trim();
        return { text, isMarked };
      };

      // 4a. Check inline multiple options on the same line FIRST
      // Supports uppercase A-E (., ), :, [], ()), lowercase unambiguous a-e (), [], ()), and multi-space/sequential lowercase dot a-e.
      const inlineOptRegex = new RegExp(
        '(?:^|\\s)(\\*?)[ \\t]*(?:([A-E])[\\.\\)\\:]|([a-e])[\\)\\:]|\\[([A-Ea-e])\\]|\\(([A-Ea-e])\\)|([a-e])\\.(?=\\s+(?!\\w\\.)))[ \\t]+([^\\n\\r]+?)(?=(?:[ \\t]+\\*?[ \\t]*(?:[A-E][\\.\\)\\:]|[a-e][\\)\\:]|\\[[A-Ea-e]\\]|\\([A-Ea-e]\\)|[a-e]\\.(?=\\s+(?!\\w\\.)))[ \\t]+|[ \\t]+(?:Kunci|Jawaban|Pembahasan|Petunjuk)[ \\t]*[:=]|$))',
        'g'
      );
      const matches: RegExpExecArray[] = [];
      let m: RegExpExecArray | null;
      while ((m = inlineOptRegex.exec(line)) !== null) {
        const mIdx = m.index ?? 0;
        const beforeMatch = line.slice(Math.max(0, mIdx - 35), mIdx + 1);
        if (NON_OPTION_PREFIX_RE.test(beforeMatch)) continue;
        if (LOWER_ABBREV_PREFIX_RE.test(beforeMatch)) continue;
        if (
          m[5] &&
          /[a-e]/.test(m[5]) &&
          (/^(?:dan|atau|serta)\b/i.test(m[7].trim()) ||
            /(?:^|\s)(?:dan|atau|serta|antara|maupun|hingga|sampai|dengan|dari|ke|pada|untuk)\s*$/i.test(beforeMatch))
        ) {
          continue;
        }
        matches.push(m);
      }

      if (matches.length >= 2) {
        // Verify lowercase dot-only matches actually advance sequentially so prose isn't falsely split
        const extractedLetters = matches.map((item) =>
          (item[2] || item[3] || item[4] || item[5] || item[6]).toUpperCase()
        );
        const hasSequentialLetters = extractedLetters.every((l, idx) =>
          idx === 0 ? true : l.charCodeAt(0) > extractedLetters[idx - 1].charCodeAt(0)
        );
        const usesOnlyLowercaseDot = matches.every((item) => Boolean(item[6]));

        if (!usesOnlyLowercaseDot || hasSequentialLetters) {
          // Preserve any question text appearing before the first inline option marker
          const firstIdx = matches[0].index ?? 0;
          const prefix = line.slice(0, firstIdx).trim();
          if (prefix && !questionText) {
            questionText = prefix
              .replace(
                /^(?:(?:Soal|Pertanyaan|No\.?|Nomor|Butir)\s*(?:ke-?\d+|\d+)\s*[\.\:\)]?\s*|^\d{1,3}[\.\)\:]\s+|^\d{1,3}\s+[-]\s+|^\(\d{1,3}\)\s+|^\[\d{1,3}\]\s+)/i,
                ''
              )
              .trim();
          }
          matches.forEach((item, idx) => {
            const letter = extractedLetters[idx];
            const rawSegment =
              idx < matches.length - 1 ? item[7].replace(/,\s*$/, '') : item[7];
            const { text: optText, isMarked } = parseOptionSegment(item[1], rawSegment);
            rawOptions.push({ letter, text: optText, isMarkedCorrect: isMarked });
          });
          lastField = 'option';
          continue;
        }
      }

      // 4b. Single option line: e.g. "A. Opsi", "a) Opsi", "*C. Opsi", "(A) Opsi", "[A] Opsi"
      const singleOptMatch = line.match(
        /^(\*?)[ \t]*(?:([A-Ea-e])[\.\)\:]|\[([A-Ea-e])\]|\(([A-Ea-e])\))[ \t]+(.+)$/
      );
      if (singleOptMatch) {
        const rawLetter = singleOptMatch[2] || singleOptMatch[3] || singleOptMatch[4] || '';
        const letter = rawLetter.toUpperCase();
        // Avoid treating lowercase "a. ..." continuation inside a question when no uppercase A exists unless line really starts with A/a
        const isPlausibleOption =
          rawOptions.length > 0 || letter === 'A' || /[A-E]/.test(rawLetter);

        if (isPlausibleOption) {
          // Safeguard: split any remaining sequential inline option marker still embedded inside singleOptMatch[5]
          // (e.g. "Penting untuk memahami tujuan, struktur, b) Untuk mengetahui cara..." or "a. satu b. dua")
          const segText = singleOptMatch[5];
          const embeddedSplitRe =
            /(?:([,;])[ \t]*|[ \t]+)(\*?)(?:([A-E])[\.\)\:]|([a-e])[\)\:]|\[([A-Ea-e])\]|\(([A-Ea-e])\)|([a-e])\.(?=\s+(?!\w\.)))[ \t]+/g;
          const splitPoints: {
            index: number;
            end: number;
            letter: string;
            star: string;
            isCommaSep: boolean;
          }[] = [];
          let expectedMinCode = letter.charCodeAt(0) + 1;
          let sm: RegExpExecArray | null;
          while ((sm = embeddedSplitRe.exec(segText)) !== null) {
            const candidateLetter = (
              sm[3] || sm[4] || sm[5] || sm[6] || sm[7]
            ).toUpperCase();
            const candCode = candidateLetter.charCodeAt(0);
            const beforeSeg = segText.slice(Math.max(0, sm.index - 35), sm.index + 1);
            if (NON_OPTION_PREFIX_RE.test(beforeSeg)) continue;
            if (LOWER_ABBREV_PREFIX_RE.test(beforeSeg)) continue;
            // Strictly advancing option letter (e.g. A -> B -> C -> D -> E)
            if (candCode >= expectedMinCode && candCode <= Math.min(69, expectedMinCode + 1)) {
              splitPoints.push({
                index: sm.index,
                end: sm.index + sm[0].length,
                letter: candidateLetter,
                star: sm[2] || '',
                isCommaSep: sm[1] === ',',
              });
              expectedMinCode = candCode + 1;
            }
          }

          if (splitPoints.length > 0) {
            let cursor = 0;
            let curLetter = letter;
            let curStar = singleOptMatch[1];
            for (const sp of splitPoints) {
              const rawChunk = segText.slice(cursor, sp.index);
              const cleanedChunk = sp.isCommaSep ? rawChunk.replace(/,\s*$/, '') : rawChunk;
              const { text: partText, isMarked: partMarked } = parseOptionSegment(
                curStar,
                cleanedChunk
              );
              rawOptions.push({ letter: curLetter, text: partText, isMarkedCorrect: partMarked });
              curLetter = sp.letter;
              curStar = sp.star;
              cursor = sp.end;
            }
            const { text: tailText, isMarked: tailMarked } = parseOptionSegment(
              curStar,
              segText.slice(cursor)
            );
            rawOptions.push({ letter: curLetter, text: tailText, isMarkedCorrect: tailMarked });
          } else {
            const { text: optText, isMarked } = parseOptionSegment(
              singleOptMatch[1],
              segText
            );
            rawOptions.push({ letter, text: optText, isMarkedCorrect: isMarked });
          }
          lastField = 'option';
          continue;
        }
      }

      // 5. Accumulate Question Text or Multi-Line Continuation (NEVER drop wrapped option/explanation/hint lines!)
      if (!questionText) {
        const stripped = line
          .replace(
            /^(?:(?:Soal|Pertanyaan|No\.?|Nomor|Butir)\s*(?:ke-?\d+|\d+)\s*[\.\:\)]?\s*|^\d{1,3}[\.\)\:]\s+|^\d{1,3}\s+[-]\s+|^\(\d{1,3}\)\s+|^\[\d{1,3}\]\s+)/i,
            ''
          )
          .trim();
        questionText = stripped || line;
        lastField = 'question';
      } else if (lastField === 'option' && rawOptions.length > 0) {
        const lastOpt = rawOptions[rawOptions.length - 1];
        const cleanContinuation = line.replace(/\*$/, '').replace(/\(benar\)$/i, '').trim();
        if (/\*$/.test(line) || /\(benar\)$/i.test(line)) {
          lastOpt.isMarkedCorrect = true;
        }
        lastOpt.text = `${lastOpt.text} ${cleanContinuation}`.replace(/\s+/g, ' ').trim();
      } else if (lastField === 'explanation') {
        explanation = `${explanation} ${line}`.replace(/\s+/g, ' ').trim();
      } else if (lastField === 'hint') {
        hint = `${hint} ${line}`.replace(/\s+/g, ' ').trim();
      } else if (lastField === 'key') {
        // Ignore unexpected trailing junk only if clearly separate; otherwise skip
      } else {
        questionText += '\n' + line;
        lastField = 'question';
      }
    }

    if (!questionText || questionText.trim().length === 0) return;

    // Check if key is available from bottom answer key map
    if (!detectedKey && bottomKeyMap.has(questionNumber)) {
      detectedKey = bottomKeyMap.get(questionNumber)!;
    }

    // Determine Question Type
    let type: QuestionType = block.sectionType || 'multiple_choice';

    const textLower = questionText.toLowerCase();
    const keyLower = detectedKey.toLowerCase().trim();

    // Check options structure
    if (rawOptions.length >= 2) {
      const optTexts = rawOptions.map((o) => o.text.toLowerCase().trim());
      const hasBenar = optTexts.some((t) => t === 'benar' || t.startsWith('benar'));
      const hasSalah = optTexts.some((t) => t === 'salah' || t.startsWith('salah'));

      // Check if marked options or key has multiple answers (e.g. A, C)
      const isMultiMarked = rawOptions.filter((o) => o.isMarkedCorrect).length > 1;
      const isMultiKey =
        (keyLower.match(/[a-e]/gi) || []).length > 1 &&
        (keyLower.includes(',') || keyLower.includes('dan') || keyLower.includes('&') || keyLower.includes(';'));

      if (hasBenar && hasSalah && rawOptions.length <= 3) {
        type = 'true_false';
      } else if (
        block.sectionType === 'complex_multiple_choice' ||
        isMultiMarked ||
        isMultiKey ||
        textLower.includes('pilihan ganda kompleks') ||
        textLower.includes('pg kompleks') ||
        textLower.includes('lebih dari satu') ||
        textLower.includes('pilihlah 2') ||
        textLower.includes('pilihlah 3') ||
        textLower.includes('centang')
      ) {
        type = 'complex_multiple_choice';
      } else if (block.sectionType) {
        type = block.sectionType;
      } else {
        type = 'multiple_choice';
      }
    } else {
      // No options detected
      if (block.sectionType) {
        type = block.sectionType;
      } else if (
        ['benar', 'salah', 'true', 'false', 'b', 's'].includes(keyLower) ||
        textLower.includes('benar atau salah') ||
        textLower.includes('(benar/salah)') ||
        textLower.includes('[benar/salah]') ||
        textLower.includes('(b/s)') ||
        textLower.includes('[b/s]')
      ) {
        type = 'true_false';
      } else if (
        textLower.includes('jodohkan') ||
        textLower.includes('pasangkan') ||
        textLower.includes('cocokkan') ||
        detectedKey.includes('->') ||
        detectedKey.includes('↔') ||
        detectedKey.includes('=')
      ) {
        type = 'matching';
      } else {
        type = 'fill_blank';
      }
    }

    let options: string[] | undefined = undefined;
    let correctIndex = 0;
    let correctIndices: number[] | undefined = undefined;
    let isTrue = true;
    let correctAnswer = detectedKey || 'A';
    let acceptableAnswers: string[] | undefined = undefined;
    let matchingPairs: MatchingPair[] | undefined = undefined;

    if (type === 'complex_multiple_choice') {
      const sortedOpts = rawOptions.sort((a, b) => a.letter.localeCompare(b.letter));
      let finalOpts = sortedOpts.map((o) => o.text);

      if (finalOpts.length === 0) {
        finalOpts = ['Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D'];
      } else {
        while (finalOpts.length < 4) {
          finalOpts.push(`Pilihan ${String.fromCharCode(65 + finalOpts.length)}`);
        }
      }
      options = finalOpts.slice(0, 5);

      // Check marked options (*)
      const markedIndices = sortedOpts
        .map((o, idx) => (o.isMarkedCorrect ? idx : -1))
        .filter((idx) => idx >= 0 && idx < options!.length);

      if (markedIndices.length > 0) {
        correctIndices = markedIndices;
      } else {
        const letters = detectedKey.toUpperCase().match(/[A-E]/g) || [];
        if (letters.length > 0) {
          correctIndices = Array.from(
            new Set(letters.map((l) => l.charCodeAt(0) - 65).filter((i) => i < options!.length))
          );
        } else {
          correctIndices = [0, 1];
        }
      }
      correctIndex = correctIndices[0] || 0;
      correctAnswer = correctIndices.map((i) => options![i] || `Pilihan ${String.fromCharCode(65 + i)}`).join(', ');
    } else if (type === 'multiple_choice') {
      const sortedOpts = rawOptions.sort((a, b) => a.letter.localeCompare(b.letter));
      let finalOpts = sortedOpts.map((o) => o.text);

      if (finalOpts.length === 0) {
        finalOpts = ['Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D'];
      } else {
        while (finalOpts.length < 4) {
          finalOpts.push(`Pilihan ${String.fromCharCode(65 + finalOpts.length)}`);
        }
      }
      options = finalOpts.slice(0, 5);

      // Check marked option first (*)
      const markedIdx = sortedOpts.findIndex((o) => o.isMarkedCorrect);
      if (markedIdx >= 0) {
        correctIndex = markedIdx;
      } else {
        // Match explicit letter token (e.g. "B", "B.", "(B)", "Opsi B", "Jawaban B") — NOT arbitrary answer text starting with B/C/D!
        const trimmedKey = detectedKey.trim();
        const letterTokenMatch = trimmedKey.match(/^(?:opsi|pilihan|jawaban|kunci)?\s*[\(\[]?\s*([A-E])\s*[\)\.\]]?$/i);
        const numTokenMatch = trimmedKey.match(/^([0-4])$/);

        if (letterTokenMatch) {
          const idx = letterTokenMatch[1].toUpperCase().charCodeAt(0) - 65;
          correctIndex = idx < options.length ? idx : 0;
        } else if (numTokenMatch) {
          const idx = Number(numTokenMatch[1]);
          correctIndex = idx < options.length ? idx : 0;
        } else {
          // Check if key matches option text
          const found = options.findIndex(
            (o) => o.toLowerCase().trim() === trimmedKey.toLowerCase()
          );
          if (found >= 0) {
            correctIndex = found;
          } else {
            // Check leading option prefix like "B. Jawaban benar"
            const leadingMatch = trimmedKey.match(/^([A-E])[\.\)]\s+/i);
            if (leadingMatch) {
              const idx = leadingMatch[1].toUpperCase().charCodeAt(0) - 65;
              correctIndex = idx < options.length ? idx : 0;
            } else {
              correctIndex = 0;
            }
          }
        }
      }
      correctAnswer = options[correctIndex] || options[0];
    } else if (type === 'true_false') {
      options = ['Benar', 'Salah'];
      const keyLow = detectedKey.toLowerCase().trim();
      if (
        keyLow === 'salah' ||
        keyLow === 'false' ||
        keyLow === 's' ||
        keyLow === '0' ||
        (keyLow === 'b' && rawOptions[1]?.text.toLowerCase().includes('salah'))
      ) {
        isTrue = false;
      } else {
        isTrue = true;
      }
      correctAnswer = isTrue ? 'Benar' : 'Salah';
    } else if (type === 'matching') {
      const rawPairStr = detectedKey || questionText;
      const pairTokens = rawPairStr.split(/[;\n]/).map((t) => t.trim()).filter(Boolean);
      const parsedPairs: MatchingPair[] = [];

      pairTokens.forEach((tok, pIdx) => {
        const parts = tok.split(/[=->↔:]+/);
        if (parts.length >= 2 && parts[0].trim() && parts[1].trim()) {
          parsedPairs.push({
            id: `p-${index}-${pIdx}`,
            left: parts[0].trim().replace(/^\d+[\.\)]\s*/, ''),
            right: parts[1].trim(),
          });
        }
      });

      if (parsedPairs.length >= 2) {
        matchingPairs = parsedPairs;
      } else {
        matchingPairs = [
          { id: `p1-${index}`, left: 'Konsep A', right: 'Pasangan A' },
          { id: `p2-${index}`, left: 'Konsep B', right: 'Pasangan B' },
        ];
      }
      correctAnswer = matchingPairs.map((p) => `${p.left} ↔ ${p.right}`).join(', ');
    } else {
      // fill_blank
      correctAnswer = detectedKey || 'Jawaban Tepat';
      acceptableAnswers = [correctAnswer, correctAnswer.toLowerCase()];
    }

    // Clean question text ONLY of explicit metadata lines with ':' or '=' (never strip normal prose words!)
    questionText = questionText
      .replace(/\n?(?:Kunci\s*Jawaban|Jawab(?:an)?\s*Benar|Kunci|Jawaban|Answer|Key|Jwb)[ \t]*[:=][ \t]*.+$/gim, '')
      .replace(/\n?(?:Pembahasan|Penjelasan|Explanation|Petunjuk|Hint)[ \t]*[:=][ \t]*.+$/gim, '')
      .trim();

    questions.push({
      id: `imported-q-${index + 1}-${Date.now()}`,
      type,
      question: questionText,
      options,
      correctIndex,
      correctIndices,
      isTrue,
      correctAnswer,
      acceptableAnswers,
      matchingPairs,
      explanation: explanation || 'Pembahasan materi konsep pembelajaran.',
      hint: hint || 'Pahami kata kunci utama pada pertanyaan.',
      anagramWord: 'KUIS',
    });
  });

  const typeBreakdown = {
    multiple_choice: questions.filter((q) => q.type === 'multiple_choice').length,
    complex_multiple_choice: questions.filter((q) => q.type === 'complex_multiple_choice').length,
    true_false: questions.filter((q) => q.type === 'true_false').length,
    fill_blank: questions.filter((q) => q.type === 'fill_blank').length,
    matching: questions.filter((q) => q.type === 'matching').length,
  };

  return {
    title: `Paket Soal: ${baseTitle}`,
    description: `Paket ${questions.length} butir soal • Sumber: EduZone Gamification Mode`,
    category: 'Pengetahuan Umum',
    grade: 'SMP',
    targetClass: 'Kelas 7 SMP',
    difficulty: 'Sedang',
    questions,
    rawTextPreview: text.slice(0, 1500),
    sourceFileName: fileName,
    detectedCount: questions.length,
    typeBreakdown,
  };
}

/**
 * Parse Word (.docx) file using mammoth
 * Converts HTML blocks (<p>, <tr>, <td>, <li>) to structured line breaks to guarantee clean question separation.
 */
export async function parseWordDocxFile(file: File): Promise<ParsedFileResult> {
  const arrayBuffer = await file.arrayBuffer();

  let extractedText = '';

  try {
    const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
    const rawHtml = htmlResult.value || '';

    // Convert block elements and table cells to clean line breaks and spaces
    extractedText = rawHtml
      .replace(/<\/(td|th)>/gi, ' \t ')
      .replace(/<\/(tr|p|div|li|h[1-6])>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '') // strip remaining tags
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"');
  } catch {
    // Fallback to raw text extraction
    const rawResult = await mammoth.extractRawText({ arrayBuffer });
    extractedText = rawResult.value;
  }

  if (!extractedText || !extractedText.trim()) {
    throw new Error('Dokumen Word kosong atau tidak dapat diekstraksi teksnya.');
  }

  const parsed = parseQuestionsFromRawText(extractedText, file.name);
  if (parsed.questions.length === 0) {
    throw new Error(
      'Tidak ditemukan format pertanyaan yang dapat diekstraksi dari dokumen Word ini. Pastikan terdapat nomor soal (misal: 1. Soal ... A. ... B. ... Kunci: ...).'
    );
  }

  return parsed;
}

/**
 * Loads PDF.js dynamically with multi-CDN fallback
 */
async function loadPdfJs(): Promise<any> {
  if ((window as any).pdfjsLib) {
    return (window as any).pdfjsLib;
  }

  const cdnUrls = [
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
    'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js',
    'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
  ];

  for (const url of cdnUrls) {
    try {
      const loaded = await new Promise<boolean>((resolve) => {
        const script = document.createElement('script');
        script.src = url;
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.head.appendChild(script);
      });

      if (loaded && (window as any).pdfjsLib) {
        const lib = (window as any).pdfjsLib;
        lib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        return lib;
      }
    } catch {
      continue;
    }
  }

  throw new Error('Pustaka PDF.js gagal dimuat dari CDN.');
}

/**
 * Server-side extraction fallback via /api/extract-pdf-text
 */
async function extractPdfTextViaServer(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    let binary = '';
    const chunk = 8192;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
    }
    const base64Data = btoa(binary);

    const resp = await fetch('/api/extract-pdf-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64Data }),
    });

    if (resp.ok) {
      const data = await resp.json();
      if (data.success && data.text) {
        return data.text;
      }
    }
  } catch (err) {
    console.warn('Server-side PDF extraction failed, attempting binary fallback:', err);
  }
  return '';
}

/**
 * Fallback binary text extractor for PDF if PDF.js is unavailable
 */
function extractTextFromPdfBufferFallback(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binaryStr = '';
  const len = Math.min(bytes.length, 500000);
  for (let i = 0; i < len; i++) {
    binaryStr += String.fromCharCode(bytes[i]);
  }

  const matches = binaryStr.match(/\(([^()]{2,150})\)\s*T[jJ]/g) || [];
  if (matches.length > 5) {
    return matches
      .map((m) => m.replace(/^\(/, '').replace(/\)\s*T[jJ]$/, ''))
      .filter((t) => /^[a-zA-Z0-9\s.,?!:;'"()/-]+$/.test(t))
      .join('\n');
  }

  return '';
}

/**
 * Parse PDF file (.pdf)
 * Groups text blocks by page and vertical coordinates to preserve line structure accurately.
 */
export async function parsePdfDocumentFile(file: File): Promise<ParsedFileResult> {
  const arrayBuffer = await file.arrayBuffer();
  let fullText = '';

  try {
    const pdfjsLib = await loadPdfJs();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdfDoc = await loadingTask.promise;

    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();

      interface TextLineItem {
        y: number;
        x: number;
        str: string;
      }

      const items: TextLineItem[] = [];

      for (const item of textContent.items as any[]) {
        const str = cleanStr(item.str);
        if (!str) continue;
        const x = item.transform ? Math.round(item.transform[4]) : 0;
        const y = item.transform ? Math.round(item.transform[5]) : 0;
        items.push({ x, y, str });
      }

      // Sort top-to-bottom (higher Y to lower Y in PDF), then left-to-right (lower X to higher X)
      items.sort((a, b) => {
        if (Math.abs(a.y - b.y) > 4) {
          return b.y - a.y;
        }
        return a.x - b.x;
      });

      let pageText = '';
      let lastY: number | null = null;

      for (const item of items) {
        if (lastY !== null && Math.abs(item.y - lastY) > 4) {
          pageText += '\n';
        } else if (pageText && !pageText.endsWith('\n') && !pageText.endsWith(' ')) {
          pageText += ' ';
        }
        pageText += item.str;
        lastY = item.y;
      }

      fullText += pageText + '\n\n';
    }
  } catch (pdfJsErr) {
    console.warn('PDF.js reading failed, attempting server-side extractor:', pdfJsErr);
    // 1. Try server extraction
    fullText = await extractPdfTextViaServer(file);
    // 2. If still empty, try client binary extraction
    if (!fullText || fullText.trim().length < 15) {
      fullText = extractTextFromPdfBufferFallback(arrayBuffer);
    }
  }

  if (!fullText || fullText.trim().length < 15) {
    throw new Error(
      'Gagal membaca teks dari file PDF. Pastikan file PDF berbasis teks (bukan hasil scan foto/gambar tanpa OCR).'
    );
  }

  const parsed = parseQuestionsFromRawText(fullText, file.name);
  if (parsed.questions.length === 0) {
    throw new Error(
      'Teks berhasil dibaca tetapi tidak ditemukan butir soal berformat (1. Soal ... A. Opsi ... Kunci: ...). Silakan periksa isi file atau gunakan template Excel.'
    );
  }

  return parsed;
}

/**
 * Unified File Upload Parser for PDF, Word (.docx), Excel (.xlsx, .xls, .csv)
 */
export async function parseUploadedDocument(file: File): Promise<ParsedFileResult> {
  const name = file.name.toLowerCase();

  if (name.endsWith('.xlsx') || name.endsWith('.xls') || name.endsWith('.csv')) {
    return parseExcelOrCsvFile(file);
  } else if (name.endsWith('.docx')) {
    return parseWordDocxFile(file);
  } else if (name.endsWith('.pdf')) {
    return parsePdfDocumentFile(file);
  } else {
    throw new Error(
      'Format file tidak didukung. Mohon upload file dengan format PDF (.pdf), Word (.docx), atau Excel (.xlsx, .xls, .csv).'
    );
  }
}
