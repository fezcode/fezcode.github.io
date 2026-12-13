import React, { useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeftIcon,
  PlusIcon,
  TrashIcon,
  FileSvgIcon,
  DownloadSimpleIcon,
  SlidersIcon,
  SunIcon,
  MoonIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './DataPrism.css';

const CHART_TYPES = [
  { label: 'Box plot', value: 'box' },
  { label: 'Frequency dots', value: 'dot' },
  { label: 'Bar chart', value: 'bar' },
  { label: 'Line chart', value: 'line' },
  { label: 'Pie chart', value: 'pie' },
];

const PALETTES = {
  daylight: {
    name: 'Daylight',
    colors: ['#3f7a5c', '#c96442', '#d4a243', '#365c97', '#77518b', '#9d4660'],
    line: '#3f7a5c',
    area: '#3f7a5c',
  },
  botanical: {
    name: 'Botanical',
    colors: ['#2f6148', '#5b8c6a', '#c96442', '#e3b65b', '#6c655d', '#a4462a'],
    line: '#2f6148',
    area: '#5b8c6a',
  },
  editorial: {
    name: 'Editorial ink',
    colors: ['#16130f', '#c96442', '#6c655d', '#3f7a5c', '#a4462a', '#83601c'],
    line: '#16130f',
    area: '#c96442',
  },
  vivid: {
    name: 'Vivid prism',
    colors: ['#e05a47', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'],
    line: '#3b82f6',
    area: '#3b82f6',
  },
};

const SAMPLE_DATASETS = [
  {
    id: 'films',
    label: 'Film ratings',
    nodes: [
      { label: 'Horror', value: 6.2, min: 4.5, q1: 5.8, median: 6.2, q3: 6.8, max: 8.5 },
      { label: 'Sci-Fi', value: 7.1, min: 5.2, q1: 6.5, median: 7.1, q3: 7.8, max: 9.2 },
      { label: 'Drama', value: 7.8, min: 6.0, q1: 7.2, median: 7.8, q3: 8.4, max: 9.8 },
      { label: 'Mystery', value: 7.4, min: 5.6, q1: 6.7, median: 7.4, q3: 8.0, max: 9.1 },
    ],
  },
  {
    id: 'coffee',
    label: 'Coffee cupping',
    nodes: [
      { label: 'Ethiopia', value: 88.5, min: 84.0, q1: 86.5, median: 88.5, q3: 90.2, max: 93.0 },
      { label: 'Colombia', value: 86.8, min: 82.5, q1: 85.0, median: 86.8, q3: 88.4, max: 91.2 },
      { label: 'Kenya', value: 89.2, min: 85.0, q1: 87.4, median: 89.2, q3: 91.0, max: 94.0 },
      { label: 'Guatemala', value: 85.4, min: 81.5, q1: 84.0, median: 85.4, q3: 87.2, max: 89.8 },
      { label: 'Brazil', value: 83.6, min: 80.0, q1: 82.2, median: 83.6, q3: 85.1, max: 87.5 },
    ],
  },
  {
    id: 'acoustics',
    label: 'Room acoustics',
    nodes: [
      { label: 'Sub', value: 5.4, min: 3.2, q1: 4.4, median: 5.4, q3: 6.3, max: 7.8 },
      { label: 'Low', value: 6.9, min: 5.0, q1: 6.1, median: 6.9, q3: 7.6, max: 8.9 },
      { label: 'Mid', value: 8.3, min: 6.8, q1: 7.6, median: 8.3, q3: 8.9, max: 9.6 },
      { label: 'Presence', value: 7.5, min: 5.9, q1: 6.8, median: 7.5, q3: 8.2, max: 9.1 },
      { label: 'Air', value: 6.1, min: 4.1, q1: 5.2, median: 6.1, q3: 7.0, max: 8.4 },
    ],
  },
  {
    id: 'quarters',
    label: 'Quarterly growth',
    nodes: [
      { label: 'Q1', value: 24, min: 14, q1: 19, median: 24, q3: 29, max: 35 },
      { label: 'Q2', value: 38, min: 26, q1: 32, median: 38, q3: 44, max: 52 },
      { label: 'Q3', value: 51, min: 39, q1: 45, median: 51, q3: 57, max: 66 },
      { label: 'Q4', value: 64, min: 48, q1: 57, median: 64, q3: 71, max: 80 },
    ],
  },
];

function applyPaletteToNodes(nodes, paletteKey) {
  const colors = PALETTES[paletteKey]?.colors || PALETTES.daylight.colors;
  return nodes.map((node, index) => ({
    ...node,
    color: colors[index % colors.length],
  }));
}

function getSurfaceTokens(surfaceMode) {
  if (surfaceMode === 'ink') {
    return {
      bg: '#181512',
      ink: '#faf9f6',
      muted: '#b4aca3',
      grid: '#ffffff1a',
      axis: '#ffffff33',
      sliceStroke: '#181512',
    };
  }
  return {
    bg: '#ffffff',
    ink: '#16130f',
    muted: '#6c655d',
    grid: '#16130f12',
    axis: '#16130f26',
    sliceStroke: '#ffffff',
  };
}

// Deterministic pseudo-random helper so dot jitter stays pure during renders
function seededOffset(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

// Smooth Catmull-Rom-like cubic path for line chart option
function buildLinePath(points, smooth) {
  if (points.length === 0) return '';
  if (!smooth || points.length < 3) {
    return `M ${points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')}`;
  }
  let d = `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

// --- Chart Visualizers ---

const BoxPlotVis = ({ data, params, tokens, svgRef }) => {
  const allValues = data.flatMap((d) => [d.min, d.q1, d.median, d.q3, d.max]);
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const pad = Math.max((rawMax - rawMin) * 0.14, 0.5);
  const gMin = rawMin - pad;
  const gMax = rawMax + pad;
  const gRange = gMax - gMin || 1;

  const mapY = (val) => 352 - ((val - gMin) / gRange) * 296;
  const boxWidth = params.boxWidth || 42;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const step = Math.min(160, 580 / Math.max(data.length, 1));

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 800 420"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Statistical box plot"
    >
      {params.showGrid &&
        ticks.map((t) => {
          const val = gMin + t * gRange;
          const y = mapY(val);
          return (
            <g key={t}>
              <line
                x1="92"
                y1={y}
                x2="752"
                y2={y}
                stroke={tokens.grid}
                strokeWidth="1"
              />
              <text
                x="80"
                y={y + 4}
                fill={tokens.muted}
                fontSize="11"
                textAnchor="end"
                fontFamily="IBM Plex Mono, ui-monospace, monospace"
              >
                {val.toFixed(1)}
              </text>
            </g>
          );
        })}

      <line
        x1="92"
        y1="48"
        x2="92"
        y2="356"
        stroke={tokens.axis}
        strokeWidth="1.25"
      />
      <line
        x1="92"
        y1="356"
        x2="752"
        y2="356"
        stroke={tokens.axis}
        strokeWidth="1.25"
      />

      {data.map((item, i) => {
        const x = 422 + (i - (data.length - 1) / 2) * step;
        const yMin = mapY(item.min);
        const yQ1 = mapY(item.q1);
        const yMed = mapY(item.median);
        const yQ3 = mapY(item.q3);
        const yMax = mapY(item.max);

        return (
          <g key={`${item.label}-${i}`} className="group">
            <line
              x1={x}
              y1={yMin}
              x2={x}
              y2={yMax}
              stroke={item.color}
              strokeWidth="1.75"
              strokeDasharray="4 3"
              opacity="0.7"
            />
            <line
              x1={x - boxWidth * 0.35}
              y1={yMin}
              x2={x + boxWidth * 0.35}
              y2={yMin}
              stroke={item.color}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1={x - boxWidth * 0.35}
              y1={yMax}
              x2={x + boxWidth * 0.35}
              y2={yMax}
              stroke={item.color}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <motion.rect
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              x={x - boxWidth / 2}
              y={Math.min(yQ1, yQ3)}
              width={boxWidth}
              height={Math.max(2, Math.abs(yQ1 - yQ3))}
              rx="6"
              fill={item.color}
              fillOpacity="0.18"
              stroke={item.color}
              strokeWidth="2.2"
            />
            <line
              x1={x - boxWidth / 2}
              y1={yMed}
              x2={x + boxWidth / 2}
              y2={yMed}
              stroke={item.color}
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {params.showValues && (
              <g
                fontFamily="IBM Plex Mono, ui-monospace, monospace"
                fontSize="10"
                fill={tokens.muted}
              >
                <text x={x + boxWidth / 2 + 8} y={yMax} dominantBaseline="middle">
                  {item.max}
                </text>
                <text x={x + boxWidth / 2 + 8} y={yQ3} dominantBaseline="middle">
                  {item.q3}
                </text>
                <text
                  x={x + boxWidth / 2 + 8}
                  y={yMed}
                  dominantBaseline="middle"
                  fill={item.color}
                  fontWeight="700"
                >
                  {item.median}
                </text>
                <text x={x + boxWidth / 2 + 8} y={yQ1} dominantBaseline="middle">
                  {item.q1}
                </text>
                <text x={x + boxWidth / 2 + 8} y={yMin} dominantBaseline="middle">
                  {item.min}
                </text>
              </g>
            )}

            <text
              x={x}
              y="386"
              fill={tokens.ink}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fontFamily="Studio Inter, system-ui, sans-serif"
            >
              {item.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const DotPlotVis = ({ data, params, tokens, svgRef }) => {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  const points = useMemo(() => {
    const step = Math.min(150, 600 / Math.max(data.length, 1));
    return data.flatMap((item, idx) => {
      const normalized = (item.value / maxVal) * 10;
      const count = Math.max(1, Math.min(64, Math.round(normalized * (params.density / 3))));
      const spacing = Math.min(14, 270 / Math.max(count, 1));
      const centerX = 400 + (idx - (data.length - 1) / 2) * step;
      return Array.from({ length: count }, (_, i) => ({
        id: `${idx}-${i}`,
        x: centerX + (params.jitter ? seededOffset(idx * 100 + i + 1) * 34 : 0),
        y: 336 - i * spacing,
        color: item.color,
      }));
    });
  }, [data, maxVal, params.density, params.jitter]);

  const step = Math.min(150, 600 / Math.max(data.length, 1));

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 800 420"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Frequency dot plot"
    >
      <line
        x1="80"
        y1="354"
        x2="720"
        y2="354"
        stroke={tokens.axis}
        strokeWidth="1.25"
      />
      {points.map((p) => (
        <motion.circle
          key={p.id}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 0.88, scale: 1 }}
          cx={p.x}
          cy={p.y}
          r="4.2"
          fill={p.color}
        />
      ))}
      {data.map((item, i) => {
        const x = 400 + (i - (data.length - 1) / 2) * step;
        return (
          <g key={`${item.label}-${i}`}>
            <text
              x={x}
              y="382"
              fill={tokens.ink}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fontFamily="Studio Inter, system-ui, sans-serif"
            >
              {item.label}
            </text>
            <text
              x={x}
              y="399"
              fill={tokens.muted}
              textAnchor="middle"
              fontSize="10.5"
              fontFamily="IBM Plex Mono, ui-monospace, monospace"
            >
              {item.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const BarChartVis = ({ data, params, tokens, svgRef }) => {
  const max = Math.max(...data.map((d) => d.value), 1);
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const chartW = 620;
  const barSlot = chartW / Math.max(data.length, 1);
  const barWidth = Math.min(96, Math.max(24, barSlot - 24));

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 800 420"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Bar chart"
    >
      {params.showGrid &&
        ticks.map((t) => {
          const val = t * max;
          const y = 348 - t * 270;
          return (
            <g key={t}>
              <line
                x1="92"
                y1={y}
                x2="752"
                y2={y}
                stroke={tokens.grid}
                strokeWidth="1"
              />
              <text
                x="80"
                y={y + 4}
                fill={tokens.muted}
                fontSize="11"
                textAnchor="end"
                fontFamily="IBM Plex Mono, ui-monospace, monospace"
              >
                {val % 1 === 0 ? val : val.toFixed(1)}
              </text>
            </g>
          );
        })}

      <line
        x1="92"
        y1="348"
        x2="752"
        y2="348"
        stroke={tokens.axis}
        strokeWidth="1.25"
      />

      {data.map((item, i) => {
        const cx = 112 + i * barSlot + barSlot / 2;
        const h = Math.max(4, (item.value / max) * 270);
        const y = 348 - h;

        return (
          <g key={`${item.label}-${i}`}>
            <motion.rect
              initial={{ height: 0, y: 348 }}
              animate={{ height: h, y }}
              x={cx - barWidth / 2}
              width={barWidth}
              rx={params.roundedBars ? 10 : 2}
              fill={item.color}
              fillOpacity="0.9"
            />
            <text
              x={cx}
              y="376"
              fill={tokens.ink}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fontFamily="Studio Inter, system-ui, sans-serif"
            >
              {item.label}
            </text>
            {params.showValues && (
              <text
                x={cx}
                y={y - 10}
                fill={item.color}
                textAnchor="middle"
                fontSize="12.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, ui-monospace, monospace"
              >
                {item.value}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};

const LineGraphVis = ({ data, params, tokens, svgRef }) => {
  const max = Math.max(...data.map((d) => d.value), 1);
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const points = data.map((d, i) => ({
    x:
      data.length === 1
        ? 422
        : 132 + (i / (data.length - 1)) * 580,
    y: 344 - (d.value / max) * 256,
    color: d.color,
    label: d.label,
    value: d.value,
  }));

  const pathD = buildLinePath(points, params.smoothCurve);
  const areaD =
    points.length > 1
      ? `${pathD} L ${points[points.length - 1].x.toFixed(1)},344 L ${points[0].x.toFixed(1)},344 Z`
      : '';

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 800 420"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Line chart"
    >
      <defs>
        <linearGradient id="dpLineAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={params.metricAreaColor}
            stopOpacity="0.28"
          />
          <stop
            offset="100%"
            stopColor={params.metricAreaColor}
            stopOpacity="0.02"
          />
        </linearGradient>
      </defs>

      {params.showGrid &&
        ticks.map((t) => {
          const val = t * max;
          const y = 344 - t * 256;
          return (
            <g key={t}>
              <line
                x1="92"
                y1={y}
                x2="752"
                y2={y}
                stroke={tokens.grid}
                strokeWidth="1"
              />
              <text
                x="80"
                y={y + 4}
                fill={tokens.muted}
                fontSize="11"
                textAnchor="end"
                fontFamily="IBM Plex Mono, ui-monospace, monospace"
              >
                {val % 1 === 0 ? val : val.toFixed(1)}
              </text>
            </g>
          );
        })}

      <line
        x1="92"
        y1="344"
        x2="752"
        y2="344"
        stroke={tokens.axis}
        strokeWidth="1.25"
      />

      {params.showArea && points.length > 1 && (
        <motion.path
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          d={areaD}
          fill="url(#dpLineAreaGrad)"
        />
      )}

      {points.length > 1 && (
        <motion.path
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          d={pathD}
          fill="none"
          stroke={params.metricLineColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {points.map((p, i) => (
        <g key={`${p.label}-${i}`}>
          <circle
            cx={p.x}
            cy={p.y}
            r="6.5"
            fill={p.color}
            stroke={tokens.bg}
            strokeWidth="2.5"
          />
          <text
            x={p.x}
            y="376"
            fill={tokens.ink}
            textAnchor="middle"
            fontSize="12"
            fontWeight="600"
            fontFamily="Studio Inter, system-ui, sans-serif"
          >
            {p.label}
          </text>
          <text
            x={p.x}
            y={p.y - 14}
            fill={tokens.ink}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fontFamily="IBM Plex Mono, ui-monospace, monospace"
          >
            {p.value}
          </text>
        </g>
      ))}
    </svg>
  );
};

const PieChartVis = ({ data, params, tokens, svgRef }) => {
  const total = data.reduce((acc, curr) => acc + Math.max(0, curr.value), 0) || 1;
  const radius = 148;
  const innerR = params.donutRadius || 0;
  let currentAngle = -Math.PI / 2;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 800 420"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Pie chart"
    >
      <g transform="translate(400, 210)">
        {data.map((item, i) => {
          const val = Math.max(0.0001, item.value);
          const sliceAngle = (val / total) * Math.PI * 2;
          const clampedAngle = Math.min(sliceAngle, Math.PI * 1.999);
          const x1 = Math.cos(currentAngle) * radius;
          const y1 = Math.sin(currentAngle) * radius;
          const x2 = Math.cos(currentAngle + clampedAngle) * radius;
          const y2 = Math.sin(currentAngle + clampedAngle) * radius;
          const largeArcFlag = clampedAngle > Math.PI ? 1 : 0;
          const pathData = `M 0 0 L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;

          const labelAngle = currentAngle + sliceAngle / 2;
          const lx = Math.cos(labelAngle) * (radius + 28);
          const ly = Math.sin(labelAngle) * (radius + 28);
          const dotX = Math.cos(labelAngle) * (radius + 10);
          const dotY = Math.sin(labelAngle) * (radius + 10);
          currentAngle += sliceAngle;

          return (
            <g key={`${item.label}-${i}`} className="group">
              <motion.path
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 0.94, scale: 1 }}
                whileHover={{ opacity: 1, scale: 1.03 }}
                d={pathData}
                fill={item.color}
                stroke={tokens.sliceStroke}
                strokeWidth="2.5"
              />
              {params.showLabels && (
                <g>
                  <line
                    x1={dotX}
                    y1={dotY}
                    x2={lx - (lx > 0 ? 4 : -4)}
                    y2={ly}
                    stroke={tokens.axis}
                    strokeWidth="1"
                  />
                  <text
                    x={lx}
                    y={ly + 4}
                    fill={tokens.ink}
                    textAnchor={lx >= 0 ? 'start' : 'end'}
                    fontSize="11.5"
                    fontWeight="600"
                    fontFamily="Studio Inter, system-ui, sans-serif"
                  >
                    {item.label} · {((val / total) * 100).toFixed(1)}%
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {innerR > 0 && (
          <g>
            <circle r={innerR} fill={tokens.bg} />
            <text
              y="-4"
              fill={tokens.muted}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="600"
              fontFamily="Studio Inter, system-ui, sans-serif"
            >
              Total
            </text>
            <text
              y="16"
              fill={tokens.ink}
              textAnchor="middle"
              fontSize="16"
              fontWeight="700"
              fontFamily="IBM Plex Mono, ui-monospace, monospace"
            >
              {total % 1 === 0 ? total : total.toFixed(1)}
            </text>
          </g>
        )}
      </g>
    </svg>
  );
};

// --- Main Page Component ---

const DataPrismPage = () => {
  const [paletteKey, setPaletteKey] = useState('daylight');
  const [activeSample, setActiveSample] = useState('films');
  const [surfaceMode, setSurfaceMode] = useState('paper');
  const [data, setData] = useState(() =>
    applyPaletteToNodes(SAMPLE_DATASETS[0].nodes, 'daylight'),
  );
  const [chartType, setChartType] = useState('box');
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const svgRef = useRef(null);
  const { addToast } = useToast();

  const [visualParams, setVisualParams] = useState({
    boxWidth: 44,
    density: 8,
    jitter: false,
    showArea: true,
    smoothCurve: true,
    showLabels: true,
    showValues: true,
    showGrid: true,
    roundedBars: true,
    donutRadius: 48,
    metricLineColor: PALETTES.daylight.line,
    metricAreaColor: PALETTES.daylight.area,
  });

  const surfaceTokens = useMemo(
    () => getSurfaceTokens(surfaceMode),
    [surfaceMode],
  );

  const summary = useMemo(() => {
    if (data.length === 0) {
      return { avg: '—', range: '—', total: '—' };
    }
    const vals = data.map((d) => (chartType === 'box' ? d.median : d.value));
    const sum = vals.reduce((a, b) => a + b, 0);
    const avg = sum / vals.length;
    const minVal =
      chartType === 'box'
        ? Math.min(...data.map((d) => d.min))
        : Math.min(...vals);
    const maxVal =
      chartType === 'box'
        ? Math.max(...data.map((d) => d.max))
        : Math.max(...vals);
    const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
    return {
      avg: fmt(avg),
      range: `${fmt(minVal)} – ${fmt(maxVal)}`,
      total: fmt(sum),
    };
  }, [data, chartType]);

  const handleSelectSample = (sample) => {
    setActiveSample(sample.id);
    setData(applyPaletteToNodes(sample.nodes, paletteKey));
  };

  const handleSelectPalette = (key) => {
    const pal = PALETTES[key];
    if (!pal) return;
    setPaletteKey(key);
    setData((prev) => applyPaletteToNodes(prev, key));
    setVisualParams((prev) => ({
      ...prev,
      metricLineColor: pal.line,
      metricAreaColor: pal.area,
    }));
  };

  const updateNodeField = (index, field, value) => {
    setActiveSample(null);
    setData((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        return {
          ...item,
          [field]:
            field === 'label' || field === 'color'
              ? value
              : parseFloat(value) || 0,
        };
      }),
    );
  };

  const handleAddNode = () => {
    setActiveSample(null);
    const colors = PALETTES[paletteKey]?.colors || PALETTES.daylight.colors;
    const refVal = data.length > 0 ? data[data.length - 1].value : 6.0;
    const base = Math.max(1, Number((refVal * 0.92).toFixed(1)));
    setData((prev) => [
      ...prev,
      {
        label: `Series ${prev.length + 1}`,
        value: base,
        min: Number((base * 0.7).toFixed(1)),
        q1: Number((base * 0.85).toFixed(1)),
        median: base,
        q3: Number((base * 1.12).toFixed(1)),
        max: Number((base * 1.3).toFixed(1)),
        color: colors[prev.length % colors.length],
      },
    ]);
  };

  const handleRemoveNode = (index) => {
    if (data.length <= 1) return;
    setActiveSample(null);
    setData((prev) => prev.filter((_, i) => i !== index));
  };

  const buildStandaloneSvg = () => {
    const node = svgRef.current;
    if (!node) return null;
    const clone = node.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '1600');
    clone.setAttribute('height', '840');
    clone.setAttribute('viewBox', '0 0 800 420');

    const bgRect = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'rect',
    );
    bgRect.setAttribute('x', '0');
    bgRect.setAttribute('y', '0');
    bgRect.setAttribute('width', '800');
    bgRect.setAttribute('height', '420');
    bgRect.setAttribute('fill', surfaceTokens.bg);
    clone.insertBefore(bgRect, clone.firstChild);

    const serializer = new XMLSerializer();
    return `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(clone)}`;
  };

  const handleExportSVG = () => {
    try {
      const svgMarkup = buildStandaloneSvg();
      if (!svgMarkup) return;
      const blob = new Blob([svgMarkup], {
        type: 'image/svg+xml;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `fezcodex-data-prism-${chartType}.svg`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
      addToast({
        title: 'SVG exported',
        message: 'Saved crisp vector chart to your downloads.',
        type: 'success',
      });
    } catch (error) {
      console.error('SVG export failed:', error);
      addToast({
        title: 'Export failed',
        message: 'Could not generate SVG file.',
        type: 'error',
      });
    }
  };

  const handleExportPNG = () => {
    try {
      const svgMarkup = buildStandaloneSvg();
      if (!svgMarkup) return;
      const blob = new Blob([svgMarkup], {
        type: 'image/svg+xml;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 2000;
        canvas.height = 1050;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = surfaceTokens.bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);

        const link = document.createElement('a');
        link.download = `fezcodex-data-prism-${chartType}.png`;
        link.href = canvas.toDataURL('image/png', 1.0);
        link.click();
        addToast({
          title: 'PNG exported',
          message: 'Saved 2000×1050 high-resolution image.',
          type: 'success',
        });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        addToast({
          title: 'Export failed',
          message: 'Could not render PNG image.',
          type: 'error',
        });
      };
      img.src = url;
    } catch (error) {
      console.error('PNG export failed:', error);
      addToast({
        title: 'Export failed',
        message: 'Could not generate PNG file.',
        type: 'error',
      });
    }
  };

  return (
    <StudioSurface>
      <Seo
        title="Data Prism | Fezcodex"
        description="Statistical visualization studio with Daylight palettes, sample datasets, and crisp SVG/PNG export."
        keywords={[
          'data visualization',
          'box plot',
          'charts',
          'svg export',
          'fezcodex',
        ]}
      />

      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DATA · VISUALIZATION STUDIO</p>
            <h1 className="std-title">Data prism</h1>
            <p className="std-intro">
              Compare distributions, frequencies, and trends in a calm Studio
              canvas. Load a sample dataset, tune the palette, and export crisp
              SVG or high-resolution PNG charts.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => setIsPanelOpen((open) => !open)}
            >
              <SlidersIcon weight="bold" size={16} aria-hidden="true" />
              {isPanelOpen ? 'Hide controls' : 'Controls'}
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleExportSVG}
            >
              <FileSvgIcon weight="bold" size={16} aria-hidden="true" />
              Export SVG
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleExportPNG}
            >
              <DownloadSimpleIcon weight="bold" size={16} aria-hidden="true" />
              Export PNG
            </button>
          </div>
        </header>

        <div className="sapp-bar dp-toolbar">
          <div className="dp-toolbar-group" role="group" aria-label="Sample datasets">
            <span className="dp-toolbar-label">Samples</span>
            {SAMPLE_DATASETS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                className="sapp-pill"
                aria-pressed={activeSample === sample.id}
                onClick={() => handleSelectSample(sample)}
              >
                {sample.label}
              </button>
            ))}
          </div>

          <div className="dp-toolbar-group" role="group" aria-label="Chart surface">
            <span className="dp-toolbar-label">Canvas</span>
            <button
              type="button"
              className="sapp-pill"
              aria-pressed={surfaceMode === 'paper'}
              onClick={() => setSurfaceMode('paper')}
            >
              <SunIcon weight="bold" size={14} aria-hidden="true" />
              Paper
            </button>
            <button
              type="button"
              className="sapp-pill"
              aria-pressed={surfaceMode === 'ink'}
              onClick={() => setSurfaceMode('ink')}
            >
              <MoonIcon weight="bold" size={14} aria-hidden="true" />
              Ink
            </button>
          </div>
        </div>

        <div className={`dp-layout${isPanelOpen ? '' : ' is-wide'}`}>
          {isPanelOpen && (
            <aside className="sapp-stack" aria-label="Chart controls">
              <section className="sapp-card">
                <div className="sapp-card-head">
                  <h2>Style &amp; parameters</h2>
                  <span className="sapp-chip sapp-chip-sage">
                    {PALETTES[paletteKey]?.name}
                  </span>
                </div>

                <div>
                  <span className="sapp-label">Color palette</span>
                  <div className="dp-palette-grid">
                    {Object.entries(PALETTES).map(([key, pal]) => (
                      <button
                        key={key}
                        type="button"
                        className="dp-palette-btn"
                        aria-pressed={paletteKey === key}
                        onClick={() => handleSelectPalette(key)}
                      >
                        <span>{pal.name}</span>
                        <span className="dp-swatches" aria-hidden="true">
                          {pal.colors.slice(0, 5).map((c) => (
                            <span
                              key={c}
                              className="dp-swatch-dot"
                              style={{ background: c }}
                            />
                          ))}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="dp-divider" />

                {chartType === 'box' && (
                  <div className="sapp-stack">
                    <div className="dp-slider-row">
                      <div className="dp-slider-head">
                        <label htmlFor="dp-box-width">Box width</label>
                        <span className="dp-slider-val">
                          {visualParams.boxWidth}px
                        </span>
                      </div>
                      <input
                        id="dp-box-width"
                        type="range"
                        className="sapp-range"
                        min={16}
                        max={88}
                        value={visualParams.boxWidth}
                        onChange={(e) =>
                          setVisualParams((p) => ({
                            ...p,
                            boxWidth: Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={visualParams.showValues}
                      onClick={() =>
                        setVisualParams((p) => ({
                          ...p,
                          showValues: !p.showValues,
                        }))
                      }
                    >
                      <span>Show quartile values</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={visualParams.showGrid}
                      onClick={() =>
                        setVisualParams((p) => ({
                          ...p,
                          showGrid: !p.showGrid,
                        }))
                      }
                    >
                      <span>Show horizontal grid</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {chartType === 'dot' && (
                  <div className="sapp-stack">
                    <div className="dp-slider-row">
                      <div className="dp-slider-head">
                        <label htmlFor="dp-density">Dot density</label>
                        <span className="dp-slider-val">
                          {visualParams.density}×
                        </span>
                      </div>
                      <input
                        id="dp-density"
                        type="range"
                        className="sapp-range"
                        min={2}
                        max={20}
                        value={visualParams.density}
                        onChange={(e) =>
                          setVisualParams((p) => ({
                            ...p,
                            density: Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={visualParams.jitter}
                      onClick={() =>
                        setVisualParams((p) => ({
                          ...p,
                          jitter: !p.jitter,
                        }))
                      }
                    >
                      <span>Horizontal jitter</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {chartType === 'bar' && (
                  <div className="sapp-stack">
                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={visualParams.showValues}
                      onClick={() =>
                        setVisualParams((p) => ({
                          ...p,
                          showValues: !p.showValues,
                        }))
                      }
                    >
                      <span>Show bar values</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={visualParams.roundedBars}
                      onClick={() =>
                        setVisualParams((p) => ({
                          ...p,
                          roundedBars: !p.roundedBars,
                        }))
                      }
                    >
                      <span>Rounded corners</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={visualParams.showGrid}
                      onClick={() =>
                        setVisualParams((p) => ({
                          ...p,
                          showGrid: !p.showGrid,
                        }))
                      }
                    >
                      <span>Show horizontal grid</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {chartType === 'line' && (
                  <div className="sapp-stack">
                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={visualParams.showArea}
                      onClick={() =>
                        setVisualParams((p) => ({
                          ...p,
                          showArea: !p.showArea,
                        }))
                      }
                    >
                      <span>Fill area under line</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={visualParams.smoothCurve}
                      onClick={() =>
                        setVisualParams((p) => ({
                          ...p,
                          smoothCurve: !p.smoothCurve,
                        }))
                      }
                    >
                      <span>Smooth curve</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>
                    <div className="dp-color-row">
                      <label className="dp-color-field">
                        <span>Line</span>
                        <input
                          type="color"
                          className="dp-color-input"
                          value={visualParams.metricLineColor}
                          onChange={(e) =>
                            setVisualParams((p) => ({
                              ...p,
                              metricLineColor: e.target.value,
                            }))
                          }
                        />
                      </label>
                      <label className="dp-color-field">
                        <span>Area</span>
                        <input
                          type="color"
                          className="dp-color-input"
                          value={visualParams.metricAreaColor}
                          onChange={(e) =>
                            setVisualParams((p) => ({
                              ...p,
                              metricAreaColor: e.target.value,
                            }))
                          }
                        />
                      </label>
                    </div>
                  </div>
                )}

                {chartType === 'pie' && (
                  <div className="sapp-stack">
                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={visualParams.showLabels}
                      onClick={() =>
                        setVisualParams((p) => ({
                          ...p,
                          showLabels: !p.showLabels,
                        }))
                      }
                    >
                      <span>Show slice labels</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>
                    <div className="dp-slider-row">
                      <div className="dp-slider-head">
                        <label htmlFor="dp-donut">Inner hole</label>
                        <span className="dp-slider-val">
                          {visualParams.donutRadius}px
                        </span>
                      </div>
                      <input
                        id="dp-donut"
                        type="range"
                        className="sapp-range"
                        min={0}
                        max={86}
                        value={visualParams.donutRadius}
                        onChange={(e) =>
                          setVisualParams((p) => ({
                            ...p,
                            donutRadius: Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                  </div>
                )}
              </section>

              <section className="sapp-card">
                <div className="sapp-card-head">
                  <h2>Dataset</h2>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={handleAddNode}
                  >
                    <PlusIcon weight="bold" size={14} aria-hidden="true" />
                    Add series
                  </button>
                </div>

                <div className="dp-node-list">
                  {data.map((item, i) => (
                    <div key={i} className="dp-node-card">
                      <div className="dp-node-head">
                        <input
                          type="color"
                          className="dp-color-input"
                          aria-label={`${item.label} color`}
                          value={item.color}
                          onChange={(e) =>
                            updateNodeField(i, 'color', e.target.value)
                          }
                        />
                        <input
                          type="text"
                          className="dp-node-name"
                          aria-label={`Series ${i + 1} label`}
                          value={item.label}
                          onChange={(e) =>
                            updateNodeField(i, 'label', e.target.value)
                          }
                        />
                        <button
                          type="button"
                          className="dp-icon-btn"
                          aria-label={`Remove ${item.label}`}
                          disabled={data.length <= 1}
                          onClick={() => handleRemoveNode(i)}
                        >
                          <TrashIcon size={15} weight="bold" />
                        </button>
                      </div>

                      {chartType === 'box' ? (
                        <div className="dp-metric-grid">
                          <MetricInput
                            label="Min"
                            value={item.min}
                            onChange={(v) => updateNodeField(i, 'min', v)}
                          />
                          <MetricInput
                            label="Max"
                            value={item.max}
                            onChange={(v) => updateNodeField(i, 'max', v)}
                          />
                          <MetricInput
                            label="Q1"
                            value={item.q1}
                            onChange={(v) => updateNodeField(i, 'q1', v)}
                          />
                          <MetricInput
                            label="Q3"
                            value={item.q3}
                            onChange={(v) => updateNodeField(i, 'q3', v)}
                          />
                          <div className="dp-metric-span">
                            <MetricInput
                              label="Median"
                              value={item.median}
                              onChange={(v) => updateNodeField(i, 'median', v)}
                              highlight
                            />
                          </div>
                        </div>
                      ) : (
                        <MetricInput
                          label="Value"
                          value={item.value}
                          onChange={(v) => updateNodeField(i, 'value', v)}
                          highlight
                        />
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </aside>
          )}

          <section
            className="sapp-stage std-flow dp-stage"
            aria-label="Chart stage"
          >
            <StudioFlow />
            <StudioShapes />

            <div className="dp-stage-head">
              <div
                className="sapp-tabs"
                role="tablist"
                aria-label="Chart type"
              >
                {CHART_TYPES.map((ct) => (
                  <button
                    key={ct.value}
                    type="button"
                    role="tab"
                    className={`sapp-tab${chartType === ct.value ? ' is-active' : ''}`}
                    aria-selected={chartType === ct.value}
                    onClick={() => setChartType(ct.value)}
                  >
                    {ct.label}
                  </button>
                ))}
              </div>
              <span className="sapp-chip sapp-chip-neutral">
                {data.length} {data.length === 1 ? 'series' : 'series'}
              </span>
            </div>

            <div
              className={`dp-chart-frame${surfaceMode === 'ink' ? ' is-ink' : ''}`}
            >
              <div className="dp-chart-canvas">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={chartType}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    style={{ width: '100%', height: '100%' }}
                  >
                    {chartType === 'box' && (
                      <BoxPlotVis
                        data={data}
                        params={visualParams}
                        tokens={surfaceTokens}
                        svgRef={svgRef}
                      />
                    )}
                    {chartType === 'dot' && (
                      <DotPlotVis
                        data={data}
                        params={visualParams}
                        tokens={surfaceTokens}
                        svgRef={svgRef}
                      />
                    )}
                    {chartType === 'bar' && (
                      <BarChartVis
                        data={data}
                        params={visualParams}
                        tokens={surfaceTokens}
                        svgRef={svgRef}
                      />
                    )}
                    {chartType === 'line' && (
                      <LineGraphVis
                        data={data}
                        params={visualParams}
                        tokens={surfaceTokens}
                        svgRef={svgRef}
                      />
                    )}
                    {chartType === 'pie' && (
                      <PieChartVis
                        data={data}
                        params={visualParams}
                        tokens={surfaceTokens}
                        svgRef={svgRef}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <dl className="sapp-stats dp-stage-stats">
              <div>
                <dt>Series</dt>
                <dd>{data.length}</dd>
              </div>
              <div>
                <dt>{chartType === 'box' ? 'Avg median' : 'Average'}</dt>
                <dd>{summary.avg}</dd>
              </div>
              <div>
                <dt>Range</dt>
                <dd>{summary.range}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>{summary.total}</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
};

const MetricInput = ({ label, value, onChange, highlight }) => (
  <div className="dp-metric-field">
    <label>{label}</label>
    <input
      type="number"
      step="0.1"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`dp-metric-input${highlight ? ' is-accent' : ''}`}
    />
  </div>
);

export default DataPrismPage;
