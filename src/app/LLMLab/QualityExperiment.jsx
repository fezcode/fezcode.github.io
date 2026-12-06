import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { gopherChecks } from './dataQuality';

const SAMPLES = {
  'A real paragraph':
    'The printing press changed the way ideas moved through Europe. Before it, a book had to be copied by hand, which took months and made every copy expensive. After Gutenberg, a workshop could produce hundreds of identical pages in a day. Prices fell, literacy spread, and arguments that once stayed inside monasteries reached merchants and farmers. Historians still debate how quickly this happened, but few doubt that it mattered.',
  'Navigation menu':
    'Home\nAbout\nProducts\nBlog\nContact\nLogin\nSign up\nPrivacy Policy\nTerms\n© 2026 All rights reserved',
  'Keyword spam':
    'Buy the best cheap shoes online with free shipping and the best cheap shoes deals. The best cheap shoes for men and the best cheap shoes for women are here to have and to wear. Cheap shoes, cheap shoes sale, cheap shoes discount, cheap shoes outlet: the best cheap shoes with the best prices and the best cheap shoes store to visit today. Order the best cheap shoes now.',
  'Table of numbers':
    '2026-01-01 14.2 15.8 13.9 0.4 #12\n2026-01-02 14.5 16.1 14.0 0.3 #13\n2026-01-03 14.1 15.2 13.7 0.6 #14\n2026-01-04 13.8 15.0 13.1 0.8 #15\n2026-01-05 14.9 16.4 14.2 0.2 #16',
};

export default function QualityExperiment({ embedded = true }) {
  const [text, setText] = useState(SAMPLES['A real paragraph']);
  const checks = gopherChecks(text);
  const kept = checks.every((c) => c.pass);

  return (
    <LabFrame id="data-quality" embedded={embedded}>
      <div className="pc-actions">
        {Object.keys(SAMPLES).map((k) => <button key={k} onClick={() => setText(SAMPLES[k])}>{k}</button>)}
      </div>
      <label className="pc-field">
        <span>A web page&apos;s text (edit it, or paste your own)</span>
        <textarea rows={6} value={text} onChange={(e) => setText(e.target.value.slice(0, 20000))} />
      </label>
      <table className="lab-table">
        <tbody>
          {checks.map((c) => (
            <tr key={c.rule}>
              <th>{c.pass ? '✓' : '✗'} {c.rule}</th>
              <td className="lab-mono">{c.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p aria-live="polite"><strong>{kept ? 'Kept for training.' : 'Removed.'}</strong></p>
      <p className="pc-note">
        These seven cheap rules, from DeepMind&apos;s Gopher paper, removed 18%
        of the English pages in the lesson&apos;s Common Crawl sample. Notice what
        they can&apos;t catch: the keyword spam passes every rule, because it
        uses ordinary English words around its keywords. That&apos;s why modern pipelines add deduplication and
        learned quality classifiers.
      </p>
    </LabFrame>
  );
}
