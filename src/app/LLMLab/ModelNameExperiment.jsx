import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { decodeName } from './openModels';

const EXAMPLES = [
  'Qwen/Qwen3-30B-A3B-Instruct-2507',
  'mistralai/Mixtral-8x7B-Instruct-v0.1',
  'deepseek-ai/DeepSeek-R1-Distill-Qwen-7B',
  'google/gemma-3n-E4B-it',
  'unsloth/Qwen3-0.6B-GGUF/Qwen3-0.6B-UD-Q4_K_XL.gguf',
  'Qwen/Qwen2.5-Coder-32B-Instruct-AWQ',
];

export default function ModelNameExperiment({ name, embedded = true }) {
  const [value, setValue] = useState(
    typeof name === 'string' && name.trim() ? name.slice(0, 200) : EXAMPLES[0],
  );
  const rows = decodeName(value);

  return (
    <LabFrame id="model-name" embedded={embedded}>
      <label className="pc-field">
        <span>Model or file name</span>
        <input type="text" value={value} spellCheck={false} className="lab-mono"
          onChange={(e) => setValue(e.target.value.slice(0, 200))} />
      </label>
      <div className="pc-actions">
        {EXAMPLES.map((ex) => (
          <button key={ex} onClick={() => setValue(ex)}>{ex.split('/').pop()}</button>
        ))}
      </div>
      <dl className="lab-decode" aria-live="polite">
        {rows.map((r, i) => (
          <React.Fragment key={`${r.piece}-${i}`}>
            <dt className="lab-mono">{r.piece}</dt>
            <dd>{r.meaning}</dd>
          </React.Fragment>
        ))}
      </dl>
      <p className="pc-note">
        Names aren&apos;t a formal standard, so read them as strong hints and
        check the model card. GGUF files have an official convention:
        BaseName-SizeLabel-FineTune-Version-Encoding-Type-Shard.
      </p>
    </LabFrame>
  );
}
