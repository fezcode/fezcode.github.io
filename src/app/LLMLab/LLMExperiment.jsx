import React from 'react';
import NextTokenExperiment from './NextTokenExperiment';
import BpeExperiment from './BpeExperiment';
import EmbeddingExperiment from './EmbeddingExperiment';
import GradientExperiment from './GradientExperiment';
import SoftmaxExperiment from './SoftmaxExperiment';
import ModelNameExperiment from './ModelNameExperiment';
import FitExperiment from './FitExperiment';
import VisualizerExperiment from './VisualizerExperiment';
import Bm25Experiment from './Bm25Experiment';
import LoraExperiment from './LoraExperiment';
import ServingExperiment from './ServingExperiment';
import SpeculativeExperiment from './SpeculativeExperiment';
import QuantBlockExperiment from './QuantBlockExperiment';
import AttentionPatternsExperiment from './AttentionPatternsExperiment';
import OnlineSoftmaxExperiment from './OnlineSoftmaxExperiment';
import SamplingExperiment from './SamplingExperiment';
import VoteExperiment from './VoteExperiment';
import GrpoExperiment from './GrpoExperiment';
import DpoExperiment from './DpoExperiment';
import TemplateExperiment from './TemplateExperiment';
import BenchmarkExperiment from './BenchmarkExperiment';
import ScalingExperiment from './ScalingExperiment';
import ScheduleExperiment from './ScheduleExperiment';
import QualityExperiment from './QualityExperiment';
import FloatExperiment from './FloatExperiment';
import ModelCalcExperiment from './ModelCalcExperiment';
import MoeExperiment from './MoeExperiment';
import NormExperiment from './NormExperiment';
import RopeExperiment from './RopeExperiment';
import MaskExperiment from './MaskExperiment';
import AttentionExperiment from './AttentionExperiment';

const components = {
  'next-token': NextTokenExperiment,
  bpe: BpeExperiment,
  embeddings: EmbeddingExperiment,
  'gradient-descent': GradientExperiment,
  softmax: SoftmaxExperiment,
  'model-name': ModelNameExperiment,
  'will-it-fit': FitExperiment,
  visualizer: VisualizerExperiment,
  bm25: Bm25Experiment,
  'lora': LoraExperiment,
  'serving': ServingExperiment,
  'speculative': SpeculativeExperiment,
  'quant-blocks': QuantBlockExperiment,
  'attention-patterns': AttentionPatternsExperiment,
  'online-softmax': OnlineSoftmaxExperiment,
  'sampling': SamplingExperiment,
  'majority-vote': VoteExperiment,
  'grpo': GrpoExperiment,
  'dpo': DpoExperiment,
  'chat-template': TemplateExperiment,
  benchmarks: BenchmarkExperiment,
  scaling: ScalingExperiment,
  'lr-schedule': ScheduleExperiment,
  'data-quality': QualityExperiment,
  'float-formats': FloatExperiment,
  'model-calculator': ModelCalcExperiment,
  'moe-router': MoeExperiment,
  'norms': NormExperiment,
  'rope': RopeExperiment,
  'causal-mask': MaskExperiment,
  'attention': AttentionExperiment,
};

/** Dispatcher shared by blog embeds (<llm-experiment>) and any app shell. */
export default function LLMExperiment({ experiment = 'next-token', ...props }) {
  const Component = components[experiment];
  return Component ? <Component {...props} /> : <p>Experiment unavailable.</p>;
}
