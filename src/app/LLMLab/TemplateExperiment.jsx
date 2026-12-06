import React, { useState } from 'react';
import LabFrame from './LabFrame';

// Each template returns segments: [text, kind] where kind is 'special', 'prompt' or 'reply'.
// Only 'reply' segments (and the end-of-turn token after them) are trained on in SFT.
const TEMPLATES = {
  'ChatML (Qwen)': (s, u, a) => [
    ['<|im_start|>', 'special'], ['system\n', 'prompt'], [s, 'prompt'], ['<|im_end|>', 'special'], ['\n', 'prompt'],
    ['<|im_start|>', 'special'], ['user\n', 'prompt'], [u, 'prompt'], ['<|im_end|>', 'special'], ['\n', 'prompt'],
    ['<|im_start|>', 'special'], ['assistant\n', 'prompt'], [a, 'reply'], ['<|im_end|>', 'special-reply'],
  ],
  'Llama 3': (s, u, a) => [
    ['<|begin_of_text|>', 'special'],
    ['<|start_header_id|>', 'special'], ['system', 'prompt'], ['<|end_header_id|>', 'special'], [`\n\n${s}`, 'prompt'], ['<|eot_id|>', 'special'],
    ['<|start_header_id|>', 'special'], ['user', 'prompt'], ['<|end_header_id|>', 'special'], [`\n\n${u}`, 'prompt'], ['<|eot_id|>', 'special'],
    ['<|start_header_id|>', 'special'], ['assistant', 'prompt'], ['<|end_header_id|>', 'special'], ['\n\n', 'prompt'], [a, 'reply'], ['<|eot_id|>', 'special-reply'],
  ],
  Gemma: (s, u, a) => [
    ['<bos>', 'special'], ['<start_of_turn>', 'special'], ['user\n', 'prompt'], [`${s}\n\n${u}`, 'prompt'], ['<end_of_turn>', 'special'], ['\n', 'prompt'],
    ['<start_of_turn>', 'special'], ['model\n', 'prompt'], [a, 'reply'], ['<end_of_turn>', 'special-reply'],
  ],
  'This course': (s, u, a) => [
    ['<|user|>', 'special'], [s ? `${s} ${u}` : u, 'prompt'], ['<|assistant|>', 'special'], [a, 'reply'], ['<|end|>', 'special-reply'],
  ],
};

export default function TemplateExperiment({ embedded = true }) {
  const [name, setName] = useState('ChatML (Qwen)');
  const [system, setSystem] = useState('You are a helpful assistant.');
  const [user, setUser] = useState('Write a story about a cat named Tom.');
  const [assistant, setAssistant] = useState('Once upon a time, there was a cat named Tom.');
  const segs = TEMPLATES[name](system, user, assistant);
  const trained = segs.filter(([, k]) => k.endsWith('reply')).reduce((n, [t]) => n + t.length, 0);
  const total = segs.reduce((n, [t]) => n + t.length, 0);

  return (
    <LabFrame id="chat-template" embedded={embedded}>
      <div className="lab-row">
        <label className="pc-field">
          <span>Template</span>
          <select value={name} onChange={(e) => setName(e.target.value)}>
            {Object.keys(TEMPLATES).map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="pc-field"><span>System</span>
          <input type="text" value={system} onChange={(e) => setSystem(e.target.value.slice(0, 200))} /></label>
        <label className="pc-field"><span>User</span>
          <input type="text" value={user} onChange={(e) => setUser(e.target.value.slice(0, 200))} /></label>
        <label className="pc-field"><span>Assistant</span>
          <input type="text" value={assistant} onChange={(e) => setAssistant(e.target.value.slice(0, 300))} /></label>
      </div>
      <pre className="lab-template" aria-label="The string the model is trained on">
        {segs.map(([t, k], i) => <span key={i} className={`is-${k}`}>{t}</span>)}
      </pre>
      <p aria-live="polite">
        Highlighted green: the {trained} of {total} characters the loss is computed on
        ({((trained / total) * 100).toFixed(0)}%). Everything else is context the model reads but isn&apos;t
        trained to produce.
      </p>
      <p className="pc-note">
        Each model family has its own template, stored with the tokenizer
        (Lesson 29). Special tokens like &lt;|im_start|&gt; are single tokens the model
        never sees in ordinary text. Use the wrong template and a model
        behaves noticeably worse, because it was fine-tuned on exactly one
        format.
      </p>
    </LabFrame>
  );
}
