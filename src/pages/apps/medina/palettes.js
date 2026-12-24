// Tokens used by the city engine. roof0 to roof5 colour the houses; deep0 to
// deep5 are the same roofs in shadow, for the grooves between tiles.
const channels = (hex) =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const mix = (from, to, amount) => {
  const target = channels(to);
  return `#${channels(from)
    .map((value, i) =>
      Math.round(value + (target[i] - value) * amount)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};
const distance = (a, b) =>
  channels(a).reduce(
    (sum, value, i) => sum + Math.abs(value - channels(b)[i]),
    0,
  );
const isDark = (hex) => {
  const [r, g, b] = channels(hex);
  return r * 0.3 + g * 0.59 + b * 0.11 < 62;
};

const make = (label, colors, roofs) => {
  // The border needs two tiles that stand out from its pale ground.
  const [tile0, tile1] = [...roofs, colors.accent, colors.water].filter(
    (tile) => distance(tile, colors.patio) > 230,
  );
  return {
    label,
    colors: {
      ...colors,
      tile0,
      tile1,
      pave: mix(colors.street, colors.shade, 0.55),
      ...Object.fromEntries(
        roofs.flatMap((roof, i) => [
          [`roof${i}`, roof],
          [
            `deep${i}`,
            isDark(roof)
              ? mix(roof, colors.patio, 0.24)
              : mix(roof, colors.line, 0.3),
          ],
        ]),
      ),
    },
  };
};

export const PALETTES = {
  zellige: make(
    'Zellige',
    {
      street: '#EBDDBF',
      line: '#1B2440',
      patio: '#FBF5E6',
      shade: '#C2AE88',
      water: '#1F6FB2',
      ripple: '#7FB7DE',
      green: '#2F8F5B',
      leaf: '#1C5E3F',
      field: '#E4BE6A',
      accent: '#E0A526',
    },
    ['#C8472B', '#F4EAD2', '#1F4E9E', '#E0A526', '#1E7F64', '#7A2B1C'],
  ),
  cordoba: make(
    'Córdoba',
    {
      street: '#F2DDC2',
      line: '#4A140F',
      patio: '#FFF4E2',
      shade: '#D3AE89',
      water: '#2E8C95',
      ripple: '#8FCDCB',
      green: '#6E8B35',
      leaf: '#44601F',
      field: '#E9B35B',
      accent: '#E8912D',
    },
    ['#B3261E', '#F7DDB5', '#D9542B', '#8C1C16', '#F0B24A', '#E98B6B'],
  ),
  cadiz: make(
    'Cádiz',
    {
      street: '#CFE3EC',
      line: '#123A63',
      patio: '#FFFFFF',
      shade: '#9FBFD0',
      water: '#0F7FC0',
      ripple: '#79C7EA',
      green: '#3FA37C',
      leaf: '#1F6F55',
      field: '#F1D37A',
      accent: '#F6B72C',
    },
    ['#FFFFFF', '#1D5FA8', '#B4D6E8', '#F6B72C', '#5AA9D6', '#0E3F7A'],
  ),
  stroque: make(
    'Stroque',
    {
      street: '#FF9DAE',
      line: '#6E0F22',
      patio: '#FFD9DF',
      shade: '#E87A8F',
      water: '#7A1030',
      ripple: '#C23A5C',
      green: '#D93A5B',
      leaf: '#9E1B36',
      field: '#FFB9C5',
      accent: '#FF6F87',
    },
    ['#A01B33', '#FF6F87', '#C92C4B', '#FFC2CC', '#7D1127', '#EF4C69'],
  ),
  night: make(
    'Night',
    {
      street: '#10152B',
      line: '#050817',
      patio: '#F9C74F',
      shade: '#080B1B',
      water: '#14509B',
      ripple: '#3F8FE0',
      green: '#167A5B',
      leaf: '#0C4A3A',
      field: '#22305C',
      accent: '#F9844A',
    },
    ['#2B3A78', '#F9C74F', '#4B2E83', '#1D2A5C', '#D9437A', '#3B5BC0'],
  ),
  ink: make(
    'Ink',
    {
      street: '#F6F2E8',
      line: '#15130F',
      patio: '#FFFFFF',
      shade: '#CFC8B8',
      water: '#15130F',
      ripple: '#F6F2E8',
      green: '#DDD6C6',
      leaf: '#15130F',
      field: '#F6F2E8',
      accent: '#D8341F',
    },
    ['#FFFFFF', '#15130F', '#D6CDB9', '#D8341F', '#B5AB96', '#4A453B'],
  ),
};
