import React, { useState } from 'react';
import LabFrame from './LabFrame';

const DOCS = [
  ['hashlib', 'Secure hashes and message digests: SHA-256, SHA-1, MD5 and BLAKE2 for bytes.'],
  ['secrets', 'Generate cryptographically strong random numbers suitable for passwords, tokens and secrets.'],
  ['random', 'Pseudo-random numbers for simulations and games; not for security or cryptography.'],
  ['statistics', 'Mean, median, mode, variance and standard deviation of numeric data.'],
  ['csv', 'Read and write tabular data in comma separated values files, like spreadsheets.'],
  ['uuid', 'Create universally unique identifiers (UUIDs) from random numbers or hosts and times.'],
  ['hmac', 'Keyed hashing for message authentication: verify that a message was not forged.'],
  ['base64', 'Encode binary data as printable text for email and URLs, and decode it back.'],
];
const tok = (s) => s.toLowerCase().match(/[a-z0-9]+/g) || [];

function bm25(query, docs, k1 = 1.5, b = 0.75) {
  const toks = docs.map(([, t]) => tok(t));
  const avg = toks.reduce((s, t) => s + t.length, 0) / toks.length;
  const n = toks.length;
  const q = [...new Set(tok(query))];
  return toks.map((d, i) => {
    const parts = q.map((w) => {
      const df = toks.filter((t) => t.includes(w)).length;
      const tf = d.filter((x) => x === w).length;
      if (!tf) return null;
      const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
      const score = (idf * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.length) / avg));
      return { w, idf, tf, score };
    }).filter(Boolean);
    return { i, total: parts.reduce((s, p) => s + p.score, 0), parts };
  }).sort((a, c) => c.total - a.total);
}

export default function Bm25Experiment({ embedded = true }) {
  const [query, setQuery] = useState('random tokens for passwords');
  const results = bm25(query, DOCS);

  return (
    <LabFrame id="bm25" embedded={embedded}>
      <label className="pc-field">
        <span>Search eight module descriptions</span>
        <input type="text" value={query} onChange={(e) => setQuery(e.target.value.slice(0, 120))} />
      </label>
      <table className="lab-table">
        <thead><tr><th>Rank</th><th>Module</th><th>Score</th><th>Matched words (rarity × saturated count)</th></tr></thead>
        <tbody>
          {results.map((r, rank) => (
            <tr key={r.i} style={{ opacity: r.total > 0 ? 1 : 0.45 }}>
              <td className="lab-mono">{rank + 1}</td>
              <th className="lab-mono">{DOCS[r.i][0]}</th>
              <td className="lab-mono">{r.total.toFixed(2)}</td>
              <td>{r.parts.map((p) => `${p.w} ${p.score.toFixed(2)}`).join(', ') || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="pc-note">
        BM25 adds up, for each query word in a document: its rarity (idf: a
        word in every document is worth almost nothing), its count with
        diminishing returns, and a penalty for long documents. It matches exact
        words only: change the query to &quot;random token for a password&quot; and
        <em>secrets</em> loses, because its text says &quot;tokens&quot; and &quot;passwords&quot;. Try
        &quot;random numbers&quot;: <em>random</em>, <em>secrets</em> and <em>uuid</em>
        all match both words, and length decides the order, though only one is
        safe for passwords. Keyword search can&apos;t tell; that&apos;s where
        embeddings help, and why hybrid search combines both.
      </p>
    </LabFrame>
  );
}
