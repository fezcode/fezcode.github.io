const MAX_SIDE = 2048;

const canvasOf = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

// Reads a picked file into a canvas, turned the right way up and small enough
// for any graphics card. The file never leaves the browser.
export async function readPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('unreadable image'));
      image.src = url;
    });
    const width = image.naturalWidth || 1024;
    const height = image.naturalHeight || 1024;
    const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
    const canvas = canvasOf(
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
    );
    const ctx = canvas.getContext('2d');
    // See-through images get a white backing instead of black.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function thumbOf(source) {
  const scale = 320 / Math.max(source.width, source.height);
  const canvas = canvasOf(
    Math.max(1, Math.round(source.width * scale)),
    Math.max(1, Math.round(source.height * scale)),
  );
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

// Two painted scenes, so there is something to melt before a photo is picked.
function paint(sky, disc, ridges) {
  const size = 1080;
  const canvas = canvasOf(size, size);
  const ctx = canvas.getContext('2d');
  const wash = ctx.createLinearGradient(0, 0, 0, size);
  sky.forEach((color, i) => wash.addColorStop(i / (sky.length - 1), color));
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = disc.color;
  ctx.beginPath();
  ctx.arc(disc.x, disc.y, disc.r, 0, Math.PI * 2);
  ctx.fill();
  ridges.forEach((color, i) => {
    const base = 600 + i * 120;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, size);
    for (let x = 0; x <= size; x += 12) {
      const y =
        base +
        Math.sin(x * 0.006 + i * 2.1) * 58 +
        Math.sin(x * 0.015 + i * 4.3) * 22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(size, size);
    ctx.fill();
  });
  return canvas;
}

export const SAMPLES = [
  {
    name: 'Sample: dusk',
    make: () =>
      paint(
        ['#3b1c4a', '#c4456b', '#ff9a5a', '#ffe0a3'],
        { x: 700, y: 470, r: 150, color: '#fff1c9' },
        ['#d8586a', '#a3365f', '#6b2352', '#35143b'],
      ),
  },
  {
    name: 'Sample: tide',
    make: () =>
      paint(
        ['#071a2e', '#0f4c5c', '#2a9d8f', '#bfe8d4'],
        { x: 340, y: 300, r: 105, color: '#f4fbf2' },
        ['#3fb8a8', '#1f8a8c', '#12586b', '#0a2f45'],
      ),
  },
];
