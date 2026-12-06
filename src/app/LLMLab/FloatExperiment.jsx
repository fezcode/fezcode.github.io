import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { FORMATS, bits, quantize } from './floatFormats';

const EXAMPLES = ['3.14159265', '0.1', '70000', '0.0001', '-2.5', '1000000'];

export default function FloatExperiment({ value, embedded = true }) {
  const [text, setText] = useState(typeof value === 'string' && value.trim() ? value.slice(0, 24) : '3.14159265');
  const x = Number(text);
  const valid = text.trim() !== '' && Number.isFinite(x);

  return (
    <LabFrame id="float-formats" embedded={embedded}>
      <label className="pc-field">
        <span>A number</span>
        <input type="text" inputMode="decimal" value={text} className="lab-mono"
          onChange={(e) => setText(e.target.value.slice(0, 24))} />
      </label>
      <div className="pc-actions">
        {EXAMPLES.map((ex) => <button key={ex} onClick={() => setText(ex)}>{ex}</button>)}
      </div>
      {valid ? (
        <table className="lab-table">
          <thead>
            <tr><th>Format</th><th>Bits: sign | exponent | mantissa</th><th>Stored value</th><th>Error</th></tr>
          </thead>
          <tbody>
            {FORMATS.map((f) => {
              const q = quantize(x, f);
              const b = bits(q.value, f);
              const err = q.overflow ? null : Math.abs(q.value - x) / (Math.abs(x) || 1);
              return (
                <tr key={f.id}>
                  <th className="lab-mono">{f.id}</th>
                  <td className="lab-mono lab-bitfields">
                    <span className="is-sign">{b.sign}</span>
                    <span className="is-exp">{b.exponent}</span>
                    <span className="is-man">{f.man > 12 ? `${b.mantissa.slice(0, 12)}…` : b.mantissa}</span>
                  </td>
                  <td className="lab-mono">{q.overflow ? 'overflow' : Number(q.value.toPrecision(10)).toString()}</td>
                  <td className="lab-mono">{err === null ? '—' : err === 0 ? 'exact' : `${(err * 100).toPrecision(2)}%`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <p>Type a number.</p>}
      <p className="pc-note">
        Exponent bits set the <em>range</em> (how big or small a number can
        be); mantissa bits set the <em>precision</em> (how many steps between
        powers of two). BF16 keeps FP32&apos;s 8 exponent bits, so it never
        overflows where FP32 wouldn&apos;t, but has only 7 mantissa bits. FP8
        and FP4 are so coarse that real systems store a shared scale for each
        small block of numbers, exactly like the GGUF blocks in Lesson 29.
      </p>
    </LabFrame>
  );
}
