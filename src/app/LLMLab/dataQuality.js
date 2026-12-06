// Lesson 14: the Gopher quality rules (Rae et al., 2021), as in
// lesson14_data/web_pipeline.py. Each rule reports its measured value.
const STOP = ['the', 'be', 'to', 'of', 'and', 'that', 'have', 'with'];

export function gopherChecks(doc) {
  const words = doc.split(/\s+/).filter(Boolean);
  const lines = doc.split('\n').filter((l) => l.trim());
  const n = words.length || 1;
  const nl = lines.length || 1;
  const mean = words.reduce((s, w) => s + w.length, 0) / n;
  const symbols = ((doc.match(/#/g) || []).length + (doc.match(/\.\.\./g) || []).length) / n;
  const bullets = lines.filter((l) => /^\s*[•\-*]/.test(l)).length / nl;
  const ellipsis = lines.filter((l) => /(\.\.\.|…)\s*$/.test(l)).length / nl;
  const alpha = words.filter((w) => /[a-zA-Z]/.test(w)).length / n;
  const lower = new Set(words.map((w) => w.toLowerCase()));
  const stop = STOP.filter((s) => lower.has(s)).length;
  return [
    { rule: 'Between 50 and 100,000 words', value: `${words.length} words`, pass: words.length >= 50 && words.length <= 100000 },
    { rule: 'Mean word length 3 to 10', value: mean.toFixed(1), pass: mean >= 3 && mean <= 10 },
    { rule: 'Symbols (# and ...) under 10% of words', value: `${(symbols * 100).toFixed(0)}%`, pass: symbols <= 0.1 },
    { rule: 'At most 90% of lines are bullets', value: `${(bullets * 100).toFixed(0)}%`, pass: bullets <= 0.9 },
    { rule: 'At most 30% of lines end in ...', value: `${(ellipsis * 100).toFixed(0)}%`, pass: ellipsis <= 0.3 },
    { rule: 'At least 80% of words contain a letter', value: `${(alpha * 100).toFixed(0)}%`, pass: alpha >= 0.8 },
    { rule: 'At least 2 of: the, be, to, of, and, that, have, with', value: `${stop} found`, pass: stop >= 2 },
  ];
}
