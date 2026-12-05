// ExamBridge decoding of escaped bytes (\'hh) in fonts that use a non-Western charset.
// When Word re-saves an ExamSoft RTF export, it can write Greek, Cyrillic, and other
// letters as single bytes in a font whose font-table entry names its charset, e.g.
// {\f1312\fbidi \fswiss\fcharset161\fprq2 Arial Greek;} then {\f1312 \'e2}. That byte
// must be read with the font's Windows code page (0xE2 is "β" in Windows-1253), not
// always as Windows-1252 ("â"). Text in ordinary fonts keeps Windows-1252.
// Synthetic quiz only.
import { test, expect } from './fixtures.js';
import { fonts, samples } from './rtf-charset-samples.js';

const rtf = String.raw`{\rtf1\adeflang1025\ansi\ansicpg1252\uc1\deff0{\fonttbl${fonts}}` + String.raw`
{\colortbl;\red0\green0\blue0;}{\*\generator Microsoft Word;}
\pard\plain Synthetic Quiz - Confidential\par
# of Questions: 1\par
\par
\pard\plain Question #: 1\par
\par
Which drug class is a {\f1312 \'e2}-lactam?\par
A. One\par
B. Two\par
\par
Item ID: 900001 / 1\par
Item Weight: 1.0\par
\par
` + samples.map(([, source]) => `${source}\\par\n`).join('') + '}';

test('ExamBridge reads escaped bytes with the code page of each font\'s charset', async ({ page, openTool }) => {
  await openTool('exambridge');
  const result = await page.evaluate(source => {
    const qa = window.__ExamBridgeQA;
    const text = qa.rtfToText(source);
    const exam = qa.parseExam(text, 'synthetic-quiz.doc');
    return { lines: text.split('\n').map(l => l.trim()), stem: exam.questions[0].stem };
  }, rtf);
  expect(result.stem).toBe('Which drug class is a β-lactam?');
  for (const [name, , expected] of samples) {
    expect(result.lines, `${name} text`).toContain(expected);
  }
});
