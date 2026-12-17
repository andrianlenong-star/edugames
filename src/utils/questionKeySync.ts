import { Question, QuizSet } from '../types';

function cleanLeakedOptions(options: string[]): string[] {
  return options.filter((opt) => !/^correctIndex\s*:\s*\d+$/i.test(opt.trim()));
}

/**
 * Resolves the authoritative 0-based correctIndex for a single-choice (multiple_choice) question.
 * Priority:
 * 1. If correctIndex is valid AND options[correctIndex] matches correctAnswer (or correctAnswer is empty), use correctIndex.
 * 2. If correctAnswer matches one of the options (case-insensitive trimmed), use that option's index!
 *    (Fixes legacy AI-generated / imported questions where correctIndex defaulted to 0 while correctAnswer held the real answer.)
 * 3. Otherwise fall back to valid correctIndex, or 0.
 */
export function resolveMultipleChoiceCorrectIndex(
  q: Pick<Question, 'options' | 'correctIndex' | 'correctAnswer'>
): number {
  const opts = q.options && q.options.length > 0 ? cleanLeakedOptions(q.options) : [];
  if (opts.length === 0) return 0;

  const ansNorm = (q.correctAnswer || '').trim().toLowerCase();
  const hasValidIdx =
    typeof q.correctIndex === 'number' &&
    Number.isInteger(q.correctIndex) &&
    q.correctIndex >= 0 &&
    q.correctIndex < opts.length;

  if (hasValidIdx) {
    const idxOptNorm = (opts[q.correctIndex!] || '').trim().toLowerCase();
    if (!ansNorm || idxOptNorm === ansNorm) {
      return q.correctIndex!;
    }
  }

  if (ansNorm) {
    const foundIdx = opts.findIndex((o) => o.trim().toLowerCase() === ansNorm);
    if (foundIdx !== -1) {
      return foundIdx;
    }
  }

  return hasValidIdx ? q.correctIndex! : 0;
}

/**
 * Resolves the authoritative correctIndices for complex_multiple_choice questions.
 */
export function resolveComplexMultipleChoiceIndices(
  q: Pick<Question, 'options' | 'correctIndices' | 'correctIndex' | 'correctAnswer'>
): number[] {
  const opts = q.options && q.options.length > 0 ? cleanLeakedOptions(q.options) : [];
  if (opts.length === 0) return [0];

  if (Array.isArray(q.correctIndices) && q.correctIndices.length > 0) {
    const valid = Array.from(
      new Set(q.correctIndices.filter((i) => typeof i === 'number' && i >= 0 && i < opts.length))
    ).sort((a, b) => a - b);
    if (valid.length > 0) return valid;
  }

  if (q.correctAnswer) {
    const expectedParts = q.correctAnswer
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const matchedIndices = opts
      .map((o, idx) => (expectedParts.includes(o.trim().toLowerCase()) ? idx : -1))
      .filter((idx) => idx >= 0);
    if (matchedIndices.length > 0) {
      return Array.from(new Set(matchedIndices)).sort((a, b) => a - b);
    }
  }

  if (typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < opts.length) {
    return [q.correctIndex];
  }

  return [0];
}

/**
 * Ensures a question's correctIndex / correctIndices / isTrue and correctAnswer are internally consistent.
 */
export function normalizeQuestionKeys(q: Question): Question {
  if (!q) return q;

  if (q.type === 'multiple_choice' && Array.isArray(q.options) && q.options.length > 0) {
    const cleanedOpts = cleanLeakedOptions(q.options);
    const opts = cleanedOpts.length > 0 ? cleanedOpts : q.options;
    const resolvedIdx = resolveMultipleChoiceCorrectIndex({
      options: opts,
      correctIndex: q.correctIndex,
      correctAnswer: q.correctAnswer,
    });
    const matchedText = opts[resolvedIdx];
    const ansMatchesAny = opts.some(
      (o) => o.trim().toLowerCase() === (q.correctAnswer || '').trim().toLowerCase()
    );
    const resolvedAnswer =
      ansMatchesAny || !q.correctAnswer
        ? matchedText ?? q.correctAnswer ?? ''
        : q.correctAnswer;

    return {
      ...q,
      options: opts,
      correctIndex: resolvedIdx,
      correctAnswer: resolvedAnswer,
    };
  }

  if (q.type === 'complex_multiple_choice' && Array.isArray(q.options) && q.options.length > 0) {
    const cleanedOpts = cleanLeakedOptions(q.options);
    const opts = cleanedOpts.length > 0 ? cleanedOpts : q.options;
    const resolvedIndices = resolveComplexMultipleChoiceIndices({
      options: opts,
      correctIndices: q.correctIndices,
      correctIndex: q.correctIndex,
      correctAnswer: q.correctAnswer,
    });
    const resolvedAnswer = resolvedIndices
      .map((i) => opts[i])
      .filter(Boolean)
      .join(', ');

    return {
      ...q,
      options: opts,
      correctIndices: resolvedIndices,
      correctIndex: resolvedIndices[0] ?? 0,
      correctAnswer: resolvedAnswer || q.correctAnswer,
    };
  }

  if (q.type === 'true_false') {
    const ansLower = (q.correctAnswer || '').trim().toLowerCase();
    const isTrueVal =
      typeof q.isTrue === 'boolean'
        ? ansLower === 'benar' || ansLower === 'salah'
          ? q.isTrue
          : q.isTrue
        : ansLower !== 'salah' && ansLower !== 'false';
    return {
      ...q,
      isTrue: isTrueVal,
      correctAnswer: isTrueVal ? 'Benar' : 'Salah',
    };
  }

  return q;
}

export function normalizeQuizQuestions(quiz: QuizSet): QuizSet {
  if (!quiz || !Array.isArray(quiz.questions)) return quiz;
  return {
    ...quiz,
    questions: quiz.questions.map(normalizeQuestionKeys),
  };
}
