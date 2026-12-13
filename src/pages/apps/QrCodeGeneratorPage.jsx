import React, { useState, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  DownloadSimpleIcon,
  QrCodeIcon,
  ShieldCheckIcon,
  LinkSimpleIcon,
  TextAaIcon,
  WifiHighIcon,
  EnvelopeSimpleIcon,
  CopySimpleIcon,
  CheckIcon,
  ArrowsLeftRightIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import Seo from '../../components/Seo';
import { useToast } from '../../hooks/useToast';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './QrCodeGenerator.css';

const TEMPLATES = [
  { id: 'url', label: 'URL', icon: LinkSimpleIcon },
  { id: 'text', label: 'Text', icon: TextAaIcon },
  { id: 'wifi', label: 'Wi-Fi', icon: WifiHighIcon },
  { id: 'email', label: 'Email', icon: EnvelopeSimpleIcon },
];

const COLOR_PRESETS = [
  { id: 'studio', name: 'Studio ink', fg: '#16130f', bg: '#faf9f6' },
  { id: 'classic', name: 'Classic', fg: '#000000', bg: '#ffffff' },
  { id: 'sage', name: 'Forest sage', fg: '#28543d', bg: '#dcebe1' },
  { id: 'terra', name: 'Terracotta', fg: '#8a3d22', bg: '#f7dfd3' },
  { id: 'sand', name: 'Warm sand', fg: '#38312a', bg: '#f2f0eb' },
  { id: 'navy', name: 'Slate blue', fg: '#1e3a5f', bg: '#ffffff' },
];

const ERROR_LEVELS = [
  { code: 'L', label: 'Low', recovery: '~7%' },
  { code: 'M', label: 'Medium', recovery: '~15%' },
  { code: 'Q', label: 'Quartile', recovery: '~25%' },
  { code: 'H', label: 'High', recovery: '~30%' },
];

const SIZE_PRESETS = [256, 384, 512, 768];

const WIFI_SECURITIES = [
  { value: 'WPA', label: 'WPA / WPA2 / WPA3' },
  { value: 'WEP', label: 'WEP' },
  { value: 'nopass', label: 'Open (no password)' },
];

function escapeWifiField(val) {
  return String(val || '').replace(/([\\;,:"])/g, '\\$1');
}

function relativeLuminance(hex) {
  const clean = (hex || '#000000').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const toLinear = (c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const QrCodeGeneratorPage = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const svgWrapRef = useRef(null);

  const [template, setTemplate] = useState('url');
  const [urlValue, setUrlValue] = useState('https://fezcode.com');
  const [textValue, setTextValue] = useState('Hello from Fezcodex Studio!');

  // Wi-Fi template fields
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiSecurity, setWifiSecurity] = useState('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);

  // Email template fields
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  // Encoding & styling
  const [fgColor, setFgColor] = useState('#16130f');
  const [bgColor, setBgColor] = useState('#faf9f6');
  const [errorCorrectionLevel, setErrorCorrectionLevel] = useState('M');
  const [qrCodeSize, setQrCodeSize] = useState(320);
  const [marginSize, setMarginSize] = useState(4);
  const [minVersion, setMinVersion] = useState(1);
  const [copiedPayload, setCopiedPayload] = useState(false);

  const payload = useMemo(() => {
    if (template === 'url') {
      return urlValue.trim();
    }
    if (template === 'text') {
      return textValue;
    }
    if (template === 'wifi') {
      if (!wifiSsid.trim()) return '';
      const t = wifiSecurity;
      const s = escapeWifiField(wifiSsid.trim());
      const p = t === 'nopass' ? '' : escapeWifiField(wifiPassword);
      const h = wifiHidden ? 'true' : 'false';
      return `WIFI:T:${t};S:${s};P:${p};H:${h};;`;
    }
    if (template === 'email') {
      if (!emailTo.trim()) return '';
      const params = new URLSearchParams();
      if (emailSubject.trim()) params.set('subject', emailSubject.trim());
      if (emailBody.trim()) params.set('body', emailBody.trim());
      const query = params.toString();
      return `mailto:${emailTo.trim()}${query ? `?${query}` : ''}`;
    }
    return '';
  }, [
    template,
    urlValue,
    textValue,
    wifiSsid,
    wifiPassword,
    wifiSecurity,
    wifiHidden,
    emailTo,
    emailSubject,
    emailBody,
  ]);

  const byteLength = useMemo(() => {
    if (!payload) return 0;
    return new TextEncoder().encode(payload).length;
  }, [payload]);

  const ratio = useMemo(
    () => contrastRatio(fgColor, bgColor),
    [fgColor, bgColor],
  );
  const lowContrast = ratio < 3.0;

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      addToast({
        title: 'Export failed',
        message: 'Could not find the QR code canvas to export.',
        type: 'error',
      });
      return;
    }
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `qrcode-${template}-${qrCodeSize}px.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast({
      title: 'PNG downloaded',
      message: `Saved ${qrCodeSize}×${qrCodeSize}px PNG image.`,
      type: 'success',
    });
  }, [addToast, template, qrCodeSize]);

  const downloadSvg = useCallback(() => {
    const svgEl = svgWrapRef.current?.querySelector('svg');
    if (!svgEl) {
      addToast({
        title: 'Export failed',
        message: 'Could not generate SVG markup.',
        type: 'error',
      });
      return;
    }
    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svgEl);
    if (!source.includes('xmlns="http://www.w3.org/2000/svg"')) {
      source = source.replace(
        '<svg',
        '<svg xmlns="http://www.w3.org/2000/svg"',
      );
    }
    const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${source}`], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `qrcode-${template}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast({
      title: 'SVG downloaded',
      message: 'Saved crisp vector SVG file.',
      type: 'success',
    });
  }, [addToast, template]);

  const copyPayload = useCallback(() => {
    if (!payload) return;
    navigator.clipboard.writeText(payload).then(() => {
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 1800);
      addToast({
        title: 'Copied',
        message: 'Encoded QR payload copied to clipboard.',
        duration: 2000,
      });
    });
  }, [payload, addToast]);

  const swapColors = () => {
    setFgColor(bgColor);
    setBgColor(fgColor);
  };

  return (
    <StudioSurface>
      <Seo
        title="QR Code Generator | Fezcodex"
        description="Generate QR codes for URLs, text, Wi-Fi networks, and email with custom colors, error correction levels, and PNG or SVG export."
        keywords={[
          'Fezcodex',
          'QR code generator',
          'QR code',
          'Wi-Fi QR code',
          'SVG QR code',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GENERATORS · QR CODE</p>
            <h1 className="std-title">QR code generator</h1>
            <p className="std-intro">
              Turn links, notes, Wi-Fi credentials, or email drafts into crisp,
              scannable codes. Everything renders locally in your browser and
              exports cleanly to PNG or SVG.
            </p>
          </div>
        </header>

        <div className="qr-layout">
          {/* Live Stage Column */}
          <div className="sapp-stack">
            <section
              className="sapp-stage std-flow qr-stage"
              aria-labelledby="qr-stage-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="qr-stage-title" className="sapp-sr">
                Live QR code preview
              </h2>

              <div className="qr-stage-top">
                <span className="sapp-chip sapp-chip-neutral">
                  {byteLength} {byteLength === 1 ? 'byte' : 'bytes'} · Level{' '}
                  {errorCorrectionLevel}
                </span>
                {lowContrast ? (
                  <span className="sapp-chip sapp-chip-terra">
                    <WarningCircleIcon
                      weight="fill"
                      size={15}
                      aria-hidden="true"
                    />
                    Low contrast ({ratio.toFixed(1)}:1)
                  </span>
                ) : (
                  <span className="sapp-chip sapp-chip-sage">
                    <ShieldCheckIcon
                      weight="fill"
                      size={15}
                      aria-hidden="true"
                    />
                    Scannable ({ratio.toFixed(1)}:1)
                  </span>
                )}
              </div>

              <div className="qr-frame">
                {payload ? (
                  <>
                    <QRCodeCanvas
                      id="qrCodeCanvas"
                      ref={canvasRef}
                      value={payload}
                      size={qrCodeSize}
                      level={errorCorrectionLevel}
                      minVersion={minVersion}
                      bgColor={bgColor}
                      fgColor={fgColor}
                      marginSize={marginSize}
                      title="Generated QR code"
                    />
                    <div
                      ref={svgWrapRef}
                      className="qr-hidden-svg"
                      aria-hidden="true"
                    >
                      <QRCodeSVG
                        value={payload}
                        size={qrCodeSize}
                        level={errorCorrectionLevel}
                        minVersion={minVersion}
                        bgColor={bgColor}
                        fgColor={fgColor}
                        marginSize={marginSize}
                      />
                    </div>
                  </>
                ) : (
                  <div className="qr-empty">
                    <QrCodeIcon size={48} weight="duotone" aria-hidden="true" />
                    <p>Enter content to generate a QR code</p>
                  </div>
                )}
              </div>

              <div className="qr-actions">
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={downloadPng}
                  disabled={!payload}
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
                  onClick={downloadSvg}
                  disabled={!payload}
                >
                  <DownloadSimpleIcon
                    weight="bold"
                    size={17}
                    aria-hidden="true"
                  />
                  Download SVG
                </button>
              </div>

              {payload && (
                <div className="qr-payload-preview">
                  <span className="qr-payload-text" title={payload}>
                    {payload}
                  </span>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={copyPayload}
                  >
                    {copiedPayload ? (
                      <>
                        <CheckIcon
                          weight="bold"
                          size={14}
                          aria-hidden="true"
                        />
                        Copied
                      </>
                    ) : (
                      <>
                        <CopySimpleIcon
                          weight="bold"
                          size={14}
                          aria-hidden="true"
                        />
                        Copy text
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>

            <div className="qr-note">
              <ShieldCheckIcon weight="fill" size={18} aria-hidden="true" />
              <span>
                Generated entirely on your device. Links, notes, and Wi-Fi
                passwords never leave your browser.
              </span>
            </div>
          </div>

          {/* Controls Column */}
          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="qr-content-title">
              <div className="sapp-card-head">
                <h2 id="qr-content-title">Content</h2>
                <div
                  className="sapp-tabs"
                  role="group"
                  aria-label="QR payload template"
                >
                  {TEMPLATES.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className="sapp-tab"
                        aria-pressed={template === item.id}
                        onClick={() => setTemplate(item.id)}
                      >
                        <Icon weight="bold" size={15} aria-hidden="true" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {template === 'url' && (
                <div>
                  <label htmlFor="qr-url-input" className="sapp-label">
                    Website URL
                  </label>
                  <input
                    id="qr-url-input"
                    type="url"
                    className="sapp-input is-mono"
                    value={urlValue}
                    onChange={(e) => setUrlValue(e.target.value)}
                    placeholder="https://example.com"
                  />
                </div>
              )}

              {template === 'text' && (
                <div>
                  <label htmlFor="qr-text-input" className="sapp-label">
                    Plain text or note
                  </label>
                  <textarea
                    id="qr-text-input"
                    className="sapp-textarea"
                    style={{ minHeight: 112 }}
                    value={textValue}
                    onChange={(e) => setTextValue(e.target.value)}
                    placeholder="Type any message or snippet..."
                  />
                </div>
              )}

              {template === 'wifi' && (
                <div className="sapp-stack" style={{ gap: 12 }}>
                  <div className="qr-field-grid">
                    <div>
                      <label htmlFor="qr-wifi-ssid" className="sapp-label">
                        Network name (SSID)
                      </label>
                      <input
                        id="qr-wifi-ssid"
                        type="text"
                        className="sapp-input"
                        value={wifiSsid}
                        onChange={(e) => setWifiSsid(e.target.value)}
                        placeholder="Studio Guest Wi-Fi"
                      />
                    </div>
                    <div>
                      <label htmlFor="qr-wifi-sec" className="sapp-label">
                        Security
                      </label>
                      <select
                        id="qr-wifi-sec"
                        className="sapp-select"
                        value={wifiSecurity}
                        onChange={(e) => setWifiSecurity(e.target.value)}
                      >
                        {WIFI_SECURITIES.map((sec) => (
                          <option key={sec.value} value={sec.value}>
                            {sec.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {wifiSecurity !== 'nopass' && (
                    <div>
                      <label htmlFor="qr-wifi-pass" className="sapp-label">
                        Password
                      </label>
                      <input
                        id="qr-wifi-pass"
                        type="text"
                        className="sapp-input is-mono"
                        value={wifiPassword}
                        onChange={(e) => setWifiPassword(e.target.value)}
                        placeholder="Enter network password"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    className="sapp-toggle"
                    aria-pressed={wifiHidden}
                    onClick={() => setWifiHidden((v) => !v)}
                  >
                    <span>Hidden network (SSID not broadcast)</span>
                    <span className="sapp-switch" aria-hidden="true" />
                  </button>
                </div>
              )}

              {template === 'email' && (
                <div className="sapp-stack" style={{ gap: 12 }}>
                  <div className="qr-field-grid">
                    <div>
                      <label htmlFor="qr-email-to" className="sapp-label">
                        Recipient
                      </label>
                      <input
                        id="qr-email-to"
                        type="email"
                        className="sapp-input"
                        value={emailTo}
                        onChange={(e) => setEmailTo(e.target.value)}
                        placeholder="hello@example.com"
                      />
                    </div>
                    <div>
                      <label htmlFor="qr-email-sub" className="sapp-label">
                        Subject
                      </label>
                      <input
                        id="qr-email-sub"
                        type="text"
                        className="sapp-input"
                        value={emailSubject}
                        onChange={(e) => setEmailSubject(e.target.value)}
                        placeholder="Quick note"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="qr-email-body" className="sapp-label">
                      Message body
                    </label>
                    <textarea
                      id="qr-email-body"
                      className="sapp-textarea"
                      style={{ minHeight: 88 }}
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      placeholder="Optional pre-filled message..."
                    />
                  </div>
                </div>
              )}
            </section>

            <section className="sapp-card" aria-labelledby="qr-style-title">
              <h2 id="qr-style-title">Appearance &amp; encoding</h2>

              <div>
                <span className="sapp-label">Color presets</span>
                <div className="qr-presets">
                  {COLOR_PRESETS.map((preset) => {
                    const active =
                      fgColor.toLowerCase() === preset.fg &&
                      bgColor.toLowerCase() === preset.bg;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        className="qr-swatch-btn"
                        aria-pressed={active}
                        onClick={() => {
                          setFgColor(preset.fg);
                          setBgColor(preset.bg);
                        }}
                      >
                        <span className="qr-swatch-dots" aria-hidden="true">
                          <span
                            className="qr-dot"
                            style={{ background: preset.fg }}
                          />
                          <span
                            className="qr-dot"
                            style={{ background: preset.bg }}
                          />
                        </span>
                        <span>{preset.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="qr-color-row">
                <div>
                  <label htmlFor="qr-fg-color" className="sapp-label">
                    Foreground
                  </label>
                  <div className="qr-color-picker">
                    <input
                      id="qr-fg-color"
                      type="color"
                      value={fgColor}
                      onChange={(e) => setFgColor(e.target.value)}
                    />
                    <span className="qr-color-hex">{fgColor}</span>
                  </div>
                </div>

                <div>
                  <label htmlFor="qr-bg-color" className="sapp-label">
                    Background
                  </label>
                  <div className="qr-color-picker">
                    <input
                      id="qr-bg-color"
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                    />
                    <span className="qr-color-hex">{bgColor}</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={swapColors}
                  title="Swap foreground and background colors"
                  aria-label="Swap foreground and background colors"
                >
                  <ArrowsLeftRightIcon
                    weight="bold"
                    size={16}
                    aria-hidden="true"
                  />
                  Swap
                </button>
              </div>

              <div>
                <span className="sapp-label">Error correction</span>
                <div
                  className="qr-ec-grid"
                  role="group"
                  aria-label="Error correction level"
                >
                  {ERROR_LEVELS.map((lvl) => (
                    <button
                      key={lvl.code}
                      type="button"
                      className="qr-ec-btn"
                      aria-pressed={errorCorrectionLevel === lvl.code}
                      onClick={() => setErrorCorrectionLevel(lvl.code)}
                    >
                      <span className="qr-ec-code">{lvl.code}</span>
                      <span className="qr-ec-sub">
                        {lvl.label} · {lvl.recovery}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="qr-slider-head">
                  <label htmlFor="qr-size-range" className="sapp-label">
                    Export resolution
                  </label>
                  <span className="qr-slider-val">{qrCodeSize} px</span>
                </div>
                <input
                  id="qr-size-range"
                  type="range"
                  min="128"
                  max="1024"
                  step="32"
                  value={qrCodeSize}
                  onChange={(e) => setQrCodeSize(Number(e.target.value))}
                  className="sapp-range"
                />
                <div className="qr-pill-row">
                  {SIZE_PRESETS.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className="sapp-pill"
                      aria-pressed={qrCodeSize === sz}
                      onClick={() => setQrCodeSize(sz)}
                    >
                      {sz}px
                    </button>
                  ))}
                </div>
              </div>

              <div className="qr-field-grid">
                <div>
                  <div className="qr-slider-head">
                    <label htmlFor="qr-margin-range" className="sapp-label">
                      Quiet zone
                    </label>
                    <span className="qr-slider-val">{marginSize}</span>
                  </div>
                  <input
                    id="qr-margin-range"
                    type="range"
                    min="0"
                    max="8"
                    step="1"
                    value={marginSize}
                    onChange={(e) => setMarginSize(Number(e.target.value))}
                    className="sapp-range"
                  />
                </div>

                <div>
                  <div className="qr-slider-head">
                    <label htmlFor="qr-version-range" className="sapp-label">
                      Min version
                    </label>
                    <span className="qr-slider-val">
                      {minVersion === 1 ? 'Auto' : `v${minVersion}`}
                    </span>
                  </div>
                  <input
                    id="qr-version-range"
                    type="range"
                    min="1"
                    max="40"
                    step="1"
                    value={minVersion}
                    onChange={(e) => setMinVersion(Number(e.target.value))}
                    className="sapp-range"
                  />
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default QrCodeGeneratorPage;
