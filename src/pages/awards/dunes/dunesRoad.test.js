// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  buildRoad,
  coverSize,
  layOut,
  placeAt,
  restOf,
  rollWheel,
} from './dunesRoad';

const category = (count) => ({ items: Array.from({ length: count }) });

describe('buildRoad', () => {
  const road = buildRoad([category(3), category(1)]);

  it('keeps every winner until after its nominees', () => {
    expect(road.stops.map(({ type, k = '' }) => `${type}${k}`)).toEqual([
      'open',
      'nominee1',
      'nominee2',
      'win0',
      'win0',
      'end',
    ]);
  });

  it('lands on the stop it was asked for', () => {
    road.stops.forEach((stop, i) => {
      expect(placeAt(road, restOf(stop))).toEqual({ i, turn: 0 });
    });
    expect(placeAt(road, 0).i).toBe(0);
    expect(placeAt(road, road.length + 5)).toEqual({ i: 5, turn: 0 });
  });

  it('does not grow without end when a category has many nominees', () => {
    const long = (count) => buildRoad([category(count)]).length;
    expect(long(40) - long(17)).toBeLessThan(0.5);
    expect(long(4)).toBeLessThan(long(17));
  });
});

describe('layOut', () => {
  it('leaves room between all covers, with the winner last', () => {
    const { places, end } = layOut([category(17), category(2), category(5)]);
    const walk = places.flatMap(([winner, ...others]) => [...others, winner]);
    expect(walk).toHaveLength(24);
    walk.slice(1).forEach((spot, i) => {
      expect(walk[i].z - spot.z).toBeGreaterThanOrEqual(25);
    });
    expect(end).toBeLessThan(walk.at(-1).z - 100);
  });
});

describe('rollWheel', () => {
  const steps = (events) => {
    let roll = null;
    return events.reduce((sum, [now, delta]) => {
      roll = rollWheel(roll, delta, now);
      return sum + roll.step;
    }, 0);
  };

  it('takes one step for one notch of a mouse wheel, either way', () => {
    expect(steps([[0, 100]])).toBe(1);
    expect(steps([[0, -120]])).toBe(-1);
    expect(
      steps([
        [0, 100],
        [500, 100],
        [1000, -100],
      ]),
    ).toBe(1);
  });

  it('keeps going while the wheel keeps turning, but not faster', () => {
    const notches = Array.from({ length: 11 }, (_, i) => [i * 100, 100]);
    expect(steps(notches)).toBe(3);
  });

  it('counts a trackpad swipe and its long tail once', () => {
    const swipe = [4, 18, 60, 140, 120, 96, 70, 52, 38, 26, 17, 10, 6, 3, 2, 1];
    expect(steps(swipe.map((delta, i) => [i * 60, delta]))).toBe(1);
  });
});

it('never stretches a cover', () => {
  for (const ratio of [0.66, 1, 1.78]) {
    const [width, height] = coverSize(ratio, 5);
    expect(width / height).toBeCloseTo(ratio, 6);
    expect(height).toBeLessThanOrEqual(5);
  }
});
