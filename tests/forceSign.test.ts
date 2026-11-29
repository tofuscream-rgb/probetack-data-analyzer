import { describe, expect, it } from 'vitest';
import { parseSource } from '../src/parser/loader';
import { enc, loadSynthetic } from './helpers';

/** A probe tack file: Find Contact, a 1 s Wait, then a 2.5 mm pull; `s` = +1 usual sign, −1 reversed load cell. */
function tackText(s: number) {
  const head = 'Time, s\tPosition (z), mm\tPosition (x), mm\tPosition (y), mm\tFz, N';
  const G = 0.00980665;
  const run = () => [
    '<Find Contact>', 'Load Cell Axis:\tFz', 'Direction:\tPositive', 'Contact Criteria, N:\t0.0315', '<DATA>', head,
    ...[0, 1, 2, 3].map((i) => `${i / 100}\t${70 + i * 0.01}\t0\t0\t${(s * i * 0.01 * G).toExponential(6)}`), '<END DATA>',
    '<Wait>', 'Wait:\t00:00:01', '<DATA>', head, ...[0, 1, 2].map((i) => `${i / 100}\t70.03\t0\t0\t${(s * 2 * G).toExponential(6)}`), '<END DATA>',
    '<Move Relative>', 'Amplitude, mm:\t-2.5', 'Velocity, mm/s:\t10', '<DATA>', head,
    // pull: brief push, adhesion of 10 gf at 0.25 mm, then back to 0 (usual sign: adhesion negative)
    ...Array.from({ length: 30 }, (_, i) => {
      const f = i < 2 ? 1 : i < 10 ? -10 * Math.sin(((i - 2) / 8) * Math.PI) : 0;
      return `${i / 100}\t${(70.03 - i * 0.1).toFixed(3)}\t0\t0\t${(s * f * G).toExponential(6)}`;
    }), '<END DATA>',
  ];
  return ['<Mach-1 File>', '<INFO>', 'Load Cell Type:\tMultiple-axis', '<END INFO>', ...run(), ...run()].join('\r\n');
}

describe('load cells that report Fz with the opposite sign', () => {
  it('flips Fz for the analysis when Find Contact ends negative and the pulls go positive', async () => {
    const l = await parseSource({ path: 'ss/f0.75/1s.txt', bytes: enc(tackText(-1)) });
    expect(l.cycles).toHaveLength(2);
    expect(l.cycles.every((c) => c.forceInverted)).toBe(true);
    expect(Math.min(...l.cycles[0].force_gf)).toBeCloseTo(-10, 1); // adhesion now negative, like every other file
    expect(l.parsed.status).toBe('warning');
    expect(l.parsed.issues.some((i) => /opposite sign/.test(i.message))).toBe(true);
  });

  it('leaves files with the usual sign unchanged', async () => {
    const l = await parseSource({ path: 'glass/0.75/1s.txt', bytes: enc(tackText(1)) });
    expect(l.cycles.some((c) => c.forceInverted)).toBe(false);
    expect(Math.min(...l.cycles[0].force_gf)).toBeCloseTo(-10, 1);
    for (const f of await loadSynthetic()) expect(f.cycles.some((c) => c.forceInverted)).toBe(false);
  });
});
