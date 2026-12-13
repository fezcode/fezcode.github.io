import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon,
  ArrowCounterClockwiseIcon,
  PowerIcon,
  TrashIcon,
  TableIcon,
  XIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './LogicArchitect.css';

const GATES_META = {
  input: { label: 'Source', badge: 'IN', hint: 'Toggle 0 / 1', inputs: 0 },
  and: { label: 'AND', badge: '&', hint: 'Both inputs high', inputs: 2 },
  or: { label: 'OR', badge: '≥1', hint: 'Either input high', inputs: 2 },
  xor: { label: 'XOR', badge: '=1', hint: 'Inputs differ', inputs: 2 },
  not: { label: 'NOT', badge: '!A', hint: 'Inverts signal', inputs: 1 },
  nand: { label: 'NAND', badge: '!&', hint: 'Not both high', inputs: 2 },
  output: { label: 'Lamp', badge: 'OUT', hint: 'Output probe', inputs: 1 },
};

const PALETTE_TYPES = ['input', 'and', 'or', 'xor', 'not', 'nand', 'output'];

const PRESETS = [
  {
    id: 'starter-and',
    name: 'Starter AND',
    description: 'Two switches feeding an AND gate and a lamp.',
    nodes: [
      { id: 'n-in-1', type: 'input', x: 60, y: 120, state: false },
      { id: 'n-in-2', type: 'input', x: 60, y: 260, state: false },
      { id: 'n-and-1', type: 'and', x: 300, y: 190, state: false },
      { id: 'n-out-1', type: 'output', x: 540, y: 190, state: false },
    ],
    connections: [
      { from: 'n-in-1', to: 'n-and-1', inputIdx: 0 },
      { from: 'n-in-2', to: 'n-and-1', inputIdx: 1 },
      { from: 'n-and-1', to: 'n-out-1', inputIdx: 0 },
    ],
  },
  {
    id: 'half-adder',
    name: 'Half adder',
    description: 'Computes 1-bit Sum (Q1) and Carry (Q2).',
    nodes: [
      { id: 'ha-a', type: 'input', x: 50, y: 110, state: false },
      { id: 'ha-b', type: 'input', x: 50, y: 290, state: false },
      { id: 'ha-xor', type: 'xor', x: 290, y: 110, state: false },
      { id: 'ha-and', type: 'and', x: 290, y: 290, state: false },
      { id: 'ha-sum', type: 'output', x: 530, y: 110, state: false },
      { id: 'ha-carry', type: 'output', x: 530, y: 290, state: false },
    ],
    connections: [
      { from: 'ha-a', to: 'ha-xor', inputIdx: 0 },
      { from: 'ha-b', to: 'ha-xor', inputIdx: 1 },
      { from: 'ha-a', to: 'ha-and', inputIdx: 0 },
      { from: 'ha-b', to: 'ha-and', inputIdx: 1 },
      { from: 'ha-xor', to: 'ha-sum', inputIdx: 0 },
      { from: 'ha-and', to: 'ha-carry', inputIdx: 0 },
    ],
  },
  {
    id: 'parity-3',
    name: '3-bit parity',
    description: 'Lights when an odd number of switches are high.',
    nodes: [
      { id: 'p-a', type: 'input', x: 40, y: 70, state: false },
      { id: 'p-b', type: 'input', x: 40, y: 200, state: false },
      { id: 'p-c', type: 'input', x: 40, y: 340, state: false },
      { id: 'p-x1', type: 'xor', x: 250, y: 135, state: false },
      { id: 'p-x2', type: 'xor', x: 430, y: 235, state: false },
      { id: 'p-out', type: 'output', x: 590, y: 235, state: false },
    ],
    connections: [
      { from: 'p-a', to: 'p-x1', inputIdx: 0 },
      { from: 'p-b', to: 'p-x1', inputIdx: 1 },
      { from: 'p-x1', to: 'p-x2', inputIdx: 0 },
      { from: 'p-c', to: 'p-x2', inputIdx: 1 },
      { from: 'p-x2', to: 'p-out', inputIdx: 0 },
    ],
  },
  {
    id: 'demorgan-nor',
    name: 'De Morgan NOR',
    description: 'NOT A AND NOT B equals NOR(A, B).',
    nodes: [
      { id: 'dm-a', type: 'input', x: 40, y: 110, state: false },
      { id: 'dm-b', type: 'input', x: 40, y: 280, state: false },
      { id: 'dm-na', type: 'not', x: 220, y: 110, state: false },
      { id: 'dm-nb', type: 'not', x: 220, y: 280, state: false },
      { id: 'dm-and', type: 'and', x: 400, y: 195, state: false },
      { id: 'dm-out', type: 'output', x: 570, y: 195, state: false },
    ],
    connections: [
      { from: 'dm-a', to: 'dm-na', inputIdx: 0 },
      { from: 'dm-b', to: 'dm-nb', inputIdx: 0 },
      { from: 'dm-na', to: 'dm-and', inputIdx: 0 },
      { from: 'dm-nb', to: 'dm-and', inputIdx: 1 },
      { from: 'dm-and', to: 'dm-out', inputIdx: 0 },
    ],
  },
];

// Pin Y coordinate within the 140x100 symbol box
const inputY = (type, idx) =>
  GATES_META[type].inputs === 1 ? 50 : idx === 0 ? 32 : 68;

// Pure gate evaluation step
function computeGateOutput(type, inputs) {
  const a = inputs[0] === true;
  const b = inputs[1] === true;
  if (type === 'output') return a;
  if (type === 'and') return a && b;
  if (type === 'or') return a || b;
  if (type === 'xor') {
    return (
      inputs[0] !== inputs[1] &&
      (inputs[0] !== undefined || inputs[1] !== undefined)
    );
  }
  if (type === 'not') return !a;
  if (type === 'nand') return !(a && b);
  return false;
}

// Run deterministic propagation passes for truth table & live updates
function evaluateCircuit(nodes, connections, maxPasses = 12) {
  const stateMap = new Map();
  nodes.forEach((n) => {
    stateMap.set(n.id, n.type === 'input' ? Boolean(n.state) : false);
  });

  for (let pass = 0; pass < maxPasses; pass += 1) {
    let changed = false;
    nodes.forEach((node) => {
      if (node.type === 'input') return;
      const nodeInputs = [];
      connections.forEach((c) => {
        if (c.to === node.id) {
          nodeInputs[c.inputIdx] = stateMap.get(c.from) || false;
        }
      });
      const next = computeGateOutput(node.type, nodeInputs);
      if (next !== stateMap.get(node.id)) {
        stateMap.set(node.id, next);
        changed = true;
      }
    });
    if (!changed) break;
  }

  return stateMap;
}

// Drafting-sheet SVG gate symbols
const GateSymbol = ({ type, live }) => {
  const bodyCls = `lga-sym-body${live ? ' lga-sym-body--live' : ''}`;
  const leadCls = `lga-sym-lead${live ? ' lga-sym-lead--live' : ''}`;
  const refCls = `lga-sym-ref${live ? ' lga-sym-ref--live' : ''}`;

  if (type === 'input') {
    return (
      <svg className="lga-sym" viewBox="0 0 140 100" aria-hidden="true">
        <line className={leadCls} x1="96" y1="50" x2="140" y2="50" />
        <circle className={bodyCls} cx="44" cy="50" r="5" />
        <circle className={bodyCls} cx="96" cy="50" r="5" />
        <line
          className={leadCls}
          x1="44"
          y1="50"
          x2={live ? 96 : 88}
          y2={live ? 50 : 28}
          strokeWidth="3"
        />
        <text className={refCls} x="70" y="84">
          {live ? 'ON · 1' : 'OFF · 0'}
        </text>
      </svg>
    );
  }

  if (type === 'output') {
    return (
      <svg className="lga-sym" viewBox="0 0 140 100" aria-hidden="true">
        <line className={leadCls} x1="0" y1="50" x2="42" y2="50" />
        <circle className={bodyCls} cx="66" cy="50" r="24" />
        <line className={bodyCls} x1="49" y1="33" x2="83" y2="67" />
        <line className={bodyCls} x1="83" y1="33" x2="49" y2="67" />
        <text className={refCls} x="66" y="92">
          {live ? 'LIT · 1' : 'LAMP · 0'}
        </text>
      </svg>
    );
  }

  if (type === 'not') {
    return (
      <svg className="lga-sym" viewBox="0 0 140 100" aria-hidden="true">
        <line className={leadCls} x1="0" y1="50" x2="38" y2="50" />
        <line className={leadCls} x1="112" y1="50" x2="140" y2="50" />
        <path className={bodyCls} d="M38 24 L38 76 L100 50 Z" />
        <circle className={bodyCls} cx="106" cy="50" r="6" />
        <text className={refCls} x="68" y="92">
          NOT
        </text>
      </svg>
    );
  }

  const leads = (
    <>
      <line className={leadCls} x1="0" y1="32" x2="40" y2="32" />
      <line className={leadCls} x1="0" y1="68" x2="40" y2="68" />
      <line
        className={leadCls}
        x1={type === 'nand' ? 112 : 104}
        y1="50"
        x2="140"
        y2="50"
      />
    </>
  );

  if (type === 'and' || type === 'nand') {
    return (
      <svg className="lga-sym" viewBox="0 0 140 100" aria-hidden="true">
        {leads}
        <path className={bodyCls} d="M40 20 H68 A30 30 0 0 1 68 80 H40 Z" />
        {type === 'nand' && (
          <circle className={bodyCls} cx="104" cy="50" r="6" />
        )}
        <text className="lga-sym-txt" x="66" y="56">
          &amp;
        </text>
        <text className={refCls} x="70" y="94">
          {type === 'nand' ? 'NAND' : 'AND'}
        </text>
      </svg>
    );
  }

  const isXor = type === 'xor';
  return (
    <svg className="lga-sym" viewBox="0 0 140 100" aria-hidden="true">
      {leads}
      <path
        className={bodyCls}
        d="M40 20 Q58 50 40 80 Q78 80 104 50 Q78 20 40 20 Z"
      />
      {isXor && (
        <path
          className={bodyCls}
          style={{ fill: 'none' }}
          d="M30 20 Q48 50 30 80"
        />
      )}
      <text className="lga-sym-txt" x="66" y="56">
        {isXor ? '=1' : '≥1'}
      </text>
      <text className={refCls} x="70" y="94">
        {isXor ? 'XOR' : 'OR'}
      </text>
    </svg>
  );
};

const LogicArchitectPage = () => {
  const { addToast } = useToast();
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showTruthTable, setShowTruthTable] = useState(true);
  const [activePresetId, setActivePresetId] = useState('starter-and');

  const [nodes, setNodes] = useState(() =>
    PRESETS[0].nodes.map((n) => ({ ...n })),
  );
  const [connections, setConnections] = useState(() =>
    PRESETS[0].connections.map((c) => ({ ...c })),
  );
  const [activePort, setActivePort] = useState(null);
  const workspaceRef = useRef(null);

  // Continuous simulation step (preserves original reactive 50ms propagation)
  const simulate = useCallback(() => {
    setNodes((prevNodes) => {
      let changed = false;
      const nextNodes = prevNodes.map((node) => {
        if (node.type === 'input') return node;

        const nodeInputs = [];
        connections.forEach((c) => {
          if (c.to === node.id) {
            const sourceNode = prevNodes.find((n) => n.id === c.from);
            nodeInputs[c.inputIdx] = sourceNode ? sourceNode.state : false;
          }
        });

        const newState = computeGateOutput(node.type, nodeInputs);
        if (newState !== node.state) {
          changed = true;
          return { ...node, state: newState };
        }
        return node;
      });

      return changed ? nextNodes : prevNodes;
    });
  }, [connections]);

  useEffect(() => {
    const interval = setInterval(simulate, 50);
    return () => clearInterval(interval);
  }, [simulate]);

  // Press Escape to cancel an armed wire
  useEffect(() => {
    if (!activePort) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setActivePort(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePort]);

  const loadPreset = (preset) => {
    setNodes(preset.nodes.map((n) => ({ ...n })));
    setConnections(preset.connections.map((c) => ({ ...c })));
    setActivePort(null);
    setActivePresetId(preset.id);
    addToast({
      title: preset.name,
      message: preset.description,
      duration: 2400,
    });
  };

  const addNode = (type) => {
    const id = `node-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const offset = (nodes.length % 6) * 24;
    setNodes((prev) => [
      ...prev,
      { id, type, x: 100 + offset, y: 80 + offset, state: false },
    ]);
    setActivePresetId('custom');
    addToast({
      title: `${GATES_META[type].label} added`,
      message: 'Drag it into place, then wire the pins.',
      duration: 2000,
    });
  };

  const deleteNode = (id) => {
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setConnections((prev) => prev.filter((c) => c.from !== id && c.to !== id));
    if (activePort?.nodeId === id) setActivePort(null);
    setActivePresetId('custom');
  };

  const handlePortClick = (nodeId, type, idx) => {
    if (!activePort) {
      if (type === 'in') return;
      setActivePort({ nodeId, type, idx });
    } else {
      if (activePort.nodeId === nodeId) {
        setActivePort(null);
        return;
      }
      if (type === 'in') {
        const newConn = { from: activePort.nodeId, to: nodeId, inputIdx: idx };
        setConnections((prev) => [
          ...prev.filter((c) => !(c.to === nodeId && c.inputIdx === idx)),
          newConn,
        ]);
        setActivePresetId('custom');
        addToast({
          title: 'Wire connected',
          message: 'Signal will follow automatically.',
          type: 'success',
          duration: 1800,
        });
      }
      setActivePort(null);
    }
  };

  const toggleInput = (id) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, state: !n.state } : n)),
    );
  };

  const resetAllInputs = () => {
    setNodes((prev) =>
      prev.map((n) => (n.type === 'input' ? { ...n, state: false } : n)),
    );
    addToast({
      title: 'Sources reset',
      message: 'All input switches set to 0.',
      duration: 1800,
    });
  };

  const removeConnection = (targetId, inputIdx) => {
    setConnections((prev) =>
      prev.filter((c) => !(c.to === targetId && c.inputIdx === inputIdx)),
    );
    setActivePresetId('custom');
    addToast({
      title: 'Wire removed',
      message: 'That input pin is free again.',
      type: 'info',
      duration: 1800,
    });
  };

  const handlePan = (nodeId, info) => {
    setNodes((prev) =>
      prev.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              x: Math.max(8, n.x + info.delta.x),
              y: Math.max(8, n.y + info.delta.y),
            }
          : n,
      ),
    );
  };

  const handlePanEnd = (nodeId) => {
    if (!snapToGrid) return;
    setNodes((prev) =>
      prev.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              x: Math.max(20, Math.round(n.x / 20) * 20),
              y: Math.max(20, Math.round(n.y / 20) * 20),
            }
          : n,
      ),
    );
  };

  const clearAll = () => {
    setNodes([]);
    setConnections([]);
    setActivePort(null);
    setActivePresetId('custom');
    setIsClearDialogOpen(false);
    addToast({
      title: 'Canvas cleared',
      message: 'Pick a gate or preset from the sidebar to begin.',
      type: 'info',
    });
  };

  // Ordered inputs (A, B, C...) & outputs (Q1, Q2...) for labels & truth table
  const orderedInputs = useMemo(
    () =>
      nodes
        .filter((n) => n.type === 'input')
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .map((n, idx) => ({
          ...n,
          tag: String.fromCharCode(65 + idx),
        })),
    [nodes],
  );

  const orderedOutputs = useMemo(
    () =>
      nodes
        .filter((n) => n.type === 'output')
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .map((n, idx) => ({
          ...n,
          tag: `Q${idx + 1}`,
        })),
    [nodes],
  );

  const tagById = useMemo(() => {
    const map = {};
    orderedInputs.forEach((n) => {
      map[n.id] = n.tag;
    });
    orderedOutputs.forEach((n) => {
      map[n.id] = n.tag;
    });
    return map;
  }, [orderedInputs, orderedOutputs]);

  // Truth table rows (up to 4 sources = 16 combinations)
  const truthTable = useMemo(() => {
    if (orderedInputs.length === 0 || orderedOutputs.length === 0) {
      return { status: 'empty', rows: [] };
    }
    if (orderedInputs.length > 4) {
      return { status: 'too-many', rows: [] };
    }

    const totalRows = 1 << orderedInputs.length;
    const rows = [];

    for (let mask = 0; mask < totalRows; mask += 1) {
      const inputValues = orderedInputs.map((_, idx) =>
        Boolean((mask >> (orderedInputs.length - 1 - idx)) & 1),
      );
      const testNodes = nodes.map((n) => {
        if (n.type !== 'input') return { ...n, state: false };
        const iIdx = orderedInputs.findIndex((inp) => inp.id === n.id);
        return { ...n, state: inputValues[iIdx] };
      });
      const evaluated = evaluateCircuit(testNodes, connections);
      const outputValues = orderedOutputs.map((out) =>
        Boolean(evaluated.get(out.id)),
      );
      const isCurrent = orderedInputs.every(
        (inp, idx) => Boolean(inp.state) === inputValues[idx],
      );

      rows.push({ mask, inputValues, outputValues, isCurrent });
    }

    return { status: 'ready', rows };
  }, [nodes, connections, orderedInputs, orderedOutputs]);

  const applyTruthRow = (inputValues) => {
    const targetById = {};
    orderedInputs.forEach((inp, idx) => {
      targetById[inp.id] = inputValues[idx];
    });
    setNodes((prev) =>
      prev.map((n) =>
        n.type === 'input' && n.id in targetById
          ? { ...n, state: targetById[n.id] }
          : n,
      ),
    );
  };

  const liveCount = connections.filter(
    (c) => nodes.find((n) => n.id === c.from)?.state,
  ).length;

  return (
    <StudioSurface>
      <Seo
        title="Logic Architect | Fezcodex"
        description="Wire up logic gates and watch the signal propagate."
        keywords={[
          'logic gates',
          'circuit simulator',
          'digital logic',
          'schematic',
          'engineering',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">ENGINEERING · DIGITAL LOGIC</p>
            <h1 className="std-title">Logic architect</h1>
            <p className="std-intro">
              Place switches, logic gates, and lamps onto the drafting sheet,
              wire their pins together, and test every input state in the live
              truth table.
            </p>
          </div>

          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={resetAllInputs}
              disabled={orderedInputs.length === 0}
            >
              <PowerIcon weight="bold" size={16} aria-hidden="true" />
              All sources off
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => loadPreset(PRESETS[0])}
            >
              <ArrowCounterClockwiseIcon
                weight="bold"
                size={16}
                aria-hidden="true"
              />
              Reset starter
            </button>
            <button
              type="button"
              className="sapp-btn-terra"
              onClick={() => setIsClearDialogOpen(true)}
              disabled={nodes.length === 0}
            >
              <TrashIcon weight="bold" size={16} aria-hidden="true" />
              Clear sheet
            </button>
          </div>
        </header>

        <div className="lga-layout">
          {/* Gate Palette & Presets Sidebar */}
          <aside className="lga-sidebar" aria-label="Gate palette and presets">
            <section className="sapp-card">
              <div className="lga-side-section">
                <h2>Gate palette</h2>
                <div className="lga-palette">
                  {PALETTE_TYPES.map((type) => {
                    const meta = GATES_META[type];
                    return (
                      <button
                        key={type}
                        type="button"
                        className="lga-palette-btn"
                        onClick={() => addNode(type)}
                      >
                        <div className="lga-palette-top">
                          <span className="lga-palette-name">{meta.label}</span>
                          <span className="lga-palette-badge">
                            {meta.badge}
                          </span>
                        </div>
                        <span className="lga-palette-hint">{meta.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lga-side-section">
                <h3>Quick circuit presets</h3>
                <div className="lga-presets">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="sapp-pill"
                      aria-pressed={activePresetId === preset.id}
                      onClick={() => loadPreset(preset)}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lga-side-section">
                <h3>Sheet options</h3>
                <div className="lga-side-actions">
                  <button
                    type="button"
                    className="sapp-toggle"
                    aria-pressed={snapToGrid}
                    onClick={() => setSnapToGrid((v) => !v)}
                  >
                    <span>Snap parts to grid</span>
                    <span className="sapp-switch" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="sapp-toggle"
                    aria-pressed={showTruthTable}
                    onClick={() => setShowTruthTable((v) => !v)}
                  >
                    <span>Show truth table</span>
                    <span className="sapp-switch" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>
          </aside>

          {/* Main Schematic Canvas + Truth Table */}
          <div className="lga-main">
            <section
              className="sapp-card lga-board-card"
              aria-labelledby="lga-sheet-title"
            >
              <div className="lga-board-bar">
                <h2 id="lga-sheet-title">Schematic sheet</h2>
                <div className="lga-board-metrics">
                  <span className="sapp-chip sapp-chip-neutral">
                    {nodes.length} {nodes.length === 1 ? 'part' : 'parts'}
                  </span>
                  <span className="sapp-chip sapp-chip-neutral">
                    {connections.length}{' '}
                    {connections.length === 1 ? 'wire' : 'wires'}
                  </span>
                  <span
                    className={`sapp-chip ${
                      liveCount > 0 ? 'sapp-chip-sage' : 'sapp-chip-neutral'
                    }`}
                  >
                    {liveCount} live
                  </span>
                </div>
              </div>

              <div className="lga-sheet-wrap">
                <div
                  className="lga-sheet"
                  ref={workspaceRef}
                  onClick={(e) => {
                    if (e.target === e.currentTarget && activePort) {
                      setActivePort(null);
                    }
                  }}
                >
                  <svg className="lga-wires">
                    {connections.map((conn) => {
                      const fromNode = nodes.find((n) => n.id === conn.from);
                      const toNode = nodes.find((n) => n.id === conn.to);
                      if (!fromNode || !toNode) return null;

                      const x1 = fromNode.x + 140;
                      const y1 = fromNode.y + 50;
                      const x2 = toNode.x;
                      const y2 = toNode.y + inputY(toNode.type, conn.inputIdx);
                      const mid =
                        x2 - 24 > x1 + 24 ? (x1 + x2) / 2 : x1 + 24;
                      const d = `M ${x1} ${y1} H ${mid} V ${y2} H ${x2}`;
                      const live = fromNode.state;

                      return (
                        <g key={`${conn.from}-${conn.to}-${conn.inputIdx}`}>
                          <path
                            className="lga-wire-hit"
                            d={d}
                            onClick={() =>
                              removeConnection(conn.to, conn.inputIdx)
                            }
                          />
                          <path
                            className={`lga-wire${live ? ' lga-wire--live' : ''}`}
                            d={d}
                          />
                          <circle
                            className={`lga-junction${live ? ' lga-junction--live' : ''}`}
                            cx={x2}
                            cy={y2}
                            r="3.2"
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {nodes.map((node) => {
                    const meta = GATES_META[node.type];
                    const nodeTag = tagById[node.id];

                    return (
                      <motion.div
                        key={node.id}
                        onPan={(e, info) => handlePan(node.id, info)}
                        onPanEnd={() => handlePanEnd(node.id)}
                        style={{ left: node.x, top: node.y }}
                        className="lga-part"
                      >
                        <GateSymbol type={node.type} live={node.state} />

                        {nodeTag && (
                          <span
                            className={`lga-node-tag${node.state ? ' is-live' : ''}`}
                          >
                            {nodeTag}
                          </span>
                        )}

                        <button
                          type="button"
                          className="lga-kill"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteNode(node.id);
                          }}
                          aria-label={`Remove ${meta.label}`}
                        >
                          <XIcon weight="bold" size={12} aria-hidden="true" />
                        </button>

                        {node.type === 'input' && (
                          <button
                            type="button"
                            className="lga-lever"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleInput(node.id);
                            }}
                            aria-pressed={node.state}
                            aria-label={`Toggle source ${nodeTag || ''} ${
                              node.state ? 'off' : 'on'
                            }`}
                          />
                        )}

                        {node.type !== 'input' && (
                          <>
                            <button
                              type="button"
                              className={`lga-pin${
                                activePort?.nodeId === node.id &&
                                activePort.type === 'in'
                                  ? ' lga-pin--armed'
                                  : ''
                              }`}
                              style={{
                                left: -7,
                                top: inputY(node.type, 0) - 7,
                              }}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePortClick(node.id, 'in', 0);
                              }}
                              aria-label={
                                meta.inputs > 1
                                  ? 'First input pin'
                                  : 'Input pin'
                              }
                            />
                            {meta.inputs > 1 && (
                              <button
                                type="button"
                                className="lga-pin"
                                style={{ left: -7, top: 68 - 7 }}
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePortClick(node.id, 'in', 1);
                                }}
                                aria-label="Second input pin"
                              />
                            )}
                          </>
                        )}

                        {node.type !== 'output' && (
                          <button
                            type="button"
                            className={`lga-pin${
                              node.state ? ' lga-pin--live' : ''
                            }${
                              activePort?.nodeId === node.id &&
                              activePort.type === 'out'
                                ? ' lga-pin--armed'
                                : ''
                            }`}
                            style={{ right: -7, top: 50 - 7 }}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePortClick(node.id, 'out', 0);
                            }}
                            aria-label="Output pin"
                          />
                        )}
                      </motion.div>
                    );
                  })}

                  {activePort && (
                    <div className="lga-prompt" role="status">
                      <span>Click an input pin to land the wire</span>
                      <button
                        type="button"
                        className="lga-prompt-cancel"
                        onClick={() => setActivePort(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="lga-board-foot">
                <span>
                  Click an output pin, then an input pin to wire · Click any
                  wire to remove it
                </span>
                <span>Click a Source switch to toggle 0 / 1</span>
              </div>
            </section>

            {showTruthTable && (
              <section
                className="sapp-card"
                aria-labelledby="lga-tt-title"
              >
                <div className="sapp-card-head">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <TableIcon weight="duotone" size={20} aria-hidden="true" />
                    <h2 id="lga-tt-title">Live truth table</h2>
                  </div>
                  <span className="std-meta">
                    Click any row to apply inputs
                  </span>
                </div>

                {truthTable.status === 'ready' ? (
                  <div className="lga-tt-wrap">
                    <table className="lga-tt">
                      <thead>
                        <tr>
                          {orderedInputs.map((inp) => (
                            <th key={inp.id}>{inp.tag}</th>
                          ))}
                          {orderedOutputs.map((out, idx) => (
                            <th
                              key={out.id}
                              className={idx === 0 ? 'lga-tt-out-head' : ''}
                            >
                              {out.tag}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {truthTable.rows.map((row) => (
                          <tr
                            key={row.mask}
                            className={row.isCurrent ? 'is-current' : ''}
                            onClick={() => applyTruthRow(row.inputValues)}
                          >
                            {row.inputValues.map((val, idx) => (
                              <td key={`in-${idx}`}>
                                <span
                                  className={`lga-bit ${
                                    val ? 'lga-bit--1' : 'lga-bit--0'
                                  }`}
                                >
                                  {val ? '1' : '0'}
                                </span>
                              </td>
                            ))}
                            {row.outputValues.map((val, idx) => (
                              <td
                                key={`out-${idx}`}
                                className={idx === 0 ? 'lga-tt-out-cell' : ''}
                              >
                                <span
                                  className={`lga-bit ${
                                    val ? 'lga-bit--1' : 'lga-bit--0'
                                  }`}
                                >
                                  {val ? '1' : '0'}
                                </span>
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : truthTable.status === 'too-many' ? (
                  <div className="lga-tt-empty">
                    Truth table evaluates up to 4 sources (16 rows). Your sheet
                    currently has {orderedInputs.length} sources.
                  </div>
                ) : (
                  <div className="lga-tt-empty">
                    Add at least one Source and one Lamp to generate a live
                    truth table.
                  </div>
                )}
              </section>
            )}
          </div>
        </div>

        {isClearDialogOpen && (
          <div
            className="lga-scrim"
            onClick={(e) =>
              e.target === e.currentTarget && setIsClearDialogOpen(false)
            }
          >
            <div
              className="lga-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="lga-clear-title"
            >
              <h2 id="lga-clear-title">Clear the schematic?</h2>
              <p>
                Every gate, switch, lamp, and wire currently on the sheet will
                be removed. You can reload a preset at any time.
              </p>
              <div className="lga-modal-row">
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={() => setIsClearDialogOpen(false)}
                >
                  Keep drawing
                </button>
                <button
                  type="button"
                  className="sapp-btn-terra"
                  onClick={clearAll}
                >
                  Clear sheet
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudioSurface>
  );
};

export default LogicArchitectPage;
