import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowCounterClockwiseIcon,
  HeartIcon,
  CoinsIcon,
  SparkleIcon,
  SwordIcon,
  ShieldIcon,
  SkullIcon,
  StairsIcon,
  TrophyIcon,
  FlaskIcon,
  ScrollIcon,
  FireIcon,
  HourglassIcon,
  FootprintsIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './RoguelikeGame.css';

const MAP_WIDTH = 22;
const MAP_HEIGHT = 15;
const VISION_RADIUS = 5.4;

const TILE_FLOOR = '.';
const TILE_WALL = '#';
const ENTITY_PLAYER = '@';
const ENTITY_EXIT = 'X';

const STORAGE_KEY = 'fezcodex_roguelike_records_v1';
const MAX_LOG_ENTRIES = 32;

const DIRECTIONS = [
  { dx: 0, dy: -1 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
  { dx: 1, dy: 0 },
];

const WEAPON_RELICS = [
  { name: 'Iron Dagger', bonus: 1 },
  { name: 'Tempered Shortsword', bonus: 2 },
  { name: 'Warden Halberd', bonus: 2 },
  { name: 'Runed Claymore', bonus: 3 },
  { name: 'Sunforged Edge', bonus: 3 },
];

const ARMOR_RELICS = [
  { name: 'Studded Jerkin', bonus: 1 },
  { name: 'Bronze Buckler', bonus: 1 },
  { name: 'Scale Hauberk', bonus: 2 },
  { name: 'Oaken Tower Shield', bonus: 2 },
  { name: 'Aegis Mantle', bonus: 3 },
];

const DEFAULT_RECORDS = {
  bestScore: 0,
  deepestFloor: 1,
  bestGold: 0,
  runsPlayed: 0,
};

let entityCounter = 1;
const nextId = (prefix) => {
  entityCounter += 1;
  return `${prefix}-${entityCounter}`;
};

const randInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function loadRecords() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_RECORDS;
    const parsed = JSON.parse(raw);
    return {
      bestScore: Number(parsed.bestScore) || 0,
      deepestFloor: Math.max(1, Number(parsed.deepestFloor) || 1),
      bestGold: Number(parsed.bestGold) || 0,
      runsPlayed: Number(parsed.runsPlayed) || 0,
    };
  } catch {
    return DEFAULT_RECORDS;
  }
}

function saveRecords(records) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota or privacy-mode failures.
  }
}

function computeScore(floor, player) {
  return (
    (floor - 1) * 150 +
    player.gold * 2 +
    player.kills * 35 +
    (player.level - 1) * 60
  );
}

function computeVisibilityGrid(playerPos) {
  const grid = Array.from({ length: MAP_HEIGHT }, () =>
    Array(MAP_WIDTH).fill(false),
  );
  for (let y = 0; y < MAP_HEIGHT; y += 1) {
    for (let x = 0; x < MAP_WIDTH; x += 1) {
      const dist = Math.hypot(x - playerPos.x, y - playerPos.y);
      if (dist <= VISION_RADIUS) {
        grid[y][x] = true;
      }
    }
  }
  return grid;
}

function markExplored(prevExplored, playerPos) {
  const next = prevExplored.map((row) => row.slice());
  for (let y = 0; y < MAP_HEIGHT; y += 1) {
    for (let x = 0; x < MAP_WIDTH; x += 1) {
      if (Math.hypot(x - playerPos.x, y - playerPos.y) <= VISION_RADIUS) {
        next[y][x] = true;
      }
    }
  }
  return next;
}

function createEnemyForFloor(floor, pos, isBoss = false) {
  if (isBoss) {
    return {
      id: nextId('boss'),
      x: pos.x,
      y: pos.y,
      name: `Floor ${floor} Overseer`,
      glyph: 'B',
      tier: 'boss',
      hp: 18 + floor * 6,
      maxHp: 18 + floor * 6,
      atk: 4 + Math.floor(floor * 1.4),
      xp: 45 + floor * 12,
      gold: 30 + floor * 10,
    };
  }

  const roll = Math.random();
  if (floor >= 4 && roll > 0.65) {
    return {
      id: nextId('enemy'),
      x: pos.x,
      y: pos.y,
      name: 'Stone Warden',
      glyph: 'E',
      tier: 'warden',
      hp: 12 + floor * 3,
      maxHp: 12 + floor * 3,
      atk: 3 + Math.floor(floor * 1.25),
      xp: 30 + floor * 4,
      gold: randInt(16, 26) + floor * 2,
    };
  }
  if (floor >= 2 && roll > 0.42) {
    return {
      id: nextId('enemy'),
      x: pos.x,
      y: pos.y,
      name: 'Crypt Stalker',
      glyph: 'E',
      tier: 'stalker',
      hp: 8 + floor * 2,
      maxHp: 8 + floor * 2,
      atk: 3 + Math.floor(floor * 1.15),
      xp: 22 + floor * 3,
      gold: randInt(10, 18) + floor * 2,
    };
  }

  return {
    id: nextId('enemy'),
    x: pos.x,
    y: pos.y,
    name: 'Tunnel Goblin',
    glyph: 'E',
    tier: 'goblin',
    hp: 6 + floor * 2,
    maxHp: 6 + floor * 2,
    atk: 2 + Math.floor(floor * 0.9),
    xp: 15 + floor * 2,
    gold: randInt(6, 13) + floor,
  };
}

function generateFloorLayout(floor) {
  const map = Array.from({ length: MAP_HEIGHT }, () =>
    Array(MAP_WIDTH).fill(TILE_WALL),
  );
  const rooms = [];
  const targetRooms = randInt(6, 8);

  for (let attempt = 0; attempt < 42 && rooms.length < targetRooms; attempt += 1) {
    const w = randInt(3, 6);
    const h = randInt(3, 5);
    const x = randInt(1, MAP_WIDTH - w - 2);
    const y = randInt(1, MAP_HEIGHT - h - 2);

    const overlaps = rooms.some(
      (r) =>
        x <= r.x + r.w &&
        x + w >= r.x &&
        y <= r.y + r.h &&
        y + h >= r.y,
    );

    if (!overlaps || rooms.length < 3) {
      const room = {
        x,
        y,
        w,
        h,
        cx: Math.floor(x + w / 2),
        cy: Math.floor(y + h / 2),
      };
      rooms.push(room);
      for (let ry = y; ry < y + h; ry += 1) {
        for (let rx = x; rx < x + w; rx += 1) {
          map[ry][rx] = TILE_FLOOR;
        }
      }
    }
  }

  // Fallback central chamber if random placement somehow yielded < 2 rooms.
  if (rooms.length < 2) {
    const fallbackA = { x: 2, y: 2, w: 5, h: 4, cx: 4, cy: 4 };
    const fallbackB = { x: 14, y: 8, w: 5, h: 4, cx: 16, cy: 10 };
    rooms.push(fallbackA, fallbackB);
    [fallbackA, fallbackB].forEach((r) => {
      for (let ry = r.y; ry < r.y + r.h; ry += 1) {
        for (let rx = r.x; rx < r.x + r.w; rx += 1) {
          map[ry][rx] = TILE_FLOOR;
        }
      }
    });
  }

  // Connect rooms sequentially with L-shaped corridors so every chamber is reachable.
  for (let i = 1; i < rooms.length; i += 1) {
    const prev = rooms[i - 1];
    const curr = rooms[i];
    const horizFirst = Math.random() > 0.5;

    if (horizFirst) {
      for (let x = Math.min(prev.cx, curr.cx); x <= Math.max(prev.cx, curr.cx); x += 1) {
        map[prev.cy][x] = TILE_FLOOR;
      }
      for (let y = Math.min(prev.cy, curr.cy); y <= Math.max(prev.cy, curr.cy); y += 1) {
        map[y][curr.cx] = TILE_FLOOR;
      }
    } else {
      for (let y = Math.min(prev.cy, curr.cy); y <= Math.max(prev.cy, curr.cy); y += 1) {
        map[y][prev.cx] = TILE_FLOOR;
      }
      for (let x = Math.min(prev.cx, curr.cx); x <= Math.max(prev.cx, curr.cx); x += 1) {
        map[curr.cy][x] = TILE_FLOOR;
      }
    }
  }

  const floorTiles = [];
  for (let y = 1; y < MAP_HEIGHT - 1; y += 1) {
    for (let x = 1; x < MAP_WIDTH - 1; x += 1) {
      if (map[y][x] === TILE_FLOOR) {
        floorTiles.push({ x, y });
      }
    }
  }

  const playerStart = { x: rooms[0].cx, y: rooms[0].cy };

  // Put stairs in the room farthest from the player.
  let exitRoom = rooms[rooms.length - 1];
  let bestDist = -1;
  for (let i = 1; i < rooms.length; i += 1) {
    const d = manhattan(playerStart, { x: rooms[i].cx, y: rooms[i].cy });
    if (d > bestDist) {
      bestDist = d;
      exitRoom = rooms[i];
    }
  }
  const exit = { x: exitRoom.cx, y: exitRoom.cy };

  const occupied = new Set([
    `${playerStart.x},${playerStart.y}`,
    `${exit.x},${exit.y}`,
  ]);

  const pickFreeTile = (minDistFromPlayer = 0) => {
    const candidates = floorTiles.filter(
      (t) =>
        !occupied.has(`${t.x},${t.y}`) &&
        manhattan(t, playerStart) >= minDistFromPlayer,
    );
    if (!candidates.length) return null;
    const chosen = candidates[randInt(0, candidates.length - 1)];
    occupied.add(`${chosen.x},${chosen.y}`);
    return chosen;
  };

  // Enemies
  const enemies = [];
  const hasBoss = floor % 3 === 0;
  if (hasBoss) {
    const bossPos = pickFreeTile(5) || pickFreeTile(3);
    if (bossPos) {
      enemies.push(createEnemyForFloor(floor, bossPos, true));
    }
  }

  const enemyCount = Math.min(9, 3 + floor + Math.floor(floor / 3));
  for (let i = 0; i < enemyCount; i += 1) {
    const pos = pickFreeTile(4) || pickFreeTile(2);
    if (pos) {
      enemies.push(createEnemyForFloor(floor, pos, false));
    }
  }

  // Items: Gold, Potions, Gear Relic, and occasional Blink Scroll.
  const items = [];
  const goldCount = randInt(3, 5);
  for (let i = 0; i < goldCount; i += 1) {
    const pos = pickFreeTile(2);
    if (pos) {
      const amount = randInt(10, 22) + floor * 4;
      items.push({
        id: nextId('gold'),
        x: pos.x,
        y: pos.y,
        type: 'gold',
        glyph: '$',
        label: `${amount} Gold`,
        value: amount,
      });
    }
  }

  const potionCount = randInt(1, 2);
  for (let i = 0; i < potionCount; i += 1) {
    const pos = pickFreeTile(2);
    if (pos) {
      items.push({
        id: nextId('potion'),
        x: pos.x,
        y: pos.y,
        type: 'potion',
        glyph: '+',
        label: 'Health Potion',
        value: 1,
      });
    }
  }

  const gearPos = pickFreeTile(3);
  if (gearPos) {
    const roll = Math.random();
    if (roll < 0.45) {
      const relic =
        WEAPON_RELICS[Math.min(WEAPON_RELICS.length - 1, Math.floor((floor - 1) / 2) + randInt(0, 1))];
      items.push({
        id: nextId('gear'),
        x: gearPos.x,
        y: gearPos.y,
        type: 'gear',
        glyph: '*',
        stat: 'atk',
        label: relic.name,
        value: relic.bonus,
      });
    } else if (roll < 0.85) {
      const relic =
        ARMOR_RELICS[Math.min(ARMOR_RELICS.length - 1, Math.floor((floor - 1) / 2) + randInt(0, 1))];
      items.push({
        id: nextId('gear'),
        x: gearPos.x,
        y: gearPos.y,
        type: 'gear',
        glyph: '*',
        stat: 'def',
        label: relic.name,
        value: relic.bonus,
      });
    } else {
      items.push({
        id: nextId('gear'),
        x: gearPos.x,
        y: gearPos.y,
        type: 'gear',
        glyph: '*',
        stat: 'hp',
        label: 'Amber Vitality Charm',
        value: 5,
      });
    }
  }

  if (floor % 2 === 0 || Math.random() < 0.45) {
    const scrollPos = pickFreeTile(3);
    if (scrollPos) {
      items.push({
        id: nextId('scroll'),
        x: scrollPos.x,
        y: scrollPos.y,
        type: 'scroll',
        glyph: '?',
        label: 'Scroll of Blink',
        value: 1,
      });
    }
  }

  const emptyExplored = Array.from({ length: MAP_HEIGHT }, () =>
    Array(MAP_WIDTH).fill(false),
  );
  const explored = markExplored(emptyExplored, playerStart);

  return {
    map,
    explored,
    playerStart,
    exit,
    enemies,
    items,
  };
}

function createInitialRun() {
  const layout = generateFloorLayout(1);
  return {
    floor: 1,
    turn: 0,
    status: 'playing',
    map: layout.map,
    explored: layout.explored,
    player: {
      x: layout.playerStart.x,
      y: layout.playerStart.y,
      hp: 24,
      maxHp: 24,
      atk: 5,
      def: 1,
      level: 1,
      xp: 0,
      nextXp: 35,
      gold: 0,
      kills: 0,
      weapon: 'Rusty Shortsword',
      armor: 'Traveler Cloak',
      potions: 1,
      scrolls: 1,
    },
    exit: layout.exit,
    enemies: layout.enemies,
    items: layout.items,
    log: [
      {
        id: nextId('log'),
        turn: 0,
        tone: 'sage',
        text: 'Entered Floor 1. Find the stairs (X) and collect relics along the way.',
      },
    ],
    hitFlash: 0,
  };
}

function appendLog(logs, turn, tone, text) {
  return [{ id: nextId('log'), turn, tone, text }, ...logs].slice(
    0,
    MAX_LOG_ENTRIES,
  );
}

function applyLevelUps(player, logs, turn) {
  let updated = { ...player };
  let nextLogs = logs;

  while (updated.xp >= updated.nextXp) {
    updated.xp -= updated.nextXp;
    updated.level += 1;
    updated.nextXp = Math.round(updated.nextXp * 1.45);
    updated.maxHp += 5;
    updated.hp = Math.min(updated.maxHp, updated.hp + 8);
    updated.atk += 1;
    const gainedDef = updated.level % 2 === 0 ? 1 : 0;
    updated.def += gainedDef;

    nextLogs = appendLog(
      nextLogs,
      turn,
      'sage',
      `Level ${updated.level}! +5 Max HP, +1 ATK${gainedDef ? ', +1 DEF' : ''}.`,
    );
  }

  return { player: updated, logs: nextLogs };
}

function runEnemyPhase(state, player, enemies, logs, turn) {
  let nextPlayer = { ...player };
  let nextLogs = logs;
  let tookDamage = false;
  let status = state.status;

  const movedEnemies = enemies.map((e) => ({ ...e }));

  for (let i = 0; i < movedEnemies.length; i += 1) {
    if (status !== 'playing') break;
    const enemy = movedEnemies[i];
    const dist = manhattan(enemy, nextPlayer);

    if (dist === 1) {
      const rawDmg = enemy.atk + randInt(-1, 1) - nextPlayer.def;
      const dmg = Math.max(1, rawDmg);
      nextPlayer.hp = Math.max(0, nextPlayer.hp - dmg);
      tookDamage = true;
      nextLogs = appendLog(
        nextLogs,
        turn,
        'terra',
        `${enemy.name} strikes you for ${dmg} damage.`,
      );
      if (nextPlayer.hp <= 0) {
        status = 'lost';
        nextLogs = appendLog(
          nextLogs,
          turn,
          'terra',
          `You fell on Floor ${state.floor} to ${enemy.name}.`,
        );
      }
      continue;
    }

    const isOccupiedByEnemy = (x, y) =>
      movedEnemies.some((other, idx) => idx !== i && other.x === x && other.y === y);

    const canStep = (x, y) =>
      x >= 0 &&
      x < MAP_WIDTH &&
      y >= 0 &&
      y < MAP_HEIGHT &&
      state.map[y][x] !== TILE_WALL &&
      !(x === nextPlayer.x && y === nextPlayer.y) &&
      !isOccupiedByEnemy(x, y);

    if (dist <= 6) {
      const dx = Math.sign(nextPlayer.x - enemy.x);
      const dy = Math.sign(nextPlayer.y - enemy.y);
      const preferX = Math.abs(nextPlayer.x - enemy.x) >= Math.abs(nextPlayer.y - enemy.y);
      const candidates = preferX
        ? [
            { x: enemy.x + dx, y: enemy.y },
            { x: enemy.x, y: enemy.y + dy },
          ]
        : [
            { x: enemy.x, y: enemy.y + dy },
            { x: enemy.x + dx, y: enemy.y },
          ];

      for (const step of candidates) {
        if ((step.x !== enemy.x || step.y !== enemy.y) && canStep(step.x, step.y)) {
          enemy.x = step.x;
          enemy.y = step.y;
          break;
        }
      }
    } else if (Math.random() < 0.45) {
      const dir = DIRECTIONS[randInt(0, DIRECTIONS.length - 1)];
      const nx = enemy.x + dir.dx;
      const ny = enemy.y + dir.dy;
      if (canStep(nx, ny)) {
        enemy.x = nx;
        enemy.y = ny;
      }
    }
  }

  return {
    player: nextPlayer,
    enemies: movedEnemies,
    logs: nextLogs,
    status,
    tookDamage,
  };
}

function stepTurn(prev, action) {
  if (prev.status !== 'playing') return prev;

  const nextTurn = prev.turn + 1;
  let player = { ...prev.player };
  let enemies = prev.enemies.map((e) => ({ ...e }));
  let items = prev.items.slice();
  let logs = prev.log;
  let explored = prev.explored;

  if (action.type === 'potion') {
    if (player.potions <= 0 || player.hp >= player.maxHp) return prev;
    const heal = Math.max(Math.round(player.maxHp * 0.42), 8 + prev.floor * 2);
    const actualHeal = Math.min(player.maxHp - player.hp, heal);
    player.potions -= 1;
    player.hp += actualHeal;
    logs = appendLog(
      logs,
      nextTurn,
      'sage',
      `Drank a Health Potion and restored +${actualHeal} HP.`,
    );
  } else if (action.type === 'scroll') {
    if (player.scrolls <= 0) return prev;
    const safeTiles = [];
    for (let y = 1; y < MAP_HEIGHT - 1; y += 1) {
      for (let x = 1; x < MAP_WIDTH - 1; x += 1) {
        if (prev.map[y][x] !== TILE_FLOOR) continue;
        if (x === player.x && y === player.y) continue;
        if (x === prev.exit.x && y === prev.exit.y) continue;
        if (enemies.some((e) => e.x === x && e.y === y)) continue;
        const nearestEnemy = enemies.reduce(
          (minD, e) => Math.min(minD, manhattan(e, { x, y })),
          Infinity,
        );
        if (nearestEnemy >= 3) safeTiles.push({ x, y });
      }
    }
    if (!safeTiles.length) return prev;
    const dest = safeTiles[randInt(0, safeTiles.length - 1)];
    player.scrolls -= 1;
    player.x = dest.x;
    player.y = dest.y;
    explored = markExplored(explored, player);
    logs = appendLog(
      logs,
      nextTurn,
      'brass',
      'Read Scroll of Blink and slipped away to a quiet chamber.',
    );
  } else if (action.type === 'wait') {
    logs = appendLog(logs, nextTurn, 'neutral', 'You hold your stance and listen.');
  } else if (action.type === 'move') {
    const nx = player.x + action.dx;
    const ny = player.y + action.dy;

    if (
      nx < 0 ||
      nx >= MAP_WIDTH ||
      ny < 0 ||
      ny >= MAP_HEIGHT ||
      prev.map[ny][nx] === TILE_WALL
    ) {
      return prev;
    }

    // Bump-to-attack an enemy if one occupies the target tile.
    const enemyIdx = enemies.findIndex((e) => e.x === nx && e.y === ny);
    if (enemyIdx !== -1) {
      const target = { ...enemies[enemyIdx] };
      const isCrit = Math.random() < 0.16;
      const dmg = Math.max(
        1,
        player.atk + randInt(-1, 1) + (isCrit ? Math.max(2, Math.floor(player.atk * 0.5)) : 0),
      );
      target.hp -= dmg;

      if (target.hp <= 0) {
        enemies.splice(enemyIdx, 1);
        player.kills += 1;
        player.xp += target.xp;
        player.gold += target.gold;
        logs = appendLog(
          logs,
          nextTurn,
          'brass',
          `${isCrit ? 'Critical hit! ' : ''}Defeated ${target.name} (+${target.gold}g, +${target.xp} XP).`,
        );
        const leveled = applyLevelUps(player, logs, nextTurn);
        player = leveled.player;
        logs = leveled.logs;
      } else {
        enemies[enemyIdx] = target;
        logs = appendLog(
          logs,
          nextTurn,
          'neutral',
          `${isCrit ? 'Critical! ' : ''}Hit ${target.name} for ${dmg} (${target.hp}/${target.maxHp} HP).`,
        );
      }
    } else {
      // Move into the tile.
      player.x = nx;
      player.y = ny;
      explored = markExplored(explored, player);

      // Check stairs descent.
      if (nx === prev.exit.x && ny === prev.exit.y) {
        const nextFloor = prev.floor + 1;
        const floorGold = 15 + prev.floor * 10;
        const floorXp = 22 + prev.floor * 5;
        const breatherHeal = Math.min(player.maxHp - player.hp, 4);

        player.gold += floorGold;
        player.xp += floorXp;
        player.hp += breatherHeal;

        let descentLogs = appendLog(
          logs,
          nextTurn,
          'sage',
          `Descended to Floor ${nextFloor} (+${floorGold}g, +${floorXp} XP${breatherHeal ? `, +${breatherHeal} HP` : ''}).`,
        );
        const leveled = applyLevelUps(player, descentLogs, nextTurn);
        player = leveled.player;
        descentLogs = leveled.logs;

        const nextLayout = generateFloorLayout(nextFloor);
        player.x = nextLayout.playerStart.x;
        player.y = nextLayout.playerStart.y;

        if (nextFloor % 3 === 0) {
          descentLogs = appendLog(
            descentLogs,
            nextTurn,
            'brass',
            `A Floor ${nextFloor} Overseer prowls this depth.`,
          );
        }

        return {
          ...prev,
          floor: nextFloor,
          turn: nextTurn,
          map: nextLayout.map,
          explored: nextLayout.explored,
          player,
          exit: nextLayout.exit,
          enemies: nextLayout.enemies,
          items: nextLayout.items,
          log: descentLogs,
          hitFlash: 0,
        };
      }

      // Check item pickup.
      const itemIdx = items.findIndex((item) => item.x === nx && item.y === ny);
      if (itemIdx !== -1) {
        const item = items[itemIdx];
        items.splice(itemIdx, 1);
        if (item.type === 'gold') {
          player.gold += item.value;
          logs = appendLog(
            logs,
            nextTurn,
            'brass',
            `Pocketed ${item.value} gold coins.`,
          );
        } else if (item.type === 'potion') {
          player.potions += 1;
          logs = appendLog(
            logs,
            nextTurn,
            'sage',
            'Picked up a Health Potion.',
          );
        } else if (item.type === 'scroll') {
          player.scrolls += 1;
          logs = appendLog(
            logs,
            nextTurn,
            'brass',
            'Found a Scroll of Blink.',
          );
        } else if (item.type === 'gear') {
          if (item.stat === 'atk') {
            player.atk += item.value;
            player.weapon = item.label;
            logs = appendLog(
              logs,
              nextTurn,
              'sage',
              `Equipped ${item.label} (+${item.value} ATK).`,
            );
          } else if (item.stat === 'def') {
            player.def += item.value;
            player.armor = item.label;
            logs = appendLog(
              logs,
              nextTurn,
              'sage',
              `Equipped ${item.label} (+${item.value} DEF).`,
            );
          } else {
            player.maxHp += item.value;
            player.hp = Math.min(player.maxHp, player.hp + item.value);
            logs = appendLog(
              logs,
              nextTurn,
              'sage',
              `Found ${item.label} (+${item.value} Max HP).`,
            );
          }
        }
      }
    }
  }

  // Enemy turn
  const afterEnemies = runEnemyPhase(prev, player, enemies, logs, nextTurn);

  return {
    ...prev,
    turn: nextTurn,
    status: afterEnemies.status,
    explored,
    player: afterEnemies.player,
    enemies: afterEnemies.enemies,
    items,
    log: afterEnemies.logs,
    hitFlash: afterEnemies.tookDamage ? prev.hitFlash + 1 : 0,
  };
}

function RoguelikeGamePage() {
  const [run, setRun] = useState(() => createInitialRun());
  const [records, setRecords] = useState(() => loadRecords());
  const [torchlight, setTorchlight] = useState(true);
  const [isHitVisual, setIsHitVisual] = useState(false);

  const score = useMemo(
    () => computeScore(run.floor, run.player),
    [run.floor, run.player],
  );

  // Persist high score / deepest floor / best gold in localStorage.
  useEffect(() => {
    setRecords((prev) => {
      const nextBestScore = Math.max(prev.bestScore, score);
      const nextDeepest = Math.max(prev.deepestFloor, run.floor);
      const nextBestGold = Math.max(prev.bestGold, run.player.gold);
      const nextRuns = prev.runsPlayed === 0 ? 1 : prev.runsPlayed;

      if (
        nextBestScore === prev.bestScore &&
        nextDeepest === prev.deepestFloor &&
        nextBestGold === prev.bestGold &&
        nextRuns === prev.runsPlayed
      ) {
        return prev;
      }

      const updated = {
        bestScore: nextBestScore,
        deepestFloor: nextDeepest,
        bestGold: nextBestGold,
        runsPlayed: nextRuns,
      };
      saveRecords(updated);
      return updated;
    });
  }, [score, run.floor, run.player.gold]);

  // Brief viewport border pulse on taking damage.
  useEffect(() => {
    if (!run.hitFlash) return undefined;
    setIsHitVisual(true);
    const id = window.setTimeout(() => setIsHitVisual(false), 220);
    return () => window.clearTimeout(id);
  }, [run.hitFlash]);

  const dispatchAction = useCallback((action) => {
    setRun((prev) => stepTurn(prev, action));
  }, []);

  const handleNewRun = useCallback(() => {
    setRun(createInitialRun());
    setRecords((prev) => {
      const updated = { ...prev, runsPlayed: prev.runsPlayed + 1 };
      saveRecords(updated);
      return updated;
    });
  }, []);

  const handleResetRecords = useCallback(() => {
    const fresh = {
      bestScore: score,
      deepestFloor: run.floor,
      bestGold: run.player.gold,
      runsPlayed: 1,
    };
    setRecords(fresh);
    saveRecords(fresh);
  }, [score, run.floor, run.player.gold]);

  // Keyboard controls: WASD, Arrow keys, Space/Period to wait, Q/1 potion, E/2 scroll, R on Game Over.
  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = (event.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        event.target.isContentEditable
      ) {
        return;
      }

      if (run.status === 'lost') {
        if (event.key === 'r' || event.key === 'R' || event.key === 'Enter') {
          event.preventDefault();
          handleNewRun();
        }
        return;
      }

      switch (event.key) {
        case 'w':
        case 'W':
        case 'ArrowUp':
          event.preventDefault();
          dispatchAction({ type: 'move', dx: 0, dy: -1 });
          break;
        case 's':
        case 'S':
        case 'ArrowDown':
          event.preventDefault();
          dispatchAction({ type: 'move', dx: 0, dy: 1 });
          break;
        case 'a':
        case 'A':
        case 'ArrowLeft':
          event.preventDefault();
          dispatchAction({ type: 'move', dx: -1, dy: 0 });
          break;
        case 'd':
        case 'D':
        case 'ArrowRight':
          event.preventDefault();
          dispatchAction({ type: 'move', dx: 1, dy: 0 });
          break;
        case ' ':
        case '.':
          if (tag === 'button' || tag === 'a') return;
          event.preventDefault();
          dispatchAction({ type: 'wait' });
          break;
        case 'q':
        case 'Q':
        case '1':
          event.preventDefault();
          dispatchAction({ type: 'potion' });
          break;
        case 'e':
        case 'E':
        case '2':
          event.preventDefault();
          dispatchAction({ type: 'scroll' });
          break;
        case 'R':
          if (event.shiftKey) {
            event.preventDefault();
            handleNewRun();
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatchAction, handleNewRun, run.status]);

  const visibleGrid = useMemo(
    () => computeVisibilityGrid(run.player),
    [run.player],
  );

  const enemyLookup = useMemo(() => {
    const map = new Map();
    run.enemies.forEach((e) => map.set(`${e.x},${e.y}`, e));
    return map;
  }, [run.enemies]);

  const itemLookup = useMemo(() => {
    const map = new Map();
    run.items.forEach((it) => map.set(`${it.x},${it.y}`, it));
    return map;
  }, [run.items]);

  const hpRatio = run.player.maxHp ? run.player.hp / run.player.maxHp : 0;
  const hpTone = hpRatio > 0.5 ? 'sage' : hpRatio > 0.25 ? 'brass' : 'terra';
  const xpPct = Math.min(100, Math.round((run.player.xp / run.player.nextXp) * 100));
  const hasBossAlive = run.enemies.some((e) => e.tier === 'boss');
  const isPlaying = run.status === 'playing';
  const canDrinkPotion =
    isPlaying && run.player.potions > 0 && run.player.hp < run.player.maxHp;
  const canUseScroll = isPlaying && run.player.scrolls > 0;

  const handleTileClick = (x, y) => {
    if (!isPlaying) return;
    const dx = x - run.player.x;
    const dy = y - run.player.y;
    if (dx === 0 && dy === 0) {
      dispatchAction({ type: 'wait' });
    } else if (Math.abs(dx) + Math.abs(dy) === 1) {
      dispatchAction({ type: 'move', dx, dy });
    }
  };

  return (
    <StudioSurface>
      <Seo
        title="Roguelike Adventure | Fezcodex"
        description="Explore procedurally connected stone dungeons, battle foes, gather gold and relics, and track your deepest floor in this turn-based roguelike."
        keywords={[
          'roguelike',
          'dungeon crawler',
          'game',
          'procedural',
          'fezcodex',
        ]}
      />
      <div className="std-page sapp rl-app">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div className="rl-head-title">
            <p className="std-eyebrow">GAMES · DUNGEON CRAWLER</p>
            <h1 className="std-title">Roguelike adventure</h1>
            <p className="std-intro">
              Step through connected stone chambers, bump enemies to fight,
              gather gold and relics, and descend the stairs to see how far a
              single run can reach.
            </p>
          </div>
          <div className="sapp-head-actions">
            <div className="rl-head-meta">
              <span className="sapp-chip sapp-chip-brass">
                <TrophyIcon weight="bold" aria-hidden="true" /> Best{' '}
                {records.bestScore.toLocaleString()}
              </span>
              <span className="sapp-chip sapp-chip-sage">
                <StairsIcon weight="bold" aria-hidden="true" /> Deepest B
                {records.deepestFloor}
              </span>
            </div>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleNewRun}
            >
              <ArrowCounterClockwiseIcon weight="bold" aria-hidden="true" /> New
              run
            </button>
          </div>
        </header>

        {/* Top HUD Strip */}
        <section className="rl-hud-grid" aria-label="Run status">
          <div className="rl-hud-card">
            <div className="rl-hud-top">
              <span className="rl-hud-label">
                <HeartIcon weight="fill" aria-hidden="true" /> Vitality
              </span>
              <span className={`sapp-chip sapp-chip-${hpTone}`}>
                ATK {run.player.atk} · DEF {run.player.def}
              </span>
            </div>
            <p className="rl-hud-value">
              {run.player.hp} / {run.player.maxHp}
            </p>
            <div className="rl-meter" aria-hidden="true">
              <div
                className={`rl-meter-fill is-${hpTone}`}
                style={{ width: `${Math.round(hpRatio * 100)}%` }}
              />
            </div>
          </div>

          <div className="rl-hud-card">
            <div className="rl-hud-top">
              <span className="rl-hud-label">
                <StairsIcon weight="bold" aria-hidden="true" /> Depth
              </span>
              <span className="sapp-chip sapp-chip-neutral">
                Turn {run.turn}
              </span>
            </div>
            <p className="rl-hud-value">Floor {run.floor}</p>
            <div className="rl-hud-sub">
              <span>
                {run.enemies.length}{' '}
                {run.enemies.length === 1 ? 'foe' : 'foes'} left
              </span>
              <span>Best B{records.deepestFloor}</span>
            </div>
          </div>

          <div className="rl-hud-card">
            <div className="rl-hud-top">
              <span className="rl-hud-label">
                <SparkleIcon weight="fill" aria-hidden="true" /> Experience
              </span>
              <span className="sapp-chip sapp-chip-sage">
                {run.player.kills} slain
              </span>
            </div>
            <p className="rl-hud-value">Level {run.player.level}</p>
            <div className="rl-meter" aria-hidden="true">
              <div
                className="rl-meter-fill is-sage"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          <div className="rl-hud-card">
            <div className="rl-hud-top">
              <span className="rl-hud-label">
                <CoinsIcon weight="fill" aria-hidden="true" /> Gold &amp; Score
              </span>
              <span className="sapp-chip sapp-chip-brass">
                {run.player.gold} g
              </span>
            </div>
            <p className="rl-hud-value">{score.toLocaleString()}</p>
            <div className="rl-hud-sub">
              <span>Run score</span>
              <span>Best {records.bestScore.toLocaleString()}</span>
            </div>
          </div>
        </section>

        {/* Main Stage + Sidebar */}
        <div className="rl-workspace">
          <section
            className="sapp-stage std-flow rl-stage"
            aria-labelledby="rl-dungeon-title"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="rl-dungeon-title" className="sapp-sr">
              Dungeon viewport
            </h2>

            <div className="rl-stage-bar">
              <div className="rl-stage-pills">
                <span className="rl-status-pill">
                  <FootprintsIcon weight="bold" aria-hidden="true" /> Chamber B
                  {run.floor}
                </span>
                {hasBossAlive && (
                  <span className="rl-status-pill is-boss">
                    <SkullIcon weight="bold" aria-hidden="true" /> Overseer
                    lurking
                  </span>
                )}
                {!isPlaying && (
                  <span className="rl-status-pill is-danger">
                    <SkullIcon weight="bold" aria-hidden="true" /> Run ended
                  </span>
                )}
              </div>

              <button
                type="button"
                className="rl-torch-btn"
                aria-pressed={torchlight}
                onClick={() => setTorchlight((v) => !v)}
              >
                <FireIcon weight="bold" aria-hidden="true" />
                Torchlight: {torchlight ? 'On' : 'Full map'}
              </button>
            </div>

            <div
              className={`rl-viewport-wrap${isHitVisual ? ' is-hit' : ''}`}
            >
              <div
                className="rl-grid"
                role="grid"
                aria-label={`Dungeon floor ${run.floor}`}
                style={{
                  gridTemplateColumns: `repeat(${MAP_WIDTH}, minmax(0, 1fr))`,
                }}
              >
                {run.map.map((row, y) =>
                  row.map((tile, x) => {
                    const isVisible = !torchlight || visibleGrid[y][x];
                    const isExplored = !torchlight || run.explored[y][x];
                    const isPlayer = run.player.x === x && run.player.y === y;
                    const isAdjacent =
                      isPlaying &&
                      Math.abs(x - run.player.x) + Math.abs(y - run.player.y) <=
                        1;

                    let content = '';
                    let tileClass = 'rl-tile';
                    let title = '';
                    let enemyHere = null;

                    if (!isExplored) {
                      tileClass += ' is-unseen';
                    } else if (isPlayer) {
                      content = ENTITY_PLAYER;
                      tileClass += ' is-player';
                      title = `You (${run.player.hp}/${run.player.maxHp} HP) — click to wait`;
                    } else {
                      const enemy = isVisible
                        ? enemyLookup.get(`${x},${y}`)
                        : null;
                      const item = isVisible
                        ? itemLookup.get(`${x},${y}`)
                        : null;

                      if (enemy) {
                        enemyHere = enemy;
                        content = enemy.glyph;
                        tileClass += ` is-enemy-${enemy.tier}`;
                        title = `${enemy.name} (${enemy.hp}/${enemy.maxHp} HP, ${enemy.atk} ATK)`;
                      } else if (run.exit.x === x && run.exit.y === y) {
                        content = ENTITY_EXIT;
                        tileClass += isVisible ? ' is-exit' : ' is-exit is-dim';
                        title = `Stairs to Floor ${run.floor + 1}`;
                      } else if (item) {
                        content = item.glyph;
                        tileClass += ` is-item-${item.type}`;
                        title = item.label;
                      } else if (tile === TILE_WALL) {
                        content = TILE_WALL;
                        tileClass += isVisible ? ' is-wall' : ' is-wall is-dim';
                      } else {
                        content = TILE_FLOOR;
                        tileClass += isVisible
                          ? ' is-floor'
                          : ' is-floor is-dim';
                      }
                    }

                    if (isAdjacent && tile !== TILE_WALL) {
                      tileClass += ' is-clickable';
                    }

                    return (
                      <div
                        key={`${x}-${y}`}
                        role="gridcell"
                        className={tileClass}
                        title={title || undefined}
                        onClick={() => handleTileClick(x, y)}
                      >
                        {content}
                        {enemyHere && enemyHere.hp < enemyHere.maxHp && (
                          <span className="rl-enemy-hp" aria-hidden="true">
                            <span
                              style={{
                                width: `${Math.max(
                                  10,
                                  Math.round(
                                    (enemyHere.hp / enemyHere.maxHp) * 100,
                                  ),
                                )}%`,
                              }}
                            />
                          </span>
                        )}
                      </div>
                    );
                  }),
                )}
              </div>

              {!isPlaying && (
                <div className="rl-overlay" role="dialog" aria-modal="false">
                  <div className="rl-overlay-card">
                    <div className="rl-overlay-icon" aria-hidden="true">
                      <SkullIcon size={26} weight="bold" />
                    </div>
                    <h3>Expedition fallen</h3>
                    <p>
                      You reached Floor {run.floor} after {run.turn} turns and
                      defeated {run.player.kills}{' '}
                      {run.player.kills === 1 ? 'foe' : 'foes'}.
                    </p>
                    {(score >= records.bestScore && score > 0) ||
                    (run.floor >= records.deepestFloor && run.floor > 1) ? (
                      <div className="rl-record-badges">
                        {score >= records.bestScore && score > 0 && (
                          <span className="sapp-chip sapp-chip-brass">
                            <TrophyIcon weight="bold" aria-hidden="true" /> High
                            score
                          </span>
                        )}
                        {run.floor >= records.deepestFloor && run.floor > 1 && (
                          <span className="sapp-chip sapp-chip-sage">
                            <StairsIcon weight="bold" aria-hidden="true" />{' '}
                            Deepest floor
                          </span>
                        )}
                      </div>
                    ) : null}
                    <dl className="rl-overlay-stats">
                      <div>
                        <dt>Floor</dt>
                        <dd>B{run.floor}</dd>
                      </div>
                      <div>
                        <dt>Gold</dt>
                        <dd>{run.player.gold}</dd>
                      </div>
                      <div>
                        <dt>Score</dt>
                        <dd>{score.toLocaleString()}</dd>
                      </div>
                    </dl>
                    <button
                      type="button"
                      className="sapp-btn-main"
                      onClick={handleNewRun}
                    >
                      <ArrowCounterClockwiseIcon
                        weight="bold"
                        aria-hidden="true"
                      />{' '}
                      Start new run
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="sapp-glass rl-legend" aria-label="Map legend">
              <span className="rl-legend-item">
                <span className="rl-swatch rl-swatch-player">@</span> You
              </span>
              <span className="rl-legend-item">
                <span className="rl-swatch rl-swatch-enemy">E</span> Enemy
              </span>
              <span className="rl-legend-item">
                <span className="rl-swatch rl-swatch-boss">B</span> Boss
              </span>
              <span className="rl-legend-item">
                <span className="rl-swatch rl-swatch-exit">X</span> Stairs
              </span>
              <span className="rl-legend-item">
                <span className="rl-swatch rl-swatch-gold">$</span> Gold
              </span>
              <span className="rl-legend-item">
                <span className="rl-swatch rl-swatch-potion">+</span> Potion
              </span>
              <span className="rl-legend-item">
                <span className="rl-swatch rl-swatch-gear">*</span> Relic
              </span>
              <span className="rl-legend-item">
                <span className="rl-swatch rl-swatch-scroll">?</span> Scroll
              </span>
            </div>
          </section>

          <aside className="sapp-stack" aria-label="Controls and inventory">
            {/* D-Pad & Quick Actions */}
            <section className="sapp-card" aria-labelledby="rl-controls-title">
              <div className="sapp-card-head">
                <h2 id="rl-controls-title">Controls</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  WASD · Arrows · Tap tile
                </span>
              </div>

              <div className="rl-controls-body">
                <div className="rl-dpad" role="group" aria-label="Movement pad">
                  <button
                    type="button"
                    className="rl-dpad-btn rl-dpad-up"
                    disabled={!isPlaying}
                    onClick={() => dispatchAction({ type: 'move', dx: 0, dy: -1 })}
                    aria-label="Move up"
                  >
                    <ArrowUpIcon size={18} weight="bold" aria-hidden="true" />
                    <span>W</span>
                  </button>
                  <button
                    type="button"
                    className="rl-dpad-btn rl-dpad-left"
                    disabled={!isPlaying}
                    onClick={() => dispatchAction({ type: 'move', dx: -1, dy: 0 })}
                    aria-label="Move left"
                  >
                    <ArrowLeftIcon size={18} weight="bold" aria-hidden="true" />
                    <span>A</span>
                  </button>
                  <button
                    type="button"
                    className="rl-dpad-btn rl-dpad-wait rl-dpad-center"
                    disabled={!isPlaying}
                    onClick={() => dispatchAction({ type: 'wait' })}
                    aria-label="Wait one turn"
                    title="Wait one turn (Space)"
                  >
                    <HourglassIcon size={18} weight="bold" aria-hidden="true" />
                    <span>Wait</span>
                  </button>
                  <button
                    type="button"
                    className="rl-dpad-btn rl-dpad-right"
                    disabled={!isPlaying}
                    onClick={() => dispatchAction({ type: 'move', dx: 1, dy: 0 })}
                    aria-label="Move right"
                  >
                    <ArrowRightIcon size={18} weight="bold" aria-hidden="true" />
                    <span>D</span>
                  </button>
                  <button
                    type="button"
                    className="rl-dpad-btn rl-dpad-down"
                    disabled={!isPlaying}
                    onClick={() => dispatchAction({ type: 'move', dx: 0, dy: 1 })}
                    aria-label="Move down"
                  >
                    <ArrowDownIcon size={18} weight="bold" aria-hidden="true" />
                    <span>S</span>
                  </button>
                </div>

                <div className="rl-quick-actions">
                  <button
                    type="button"
                    className="rl-action-btn"
                    disabled={!canDrinkPotion}
                    onClick={() => dispatchAction({ type: 'potion' })}
                  >
                    <span className="rl-action-left">
                      <FlaskIcon size={17} weight="bold" aria-hidden="true" />
                      Drink potion
                    </span>
                    <span className="rl-action-meta">
                      <span className="sapp-chip sapp-chip-terra">
                        ×{run.player.potions}
                      </span>
                      <kbd className="sapp-kbd">Q</kbd>
                    </span>
                  </button>

                  <button
                    type="button"
                    className="rl-action-btn"
                    disabled={!canUseScroll}
                    onClick={() => dispatchAction({ type: 'scroll' })}
                  >
                    <span className="rl-action-left">
                      <ScrollIcon size={17} weight="bold" aria-hidden="true" />
                      Blink scroll
                    </span>
                    <span className="rl-action-meta">
                      <span className="sapp-chip sapp-chip-brass">
                        ×{run.player.scrolls}
                      </span>
                      <kbd className="sapp-kbd">E</kbd>
                    </span>
                  </button>

                  <button
                    type="button"
                    className="rl-action-btn"
                    onClick={handleNewRun}
                  >
                    <span className="rl-action-left">
                      <ArrowCounterClockwiseIcon
                        size={17}
                        weight="bold"
                        aria-hidden="true"
                      />
                      Instant new run
                    </span>
                    <kbd className="sapp-kbd">
                      {isPlaying ? '⇧R' : 'R'}
                    </kbd>
                  </button>
                </div>
              </div>

              <div className="rl-kbd-row">
                <span>
                  <kbd className="sapp-kbd">Space</kbd> Wait
                </span>
                <span>
                  <kbd className="sapp-kbd">Q</kbd> Heal
                </span>
                <span>
                  <kbd className="sapp-kbd">E</kbd> Blink
                </span>
                <span>Bump enemies to attack</span>
              </div>
            </section>

            {/* Inventory & Equipment */}
            <section className="sapp-card" aria-labelledby="rl-satchel-title">
              <div className="sapp-card-head">
                <h2 id="rl-satchel-title">Satchel &amp; gear</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  XP {run.player.xp}/{run.player.nextXp}
                </span>
              </div>
              <div className="rl-gear-grid">
                <div className="rl-gear-slot">
                  <span>
                    <SwordIcon size={14} weight="bold" aria-hidden="true" />{' '}
                    Weapon
                  </span>
                  <strong>{run.player.weapon}</strong>
                </div>
                <div className="rl-gear-slot">
                  <span>
                    <ShieldIcon size={14} weight="bold" aria-hidden="true" />{' '}
                    Armor
                  </span>
                  <strong>{run.player.armor}</strong>
                </div>
              </div>
            </section>

            {/* Adventure Log */}
            <section className="sapp-card" aria-labelledby="rl-log-title">
              <div className="sapp-card-head">
                <h2 id="rl-log-title">Adventure log</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  {run.log.length} events
                </span>
              </div>
              <ul className="rl-log-list" aria-live="polite">
                {run.log.map((entry) => (
                  <li
                    key={entry.id}
                    className={`rl-log-item tone-${entry.tone}`}
                  >
                    <span className="rl-log-turn">T{entry.turn}</span>
                    <span>{entry.text}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Persistent Records */}
            <section className="sapp-card" aria-labelledby="rl-records-title">
              <div className="rl-records-head">
                <h2 id="rl-records-title">Local records</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleResetRecords}
                >
                  Reset
                </button>
              </div>
              <dl className="sapp-stats">
                <div>
                  <dt>High score</dt>
                  <dd>{records.bestScore.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Deepest floor</dt>
                  <dd>B{records.deepestFloor}</dd>
                </div>
                <div>
                  <dt>Best gold</dt>
                  <dd>{records.bestGold}</dd>
                </div>
                <div>
                  <dt>Runs</dt>
                  <dd>{records.runsPlayed}</dd>
                </div>
              </dl>
            </section>
          </aside>
        </div>
      </div>
    </StudioSurface>
  );
}

export default RoguelikeGamePage;
