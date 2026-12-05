// QuestionBridge decoding of escaped bytes (\'hh) in a legacy ExamSoft .rtf that Word
// re-saved with Greek, Cyrillic, and other letters in fonts with a non-Western charset.
// Each byte must be read with the code page of its font's \fcharset (0xE2 in a Greek
// font is "β", not "â"). Text in ordinary fonts keeps Windows-1252. Synthetic quiz only.
import { test, expect } from './fixtures.js';
import { fonts, samples } from './rtf-charset-samples.js';

const header = String.raw`{\rtf1\adeflang1025\ansi\ansicpg1252\uc1\deff0{\fonttbl${fonts}}` + String.raw`
{\colortbl;\red0\green0\blue0;}{\*\generator Microsoft Word;}
`;
// One question whose stem has a Greek letter, checked as the parsed question stem.
const question = header + String.raw`\pard\plain \f1 1. Which drug class is a {\f1312 \'e2}-lactam?\par
*a. One\par
b. Two\par
\par
}`;
// The sample lines, checked as plain text (after the last answer they would join the stem).
const sampleText = header + samples.map(([, source]) => `${source}\\par\n`).join('') + '}';

test('QuestionBridge reads escaped bytes in a legacy .rtf with the code page of each font\'s charset', async ({ page, openTool }) => {
  await openTool('questionbridge');
  const result = await page.evaluate(([q, text]) => ({
    stem: parseExamsoftRtf(q, 'synthetic.rtf').questions[0].stem,
    lines: rtfToPlainText(text).split('\n').map(l => l.trim()),
  }), [question, sampleText]);
  expect(result.stem).toBe('Which drug class is a β-lactam?');
  for (const [name, , expected] of samples) {
    expect(result.lines, `${name} text`).toContain(expected);
  }
});
