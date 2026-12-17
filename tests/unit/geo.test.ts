import { describe, expect, it } from 'vitest';
import { ORIGIN, compass, formatIST, istParts, istToDate, sunPosition, sunVector, toLatLon, toLocal } from '@/campus/geo.js';

describe('campus geographic frame', () => {
  it('puts the Main Block pin at the origin and round-trips coordinates', () => {
    expect(toLocal(ORIGIN.lat, ORIGIN.lon)).toEqual([0, -0]);
    const [x, z] = toLocal(11.418912, 78.159431);          // a point checked on the map: ~194 m east, ~147 m south
    expect(x).toBeCloseTo(194.4, 0); expect(z).toBeCloseTo(146.9, 0);
    const [lat, lon] = toLatLon(x, z);
    expect(lat).toBeCloseTo(11.418912, 7); expect(lon).toBeCloseTo(78.159431, 7);
  });
  it('maps compass directions onto scene axes (x east, z south)', () => {
    const e = sunVector(90, 0), s = sunVector(180, 0), up = sunVector(0, 90);
    expect(e[0]).toBeCloseTo(1); expect(e[2]).toBeCloseTo(0);
    expect(s[0]).toBeCloseTo(0); expect(s[2]).toBeCloseTo(1);
    expect(up[1]).toBeCloseTo(1);
    expect(compass(0)).toBe('N'); expect(compass(128)).toBe('SE'); expect(compass(275)).toBe('W');
  });
});

describe('IST helpers', () => {
  it('converts between IST wall-clock time and instants', () => {
    const d = istToDate(2026, 12, 21, 12 * 60 + 15);
    expect(d.toISOString()).toBe('2026-12-21T06:45:00.000Z');
    expect(istParts(d)).toEqual({ y: 2026, m: 12, d: 21, minutes: 735 });
    expect(formatIST(d)).toBe('12:15');
  });
});

describe('sun position (NOAA equations) at the campus', () => {
  // Independent check values: solar declination at the solstices is ±23.44°; on 21 Dec the equation of time is ≈ +1.8 min,
  // so local solar noon at 78.1577° E falls at 12:15:36 IST, when the sun stands due south at 90 − (11.42 + 23.44) ≈ 55.1°.
  it('gives the December solstice noon sun due south at ~55°', () => {
    const p = sunPosition(new Date('2026-12-21T06:45:36Z'));
    expect(p.declination).toBeCloseTo(-23.44, 1);
    expect(p.eqTime).toBeGreaterThan(1.2); expect(p.eqTime).toBeLessThan(2.4);
    expect(p.elevation).toBeCloseTo(55.15, 0);
    expect(Math.abs(p.azimuth - 180)).toBeLessThan(1);
  });
  it('gives the June solstice noon sun just north of overhead', () => {
    // 21 Jun: EoT ≈ −1.7 min → solar noon ≈ 12:19:06 IST; the sun is 12° north of the zenith
    const p = sunPosition(new Date('2026-06-21T06:49:06Z'));
    expect(p.declination).toBeCloseTo(23.44, 1);
    expect(p.elevation).toBeCloseTo(90 - (23.44 - 11.42), 0);
    expect(p.azimuth < 2 || p.azimuth > 358).toBe(true);
  });
  it('rises around 06:32 IST and sets around 17:59 IST on 21 Dec, in the south-east / south-west', () => {
    const rise = sunPosition(istToDate(2026, 12, 21, 6 * 60 + 32)), set = sunPosition(istToDate(2026, 12, 21, 17 * 60 + 59));
    expect(Math.abs(rise.elevation + 0.83)).toBeLessThan(0.5); expect(Math.abs(set.elevation + 0.83)).toBeLessThan(0.5);
    expect(rise.azimuth).toBeGreaterThan(110); expect(rise.azimuth).toBeLessThan(118);
    expect(set.azimuth).toBeGreaterThan(242); expect(set.azimuth).toBeLessThan(250);
  });
  it('is below the horizon at midnight', () => {
    expect(sunPosition(istToDate(2026, 12, 17, 0)).elevation).toBeLessThan(-50);
  });
});
