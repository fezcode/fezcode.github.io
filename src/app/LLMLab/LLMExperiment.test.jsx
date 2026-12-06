import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import rehypeRaw from 'rehype-raw';
import LLMExperiment from './LLMExperiment';
import ExperimentMarkdown from '../../components/ExperimentMarkdown';
import experiments from './experiments.json';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const renderLab = (props) =>
  render(
    <MemoryRouter>
      <LLMExperiment {...props} />
    </MemoryRouter>,
  );

it('every registered experiment renders inside its frame', () => {
  for (const entry of experiments) {
    renderLab({ experiment: entry.id });
    expect(
      screen.getByRole('region', { name: `${entry.title} experiment` }),
    ).toBeInTheDocument();
    cleanup();
  }
});

it('unknown experiments degrade to a message', () => {
  renderLab({ experiment: 'nope' });
  expect(screen.getByText('Experiment unavailable.')).toBeInTheDocument();
});

it('the next-word game appends the most likely word', () => {
  renderLab({ experiment: 'next-token' });
  fireEvent.click(screen.getByRole('button', { name: 'Always pick the most likely' }));
  // "the" is followed by "cat" most often in the default text
  expect(screen.getByText(/After “cat”/)).toBeInTheDocument();
});

it('the tokenizer reports fewer tokens after merges', () => {
  renderLab({ experiment: 'bpe', text: 'low lower lowest', merges: 2 });
  expect(screen.getByText(/Last merge: “lo” \+ “w” → “low”/)).toBeInTheDocument();
});

it('the embedding analogy lands on queen', () => {
  renderLab({ experiment: 'embeddings', word: 'cat' });
  expect(screen.getByText(/closest word is/)).toHaveTextContent('queen');
});

it('gradient descent reports divergence for a huge learning rate', () => {
  renderLab({ experiment: 'gradient-descent', loss: 'bowl', lr: 1.15, start: 0 });
  fireEvent.change(screen.getByRole('slider', { name: /Steps/ }), { target: { value: 40 } });
  expect(screen.getByText(/Diverged/)).toBeInTheDocument();
});

it('softmax shows the loss for the correct token', () => {
  renderLab({ experiment: 'softmax', temperature: 1 });
  expect(screen.getByText(/training loss for this prediction/)).toBeInTheDocument();
});

it('the <llm-experiment> tag renders inside article prose and drops unknown attributes', async () => {
  const consoleError = vi.spyOn(console, 'error');
  render(
    <MemoryRouter>
      <ExperimentMarkdown rehypePlugins={[rehypeRaw]}>
        {
          'Before.\n\n<llm-experiment experiment="softmax" temperature="0.5" onclick="alert(1)"></llm-experiment>\n\nAfter.'
        }
      </ExperimentMarkdown>
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole('region', { name: 'Logits to Probabilities experiment' }),
  ).toBeInTheDocument();
  expect(screen.getByText('Temperature: 0.50')).toBeInTheDocument();
  expect(screen.getByText('After.')).toBeInTheDocument();
  expect(consoleError).not.toHaveBeenCalled();
});

it('the name decoder explains active parameters', () => {
  renderLab({ experiment: 'model-name', name: 'Qwen/Qwen3-30B-A3B-Instruct-2507' });
  expect(screen.getByText(/3B parameters active per token/)).toBeInTheDocument();
});

it('the fit calculator flags a model too big for the memory', () => {
  renderLab({ experiment: 'will-it-fit', model: 'Llama-3.3-70B', quant: 'Q4_K_M', memory: 16 });
  expect(screen.getByText(/Doesn't fit/)).toBeInTheDocument();
  fireEvent.change(screen.getByRole('slider', { name: 'Available memory' }), { target: { value: 64 } });
  expect(screen.getByText(/Fits, with/)).toBeInTheDocument();
});

it('the attention lab reports weights that sum to 100%', () => {
  renderLab({ experiment: 'attention', angle: 20, strength: 2 });
  const nums = screen.getAllByText(/%$/).map((n) => parseFloat(n.textContent)).filter(Number.isFinite);
  expect(nums.slice(0, 5).reduce((a, b) => a + b, 0)).toBeCloseTo(100, 0);
});

it('the causal-mask lab explains the mask and its absence', () => {
  renderLab({ experiment: 'causal-mask', head: 'same', causal: 'true' });
  expect(screen.getByText(/Everything above the diagonal is zero/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('checkbox'));
  expect(screen.getByText(/would be cheating/)).toBeInTheDocument();
});

it('the RoPE lab keeps the score when both positions move', () => {
  renderLab({ experiment: 'rope', query: 5, key: 2 });
  const before = screen.getByText(/Score q·k =/).textContent.match(/= (-?[\d.]+)/)[1];
  fireEvent.click(screen.getByRole('button', { name: 'Move both +1' }));
  expect(screen.getByText(/Score q·k =/).textContent).toContain(before);
});

it('the MoE lab balances load with bias steps', () => {
  renderLab({ experiment: 'moe-router', k: 2 });
  const spread = () => {
    const m = screen.getByText(/busiest expert has/).textContent.match(/has (\d+) and the idlest (\d+)/);
    return Number(m[1]) - Number(m[2]);
  };
  const start = spread();
  for (let i = 0; i < 12; i++) fireEvent.click(screen.getByRole('button', { name: 'Balance step' }));
  expect(spread()).toBeLessThan(start);
});

it('the model calculator counts Llama 3.1 8B exactly', () => {
  renderLab({ experiment: 'model-calculator', model: 'Llama-3.1-8B' });
  expect(screen.getByText('8.03B')).toBeInTheDocument();
});

it('the float lab shows FP16 overflowing at 70,000', () => {
  renderLab({ experiment: 'float-formats', value: '70000' });
  expect(screen.getAllByText('overflow').length).toBeGreaterThanOrEqual(1);
  expect(screen.getByText('70144')).toBeInTheDocument();
});

it('the data-quality lab keeps prose and removes a navigation menu', () => {
  renderLab({ experiment: 'data-quality' });
  expect(screen.getByText('Kept for training.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Navigation menu' }));
  expect(screen.getByText('Removed.')).toBeInTheDocument();
});

it('the schedule lab shows cosine still high when stopped early', () => {
  renderLab({ experiment: 'lr-schedule' });
  fireEvent.change(screen.getByRole('slider', { name: 'Stop early' }), { target: { value: 50 } });
  expect(screen.getByText(/Warm-up \+ cosine: 1\.2e-3 at step 1000/)).toBeInTheDocument();
});

it('the scaling lab finds about 20 tokens per parameter at Chinchilla scale', () => {
  renderLab({ experiment: 'scaling' });
  fireEvent.change(screen.getByRole('slider', { name: 'Training compute' }), { target: { value: 23.75 } });
  const ratio = Number(screen.getByText(/^Compute-optimal/).textContent.match(/\((\d+) tokens per/)[1]);
  expect(ratio).toBeGreaterThan(10);
  expect(ratio).toBeLessThan(40);
});

it('the benchmark lab flags a 4-point gap on 200 questions as noise', () => {
  renderLab({ experiment: 'benchmarks' });
  expect(screen.getByText(/could easily be noise/)).toBeInTheDocument();
  fireEvent.change(screen.getByRole('slider', { name: 'Benchmark size' }), { target: { value: 5000 } });
  expect(screen.getByText(/statistically meaningful/)).toBeInTheDocument();
});

it('the template lab renders the Llama 3 header tokens', () => {
  renderLab({ experiment: 'chat-template' });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Llama 3' } });
  expect(screen.getAllByText('<|start_header_id|>').length).toBe(3);
});

it('the DPO lab lowers the loss when the chosen reply gains probability', () => {
  renderLab({ experiment: 'dpo' });
  expect(screen.getByText('0.693')).toBeInTheDocument(); // -log sigmoid(0) = ln 2
  fireEvent.change(screen.getByRole('slider', { name: 'Chosen change' }), { target: { value: 10 } });
  expect(screen.getByText('0.313')).toBeInTheDocument(); // -log sigmoid(1)
});

it('the GRPO lab zeroes advantages when every answer is right', () => {
  renderLab({ experiment: 'grpo' });
  screen.getAllByRole('button', { pressed: false }).forEach((b) => fireEvent.click(b));
  expect(screen.getByText(/this problem teaches nothing/)).toBeInTheDocument();
});

it('the vote lab shows voting beating a single sample', () => {
  renderLab({ experiment: 'majority-vote' });
  const bars = screen.getByLabelText('Majority-vote accuracy by number of samples');
  const nums = [...bars.querySelectorAll('.lab-num')].map((n) => parseFloat(n.textContent)); // eslint-disable-line testing-library/no-node-access
  expect(nums[nums.length - 1]).toBeGreaterThan(nums[0]);
});

it('the sampling lab cuts tokens with top-k', () => {
  renderLab({ experiment: 'sampling' });
  fireEvent.change(screen.getByRole('slider', { name: 'Top k' }), { target: { value: 3 } });
  expect(screen.getByText('3 of 12 tokens can still be chosen.')).toBeInTheDocument();
});

it('the online softmax lab matches the exact answer for every tile size', () => {
  renderLab({ experiment: 'online-softmax' });
  for (const t of [1, 3, 8]) {
    fireEvent.change(screen.getByRole('slider', { name: 'Tile size' }), { target: { value: t } });
    const m = screen.getByText(/Final answer/).textContent.match(/answer (\d+\.\d+); computed the\s+textbook way: (\d+\.\d+)/);
    expect(m[1]).toBe(m[2]);
  }
});

it('the speculative decoding lab uses the expected-token formula', () => {
  renderLab({ experiment: 'speculative' });
  // a = 0.75, k = 4: (1 - 0.75^5) / 0.25 = 3.05
  expect(screen.getByText('3.05')).toBeInTheDocument();
});

it('the serving lab is memory-bound for one user and gains throughput with batching', () => {
  renderLab({ experiment: 'serving' });
  expect(screen.getByText(/\(memory-bound\)/)).toBeInTheDocument();
  const total = () => Number(screen.getAllByText(/^\d+ tokens\/s$/)[1].textContent.split(' ')[0]);
  const one = total();
  fireEvent.change(screen.getByRole('slider', { name: 'Batch' }), { target: { value: 5 } });
  expect(total()).toBeGreaterThan(one * 5); // about 7.9x: at 4k context the KV caches already outweigh the weights
});

it('the LoRA lab counts rank-16 attention adapters for Llama 3.1 8B', () => {
  renderLab({ experiment: 'lora' });
  // 32 layers x 4 matrices x 16 x (4096 + 4096) = 16.78M
  expect(screen.getByText(/16\.78M/)).toBeInTheDocument();
});

it('the quantization lab zeroes weights when one outlier sets the scale', () => {
  renderLab({ experiment: 'quant-blocks' });
  const zeroed = () => Number(screen.getByText(/rounded to exactly 0/).textContent.match(/(\d+) of 32/)[1]);
  const big = zeroed();
  fireEvent.change(screen.getByRole('combobox', { name: 'Block size' }), { target: { value: 4 } });
  expect(zeroed()).toBeLessThan(big);
});

it('the BM25 lab ranks secrets first for a password-token query', () => {
  renderLab({ experiment: 'bm25' });
  const firstRow = screen.getAllByRole('row')[1];
  expect(firstRow).toHaveTextContent('secrets');
});

it('the visualizer loads the model and shows predictions', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const dir = path.join(process.cwd(), 'public/apps/llm-visualizer');
  vi.spyOn(global, 'fetch').mockImplementation((url) => Promise.resolve({
    json: () => Promise.resolve(JSON.parse(fs.readFileSync(path.join(dir, 'model.json'), 'utf8'))),
    arrayBuffer: () => {
      const b = fs.readFileSync(path.join(dir, 'model.bin'));
      return Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
    },
    url,
  }));
  renderLab({ experiment: 'visualizer', text: 'ROMEO:\nWhat' });
  expect(await screen.findByText('Next character')).toBeInTheDocument();
  expect(screen.getByText(/after layer 4/)).toBeInTheDocument();
});
