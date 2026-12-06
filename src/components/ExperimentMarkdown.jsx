import React, { lazy, Suspense } from 'react';
import ReactMarkdown from 'react-markdown';
import experiments from '../app/ProbabilityCabinet/experiments.json';
import llmExperiments from '../app/LLMLab/experiments.json';

const ProbabilityExperiment = lazy(
  () => import('../app/ProbabilityCabinet/ProbabilityExperiment'),
);
const LLMExperiment = lazy(() => import('../app/LLMLab/LLMExperiment'));

/** Keep only the attributes a registry entry allows for that experiment. */
const allowed = (registry, experiment, attributes) => {
  const entry = registry.find((item) => item.id === experiment);
  return Object.fromEntries(
    (entry?.attributes || [])
      .filter((name) => attributes[name] !== undefined)
      .map((name) => [name, attributes[name]]),
  );
};

function LLMExperimentRenderer({ experiment, ...attributes }) {
  return (
    <Suspense fallback={<p role="status">Loading LLM Lab experiment…</p>}>
      <LLMExperiment
        experiment={experiment}
        {...allowed(llmExperiments, experiment, attributes)}
      />
    </Suspense>
  );
}

function ExperimentRenderer({ experiment, ...attributes }) {
  const entry = experiments.find((item) => item.id === experiment);
  const settings = Object.fromEntries(
    (entry?.attributes || [])
      .filter((name) => attributes[name] !== undefined)
      .map((name) => [name, attributes[name]]),
  );
  return (
    <Suspense fallback={<p role="status">Loading probability experiment…</p>}>
      <ProbabilityExperiment experiment={experiment} {...settings} />
    </Suspense>
  );
}

// Keep the custom element registration consistent across every reading theme.
// Pass only supported attributes; Markdown never supplies executable code.
function experimentBlocks() {
  return (tree) => {
    const visit = (node) => {
      if (
        node.tagName === 'p' &&
        node.children?.some(
          (child) =>
            child.tagName === 'probability-experiment' ||
            child.tagName === 'llm-experiment',
        )
      ) {
        node.tagName = 'div';
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

export default function ExperimentMarkdown({
  components = {},
  rehypePlugins = [],
  ...props
}) {
  return (
    <ReactMarkdown
      {...props}
      rehypePlugins={[...rehypePlugins, experimentBlocks]}
      components={{
        ...components,
        'probability-experiment': ExperimentRenderer,
        'llm-experiment': LLMExperimentRenderer,
      }}
    />
  );
}
