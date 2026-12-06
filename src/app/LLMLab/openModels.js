// Lesson 29 helpers: decode model names and estimate memory to run a model.
// Mirrors lesson29_open_models/decode_name.py and read_gguf.py in the course code.

// [pattern, explanation]. The first match wins, so order matters.
const PIECES = [
  [/^(\d+)x(\d+(?:\.\d+)?)B$/i, (m) => `Mixture of experts: ${m[1]} experts of a ~${m[2]}B model. Shared layers make the real total smaller.`],
  [/^A(\d+(?:\.\d+)?)B$/i, (m) => `${m[1]}B parameters active per token (mixture of experts).`],
  [/^E(\d+(?:\.\d+)?)B$/i, (m) => `${m[1]}B "effective" parameters: more are stored, but some live off the accelerator.`],
  [/^(\d+(?:\.\d+)?)([KMBT])$/i, (m) => `Size: about ${m[1]}${m[2].toUpperCase()} parameters (rounded; counting conventions vary).`],
  [/^(\d{4})$/, (m) => `Release tag: a date as YYMM (${m[1]} = 20${m[1].slice(0, 2)}-${m[1].slice(2)}).`],
  [/^(\d+(?:\.\d+)?)$/, (m) => `Generation ${m[1]} of the family.`],
  [/^v(\d+(?:\.\d+)*)$/i, (m) => `Version ${m[1]}.`],
  [/^(base|pt)$/i, () => 'Base model: pretrained only. It continues text; it does not follow instructions.'],
  [/^(instruct|it|chat)$/i, () => 'Instruction-tuned: an assistant (SFT + preference tuning).'],
  [/^(thinking|reasoning|r1)$/i, () => 'Reasoning model: writes a chain of thought before answering.'],
  [/^distill$/i, () => "Distilled: a smaller model trained on a bigger model's outputs."],
  [/^(coder|code)$/i, () => 'Specialised for programming.'],
  [/^(vl|vision)$/i, () => 'Vision-language: takes images as well as text.'],
  [/^UD$/, () => "Unsloth Dynamic: Unsloth's own per-layer mix of quant types."],
  [/^I?Q\d_[A-Z0-9_]+$/i, () => 'GGUF quant type (llama.cpp). See the table in the lesson.'],
  [/^gguf$/i, () => 'GGUF: a single-file format for llama.cpp, Ollama and LM Studio.'],
  [/^(awq|gptq|gptq~int\d)$/i, () => '4-bit GPU quantization (AWQ / GPTQ), for vLLM and transformers.'],
  [/^(fp8|fp4|nvfp4|mxfp4)$/i, () => 'Low-precision floating point, for recent GPUs.'],
  [/^bnb~4bit$/i, () => 'bitsandbytes 4-bit (NF4), the QLoRA format.'],
  [/^(\d)bit$/i, (m) => `${m[1]}-bit weights.`],
  [/^mlx$/i, () => "MLX: Apple's framework, for Apple Silicon Macs."],
  [/^(bf16|f16|fp16|f32)$/i, () => 'Unquantized 16-bit (or 32-bit) weights.'],
  [/^(abliterated|uncensored)$/i, () => 'Community edit that suppresses refusals (Lesson 37 explains the idea).'],
  [/^(lora|adapter)$/i, () => 'Only a LoRA adapter: it needs its base model.'],
  [/^(merge|slerp|ties|dare)$/i, () => 'A merge of several models (Lesson 39).'],
  [/^(\d{5})~of~(\d{5})$/, (m) => `Shard ${Number(m[1])} of ${Number(m[2])}: one model split across files.`],
];

export function decodeName(name) {
  const parts = name.trim().split('/').filter(Boolean);
  if (!parts.length) return [];
  const rows = [];
  if (parts.length > 1) rows.push({ piece: parts[0], meaning: 'Who uploaded it (the organisation or user).' });
  if (parts.length > 2) rows.push({ piece: '(file)', meaning: `One file from the repo ${parts[1]}.` });
  const model = parts[parts.length - 1]
    .replace(/\.(gguf|safetensors)$/i, '')
    .replace(/(\d{5})-of-(\d{5})/g, '$1~of~$2')
    .replace(/(bnb|gptq)-(4bit|int\d)/gi, '$1~$2');
  let seenSize = false;
  for (const piece of model.split('-').filter(Boolean)) {
    const shown = piece.replace(/~/g, '-');
    if (seenSize && /^\d+(?:\.\d+)?[kKM]$/.test(piece)) {
      rows.push({ piece: shown, meaning: `Context length: ${shown} tokens.` });
      continue;
    }
    const hit = PIECES.find(([re]) => re.test(piece));
    if (hit) {
      const meaning = hit[1](piece.match(hit[0]));
      seenSize = seenSize || /^(Size|Mixture)/.test(meaning);
      rows.push({ piece: shown, meaning });
    } else {
      rows.push({ piece: shown, meaning: 'Family or model name.' });
    }
  }
  return rows;
}

// Bits per weight of whole files, from llama.cpp's quantize README
// (measured on Llama 3.1 8B; mixes like Q4_K_M keep some tensors at higher precision).
export const QUANTS = [
  { id: 'F16', bpw: 16.0 },
  { id: 'Q8_0', bpw: 8.5 },
  { id: 'Q6_K', bpw: 6.56 },
  { id: 'Q5_K_M', bpw: 5.7 },
  { id: 'Q4_K_M', bpw: 4.89 },
  { id: 'IQ4_XS', bpw: 4.46 },
  { id: 'Q3_K_M', bpw: 4.0 },
  { id: 'IQ3_M', bpw: 3.76 },
  { id: 'Q2_K', bpw: 3.16 },
  { id: 'IQ2_M', bpw: 2.93 },
];

// Real configurations (config.json on Hugging Face).
export const PRESETS = [
  { id: 'Qwen3-0.6B', params: 0.6, layers: 28, kvHeads: 8, headDim: 128, maxContext: 40960 },
  { id: 'Llama-3.1-8B', params: 8.03, layers: 32, kvHeads: 8, headDim: 128, maxContext: 131072 },
  { id: 'Qwen3-14B', params: 14.77, layers: 40, kvHeads: 8, headDim: 128, maxContext: 40960 },
  { id: 'Qwen3-30B-A3B', params: 30.53, layers: 48, kvHeads: 4, headDim: 128, maxContext: 262144 },
  { id: 'Llama-3.3-70B', params: 70.55, layers: 80, kvHeads: 8, headDim: 128, maxContext: 131072 },
];

/** Gigabytes for the weights and for the KV cache (K and V, every layer). */
export function memoryEstimate({ params, bpw, layers, kvHeads, headDim, context, kvBits = 16 }) {
  const weights = (params * 1e9 * bpw) / 8 / 1e9;
  const kv = (2 * layers * kvHeads * headDim * context * kvBits) / 8 / 1e9;
  return { weights, kv, total: weights + kv };
}
