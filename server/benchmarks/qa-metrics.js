// SQuAD-style normalization, exact match and multiset token F1.
export function normalizeAnswer(text) {
  return String(text ?? '').toLowerCase().replace(/[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/g, '').replace(/\b(a|an|the)\b/g, ' ').replace(/\s+/g, ' ').trim();
}
export function scoreAnswer(prediction, references) {
  const p = normalizeAnswer(prediction);
  const scores = references.map(reference => {
    const r = normalizeAnswer(reference), a = p.split(' ').filter(Boolean), b = r.split(' ').filter(Boolean);
    const counts = new Map(); for (const word of b) counts.set(word, (counts.get(word) ?? 0) + 1);
    let common = 0; for (const word of a) if (counts.get(word) > 0) {common++; counts.set(word, counts.get(word)-1);}
    return {em:Number(p===r), f1:!a.length||!b.length?Number(a.length===b.length):2*common/(a.length+b.length)};
  });
  return {em:Math.max(0,...scores.map(s=>s.em)),f1:Math.max(0,...scores.map(s=>s.f1))};
}
