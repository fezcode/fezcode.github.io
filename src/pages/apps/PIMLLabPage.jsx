import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import piml from 'piml';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  CheckIcon,
  ArrowCounterClockwiseIcon,
  DownloadSimpleIcon,
  WarningCircleIcon,
  CheckCircleIcon,
  CubeIcon,
  FileTextIcon,
  ArticleIcon,
  KanbanIcon,
  EyeIcon,
  BracketsCurlyIcon,
  InfoIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import ProjectCard from '../../components/ProjectCard';
import LogCard from '../../components/LogCard';
import PostTile from '../../components/PostTile';
import RoadmapCard from '../../components/roadmap/RoadmapCard';
import '../../styles/StudioApp.css';
import './PIMLLab.css';

const TEMPLATES = {
  project: `(project)
  (id) fez-99
  (slug) studio-daylight
  (title) Studio Daylight
  (description) A warm, editorial workspace for everyday tools and experiments.
  (status) Active
  (tags)
    > React
    > Design
    > PIML`,
  log: `(log)
  (id) log-42
  (slug) the-great-read
  (title) The Design of Everyday Things
  (category) Book
  (by) Don Norman
  (date) 2025-12-21
  (rating) 5
  (platform) Physical`,
  post: `(post)
  (slug) live-from-piml-lab
  (title) Writing Readable Data with PIML
  (date) 2025-12-21
  (description) Exploring live component previews backed by PIML markup.
  (category) dev
  (tags)
    > PIML
    > React
    > Playground`,
  roadmap: `(issue)
  (id) FEZ-999
  (title) Live Component Playground
  (description) Preview Fezcodex cards directly from PIML markup as you type.
  (status) In Progress
  (priority) High
  (notes) Supports project, log, post, and roadmap issue cards.
  (created_at) 2025-12-21T18:00:00Z`,
};

const TEMPLATE_META = [
  { id: 'project', label: 'Project', icon: CubeIcon },
  { id: 'log', label: 'Log', icon: FileTextIcon },
  { id: 'post', label: 'Post', icon: ArticleIcon },
  { id: 'roadmap', label: 'Issue', icon: KanbanIcon },
];

function normalizeTags(raw) {
  if (Array.isArray(raw)) {
    return raw.map((t) => String(t).trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

function detectComponent(data) {
  if (!data || typeof data !== 'object') return null;
  if (data.project && typeof data.project === 'object') return 'ProjectCard';
  if (data.log && typeof data.log === 'object') return 'LogCard';
  if (data.post && typeof data.post === 'object') return 'PostTile';
  if (data.issue && typeof data.issue === 'object') return 'RoadmapCard';
  return 'Raw JSON';
}

const PIMLLabPage = () => {
  const { addToast } = useToast();
  const [activeTemplate, setActiveTemplate] = useState('project');
  const [input, setInput] = useState(TEMPLATES.project);
  const [viewMode, setViewMode] = useState('preview'); // 'preview' | 'json'
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const parsed = useMemo(() => {
    if (!input.trim()) {
      return { data: null, error: null, line: null, status: 'empty' };
    }
    try {
      const result = piml.parse(input);
      return { data: result, error: null, line: null, status: 'valid' };
    } catch (err) {
      return {
        data: null,
        error: err?.message || 'Unable to parse PIML.',
        line: typeof err?.line === 'number' ? err.line : null,
        status: 'error',
      };
    }
  }, [input]);

  const detected = useMemo(() => detectComponent(parsed.data), [parsed.data]);
  const isModified = input !== TEMPLATES[activeTemplate];
  const lineCount = input ? input.split(/\r?\n/).length : 0;

  const handleSelectTemplate = (type) => {
    setActiveTemplate(type);
    setInput(TEMPLATES[type]);
    setViewMode('preview');
    const meta = TEMPLATE_META.find((t) => t.id === type);
    addToast({
      title: 'Template loaded',
      message: `Switched to the ${meta?.label || type} template.`,
      duration: 1800,
    });
  };

  const handleReset = () => {
    setInput(TEMPLATES[activeTemplate]);
    addToast({
      title: 'Reset',
      message: 'Restored the default template.',
      duration: 1800,
    });
  };

  const handleCopy = () => {
    if (!input) return;
    navigator.clipboard.writeText(input).then(() => {
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Copied',
        message: 'PIML markup copied to clipboard.',
        duration: 2000,
      });
    });
  };

  const handleDownload = () => {
    if (!input.trim()) return;
    const blob = new Blob([input], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeTemplate}.piml`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast({
      title: 'Downloaded',
      message: `Saved ${activeTemplate}.piml.`,
      duration: 2000,
    });
  };

  const renderCardPreview = () => {
    const data = parsed.data;
    if (!data || typeof data !== 'object') return null;

    if (data.project && typeof data.project === 'object') {
      const rawTags = data.project.tags ?? data.project.technologies;
      const safeProject = {
        ...data.project,
        title: String(data.project.title || 'Untitled project'),
        slug: String(data.project.slug || 'preview'),
        tags: normalizeTags(rawTags),
      };
      return (
        <div className="plab-preview-canvas">
          <div className="plab-preview-slot is-project">
            <ProjectCard project={safeProject} index={0} isActive={true} />
          </div>
        </div>
      );
    }

    if (data.log && typeof data.log === 'object') {
      const safeLog = {
        ...data.log,
        title: String(data.log.title || 'Untitled log'),
        category: String(data.log.category || 'Book'),
        slug: String(data.log.slug || 'preview'),
        rating: Number(data.log.rating) || 0,
      };
      return (
        <div className="plab-preview-canvas">
          <div className="plab-preview-slot is-log">
            <LogCard log={safeLog} index={0} totalLogs={1} />
          </div>
        </div>
      );
    }

    if (data.post && typeof data.post === 'object') {
      const safePost = {
        ...data.post,
        title: String(data.post.title || 'Untitled post'),
        slug: String(data.post.slug || 'preview'),
        date: data.post.date || '2025-12-21',
        category: String(data.post.category || 'dev'),
      };
      return (
        <div className="plab-preview-canvas">
          <div className="plab-preview-slot is-post">
            <PostTile post={safePost} />
          </div>
        </div>
      );
    }

    if (data.issue && typeof data.issue === 'object') {
      const safeIssue = {
        ...data.issue,
        id: String(data.issue.id || 'FEZ-000'),
        title: String(data.issue.title || 'Untitled issue'),
        description: String(data.issue.description || ''),
        status: String(data.issue.status || 'Planned'),
        priority: String(data.issue.priority || 'Medium'),
      };
      return (
        <div className="plab-preview-canvas">
          <div className="plab-preview-slot is-roadmap">
            <RoadmapCard app={safeIssue} />
          </div>
        </div>
      );
    }

    return (
      <pre className="plab-json-view">{JSON.stringify(data, null, 2)}</pre>
    );
  };

  return (
    <StudioSurface>
      <Seo
        title="PIML Lab | Fezcodex"
        description="Real-time PIML playground. Write custom markup and preview it as live Fezcodex cards or inspect the parsed JSON."
        keywords={[
          'PIML',
          'playground',
          'editor',
          'markup',
          'react',
          'fezcodex',
        ]}
      />

      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DATA · MARKUP PLAYGROUND</p>
            <h1 className="std-title">PIML lab</h1>
            <p className="std-intro">
              Edit PIML markup and watch it render as live Fezcodex components.
              Switch templates to explore projects, logs, posts, and roadmap
              issues—or write your own structure to inspect the parsed JSON.
            </p>
          </div>

          <div className="sapp-head-actions">
            {parsed.status === 'valid' && (
              <span className="sapp-chip sapp-chip-sage" role="status">
                <CheckCircleIcon weight="fill" size={15} aria-hidden="true" />
                Live · {detected}
              </span>
            )}
            {parsed.status === 'error' && (
              <span className="sapp-chip sapp-chip-terra" role="status">
                <WarningCircleIcon weight="fill" size={15} aria-hidden="true" />
                Syntax error
              </span>
            )}
            {parsed.status === 'empty' && (
              <span className="sapp-chip sapp-chip-neutral" role="status">
                Empty editor
              </span>
            )}
          </div>
        </header>

        <section
          className="sapp-stage std-flow"
          aria-label="Template selector"
        >
          <StudioFlow />
          <StudioShapes />

          <div className="plab-stage-bar">
            <div className="sapp-tabs" role="group" aria-label="Templates">
              {TEMPLATE_META.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="sapp-tab"
                    aria-pressed={activeTemplate === item.id}
                    onClick={() => handleSelectTemplate(item.id)}
                  >
                    <Icon weight="bold" size={15} aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="plab-stage-meta">
              {isModified && (
                <span className="sapp-chip sapp-chip-brass">Edited</span>
              )}
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleReset}
                disabled={!isModified}
              >
                <ArrowCounterClockwiseIcon
                  weight="bold"
                  size={15}
                  aria-hidden="true"
                />
                Reset template
              </button>
            </div>
          </div>
        </section>

        <div className="sapp-grid-even plab-workspace">
          <section className="sapp-card plab-panel">
            <div className="sapp-card-head">
              <h2>PIML editor</h2>
              <div className="plab-card-actions">
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleCopy}
                  disabled={!input}
                >
                  {copied ? (
                    <>
                      <CheckIcon weight="bold" size={14} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopySimpleIcon
                        weight="bold"
                        size={14}
                        aria-hidden="true"
                      />
                      Copy
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleDownload}
                  disabled={!input.trim()}
                >
                  <DownloadSimpleIcon
                    weight="bold"
                    size={14}
                    aria-hidden="true"
                  />
                  Download
                </button>
              </div>
            </div>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="sapp-textarea is-mono plab-textarea"
              spellCheck={false}
              aria-label="PIML markup editor"
              placeholder="Write PIML markup here, e.g. (project)..."
            />

            <div className="plab-card-foot">
              <span>
                {lineCount} {lineCount === 1 ? 'line' : 'lines'} ·{' '}
                {input.length} chars
              </span>
              <span>Use 2-space indentation (tabs are disallowed in PIML)</span>
            </div>
          </section>

          <section className="sapp-card plab-panel">
            <div className="sapp-card-head">
              <h2>Live preview</h2>
              <div className="sapp-tabs" role="group" aria-label="Preview view">
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={viewMode === 'preview'}
                  onClick={() => setViewMode('preview')}
                >
                  <EyeIcon weight="bold" size={14} aria-hidden="true" />
                  Card
                </button>
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={viewMode === 'json'}
                  onClick={() => setViewMode('json')}
                >
                  <BracketsCurlyIcon
                    weight="bold"
                    size={14}
                    aria-hidden="true"
                  />
                  JSON
                </button>
              </div>
            </div>

            {parsed.status === 'error' ? (
              <div className="plab-error-box" role="alert">
                <div className="plab-error-head">
                  <WarningCircleIcon
                    weight="fill"
                    size={20}
                    aria-hidden="true"
                  />
                  <span>
                    Could not parse PIML
                    {parsed.line ? ` (line ${parsed.line})` : ''}
                  </span>
                </div>
                <p className="plab-error-msg">{parsed.error}</p>
                <p className="plab-error-hint">
                  Check indentation (spaces only) and ensure keys are wrapped in
                  parentheses like <code>(title)</code>.
                </p>
              </div>
            ) : parsed.status === 'empty' ? (
              <div className="plab-empty-box">
                Start typing PIML on the left or pick a template above to see a
                live preview.
              </div>
            ) : viewMode === 'json' ? (
              <pre className="plab-json-view">
                {JSON.stringify(parsed.data, null, 2)}
              </pre>
            ) : (
              renderCardPreview()
            )}

            <div className="plab-card-foot">
              <span>
                {parsed.status === 'valid'
                  ? `Rendering ${viewMode === 'json' ? 'parsed JSON' : detected}`
                  : 'Waiting for valid PIML'}
              </span>
              <span>
                Root keys: <code>(project)</code>, <code>(log)</code>,{' '}
                <code>(post)</code>, <code>(issue)</code>
              </span>
            </div>
          </section>
        </div>

        <div className="sapp-bar plab-note-bar">
          <p className="plab-note-text">
            <InfoIcon
              weight="bold"
              size={16}
              aria-hidden="true"
              style={{ verticalAlign: '-3px', marginRight: '8px' }}
            />
            The card preview sits on a dark showcase surface so Fezcodex&apos;s
            site cards display at their true contrast. Toggle to JSON anytime to
            inspect the parsed object.
          </p>
          <span className="sapp-chip sapp-chip-neutral">PIML v1.2 · Live</span>
        </div>
      </div>
    </StudioSurface>
  );
};

export default PIMLLabPage;
