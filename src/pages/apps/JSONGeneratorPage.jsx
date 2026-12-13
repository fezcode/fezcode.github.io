import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  CopySimpleIcon,
  CheckIcon,
  DownloadSimpleIcon,
  UsersIcon,
  ShoppingBagIcon,
  CalendarBlankIcon,
  TreeStructureIcon,
  BracketsCurlyIcon,
  TableIcon,
  FileTextIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import {
  meaningfulKeys,
  generateMeaningfulString,
  generateRandomEmail,
  generateRandomUrl,
  generateRandomDate,
} from '../../utils/jsonGeneratorData';
import '../../styles/StudioApp.css';
import './JSONGenerator.css';

const TEMPLATES = [
  { id: 'users', label: 'Users', icon: UsersIcon },
  { id: 'products', label: 'Products', icon: ShoppingBagIcon },
  { id: 'events', label: 'Events', icon: CalendarBlankIcon },
  { id: 'custom', label: 'Custom tree', icon: TreeStructureIcon },
];

const OUTPUT_FORMATS = [
  { id: 'json', label: 'JSON', ext: 'json', mime: 'application/json', icon: BracketsCurlyIcon },
  { id: 'csv', label: 'CSV', ext: 'csv', mime: 'text/csv', icon: TableIcon },
  { id: 'ndjson', label: 'NDJSON', ext: 'ndjson', mime: 'application/x-ndjson', icon: FileTextIcon },
];

const ROW_PRESETS = [5, 10, 25, 50, 100];

const FIRST_NAMES = [
  'Maya', 'Lucas', 'Hana', 'Devon', 'Sofia', 'Kenji', 'Nadia', 'Rowan',
  'Claire', 'Mateo', 'Priya', 'Owen', 'Freya', 'Elias', 'Zara', 'Arthur',
];
const LAST_NAMES = [
  'Chen', 'Okafor', 'Lindqvist', 'Morales', 'Patel', 'Sato', 'Kowalski',
  'Bennett', 'Alvarez', 'Haddad', 'Vogel', 'Moreau', 'Kim', 'Silva',
];
const USER_ROLES = ['admin', 'editor', 'member', 'viewer', 'owner'];
const USER_STATUSES = ['active', 'active', 'active', 'invited', 'paused'];
const CITIES = [
  ['Lisbon', 'Portugal'],
  ['Kyoto', 'Japan'],
  ['Portland', 'United States'],
  ['Oslo', 'Norway'],
  ['Melbourne', 'Australia'],
  ['Montreal', 'Canada'],
  ['Amsterdam', 'Netherlands'],
  ['Seoul', 'South Korea'],
];

const PRODUCT_ADJECTIVES = [
  'Ceramic', 'Brushed', 'Linen', 'Walnut', 'Studio', 'Minimal', 'Field', 'Pocket',
  'Heavyweight', 'Artisan', 'Compact', 'Refillable',
];
const PRODUCT_NOUNS = [
  'Pour-Over Kettle', 'Desk Lamp', 'Notebook', 'Coffee Mug', 'Mechanical Keyboard',
  'Tote Bag', 'Fountain Pen', 'Table Clock', 'Monitor Stand', 'Sound Diffuser',
];
const PRODUCT_CATEGORIES = [
  'Workspace', 'Stationery', 'Home', 'Audio', 'Carry', 'Kitchen',
];
const PRODUCT_TAGS = [
  'bestseller', 'new', 'limited', 'recycled', 'handcrafted', 'giftable',
];

const EVENT_TYPES = [
  'workshop', 'launch', 'webinar', 'meetup', 'release', 'retrospective',
];
const EVENT_TITLES = [
  'Design Systems Critique', 'Quarterly Roadmap Sync', 'Typography in Practice',
  'API v3 Migration Walkthrough', 'Open Source Maintainer Hour',
  'Accessibility Audit Clinic', 'Frontend Performance Lab', 'Community Demo Day',
];
const EVENT_LOCATIONS = [
  'Studio Hall A', 'Online · Livestream', 'Room 402', 'Lisbon Hub', 'Hybrid · Main Stage',
];
const EVENT_STATUSES = ['scheduled', 'confirmed', 'open', 'completed'];

const TEMPLATE_FIELDS = {
  users: [
    'id', 'name', 'username', 'email', 'role', 'status', 'city', 'country', 'verified', 'createdAt',
  ],
  products: [
    'id', 'sku', 'name', 'category', 'price', 'currency', 'inStock', 'stockCount', 'rating', 'tags',
  ],
  events: [
    'id', 'type', 'title', 'status', 'startsAt', 'durationMin', 'location', 'attendees', 'url',
  ],
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const generateRandomNumber = () => Math.floor(Math.random() * 1000);
const generateRandomBoolean = () => Math.random() > 0.5;

function buildUserRow(index, enabledFields) {
  const first = pick(FIRST_NAMES);
  const last = pick(LAST_NAMES);
  const [city, country] = pick(CITIES);
  const handle = `${first.toLowerCase()}.${last.toLowerCase()}${randInt(1, 99)}`;
  const full = {
    id: `usr_${String(index + 1).padStart(4, '0')}`,
    name: `${first} ${last}`,
    username: handle,
    email: `${handle}@${pick(['studio.dev', 'example.com', 'fezmail.org'])}`,
    role: pick(USER_ROLES),
    status: pick(USER_STATUSES),
    city,
    country,
    verified: Math.random() > 0.2,
    createdAt: generateRandomDate(),
  };
  return Object.fromEntries(
    enabledFields.filter((f) => f in full).map((f) => [f, full[f]]),
  );
}

function buildProductRow(index, enabledFields) {
  const name = `${pick(PRODUCT_ADJECTIVES)} ${pick(PRODUCT_NOUNS)}`;
  const stockCount = Math.random() > 0.15 ? randInt(4, 180) : 0;
  const tagA = pick(PRODUCT_TAGS);
  const tagB = pick(PRODUCT_TAGS.filter((t) => t !== tagA));
  const full = {
    id: `prd_${String(index + 1).padStart(4, '0')}`,
    sku: `STD-${randInt(100, 999)}-${String.fromCharCode(65 + randInt(0, 25))}`,
    name,
    category: pick(PRODUCT_CATEGORIES),
    price: Number((randInt(12, 290) + 0.99).toFixed(2)),
    currency: 'USD',
    inStock: stockCount > 0,
    stockCount,
    rating: Number((3.6 + Math.random() * 1.4).toFixed(1)),
    tags: [tagA, tagB],
  };
  return Object.fromEntries(
    enabledFields.filter((f) => f in full).map((f) => [f, full[f]]),
  );
}

function buildEventRow(index, enabledFields) {
  const dateStr = generateRandomDate();
  const hour = String(randInt(8, 19)).padStart(2, '0');
  const minute = pick(['00', '15', '30', '45']);
  const full = {
    id: `evt_${String(index + 1).padStart(4, '0')}`,
    type: pick(EVENT_TYPES),
    title: pick(EVENT_TITLES),
    status: pick(EVENT_STATUSES),
    startsAt: `${dateStr}T${hour}:${minute}:00Z`,
    durationMin: pick([30, 45, 60, 90, 120]),
    location: pick(EVENT_LOCATIONS),
    attendees: randInt(8, 240),
    url: `https://events.example.com/${index + 1}`,
  };
  return Object.fromEntries(
    enabledFields.filter((f) => f in full).map((f) => [f, full[f]]),
  );
}

function escapeCsvCell(val) {
  if (val === null || val === undefined) return '';
  let str;
  if (Array.isArray(val)) {
    str = val.every((v) => v === null || typeof v !== 'object')
      ? val.join('; ')
      : JSON.stringify(val);
  } else if (typeof val === 'object') {
    str = JSON.stringify(val);
  } else {
    str = String(val);
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function serializeToCsv(data) {
  const rows = Array.isArray(data) ? data : [data];
  if (rows.length === 0) return '';
  const isObjectRow = (r) => r !== null && typeof r === 'object' && !Array.isArray(r);

  if (!rows.some(isObjectRow)) {
    return ['value', ...rows.map(escapeCsvCell)].join('\n');
  }

  const headerSet = new Set();
  rows.forEach((row) => {
    if (isObjectRow(row)) {
      Object.keys(row).forEach((k) => headerSet.add(k));
    } else {
      headerSet.add('value');
    }
  });
  const headers = Array.from(headerSet);
  const lines = [headers.map(escapeCsvCell).join(',')];

  rows.forEach((row) => {
    if (isObjectRow(row)) {
      lines.push(headers.map((h) => escapeCsvCell(row[h])).join(','));
    } else {
      lines.push(
        headers.map((h) => (h === 'value' ? escapeCsvCell(row) : '')).join(','),
      );
    }
  });
  return lines.join('\n');
}

function serializeToNdjson(data) {
  if (Array.isArray(data)) {
    return data.map((item) => JSON.stringify(item)).join('\n');
  }
  return JSON.stringify(data);
}

function formatByteSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function JSONGeneratorPage() {
  const { addToast } = useToast();

  const [template, setTemplate] = useState('users');
  const [rowCount, setRowCount] = useState(10);
  const [outputFormat, setOutputFormat] = useState('json');
  const [prettyJson, setPrettyJson] = useState(true);
  const [enabledFields, setEnabledFields] = useState({
    users: TEMPLATE_FIELDS.users,
    products: TEMPLATE_FIELDS.products,
    events: TEMPLATE_FIELDS.events,
  });

  // Custom tree options (preserving original functionality)
  const [depth, setDepth] = useState(3);
  const [minDepth, setMinDepth] = useState(1);
  const [numKeys, setNumKeys] = useState(3);
  const [includeBooleans, setIncludeBooleans] = useState(true);
  const [includeNumbers, setIncludeNumbers] = useState(true);
  const [includeStrings, setIncludeStrings] = useState(true);
  const [includeNull, setIncludeNull] = useState(true);
  const [stringType, setStringType] = useState('randomWords');

  const [generatedData, setGeneratedData] = useState([]);
  const [copied, setCopied] = useState(false);

  const validationError = useMemo(() => {
    if (template !== 'custom') return '';
    if (minDepth > depth) return 'Min depth cannot exceed max depth.';
    if (depth > 10) return 'Max depth is capped at 10 layers.';
    if (numKeys < 1 || numKeys > 15) return 'Keys per object must be between 1 and 15.';
    if (!includeStrings && !includeNumbers && !includeBooleans && !includeNull) {
      return 'Enable at least one primitive value type.';
    }
    return '';
  }, [
    template,
    minDepth,
    depth,
    numKeys,
    includeStrings,
    includeNumbers,
    includeBooleans,
    includeNull,
  ]);

  const getRandomStringValue = useCallback(() => {
    switch (stringType) {
      case 'email':
        return generateRandomEmail();
      case 'url':
        return generateRandomUrl();
      case 'date':
        return generateRandomDate();
      default:
        return generateMeaningfulString();
    }
  }, [stringType]);

  const generateCustomValue = useCallback(
    (currentDepth) => {
      const availableTypes = [];
      if (includeStrings) availableTypes.push('string');
      if (includeNumbers) availableTypes.push('number');
      if (includeBooleans) availableTypes.push('boolean');
      if (includeNull) availableTypes.push('null');

      if (availableTypes.length === 0) return null;

      const forceComplex = currentDepth < minDepth;
      const shouldGeneratePrimitive =
        !forceComplex && (currentDepth >= depth || Math.random() < 0.2);

      if (shouldGeneratePrimitive) {
        const type = pick(availableTypes);
        switch (type) {
          case 'string':
            return getRandomStringValue();
          case 'number':
            return generateRandomNumber();
          case 'boolean':
            return generateRandomBoolean();
          case 'null':
            return null;
          default:
            return null;
        }
      }

      const isArray = currentDepth > 1 && Math.random() < 0.3;
      if (isArray) {
        const arrLength = randInt(2, 4);
        return Array.from({ length: arrLength }, () =>
          generateCustomValue(currentDepth + 1),
        );
      }

      const obj = {};
      const keysUsed = new Set();
      const safeKeyCount = Math.min(numKeys, meaningfulKeys.length);
      for (let i = 0; i < safeKeyCount; i++) {
        let key;
        do {
          key = pick(meaningfulKeys);
        } while (keysUsed.has(key));
        keysUsed.add(key);
        obj[key] = generateCustomValue(currentDepth + 1);
      }
      return obj;
    },
    [
      depth,
      minDepth,
      numKeys,
      includeBooleans,
      includeNumbers,
      includeStrings,
      includeNull,
      getRandomStringValue,
    ],
  );

  const regenerate = useCallback(() => {
    if (validationError) return;
    if (template === 'users') {
      const fields = enabledFields.users;
      setGeneratedData(
        Array.from({ length: rowCount }, (_, i) => buildUserRow(i, fields)),
      );
      return;
    }
    if (template === 'products') {
      const fields = enabledFields.products;
      setGeneratedData(
        Array.from({ length: rowCount }, (_, i) => buildProductRow(i, fields)),
      );
      return;
    }
    if (template === 'events') {
      const fields = enabledFields.events;
      setGeneratedData(
        Array.from({ length: rowCount }, (_, i) => buildEventRow(i, fields)),
      );
      return;
    }

    // Custom tree mode
    if (rowCount === 1) {
      setGeneratedData(generateCustomValue(1));
    } else {
      const capped = Math.min(rowCount, 25);
      setGeneratedData(
        Array.from({ length: capped }, () => generateCustomValue(1)),
      );
    }
  }, [
    validationError,
    template,
    rowCount,
    enabledFields,
    generateCustomValue,
  ]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const formattedOutput = useMemo(() => {
    if (outputFormat === 'csv') return serializeToCsv(generatedData);
    if (outputFormat === 'ndjson') return serializeToNdjson(generatedData);
    return JSON.stringify(generatedData, null, prettyJson ? 2 : 0);
  }, [generatedData, outputFormat, prettyJson]);

  const activeFormatMeta = useMemo(
    () => OUTPUT_FORMATS.find((f) => f.id === outputFormat) || OUTPUT_FORMATS[0],
    [outputFormat],
  );

  const outputStats = useMemo(() => {
    const records = Array.isArray(generatedData) ? generatedData.length : 1;
    const lines = formattedOutput ? formattedOutput.split('\n').length : 0;
    const bytes = new TextEncoder().encode(formattedOutput).length;
    return { records, lines, size: formatByteSize(bytes) };
  }, [generatedData, formattedOutput]);

  const toggleField = (fieldName) => {
    if (template === 'custom') return;
    setEnabledFields((prev) => {
      const current = prev[template] || [];
      if (current.includes(fieldName)) {
        if (current.length <= 1) return prev; // Keep at least one field
        return { ...prev, [template]: current.filter((f) => f !== fieldName) };
      }
      const ordered = TEMPLATE_FIELDS[template].filter(
        (f) => current.includes(f) || f === fieldName,
      );
      return { ...prev, [template]: ordered };
    });
  };

  const handleTemplateSelect = (nextId) => {
    setTemplate(nextId);
    if (nextId === 'custom' && rowCount > 25) {
      setRowCount(1);
    }
  };

  const copyOutput = useCallback(() => {
    if (!formattedOutput) return;
    navigator.clipboard.writeText(formattedOutput).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Copied',
        message: `${activeFormatMeta.label} output copied to clipboard.`,
        duration: 2000,
      });
    });
  }, [formattedOutput, activeFormatMeta, addToast]);

  const downloadOutput = useCallback(() => {
    if (!formattedOutput) return;
    const blob = new Blob([formattedOutput], {
      type: `${activeFormatMeta.mime};charset=utf-8`,
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mock-${template}.${activeFormatMeta.ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast({
      title: 'Downloaded',
      message: `Saved mock-${template}.${activeFormatMeta.ext}.`,
      type: 'success',
    });
  }, [formattedOutput, activeFormatMeta, template, addToast]);

  // Keyboard shortcuts: R regenerates, C copies
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      )
        return;

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        regenerate();
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        copyOutput();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [regenerate, copyOutput]);

  const maxRows = template === 'custom' ? 25 : 100;
  const presets = template === 'custom' ? [1, 3, 5, 10, 25] : ROW_PRESETS;

  return (
    <StudioSurface>
      <Seo
        title="JSON Generator | Fezcodex"
        description="Generate realistic mock JSON, CSV, or NDJSON datasets from quick templates or custom nested schemas."
        keywords={[
          'Fezcodex',
          'JSON generator',
          'mock data generator',
          'CSV generator',
          'NDJSON',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DEVELOPER · MOCK DATA</p>
            <h1 className="std-title">JSON generator</h1>
            <p className="std-intro">
              Spin up realistic mock datasets for APIs, tables, and UI states,
              or build custom nested trees. Export clean JSON, CSV, or NDJSON
              straight from your browser.
            </p>
          </div>
        </header>

        <div className="jgen-layout">
          {/* Left Schema Controls */}
          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="jgen-schema-title">
              <h2 id="jgen-schema-title">Schema</h2>

              <div>
                <span className="sapp-label">Template</span>
                <div
                  className="jgen-template-grid"
                  role="group"
                  aria-label="Schema template"
                >
                  {TEMPLATES.map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className="jgen-template-btn"
                        aria-pressed={template === t.id}
                        onClick={() => handleTemplateSelect(t.id)}
                      >
                        <Icon weight="bold" size={17} aria-hidden="true" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="jgen-slider-head">
                  <label htmlFor="jgen-rows" className="sapp-label">
                    {template === 'custom' ? 'Objects' : 'Row count'}
                  </label>
                  <span className="jgen-slider-val">{rowCount}</span>
                </div>
                <input
                  id="jgen-rows"
                  type="range"
                  min="1"
                  max={maxRows}
                  value={Math.min(rowCount, maxRows)}
                  onChange={(e) => setRowCount(Number(e.target.value))}
                  className="sapp-range"
                />
                <div className="jgen-pill-row">
                  {presets.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="sapp-pill"
                      aria-pressed={rowCount === n}
                      onClick={() => setRowCount(n)}
                    >
                      {n} {n === 1 ? 'row' : 'rows'}
                    </button>
                  ))}
                </div>
              </div>

              {template !== 'custom' ? (
                <div>
                  <span className="sapp-label">Included fields</span>
                  <div className="jgen-pill-row" style={{ marginTop: 0 }}>
                    {TEMPLATE_FIELDS[template].map((field) => (
                      <button
                        key={field}
                        type="button"
                        className="sapp-pill"
                        aria-pressed={enabledFields[template].includes(field)}
                        onClick={() => toggleField(field)}
                      >
                        {field}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="sapp-stack" style={{ gap: 12 }}>
                  <div className="jgen-field-grid">
                    <div>
                      <label htmlFor="jgen-min-depth" className="sapp-label">
                        Min depth
                      </label>
                      <input
                        id="jgen-min-depth"
                        type="number"
                        min="1"
                        max="10"
                        value={minDepth}
                        onChange={(e) =>
                          setMinDepth(parseInt(e.target.value, 10) || 1)
                        }
                        className="sapp-input is-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="jgen-max-depth" className="sapp-label">
                        Max depth
                      </label>
                      <input
                        id="jgen-max-depth"
                        type="number"
                        min="1"
                        max="10"
                        value={depth}
                        onChange={(e) =>
                          setDepth(parseInt(e.target.value, 10) || 1)
                        }
                        className="sapp-input is-mono"
                      />
                    </div>
                  </div>

                  <div className="jgen-field-grid">
                    <div>
                      <label htmlFor="jgen-keys" className="sapp-label">
                        Keys per object
                      </label>
                      <input
                        id="jgen-keys"
                        type="number"
                        min="1"
                        max="15"
                        value={numKeys}
                        onChange={(e) =>
                          setNumKeys(parseInt(e.target.value, 10) || 1)
                        }
                        className="sapp-input is-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="jgen-str-type" className="sapp-label">
                        String style
                      </label>
                      <select
                        id="jgen-str-type"
                        className="sapp-select"
                        value={stringType}
                        onChange={(e) => setStringType(e.target.value)}
                      >
                        <option value="randomWords">Words</option>
                        <option value="email">Email</option>
                        <option value="url">URL</option>
                        <option value="date">Date</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <span className="sapp-label">Value types</span>
                    <div className="jgen-toggles-grid">
                      {[
                        {
                          label: 'Strings',
                          checked: includeStrings,
                          toggle: () => setIncludeStrings((v) => !v),
                        },
                        {
                          label: 'Numbers',
                          checked: includeNumbers,
                          toggle: () => setIncludeNumbers((v) => !v),
                        },
                        {
                          label: 'Booleans',
                          checked: includeBooleans,
                          toggle: () => setIncludeBooleans((v) => !v),
                        },
                        {
                          label: 'Nulls',
                          checked: includeNull,
                          toggle: () => setIncludeNull((v) => !v),
                        },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          className="sapp-toggle"
                          aria-pressed={opt.checked}
                          onClick={opt.toggle}
                        >
                          <span>{opt.label}</span>
                          <span className="sapp-switch" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {validationError && (
                    <div className="sapp-error" role="alert">
                      {validationError}
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className="sapp-card" aria-labelledby="jgen-summary-title">
              <h2 id="jgen-summary-title">Output summary</h2>
              <dl className="sapp-stats">
                <div>
                  <dt>Records</dt>
                  <dd>{outputStats.records}</dd>
                </div>
                <div>
                  <dt>Lines</dt>
                  <dd>{outputStats.lines.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Size</dt>
                  <dd>{outputStats.size}</dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Right Output Stage */}
          <section
            className="sapp-stage std-flow"
            aria-labelledby="jgen-output-title"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="jgen-output-title" className="sapp-sr">
              Generated data output
            </h2>

            <div className="jgen-stage-top">
              <div className="sapp-tabs" role="group" aria-label="Output format">
                {OUTPUT_FORMATS.map((fmt) => {
                  const Icon = fmt.icon;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      className="sapp-tab"
                      aria-pressed={outputFormat === fmt.id}
                      onClick={() => setOutputFormat(fmt.id)}
                    >
                      <Icon weight="bold" size={15} aria-hidden="true" />
                      {fmt.label}
                    </button>
                  );
                })}
              </div>

              <div className="jgen-stage-right">
                {outputFormat === 'json' && (
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    style={{ padding: '7px 14px', fontSize: '0.8125rem' }}
                    aria-pressed={!prettyJson}
                    onClick={() => setPrettyJson((v) => !v)}
                  >
                    {prettyJson ? 'Pretty' : 'Minified'}
                  </button>
                )}
                <span className="sapp-chip sapp-chip-sage">
                  .{activeFormatMeta.ext} · {outputStats.size}
                </span>
              </div>
            </div>

            <div className="jgen-output-wrap">
              <pre className="jgen-output" aria-live="polite">
                {formattedOutput}
              </pre>
            </div>

            <div className="jgen-stage-foot">
              <div className="jgen-actions">
                <button
                  type="button"
                  className="sapp-btn-glass"
                  onClick={regenerate}
                  disabled={!!validationError}
                >
                  <ArrowsClockwiseIcon
                    weight="bold"
                    size={17}
                    aria-hidden="true"
                  />
                  Regenerate
                </button>
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={copyOutput}
                  disabled={!formattedOutput}
                >
                  {copied ? (
                    <>
                      <CheckIcon weight="bold" size={17} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopySimpleIcon
                        weight="bold"
                        size={17}
                        aria-hidden="true"
                      />
                      Copy {activeFormatMeta.label}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="sapp-btn-sage"
                  onClick={downloadOutput}
                  disabled={!formattedOutput}
                >
                  <DownloadSimpleIcon
                    weight="bold"
                    size={17}
                    aria-hidden="true"
                  />
                  Download .{activeFormatMeta.ext}
                </button>
              </div>

              <span className="jgen-hints">
                <kbd className="sapp-kbd">R</kbd> Regenerate ·{' '}
                <kbd className="sapp-kbd">C</kbd> Copy
              </span>
            </div>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
}

export default JSONGeneratorPage;
