import React, { useState, useRef, useEffect } from 'react';
import {
  PlusIcon,
  ArrowCounterClockwiseIcon,
  CameraIcon,
  FloppyDiskIcon,
  DownloadSimpleIcon,
  EraserIcon,
  CheckCircleIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  PencilSimpleIcon,
  TrashIcon,
  UploadSimpleIcon,
  XIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import html2canvas from 'html2canvas';
import { useToast } from '../../../hooks/useToast';
import './TierForge.css';

const DEFAULT_TIERS = [
  { id: 't1', label: 'S', color: '#e87d67', items: [] },
  { id: 't2', label: 'A', color: '#f0ae6b', items: [] },
  { id: 't3', label: 'B', color: '#ebd075', items: [] },
  { id: 't4', label: 'C', color: '#9bc99b', items: [] },
  { id: 't5', label: 'D', color: '#9bb7d4', items: [] },
];

const TIER_SWATCHES = [
  '#e87d67',
  '#f0ae6b',
  '#ebd075',
  '#9bc99b',
  '#9bb7d4',
  '#c5a3d6',
  '#c96442',
  '#3f7a5c',
  '#365c97',
  '#77518b',
  '#d8d3c9',
  '#16130f',
];

const SAMPLE_ITEMS = [
  'Pour-over',
  'Espresso',
  'Matcha',
  'Cold brew',
  'Chai latte',
  'Earl Grey',
];

const LOCAL_STORAGE_KEY = 'fezcodex_tier_forge_data';

function getContrastInk(hex) {
  if (!hex || !hex.startsWith('#') || hex.length !== 7) return '#16130f';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.52 ? '#16130f' : '#ffffff';
}

const TierForge = () => {
  const [boardTitle, setBoardTitle] = useState('My Tier List');
  const [tiers, setTiers] = useState(DEFAULT_TIERS);
  const [poolItems, setPoolItems] = useState([]);
  const [dragData, setDragData] = useState(null);
  const [dragOverTarget, setDragOverTarget] = useState(null);
  const [hasSavedData, setHasSavedData] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [editingTier, setEditingTier] = useState(null);
  const [confirmation, setConfirmation] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: '',
    tone: 'main',
    onConfirm: () => {},
  });

  const chartRef = useRef(null);
  const fileInputRef = useRef(null);
  const { addToast } = useToast();

  useEffect(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      setHasSavedData(true);
    }
  }, []);

  // Close open modals with Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (editingTier) setEditingTier(null);
      if (confirmation.isOpen) {
        setConfirmation((prev) => ({ ...prev, isOpen: false }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editingTier, confirmation.isOpen]);

  const handleDragStart = (e, itemId, sourceId) => {
    setDragData({ itemId, sourceId });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({ itemId, sourceId }));
  };

  const handleDragOver = (e, targetId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverTarget !== targetId) {
      setDragOverTarget(targetId);
    }
  };

  const handleDragLeave = (e, targetId) => {
    if (!e.currentTarget.contains(e.relatedTarget) && dragOverTarget === targetId) {
      setDragOverTarget(null);
    }
  };

  const readImageFiles = (fileList) => {
    const files = Array.from(fileList).filter((f) =>
      f.type.startsWith('image/'),
    );
    if (files.length === 0) return;

    const loaded = [];
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        loaded.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          type: 'image',
          content: event.target.result,
          name: file.name,
        });
        if (loaded.length === files.length) {
          setPoolItems((prev) => [...prev, ...loaded]);
          addToast({
            title: 'Images added',
            message: `${loaded.length} ${loaded.length === 1 ? 'image' : 'images'} added to unranked pool.`,
          });
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDrop = (e, targetId) => {
    e.preventDefault();
    setDragOverTarget(null);

    // Allow dropping external image files straight onto the pool
    if (
      targetId === 'pool' &&
      e.dataTransfer.files &&
      e.dataTransfer.files.length > 0
    ) {
      readImageFiles(e.dataTransfer.files);
      return;
    }

    let data;
    try {
      const rawData = e.dataTransfer.getData('text/plain');
      if (!rawData && !dragData) return;
      data = dragData || JSON.parse(rawData);
    } catch {
      addToast({
        title: 'Invalid drop',
        message: 'Only Tier Forge items or images can be dropped here.',
        type: 'error',
      });
      return;
    }

    if (!data || !data.itemId || !data.sourceId) {
      return;
    }

    const { itemId, sourceId } = data;
    if (sourceId === targetId) {
      setDragData(null);
      return;
    }

    let item;
    if (sourceId === 'pool') {
      item = poolItems.find((i) => i.id === itemId);
    } else {
      const sourceTier = tiers.find((t) => t.id === sourceId);
      item = sourceTier?.items.find((i) => i.id === itemId);
    }

    if (!item) return;

    if (sourceId === 'pool') {
      setPoolItems((prev) => prev.filter((i) => i.id !== itemId));
    } else {
      setTiers((prev) =>
        prev.map((t) =>
          t.id === sourceId
            ? { ...t, items: t.items.filter((i) => i.id !== itemId) }
            : t,
        ),
      );
    }

    if (targetId === 'pool') {
      setPoolItems((prev) => [...prev, item]);
    } else {
      setTiers((prev) =>
        prev.map((t) =>
          t.id === targetId ? { ...t, items: [...t.items, item] } : t,
        ),
      );
    }

    setDragData(null);
  };

  const addTier = () => {
    const nextColor =
      TIER_SWATCHES[tiers.length % TIER_SWATCHES.length] || '#d8d3c9';
    const newTier = {
      id: `t-${Date.now()}`,
      label: 'NEW',
      color: nextColor,
      items: [],
    };
    setTiers((prev) => [...prev, newTier]);
  };

  const saveTierEdit = (e) => {
    e.preventDefault();
    if (!editingTier) return;
    const cleanLabel = editingTier.label.trim() || 'TIER';
    setTiers((prev) =>
      prev.map((t) =>
        t.id === editingTier.id
          ? { ...t, label: cleanLabel, color: editingTier.color }
          : t,
      ),
    );
    setEditingTier(null);
  };

  const deleteTier = (id) => {
    const tierToDelete = tiers.find((t) => t.id === id);
    if (!tierToDelete) return;
    if (tierToDelete.items.length > 0) {
      setPoolItems((prev) => [...prev, ...tierToDelete.items]);
    }
    setTiers((prev) => prev.filter((t) => t.id !== id));
  };

  const moveTier = (id, direction) => {
    setTiers((prev) => {
      const index = prev.findIndex((t) => t.id === id);
      if (index < 0) return prev;
      const next = [...prev];
      if (direction === 'up' && index > 0) {
        [next[index], next[index - 1]] = [next[index - 1], next[index]];
      } else if (direction === 'down' && index < next.length - 1) {
        [next[index], next[index + 1]] = [next[index + 1], next[index]];
      }
      return next;
    });
  };

  const deleteItem = (itemId, sourceId) => {
    if (sourceId === 'pool') {
      setPoolItems((prev) => prev.filter((i) => i.id !== itemId));
    } else {
      setTiers((prev) =>
        prev.map((t) =>
          t.id === sourceId
            ? { ...t, items: t.items.filter((i) => i.id !== itemId) }
            : t,
        ),
      );
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files?.length) {
      readImageFiles(e.target.files);
    }
    e.target.value = null;
  };

  const handleTextAdd = (e) => {
    if (e) e.preventDefault();
    if (!textInput.trim()) return;

    const parts = textInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    const created = parts.map((text, idx) => ({
      id: `txt-${Date.now()}-${idx}`,
      type: 'text',
      content: text,
    }));

    setPoolItems((prev) => [...prev, ...created]);
    setTextInput('');
    addToast({
      title: 'Items added',
      message: `${created.length} text ${created.length === 1 ? 'card' : 'cards'} added to pool.`,
      duration: 2000,
    });
  };

  const loadStarterPack = () => {
    const starter = SAMPLE_ITEMS.map((label, idx) => ({
      id: `sample-${Date.now()}-${idx}`,
      type: 'text',
      content: label,
    }));
    setPoolItems((prev) => [...prev, ...starter]);
    addToast({
      title: 'Starter items loaded',
      message: 'Drag cards into any tier row to rank them.',
      duration: 2200,
    });
  };

  const closeConfirmation = () => {
    setConfirmation((prev) => ({ ...prev, isOpen: false }));
  };

  const handleReset = () => {
    setConfirmation({
      isOpen: true,
      title: 'Reset tier board?',
      message:
        'All ranked items will return to the unranked pool and rows will reset to S through D.',
      confirmText: 'Reset board',
      tone: 'main',
      onConfirm: () => {
        const allItems = tiers.flatMap((t) => t.items);
        setPoolItems((prev) => [...prev, ...allItems]);
        setTiers(DEFAULT_TIERS.map((t) => ({ ...t, items: [] })));
        addToast({ title: 'Board reset', message: 'Items returned to pool.' });
        closeConfirmation();
      },
    });
  };

  const handleClear = () => {
    setConfirmation({
      isOpen: true,
      title: 'Clear all items?',
      message:
        'This removes every card from the board and pool, and clears any saved browser draft.',
      confirmText: 'Clear everything',
      tone: 'terra',
      onConfirm: () => {
        setPoolItems([]);
        setTiers(DEFAULT_TIERS.map((t) => ({ ...t, items: [] })));
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        setHasSavedData(false);
        addToast({ title: 'Cleared', message: 'All items removed.' });
        closeConfirmation();
      },
    });
  };

  const handleSaveToLocal = () => {
    try {
      const data = { boardTitle, tiers, poolItems, timestamp: Date.now() };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
      setHasSavedData(true);
      addToast({
        title: 'Saved locally',
        message: 'Your tier list is stored in this browser.',
      });
    } catch (error) {
      console.error('Save failed:', error);
      addToast({
        title: 'Save failed',
        message: 'Could not save data (browser storage may be full).',
        type: 'error',
      });
    }
  };

  const handleLoadFromLocal = () => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (!saved) {
        addToast({
          title: 'Nothing saved yet',
          message: 'Save a tier list first to reload it later.',
          type: 'info',
        });
        return;
      }
      const parsed = JSON.parse(saved);

      setConfirmation({
        isOpen: true,
        title: 'Load saved tier list?',
        message: 'Your current unsaved changes will be replaced.',
        confirmText: 'Load saved',
        tone: 'sage',
        onConfirm: () => {
          if (parsed.boardTitle) setBoardTitle(parsed.boardTitle);
          setTiers(parsed.tiers || DEFAULT_TIERS);
          setPoolItems(parsed.poolItems || []);
          addToast({ title: 'Loaded', message: 'Saved tier list restored.' });
          closeConfirmation();
        },
      });
    } catch (error) {
      console.error('Load failed:', error);
      addToast({
        title: 'Load failed',
        message: 'Saved data could not be read.',
        type: 'error',
      });
    }
  };

  const handleExport = async () => {
    if (!chartRef.current) return;

    try {
      addToast({
        title: 'Exporting PNG',
        message: 'Rendering your tier list...',
        duration: 1800,
      });

      const canvas = await html2canvas(chartRef.current, {
        backgroundColor: '#faf9f6',
        useCORS: true,
        allowTaint: true,
        scale: 2,
        scrollX: 0,
        scrollY: -window.scrollY,
        onclone: (doc) => {
          const chart = doc.getElementById('tier-forge-chart');
          if (chart) {
            chart.style.overflow = 'visible';
            chart.style.height = 'auto';
          }
          // Replace the title input with plain heading text for clean rendering
          const titleInput = doc.querySelector('.tf-title-input');
          if (titleInput) {
            const heading = doc.createElement('div');
            heading.textContent = titleInput.value || 'Tier List';
            heading.style.fontFamily = "'Studio Display', system-ui, sans-serif";
            heading.style.fontSize = '1.45rem';
            heading.style.fontWeight = '700';
            heading.style.color = '#16130f';
            titleInput.replaceWith(heading);
          }
        },
      });

      const link = document.createElement('a');
      link.download = `tier-forge-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      addToast({ title: 'PNG downloaded', message: 'Tier list saved to device.' });
    } catch (err) {
      console.error(err);
      addToast({
        title: 'Export failed',
        message: 'Could not capture the tier list image.',
        type: 'error',
      });
    }
  };

  const rankedCount = tiers.reduce((sum, t) => sum + t.items.length, 0);
  const totalCount = rankedCount + poolItems.length;

  return (
    <div className="tf-root">
      {/* Studio Action Bar */}
      <div className="tf-toolbar">
        <div className="tf-toolbar-group">
          <button type="button" className="sapp-btn-sage" onClick={addTier}>
            <PlusIcon weight="bold" size={16} aria-hidden="true" />
            Add tier
          </button>
          <button type="button" className="sapp-btn-soft" onClick={handleReset}>
            <ArrowCounterClockwiseIcon
              weight="bold"
              size={15}
              aria-hidden="true"
            />
            Reset
          </button>
          <button type="button" className="sapp-btn-soft" onClick={handleClear}>
            <EraserIcon weight="bold" size={15} aria-hidden="true" />
            Clear all
          </button>
        </div>

        <div className="tf-toolbar-group">
          <button
            type="button"
            className="sapp-btn-soft"
            onClick={handleSaveToLocal}
            title="Save tier list to browser storage"
          >
            <FloppyDiskIcon weight="bold" size={15} aria-hidden="true" />
            Save
          </button>
          <button
            type="button"
            className="sapp-btn-soft"
            onClick={handleLoadFromLocal}
            title="Load saved tier list"
          >
            <DownloadSimpleIcon weight="bold" size={15} aria-hidden="true" />
            Load
          </button>
          {hasSavedData && (
            <span className="sapp-chip sapp-chip-sage">
              <CheckCircleIcon weight="fill" size={14} aria-hidden="true" />
              Saved draft
            </span>
          )}
          <button type="button" className="sapp-btn-main" onClick={handleExport}>
            <CameraIcon weight="fill" size={17} aria-hidden="true" />
            Export PNG
          </button>
        </div>
      </div>

      {/* Main Tier Board */}
      <div ref={chartRef} id="tier-forge-chart" className="tf-board-wrap">
        <div className="tf-board-header">
          <input
            type="text"
            value={boardTitle}
            onChange={(e) => setBoardTitle(e.target.value)}
            placeholder="Name your tier list..."
            className="tf-title-input"
            aria-label="Tier list title"
          />
          <span className="tf-board-meta">
            {rankedCount} ranked · {tiers.length} tiers
          </span>
        </div>

        {tiers.map((tier, index) => {
          const inkColor = getContrastInk(tier.color);
          const isOver = dragOverTarget === tier.id;
          return (
            <div key={tier.id} className="tf-row">
              <div
                className="tf-row-badge"
                style={{ backgroundColor: tier.color, color: inkColor }}
              >
                <span
                  className="tf-row-label"
                  onDoubleClick={() =>
                    setEditingTier({
                      id: tier.id,
                      label: tier.label,
                      color: tier.color,
                    })
                  }
                  title="Double-click to edit tier"
                >
                  {tier.label}
                </span>

                <div className="tf-row-actions" data-html2canvas-ignore="true">
                  <div className="tf-row-action-pair">
                    <button
                      type="button"
                      className="tf-icon-btn"
                      onClick={() => moveTier(tier.id, 'up')}
                      disabled={index === 0}
                      title="Move tier up"
                      aria-label={`Move ${tier.label} up`}
                    >
                      <ArrowUpIcon weight="bold" size={14} />
                    </button>
                    <button
                      type="button"
                      className="tf-icon-btn"
                      onClick={() => moveTier(tier.id, 'down')}
                      disabled={index === tiers.length - 1}
                      title="Move tier down"
                      aria-label={`Move ${tier.label} down`}
                    >
                      <ArrowDownIcon weight="bold" size={14} />
                    </button>
                  </div>
                  <div className="tf-row-action-pair">
                    <button
                      type="button"
                      className="tf-icon-btn"
                      onClick={() =>
                        setEditingTier({
                          id: tier.id,
                          label: tier.label,
                          color: tier.color,
                        })
                      }
                      title="Edit label and color"
                      aria-label={`Edit ${tier.label}`}
                    >
                      <PencilSimpleIcon weight="bold" size={14} />
                    </button>
                    <button
                      type="button"
                      className="tf-icon-btn is-danger"
                      onClick={() => deleteTier(tier.id)}
                      title="Delete tier (items move to pool)"
                      aria-label={`Delete ${tier.label}`}
                    >
                      <TrashIcon weight="bold" size={14} />
                    </button>
                  </div>
                </div>
              </div>

              <div
                className={`tf-dropzone${isOver ? ' is-over' : ''}`}
                onDrop={(e) => handleDrop(e, tier.id)}
                onDragOver={(e) => handleDragOver(e, tier.id)}
                onDragLeave={(e) => handleDragLeave(e, tier.id)}
              >
                {tier.items.map((item) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, item.id, tier.id)}
                    className="tf-item"
                  >
                    {item.type === 'image' ? (
                      <img
                        src={item.content}
                        alt={item.name || 'Tier item'}
                        className="tf-item-img"
                      />
                    ) : (
                      <div className="tf-item-text-wrap">
                        <span className="tf-item-text">{item.content}</span>
                      </div>
                    )}
                    <button
                      type="button"
                      className="tf-item-delete"
                      onClick={() => deleteItem(item.id, tier.id)}
                      title="Remove item"
                      aria-label="Remove item"
                      data-html2canvas-ignore="true"
                    >
                      <XIcon weight="bold" size={12} />
                    </button>
                  </div>
                ))}

                {tier.items.length === 0 && (
                  <div className="tf-drop-empty" data-html2canvas-ignore="true">
                    Drop items here
                  </div>
                )}
              </div>
            </div>
          );
        })}

        <div className="tf-board-footer">
          <span>Fezcodex · Tier Forge</span>
          <span>Hover any tier label to reorder or customize</span>
        </div>
      </div>

      {/* Unranked Item Pool */}
      <section className="sapp-card" aria-labelledby="tf-pool-title">
        <div className="sapp-card-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 id="tf-pool-title">Unranked items</h2>
            <span className="sapp-chip sapp-chip-neutral">
              {poolItems.length}
            </span>
          </div>

          <div className="tf-pool-controls">
            <form className="tf-text-add" onSubmit={handleTextAdd}>
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Add text cards (comma-separated)..."
                className="sapp-input"
                style={{ padding: '9px 13px', fontSize: '0.875rem' }}
                aria-label="Add text item"
              />
              <button
                type="submit"
                className="sapp-btn-soft"
                disabled={!textInput.trim()}
              >
                <PlusIcon weight="bold" size={15} aria-hidden="true" />
                Add
              </button>
            </form>

            <button
              type="button"
              className="sapp-btn-main"
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadSimpleIcon weight="bold" size={16} aria-hidden="true" />
              Upload images
            </button>
            <input
              type="file"
              multiple
              accept="image/*"
              ref={fileInputRef}
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </div>
        </div>

        <div
          className={`tf-pool-drop${dragOverTarget === 'pool' ? ' is-over' : ''}`}
          onDrop={(e) => handleDrop(e, 'pool')}
          onDragOver={(e) => handleDragOver(e, 'pool')}
          onDragLeave={(e) => handleDragLeave(e, 'pool')}
        >
          {poolItems.map((item) => (
            <div
              key={item.id}
              draggable
              onDragStart={(e) => handleDragStart(e, item.id, 'pool')}
              className="tf-item"
            >
              {item.type === 'image' ? (
                <img
                  src={item.content}
                  alt={item.name || 'Unranked item'}
                  className="tf-item-img"
                />
              ) : (
                <div className="tf-item-text-wrap">
                  <span className="tf-item-text">{item.content}</span>
                </div>
              )}
              <button
                type="button"
                className="tf-item-delete"
                onClick={() => deleteItem(item.id, 'pool')}
                title="Remove item"
                aria-label="Remove item"
              >
                <XIcon weight="bold" size={12} />
              </button>
            </div>
          ))}

          {poolItems.length === 0 && (
            <div className="tf-pool-empty">
              <span>
                Upload images, drop image files here, or type text labels above.
              </span>
              {totalCount === 0 && (
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={loadStarterPack}
                >
                  <SparkleIcon weight="fill" size={14} aria-hidden="true" />
                  Try starter cards
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Edit Tier Modal */}
      {editingTier && (
        <div
          className="tf-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tf-edit-title"
          onClick={() => setEditingTier(null)}
        >
          <form
            className="tf-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveTierEdit}
          >
            <div className="tf-modal-head">
              <h2 id="tf-edit-title">Edit tier</h2>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={() => setEditingTier(null)}
                aria-label="Close"
              >
                <XIcon weight="bold" size={14} />
              </button>
            </div>

            <div className="tf-modal-body">
              <div>
                <label htmlFor="tf-tier-label" className="sapp-label">
                  Label
                </label>
                <input
                  id="tf-tier-label"
                  type="text"
                  value={editingTier.label}
                  onChange={(e) =>
                    setEditingTier((prev) => ({
                      ...prev,
                      label: e.target.value,
                    }))
                  }
                  className="sapp-input"
                  placeholder="e.g. S, Top Pick, Classics"
                  autoFocus
                />
              </div>

              <div>
                <span className="sapp-label">Color</span>
                <div className="tf-swatches">
                  {TIER_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      className="tf-swatch"
                      style={{ backgroundColor: swatch }}
                      aria-label={`Select color ${swatch}`}
                      aria-pressed={editingTier.color === swatch}
                      onClick={() =>
                        setEditingTier((prev) => ({ ...prev, color: swatch }))
                      }
                    />
                  ))}
                </div>
              </div>

              <div className="tf-color-row">
                <input
                  type="color"
                  value={editingTier.color}
                  onChange={(e) =>
                    setEditingTier((prev) => ({
                      ...prev,
                      color: e.target.value,
                    }))
                  }
                  className="tf-color-input"
                  aria-label="Custom tier color"
                />
                <input
                  type="text"
                  value={editingTier.color}
                  onChange={(e) =>
                    setEditingTier((prev) => ({
                      ...prev,
                      color: e.target.value,
                    }))
                  }
                  className="sapp-input is-mono"
                  aria-label="Hex color value"
                />
              </div>
            </div>

            <div className="tf-modal-actions">
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={() => setEditingTier(null)}
              >
                Cancel
              </button>
              <button type="submit" className="sapp-btn-main">
                Save changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmation.isOpen && (
        <div
          className="tf-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tf-confirm-title"
          onClick={closeConfirmation}
        >
          <div className="tf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tf-modal-head">
              <h2 id="tf-confirm-title">{confirmation.title}</h2>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={closeConfirmation}
                aria-label="Close"
              >
                <XIcon weight="bold" size={14} />
              </button>
            </div>

            <p className="std-muted" style={{ margin: 0 }}>
              {confirmation.message}
            </p>

            <div className="tf-modal-actions">
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={closeConfirmation}
              >
                Cancel
              </button>
              <button
                type="button"
                className={
                  confirmation.tone === 'terra'
                    ? 'sapp-btn-terra'
                    : confirmation.tone === 'sage'
                      ? 'sapp-btn-sage'
                      : 'sapp-btn-main'
                }
                onClick={confirmation.onConfirm}
              >
                {confirmation.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TierForge;
