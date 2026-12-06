import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { add, cosine, sub } from './math';

// Hand-made 4-number vectors, one number per made-up feature, so the idea is
// visible. Real embeddings are learned, have hundreds or thousands of numbers,
// and their dimensions have no tidy names.
export const FEATURES = ['royal', 'female', 'animal', 'food'];
export const VECTORS = {
  king: [0.95, 0.05, 0.05, 0.0],
  queen: [0.95, 0.95, 0.05, 0.0],
  prince: [0.75, 0.05, 0.05, 0.0],
  princess: [0.75, 0.95, 0.05, 0.0],
  man: [0.1, 0.05, 0.15, 0.0],
  woman: [0.1, 0.95, 0.15, 0.0],
  cat: [0.0, 0.5, 0.95, 0.05],
  dog: [0.0, 0.5, 0.95, 0.05],
  kitten: [0.0, 0.5, 0.9, 0.05],
  apple: [0.0, 0.0, 0.0, 0.95],
  bread: [0.05, 0.0, 0.0, 0.9],
};
const WORDS = Object.keys(VECTORS);

const ranked = (vec, exclude = []) =>
  WORDS.filter((w) => !exclude.includes(w))
    .map((w) => ({ word: w, sim: cosine(vec, VECTORS[w]) }))
    .sort((a, b) => b.sim - a.sim);

export default function EmbeddingExperiment({ word, embedded = true }) {
  const [selected, setSelected] = useState(WORDS.includes(word) ? word : 'king');
  const neighbours = ranked(VECTORS[selected], [selected]);
  const analogy = add(sub(VECTORS.king, VECTORS.man), VECTORS.woman);
  const analogyTop = ranked(analogy, ['king', 'man', 'woman'])[0];

  return (
    <LabFrame id="embeddings" embedded={embedded}>
      <label className="pc-field">
        <span>Pick a word</span>
        <select value={selected} onChange={(e) => setSelected(e.target.value)}>
          {WORDS.map((w) => (
            <option key={w}>{w}</option>
          ))}
        </select>
      </label>
      <p className="lab-mono">
        {selected} = [{VECTORS[selected].map((x) => x.toFixed(2)).join(', ')}]
        <br />
        <span className="pc-note">features: {FEATURES.join(', ')}</span>
      </p>
      <div className="lab-bars" aria-label={`Words most similar to ${selected}`}>
        {neighbours.map((n) => (
          <React.Fragment key={n.word}>
            <span>{n.word}</span>
            <span className="pc-bar">
              <span style={{ width: `${Math.max(0, n.sim) * 100}%` }} />
            </span>
            <span className="lab-num">{n.sim.toFixed(2)}</span>
          </React.Fragment>
        ))}
      </div>
      <p>
        <strong>Vector arithmetic:</strong> king − man + woman = [
        {analogy.map((x) => x.toFixed(2)).join(', ')}], whose closest word is{' '}
        <strong>{analogyTop.word}</strong> (cosine {analogyTop.sim.toFixed(2)}).
      </p>
      <p className="pc-note">
        Cosine similarity compares directions, not lengths: 1 means pointing the
        same way, 0 unrelated. These vectors were written by hand to make the idea
        visible. In a real model nobody chooses the numbers; training does, and
        the famous king − man + woman ≈ queen trick works far less neatly there.
      </p>
    </LabFrame>
  );
}
