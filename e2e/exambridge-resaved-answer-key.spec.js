// ExamBridge answer-key detection when an ExamSoft RTF export has been opened and
// re-saved in Microsoft Word. ExamSoft marks the keyed answer with a checkmark
// (\u10003). Word rewrites the checkmark's fallback character as an escaped byte
// (\u10003\'3f) instead of a plain "?", and the reader must skip that fallback
// either way so the line still reads "✓C." and the key is detected.
// Synthetic quiz only.
import { test, expect } from './fixtures.js';

const question = (n, check) => String.raw`\pard\plain Question #: ${n}\par
\par
Synthetic question ${n}?\par
A. One\par
B. Two\par
{\f45 ${check}}{\f1 C. Three}\par
D. Four\par
\par
Item ID: 90000${n} / 1\par
Item Weight: 1.0\par
`;

const rtf = (check) => String.raw`{\rtf1\ansi\ansicpg1252\uc1\deff0{\fonttbl{\f0 Times New Roman;}{\f1 Arial;}{\f45 Segoe UI Symbol;}}
Synthetic Quiz - Confidential\par
# of Questions: 2\par
\par
` + question(1, check) + question(2, check) + '}';

const layouts = {
  // As ExamSoft writes it: a plain "?" fallback after the checkmark.
  'unopened ExamSoft export': '\\u10003 ?',
  // As Word writes it after the file is opened and saved.
  'export re-saved in Word': "\\u10003\\'3f",
};

for (const [name, check] of Object.entries(layouts)) {
  test(`ExamBridge detects the keyed answer in an ${name}`, async ({ page, openTool }) => {
    await openTool('exambridge');
    const result = await page.evaluate(source => {
      const qa = window.__ExamBridgeQA;
      const exam = qa.evaluateExam(qa.parseExam(qa.rtfToText(source), 'synthetic-quiz.doc'));
      return {
        keys: exam.questions.map(q => q.options.filter(o => o.correct).map(o => o.label).join('')),
        optionC: exam.questions.map(q => (q.options.find(o => o.label === 'C') || {}).text),
        answerKeyRule: exam.rules.answerKey.level,
      };
    }, rtf(check));
    expect(result.keys).toEqual(['C', 'C']);
    expect(result.optionC).toEqual(['Three', 'Three']);
    expect(result.answerKeyRule).toBe('pass');
  });
}
