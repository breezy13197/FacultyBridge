// Shared synthetic RTF snippets for the ExamBridge and QuestionBridge charset checks.
// Word writes letters outside Western European as escaped bytes (\'hh) in a font
// whose font-table entry names its charset (\fcharsetN). Each byte must be read with
// that charset's Windows code page. Synthetic text only.

// Font-table entries written the way Word writes them: \fbidi, a family, \fcharset,
// \fprq, and sometimes a nested {\*\panose ...} group.
export const fonts = [
  String.raw`{\f0\froman\fcharset0\fprq2{\*\panose 02020603050405020304}Times New Roman;}`,
  String.raw`{\f1\fswiss\fcharset0\fprq2 Arial;}`,
  String.raw`{\f1312\fbidi \fswiss\fcharset161\fprq2 Arial Greek;}`,
  String.raw`{\f1313\fbidi \fswiss\fcharset162\fprq2 Arial Tur;}`,
  String.raw`{\f1314\fbidi \fswiss\fcharset163\fprq2 Arial (Vietnamese);}`,
  String.raw`{\f1315\fbidi \fswiss\fcharset177\fprq2 Arial (Hebrew);}`,
  String.raw`{\f1316\fbidi \fswiss\fcharset178\fprq2 Arial (Arabic);}`,
  String.raw`{\f1317\fbidi \fswiss\fcharset186\fprq2 Arial Baltic;}`,
  String.raw`{\f1311\fbidi \fswiss\fcharset204\fprq2 Arial Cyr;}`,
  String.raw`{\f1310\fbidi \fswiss\fcharset238\fprq2 Arial CE;}`,
].join('');

// Each line: the RTF as Word writes it, and what a faculty member should read.
export const samples = [
  ['Greek', String.raw`{\f1312 \'e2}-lactam and {\f1312 \'e1\'ec}g`, 'β-lactam and αμg'],
  ['Turkish', String.raw`{\f1313 I\'fe\'fdk}`, 'Işık'],
  ['Vietnamese', String.raw`{\f1314 C\'f5}`, 'Cơ'],
  ['Hebrew', String.raw`{\f1315 \'f9\'ec\'e5\'ed}`, 'שלום'],
  ['Arabic', String.raw`{\f1316 \'d3\'e1\'c7\'e3}`, 'سلام'],
  ['Baltic', String.raw`{\f1317 \'c0\'feuolas}`, 'Ąžuolas'],
  ['Cyrillic', String.raw`{\f1311 \'c1\'e5\'eb\'ee\'ea}`, 'Белок'],
  ['Central European', String.raw`{\f1310 \'c8e\'9atina}`, 'Čeština'],
  // Ordinary Western text stays Windows-1252, including right after a Greek group
  // closes (the font returns to the surrounding one).
  ['Western after a Greek group', String.raw`{\f1 caf\'e9 }{\f1312 \'e2}\'e9 \'93x\'94`, 'café βé “x”'],
  // \plain resets the font to the document default (\deff0).
  ['Western after plain', String.raw`\f1312 \'e2\plain  caf\'e9`, 'β café'],
];
