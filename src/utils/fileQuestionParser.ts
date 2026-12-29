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
      let correctAnswer = rawKey || optA || 'Benar';
      let acceptableAnswers: string[] | undefined = undefined;
      let matchingPairs: MatchingPair[] | undefined = undefined;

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
          return ['Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D'];
        }
        const targetLen = Math.min(5, Math.max(4, lastNonEmpty + 1));
        const built: string[] = [];
        for (let i = 0; i < targetLen; i++) {
          built.push(rawList[i] || `Pilihan ${String.fromCharCode(65 + i)}`);
        }
        return built;
      };

      if (type === 'complex_multiple_choice') {
        options = buildSpreadsheetOptions();

        const letters = rawKey.toUpperCase().match(/\b[A-E]\b/g) || [];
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
        options = buildSpreadsheetOptions();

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

  // Detect reading-passage directive headers like "Bacalah teks berikut untuk menjawab soal nomor 1-3!"
  const parsePassageRangeHeader = (line: string): { start: number; end: number } | null => {
    const t = line.trim();
    if (
      !/(?:bacalah|perhatikan|simaklah|cermati|teks|paragraf|bacaan|puisi|dialog|surat|cerita|kutipan|tabel|gambar|infografis|pantun)\b/i.test(
        t
      )
    ) {
      return null;
    }
    const rangeMatch = t.match(
      /(?:soal|nomor|no\.?)\s*(\d{1,3})\s*(?:-|–|—|s\.?\s*d\.?|sampai|hingga)\s*(\d{1,3})/i
    );
    if (rangeMatch) {
      const a = parseInt(rangeMatch[1], 10);
      const b = parseInt(rangeMatch[2], 10);
      if (!isNaN(a) && !isNaN(b) && b >= a && b - a <= 20) {
        return { start: a, end: b };
      }
    }
    return null;
  };

  const isPassageIntroLine = (line: string): boolean => {
    const t = line.trim();
    return (
      /(?:^|\s)(?:bacalah|perhatikan|simaklah|cermatilah|cermati)\s+(?:teks|paragraf|bacaan|puisi|dialog|percakapan|surat|cerita|dongeng|kutipan|wacana|pantun|tabel|gambar|infografis|data|kalimat|pernyataan|penggalan|ilustrasi)\b/i.test(
        t
      ) && t.length <= 180
    );
  };

  const isEmbeddedListLeadIn = (prevLine: string): boolean => {
    const t = prevLine.trim();
    if (!t) return false;
    return (
      /[:：]\s*$/.test(t) ||
      /(?:perhatikan|bacalah|cermati|amati)\s+(?:pernyataan|kalimat|data|tabel|ciri|langkah|hal|urutan|fakta|contoh|poin)\b/i.test(
        t
      ) ||
      /(?:pernyataan|kalimat|langkah|ciri|hal|poin)\s+(?:berikut|di\s+bawah)\b/i.test(t)
    );
  };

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
    blockLines.some(
      (bl) =>
        /^[ \t]*\*?(?:[A-E][\.\)\:]|[a-e][\)\:]|\[[A-Ea-e]\]|\([A-Ea-e]\)|[○●☐☑✓□])[ \t]+\S/.test(
          bl
        ) ||
        /^(?:Kunci\s*Jawaban|Jawab(?:an)?\s*Benar|Kunci|Jawaban|Answer|Key|Jwb)[ \t]*[:=]/i.test(
          bl
        )
    );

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
  let currentQuestionNum: number | null = null;
  let sectionJustChanged = false;
  let hasFoundFirstQuestion = false;

  // Reading passages that appear BEFORE question 1 or BETWEEN questions for a question range (e.g. "nomor 1-3")
  let collectingPassage = false;
  let passageLinesBuffer: string[] = [];
  let passageTargetRange: { start: number; end: number } | null = null;
  const rangedPassages: { start: number; end: number; text: string }[] = [];
  let preFirstQuestionPassage: string[] = [];

  const flushPassageBuffer = () => {
    if (passageLinesBuffer.length === 0) return;
    const joined = passageLinesBuffer.join('\n').trim();
    if (!joined) {
      passageLinesBuffer = [];
      collectingPassage = false;
      passageTargetRange = null;
      return;
    }
    if (passageTargetRange) {
      rangedPassages.push({ ...passageTargetRange, text: joined });
    } else if (!hasFoundFirstQuestion) {
      preFirstQuestionPassage.push(joined);
    } else {
      // Attach orphaned inter-question passage to the next question
      rangedPassages.push({
        start: (currentQuestionNum ?? questionBlocks.length) + 1,
        end: (currentQuestionNum ?? questionBlocks.length) + 1,
        text: joined,
      });
    }
    passageLinesBuffer = [];
    collectingPassage = false;
    passageTargetRange = null;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // 1. Check if this line is a Section Header
    const sectionType = isSectionHeader(trimmed);
    if (sectionType) {
      flushPassageBuffer();
      if (currentBlockLines.length > 0) {
        questionBlocks.push({
          questionNumber: currentQuestionNum ?? undefined,
          sectionType: currentSectionType,
          rawLines: currentBlockLines,
        });
        currentBlockLines = [];
      }
      currentSectionType = sectionType;
      currentQuestionNum = null;
      sectionJustChanged = true;
      continue;
    }

    // 2. Check standalone reading-passage header BETWEEN questions (after the current question already has options/key)
    const passageRange = parsePassageRangeHeader(trimmed);
    if (
      passageRange &&
      (!hasFoundFirstQuestion || blockHasOptionsOrKey(currentBlockLines)) &&
      !isQuestionStart(trimmed)
    ) {
      flushPassageBuffer();
      if (currentBlockLines.length > 0) {
        questionBlocks.push({
          questionNumber: currentQuestionNum ?? undefined,
          sectionType: currentSectionType,
          rawLines: currentBlockLines,
        });
        currentBlockLines = [];
      }
      collectingPassage = true;
      passageTargetRange = passageRange;
      passageLinesBuffer = [trimmed];
      continue;
    }

    // 3. Check Question Start (with smart protection for embedded numbered lists inside reading passages!)
    const candidateStartsQuestion = isQuestionStart(trimmed);
    if (candidateStartsQuestion) {
      const candNum = extractLeadingQuestionNumber(trimmed);
      const prevLineInBlock =
        currentBlockLines.length > 0 ? currentBlockLines[currentBlockLines.length - 1] : '';
      const currentHasOptsOrKey = blockHasOptionsOrKey(currentBlockLines);

      // Protect embedded numbered lists inside an unfinished question block (no options/key yet):
      // e.g. "5. Perhatikan pernyataan berikut:\n1. Cepat\n2. Tepat\nPernyataan yang benar..."
      const looksLikeEmbeddedList =
        hasFoundFirstQuestion &&
        currentBlockLines.length > 0 &&
        !sectionJustChanged &&
        !currentHasOptsOrKey &&
        candNum !== null &&
        currentQuestionNum !== null &&
        ((candNum === 1 && currentQuestionNum > 1) ||
          (candNum <= currentQuestionNum && isEmbeddedListLeadIn(prevLineInBlock)) ||
          (candNum < currentQuestionNum && candNum <= 6 && !/MULTIPLE\s+CHOICE|TRUE\s*\/?\s*FALSE|FILL\s+IN/i.test(trimmed)));

      if (looksLikeEmbeddedList) {
        currentBlockLines.push(trimmed);
        continue;
      }

      flushPassageBuffer();
      hasFoundFirstQuestion = true;
      sectionJustChanged = false;
      if (currentBlockLines.length > 0) {
        questionBlocks.push({
          questionNumber: currentQuestionNum ?? undefined,
          sectionType: currentSectionType,
          rawLines: currentBlockLines,
        });
      }
      currentBlockLines = [trimmed];
      currentQuestionNum = candNum ?? questionBlocks.length + 1;
    } else if (collectingPassage) {
      passageLinesBuffer.push(trimmed);
    } else if (!hasFoundFirstQuestion) {
      if (isDocumentMetadata(trimmed)) {
        continue;
      }
      // Preserve pre-Q1 reading passages instead of silently discarding them!
      if (isPassageIntroLine(trimmed) || passageLinesBuffer.length > 0) {
        collectingPassage = true;
        passageLinesBuffer.push(trimmed);
      }
    } else {
      if (currentBlockLines.length > 0) {
        currentBlockLines.push(trimmed);
      }
    }
  }

  flushPassageBuffer();
  if (currentBlockLines.length > 0) {
    questionBlocks.push({
      questionNumber: currentQuestionNum ?? undefined,
      sectionType: currentSectionType,
      rawLines: currentBlockLines,
    });
  }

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
      /^[ \t]*\*?(?:[A-E][\.\)\:]|[a-e][\)\:]|\[[A-Ea-e]\]|\([A-Ea-e]\))[ \t]+\S/.test(bl)
    );
    const useBulletFallback = !hasLetteredOpts && bulletOptLines.length >= 2;
    let bulletLetterCode = 65;

    for (const line of blockLines) {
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
        questionText += '\n' + line;
        lastField = 'question';
      }
    }

    if (!questionText || questionText.trim().length === 0) return;

    // Prepend any matching shared reading passage (e.g. "Bacalah teks berikut untuk menjawab soal nomor 1-3!") without truncating a single word!
    const matchingPassages: string[] = [];
    if (index === 0 && preFirstQuestionPassage.length > 0) {
      matchingPassages.push(...preFirstQuestionPassage);
    }
    for (const rp of rangedPassages) {
      if (questionNumber >= rp.start && questionNumber <= rp.end) {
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
    let correctAnswer = detectedKey || 'A';
    let acceptableAnswers: string[] | undefined = undefined;
    let matchingPairs: MatchingPair[] | undefined = undefined;

    // Helper: deduplicate repeated option letters (e.g. faux-bold PDF duplication) and keep A-E slots aligned!
    const normalizeRawOptions = () => {
      if (rawOptions.length === 0) {
        return {
          finalOpts: ['Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D'],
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
      const maxCode = presentCodes.length > 0 ? Math.max(...presentCodes) : 68;
      const targetLen = Math.min(5, Math.max(4, maxCode - 65 + 1));

      const finalOpts: string[] = [];
      const slotEntries: ({ letter: string; text: string; isMarkedCorrect?: boolean } | null)[] = [];
      for (let i = 0; i < targetLen; i++) {
        const slotKey = String.fromCharCode(65 + i);
        const entry = byLetter.get(slotKey) || null;
        slotEntries.push(entry);
        finalOpts.push(entry ? entry.text : `Pilihan ${slotKey}`);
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
      } else {
        const letters = detectedKey.toUpperCase().match(/\b[A-E]\b/g) || [];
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
      const { finalOpts, slotEntries } = normalizeRawOptions();
      options = finalOpts;

      // Check marked option first (*)
      const markedIdx = slotEntries.findIndex((o) => Boolean(o?.isMarkedCorrect));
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

    // Clean question text ONLY of explicit standalone metadata lines starting with keyword + ':' or '=' (never truncate mid-sentence quotes!)
    questionText = questionText
      .replace(/^(?:Kunci\s*Jawaban|Jawab(?:an)?\s*Benar|Kunci|Jawaban|Answer|Key|Jwb)[ \t]*[:=][ \t]*.+$/gim, '')
      .replace(/^(?:Pembahasan|Penjelasan|Explanation|Petunjuk|Hint)[ \t]*[:=][ \t]*.+$/gim, '')
      .replace(/\n{3,}/g, '\n\n')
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

/**
 * Parse PDF file (.pdf)
 * Deduplicates faux-bold/overlapping text items, uses font-scaled line tolerance,
 * and preserves horizontal column gaps so 2-column options remain cleanly separated.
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
        width: number;
        height: number;
        str: string;
      }

      const rawItems: TextLineItem[] = [];

      for (const item of textContent.items as any[]) {
        const str = cleanStr(item.str);
        if (!str) continue;
        const x = item.transform ? Number(item.transform[4]) : 0;
        const y = item.transform ? Number(item.transform[5]) : 0;
        const fontSize = item.transform ? Math.abs(Number(item.transform[0])) || Math.abs(Number(item.transform[3])) || 10 : 10;
        const width = Number(item.width) || 0;
        const height = Number(item.height) || fontSize;
        rawItems.push({ x, y, width, height, str });
      }

      // 1. Deduplicate faux-bold / shadow-rendered duplicate PDF items at nearly identical (x, y) coordinates
      const items: TextLineItem[] = [];
      for (const cur of rawItems) {
        const isDuplicate = items.some(
          (prev) =>
            prev.str === cur.str &&
            Math.abs(prev.y - cur.y) <= Math.max(2.5, cur.height * 0.25) &&
            Math.abs(prev.x - cur.x) <= Math.max(2.5, cur.height * 0.25)
        );
        if (!isDuplicate) {
          items.push(cur);
        }
      }

      // 2. Group into horizontal lines with font-height-aware Y tolerance
      items.sort((a, b) => b.y - a.y);

      const lineGroups: { refY: number; refH: number; items: TextLineItem[] }[] = [];
      for (const it of items) {
        let matchedGroup: { refY: number; refH: number; items: TextLineItem[] } | null = null;
        for (let g = lineGroups.length - 1; g >= Math.max(0, lineGroups.length - 5); g--) {
          const grp = lineGroups[g];
          const tol = Math.max(4, Math.min(grp.refH, it.height) * 0.45);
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

      let pageText = '';
      for (const grp of lineGroups) {
        grp.items.sort((a, b) => a.x - b.x);
        let lineStr = '';
        let prevEnd = 0;
        let prevItem: TextLineItem | null = null;

        for (const it of grp.items) {
          if (prevItem) {
            // Skip overlapping identical substring artifact (partial faux-bold)
            if (it.str === prevItem.str && it.x <= prevItem.x + Math.max(3, prevItem.width * 0.35)) {
              continue;
            }
            const gap = it.x - prevEnd;
            const colThreshold = Math.max(18, prevItem.height * 1.8);
            if (gap > colThreshold) {
              lineStr += ' \t ';
            } else if (gap > Math.max(1.2, prevItem.height * 0.15) && !lineStr.endsWith(' ')) {
              lineStr += ' ';
            }
          }
          lineStr += it.str;
          prevEnd = Math.max(prevEnd, it.x + it.width);
          prevItem = it;
        }

        if (lineStr.trim()) {
          pageText += lineStr.trim() + '\n';
        }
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
