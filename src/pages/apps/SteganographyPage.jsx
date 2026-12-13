import React, {
  useState,
  useRef,
  useMemo,
  useEffect,
  useCallback,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  DownloadSimpleIcon,
  ImageIcon,
  LockKeyIcon,
  LockKeyOpenIcon,
  MagnifyingGlassIcon,
  UploadSimpleIcon,
  CopySimpleIcon,
  CheckIcon,
  SparkleIcon,
  TrashIcon,
  ShieldCheckIcon,
  ArrowsLeftRightIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './Steganography.css';

const MAGIC_HEADER = 'FEZ';
const HEADER_OVERHEAD_BYTES = MAGIC_HEADER.length + 4; // 3-byte magic + 4-byte uint32 length

const formatBytes = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const stringToBits = (str) => {
  const bytes = new TextEncoder().encode(str);
  const bits = [];
  for (let i = 0; i < bytes.length; i++) {
    for (let j = 7; j >= 0; j--) {
      bits.push((bytes[i] >> j) & 1);
    }
  }
  return bits;
};

const bitsToString = (bits) => {
  const bytes = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < bytes.length; i++) {
    let byte = 0;
    for (let j = 0; j < 8; j++) {
      byte = (byte << 1) | bits[i * 8 + j];
    }
    bytes[i] = byte;
  }
  return new TextDecoder().decode(bytes);
};

function createSampleCoverDataUrl() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');

  // Warm Studio Daylight abstract artwork
  const grad = ctx.createLinearGradient(0, 0, 640, 420);
  grad.addColorStop(0, '#f7dfd3');
  grad.addColorStop(0.55, '#fbf4e6');
  grad.addColorStop(1, '#dcebe1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 420);

  ctx.fillStyle = '#c96442';
  ctx.beginPath();
  ctx.arc(170, 155, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3f7a5c';
  ctx.beginPath();
  ctx.roundRect(290, 96, 220, 220, 40);
  ctx.fill();

  ctx.fillStyle = '#e3b65b';
  ctx.beginPath();
  ctx.arc(465, 295, 76, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#16130f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(320, 210, 235, 115, -0.22, 0, Math.PI * 2);
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

function SteganographyPage() {
  const { addToast } = useToast();
  const [image, setImage] = useState(null);
  const [imageMeta, setImageMeta] = useState(null); // { width, height, name }
  const [mode, setMode] = useState('encode'); // 'encode' | 'decode'
  const [message, setMessage] = useState('');
  const [decodedMessage, setDecodedMessage] = useState('');
  const [decodeError, setDecodeError] = useState('');
  const [encodedImage, setEncodedImage] = useState(null);
  const [encodedByteCount, setEncodedByteCount] = useState(0);
  const [previewTab, setPreviewTab] = useState('source'); // 'source' | 'encoded'
  const [isDragging, setIsDragging] = useState(false);
  const [copiedDecoded, setCopiedDecoded] = useState(false);

  const fileInputRef = useRef(null);
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const loadDataUrl = useCallback(
    (dataUrl, fileName = 'image.png') => {
      const img = new Image();
      img.onload = () => {
        setImage(dataUrl);
        setImageMeta({
          width: img.width,
          height: img.height,
          name: fileName,
        });
        setEncodedImage(null);
        setEncodedByteCount(0);
        setDecodedMessage('');
        setDecodeError('');
        setPreviewTab('source');
      };
      img.onerror = () => {
        addToast({
          title: 'Could not read image',
          message: 'Please choose a valid PNG or image file.',
          type: 'error',
        });
      };
      img.src = dataUrl;
    },
    [addToast],
  );

  const loadFile = useCallback(
    (file) => {
      if (!file || !file.type.startsWith('image/')) {
        addToast({
          title: 'Unsupported file',
          message: 'Please drop or select an image file (PNG recommended).',
          type: 'error',
        });
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        loadDataUrl(event.target.result, file.name);
      };
      reader.readAsDataURL(file);
    },
    [addToast, loadDataUrl],
  );

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
    e.target.value = '';
  };

  // Allow pasting an image directly from the clipboard.
  useEffect(() => {
    const onPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            loadFile(file);
            addToast({
              title: 'Image pasted',
              message: 'Loaded image from your clipboard.',
            });
          }
          break;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadFile, addToast]);

  const capacity = useMemo(() => {
    const messageBytes = new TextEncoder().encode(message).length;
    if (!imageMeta) {
      return {
        maxBytes: 0,
        messageBytes,
        remainingBytes: 0,
        pct: 0,
        overCapacity: false,
      };
    }
    const totalBits = imageMeta.width * imageMeta.height * 3;
    const maxBytes = Math.max(
      0,
      Math.floor(totalBits / 8) - HEADER_OVERHEAD_BYTES,
    );
    const pct = maxBytes > 0 ? (messageBytes / maxBytes) * 100 : 0;
    return {
      maxBytes,
      messageBytes,
      remainingBytes: Math.max(0, maxBytes - messageBytes),
      pct,
      overCapacity: messageBytes > maxBytes,
    };
  }, [imageMeta, message]);

  const encodeMessage = () => {
    if (!image || !message) {
      addToast({
        title: 'Missing input',
        message: 'Provide both a cover image and a message to hide.',
        type: 'error',
      });
      return;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = image;

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      const headerBits = stringToBits(MAGIC_HEADER);
      const msgBytes = new TextEncoder().encode(message);
      const len = msgBytes.length;
      const lengthBits = [];
      for (let i = 31; i >= 0; i--) {
        lengthBits.push((len >>> i) & 1);
      }

      const msgBits = stringToBits(message);
      const allBits = [...headerBits, ...lengthBits, ...msgBits];

      if (allBits.length > (data.length / 4) * 3) {
        addToast({
          title: 'Message too large',
          message: 'Shorten the message or choose a larger image.',
          type: 'error',
        });
        return;
      }

      let bitIndex = 0;
      for (let i = 0; i < data.length && bitIndex < allBits.length; i += 4) {
        for (let j = 0; j < 3 && bitIndex < allBits.length; j++) {
          data[i + j] = (data[i + j] & 0xfe) | allBits[bitIndex++];
        }
      }

      ctx.putImageData(imageData, 0, 0);
      setEncodedImage(canvas.toDataURL('image/png'));
      setEncodedByteCount(len);
      setPreviewTab('encoded');
      addToast({
        title: 'Message encoded',
        message: `Hid ${formatBytes(len)} inside the PNG image.`,
      });
    };
  };

  const decodeFromSource = useCallback(
    (sourceUrl) => {
      if (!sourceUrl) {
        addToast({
          title: 'No image loaded',
          message: 'Drop or select a PNG image to decode.',
          type: 'error',
        });
        return;
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.src = sourceUrl;

      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        const headerLen = MAGIC_HEADER.length * 8;

        const allExtractedBits = [];
        for (let i = 0; i < data.length; i += 4) {
          allExtractedBits.push(data[i] & 1);
          allExtractedBits.push(data[i + 1] & 1);
          allExtractedBits.push(data[i + 2] & 1);
        }

        if (allExtractedBits.length < headerLen + 32) {
          setDecodedMessage('');
          setDecodeError('This image is too small to hold a hidden message.');
          return;
        }

        const headBits = allExtractedBits.slice(0, headerLen);
        if (bitsToString(headBits) !== MAGIC_HEADER) {
          setDecodedMessage('');
          setDecodeError(
            'No hidden Fezcodex message found in this image. Make sure it is an unmodified lossless PNG.',
          );
          addToast({
            title: 'No message found',
            message: 'No hidden payload was detected in this image.',
            type: 'error',
          });
          return;
        }

        const extractedLenBits = allExtractedBits.slice(
          headerLen,
          headerLen + 32,
        );
        let length = 0;
        for (let i = 0; i < 32; i++) {
          length = ((length << 1) | extractedLenBits[i]) >>> 0;
        }

        const totalNeededBits = headerLen + 32 + length * 8;
        if (
          length <= 0 ||
          length > 1000000 ||
          totalNeededBits > allExtractedBits.length
        ) {
          setDecodedMessage('');
          setDecodeError('The hidden header is damaged or has an invalid size.');
          addToast({
            title: 'Decode failed',
            message: 'Invalid message length detected.',
            type: 'error',
          });
          return;
        }

        const contentBits = allExtractedBits.slice(
          headerLen + 32,
          totalNeededBits,
        );
        try {
          const decoded = bitsToString(contentBits);
          setDecodedMessage(decoded);
          setDecodeError('');
          addToast({
            title: 'Message extracted',
            message: `Recovered ${formatBytes(length)} of hidden text.`,
          });
        } catch (err) {
          setDecodedMessage('');
          setDecodeError('Failed to decode UTF-8 text from the pixel data.');
          addToast({
            title: 'Decode failed',
            message: 'Could not parse hidden bytes as text.',
            type: 'error',
          });
        }
      };
    },
    [addToast],
  );

  const downloadImage = () => {
    if (!encodedImage) return;
    const link = document.createElement('a');
    link.download = `stego-${Date.now()}.png`;
    link.href = encodedImage;
    link.click();
  };

  const handleCopyDecoded = () => {
    if (!decodedMessage) return;
    navigator.clipboard.writeText(decodedMessage).then(
      () => {
        setCopiedDecoded(true);
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setCopiedDecoded(false), 1800);
        addToast({
          title: 'Message copied',
          message: 'Decoded text copied to your clipboard.',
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

  const handleDownloadDecodedText = () => {
    if (!decodedMessage) return;
    const blob = new Blob([decodedMessage], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `decoded-message-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleUseSampleImage = () => {
    const dataUrl = createSampleCoverDataUrl();
    loadDataUrl(dataUrl, 'studio-sample-cover.png');
    if (mode === 'encode' && !message) {
      setMessage('Meet at the north pavilion at dusk — bring the studio key.');
    }
  };

  const handleTestInDecode = () => {
    if (!encodedImage) return;
    const encodedUrl = encodedImage;
    setMode('decode');
    setImage(encodedUrl);
    setImageMeta((prev) =>
      prev ? { ...prev, name: 'encoded-stego.png' } : prev,
    );
    setEncodedImage(null);
    setPreviewTab('source');
    setDecodeError('');
    decodeFromSource(encodedUrl);
  };

  const clearImage = () => {
    setImage(null);
    setImageMeta(null);
    setEncodedImage(null);
    setEncodedByteCount(0);
    setDecodedMessage('');
    setDecodeError('');
    setPreviewTab('source');
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) loadFile(file);
  };

  const displayedImage =
    mode === 'encode' && previewTab === 'encoded' && encodedImage
      ? encodedImage
      : image;

  const gaugeTone = capacity.overCapacity
    ? 'is-over'
    : capacity.pct >= 80
      ? 'is-warn'
      : '';

  return (
    <StudioSurface>
      <Seo
        title="Steganography Tool | Fezcodex"
        description="Hide and extract secret messages inside lossless PNG images using Least Significant Bit (LSB) steganography."
        keywords={[
          'Fezcodex',
          'steganography',
          'hide message in image',
          'image security',
          'LSB steganography',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">SECURITY · IMAGE PRIVACY</p>
            <h1 className="std-title">Steganography</h1>
            <p className="std-intro">
              Tuck a plain-text message inside the subtle least-significant bits
              of a PNG image, or inspect a PNG to recover a hidden note.
              Everything runs locally in your browser.
            </p>
          </div>

          <div className="sapp-head-actions">
            <div className="sapp-tabs" role="group" aria-label="Tool mode">
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={mode === 'encode'}
                onClick={() => {
                  setMode('encode');
                  setDecodeError('');
                }}
              >
                <LockKeyIcon weight="bold" size={16} aria-hidden="true" />
                Encode
              </button>
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={mode === 'decode'}
                onClick={() => {
                  setMode('decode');
                  setPreviewTab('source');
                }}
              >
                <LockKeyOpenIcon weight="bold" size={16} aria-hidden="true" />
                Decode
              </button>
            </div>
          </div>
        </header>

        <div className="sapp-grid">
          {/* Left: Drag-and-drop Image Stage */}
          <section
            className="sapp-stage std-flow stego-stage"
            aria-labelledby="stego-stage-title"
          >
            <StudioFlow />
            <StudioShapes />

            <div className="stego-stage-head">
              <h2 id="stego-stage-title" className="std-rulehead" style={{ margin: 0 }}>
                {mode === 'encode' ? 'Cover image' : 'Image to inspect'}
              </h2>

              {mode === 'encode' && encodedImage && (
                <div className="sapp-tabs" role="group" aria-label="Preview view">
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={previewTab === 'source'}
                    onClick={() => setPreviewTab('source')}
                  >
                    Original
                  </button>
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={previewTab === 'encoded'}
                    onClick={() => setPreviewTab('encoded')}
                  >
                    Encoded PNG
                  </button>
                </div>
              )}
            </div>

            <div
              className={`stego-dropzone${isDragging ? ' is-dragging' : ''}${image ? ' has-image' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={mode === 'decode' ? 'image/png' : 'image/*'}
                onChange={handleImageUpload}
                className="sapp-sr"
                aria-label="Choose image file"
              />

              {displayedImage ? (
                <div className="stego-preview-wrap">
                  <div className="stego-preview-box">
                    <img
                      src={displayedImage}
                      alt={
                        previewTab === 'encoded'
                          ? 'Encoded PNG output'
                          : 'Selected source image'
                      }
                      className="stego-preview-img"
                    />
                  </div>

                  <div className="stego-meta-bar">
                    <div className="stego-meta-chips">
                      {imageMeta && (
                        <>
                          <span className="sapp-chip sapp-chip-neutral">
                            {imageMeta.width} × {imageMeta.height} px
                          </span>
                          <span className="sapp-chip sapp-chip-sage">
                            Max {formatBytes(capacity.maxBytes)}
                          </span>
                        </>
                      )}
                      {mode === 'encode' &&
                        previewTab === 'encoded' &&
                        encodedImage && (
                          <span className="sapp-chip sapp-chip-brass">
                            Encoded · {formatBytes(encodedByteCount)} hidden
                          </span>
                        )}
                    </div>

                    <div className="stego-action-row">
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <UploadSimpleIcon
                          size={14}
                          weight="bold"
                          aria-hidden="true"
                        />
                        Replace
                      </button>
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={clearImage}
                      >
                        <TrashIcon size={14} weight="bold" aria-hidden="true" />
                        Clear
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="stego-drop-icon" aria-hidden="true">
                    <ImageIcon size={28} weight="duotone" />
                  </div>
                  <p className="stego-drop-title">
                    {isDragging
                      ? 'Drop your image here'
                      : mode === 'encode'
                        ? 'Drop a cover image, or browse'
                        : 'Drop an encoded PNG to read it'}
                  </p>
                  <p className="stego-drop-sub">
                    {mode === 'encode'
                      ? 'PNG is ideal because it is lossless. You can also paste an image from your clipboard.'
                      : 'Only lossless PNG images preserve hidden bits. JPEG re-compression strips secret data.'}
                  </p>
                  <div className="stego-drop-actions">
                    <button
                      type="button"
                      className="sapp-btn-main"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadSimpleIcon
                        size={17}
                        weight="bold"
                        aria-hidden="true"
                      />
                      Choose image
                    </button>
                    {mode === 'encode' && (
                      <button
                        type="button"
                        className="sapp-btn-glass"
                        onClick={handleUseSampleImage}
                      >
                        <SparkleIcon
                          size={16}
                          weight="bold"
                          aria-hidden="true"
                        />
                        Use sample canvas
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Right: Controls & Output Column */}
          <div className="sapp-stack">
            {mode === 'encode' ? (
              <section className="sapp-card" aria-labelledby="stego-encode-title">
                <div className="sapp-card-head">
                  <h2 id="stego-encode-title">Secret message</h2>
                  <div className="stego-action-row">
                    {!message && (
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={() =>
                          setMessage(
                            'Meet at the north pavilion at dusk — bring the studio key.',
                          )
                        }
                      >
                        Sample note
                      </button>
                    )}
                    {message && (
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={() => setMessage('')}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="stego-message-input" className="sapp-label">
                    Message to hide (UTF-8 text)
                  </label>
                  <textarea
                    id="stego-message-input"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write the message you want to embed inside the pixels…"
                    className="sapp-textarea"
                  />
                </div>

                {/* Capacity Gauge */}
                <div className="stego-gauge" aria-live="polite">
                  <div className="stego-gauge-head">
                    <span className="stego-gauge-label">Image capacity</span>
                    <span className="stego-gauge-nums">
                      {formatBytes(capacity.messageBytes)} /{' '}
                      {imageMeta ? formatBytes(capacity.maxBytes) : '—'}
                    </span>
                  </div>
                  <div
                    className="stego-gauge-track"
                    role="progressbar"
                    aria-valuenow={Math.min(100, Math.round(capacity.pct))}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Message size versus image capacity"
                  >
                    <div
                      className={`stego-gauge-fill ${gaugeTone}`}
                      style={{
                        width: imageMeta
                          ? `${Math.min(100, capacity.pct)}%`
                          : '0%',
                      }}
                    />
                  </div>
                  <div className="stego-gauge-foot">
                    <span>
                      {message.length}{' '}
                      {message.length === 1 ? 'character' : 'characters'} ·{' '}
                      {capacity.messageBytes}{' '}
                      {capacity.messageBytes === 1 ? 'byte' : 'bytes'}
                    </span>
                    <span>
                      {!imageMeta
                        ? 'Add an image to measure capacity'
                        : capacity.overCapacity
                          ? `Exceeds limit by ${formatBytes(capacity.messageBytes - capacity.maxBytes)}`
                          : `${formatBytes(capacity.remainingBytes)} remaining (${capacity.pct.toFixed(1)}%)`}
                    </span>
                  </div>
                </div>

                {capacity.overCapacity && (
                  <div className="sapp-error" role="alert">
                    Your message is larger than this image can hold. Shorten the
                    message or pick a higher-resolution cover image.
                  </div>
                )}

                <div className="stego-action-row">
                  <button
                    type="button"
                    className="sapp-btn-main"
                    onClick={encodeMessage}
                    disabled={!image || !message || capacity.overCapacity}
                  >
                    <LockKeyIcon weight="bold" size={17} aria-hidden="true" />
                    Encode into PNG
                  </button>
                </div>

                {encodedImage && (
                  <div className="stego-result-card">
                    <div className="stego-result-head">
                      <h3 className="stego-result-title">PNG ready</h3>
                      <span className="sapp-chip sapp-chip-neutral">
                        {formatBytes(encodedByteCount)} hidden
                      </span>
                    </div>
                    <p className="stego-note" style={{ color: '#27513b' }}>
                      Download this lossless PNG and share it without
                      re-compressing it to JPEG.
                    </p>
                    <div className="stego-action-row">
                      <button
                        type="button"
                        className="sapp-btn-sage"
                        onClick={downloadImage}
                      >
                        <DownloadSimpleIcon
                          weight="bold"
                          size={17}
                          aria-hidden="true"
                        />
                        Download PNG
                      </button>
                      <button
                        type="button"
                        className="sapp-btn-glass"
                        onClick={handleTestInDecode}
                      >
                        <ArrowsLeftRightIcon
                          weight="bold"
                          size={16}
                          aria-hidden="true"
                        />
                        Verify in Decode
                      </button>
                    </div>
                  </div>
                )}
              </section>
            ) : (
              <section className="sapp-card" aria-labelledby="stego-decode-title">
                <div className="sapp-card-head">
                  <h2 id="stego-decode-title">Extracted message</h2>
                  {decodedMessage && (
                    <span className="sapp-chip sapp-chip-sage">
                      {new TextEncoder().encode(decodedMessage).length} bytes
                    </span>
                  )}
                </div>

                <div className="stego-action-row">
                  <button
                    type="button"
                    className="sapp-btn-sage"
                    onClick={() => decodeFromSource(image)}
                    disabled={!image}
                  >
                    <MagnifyingGlassIcon
                      weight="bold"
                      size={17}
                      aria-hidden="true"
                    />
                    Extract hidden message
                  </button>
                </div>

                {decodeError && (
                  <div className="sapp-error" role="alert">
                    {decodeError}
                  </div>
                )}

                {decodedMessage ? (
                  <>
                    <div className="stego-decoded-box">{decodedMessage}</div>
                    <div className="stego-action-row">
                      <button
                        type="button"
                        className="sapp-btn-main"
                        onClick={handleCopyDecoded}
                      >
                        {copiedDecoded ? (
                          <>
                            <CheckIcon
                              weight="bold"
                              size={16}
                              aria-hidden="true"
                            />
                            Copied text
                          </>
                        ) : (
                          <>
                            <CopySimpleIcon
                              weight="bold"
                              size={16}
                              aria-hidden="true"
                            />
                            Copy decoded text
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="sapp-btn-soft"
                        onClick={handleDownloadDecodedText}
                      >
                        <DownloadSimpleIcon
                          weight="bold"
                          size={16}
                          aria-hidden="true"
                        />
                        Save .txt
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="stego-decoded-empty">
                    Upload a PNG image on the left and click{' '}
                    <strong>Extract hidden message</strong> to inspect its pixel
                    data.
                  </div>
                )}
              </section>
            )}

            <section className="sapp-card" aria-labelledby="stego-how-title">
              <div className="sapp-card-head">
                <h3
                  id="stego-how-title"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                >
                  <ShieldCheckIcon
                    size={20}
                    weight="duotone"
                    style={{ color: 'var(--std-accent)' }}
                    aria-hidden="true"
                  />
                  How it works
                </h3>
              </div>
              <p className="stego-note">
                Each pixel stores red, green, and blue values from 0 to 255.
                Replacing only the lowest bit of each channel hides 3 bits per
                pixel with no visible color shift. All encoding and decoding
                happens on an off-screen HTML5 canvas right in your browser —
                nothing is uploaded.
              </p>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
}

export default SteganographyPage;
