// @ts-check
/**
 * Geographic frame and real sun position for the 3D campus.
 *
 * Scene frame: origin at the Google Maps pin for "Gnyanamani Educational Institutions – Main Block"
 * (11.42024 N, 78.15765 E). 1 unit = 1 metre, +x = east, +z = south, +y = up (so north is -z).
 * A local tangent plane is exact enough here: across the ±10 km the scene covers, the error is under 1 m.
 *
 * Sun position: NOAA solar calculator equations (Meeus), accurate to about 0.01° for 1950–2050,
 * plus standard atmospheric refraction near the horizon.
 */

export const ORIGIN = Object.freeze({ lat: 11.42024, lon: 78.15765 });
export const TIME_ZONE = 'Asia/Kolkata';          // IST, UTC+05:30, no daylight saving
const IST_OFFSET_MIN = 330;
const D2R = Math.PI / 180, R2D = 180 / Math.PI;

// WGS84 metres per degree at the origin latitude
const A = 6378137, E2 = 0.00669437999014;
const sinP = Math.sin(ORIGIN.lat * D2R), w = 1 - E2 * sinP * sinP;
export const M_PER_DEG_LON = D2R * A * Math.cos(ORIGIN.lat * D2R) / Math.sqrt(w);
export const M_PER_DEG_LAT = D2R * A * (1 - E2) / Math.pow(w, 1.5);

/** geographic → scene metres: returns [x (east), z (south)]
 * @param {number} lat @param {number} lon @returns {[number, number]} */
export function toLocal(lat, lon) {
  return [(lon - ORIGIN.lon) * M_PER_DEG_LON, -(lat - ORIGIN.lat) * M_PER_DEG_LAT];
}
/** scene metres → geographic: returns [lat, lon]
 * @param {number} x @param {number} z @returns {[number, number]} */
export function toLatLon(x, z) {
  return [ORIGIN.lat - z / M_PER_DEG_LAT, ORIGIN.lon + x / M_PER_DEG_LON];
}

/**
 * Sun position for an instant at a place.
 * @param {Date} date  instant (any time zone; it is converted to UTC)
 * @returns {{azimuth:number, elevation:number, declination:number, eqTime:number}}
 *   azimuth in degrees clockwise from true north, elevation in degrees above the horizon (refraction included)
 */
export function sunPosition(date, lat = ORIGIN.lat, lon = ORIGIN.lon) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525;
  const L0 = ((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360 + 360) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const Mr = M * D2R;
  const C = Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * Mr) * (0.019993 - 0.000101 * T) + Math.sin(3 * Mr) * 0.000289;
  const omega = (125.04 - 1934.136 * T) * D2R;
  const lambda = (L0 + C - 0.00569 - 0.00478 * Math.sin(omega)) * D2R;
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = (eps0 + 0.00256 * Math.cos(omega)) * D2R;
  const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const y = Math.tan(eps / 2) ** 2, L0r = L0 * D2R;
  const eqTime = 4 * R2D * (y * Math.sin(2 * L0r) - 2 * e * Math.sin(Mr) + 4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r)
    - 0.5 * y * y * Math.sin(4 * L0r) - 1.25 * e * e * Math.sin(2 * Mr));               // minutes
  const utcMin = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60 + date.getUTCMilliseconds() / 60000;
  let tst = (utcMin + eqTime + 4 * lon) % 1440; if (tst < 0) tst += 1440;           // true solar time, minutes
  const H = (tst / 4 - 180) * D2R;                                                    // hour angle
  const la = lat * D2R;
  const cz = Math.min(1, Math.max(-1, Math.sin(la) * Math.sin(decl) + Math.cos(la) * Math.cos(decl) * Math.cos(H)));
  let el = 90 - Math.acos(cz) * R2D;
  if (el > -0.575) el += 1.02 / Math.tan((el + 10.3 / (el + 5.11)) * D2R) / 60;      // refraction (Saemundsson), degrees
  let az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(decl) * Math.cos(la)) * R2D + 180;
  az = (az % 360 + 360) % 360;
  return { azimuth: az, elevation: el, declination: decl * R2D, eqTime };
}

/** unit vector pointing from the scene towards the sun, in scene axes: [x, y, z]
 * @param {number} azimuth @param {number} elevation @returns {[number, number, number]} */
export function sunVector(azimuth, elevation) {
  const a = azimuth * D2R, h = elevation * D2R;
  return [Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)];
}

/** calendar date and minute of day in IST for an instant
 * @param {Date} date */
export function istParts(date) {
  const t = new Date(date.getTime() + IST_OFFSET_MIN * 60000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), minutes: t.getUTCHours() * 60 + t.getUTCMinutes() };
}
/** instant for an IST calendar date (month 1–12) and minute of day
 * @param {number} y @param {number} m @param {number} d @param {number} minutes */
export function istToDate(y, m, d, minutes) {
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0) + (minutes - IST_OFFSET_MIN) * 60000);
}
/** "HH:MM" in IST
 * @param {Date} date */
export function formatIST(date) {
  const { minutes } = istParts(date);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}
/** compass word for an azimuth
 * @param {number} az */
export function compass(az) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((az % 360) + 360) % 360 / 45) % 8];
}
