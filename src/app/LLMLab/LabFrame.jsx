import React from 'react';
import { Link } from 'react-router-dom';
import experiments from './experiments.json';
import '../ProbabilityCabinet/probability.css';
import './llmlab.css';

export const SERIES = 'how-llms-work';

/** Shared chrome for every LLM Lab experiment, matching the Probability Cabinet. */
export default function LabFrame({ id, embedded = true, children }) {
  const entry = experiments.find((item) => item.id === id);
  return (
    <section
      className={`probability-experiment llm-lab not-prose ${embedded ? 'pc-embedded' : ''}`}
      aria-label={`${entry.title} experiment`}
    >
      <div className="pc-caption">
        <span>LLM Lab · {String(experiments.indexOf(entry) + 1).padStart(2, '0')}</span>
        <span>{entry.kind}</span>
      </div>
      <h2>{entry.title}</h2>
      <p className="pc-intro">{entry.description}</p>
      {children}
      <footer className="pc-footer">
        {embedded ? (
          <span>Change the inputs. Watch the numbers.</span>
        ) : (
          <Link to={`/blog/series/${SERIES}/${entry.lesson}`}>
            Read the lesson ↗
          </Link>
        )}
        <span>Everything here runs in your browser.</span>
      </footer>
    </section>
  );
}
