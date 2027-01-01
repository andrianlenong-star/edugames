import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { Question, QuestionType, QuizSet, MatchingPair, Jenjang, MataPelajaran, Difficulty } from '../types';

export interface QuestionParseWarning {
  questionIndex: number;
  questionNumber: number;
  reasons: string[];
}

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
  expectedCount: number;
  missingQuestionNumbers: number[];
  warningQuestions: QuestionParseWarning[];
  typeBreakdown: {
    multiple_choice: number;
    complex_multiple_choice: number;
    true_false: number;
    fill_blank: number;
    matching: number;
  };
}

/**
 * Inspects a parsed or edited Question and returns human-readable warnings
 * for missing/incomplete options, blank slots, or missing answer keys.
 */
export function inspectQuestionParseWarnings(
  q: Question,
  meta?: { missingKey?: boolean }
): string[] {
  const reasons: string[] = [];

  if (!q.question || !q.question.trim()) {
    reasons.push('Teks pertanyaan kosong.');
  }

  if (q.type === 'multiple_choice' || q.type === 'complex_multiple_choice') {
    const opts = q.options || [];
    if (opts.length === 0) {
      reasons.push('Tidak ada pilihan jawaban (A–E) yang terbaca.');
    } else {
      const emptyLetters: string[] = [];
      let filledCount = 0;
      opts.forEach((opt, idx) => {
        if (!opt || !opt.trim()) {
          emptyLetters.push(String.fromCharCode(65 + idx));
        } else {
          filledCount++;
        }
      });

      if (emptyLetters.length > 0) {
        reasons.push(`Opsi ${emptyLetters.join(', ')} kosong / gagal terbaca.`);
      }
      if (filledCount < 4) {
        reasons.push(`Hanya ${filledCount} pilihan jawaban terbaca (kurang dari 4 opsi A–D).`);
      }
    }

    if (meta?.missingKey) {
      reasons.push('Kunci jawaban belum terdeteksi — silakan pilih manual.');
    } else if (!q.correctAnswer || !q.correctAnswer.trim()) {
      reasons.push('Kunci jawaban kosong atau mengarah ke opsi yang tidak terbaca.');
    } else if (
      q.type === 'multiple_choice' &&
      opts.length > 0 &&
      typeof q.correctIndex === 'number' &&
      (!opts[q.correctIndex] || !opts[q.correctIndex].trim())
    ) {
      reasons.push(`Kunci jawaban mengarah ke opsi ${String.fromCharCode(65 + q.correctIndex)} yang kosong.`);
    }
  } else if (q.type === 'fill_blank' || q.type === 'true_false') {
    if (meta?.missingKey || !q.correctAnswer || !q.correctAnswer.trim()) {
      reasons.push('Kunci jawaban belum terdeteksi — silakan cek kembali.');
    }
  } else if (q.type === 'matching') {
    if (!q.matchingPairs || q.matchingPairs.length < 2) {
      reasons.push('Pasangan menjodohkan belum lengkap terbaca (minimal 2 pasangan).');
    }
  }

  return reasons;
}

function computeCountComparison(
  questionNumbers: number[],
  detectedCount: number,
  declaredCount?: number
): { expectedCount: number; missingQuestionNumbers: number[] } {
  const validNums = Array.from(
    new Set(questionNumbers.filter((n) => Number.isInteger(n) && n >= 1 && n <= 300))
  ).sort((a, b) => a - b);

  // Detect multi-section restarted numbering (e.g. Q1..10 then Q1..5 => unique numbers < detectedCount)
  const hasRestartedNumbering = validNums.length > 0 && detectedCount > validNums[validNums.length - 1];

  if (validNums.length === 0) {
    return {
      expectedCount: Math.max(detectedCount, declaredCount || 0),
      missingQuestionNumbers: [],
    };
  }

  if (hasRestartedNumbering) {
    return {
      expectedCount: Math.max(detectedCount, declaredCount || 0),
      missingQuestionNumbers: [],
    };
  }

  const minNum = validNums[0];
  const maxNum = validNums[validNums.length - 1];
  const numSet = new Set(validNums);

  // Only treat as a sequential gap check when numbering is plausible (starts at 1/2 and doesn't jump to random years)
  if (minNum <= 2 && maxNum <= Math.max(detectedCount * 3, detectedCount + 25)) {
    const upper = Math.max(maxNum, declaredCount && declaredCount <= 300 ? declaredCount : 0);
    const missing: number[] = [];
    for (let n = 1; n <= upper; n++) {
      if (!numSet.has(n)) missing.push(n);
    }
    return {
      expectedCount: Math.max(detectedCount, upper),
      missingQuestionNumbers: missing,
    };
  }

  return {
    expectedCount: Math.max(detectedCount, validNums.length, declaredCount || 0),
    missingQuestionNumbers: [],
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
  const questionNumbers: number[] = [];
  const warningQuestions: QuestionParseWarning[] = [];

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

    const headerKeys: string[] = [];
    const seenHeaderCounts = new Map<string, number>();
    headerRow.forEach((colName, cIdx) => {
      const baseKey = colName || `Col_${cIdx}`;
      const count = (seenHeaderCounts.get(baseKey.toLowerCase()) || 0) + 1;
      seenHeaderCounts.set(baseKey.toLowerCase(), count);
      headerKeys.push(count === 1 ? baseKey : `${baseKey}_${count}`);
    });

    for (let r = headerRowIdx + 1; r < rawRows.length; r++) {
      const rowArr = rawRows[r];
      if (!rowArr || rowArr.length === 0) continue;
      const rowObj: Record<string, string> = {};
      let hasAnyData = false;

      headerKeys.forEach((keyName, cIdx) => {
        const val = cleanStr(rowArr[cIdx]);
        if (val) hasAnyData = true;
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

        // 3. Substring match ONLY for longer descriptive normalized patterns (pNorm.length >= 3)
        // Strictly prevents '(e)', '[a]', 'a.' from normalizing to 'e'/'a' and matching 'Tipe Soal' or 'Pertanyaan'!
        for (const pattern of patterns) {
          const pNorm = normKey(pattern);
          if (pNorm.length < 3) continue;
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
      // Match explicit multi-letter keys ONLY (e.g. "A, C", "A dan B", "A; B; D") so prose answers like "Bandung" are NOT misclassified!
      const keyLow = rawKey.toLowerCase().trim();
      const isMultiKey =
        /^\s*[A-E](?:\s*(?:,|;|dan|&)\s*[A-E])+\s*$/i.test(rawKey.trim()) ||
        (keyLow.includes(',') &&
          /^(?:[a-e]\s*,\s*)+[a-e]$/i.test(keyLow.replace(/\s+/g, '')));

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
      let correctAnswer = rawKey || '';
      let acceptableAnswers: string[] | undefined = undefined;
      let matchingPairs: MatchingPair[] | undefined = undefined;

      const rawNoStr = getVal(['no', 'no.', 'nomor', 'number', 'id']);
      const parsedRowNo = parseInt(rawNoStr.replace(/[^\d]/g, ''), 10);
      const questionNumber =
        !isNaN(parsedRowNo) && parsedRowNo >= 1 && parsedRowNo <= 300
          ? parsedRowNo
          : questions.length + 1;

      const buildSpreadsheetOptions = (): string[] => {
        const rawList = [optA, optB, optC, optD, optE];
        let lastNonEmpty = -1;
        for (let i = rawList.length - 1; i >= 0; i--) {
          if (rawList[i]) {
            lastNonEmpty = i;
            break;
          }
        }
        if (lastNonEmpty < 0) {
          return [];
        }
        const targetLen = Math.min(5, lastNonEmpty + 1);
        const built: string[] = [];
        for (let i = 0; i < targetLen; i++) {
          built.push(rawList[i] || '');
        }
        return built;
      };

      const missingKey = !rawKey.trim();

      if (type === 'complex_multiple_choice') {
        options = buildSpreadsheetOptions();

        const letters = rawKey.toUpperCase().match(/\b[A-E]\b/g) || [];
        if (letters.length > 0 && options.length > 0) {
          correctIndices = Array.from(
            new Set(letters.map((l) => l.charCodeAt(0) - 65).filter((i) => i < options!.length))
          );
        } else {
          correctIndices = [];
        }
        correctIndex = correctIndices[0] ?? 0;
        correctAnswer = correctIndices
          .map((i) => options![i])
          .filter((val) => Boolean(val && val.trim()))
          .join(', ');
      } else if (type === 'multiple_choice') {
        options = buildSpreadsheetOptions();

        const keyTrimmed = rawKey.trim();
        const keyTokenMatch = keyTrimmed.match(/^(?:opsi|pilihan|jawaban|kunci)?\s*[\(\[]?\s*([A-E])\s*[\)\.\]]?$/i);
        const keyNumMatch = keyTrimmed.match(/^([0-4])$/);

        if (keyTokenMatch && options.length > 0) {
          const idx = keyTokenMatch[1].toUpperCase().charCodeAt(0) - 65;
          correctIndex = idx < options.length ? idx : 0;
        } else if (keyNumMatch && options.length > 0) {
          const idx = Number(keyNumMatch[1]);
          correctIndex = idx < options.length ? idx : 0;
        } else if (options.length > 0) {
          const exactIdx = options.findIndex(
            (o) => o && o.toLowerCase().trim() === keyTrimmed.toLowerCase()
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
        correctAnswer = options.length > 0 ? options[correctIndex] ?? '' : '';
      } else if (type === 'true_false') {
        options = ['Benar', 'Salah'];
        const keyLower = rawKey.toLowerCase().trim();
        if (keyLower === 'a' && optA.toLowerCase().includes('benar')) isTrue = true;
        else if (keyLower === 'b' && optB.toLowerCase().includes('salah')) isTrue = false;
        else if (keyLower === 'salah' || keyLower === 'false' || keyLower === 's' || keyLower === '0') isTrue = false;
        else isTrue = true;
        correctAnswer = missingKey ? '' : isTrue ? 'Benar' : 'Salah';
      } else if (type === 'fill_blank') {
        correctAnswer = rawKey.trim();
        acceptableAnswers = correctAnswer ? [correctAnswer, correctAnswer.toLowerCase()] : [];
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

        matchingPairs = parsedPairs;
        correctAnswer =
          matchingPairs.length > 0
            ? matchingPairs.map((p) => `${p.left} ↔ ${p.right}`).join(', ')
            : '';
      }

      const builtQuestion: Question = {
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
      };

      const reasons = inspectQuestionParseWarnings(builtQuestion, { missingKey });
      if (reasons.length > 0) {
        warningQuestions.push({
          questionIndex: questions.length,
          questionNumber,
          reasons,
        });
      }

      questionNumbers.push(questionNumber);
      questions.push(builtQuestion);
    });
  }

  if (questions.length === 0) {
    throw new Error('Tidak ditemukan baris data soal yang valid pada file spreadsheet ini.');
  }

  const { expectedCount, missingQuestionNumbers } = computeCountComparison(
    questionNumbers,
    questions.length
  );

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
    expectedCount,
    missingQuestionNumbers,
    warningQuestions,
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

  // 1. Normalize line endings, whitespace characters, and strip PDF page markers ("-- 1 of 4 --", "Halaman 2 dari 5")
  let text = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u00A0/g, ' ') // Non-breaking spaces
    .replace(/[\u200B-\u200D\uFEFF]/g, '') // Zero-width spaces
    .replace(/[–—]/g, '-') // Em-dashes to standard hyphen
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");

  // Detect optional declared total question count in document header (e.g. "20 Questions", "Jumlah Soal: 20")
  let declaredQuestionCount: number | undefined;
  const declaredMatch =
    text.match(/(?:^|\n)[ \t]*(?:jumlah\s+soal|total\s+soal|banyak\s+soal)[ \t]*[:=]?[ \t]*(\d{1,3})\b/i) ||
    text.match(/(?:^|\n)[ \t]*(\d{1,3})[ \t]+(?:questions?|butir\s+soal|soal)\b/i);
  if (declaredMatch) {
    const n = parseInt(declaredMatch[1], 10);
    if (!isNaN(n) && n >= 1 && n <= 300) {
      declaredQuestionCount = n;
    }
  }

  // Strip standalone PDF pagination banners (e.g. pdf-parse "-- 1 of 8 --", "Halaman 2 dari 6", "Page 1/4")
  const isPdfPageFooter = (line: string): boolean => {
    const t = line.trim();
    if (!t) return false;
    return (
      /^--\s*\d+\s+of\s+\d+\s*--$/i.test(t) ||
      /^(?:halaman|page|hal\.?)\s*\d+(?:\s*(?:of|dari|\/)\s*\d+)?$/i.test(t)
    );
  };
  text = text
    .split('\n')
    .filter((l) => !isPdfPageFooter(l))
    .join('\n');

  // 2. Extract separate bottom answer key table ONLY if the entire trailing section is strictly answer-key entries
  // (NEVER truncate mid-document questions Q8-Q20 that follow a Part I key table!)
  const bottomKeyMap = new Map<number, string>();
  const bottomKeyHeaderMatch = text.match(
    /(?:^|\n)[ \t]*(?:KUNCI\s+JAWABAN|KUNCI\s+SOAL|ANSWER\s+KEYS?|KUNCI\s+DAN\s+PEMBAHASAN)[ \t]*(?:[:\-][ \t]*)?(?:\n|$)([\s\S]+)$/i
  );

  if (bottomKeyHeaderMatch) {
    const bottomKeySection = bottomKeyHeaderMatch[1];
    const nonEmptyTrailing = bottomKeySection
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const looksLikeRealQuestionsAfterKey =
      nonEmptyTrailing.length === 0 ||
      nonEmptyTrailing.some((l) => {
        if (/^(?:\*?(?:[A-Ea-e][\.\)\:]|\[[A-Ea-e]\]|\([A-Ea-e]\)|[○●☐☑✓✔□■•]))[ \t]+\S/.test(l)) {
          return true;
        }
        if (/^(?:Kunci(?:\s*Jawaban)?|Jawaban(?:\s*Benar)?|Pembahasan|Penjelasan|Petunjuk)[ \t]*[:=]/i.test(l)) {
          return true;
        }
        if (/^(?:BAGIAN|ROMAWI|PART)\s+(?:[IVX]+|[A-D]|\d+)/i.test(l)) {
          return true;
        }
        // Long prose line or question ending in '?' is NOT a pure answer key entry
        if (l.includes('?') || l.length > 100) {
          return true;
        }
        // Unnumbered prose sentences (not starting with a number like "1. A")
        if (!/^(?:No\.?|Nomor)?\s*\d{1,3}[\.\:\)]/i.test(l) && !/^[A-E][\.\)]?$/i.test(l) && l.split(/\s+/).length > 6) {
          return true;
        }
        return false;
      });

    if (!looksLikeRealQuestionsAfterKey) {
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
    } else if (bottomKeyHeaderMatch.index !== undefined) {
      // Mid-document key table (e.g. Part I key before Q8-Q20): extract and strip ONLY the header + consecutive pure key lines,
      // keeping all following questions completely intact!
      const trailingLines = bottomKeySection.split('\n');
      const pureKeyLineRe =
        /^(?:(?:No\.?|Nomor)?\s*\d{1,3}[\.\:\)]\s*(?:[A-E](?![a-z])|Benar|Salah|True|False|[A-E]\s*[\(\[]?[A-E]?[\)\]]?)(?:[ \t,;]+(?:No\.?|Nomor)?\s*\d{1,3}[\.\:\)]\s*(?:[A-E](?![a-z])|Benar|Salah|True|False))*[ \t,.;]*)$/i;
      let consumedLines = 0;
      const midKeyPairs: { num: number; val: string }[] = [];
      let sawKeyLine = false;

      for (let idx = 0; idx < trailingLines.length; idx++) {
        const lt = trailingLines[idx].trim();
        if (!lt) {
          if (sawKeyLine) {
            // Blank line after key entries: stop if next non-empty line is not a pure key line
            const nextNonEmpty = trailingLines.slice(idx + 1).find((x) => x.trim().length > 0)?.trim() || '';
            if (!pureKeyLineRe.test(nextNonEmpty)) {
              consumedLines = idx + 1;
              break;
            }
          }
          consumedLines = idx + 1;
          continue;
        }
        if (pureKeyLineRe.test(lt)) {
          sawKeyLine = true;
          const pairRe =
            /(?:No\.?|Nomor)?\s*(\d{1,3})[\.\:\)]\s*([A-E]|Benar|Salah|True|False)(?![a-z])/gi;
          let pm: RegExpExecArray | null;
          while ((pm = pairRe.exec(lt)) !== null) {
            const qNum = parseInt(pm[1], 10);
            if (!isNaN(qNum) && pm[2]) midKeyPairs.push({ num: qNum, val: pm[2].trim() });
          }
          consumedLines = idx + 1;
        } else {
          break;
        }
      }

      if (midKeyPairs.length > 0) {
        midKeyPairs.forEach((p) => {
          if (!bottomKeyMap.has(p.num)) bottomKeyMap.set(p.num, p.val);
        });
        const remainingAfterKey = trailingLines.slice(consumedLines).join('\n');
        text = `${text.slice(0, bottomKeyHeaderMatch.index)}\n\n${remainingAfterKey}`;
      }
    }
  }

  // 2b. Merge standalone marker lines (e.g. "1.\nPertanyaan..." or "A.\nOpsi A..." or "○\nOpsi...")
  // Very common in Word-to-PDF, Canva, and Google Docs exports!
  const rawLinesPre = text.split('\n');
  const mergedMarkerLines: string[] = [];
  const standaloneQMarkerRe = /^(?:(?:Soal|Pertanyaan|No\.?|Nomor|Butir)\s*(?:ke-?)?\d{1,3}[\.\:\)]?|\d{1,3}[\.\)\:])$/i;
  const standaloneOptMarkerRe = /^(?:\*?(?:[A-Ea-e][\.\)\:]|\([A-Ea-e]\)|\[[A-Ea-e]\])|[○●☐☑✓✔□■•])$/;

  for (let i = 0; i < rawLinesPre.length; i++) {
    const trimmed = rawLinesPre[i].trim();
    if (standaloneQMarkerRe.test(trimmed) || standaloneOptMarkerRe.test(trimmed)) {
      let nextIdx = i + 1;
      while (nextIdx < rawLinesPre.length && !rawLinesPre[nextIdx].trim()) {
        nextIdx++;
      }
      if (nextIdx < rawLinesPre.length) {
        const nextTrimmed = rawLinesPre[nextIdx].trim();
        // Only merge if the next line is NOT itself another marker or section header
        if (!standaloneQMarkerRe.test(nextTrimmed) && !standaloneOptMarkerRe.test(nextTrimmed)) {
          mergedMarkerLines.push(`${trimmed} ${nextTrimmed}`);
          i = nextIdx;
          continue;
        }
      }
    }
    mergedMarkerLines.push(rawLinesPre[i]);
  }
  text = mergedMarkerLines.join('\n');

  // 3. Ensure explicit section headers have clear preceding newlines
  text = text.replace(
    /([^\n\r])[ \t]+(?=(?:BAGIAN|ROMAWI|PART)\s+(?:[IVX]+|[A-D]|\d+)[\.\:\-\s]+)/gi,
    '$1\n\n'
  );

  // 4. Ensure explicit question labels WITH delimiter (e.g. "Soal 1:", "Nomor 2.", "No. 3)") have clear preceding newlines
  // without breaking mid-sentence references like "bacaan panjang nomor 1:", "pernyataan nomor 1 manakah", or "soal nomor 1-25".
  const NON_QUESTION_LABEL_PREFIX_RE =
    /(?:^|\b)(?:bacaan|teks|paragraf|kalimat|pernyataan|gambar|tabel|grafik|bagian|data|langkah|poin|urutan|huruf|angka|contoh|pilihan|opsi|ilustrasi|cerita|puisi|dialog|surat|wacana|pantun|kutipan|panjang|pendek|pada|di|ke|dari|yang|dan|atau|untuk|adalah|berdasarkan|sesuai)[ \t]*$/i;

  text = text.replace(
    /([^\n\r])[ \t]+(?=(?:(?:Soal|Pertanyaan|Nomor|Butir)\s+(?:ke-?\d+|\d+)[\.\:\)]|No\.?\s*\d{1,3}[\.\:\)])\s+[^\n\r])/gi,
    (match, prevChar, offset, full) => {
      const before = full.slice(Math.max(0, offset - 35), offset + 1);
      if (NON_QUESTION_LABEL_PREFIX_RE.test(before)) {
        return match;
      }
      return `${prevChar}\n`;
    }
  );

  // 5. Shared guards against false splits on abbreviations and name initials ("B. J. Habibie", "H. B. Jassin", "Dr. A. Yani", "a.l.", "s.d.")
  const NON_OPTION_PREFIX_RE =
    /(?:Vitamin|Huruf|Golongan|Kelas|Blok|Tipe|Bagian|Poin|Opsi|Pilihan|Ruang|Kelompok|Grup|Tabel|Gambar|Lampiran|Seksi|Bab|Subbab|Halaman|Dr\.?|Prof\.?|Ir\.?|Mr\.?|Mrs\.?|Ms\.?|H\.?|Hj\.?|KH\.?|Ust\.?|Jl\.?|Rp\.?|oleh|karya|milik|bersama|menurut|bapak|ibu|pak|bu|sdr\.?|tn\.?|ny\.?)\s*$/i;
  const LOWER_ABBREV_PREFIX_RE = /(?:^|[\s(])[a-z]\.\s*$/i;
  const UPPER_INITIAL_PREFIX_RE = /(?:^|[\s(])[A-Z]\.\s*$/;

  const isLikelyInitialOrName = (before: string, rest: string, markerRaw: string): boolean => {
    if (NON_OPTION_PREFIX_RE.test(before)) return true;
    if (LOWER_ABBREV_PREFIX_RE.test(before)) return true;
    // Uppercase dot marker followed by another capital initial (e.g. "B. J. Habibie") or preceded by one (e.g. "H. B. Jassin")
    if (/^[A-E]\.$/.test(markerRaw.trim())) {
      if (UPPER_INITIAL_PREFIX_RE.test(before)) return true;
      if (/^[A-Z]\.(?:\s|$)/.test(rest.trim())) return true;
    }
    // Avoid splitting standalone math/list phrases like "(a) dan (b)" or "antara (a)"
    if (
      /^\([a-e]\)[ \t]+(?:dan|atau|serta)\b/i.test(rest) ||
      (/(?:^|\s)(?:dan|atau|serta|antara|maupun|hingga|sampai|dengan|dari|ke|pada|untuk)$/i.test(before) &&
        /^\([a-e]\)/i.test(rest))
    ) {
      return true;
    }
    return false;
  };

  const isLineStartingWithOption = (lineStr: string): boolean =>
    /^[ \t]*(?:\*?(?:[A-Ea-e][\.\)\:]|\([A-Ea-e]\)|\[[A-Ea-e]\])|[○●☐☑✓✔□■•])[ \t]*\S/.test(lineStr);

  // 5-pre. De-interleave 2-column wrapped options BEFORE line-splitting!
  // Example:
  //   A. Teks fiksi berisi cerita khayalan yang \t B. Teks fiksi selalu memuat data statistik
  //   dikarang oleh penulis berdasarkan imajinasi \t penelitian ilmiah yang sangat akurat
  //   \t (optional right-only continuation)
  // Emits complete Option A (both lines joined), then complete Option B (both lines joined)!
  const splitTwoColumns = (rawLine: string): [string, string] | null => {
    const tabIdx = rawLine.indexOf('\t');
    if (tabIdx >= 0) {
      const left = rawLine.slice(0, tabIdx).trim();
      const right = rawLine.slice(tabIdx + 1).replace(/\t/g, ' ').trim();
      if (left || right) return [left, right];
      return null;
    }
    // Fallback for 3+ spaces gap inside plain text (PDF/Word 2-column layout without tabs)
    const spaceGapMatch = rawLine.match(/^(.+?)[ \t]{3,}(\S.*)$/);
    if (spaceGapMatch) {
      return [spaceGapMatch[1].trim(), spaceGapMatch[2].trim()];
    }
    return null;
  };

  const startsWithBulletOpt = (s: string): boolean =>
    /^[ \t]*[○●☐☑✓✔□■•][ \t]+\S/.test(s);

  const startsWithStrictOpt = (s: string): boolean =>
    /^[ \t]*\*?(?:[A-E][\.\)\:]|[a-e][\.\)\:]|\[[A-Ea-e]\]|\([A-Ea-e]\))[ \t]+\S/.test(s) ||
    startsWithBulletOpt(s);

  const deinterleavedLines: string[] = [];
  const preSplitLines = text.split('\n');
  for (let i = 0; i < preSplitLines.length; i++) {
    const curLine = preSplitLines[i];
    const cols = splitTwoColumns(curLine);
    if (cols && startsWithStrictOpt(cols[0]) && startsWithStrictOpt(cols[1])) {
      // Collect paired wrapped continuation lines until next option/question/metadata/blank line
      const leftParts = [cols[0]];
      const rightParts = [cols[1]];
      let j = i + 1;
      while (j < preSplitLines.length) {
        const nextRaw = preSplitLines[j];
        const nextTrim = nextRaw.trim();
        if (!nextTrim) break;
        if (startsWithStrictOpt(nextTrim)) break;
        if (/^(?:\d{1,3}[\.\)\:]|Soal\s+\d+|Nomor\s+\d+|No\.?\s*\d+)/i.test(nextTrim)) break;
        if (/^(?:Kunci\s*Jawaban|Jawab(?:an)?\s*Benar|Kunci|Jawaban|Answer|Key|Jwb|Pembahasan|Penjelasan|Petunjuk|Hint)[ \t]*[:=]/i.test(nextTrim)) {
          break;
        }
        if (/^(?:bacalah|perhatikan|simaklah|cermatilah|cermati)\s+(?:teks|paragraf|bacaan|puisi|dialog|cerita|kutipan)\b/i.test(nextTrim)) {
          break;
        }
        const nextCols = splitTwoColumns(nextRaw);
        if (nextCols) {
          if (nextCols[0]) leftParts.push(nextCols[0]);
          if (nextCols[1]) rightParts.push(nextCols[1]);
          j++;
        } else if (/^\t/.test(nextRaw)) {
          rightParts.push(nextTrim);
          j++;
        } else {
          // Single-column wrapped continuation right after a 2-column option pair belongs to the right option only
          // if the previous right line looks unfinished and left ended with punctuation; otherwise we stop so we don't misassign.
          const leftEnded = /[.!?]$/.test(leftParts[leftParts.length - 1]);
          const rightEnded = /[.!?]$/.test(rightParts[rightParts.length - 1]);
          if (leftEnded && !rightEnded) {
            rightParts.push(nextTrim);
            j++;
          } else if (!leftEnded && rightEnded) {
            leftParts.push(nextTrim);
            j++;
          } else {
            break;
          }
        }
      }
      deinterleavedLines.push(leftParts.join(' ').replace(/\s+/g, ' ').trim());
      deinterleavedLines.push(rightParts.join(' ').replace(/\s+/g, ' ').trim());
      i = j - 1;
      continue;
    }
    deinterleavedLines.push(curLine);
  }
  text = deinterleavedLines.join('\n');

  // 5b. Split remaining inline/same-line options A-E (and bullet circles ○/☐/✓) onto separate lines
  text = text
    .split('\n')
    .map((rawLine) => {
      const lineStartsOpt = isLineStartingWithOption(rawLine);

      // Uppercase A-E (., ), [], ()) and lowercase unambiguous a-e (), [], ())
      let updated = rawLine.replace(
        /([^\n\r])[ \t]+(?=((?:\*?[A-E][\.\)]|\*?[a-e]\)|\*?\[[A-Ea-e]\]|\*?\([A-Ea-e]\)))[ \t]+([^\n\r]*))/g,
        (match, prevChar, marker, rest, offset, full) => {
          const before = full.slice(Math.max(0, offset - 35), offset + 1);
          if (isLikelyInitialOrName(before, rest, marker)) return match;
          if (lineStartsOpt && prevChar === ',') {
            return '\n';
          }
          return `${prevChar}\n`;
        }
      );

      // Comma-adjacent inline lowercase/uppercase paren/bracket options without space (e.g. "struktur,b) Untuk...")
      updated = updated.replace(
        /([,;])[ \t]*(?=((?:\*?[a-e]\)|\*?\[[A-Ea-e]\]|\*?\([A-Ea-e]\)))[ \t]+([^\n\r]*))/g,
        (match, prevChar, marker, rest, offset, full) => {
          const before = full.slice(Math.max(0, offset - 35), offset + 1);
          if (isLikelyInitialOrName(before, rest, marker)) return match;
          if (lineStartsOpt && prevChar === ',') {
            return '\n';
          }
          return `${prevChar}\n`;
        }
      );

      // Lowercase dot options (a. ...   b. ...) or inline bullet circles (○ ... \t ○ ...) separated by tabs or 2+ spaces
      updated = updated
        .split('\n')
        .map((subLine) => {
          let s = subLine.replace(
            /([^\n\r])(?:[ \t]{2,}|\t+)(?=(\*?[a-e]\.)[ \t]+(?!\w\.)([^\n\r]*))/g,
            (match, prevChar, marker, rest, offset, full) => {
              const before = full.slice(Math.max(0, offset - 35), offset + 1);
              if (isLikelyInitialOrName(before, rest, marker)) return match;
              if (lineStartsOpt && prevChar === ',') {
                return '\n';
              }
              return `${prevChar}\n`;
            }
          );
          s = s.replace(/([^\n\r])(?:[ \t]{2,}|\t+)(?=[○●☐☑✓✔□■][ \t]+\S)/g, '$1\n');
          return s;
        })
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

  // Detect Section Headers strictly (including "B. Jawablah...", "II. Isian...", "Bagian B")
  const isSectionHeader = (line: string): QuestionType | null => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length > 85) return null;

    // Never treat a numbered question or question ending with '?' as a section header
    if (/^\d{1,3}[\.\)]\s+/.test(trimmed)) return null;
    if (trimmed.endsWith('?') || /\.\.\.|…/.test(trimmed)) return null;

    const lower = trimmed.toLowerCase();

    // Common Indonesian section instructions like "B. Jawablah pertanyaan berikut dengan tepat!"
    if (/^(?:(?:bagian|romawi)\s+)?(?:[ivx]+|[a-e])[\.\)\-\:]\s+(?:jawablah|isilah|lengkapi|kerjakan|pilihlah\s+jawaban)/i.test(trimmed)) {
      if (/isian|isilah|lengkapi/i.test(lower)) return 'fill_blank';
      if (/jodoh|pasang|cocok/i.test(lower)) return 'matching';
      if (/benar\s*[\/\-atau\s]+\s*salah/i.test(lower)) return 'true_false';
      if (/kompleks|lebih\s+dari\s+satu/i.test(lower)) return 'complex_multiple_choice';
      if (/uraian|essay|jawablah/i.test(lower)) return 'fill_blank';
      return 'multiple_choice';
    }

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
      /^(?:soal\s+)?(?:isian\s*singkat|isian|fill\s*in(?:\s+the\s+blanks?)?|jawaban\s*singkat|uraian\s*singkat|uraian|essay)(?:\s*\(.*\))?$/i.test(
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

  // Detect primary numbering style so "(1)/(2)/(3)" markers inside reading passages NEVER split a question into fake questions!
  const standardNumberStartCount = lines.filter((l) => {
    const t = l.trim();
    return (
      /^\d{1,3}[\.\)\:]\s+\S/.test(t) ||
      /^\d{1,3}\s+[-]\s+\S/.test(t) ||
      /^(?:Soal|Pertanyaan|No\.?|Nomor|Butir)\s*(?:ke-?\d+|\d+)\s*[\.\:\)]?\s+/i.test(t) ||
      /^q\s*\.?\s*\d{1,3}[\.\:\)]\s+\S/i.test(t)
    );
  }).length;
  const hasStandardNumbering = standardNumberStartCount >= 1;

  const extractLeadingQuestionNumber = (line: string): number | null => {
    const t = line.trim();
    const m =
      t.match(/^(?:Soal|Pertanyaan|No\.?|Nomor|Butir)\s*(?:ke-?)?(\d{1,3})(?:[\.\:\)]|\s)/i) ||
      t.match(/^q\s*\.?\s*(\d{1,3})[\.\:\)]\s+/i) ||
      t.match(/^(\d{1,3})[\.\)\:]\s+\S/) ||
      t.match(/^(\d{1,3})\s+[-]\s+\S/) ||
      (!hasStandardNumbering ? t.match(/^[\(\[](\d{1,3})[\)\]]\s+\S/) : null);
    if (!m) return null;
    const n = parseInt(m[1], 10);
    return !isNaN(n) && n >= 1 && n <= 300 ? n : null;
  };

  // Detect reading-passage directive headers like:
  // - "Bacalah teks berikut untuk menjawab soal nomor 1-25!" (no span cap)
  // - "Bacalah teks berikut untuk menjawab soal nomor 1, 2, dan 3!"
  // - "Perhatikan bacaan berikut untuk menjawab soal nomor 5!"
  interface PassageTarget {
    start: number;
    end: number;
    numbers?: number[];
  }

  const passageTargetMatches = (target: PassageTarget, qNum: number): boolean => {
    if (target.numbers && target.numbers.length > 0) {
      return target.numbers.includes(qNum);
    }
    return qNum >= target.start && qNum <= target.end;
  };

  const parsePassageRangeHeader = (line: string): PassageTarget | null => {
    const t = line.trim();
    if (
      !/(?:bacalah|perhatikan|simaklah|cermatilah|cermati|teks|paragraf|bacaan|puisi|dialog|percakapan|surat|cerita|dongeng|kutipan|wacana|tabel|gambar|infografis|pantun|ilustrasi)\b/i.test(
        t
      )
    ) {
      return null;
    }

    // 1. Range form: "nomor 1-25", "soal no. 3 s.d. 10", "nomor 4 hingga 30" (NO 20-item span limit!)
    const rangeMatch = t.match(
      /(?:soal|nomor|no\.?)\s*(\d{1,3})\s*(?:-|–|—|s\.?\s*d\.?|sampai(?:\s+dengan)?|hingga)\s*(\d{1,3})/i
    );
    if (rangeMatch) {
      const a = parseInt(rangeMatch[1], 10);
      const b = parseInt(rangeMatch[2], 10);
      if (!isNaN(a) && !isNaN(b) && a >= 1 && b >= a && b <= 300) {
        return { start: a, end: b };
      }
    }

    // 2. Discrete list form: "soal nomor 1, 2, dan 3" or "nomor 4 dan 5"
    const listMatch = t.match(
      /(?:soal|nomor|no\.?)\s*((?:\d{1,3}\s*[,;/]\s*)+(?:\s*(?:dan|&|serta)\s*)?\d{1,3}|\d{1,3}\s+(?:dan|&|serta)\s+\d{1,3})/i
    );
    if (listMatch) {
      const nums = Array.from(
        new Set(
          (listMatch[1].match(/\d{1,3}/g) || [])
            .map((s) => parseInt(s, 10))
            .filter((n) => !isNaN(n) && n >= 1 && n <= 300)
        )
      ).sort((a, b) => a - b);
      if (nums.length >= 2) {
        return { start: nums[0], end: nums[nums.length - 1], numbers: nums };
      }
    }

    // 3. Single-question directive: "untuk menjawab soal nomor 5"
    const singleMatch = t.match(
      /(?:untuk\s+menjawab|bagi)\s+(?:soal|pertanyaan)\s+(?:nomor|no\.?)?\s*(\d{1,3})\b/i
    );
    if (singleMatch) {
      const n = parseInt(singleMatch[1], 10);
      if (!isNaN(n) && n >= 1 && n <= 300) {
        return { start: n, end: n, numbers: [n] };
      }
    }

    return null;
  };

  // No 180-char limit — long introductory passage instructions/paragraphs are always accepted.
  const isPassageIntroLine = (line: string): boolean => {
    const t = line.trim();
    if (!t) return false;
    return /(?:^|\s)(?:bacalah|perhatikan|simaklah|cermatilah|cermati|amati)\s+(?:teks|paragraf|bacaan|puisi|dialog|percakapan|surat|cerita|dongeng|kutipan|wacana|pantun|tabel|gambar|infografis|data|kalimat|pernyataan|penggalan|ilustrasi|artikel|berita)\b/i.test(
      t
    );
  };

  const isEmbeddedListLeadIn = (prevLine: string): boolean => {
    const t = prevLine.trim();
    if (!t) return false;
    return (
      /[:：]\s*$/.test(t) ||
      /(?:perhatikan|bacalah|cermati|amati)\s+(?:pernyataan|kalimat|data|tabel|ciri|langkah|hal|urutan|fakta|contoh|poin|unsur|komponen)\b/i.test(
        t
      ) ||
      /(?:pernyataan|kalimat|langkah|ciri|hal|poin|unsur|komponen)\s+(?:berikut|di\s+bawah)\b/i.test(t)
    );
  };

  const isMetadataLine = (line: string): boolean =>
    /^(?:Kunci\s*Jawaban|Jawab(?:an)?\s*Benar|Kunci|Jawaban|Answer|Key|Jwb|Pembahasan|Penjelasan|Explanation|Catatan|Petunjuk|Hint|Tips|Clue)[ \t]*[:=]/i.test(
      line.trim()
    );

  const isOptionLineCandidate = (line: string): boolean =>
    /^[ \t]*(?:\*?(?:[A-E][\.\)\:]|[a-e][\.\)\:]|\[[A-Ea-e]\]|\([A-Ea-e]\))|[○●☐☑✓✔□■•])[ \t]+\S/.test(
      line
    );

  // Detect Question Start Lines strictly (prevent "10.000", "1.500", "07:30", "(1) Di Pulau Sumatra..." from creating fake questions!)
  const isQuestionStart = (line: string): boolean => {
    const trimmed = line.trim();
    if (!trimmed) return false;

    // Require whitespace after delimiter (e.g. "1. Soal", "1) Soal", "1: Soal", "1 - Soal")
    if (/^\d{1,3}[\.\)\:]\s+\S/.test(trimmed)) return true;
    if (/^\d{1,3}\s+[-]\s+\S/.test(trimmed)) return true;
    if (!hasStandardNumbering) {
      if (/^\(\d{1,3}\)\s+\S/.test(trimmed)) return true;
      if (/^\[\d{1,3}\]\s+\S/.test(trimmed)) return true;
    }

    // e.g. "No. 1 ", "Nomor 1:", "Soal 1.", "Pertanyaan 1:", "Butir 1:"
    if (/^(?:Soal|Pertanyaan|No\.?|Nomor|Butir)\s*(?:ke-?\d+|\d+)\s*[\.\:\)]?\s+/i.test(trimmed)) {
      return true;
    }

    // e.g. "Q1: ", "Q.1 "
    if (/^q\s*\.?\s*\d{1,3}[\.\:\)]\s+\S/i.test(trimmed)) return true;

    return false;
  };

  const blockHasOptionsOrKey = (blockLines: string[]): boolean =>
    blockLines.some((bl) => isOptionLineCandidate(bl) || isMetadataLine(bl));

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

  // Strict State Machine for splitting raw document lines into reading passages & independent question blocks
  type ParserState = 'PREAMBLE' | 'PASSAGE' | 'QUESTION_STEM' | 'OPTIONS' | 'METADATA';

  const questionBlocks: RawQuestionBlock[] = [];
  let state: ParserState = 'PREAMBLE';
  let currentBlockLines: string[] = [];
  let currentSectionType: QuestionType | null = null;
  let currentQuestionNum: number | null = null;
  let lastTopLevelQuestionNum = 0;
  let sectionJustChanged = false;
  let hasFoundFirstQuestion = false;
  let inEmbeddedList = false;
  let nextEmbeddedListNum = 0;
  let inPassageEmbeddedList = false;
  let nextPassageEmbeddedListNum = 0;

  // Reading passages that appear BEFORE question 1 or BETWEEN questions for a range/list of questions
  let passageLinesBuffer: string[] = [];
  let passageTargetRange: PassageTarget | null = null;
  const rangedPassages: { target: PassageTarget; text: string }[] = [];
  let preFirstQuestionPassage: string[] = [];

  const getLastNonEmptyLine = (arr: string[]): string => {
    for (let i = arr.length - 1; i >= 0; i--) {
      if (arr[i].trim()) return arr[i];
    }
    return '';
  };

  const commitCurrentBlock = () => {
    while (currentBlockLines.length > 0 && !currentBlockLines[currentBlockLines.length - 1].trim()) {
      currentBlockLines.pop();
    }
    if (currentBlockLines.length > 0) {
      questionBlocks.push({
        questionNumber: currentQuestionNum ?? undefined,
        sectionType: currentSectionType,
        rawLines: currentBlockLines,
      });
      if (currentQuestionNum !== null) {
        lastTopLevelQuestionNum = Math.max(lastTopLevelQuestionNum, currentQuestionNum);
      }
      currentBlockLines = [];
    }
    inEmbeddedList = false;
    nextEmbeddedListNum = 0;
  };

  const flushPassageBuffer = () => {
    while (passageLinesBuffer.length > 0 && !passageLinesBuffer[passageLinesBuffer.length - 1].trim()) {
      passageLinesBuffer.pop();
    }
    const joined = passageLinesBuffer
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (joined) {
      if (passageTargetRange) {
        rangedPassages.push({ target: passageTargetRange, text: joined });
      } else if (!hasFoundFirstQuestion) {
        preFirstQuestionPassage.push(joined);
      } else {
        const nextNum = Math.max(lastTopLevelQuestionNum, currentQuestionNum ?? 0) + 1;
        rangedPassages.push({
          target: { start: nextNum, end: nextNum },
          text: joined,
        });
      }
    }
    passageLinesBuffer = [];
    passageTargetRange = null;
    inPassageEmbeddedList = false;
    nextPassageEmbeddedListNum = 0;
  };

  for (const line of lines) {
    const trimmed = line.trim();

    // Preserve blank-line paragraph breaks inside PASSAGE and QUESTION_STEM states
    if (!trimmed) {
      if (state === 'PASSAGE' && passageLinesBuffer.length > 0) {
        if (passageLinesBuffer[passageLinesBuffer.length - 1] !== '') {
          passageLinesBuffer.push('');
        }
      } else if (state === 'QUESTION_STEM' && currentBlockLines.length > 0) {
        if (currentBlockLines[currentBlockLines.length - 1] !== '') {
          currentBlockLines.push('');
        }
      }
      continue;
    }

    // 1. Section Header always transitions back to PREAMBLE (or starts a new typed section)
    const sectionType = isSectionHeader(trimmed);
    if (sectionType) {
      flushPassageBuffer();
      commitCurrentBlock();
      currentSectionType = sectionType;
      currentQuestionNum = null;
      sectionJustChanged = true;
      state = 'PREAMBLE';
      continue;
    }

    // 2. Standalone reading-passage directive header (PREAMBLE, or after a completed question with OPTIONS/METADATA)
    const passageRange = parsePassageRangeHeader(trimmed);
    if (
      passageRange &&
      (state === 'PREAMBLE' ||
        state === 'OPTIONS' ||
        state === 'METADATA' ||
        state === 'PASSAGE' ||
        blockHasOptionsOrKey(currentBlockLines)) &&
      !isQuestionStart(trimmed)
    ) {
      flushPassageBuffer();
      commitCurrentBlock();
      state = 'PASSAGE';
      passageTargetRange = passageRange;
      passageLinesBuffer = [trimmed];
      inPassageEmbeddedList = false;
      nextPassageEmbeddedListNum = 0;
      continue;
    }

    // 2b. Inter-question reading passage intro line WITHOUT explicit range (e.g. "Bacalah teks berikut dengan saksama!" right after Q1's options)
    if (
      !passageRange &&
      (state === 'OPTIONS' || state === 'METADATA') &&
      isPassageIntroLine(trimmed) &&
      !isQuestionStart(trimmed) &&
      !isOptionLineCandidate(trimmed)
    ) {
      flushPassageBuffer();
      commitCurrentBlock();
      state = 'PASSAGE';
      passageTargetRange = null;
      passageLinesBuffer = [trimmed];
      inPassageEmbeddedList = false;
      nextPassageEmbeddedListNum = 0;
      continue;
    }

    // 3. Evaluate candidate top-level question start using strict state rules
    const candidateStartsQuestion = isQuestionStart(trimmed);
    if (candidateStartsQuestion) {
      const candNum = extractLeadingQuestionNumber(trimmed);
      const isExplicitQuestionKeyword =
        /^(?:Soal|Pertanyaan|No\.?|Nomor|Butir|Q\.?)\s*(?:ke-?)?\d{1,3}/i.test(trimmed);
      const isWaygroundHeader =
        /^\d{1,3}[\.\)\:]\s*(?:MULTIPLE\s+CHOICE|MULTI[- ]?SELECT|CHECKBOX|TRUE\s*\/?\s*FALSE|FILL\s+IN\s+THE\s+BLANK|SHORT\s+ANSWER|OPEN[- ]?ENDED)\b/i.test(
          trimmed
        );

      // 3a. Distinguish embedded numbered list inside an active PASSAGE
      if (state === 'PASSAGE' && !isExplicitQuestionKeyword && !isWaygroundHeader && candNum !== null) {
        const prevPassageLine = getLastNonEmptyLine(passageLinesBuffer);
        const matchesPassageTarget = passageTargetRange
          ? passageTargetMatches(passageTargetRange, candNum)
          : false;
        const passageListFollows =
          inPassageEmbeddedList && candNum === nextPassageEmbeddedListNum && !matchesPassageTarget;
        const passageListStarts =
          candNum === 1 &&
          ((passageTargetRange && passageTargetRange.start > 1) ||
            isEmbeddedListLeadIn(prevPassageLine) ||
            (!passageTargetRange && lastTopLevelQuestionNum >= 1));

        const embeddedInsidePassage =
          (passageTargetRange && candNum < passageTargetRange.start) ||
          passageListFollows ||
          passageListStarts ||
          (isEmbeddedListLeadIn(prevPassageLine) && !matchesPassageTarget && candNum !== lastTopLevelQuestionNum + 1);

        if (embeddedInsidePassage) {
          passageLinesBuffer.push(trimmed);
          inPassageEmbeddedList = true;
          nextPassageEmbeddedListNum = candNum + 1;
          continue;
        }
      }

      // 3b. Distinguish embedded numbered statement/list inside an unfinished QUESTION_STEM (no options/key yet)
      if (
        state === 'QUESTION_STEM' &&
        currentBlockLines.length > 0 &&
        !sectionJustChanged &&
        !isExplicitQuestionKeyword &&
        !isWaygroundHeader &&
        candNum !== null &&
        currentQuestionNum !== null
      ) {
        const prevStemLine = getLastNonEmptyLine(currentBlockLines);
        const prevEndedAsQuestion = /\?\s*$/.test(prevStemLine) || /(?:\.\.\.|…)\s*$/.test(prevStemLine);
        const candLooksLikeStandaloneQuestion = /\?\s*$/.test(trimmed);
        const continuesActiveEmbeddedList =
          inEmbeddedList &&
          candNum === nextEmbeddedListNum &&
          !(candNum === currentQuestionNum + 1 && !isEmbeddedListLeadIn(prevStemLine) && prevEndedAsQuestion);
        const startsRestartedEmbeddedList =
          !prevEndedAsQuestion &&
          ((candNum === 1 && currentQuestionNum > 1 && (isEmbeddedListLeadIn(prevStemLine) || !candLooksLikeStandaloneQuestion)) ||
            (candNum === 1 && isEmbeddedListLeadIn(prevStemLine)) ||
            (candNum <= currentQuestionNum && isEmbeddedListLeadIn(prevStemLine)));
        const looksLikeSubListNumber =
          !prevEndedAsQuestion &&
          !candLooksLikeStandaloneQuestion &&
          isEmbeddedListLeadIn(prevStemLine) &&
          candNum < currentQuestionNum &&
          candNum <= 10;

        if (continuesActiveEmbeddedList || startsRestartedEmbeddedList || looksLikeSubListNumber) {
          currentBlockLines.push(trimmed);
          inEmbeddedList = true;
          nextEmbeddedListNum = candNum + 1;
          continue;
        }
      }

      // 3c. Otherwise, this is a genuine top-level question start!
      flushPassageBuffer();
      commitCurrentBlock();
      hasFoundFirstQuestion = true;
      sectionJustChanged = false;
      currentBlockLines = [trimmed];
      currentQuestionNum = candNum ?? questionBlocks.length + 1;
      inEmbeddedList = false;
      nextEmbeddedListNum = 0;
      state = 'QUESTION_STEM';
      continue;
    }

    // 4. Non-question-start lines routed strictly by current parser state
    if (state === 'PASSAGE') {
      passageLinesBuffer.push(trimmed);
      if (isEmbeddedListLeadIn(trimmed)) {
        inPassageEmbeddedList = false;
      }
      continue;
    }

    if (state === 'PREAMBLE') {
      if (isDocumentMetadata(trimmed)) {
        continue;
      }
      if (isPassageIntroLine(trimmed)) {
        state = 'PASSAGE';
        passageTargetRange = null;
        passageLinesBuffer = [trimmed];
      }
      continue;
    }

    // Inside QUESTION_STEM / OPTIONS / METADATA
    if (isMetadataLine(trimmed)) {
      currentBlockLines.push(trimmed);
      state = 'METADATA';
      inEmbeddedList = false;
      continue;
    }

    if (isOptionLineCandidate(trimmed)) {
      currentBlockLines.push(trimmed);
      state = 'OPTIONS';
      inEmbeddedList = false;
      continue;
    }

    if (state === 'QUESTION_STEM') {
      currentBlockLines.push(trimmed);
      // A non-numbered prose line ending with '?' or resuming after a list ends the embedded list sequence
      if (inEmbeddedList && !/^\d{1,3}[\.\)\:]/.test(trimmed) && (trimmed.endsWith('?') || trimmed.length > 60)) {
        inEmbeddedList = false;
      }
    } else if (state === 'OPTIONS' || state === 'METADATA') {
      // Multi-line continuation of the current option / explanation / hint
      currentBlockLines.push(trimmed);
    }
  }

  flushPassageBuffer();
  commitCurrentBlock();

  // Fallback: If no numbered question blocks found, keep paragraphs connected with their following options instead of splitting passages apart
  if (questionBlocks.length === 0) {
    const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 10);
    let pendingLines: string[] = [];
    paragraphs.forEach((p) => {
      const pLines = p
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (pLines.length === 0 || isDocumentMetadata(pLines[0])) return;
      const hasOpts = blockHasOptionsOrKey(pLines);
      if (!hasOpts && (isPassageIntroLine(pLines[0]) || !pLines.some((l) => l.includes('?')))) {
        pendingLines.push(...pLines);
      } else {
        questionBlocks.push({
          sectionType: currentSectionType,
          rawLines: [...pendingLines, ...pLines],
        });
        pendingLines = [];
      }
    });
    if (pendingLines.length > 0) {
      if (questionBlocks.length > 0) {
        questionBlocks[questionBlocks.length - 1].rawLines.push(...pendingLines);
      } else {
        questionBlocks.push({
          sectionType: currentSectionType,
          rawLines: pendingLines,
        });
      }
    }
  }

  const questions: Question[] = [];
  const questionNumbers: number[] = [];
  const warningQuestions: QuestionParseWarning[] = [];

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
    let questionNumber = block.questionNumber ?? index + 1;
    const numMatch = blockLines[0].match(/^(?:(?:Soal|No\.?|Nomor|Pertanyaan|Butir)?\s*(\d{1,3}))[\.\:\)]/i);
    if (numMatch && !block.questionNumber) {
      const parsedNum = parseInt(numMatch[1], 10);
      if (!isNaN(parsedNum)) questionNumber = parsedNum;
    }

    // Collect bullet/circle option lines (e.g. Wayground/Quizizz "○ option", "✓ option", "☐ option") when no lettered options exist
    const bulletOptLines = blockLines.filter((bl) =>
      /^[ \t]*[○●☐☑✓✔□■•][ \t]+\S/.test(bl)
    );
    const hasLetteredOpts = blockLines.some((bl) =>
      /^[ \t]*\*?(?:[A-E][\.\)\:]|[a-e][\.\)\:]|\[[A-Ea-e]\]|\([A-Ea-e]\))[ \t]+\S/.test(bl)
    );
    const blockStandaloneOptLetters = new Set<string>();
    for (const bl of blockLines) {
      const lm = bl.match(/^[ \t]*\*?(?:([A-Ea-e])[\.\)\:]|\[([A-Ea-e])\]|\(([A-Ea-e])\))[ \t]+\S/);
      if (lm) {
        blockStandaloneOptLetters.add((lm[1] || lm[2] || lm[3]).toUpperCase());
      }
    }
    const useBulletFallback = !hasLetteredOpts && bulletOptLines.length >= 2;
    let bulletLetterCode = 65;

    for (const line of blockLines) {
      // Preserve paragraph breaks inside reading passages / question stems
      if (!line.trim()) {
        if (lastField === 'question' && questionText && !questionText.endsWith('\n\n')) {
          questionText += '\n\n';
        }
        continue;
      }

      // Skip Wayground/Quizizz timing metadata header line if it appears standalone right after the number
      const strippedWaygroundMeta = line
        .replace(
          /^\d{1,3}[\.\)\:]\s*(?:MULTIPLE\s+CHOICE|MULTI[- ]?SELECT|CHECKBOX|TRUE\s*\/?\s*FALSE|FILL\s+IN\s+THE\s+BLANK|SHORT\s+ANSWER|OPEN[- ]?ENDED)\b[^\n]*/i,
          ''
        )
        .trim();
      if (
        /^(?:MULTIPLE\s+CHOICE|MULTI[- ]?SELECT|CHECKBOX|TRUE\s*\/?\s*FALSE|FILL\s+IN\s+THE\s+BLANK|SHORT\s+ANSWER|OPEN[- ]?ENDED)(?:\s*[•·|]\s*[^\n]+)?$/i.test(
          line.trim()
        )
      ) {
        continue;
      }
      if (
        line !== strippedWaygroundMeta &&
        strippedWaygroundMeta === '' &&
        !questionText
      ) {
        // Wait for the actual question/passage lines on subsequent lines
        continue;
      }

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
        const markerToken = m[2]
          ? `${m[2]}.`
          : m[3]
          ? `${m[3]})`
          : m[4]
          ? `[${m[4]}]`
          : m[5]
          ? `(${m[5]})`
          : `${m[6]}.`;
        const segRest = m[7] || '';
        if (isLikelyInitialOrName(beforeMatch, segRest, markerToken)) continue;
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
        const isParenOrBracketLower =
          /^\*?[ \t]*(?:[a-e][\)\:]|\[[a-e]\]|\([a-e]\))[ \t]+/.test(line);
        // Avoid treating lowercase "a. ..." continuation inside a question when no uppercase A exists unless line really starts with A/a or unambiguous paren/bracket marker
        const isPlausibleOption =
          rawOptions.length > 0 ||
          letter === 'A' ||
          /[A-E]/.test(rawLetter) ||
          isParenOrBracketLower;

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
            const restSeg = segText.slice(sm.index + sm[0].length);
            const markerRaw = sm[3]
              ? `${sm[3]}.`
              : sm[4]
              ? `${sm[4]})`
              : sm[5]
              ? `[${sm[5]}]`
              : sm[6]
              ? `(${sm[6]})`
              : `${sm[7]}.`;
            if (isLikelyInitialOrName(beforeSeg, restSeg, markerRaw)) continue;
            // If this letter already starts its own standalone option line in the same block, do NOT split mid-sentence prose!
            if (blockStandaloneOptLetters.has(candidateLetter)) continue;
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

      // 4c. Wayground/Quizizz bullet/circle/checkbox option fallback (only when no A-E lettered options exist in this block)
      if (useBulletFallback && bulletLetterCode <= 69) {
        const bulletMatch = line.match(/^[ \t]*([○●☐☑✓✔□■•])[ \t]+(.+)$/);
        if (bulletMatch) {
          const isChecked = /[☑✓✔●■]/.test(bulletMatch[1]);
          const { text: bText, isMarked } = parseOptionSegment(
            isChecked ? '*' : '',
            bulletMatch[2]
          );
          rawOptions.push({
            letter: String.fromCharCode(bulletLetterCode),
            text: bText,
            isMarkedCorrect: isChecked || isMarked,
          });
          bulletLetterCode++;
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
        questionText = questionText.endsWith('\n\n')
          ? questionText + line
          : questionText + '\n' + line;
        lastField = 'question';
      }
    }

    if (!questionText || questionText.trim().length === 0) return;

    // Prepend any matching shared reading passage (e.g. "Bacalah teks berikut untuk menjawab soal nomor 1-25!") without truncating a single word!
    const matchingPassages: string[] = [];
    if (index === 0 && preFirstQuestionPassage.length > 0) {
      matchingPassages.push(...preFirstQuestionPassage);
    }
    for (const rp of rangedPassages) {
      if (passageTargetMatches(rp.target, questionNumber)) {
        matchingPassages.push(rp.text);
      }
    }
    if (matchingPassages.length > 0) {
      const passagePrefix = matchingPassages.join('\n\n').trim();
      if (!questionText.includes(passagePrefix.slice(0, Math.min(40, passagePrefix.length)))) {
        questionText = `${passagePrefix}\n\n${questionText}`;
      }
    }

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
    let correctAnswer = detectedKey || '';
    let acceptableAnswers: string[] | undefined = undefined;
    let matchingPairs: MatchingPair[] | undefined = undefined;
    let hasDetectedKeyOrMark = Boolean(detectedKey.trim());

    // Helper: deduplicate repeated option letters (e.g. faux-bold PDF duplication) and keep A-E slots aligned
    // WITHOUT fabricating placeholder text like "Opsi C", "Opsi D", "Pilihan C", "Pilihan D"!
    const normalizeRawOptions = () => {
      if (rawOptions.length === 0) {
        return {
          finalOpts: [] as string[],
          slotEntries: [] as ({ letter: string; text: string; isMarkedCorrect?: boolean } | null)[],
        };
      }

      const byLetter = new Map<string, { letter: string; text: string; isMarkedCorrect?: boolean }>();
      const overflow: { letter: string; text: string; isMarkedCorrect?: boolean }[] = [];

      for (const opt of rawOptions) {
        const key = opt.letter.toUpperCase();
        const existing = byLetter.get(key);
        if (!existing) {
          byLetter.set(key, { ...opt, letter: key });
        } else {
          const exNorm = existing.text.toLowerCase().replace(/\s+/g, ' ').trim();
          const curNorm = opt.text.toLowerCase().replace(/\s+/g, ' ').trim();
          // Duplicate faux-bold entry -> merge/keep longer version & preserve marked correctness
          if (exNorm === curNorm || exNorm.includes(curNorm)) {
            existing.isMarkedCorrect = existing.isMarkedCorrect || opt.isMarkedCorrect;
          } else if (curNorm.includes(exNorm)) {
            byLetter.set(key, {
              letter: key,
              text: opt.text,
              isMarkedCorrect: existing.isMarkedCorrect || opt.isMarkedCorrect,
            });
          } else {
            overflow.push({ ...opt, letter: key });
          }
        }
      }

      // Place any genuinely distinct overflow options into unused letter slots A-E in order
      for (const ov of overflow) {
        for (let code = 65; code <= 69; code++) {
          const slotKey = String.fromCharCode(code);
          if (!byLetter.has(slotKey)) {
            byLetter.set(slotKey, { ...ov, letter: slotKey });
            break;
          }
        }
      }

      const presentCodes = Array.from(byLetter.keys())
        .map((l) => l.charCodeAt(0))
        .filter((c) => c >= 65 && c <= 69);
      const maxCode = presentCodes.length > 0 ? Math.max(...presentCodes) : 64;
      const targetLen = maxCode >= 65 ? Math.min(5, maxCode - 65 + 1) : 0;

      const finalOpts: string[] = [];
      const slotEntries: ({ letter: string; text: string; isMarkedCorrect?: boolean } | null)[] = [];
      for (let i = 0; i < targetLen; i++) {
        const slotKey = String.fromCharCode(65 + i);
        const entry = byLetter.get(slotKey) || null;
        slotEntries.push(entry);
        // Preserve empty string '' for skipped middle slot so letter alignment (e.g. D stays index 3) is intact without fake placeholder labels
        finalOpts.push(entry ? entry.text : '');
      }

      return { finalOpts, slotEntries };
    };

    if (type === 'complex_multiple_choice') {
      const { finalOpts, slotEntries } = normalizeRawOptions();
      options = finalOpts;

      // Check marked options (*)
      const markedIndices = slotEntries
        .map((o, idx) => (o?.isMarkedCorrect ? idx : -1))
        .filter((idx) => idx >= 0 && idx < options!.length);

      if (markedIndices.length > 0) {
        correctIndices = markedIndices;
        hasDetectedKeyOrMark = true;
      } else {
        const letters = detectedKey.toUpperCase().match(/\b[A-E]\b/g) || [];
        if (letters.length > 0 && options.length > 0) {
          correctIndices = Array.from(
            new Set(letters.map((l) => l.charCodeAt(0) - 65).filter((i) => i < options!.length))
          );
          hasDetectedKeyOrMark = correctIndices.length > 0;
        } else {
          correctIndices = [];
        }
      }
      correctIndex = correctIndices[0] ?? 0;
      correctAnswer = correctIndices
        .map((i) => options![i])
        .filter((val) => Boolean(val && val.trim()))
        .join(', ');
    } else if (type === 'multiple_choice') {
      const { finalOpts, slotEntries } = normalizeRawOptions();
      options = finalOpts;

      // Check marked option first (*)
      const markedIdx = slotEntries.findIndex((o) => Boolean(o?.isMarkedCorrect));
      if (markedIdx >= 0) {
        correctIndex = markedIdx;
        hasDetectedKeyOrMark = true;
      } else if (options.length > 0) {
        // Match explicit letter token (e.g. "B", "B.", "(B)", "Opsi B", "Jawaban B") — NOT arbitrary answer text starting with B/C/D!
        const trimmedKey = detectedKey.trim();
        const letterTokenMatch = trimmedKey.match(/^(?:opsi|pilihan|jawaban|kunci)?\s*[\(\[]?\s*([A-E])\s*[\)\.\]]?$/i);
        const numTokenMatch = trimmedKey.match(/^([0-4])$/);

        if (letterTokenMatch) {
          const idx = letterTokenMatch[1].toUpperCase().charCodeAt(0) - 65;
          correctIndex = idx < options.length ? idx : 0;
          hasDetectedKeyOrMark = idx < options.length;
        } else if (numTokenMatch) {
          const idx = Number(numTokenMatch[1]);
          correctIndex = idx < options.length ? idx : 0;
          hasDetectedKeyOrMark = idx < options.length;
        } else if (trimmedKey) {
          // Check if key matches option text
          const found = options.findIndex(
            (o) => o && o.toLowerCase().trim() === trimmedKey.toLowerCase()
          );
          if (found >= 0) {
            correctIndex = found;
            hasDetectedKeyOrMark = true;
          } else {
            // Check leading option prefix like "B. Jawaban benar"
            const leadingMatch = trimmedKey.match(/^([A-E])[\.\)]\s+/i);
            if (leadingMatch) {
              const idx = leadingMatch[1].toUpperCase().charCodeAt(0) - 65;
              correctIndex = idx < options.length ? idx : 0;
              hasDetectedKeyOrMark = idx < options.length;
            } else {
              correctIndex = 0;
              hasDetectedKeyOrMark = false;
            }
          }
        }
      }
      correctAnswer = options.length > 0 ? options[correctIndex] ?? '' : '';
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
        hasDetectedKeyOrMark = true;
      } else if (keyLow) {
        isTrue = true;
        hasDetectedKeyOrMark = true;
      } else {
        isTrue = true;
        hasDetectedKeyOrMark = false;
      }
      correctAnswer = hasDetectedKeyOrMark ? (isTrue ? 'Benar' : 'Salah') : '';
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

      matchingPairs = parsedPairs;
      correctAnswer =
        matchingPairs.length > 0
          ? matchingPairs.map((p) => `${p.left} ↔ ${p.right}`).join(', ')
          : '';
    } else {
      // fill_blank
      correctAnswer = detectedKey.trim();
      acceptableAnswers = correctAnswer ? [correctAnswer, correctAnswer.toLowerCase()] : [];
    }

    // Clean question text ONLY of explicit standalone metadata lines starting with keyword + ':' or '=' (never truncate mid-sentence quotes!)
    questionText = questionText
      .replace(/^(?:Kunci\s*Jawaban|Jawab(?:an)?\s*Benar|Kunci|Jawaban|Answer|Key|Jwb)[ \t]*[:=][ \t]*.+$/gim, '')
      .replace(/^(?:Pembahasan|Penjelasan|Explanation|Petunjuk|Hint)[ \t]*[:=][ \t]*.+$/gim, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    const builtQuestion: Question = {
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
    };

    const warningReasons = inspectQuestionParseWarnings(builtQuestion, {
      missingKey: !hasDetectedKeyOrMark,
    });
    if (warningReasons.length > 0) {
      warningQuestions.push({
        questionIndex: questions.length,
        questionNumber,
        reasons: warningReasons,
      });
    }

    questionNumbers.push(questionNumber);
    questions.push(builtQuestion);
  });

  const { expectedCount, missingQuestionNumbers } = computeCountComparison(
    questionNumbers,
    questions.length,
    declaredQuestionCount
  );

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
    rawTextPreview: text,
    sourceFileName: fileName,
    detectedCount: questions.length,
    expectedCount,
    missingQuestionNumbers,
    warningQuestions,
    typeBreakdown,
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lsquo;|&rsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&ndash;|&mdash;/gi, '-')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
}

/**
 * Converts HTML produced by mammoth (Word .docx) into structured plain text while preserving:
 * - Ordered list numbering (<ol><li> including type="a" / type="A" / start="n")
 * - Word table rows & multi-column option cells (e.g. <td>A.</td><td><p>...</p></td> or side-by-side options)
 * - Multi-paragraph reading passage breaks (\n\n)
 */
export function extractStructuredTextFromWordHtml(rawHtml: string): string {
  if (!rawHtml) return '';

  let html = rawHtml.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // 1. Convert ordered/unordered lists into explicit numbered/bulleted lines (handling nested lists via stack)
  const listStack: { kind: 'ol' | 'ul'; type: string; counter: number }[] = [];
  html = html.replace(/<\/?(?:ol|ul|li)\b[^>]*>/gi, (tag) => {
    const lower = tag.toLowerCase();
    if (lower.startsWith('<ol')) {
      const typeMatch = tag.match(/\btype\s*=\s*["']?([aAiI1])["']?/i);
      const startMatch = tag.match(/\bstart\s*=\s*["']?(\d+)["']?/i);
      listStack.push({
        kind: 'ol',
        type: typeMatch ? typeMatch[1] : '1',
        counter: startMatch ? Math.max(1, parseInt(startMatch[1], 10)) : 1,
      });
      return '\n';
    }
    if (lower.startsWith('<ul')) {
      listStack.push({ kind: 'ul', type: '', counter: 1 });
      return '\n';
    }
    if (lower.startsWith('</ol') || lower.startsWith('</ul')) {
      listStack.pop();
      return '\n\n';
    }
    if (lower.startsWith('<li')) {
      const top = listStack[listStack.length - 1];
      if (!top) return '\n';
      if (top.kind === 'ol') {
        const idx = top.counter++;
        let marker = `${idx}.`;
        if (top.type === 'a') {
          marker = `${String.fromCharCode(96 + (((idx - 1) % 26) + 1))}.`;
        } else if (top.type === 'A') {
          marker = `${String.fromCharCode(64 + (((idx - 1) % 26) + 1))}.`;
        }
        return `\n${marker} `;
      }
      return '\n• ';
    }
    // </li>
    return '\n';
  });

  // 2. Process HTML tables from innermost to outermost so cells & multi-column options remain intact
  const cleanCellContent = (cellHtml: string): string => {
    const inner = decodeHtmlEntities(
      cellHtml
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(?:p|div|h[1-6])>/gi, '\n')
        .replace(/<[^>]+>/g, '')
    );
    const cellLines = inner
      .split('\n')
      .map((l) => l.replace(/[ \t]+/g, ' ').trim())
      .filter(Boolean);
    if (cellLines.length === 0) return '';
    // Keep internal multi-line option/question starts separated by newline; join wrapped lines within the same cell
    const hasEmbeddedMarkers = cellLines.some(
      (l, i) =>
        i > 0 &&
        /^(?:\*?(?:[A-E][\.\)\:]|[a-e][\)\:]|\[[A-Ea-e]\]|\([A-Ea-e]\))|\d{1,3}[\.\)\:])[ \t]+\S/.test(
          l
        )
    );
    return hasEmbeddedMarkers ? cellLines.join('\n') : cellLines.join(' ');
  };

  const isMarkerOnlyCell = (s: string): boolean =>
    /^\*?(?:[A-Ea-e][\.\)\:]|\([A-Ea-e]\)|\[[A-Ea-e]\])$/.test(s.trim());
  const isNumberOnlyCell = (s: string): boolean =>
    /^(?:(?:No\.?|Nomor|Soal)\s*)?\d{1,3}[\.\)\:]?$/i.test(s.trim());
  const startsWithOptionMarker = (s: string): boolean =>
    /^\*?(?:[A-E][\.\)\:]|[a-e][\)\:]|\[[A-Ea-e]\]|\([A-Ea-e]\))[ \t]+\S/.test(s.trim());

  const processTableBlock = (tableHtml: string): string => {
    const rowMatches = tableHtml.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || [];
    const outputLines: string[] = [];

    for (const rowHtml of rowMatches) {
      const cellMatches = rowHtml.match(/<(?:td|th)\b[^>]*>[\s\S]*?<\/(?:td|th)>/gi) || [];
      const rawCells = cellMatches
        .map((c) => cleanCellContent(c.replace(/^<(?:td|th)\b[^>]*>/i, '').replace(/<\/(?:td|th)>$/i, '')))
        .filter((c) => c.length > 0);

      if (rawCells.length === 0) continue;

      // Merge paired marker+content cells (e.g. <td>A.</td><td>Teks opsi</td> or <td>1</td><td>Pertanyaan</td>)
      const mergedCells: string[] = [];
      for (let i = 0; i < rawCells.length; i++) {
        const cur = rawCells[i];
        const next = rawCells[i + 1];
        if (next && isMarkerOnlyCell(cur)) {
          mergedCells.push(`${cur} ${next}`);
          i++;
        } else if (next && isNumberOnlyCell(cur)) {
          const formattedNum = /[\.\)\:]$/.test(cur) ? cur : `${cur}.`;
          mergedCells.push(`${formattedNum} ${next}`);
          i++;
        } else {
          mergedCells.push(cur);
        }
      }

      const optionCellCount = mergedCells.filter((c) => startsWithOptionMarker(c)).length;
      if (optionCellCount >= 2) {
        // Multi-column option row -> emit each option on its own line so none are merged or lost!
        mergedCells.forEach((c) => outputLines.push(c));
      } else {
        outputLines.push(mergedCells.join(' \t '));
      }
    }

    return `\n${outputLines.join('\n')}\n\n`;
  };

  let prevHtml = '';
  const innerTableRe = /<table\b[^>]*>(?:(?!<table\b)[\s\S])*?<\/table>/gi;
  while (html !== prevHtml && innerTableRe.test(html)) {
    prevHtml = html;
    innerTableRe.lastIndex = 0;
    html = html.replace(innerTableRe, (match) => processTableBlock(match));
  }

  // 3. Convert remaining block elements to newlines preserving double-newline paragraph breaks
  const text = decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(?:p|div|h[1-6]|blockquote)>/gi, '\n\n')
      .replace(/<[^>]+>/g, '')
  );

  return text
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Parse Word (.docx) file using mammoth
 * Uses extractStructuredTextFromWordHtml to keep ordered lists, multi-column tables, and multi-paragraph passages intact.
 */
export async function parseWordDocxFile(file: File): Promise<ParsedFileResult> {
  const arrayBuffer = await file.arrayBuffer();

  let extractedText = '';

  try {
    const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
    extractedText = extractStructuredTextFromWordHtml(htmlResult.value || '');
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
  const len = Math.min(bytes.length, 5_000_000);
  for (let i = 0; i < len; i++) {
    binaryStr += String.fromCharCode(bytes[i]);
  }

  const matches = binaryStr.match(/\(([^()]{1,400})\)\s*T[jJ]/g) || [];
  if (matches.length > 5) {
    return matches
      .map((m) =>
        m
          .replace(/^\(/, '')
          .replace(/\)\s*T[jJ]$/, '')
          .replace(/\\([()\\])/g, '$1')
      )
      .filter((t) => /^[a-zA-Z0-9\s.,?!:;'"()/-]+$/.test(t))
      .join('\n');
  }

  return '';
}

export interface PdfTextItem {
  y: number;
  x: number;
  width: number;
  height: number;
  str: string;
}

/**
 * Reconstructs clean reading-order text from PDF.js text items on a single page:
 * - Deduplicates faux-bold overlapping items tightly
 * - Preserves paragraph spacing (\n\n) based on median line height gap
 * - Detects true 2-column question pages and reads left column top-to-bottom BEFORE right column
 * - Preserves 2-column option alignment (\t) including right-only wrapped continuations
 */
export function reconstructPdfPageText(rawItems: PdfTextItem[]): string {
  if (!rawItems || rawItems.length === 0) return '';

  // 1. Deduplicate faux-bold / shadow-rendered duplicate PDF items at nearly identical (x, y) coordinates
  const items: PdfTextItem[] = [];
  for (const cur of rawItems) {
    const isDuplicate = items.some(
      (prev) =>
        prev.str === cur.str &&
        Math.abs(prev.y - cur.y) <= Math.max(1.5, cur.height * 0.2) &&
        Math.abs(prev.x - cur.x) <= Math.max(1.5, cur.height * 0.2)
    );
    if (!isDuplicate) {
      items.push(cur);
    }
  }

  // Compute approximate page bounds for column analysis
  const minX = Math.min(...items.map((i) => i.x));
  const maxX = Math.max(...items.map((i) => i.x + i.width));
  const pageWidth = Math.max(1, maxX - minX);
  const midX = minX + pageWidth * 0.48;

  // 2. Group into horizontal lines with font-height-aware Y tolerance
  const sortedByY = [...items].sort((a, b) => b.y - a.y);

  const lineGroups: { refY: number; refH: number; items: PdfTextItem[] }[] = [];
  for (const it of sortedByY) {
    let matchedGroup: { refY: number; refH: number; items: PdfTextItem[] } | null = null;
    for (let g = lineGroups.length - 1; g >= Math.max(0, lineGroups.length - 5); g--) {
      const grp = lineGroups[g];
      const tol = Math.max(3.5, Math.min(grp.refH, it.height) * 0.45);
      if (Math.abs(it.y - grp.refY) <= tol) {
        matchedGroup = grp;
        break;
      }
    }
    if (matchedGroup) {
      matchedGroup.items.push(it);
    } else {
      lineGroups.push({ refY: it.y, refH: it.height, items: [it] });
    }
  }

  lineGroups.sort((a, b) => b.refY - a.refY);

  // Helper to serialize one group of items (optionally detecting 2-column tab gap)
  const formatLineItems = (grpItems: PdfTextItem[]): { text: string; startX: number; hasTab: boolean; rightStartX: number | null } => {
    const sorted = [...grpItems].sort((a, b) => a.x - b.x);
    let lineStr = '';
    let prevEnd = 0;
    let prevItem: PdfTextItem | null = null;
    let hasTab = false;
    let rightStartX: number | null = null;

    for (const it of sorted) {
      if (prevItem) {
        if (it.str === prevItem.str && it.x <= prevItem.x + Math.max(2, prevItem.width * 0.35)) {
          continue;
        }
        const gap = it.x - prevEnd;
        const colThreshold = Math.max(24, prevItem.height * 2.2);
        if (gap > colThreshold) {
          lineStr += ' \t ';
          hasTab = true;
          if (rightStartX === null) rightStartX = it.x;
        } else if (gap > Math.max(1.2, prevItem.height * 0.15) && !lineStr.endsWith(' ')) {
          lineStr += ' ';
        }
      }
      lineStr += it.str;
      prevEnd = Math.max(prevEnd, it.x + it.width);
      prevItem = it;
    }

    return {
      text: lineStr.trim(),
      startX: sorted[0]?.x ?? 0,
      hasTab,
      rightStartX,
    };
  };

  // Detect true 2-column question layout (distinct left & right columns containing question starts, separated by a gutter)
  const formattedLines = lineGroups.map((g) => ({
    y: g.refY,
    h: g.refH,
    ...formatLineItems(g.items),
  })).filter((l) => l.text.length > 0);

  let leftQuestionStarts = 0;
  let rightQuestionStarts = 0;
  const qMarkerRe = /^\d{1,3}[\.\)\:]\s+\S/;
  for (const grp of lineGroups) {
    const leftItems = grp.items.filter((i) => i.x + i.width <= midX + 8);
    const rightItems = grp.items.filter((i) => i.x >= midX - 8);
    if (leftItems.length > 0 && rightItems.length > 0) {
      const lTxt = formatLineItems(leftItems).text;
      const rTxt = formatLineItems(rightItems).text;
      if (qMarkerRe.test(lTxt)) leftQuestionStarts++;
      if (qMarkerRe.test(rTxt)) rightQuestionStarts++;
    }
  }

  // Only split the whole page vertically when BOTH columns clearly contain question starts (not 2-column options!)
  if (leftQuestionStarts >= 2 && rightQuestionStarts >= 2) {
    const leftLines = lineGroups
      .map((g) => ({ y: g.refY, h: g.refH, txt: formatLineItems(g.items.filter((i) => i.x + i.width <= midX + 8)).text }))
      .filter((l) => l.txt.length > 0);
    const rightLines = lineGroups
      .map((g) => ({ y: g.refY, h: g.refH, txt: formatLineItems(g.items.filter((i) => i.x >= midX - 8)).text }))
      .filter((l) => l.txt.length > 0);
    const joinWithParaBreaks = (arr: { y: number; h: number; txt: string }[]) => {
      if (arr.length === 0) return '';
      const gaps: number[] = [];
      for (let i = 1; i < arr.length; i++) {
        const g = arr[i - 1].y - arr[i].y;
        if (g > 2 && g < arr[i].h * 4) gaps.push(g);
      }
      gaps.sort((a, b) => a - b);
      const med = gaps.length > 0 ? gaps[Math.floor(gaps.length / 2)] : 14;
      const out: string[] = [arr[0].txt];
      for (let i = 1; i < arr.length; i++) {
        if (arr[i - 1].y - arr[i].y > med * 1.45) out.push('');
        out.push(arr[i].txt);
      }
      return out.join('\n');
    };
    return `${joinWithParaBreaks(leftLines)}\n\n${joinWithParaBreaks(rightLines)}`;
  }

  // Normal single-column (possibly with 2-column options!) flow with paragraph break preservation
  const yGaps: number[] = [];
  for (let i = 1; i < formattedLines.length; i++) {
    const gap = formattedLines[i - 1].y - formattedLines[i].y;
    if (gap > 2 && gap < formattedLines[i].h * 4) {
      yGaps.push(gap);
    }
  }
  yGaps.sort((a, b) => a - b);
  const medianLineGap = yGaps.length > 0 ? yGaps[Math.floor(yGaps.length / 2)] : 14;

  const outLines: string[] = [];
  let activeRightColX: number | null = null;

  for (let i = 0; i < formattedLines.length; i++) {
    const cur = formattedLines[i];
    if (i > 0) {
      const yGap = formattedLines[i - 1].y - cur.y;
      if (yGap > medianLineGap * 1.45) {
        outLines.push('');
        activeRightColX = null;
      }
    }

    if (cur.hasTab && cur.rightStartX !== null) {
      activeRightColX = cur.rightStartX;
      outLines.push(cur.text);
    } else if (
      activeRightColX !== null &&
      cur.startX >= activeRightColX - 18 &&
      Math.abs(cur.startX - activeRightColX) <= pageWidth * 0.25
    ) {
      // Right-column-only wrapped option continuation! Prefix with '\t' so de-interleaver appends it to right option
      outLines.push(`\t${cur.text}`);
    } else {
      outLines.push(cur.text);
      if (qMarkerRe.test(cur.text)) {
        activeRightColX = null;
      }
    }
  }

  return outLines.join('\n').trim();
}

/**
 * Parse PDF file (.pdf)
 * Uses reconstructPdfPageText (PDF.js) with server-side pdf-parse fallback and picks the richer extraction if needed.
 */
export async function parsePdfDocumentFile(file: File): Promise<ParsedFileResult> {
  const arrayBuffer = await file.arrayBuffer();
  let fullText = '';

  try {
    const pdfjsLib = await loadPdfJs();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdfDoc = await loadingTask.promise;

    const pagesText: string[] = [];
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();

      const rawItems: PdfTextItem[] = [];
      for (const item of textContent.items as any[]) {
        const str = cleanStr(item.str);
        if (!str) continue;
        const x = item.transform ? Number(item.transform[4]) : 0;
        const y = item.transform ? Number(item.transform[5]) : 0;
        const fontSize = item.transform
          ? Math.abs(Number(item.transform[0])) || Math.abs(Number(item.transform[3])) || 10
          : 10;
        const width = Number(item.width) || 0;
        const height = Number(item.height) || fontSize;
        rawItems.push({ x, y, width, height, str });
      }

      const pageText = reconstructPdfPageText(rawItems);
      if (pageText) {
        pagesText.push(pageText);
      }
    }
    fullText = pagesText.join('\n\n');
  } catch (pdfJsErr) {
    console.warn('PDF.js reading failed, attempting server-side extractor:', pdfJsErr);
  }

  // If PDF.js failed OR returned suspiciously tiny text, also try server-side pdf-parse extraction
  if (!fullText || fullText.trim().length < 80) {
    const serverText = await extractPdfTextViaServer(file);
    if (serverText && serverText.trim().length > fullText.trim().length) {
      fullText = serverText;
    }
  }

  // Last-resort client binary fallback
  if (!fullText || fullText.trim().length < 15) {
    fullText = extractTextFromPdfBufferFallback(arrayBuffer);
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
