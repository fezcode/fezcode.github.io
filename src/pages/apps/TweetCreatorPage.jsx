import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowCounterClockwiseIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  DownloadSimpleIcon,
  HeartIcon,
  MoonIcon,
  MoonStarsIcon,
  PaletteIcon,
  ShuffleIcon,
  SparkleIcon,
  SunIcon,
  TextTIcon,
  TrashIcon,
  UploadSimpleIcon,
  UserIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './TweetCreator.css';

const CHAR_LIMIT = 280;
const LOGICAL_WIDTH = 800;

const TWEET_THEMES = {
  light: {
    id: 'light',
    label: 'Light',
    cardBg: '#ffffff',
    cardBorder: 'rgba(15, 20, 25, 0.10)',
    textPrimary: '#0f1419',
    textSecondary: '#536471',
    textTertiary: '#73828e',
    divider: '#eff3f4',
    accent: '#1d9bf0',
    likeColor: '#f91880',
    repostColor: '#00ba7c',
    shadow: 'rgba(22, 19, 15, 0.13)',
  },
  dim: {
    id: 'dim',
    label: 'Dim',
    cardBg: '#15202b',
    cardBorder: 'rgba(255, 255, 255, 0.11)',
    textPrimary: '#f7f9f9',
    textSecondary: '#8b98a5',
    textTertiary: '#687684',
    divider: '#38444d',
    accent: '#1d9bf0',
    likeColor: '#f91880',
    repostColor: '#00ba7c',
    shadow: 'rgba(8, 12, 18, 0.34)',
  },
  dark: {
    id: 'dark',
    label: 'Dark',
    cardBg: '#000000',
    cardBorder: 'rgba(255, 255, 255, 0.16)',
    textPrimary: '#e7e9ea',
    textSecondary: '#71767b',
    textTertiary: '#54595e',
    divider: '#2f3336',
    accent: '#1d9bf0',
    likeColor: '#f91880',
    repostColor: '#00ba7c',
    shadow: 'rgba(0, 0, 0, 0.48)',
  },
};

const BACKDROPS = [
  {
    id: 'daylight',
    label: 'Daylight',
    stops: ['#f7efe2', '#eddcc8', '#dcebe1'],
    glows: [
      { x: 0.18, y: 0.2, r: 0.55, color: 'rgba(201, 100, 66, 0.16)' },
      { x: 0.84, y: 0.82, r: 0.6, color: 'rgba(63, 122, 92, 0.18)' },
    ],
    css: 'linear-gradient(135deg, #f7efe2, #eddcc8 52%, #dcebe1)',
  },
  {
    id: 'sage',
    label: 'Sage',
    stops: ['#e6f1ea', '#c7e0d0', '#e9e5d6'],
    glows: [
      { x: 0.22, y: 0.78, r: 0.52, color: 'rgba(63, 122, 92, 0.22)' },
      { x: 0.82, y: 0.18, r: 0.5, color: 'rgba(227, 182, 91, 0.22)' },
    ],
    css: 'linear-gradient(135deg, #e6f1ea, #c7e0d0 55%, #e9e5d6)',
  },
  {
    id: 'clay',
    label: 'Clay',
    stops: ['#f7dfd3', '#e7b99e', '#e9cc8c'],
    glows: [
      { x: 0.15, y: 0.25, r: 0.52, color: 'rgba(201, 100, 66, 0.25)' },
      { x: 0.85, y: 0.78, r: 0.55, color: 'rgba(227, 182, 91, 0.28)' },
    ],
    css: 'linear-gradient(135deg, #f7dfd3, #e7b99e 52%, #e9cc8c)',
  },
  {
    id: 'dusk',
    label: 'Dusk',
    stops: ['#1b2333', '#2d3a4f', '#3d4c63'],
    glows: [
      { x: 0.18, y: 0.22, r: 0.55, color: 'rgba(99, 102, 241, 0.26)' },
      { x: 0.84, y: 0.82, r: 0.55, color: 'rgba(201, 100, 66, 0.22)' },
    ],
    css: 'linear-gradient(135deg, #1b2333, #2d3a4f 52%, #3d4c63)',
  },
  {
    id: 'aurora',
    label: 'Aurora',
    stops: ['#6366f1', '#a855f7', '#ec4899'],
    glows: [
      { x: 0.2, y: 0.2, r: 0.55, color: 'rgba(192, 132, 252, 0.42)' },
      { x: 0.82, y: 0.16, r: 0.45, color: 'rgba(250, 204, 21, 0.28)' },
      { x: 0.52, y: 0.88, r: 0.58, color: 'rgba(244, 114, 182, 0.35)' },
    ],
    css: 'linear-gradient(135deg, #6366f1, #a855f7 50%, #ec4899)',
  },
];

const AVATAR_SWATCHES = [
  { id: 'terracotta', label: 'Terracotta', from: '#d97b59', to: '#9e472a' },
  { id: 'sage', label: 'Sage', from: '#5c9c7a', to: '#2f6148' },
  { id: 'brass', label: 'Brass', from: '#e6bc63', to: '#b57b24' },
  { id: 'sky', label: 'Sky', from: '#38bdf8', to: '#2563eb' },
  { id: 'aurora', label: 'Aurora', from: '#f472b6', to: '#7c3aed' },
];

const VERIFIED_BADGES = [
  { id: 'none', label: 'None', color: null },
  { id: 'blue', label: 'Blue', color: '#1d9bf0' },
  { id: 'gold', label: 'Gold', color: '#e5a910' },
  { id: 'gray', label: 'Gray', color: '#829aab' },
];

const SAMPLE_TEMPLATES = [
  {
    id: 'launch',
    label: 'Launch note',
    userName: 'Fezcodex Studio',
    userHandle: 'fezcodex',
    tweetText:
      'Quiet tools age better than loud ones.\n\nWe just refreshed our workshop apps in warm daylight tones — crisp cards, zero clutter, and instant PNG export. #Fezcodex #Design',
    likeCount: '1,420',
    repostCount: '218',
    commentCount: '64',
    viewCount: '48.2K',
    dateText: '10:24 AM · Dec 13, 2026',
    locationText: 'Studio Workshop',
    postLink: 'fezcode.com/apps/tweet-creator',
    verifiedBadge: 'blue',
    tweetTheme: 'light',
    backdropId: 'daylight',
    avatarSwatchId: 'sage',
    showCardBg: true,
    showMetrics: true,
  },
  {
    id: 'design',
    label: 'Design note',
    userName: 'Clara Lindqvist',
    userHandle: 'clara_type',
    tweetText:
      'Half of visual polish is simply refusing to put three competing borders around the same piece of information.\n\nGive the copy room to breathe and let hierarchy do the heavy lifting.',
    likeCount: '4,892',
    repostCount: '912',
    commentCount: '143',
    viewCount: '192K',
    dateText: '2:15 PM · Dec 12, 2026',
    locationText: 'Copenhagen',
    postLink: '',
    verifiedBadge: 'none',
    tweetTheme: 'light',
    backdropId: 'clay',
    avatarSwatchId: 'terracotta',
    showCardBg: true,
    showMetrics: true,
  },
  {
    id: 'buildlog',
    label: 'Build log',
    userName: 'Devon Park',
    userHandle: 'devon_ships',
    tweetText:
      'Shipped v2.4 of our canvas renderer tonight:\n• Crisp 2× retina exports\n• Auto-colored #hashtags & @mentions\n• One-click clipboard PNG copy\n\nZero external dependencies added.',
    likeCount: '839',
    repostCount: '94',
    commentCount: '51',
    viewCount: '29.6K',
    dateText: '9:48 PM · Dec 13, 2026',
    locationText: 'Web App',
    postLink: 'github.com/fezcode',
    verifiedBadge: 'blue',
    tweetTheme: 'dim',
    backdropId: 'dusk',
    avatarSwatchId: 'sky',
    showCardBg: true,
    showMetrics: true,
  },
  {
    id: 'hottake',
    label: 'Hot take',
    userName: 'Mina Sato',
    userHandle: 'minasato',
    tweetText:
      'Hot take: a fast single-purpose web tool you can use in 5 seconds without creating an account beats 90% of modern SaaS.',
    likeCount: '18.4K',
    repostCount: '3,210',
    commentCount: '612',
    viewCount: '1.1M',
    dateText: '6:05 PM · Dec 11, 2026',
    locationText: '',
    postLink: '',
    verifiedBadge: 'gold',
    tweetTheme: 'dark',
    backdropId: 'dusk',
    avatarSwatchId: 'brass',
    showCardBg: true,
    showMetrics: true,
  },
  {
    id: 'classic',
    label: 'Echo classic',
    userName: 'Skylar_99',
    userHandle: 'skylar_flux',
    tweetText:
      'Just discovered the ultimate digital architecture protocol. The paradigm is shifting! ✨ #Fezcodex #DigitalArt',
    likeCount: '1,337',
    repostCount: '128',
    commentCount: '42',
    viewCount: '31.4K',
    dateText: '10:24 PM · Dec 25, 2025',
    locationText: 'Transmission_HQ',
    postLink: 'fezcode.com/nodes/049',
    verifiedBadge: 'blue',
    tweetTheme: 'dark',
    backdropId: 'aurora',
    avatarSwatchId: 'aurora',
    showCardBg: true,
    showMetrics: true,
  },
];

function formatCurrentTimestamp() {
  const now = new Date();
  const time = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const date = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${time} · ${date}`;
}

function formatCompactCount(value) {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (value >= 10_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return value.toLocaleString('en-US');
}

function getInitials(name) {
  const cleaned = (name || '').trim();
  if (!cleaned) return '@';
  const parts = cleaned.split(/[\s_-]+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function isAccentToken(token) {
  const stripped = token.replace(/^[("'[]+|[.,!?;:)"'\]]+$/g, '');
  if (!stripped) return false;
  if (/^[#@][A-Za-z0-9_]+$/.test(stripped)) return true;
  if (
    /^(https?:\/\/|www\.|[a-z0-9-]+\.(com|io|dev|org|net|app|co)\b)/i.test(
      stripped,
    )
  ) {
    return true;
  }
  return false;
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTweetLines(ctx, text, maxWidth) {
  const source = text && text.length > 0 ? text : ' ';
  const paragraphs = source.split('\n');
  const lines = [];

  for (let p = 0; p < paragraphs.length; p += 1) {
    const para = paragraphs[p];
    if (para.trim() === '') {
      lines.push([]);
      continue;
    }

    const words = para.split(/\s+/);
    let currentLine = [];
    let currentWidth = 0;
    const spaceWidth = ctx.measureText(' ').width;

    for (let i = 0; i < words.length; i += 1) {
      const word = words[i];
      const wordWidth = ctx.measureText(word).width;

      if (wordWidth > maxWidth) {
        if (currentLine.length > 0) {
          lines.push(currentLine);
          currentLine = [];
          currentWidth = 0;
        }
        // Break oversized unbroken token character-by-character
        let chunk = '';
        for (let c = 0; c < word.length; c += 1) {
          const candidate = chunk + word[c];
          if (ctx.measureText(candidate).width > maxWidth && chunk.length > 0) {
            lines.push([{ text: chunk, accent: isAccentToken(word) }]);
            chunk = word[c];
          } else {
            chunk = candidate;
          }
        }
        if (chunk) {
          currentLine = [{ text: chunk, accent: isAccentToken(word) }];
          currentWidth = ctx.measureText(chunk).width;
        }
        continue;
      }

      const addedWidth =
        currentLine.length === 0 ? wordWidth : spaceWidth + wordWidth;
      if (currentWidth + addedWidth > maxWidth && currentLine.length > 0) {
        lines.push(currentLine);
        currentLine = [{ text: word, accent: isAccentToken(word) }];
        currentWidth = wordWidth;
      } else {
        currentLine.push({ text: word, accent: isAccentToken(word) });
        currentWidth += addedWidth;
      }
    }

    if (currentLine.length > 0) {
      lines.push(currentLine);
    }
  }

  return lines.length > 0 ? lines : [[]];
}

function drawVerifiedBadge(ctx, cx, cy, radius, fillColor) {
  ctx.save();
  // 8-lobe seal silhouette
  ctx.beginPath();
  const lobes = 8;
  const steps = lobes * 10;
  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    const r = radius * (0.9 + 0.1 * Math.cos(angle * lobes));
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();

  // Crisp white checkmark
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.36, cy + radius * 0.02);
  ctx.lineTo(cx - radius * 0.09, cy + radius * 0.28);
  ctx.lineTo(cx + radius * 0.4, cy - radius * 0.25);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.8, radius * 0.2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawReplyIcon(ctx, x, y, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.095;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + size * 0.22, y + size * 0.72);
  ctx.quadraticCurveTo(
    x + size * 0.06,
    y + size * 0.6,
    x + size * 0.06,
    y + size * 0.42,
  );
  ctx.quadraticCurveTo(
    x + size * 0.06,
    y + size * 0.14,
    x + size * 0.5,
    y + size * 0.14,
  );
  ctx.quadraticCurveTo(
    x + size * 0.94,
    y + size * 0.14,
    x + size * 0.94,
    y + size * 0.44,
  );
  ctx.quadraticCurveTo(
    x + size * 0.94,
    y + size * 0.74,
    x + size * 0.5,
    y + size * 0.74,
  );
  ctx.lineTo(x + size * 0.36, y + size * 0.74);
  ctx.lineTo(x + size * 0.16, y + size * 0.88);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawRepostIcon(ctx, x, y, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.095;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Left-up arrow + top bar
  ctx.beginPath();
  ctx.moveTo(x + size * 0.22, y + size * 0.72);
  ctx.lineTo(x + size * 0.22, y + size * 0.28);
  ctx.quadraticCurveTo(
    x + size * 0.22,
    y + size * 0.2,
    x + size * 0.3,
    y + size * 0.2,
  );
  ctx.lineTo(x + size * 0.64, y + size * 0.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + size * 0.09, y + size * 0.36);
  ctx.lineTo(x + size * 0.22, y + size * 0.22);
  ctx.lineTo(x + size * 0.35, y + size * 0.36);
  ctx.stroke();
  // Right-down arrow + bottom bar
  ctx.beginPath();
  ctx.moveTo(x + size * 0.78, y + size * 0.28);
  ctx.lineTo(x + size * 0.78, y + size * 0.72);
  ctx.quadraticCurveTo(
    x + size * 0.78,
    y + size * 0.8,
    x + size * 0.7,
    y + size * 0.8,
  );
  ctx.lineTo(x + size * 0.36, y + size * 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + size * 0.65, y + size * 0.64);
  ctx.lineTo(x + size * 0.78, y + size * 0.78);
  ctx.lineTo(x + size * 0.91, y + size * 0.64);
  ctx.stroke();
  ctx.restore();
}

function drawHeartIcon(ctx, x, y, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  const topY = y + size * 0.32;
  ctx.moveTo(x + size * 0.5, y + size * 0.86);
  ctx.bezierCurveTo(
    x + size * 0.14,
    y + size * 0.62,
    x + size * 0.06,
    y + size * 0.34,
    x + size * 0.24,
    y + size * 0.2,
  );
  ctx.bezierCurveTo(
    x + size * 0.36,
    y + size * 0.12,
    x + size * 0.47,
    y + size * 0.22,
    x + size * 0.5,
    topY,
  );
  ctx.bezierCurveTo(
    x + size * 0.53,
    y + size * 0.22,
    x + size * 0.64,
    y + size * 0.12,
    x + size * 0.76,
    y + size * 0.2,
  );
  ctx.bezierCurveTo(
    x + size * 0.94,
    y + size * 0.34,
    x + size * 0.86,
    y + size * 0.62,
    x + size * 0.5,
    y + size * 0.86,
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawViewsIcon(ctx, x, y, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.11;
  ctx.lineCap = 'round';
  const bars = [
    { bx: 0.22, top: 0.46, bottom: 0.82 },
    { bx: 0.5, top: 0.2, bottom: 0.82 },
    { bx: 0.78, top: 0.36, bottom: 0.82 },
  ];
  bars.forEach((b) => {
    ctx.beginPath();
    ctx.moveTo(x + size * b.bx, y + size * b.top);
    ctx.lineTo(x + size * b.bx, y + size * b.bottom);
    ctx.stroke();
  });
  ctx.restore();
}

function computeTweetLayout(ctx, width, config) {
  const scale = width / LOGICAL_WIDTH;
  const framePad = config.showCardBg ? 54 * scale : 0;
  const cardW = width - framePad * 2;
  const cardPadX = 44 * scale;
  const cardPadY = 40 * scale;
  const avatarSize = 62 * scale;
  const bodyFontSize = 27 * scale;
  const lineHeight = 39 * scale;
  const maxTextWidth = cardW - cardPadX * 2;

  ctx.font = `400 ${bodyFontSize}px "Studio Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  const lines = wrapTweetLines(ctx, config.tweetText, maxTextWidth);

  const hasMeta = Boolean(config.dateText.trim() || config.locationText.trim());
  const hasFooterLink = Boolean(config.postLink.trim());

  let innerHeight = avatarSize + 26 * scale;
  innerHeight += Math.max(lines.length, 1) * lineHeight;
  if (hasMeta) {
    innerHeight += 22 * scale + 24 * scale;
  }
  if (config.showMetrics) {
    innerHeight += 22 * scale + 50 * scale;
  }
  if (hasFooterLink) {
    innerHeight += 18 * scale + 20 * scale;
  }

  const cardH = Math.max(300 * scale, innerHeight + cardPadY * 2);
  const totalHeight = Math.round(cardH + framePad * 2);

  return {
    scale,
    framePad,
    cardX: framePad,
    cardY: framePad,
    cardW,
    cardH,
    cardPadX,
    cardPadY,
    avatarSize,
    bodyFontSize,
    lineHeight,
    lines,
    hasMeta,
    hasFooterLink,
    totalHeight,
  };
}

function renderTweetCanvas(ctx, width, config, avatarImage) {
  const layout = computeTweetLayout(ctx, width, config);
  const {
    scale,
    cardX,
    cardY,
    cardW,
    cardH,
    cardPadX,
    cardPadY,
    avatarSize,
    bodyFontSize,
    lineHeight,
    lines,
    hasMeta,
    hasFooterLink,
    totalHeight,
  } = layout;

  const theme = TWEET_THEMES[config.tweetTheme] || TWEET_THEMES.light;
  const backdrop =
    BACKDROPS.find((b) => b.id === config.backdropId) || BACKDROPS[0];
  const avatarSwatch =
    AVATAR_SWATCHES.find((s) => s.id === config.avatarSwatchId) ||
    AVATAR_SWATCHES[0];
  const badgeSpec =
    VERIFIED_BADGES.find((b) => b.id === config.verifiedBadge) ||
    VERIFIED_BADGES[0];

  ctx.clearRect(0, 0, width, totalHeight);

  // 1. Optional Studio backdrop frame
  if (config.showCardBg) {
    ctx.save();
    roundedRectPath(ctx, 0, 0, width, totalHeight, 36 * scale);
    ctx.clip();

    const bgGrad = ctx.createLinearGradient(0, 0, width, totalHeight);
    bgGrad.addColorStop(0, backdrop.stops[0]);
    bgGrad.addColorStop(0.5, backdrop.stops[1]);
    bgGrad.addColorStop(1, backdrop.stops[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, totalHeight);

    backdrop.glows.forEach((g) => {
      const gx = width * g.x;
      const gy = totalHeight * g.y;
      const gr = Math.max(width, totalHeight) * g.r;
      const rad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      rad.addColorStop(0, g.color);
      rad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, width, totalHeight);
    });

    ctx.restore();
  }

  // 2. Tweet card surface
  const cardRadius = (config.showCardBg ? 26 : 30) * scale;
  ctx.save();
  if (config.showCardBg) {
    ctx.shadowColor = theme.shadow;
    ctx.shadowBlur = 44 * scale;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 18 * scale;
  }
  roundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.fillStyle = theme.cardBg;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 1.5 * scale;
  ctx.stroke();
  ctx.restore();

  // 3. Author header row
  const innerX = cardX + cardPadX;
  let currentY = cardY + cardPadY;
  const avatarCX = innerX + avatarSize / 2;
  const avatarCY = currentY + avatarSize / 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarCX, avatarCY, avatarSize / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (avatarImage && avatarImage.complete && avatarImage.naturalWidth > 0) {
    const imgRatio = avatarImage.naturalWidth / avatarImage.naturalHeight;
    let drawW = avatarSize;
    let drawH = avatarSize;
    let drawX = innerX;
    let drawY = currentY;
    if (imgRatio > 1) {
      drawW = avatarSize * imgRatio;
      drawX = innerX - (drawW - avatarSize) / 2;
    } else {
      drawH = avatarSize / imgRatio;
      drawY = currentY - (drawH - avatarSize) / 2;
    }
    ctx.drawImage(avatarImage, drawX, drawY, drawW, drawH);
  } else {
    const avGrad = ctx.createLinearGradient(
      innerX,
      currentY,
      innerX + avatarSize,
      currentY + avatarSize,
    );
    avGrad.addColorStop(0, avatarSwatch.from);
    avGrad.addColorStop(1, avatarSwatch.to);
    ctx.fillStyle = avGrad;
    ctx.fillRect(innerX, currentY, avatarSize, avatarSize);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${24 * scale}px "Studio Display", "Studio Inter", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getInitials(config.userName), avatarCX, avatarCY + 1 * scale);
  }
  ctx.restore();

  // Subtle avatar ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarCX, avatarCY, avatarSize / 2, 0, Math.PI * 2);
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 1 * scale;
  ctx.stroke();
  ctx.restore();

  // Display Name + Verified Badge
  const nameX = innerX + avatarSize + 18 * scale;
  const displayName = config.userName.trim() || 'Anonymous';
  const cleanHandle = config.userHandle.trim().replace(/^@+/, '') || 'handle';

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `700 ${23 * scale}px "Studio Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillStyle = theme.textPrimary;

  const badgeAllowance = badgeSpec.color ? 32 * scale : 0;
  const maxNameWidth =
    cardW - cardPadX * 2 - avatarSize - 24 * scale - badgeAllowance;
  let renderedName = displayName;
  if (ctx.measureText(renderedName).width > maxNameWidth) {
    while (
      renderedName.length > 1 &&
      ctx.measureText(`${renderedName}…`).width > maxNameWidth
    ) {
      renderedName = renderedName.slice(0, -1);
    }
    renderedName = `${renderedName}…`;
  }

  ctx.fillText(renderedName, nameX, currentY + 6 * scale);

  if (badgeSpec.color) {
    const nameWidth = ctx.measureText(renderedName).width;
    drawVerifiedBadge(
      ctx,
      nameX + nameWidth + 15 * scale,
      currentY + 19 * scale,
      10.5 * scale,
      badgeSpec.color,
    );
  }

  // @handle
  ctx.font = `500 ${18 * scale}px "Studio Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillStyle = theme.textSecondary;
  ctx.fillText(`@${cleanHandle}`, nameX, currentY + 35 * scale);

  currentY += avatarSize + 26 * scale;

  // 4. Tweet Body Copy with #hashtag / @mention / URL accent highlighting
  ctx.font = `400 ${bodyFontSize}px "Studio Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.textBaseline = 'top';
  const spaceWidth = ctx.measureText(' ').width;

  for (let l = 0; l < lines.length; l += 1) {
    const lineTokens = lines[l];
    let cursorX = innerX;
    for (let t = 0; t < lineTokens.length; t += 1) {
      const token = lineTokens[t];
      ctx.fillStyle = token.accent ? theme.accent : theme.textPrimary;
      ctx.fillText(token.text, cursorX, currentY);
      cursorX += ctx.measureText(token.text).width + spaceWidth;
    }
    currentY += lineHeight;
  }

  // 5. Timestamp & Location Metadata
  if (hasMeta) {
    currentY += 22 * scale;
    ctx.font = `500 ${17.5 * scale}px "Studio Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillStyle = theme.textSecondary;
    ctx.textBaseline = 'top';
    const metaParts = [
      config.dateText.trim(),
      config.locationText.trim(),
    ].filter(Boolean);
    ctx.fillText(metaParts.join(' · '), innerX, currentY);
    currentY += 24 * scale;
  }

  // 6. Engagement Metrics Bar
  if (config.showMetrics) {
    currentY += 22 * scale;
    ctx.beginPath();
    ctx.moveTo(innerX, currentY);
    ctx.lineTo(cardX + cardW - cardPadX, currentY);
    ctx.strokeStyle = theme.divider;
    ctx.lineWidth = 1.2 * scale;
    ctx.stroke();

    currentY += 18 * scale;
    const iconSize = 23 * scale;
    const metricItems = [
      {
        key: 'replies',
        value: config.commentCount.trim() || '0',
        draw: (x, y) => drawReplyIcon(ctx, x, y, iconSize, theme.textSecondary),
      },
      {
        key: 'reposts',
        value: config.repostCount.trim() || '0',
        draw: (x, y) => drawRepostIcon(ctx, x, y, iconSize, theme.repostColor),
      },
      {
        key: 'likes',
        value: config.likeCount.trim() || '0',
        draw: (x, y) => drawHeartIcon(ctx, x, y, iconSize, theme.likeColor),
      },
      {
        key: 'views',
        value: config.viewCount.trim() || '0',
        draw: (x, y) => drawViewsIcon(ctx, x, y, iconSize, theme.textSecondary),
      },
    ];

    const colWidth = (cardW - cardPadX * 2) / metricItems.length;
    ctx.font = `600 ${18 * scale}px "Studio Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.textBaseline = 'middle';

    metricItems.forEach((item, idx) => {
      const itemX = innerX + idx * colWidth;
      item.draw(itemX, currentY + 4 * scale);
      ctx.fillStyle = theme.textSecondary;
      ctx.fillText(
        item.value,
        itemX + iconSize + 10 * scale,
        currentY + 4 * scale + iconSize / 2,
      );
    });

    currentY += 32 * scale;
  }

  // 7. Subtle Origin / Footer Link
  if (hasFooterLink) {
    currentY += 18 * scale;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `500 ${13 * scale}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.fillStyle = theme.textTertiary;
    ctx.fillText(config.postLink.trim(), innerX, currentY);
  }

  return layout;
}

const DEFAULT_TEMPLATE = SAMPLE_TEMPLATES[0];

const TweetCreatorPage = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const avatarImgRef = useRef(null);

  // Core Identity & Copy State
  const [userName, setUserName] = useState(DEFAULT_TEMPLATE.userName);
  const [userHandle, setUserHandle] = useState(DEFAULT_TEMPLATE.userHandle);
  const [tweetText, setTweetText] = useState(DEFAULT_TEMPLATE.tweetText);
  const [verifiedBadge, setVerifiedBadge] = useState(
    DEFAULT_TEMPLATE.verifiedBadge,
  );
  const [avatarSwatchId, setAvatarSwatchId] = useState(
    DEFAULT_TEMPLATE.avatarSwatchId,
  );
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarReadyTick, setAvatarReadyTick] = useState(0);

  // Engagement & Metadata State
  const [commentCount, setCommentCount] = useState(
    DEFAULT_TEMPLATE.commentCount,
  );
  const [repostCount, setRepostCount] = useState(DEFAULT_TEMPLATE.repostCount);
  const [likeCount, setLikeCount] = useState(DEFAULT_TEMPLATE.likeCount);
  const [viewCount, setViewCount] = useState(DEFAULT_TEMPLATE.viewCount);
  const [showMetrics, setShowMetrics] = useState(DEFAULT_TEMPLATE.showMetrics);
  const [dateText, setDateText] = useState(DEFAULT_TEMPLATE.dateText);
  const [locationText, setLocationText] = useState(
    DEFAULT_TEMPLATE.locationText,
  );
  const [postLink, setPostLink] = useState(DEFAULT_TEMPLATE.postLink);

  // Theme, Backdrop & Export State
  const [tweetTheme, setTweetTheme] = useState(DEFAULT_TEMPLATE.tweetTheme);
  const [showCardBg, setShowCardBg] = useState(DEFAULT_TEMPLATE.showCardBg);
  const [backdropId, setBackdropId] = useState(DEFAULT_TEMPLATE.backdropId);
  const [exportScale, setExportScale] = useState(2);
  const [activeTemplateId, setActiveTemplateId] = useState(DEFAULT_TEMPLATE.id);
  const [logicalHeight, setLogicalHeight] = useState(480);
  const [copiedPng, setCopiedPng] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (active) setFontsLoaded(true);
      });
    } else {
      setFontsLoaded(true);
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!avatarUrl) {
      avatarImgRef.current = null;
      setAvatarReadyTick((n) => n + 1);
      return;
    }
    const img = new Image();
    img.onload = () => {
      avatarImgRef.current = img;
      setAvatarReadyTick((n) => n + 1);
    };
    img.src = avatarUrl;
  }, [avatarUrl]);

  const buildConfig = useCallback(
    () => ({
      userName,
      userHandle,
      tweetText,
      verifiedBadge,
      avatarSwatchId,
      commentCount,
      repostCount,
      likeCount,
      viewCount,
      showMetrics,
      dateText,
      locationText,
      postLink,
      tweetTheme,
      showCardBg,
      backdropId,
    }),
    [
      userName,
      userHandle,
      tweetText,
      verifiedBadge,
      avatarSwatchId,
      commentCount,
      repostCount,
      likeCount,
      viewCount,
      showMetrics,
      dateText,
      locationText,
      postLink,
      tweetTheme,
      showCardBg,
      backdropId,
    ],
  );

  // Live crisp preview render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const config = buildConfig();
    const layout = computeTweetLayout(ctx, LOGICAL_WIDTH, config);
    const nextH = layout.totalHeight;
    setLogicalHeight(nextH);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = nextH * dpr;

    ctx.save();
    ctx.scale(dpr, dpr);
    renderTweetCanvas(ctx, LOGICAL_WIDTH, config, avatarImgRef.current);
    ctx.restore();
  }, [buildConfig, avatarReadyTick, fontsLoaded]);

  const renderExportCanvas = useCallback(() => {
    const config = buildConfig();
    const exportW = LOGICAL_WIDTH * exportScale;
    const measureCanvas = document.createElement('canvas');
    const measureCtx = measureCanvas.getContext('2d');
    const layout = computeTweetLayout(measureCtx, exportW, config);

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = exportW;
    exportCanvas.height = layout.totalHeight;
    const exportCtx = exportCanvas.getContext('2d');
    renderTweetCanvas(exportCtx, exportW, config, avatarImgRef.current);
    return exportCanvas;
  }, [buildConfig, exportScale]);

  const handleDownload = () => {
    const canvas = renderExportCanvas();
    const safeHandle =
      userHandle
        .trim()
        .replace(/^@+/, '')
        .replace(/[^a-zA-Z0-9_-]/g, '') || 'post';
    const link = document.createElement('a');
    link.download = `tweet-${safeHandle}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
    addToast({
      title: 'PNG downloaded',
      message: `Saved ${canvas.width} × ${canvas.height} px card image.`,
    });
  };

  const handleCopyPng = async () => {
    try {
      if (
        !navigator.clipboard ||
        typeof navigator.clipboard.write !== 'function' ||
        typeof window.ClipboardItem === 'undefined'
      ) {
        addToast({
          title: 'Clipboard image unsupported',
          message:
            'Your browser does not support copying PNG images. Use Download PNG instead.',
        });
        return;
      }

      const canvas = renderExportCanvas();
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/png', 1.0),
      );
      if (!blob) {
        throw new Error('Could not encode PNG blob');
      }
      await navigator.clipboard.write([
        new window.ClipboardItem({ 'image/png': blob }),
      ]);
      setCopiedPng(true);
      window.setTimeout(() => setCopiedPng(false), 2000);
      addToast({
        title: 'Copied to clipboard',
        message: 'PNG card image is ready to paste.',
      });
    } catch {
      addToast({
        title: 'Copy failed',
        message:
          'Clipboard write was blocked by the browser. Use Download PNG instead.',
      });
    }
  };

  const applyTemplate = (tpl) => {
    setActiveTemplateId(tpl.id);
    setUserName(tpl.userName);
    setUserHandle(tpl.userHandle);
    setTweetText(tpl.tweetText);
    setLikeCount(tpl.likeCount);
    setRepostCount(tpl.repostCount);
    setCommentCount(tpl.commentCount);
    setViewCount(tpl.viewCount);
    setDateText(tpl.dateText);
    setLocationText(tpl.locationText);
    setPostLink(tpl.postLink);
    setVerifiedBadge(tpl.verifiedBadge);
    setTweetTheme(tpl.tweetTheme);
    setBackdropId(tpl.backdropId);
    setAvatarSwatchId(tpl.avatarSwatchId);
    setShowCardBg(tpl.showCardBg);
    setShowMetrics(tpl.showMetrics);
    setAvatarUrl('');
  };

  const handleReset = () => {
    applyTemplate(DEFAULT_TEMPLATE);
    addToast({
      title: 'Card reset',
      message: 'Restored default template and styling.',
    });
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast({
        title: 'Unsupported file',
        message: 'Please choose a PNG, JPG, or WebP image for the avatar.',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRandomizeMetrics = () => {
    const views = Math.floor(Math.random() * 480_000) + 1_200;
    const likes = Math.max(
      12,
      Math.floor(views * (0.015 + Math.random() * 0.045)),
    );
    const reposts = Math.max(
      2,
      Math.floor(likes * (0.08 + Math.random() * 0.18)),
    );
    const replies = Math.max(
      1,
      Math.floor(likes * (0.02 + Math.random() * 0.06)),
    );
    setViewCount(formatCompactCount(views));
    setLikeCount(formatCompactCount(likes));
    setRepostCount(formatCompactCount(reposts));
    setCommentCount(formatCompactCount(replies));
    setShowMetrics(true);
    setActiveTemplateId(null);
  };

  const charCount = tweetText.length;
  const charRatio = Math.min(100, (charCount / CHAR_LIMIT) * 100);
  const charTone =
    charCount > CHAR_LIMIT
      ? 'terra'
      : charCount >= 240
        ? 'brass'
        : charCount > 0
          ? 'sage'
          : 'neutral';

  const currentAvatarSwatch =
    AVATAR_SWATCHES.find((s) => s.id === avatarSwatchId) || AVATAR_SWATCHES[0];

  const exportWidthPx = LOGICAL_WIDTH * exportScale;
  const exportHeightPx = logicalHeight * exportScale;

  return (
    <StudioSurface>
      <Seo
        title="Tweet Creator | Fezcodex"
        description="Create high-resolution tweet snapshots with Light, Dim, and Dark themes, verified badges, and instant PNG export."
        keywords={[
          'tweet creator',
          'canvas',
          'social media',
          'mockup',
          'generator',
          'echo chamber',
          'fezcodex',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">SOCIAL · CARD STUDIO</p>
            <h1 className="std-title">Tweet creator</h1>
            <p className="std-intro">
              Compose clean, share-ready post cards with Light, Dim, and Dark
              themes, verified badges, and engagement metrics. Copy directly to
              your clipboard or download a crisp PNG.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleReset}
            >
              <ArrowCounterClockwiseIcon weight="bold" aria-hidden="true" />{' '}
              Reset
            </button>
          </div>
        </header>

        {/* Quick Sample Templates */}
        <div
          className="tc-templates-bar"
          role="group"
          aria-label="Quick sample templates"
        >
          <span className="tc-templates-label">Templates</span>
          {SAMPLE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className="tc-template-pill"
              aria-pressed={activeTemplateId === tpl.id}
              onClick={() => applyTemplate(tpl)}
            >
              <SparkleIcon size={13} weight="fill" aria-hidden="true" />
              {tpl.label}
            </button>
          ))}
        </div>

        <div className="tc-layout">
          {/* Studio Daylight Controls Sidebar */}
          <div className="tc-sidebar">
            {/* 1. Author & Badge */}
            <section className="sapp-card" aria-labelledby="tc-author-title">
              <div className="sapp-card-head">
                <h2 id="tc-author-title" className="tc-card-title">
                  <UserIcon weight="duotone" aria-hidden="true" /> Author
                </h2>
              </div>

              <div className="tc-field-row">
                <div>
                  <label htmlFor="tc-display-name" className="sapp-label">
                    Display name
                  </label>
                  <input
                    id="tc-display-name"
                    type="text"
                    value={userName}
                    onChange={(e) => {
                      setUserName(e.target.value);
                      setActiveTemplateId(null);
                    }}
                    className="sapp-input"
                    placeholder="Display name"
                  />
                </div>
                <div>
                  <label htmlFor="tc-handle" className="sapp-label">
                    Handle
                  </label>
                  <div className="tc-input-prefix">
                    <span className="tc-input-prefix-mark" aria-hidden="true">
                      @
                    </span>
                    <input
                      id="tc-handle"
                      type="text"
                      value={userHandle}
                      onChange={(e) => {
                        setUserHandle(e.target.value.replace(/^@+/, ''));
                        setActiveTemplateId(null);
                      }}
                      className="sapp-input"
                      placeholder="username"
                    />
                  </div>
                </div>
              </div>

              <div>
                <span className="sapp-label">Avatar</span>
                <div className="tc-avatar-row">
                  <div className="tc-avatar-left">
                    <div
                      className="tc-avatar-thumb"
                      style={
                        avatarUrl
                          ? undefined
                          : {
                              background: `linear-gradient(135deg, ${currentAvatarSwatch.from}, ${currentAvatarSwatch.to})`,
                            }
                      }
                    >
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="Custom avatar preview" />
                      ) : (
                        getInitials(userName)
                      )}
                    </div>
                    <div className="tc-swatch-row" aria-label="Avatar colors">
                      {AVATAR_SWATCHES.map((swatch) => (
                        <button
                          key={swatch.id}
                          type="button"
                          className="tc-swatch"
                          title={swatch.label}
                          aria-label={`Avatar color: ${swatch.label}`}
                          aria-pressed={
                            !avatarUrl && avatarSwatchId === swatch.id
                          }
                          style={{
                            background: `linear-gradient(135deg, ${swatch.from}, ${swatch.to})`,
                          }}
                          onClick={() => {
                            setAvatarUrl('');
                            setAvatarSwatchId(swatch.id);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="tc-avatar-actions">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="sapp-sr"
                      onChange={handleAvatarUpload}
                      aria-label="Upload avatar photo"
                    />
                    <button
                      type="button"
                      className="sapp-btn-sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadSimpleIcon weight="bold" aria-hidden="true" />{' '}
                      Photo
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={() => setAvatarUrl('')}
                        aria-label="Remove avatar photo"
                      >
                        <TrashIcon weight="bold" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <span className="sapp-label">Verified badge</span>
                <div
                  className="tc-badge-row"
                  role="group"
                  aria-label="Verified badge style"
                >
                  {VERIFIED_BADGES.map((badge) => (
                    <button
                      key={badge.id}
                      type="button"
                      className="tc-badge-pill"
                      aria-pressed={verifiedBadge === badge.id}
                      onClick={() => {
                        setVerifiedBadge(badge.id);
                        setActiveTemplateId(null);
                      }}
                    >
                      {badge.color && (
                        <span
                          className={`tc-badge-dot tc-badge-dot-${badge.id}`}
                          aria-hidden="true"
                        />
                      )}
                      {badge.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* 2. Post Copy & Metadata */}
            <section className="sapp-card" aria-labelledby="tc-copy-title">
              <div className="sapp-card-head">
                <h2 id="tc-copy-title" className="tc-card-title">
                  <TextTIcon weight="duotone" aria-hidden="true" /> Post copy
                </h2>
                <span
                  className={`sapp-chip sapp-chip-${charTone}`}
                  aria-live="polite"
                >
                  {charCount} / {CHAR_LIMIT}
                </span>
              </div>

              <div>
                <label htmlFor="tc-tweet-text" className="sapp-sr">
                  Post text
                </label>
                <textarea
                  id="tc-tweet-text"
                  value={tweetText}
                  onChange={(e) => {
                    setTweetText(e.target.value);
                    setActiveTemplateId(null);
                  }}
                  rows={4}
                  className="sapp-textarea tc-textarea"
                  placeholder="Write your post... Use #hashtags, @mentions, or line breaks."
                />
                <div className="tc-char-bar-track" aria-hidden="true">
                  <div
                    className={`tc-char-bar-fill${
                      charCount > CHAR_LIMIT
                        ? ' is-over'
                        : charCount >= 240
                          ? ' is-warn'
                          : ''
                    }`}
                    style={{ width: `${charRatio}%` }}
                  />
                </div>
                <p
                  className={`tc-char-note${charCount > CHAR_LIMIT ? ' is-over' : ''}`}
                >
                  {charCount > CHAR_LIMIT
                    ? `${charCount - CHAR_LIMIT} characters over the classic 280 limit (still renders cleanly).`
                    : `${CHAR_LIMIT - charCount} characters remaining.`}
                </p>
              </div>

              <div className="tc-field-row">
                <div>
                  <div className="tc-label-row">
                    <label htmlFor="tc-date" className="sapp-label">
                      Timestamp
                    </label>
                    <button
                      type="button"
                      className="sapp-btn-sm"
                      onClick={() => setDateText(formatCurrentTimestamp())}
                    >
                      <ClockIcon size={12} weight="bold" aria-hidden="true" />{' '}
                      Now
                    </button>
                  </div>
                  <input
                    id="tc-date"
                    type="text"
                    value={dateText}
                    onChange={(e) => setDateText(e.target.value)}
                    className="sapp-input"
                    placeholder="10:24 AM · Dec 13, 2026"
                  />
                </div>
                <div>
                  <div className="tc-label-row">
                    <label htmlFor="tc-location" className="sapp-label">
                      Location / source
                    </label>
                  </div>
                  <input
                    id="tc-location"
                    type="text"
                    value={locationText}
                    onChange={(e) => setLocationText(e.target.value)}
                    className="sapp-input"
                    placeholder="Optional label"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="tc-link" className="sapp-label">
                  Footer link (optional)
                </label>
                <input
                  id="tc-link"
                  type="text"
                  value={postLink}
                  onChange={(e) => setPostLink(e.target.value)}
                  className="sapp-input is-mono"
                  placeholder="fezcode.com/apps/tweet-creator"
                />
              </div>
            </section>

            {/* 3. Metrics & Appearance */}
            <section className="sapp-card" aria-labelledby="tc-metrics-title">
              <div className="sapp-card-head">
                <h2 id="tc-metrics-title" className="tc-card-title">
                  <HeartIcon weight="duotone" aria-hidden="true" /> Metrics
                </h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleRandomizeMetrics}
                >
                  <ShuffleIcon size={13} weight="bold" aria-hidden="true" />{' '}
                  Randomize
                </button>
              </div>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={showMetrics}
                onClick={() => setShowMetrics((v) => !v)}
              >
                <span>Show engagement metrics</span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>

              <div
                className={`tc-metrics-grid${showMetrics ? '' : ' is-dimmed'}`}
              >
                <div>
                  <label htmlFor="tc-replies" className="sapp-label">
                    Replies
                  </label>
                  <input
                    id="tc-replies"
                    type="text"
                    value={commentCount}
                    onChange={(e) => setCommentCount(e.target.value)}
                    className="sapp-input"
                    placeholder="42"
                    disabled={!showMetrics}
                  />
                </div>
                <div>
                  <label htmlFor="tc-reposts" className="sapp-label">
                    Reposts
                  </label>
                  <input
                    id="tc-reposts"
                    type="text"
                    value={repostCount}
                    onChange={(e) => setRepostCount(e.target.value)}
                    className="sapp-input"
                    placeholder="128"
                    disabled={!showMetrics}
                  />
                </div>
                <div>
                  <label htmlFor="tc-likes" className="sapp-label">
                    Likes
                  </label>
                  <input
                    id="tc-likes"
                    type="text"
                    value={likeCount}
                    onChange={(e) => setLikeCount(e.target.value)}
                    className="sapp-input"
                    placeholder="1,337"
                    disabled={!showMetrics}
                  />
                </div>
                <div>
                  <label htmlFor="tc-views" className="sapp-label">
                    Views
                  </label>
                  <input
                    id="tc-views"
                    type="text"
                    value={viewCount}
                    onChange={(e) => setViewCount(e.target.value)}
                    className="sapp-input"
                    placeholder="48.2K"
                    disabled={!showMetrics}
                  />
                </div>
              </div>

              <hr className="tc-divider" />

              <div className="sapp-card-head">
                <h3 className="tc-card-title">
                  <PaletteIcon weight="duotone" aria-hidden="true" /> Backdrop
                  &amp; export
                </h3>
              </div>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={showCardBg}
                onClick={() => setShowCardBg((v) => !v)}
              >
                <span>Framed gradient backdrop</span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>

              <div
                className="tc-backdrop-grid"
                role="group"
                aria-label="Backdrop palette"
              >
                {BACKDROPS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    className="tc-backdrop-btn"
                    aria-pressed={backdropId === bg.id}
                    disabled={!showCardBg}
                    onClick={() => {
                      setBackdropId(bg.id);
                      setActiveTemplateId(null);
                    }}
                  >
                    <span
                      className="tc-backdrop-chip"
                      style={{ background: bg.css }}
                      aria-hidden="true"
                    />
                    {bg.label}
                  </button>
                ))}
              </div>

              <div className="tc-scale-row">
                <span className="tc-scale-label">PNG resolution</span>
                <div
                  className="sapp-tabs"
                  role="group"
                  aria-label="Export scale"
                >
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={exportScale === 1}
                    onClick={() => setExportScale(1)}
                  >
                    1×
                  </button>
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={exportScale === 2}
                    onClick={() => setExportScale(2)}
                  >
                    2× Retina
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Sticky Card Preview Stage */}
          <div className="tc-stage-col">
            <section
              className="sapp-stage std-flow tc-stage"
              aria-labelledby="tc-preview-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="tc-preview-title" className="sapp-sr">
                Live tweet card preview
              </h2>

              <div className="tc-stage-bar">
                <div
                  className="sapp-tabs"
                  role="group"
                  aria-label="Tweet card theme"
                >
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={tweetTheme === 'light'}
                    onClick={() => {
                      setTweetTheme('light');
                      setActiveTemplateId(null);
                    }}
                  >
                    <SunIcon size={15} weight="bold" aria-hidden="true" /> Light
                  </button>
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={tweetTheme === 'dim'}
                    onClick={() => {
                      setTweetTheme('dim');
                      setActiveTemplateId(null);
                    }}
                  >
                    <MoonStarsIcon size={15} weight="bold" aria-hidden="true" />{' '}
                    Dim
                  </button>
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={tweetTheme === 'dark'}
                    onClick={() => {
                      setTweetTheme('dark');
                      setActiveTemplateId(null);
                    }}
                  >
                    <MoonIcon size={15} weight="bold" aria-hidden="true" /> Dark
                  </button>
                </div>

                <div className="tc-stage-meta">
                  <span className="tc-dim-pill">
                    {exportWidthPx} × {exportHeightPx} px
                  </span>
                </div>
              </div>

              <div
                className={`tc-canvas-wrap${showCardBg ? '' : ' is-transparent'}`}
              >
                <canvas
                  ref={canvasRef}
                  className="tc-canvas"
                  aria-label={`Tweet card preview for ${userName || 'Anonymous'}`}
                />
              </div>

              <div className="tc-export-bar">
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={handleDownload}
                >
                  <DownloadSimpleIcon
                    size={18}
                    weight="bold"
                    aria-hidden="true"
                  />
                  Download PNG
                </button>
                <button
                  type="button"
                  className={copiedPng ? 'sapp-btn-sage' : 'sapp-btn-glass'}
                  onClick={handleCopyPng}
                >
                  {copiedPng ? (
                    <>
                      <CheckIcon size={18} weight="bold" aria-hidden="true" />
                      Copied PNG
                    </>
                  ) : (
                    <>
                      <CopyIcon size={18} weight="bold" aria-hidden="true" />
                      Copy PNG
                    </>
                  )}
                </button>
              </div>

              <p className="tc-stage-hint">
                Hashtags, @mentions, and URLs highlight automatically on the
                card.
              </p>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default TweetCreatorPage;
