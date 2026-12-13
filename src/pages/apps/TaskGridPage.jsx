import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  PlusIcon,
  TrashIcon,
  CheckIcon,
  CopySimpleIcon,
  DownloadSimpleIcon,
  MagnifyingGlassIcon,
  SparkleIcon,
  PencilSimpleIcon,
  XIcon,
  ClockIcon,
  ArrowCounterClockwiseIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import usePersistentState from '../../hooks/usePersistentState';
import '../../styles/StudioApp.css';
import './TaskGrid.css';

const QUADRANTS = [
  {
    id: 'do',
    title: 'Do first',
    subtitle: 'Urgent and important',
    chipClass: 'sapp-chip-terra',
    placeholder: 'Add an urgent task…',
  },
  {
    id: 'schedule',
    title: 'Schedule',
    subtitle: 'Important, not urgent',
    chipClass: 'sapp-chip-sage',
    placeholder: 'Plan something meaningful…',
  },
  {
    id: 'delegate',
    title: 'Delegate',
    subtitle: 'Urgent, less important',
    chipClass: 'sapp-chip-brass',
    placeholder: 'Hand off or batch…',
  },
  {
    id: 'later',
    title: 'Later',
    subtitle: 'Low urgency, nice to have',
    chipClass: 'sapp-chip-neutral',
    placeholder: 'Park an idea for later…',
  },
];

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Open' },
  { id: 'active', label: 'In progress' },
  { id: 'resolved', label: 'Completed' },
];

const SAMPLE_TASKS = [
  {
    text: 'Ship release notes before Friday',
    quadrant: 'do',
    status: 'active',
  },
  {
    text: 'Fix mobile layout spacing on settings page',
    quadrant: 'do',
    status: 'pending',
  },
  {
    text: 'Outline next month’s project roadmap',
    quadrant: 'schedule',
    status: 'pending',
  },
  {
    text: 'Review automated test coverage',
    quadrant: 'schedule',
    status: 'resolved',
  },
  {
    text: 'Reply to vendor invoice email',
    quadrant: 'delegate',
    status: 'pending',
  },
  {
    text: 'Tidy desktop screenshots folder',
    quadrant: 'later',
    status: 'pending',
  },
];

const STATUS_LABELS = {
  pending: 'To do',
  active: 'In progress',
  resolved: 'Completed',
};

const normalizeQuadrant = (q) =>
  QUADRANTS.some((item) => item.id === q) ? q : 'do';

const TaskGridPage = () => {
  const { addToast } = useToast();
  const [tasks, setTasks] = usePersistentState('task-grid-data', []);
  const [drafts, setDrafts] = useState({
    do: '',
    schedule: '',
    delegate: '',
    later: '',
  });
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const normalizedTasks = useMemo(
    () =>
      (Array.isArray(tasks) ? tasks : []).map((t) => ({
        ...t,
        quadrant: normalizeQuadrant(t.quadrant),
        status: t.status || 'pending',
      })),
    [tasks],
  );

  const stats = useMemo(() => {
    const total = normalizedTasks.length;
    const active = normalizedTasks.filter((t) => t.status === 'active').length;
    const resolved = normalizedTasks.filter(
      (t) => t.status === 'resolved',
    ).length;
    const open = total - resolved;
    const percent = total > 0 ? Math.round((resolved / total) * 100) : 0;
    return { total, active, resolved, open, percent };
  }, [normalizedTasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return normalizedTasks.filter((task) => {
      if (filter === 'open' && task.status === 'resolved') return false;
      if (filter === 'active' && task.status !== 'active') return false;
      if (filter === 'resolved' && task.status !== 'resolved') return false;
      if (q && !task.text.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [normalizedTasks, filter, searchQuery]);

  const addTaskToQuadrant = (quadrantId, e) => {
    e.preventDefault();
    const text = (drafts[quadrantId] || '').trim();
    if (!text) return;
    const newTask = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      text,
      quadrant: quadrantId,
      status: 'pending',
      timestamp: new Date().toISOString(),
    };
    setTasks([newTask, ...normalizedTasks]);
    setDrafts((prev) => ({ ...prev, [quadrantId]: '' }));
    setConfirmClearAll(false);
  };

  const cycleStatus = (id) => {
    setTasks(
      normalizedTasks.map((t) => {
        if (t.id !== id) return t;
        const nextStatus =
          t.status === 'pending'
            ? 'active'
            : t.status === 'active'
              ? 'resolved'
              : 'pending';
        return { ...t, status: nextStatus };
      }),
    );
  };

  const moveQuadrant = (id, quadrant) => {
    setTasks(
      normalizedTasks.map((t) => (t.id === id ? { ...t, quadrant } : t)),
    );
  };

  const removeTask = (id) => {
    setTasks(normalizedTasks.filter((t) => t.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setEditingText('');
    }
  };

  const startEditing = (task) => {
    setEditingId(task.id);
    setEditingText(task.text);
  };

  const commitEdit = (id) => {
    const next = editingText.trim();
    if (!next) {
      setEditingId(null);
      return;
    }
    setTasks(
      normalizedTasks.map((t) => (t.id === id ? { ...t, text: next } : t)),
    );
    setEditingId(null);
    setEditingText('');
  };

  const loadSampleTasks = () => {
    const base = Date.now();
    const seeded = SAMPLE_TASKS.map((item, idx) => ({
      id: base + idx,
      text: item.text,
      quadrant: item.quadrant,
      status: item.status,
      timestamp: new Date().toISOString(),
    }));
    setTasks([...seeded, ...normalizedTasks]);
    addToast({
      title: 'Sample tasks added',
      message: 'Loaded six example tasks across all four quadrants.',
    });
  };

  const clearCompleted = () => {
    if (stats.resolved === 0) return;
    setTasks(normalizedTasks.filter((t) => t.status !== 'resolved'));
    addToast({
      title: 'Completed cleared',
      message: `Removed ${stats.resolved} finished ${stats.resolved === 1 ? 'task' : 'tasks'}.`,
    });
  };

  const clearAll = () => {
    setTasks([]);
    setConfirmClearAll(false);
    addToast({
      title: 'Grid cleared',
      message: 'All tasks have been removed.',
    });
  };

  const buildMarkdown = () => {
    const lines = ['# Task Grid', ''];
    for (const q of QUADRANTS) {
      const items = normalizedTasks.filter((t) => t.quadrant === q.id);
      if (items.length === 0) continue;
      lines.push(`## ${q.title} (${q.subtitle})`);
      for (const task of items) {
        const mark = task.status === 'resolved' ? 'x' : ' ';
        const suffix = task.status === 'active' ? ' *(in progress)*' : '';
        lines.push(`- [${mark}] ${task.text}${suffix}`);
      }
      lines.push('');
    }
    return lines.join('\n').trim() + '\n';
  };

  const handleCopyMarkdown = () => {
    if (normalizedTasks.length === 0) return;
    const md = buildMarkdown();
    navigator.clipboard.writeText(md).then(
      () => {
        setCopiedMd(true);
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setCopiedMd(false), 1800);
        addToast({
          title: 'Markdown copied',
          message: 'Checklist copied to your clipboard.',
        });
      },
      () => {
        addToast({
          title: 'Copy failed',
          message: 'Could not access clipboard.',
          type: 'error',
        });
      },
    );
  };

  const handleDownloadMarkdown = () => {
    if (normalizedTasks.length === 0) return;
    const md = buildMarkdown();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `task-grid-${dateStamp}.md`;
    link.click();
    URL.revokeObjectURL(url);
    addToast({
      title: 'Markdown exported',
      message: `Saved as task-grid-${dateStamp}.md.`,
    });
  };

  return (
    <StudioSurface>
      <Seo
        title="Task Grid | Fezcodex"
        description="Organize your work in an Eisenhower priority matrix with local persistence, status cycling, and Markdown export."
        keywords={[
          'Fezcodex',
          'task manager',
          'to-do list',
          'eisenhower matrix',
          'priority grid',
          'markdown checklist',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">PRODUCTIVITY · PRIORITY MATRIX</p>
            <h1 className="std-title">Task grid</h1>
            <p className="std-intro">
              Sort your day across four priority quadrants. Click any check box
              to cycle from to-do to in progress to done — everything saves
              automatically in your browser.
            </p>
          </div>
          <div className="sapp-head-actions">
            {normalizedTasks.length === 0 && (
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={loadSampleTasks}
              >
                <SparkleIcon weight="bold" size={16} aria-hidden="true" />
                Load sample week
              </button>
            )}
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleCopyMarkdown}
              disabled={normalizedTasks.length === 0}
            >
              {copiedMd ? (
                <>
                  <CheckIcon weight="bold" size={16} aria-hidden="true" />
                  Copied Markdown
                </>
              ) : (
                <>
                  <CopySimpleIcon weight="bold" size={16} aria-hidden="true" />
                  Copy Markdown
                </>
              )}
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleDownloadMarkdown}
              disabled={normalizedTasks.length === 0}
            >
              <DownloadSimpleIcon weight="bold" size={16} aria-hidden="true" />
              Export .md
            </button>
          </div>
        </header>

        {/* Studio Overview Stage */}
        <section
          className="sapp-stage std-flow tg-stage"
          aria-labelledby="tg-overview-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="tg-overview-title" className="sapp-sr">
            Progress overview
          </h2>

          <div className="tg-stage-top">
            <div className="tg-progress-wrap" style={{ flex: '1 1 280px' }}>
              <div className="tg-progress-meta">
                <span className="tg-progress-pct">{stats.percent}%</span>
                <p className="tg-progress-sub">
                  {stats.total === 0
                    ? 'Add a task in any quadrant below to begin.'
                    : `${stats.resolved} of ${stats.total} ${stats.total === 1 ? 'task' : 'tasks'} completed`}
                </p>
              </div>
              <div
                className="tg-progress-track"
                role="progressbar"
                aria-valuenow={stats.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Overall task completion"
              >
                <div
                  className="tg-progress-fill"
                  style={{ width: `${stats.percent}%` }}
                />
              </div>
            </div>
            <span className="sapp-chip sapp-chip-sage">
              Saved in this browser
            </span>
          </div>

          <dl className="tg-stage-stats">
            <div>
              <dt>Total</dt>
              <dd>{stats.total}</dd>
            </div>
            <div>
              <dt>Open</dt>
              <dd>{stats.open}</dd>
            </div>
            <div>
              <dt>In progress</dt>
              <dd>{stats.active}</dd>
            </div>
            <div>
              <dt>Completed</dt>
              <dd>{stats.resolved}</dd>
            </div>
          </dl>
        </section>

        {/* Filter & Utility Bar */}
        <div className="sapp-bar tg-toolbar">
          <div className="tg-toolbar-left">
            <div
              className="sapp-tabs"
              role="group"
              aria-label="Filter tasks by status"
            >
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={filter === f.id}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="tg-search-wrap">
              <MagnifyingGlassIcon
                size={16}
                weight="bold"
                className="tg-search-icon"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter tasks…"
                aria-label="Search tasks"
                className="sapp-input tg-search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="tg-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <XIcon size={13} weight="bold" />
                </button>
              )}
            </div>
          </div>

          <div className="tg-toolbar-actions">
            {stats.resolved > 0 && (
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={clearCompleted}
              >
                Clear completed ({stats.resolved})
              </button>
            )}
            <button
              type="button"
              className="sapp-btn-sm"
              onClick={() => setConfirmClearAll(true)}
              disabled={normalizedTasks.length === 0}
            >
              <ArrowCounterClockwiseIcon
                size={14}
                weight="bold"
                aria-hidden="true"
              />
              Clear all
            </button>
          </div>
        </div>

        {confirmClearAll && (
          <div className="tg-confirm-banner" role="alert">
            <span>
              Clear all {stats.total} {stats.total === 1 ? 'task' : 'tasks'}{' '}
              from your local browser storage? This cannot be undone.
            </span>
            <div className="tg-confirm-actions">
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={() => setConfirmClearAll(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="sapp-btn-terra"
                style={{ padding: '7px 14px', fontSize: '0.8125rem' }}
                onClick={clearAll}
              >
                Yes, clear all
              </button>
            </div>
          </div>
        )}

        {/* 2x2 Priority Matrix */}
        <div className="tg-matrix">
          {QUADRANTS.map((quad) => {
            const allInQuad = normalizedTasks.filter(
              (t) => t.quadrant === quad.id,
            );
            const visibleInQuad = filteredTasks.filter(
              (t) => t.quadrant === quad.id,
            );
            const doneCount = allInQuad.filter(
              (t) => t.status === 'resolved',
            ).length;

            return (
              <section
                key={quad.id}
                className={`tg-quadrant is-${quad.id}`}
                aria-labelledby={`tg-q-${quad.id}`}
              >
                <div className="tg-quadrant-head">
                  <div className="tg-quadrant-title-wrap">
                    <span className="tg-quadrant-dot" aria-hidden="true" />
                    <div>
                      <h2 id={`tg-q-${quad.id}`} className="tg-quadrant-title">
                        {quad.title}
                      </h2>
                      <p className="tg-quadrant-sub">{quad.subtitle}</p>
                    </div>
                  </div>
                  <span className={`sapp-chip ${quad.chipClass}`}>
                    {doneCount}/{allInQuad.length}
                  </span>
                </div>

                <form
                  className="tg-quick-form"
                  onSubmit={(e) => addTaskToQuadrant(quad.id, e)}
                >
                  <input
                    type="text"
                    value={drafts[quad.id]}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [quad.id]: e.target.value,
                      }))
                    }
                    placeholder={quad.placeholder}
                    aria-label={`Add a task to ${quad.title}`}
                    className="sapp-input tg-quick-input"
                  />
                  <button
                    type="submit"
                    className="tg-quick-add"
                    disabled={!drafts[quad.id].trim()}
                    aria-label={`Add task to ${quad.title}`}
                  >
                    <PlusIcon weight="bold" size={18} aria-hidden="true" />
                  </button>
                </form>

                {visibleInQuad.length > 0 ? (
                  <ul className="tg-list">
                    {visibleInQuad.map((task) => {
                      const isEditing = editingId === task.id;
                      return (
                        <li
                          key={task.id}
                          className={`tg-item${task.status === 'active' ? ' is-active' : task.status === 'resolved' ? ' is-resolved' : ''}`}
                        >
                          <button
                            type="button"
                            className={`tg-status-btn${task.status === 'active' ? ' is-active' : task.status === 'resolved' ? ' is-resolved' : ''}`}
                            onClick={() => cycleStatus(task.id)}
                            title={`Status: ${STATUS_LABELS[task.status]} (click to cycle)`}
                            aria-label={`Cycle status for "${task.text}" (currently ${STATUS_LABELS[task.status]})`}
                          >
                            {task.status === 'resolved' && (
                              <CheckIcon
                                size={15}
                                weight="bold"
                                aria-hidden="true"
                              />
                            )}
                            {task.status === 'active' && (
                              <ClockIcon
                                size={15}
                                weight="bold"
                                aria-hidden="true"
                              />
                            )}
                          </button>

                          <div className="tg-item-body">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editingText}
                                onChange={(e) => setEditingText(e.target.value)}
                                onBlur={() => commitEdit(task.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitEdit(task.id);
                                  if (e.key === 'Escape') {
                                    setEditingId(null);
                                    setEditingText('');
                                  }
                                }}
                                autoFocus
                                aria-label="Edit task text"
                                className="sapp-input tg-edit-input"
                              />
                            ) : (
                              <>
                                <span
                                  className="tg-item-text"
                                  onDoubleClick={() => startEditing(task)}
                                >
                                  {task.text}
                                </span>
                                {task.status === 'active' && (
                                  <span className="tg-item-badge">
                                    In progress
                                  </span>
                                )}
                              </>
                            )}
                          </div>

                          <div className="tg-item-actions">
                            <select
                              value={task.quadrant}
                              onChange={(e) =>
                                moveQuadrant(task.id, e.target.value)
                              }
                              aria-label={`Move "${task.text}" to another quadrant`}
                              className="tg-move-select"
                            >
                              {QUADRANTS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.title}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              className="tg-icon-btn"
                              onClick={() => startEditing(task)}
                              aria-label={`Edit "${task.text}"`}
                              title="Edit task"
                            >
                              <PencilSimpleIcon
                                size={15}
                                weight="bold"
                                aria-hidden="true"
                              />
                            </button>

                            <button
                              type="button"
                              className="tg-icon-btn is-danger"
                              onClick={() => removeTask(task.id)}
                              aria-label={`Delete "${task.text}"`}
                              title="Delete task"
                            >
                              <TrashIcon
                                size={15}
                                weight="bold"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="tg-empty">
                    {allInQuad.length === 0
                      ? 'Nothing here yet.'
                      : 'No tasks match the current filter.'}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <div className="tg-footer-note">
          <div className="tg-legend">
            <span className="tg-legend-item">
              Click status box to cycle: To do → In progress → Completed
            </span>
            <span className="tg-legend-item">Double-click a task to edit</span>
          </div>
          <span>
            Tasks stay in localStorage on this device; export Markdown to back
            up or share.
          </span>
        </div>
      </div>
    </StudioSurface>
  );
};

export default TaskGridPage;
