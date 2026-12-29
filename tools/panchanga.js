// Daily panchanga for Bengaluru, calculated from the Sun's and Moon's positions
// (astronomy-engine, Lahiri ayanamsa). Used by build.js for the side panel.
// Check one day: node tools/panchanga.js 2026-12-23
const A = require("astronomy-engine");

const BLR = new A.Observer(12.9716, 77.5946, 920);
const IST = 5.5 * 3600000;

const VARA = ["ಭಾನುವಾರ", "ಸೋಮವಾರ", "ಮಂಗಳವಾರ", "ಬುಧವಾರ", "ಗುರುವಾರ", "ಶುಕ್ರವಾರ", "ಶನಿವಾರ"];
const TITHI = ["ಪ್ರತಿಪದೆ", "ದ್ವಿತೀಯಾ", "ತೃತೀಯಾ", "ಚತುರ್ಥಿ", "ಪಂಚಮಿ", "ಷಷ್ಠಿ", "ಸಪ್ತಮಿ", "ಅಷ್ಟಮಿ", "ನವಮಿ", "ದಶಮಿ", "ಏಕಾದಶಿ", "ದ್ವಾದಶಿ", "ತ್ರಯೋದಶಿ", "ಚತುರ್ದಶಿ"];
const NAKSHATRA = ["ಅಶ್ವಿನಿ", "ಭರಣಿ", "ಕೃತ್ತಿಕಾ", "ರೋಹಿಣಿ", "ಮೃಗಶಿರ", "ಆರ್ದ್ರಾ", "ಪುನರ್ವಸು", "ಪುಷ್ಯ", "ಆಶ್ಲೇಷಾ", "ಮಘಾ", "ಪೂರ್ವ ಫಲ್ಗುಣಿ", "ಉತ್ತರ ಫಲ್ಗುಣಿ", "ಹಸ್ತ", "ಚಿತ್ರಾ", "ಸ್ವಾತಿ", "ವಿಶಾಖಾ", "ಅನುರಾಧಾ", "ಜ್ಯೇಷ್ಠಾ", "ಮೂಲಾ", "ಪೂರ್ವಾಷಾಢಾ", "ಉತ್ತರಾಷಾಢಾ", "ಶ್ರವಣ", "ಧನಿಷ್ಠಾ", "ಶತಭಿಷಾ", "ಪೂರ್ವಾಭಾದ್ರಪದ", "ಉತ್ತರಾಭಾದ್ರಪದ", "ರೇವತಿ"];
const YOGA = ["ವಿಷ್ಕಂಭ", "ಪ್ರೀತಿ", "ಆಯುಷ್ಮಾನ್", "ಸೌಭಾಗ್ಯ", "ಶೋಭನ", "ಅತಿಗಂಡ", "ಸುಕರ್ಮ", "ಧೃತಿ", "ಶೂಲ", "ಗಂಡ", "ವೃದ್ಧಿ", "ಧ್ರುವ", "ವ್ಯಾಘಾತ", "ಹರ್ಷಣ", "ವಜ್ರ", "ಸಿದ್ಧಿ", "ವ್ಯತೀಪಾತ", "ವರೀಯಾನ್", "ಪರಿಘ", "ಶಿವ", "ಸಿದ್ಧ", "ಸಾಧ್ಯ", "ಶುಭ", "ಶುಕ್ಲ", "ಬ್ರಹ್ಮ", "ಐಂದ್ರ", "ವೈಧೃತಿ"];
const MASA = ["ಚೈತ್ರ", "ವೈಶಾಖ", "ಜ್ಯೇಷ್ಠ", "ಆಷಾಢ", "ಶ್ರಾವಣ", "ಭಾದ್ರಪದ", "ಆಶ್ವಯುಜ", "ಕಾರ್ತಿಕ", "ಮಾರ್ಗಶಿರ", "ಪುಷ್ಯ", "ಮಾಘ", "ಫಾಲ್ಗುಣ"];
const SAMVATSARA = ["ಪ್ರಭವ", "ವಿಭವ", "ಶುಕ್ಲ", "ಪ್ರಮೋದೂತ", "ಪ್ರಜೋತ್ಪತ್ತಿ", "ಆಂಗೀರಸ", "ಶ್ರೀಮುಖ", "ಭಾವ", "ಯುವ", "ಧಾತು", "ಈಶ್ವರ", "ಬಹುಧಾನ್ಯ", "ಪ್ರಮಾಥಿ", "ವಿಕ್ರಮ", "ವಿಷು", "ಚಿತ್ರಭಾನು", "ಸ್ವಭಾನು", "ತಾರಣ", "ಪಾರ್ಥಿವ", "ವ್ಯಯ", "ಸರ್ವಜಿತ್", "ಸರ್ವಧಾರಿ", "ವಿರೋಧಿ", "ವಿಕೃತಿ", "ಖರ", "ನಂದನ", "ವಿಜಯ", "ಜಯ", "ಮನ್ಮಥ", "ದುರ್ಮುಖಿ", "ಹೇವಿಳಂಬಿ", "ವಿಳಂಬಿ", "ವಿಕಾರಿ", "ಶಾರ್ವರಿ", "ಪ್ಲವ", "ಶುಭಕೃತ್", "ಶೋಭಕೃತ್", "ಕ್ರೋಧಿ", "ವಿಶ್ವಾವಸು", "ಪರಾಭವ", "ಪ್ಲವಂಗ", "ಕೀಲಕ", "ಸೌಮ್ಯ", "ಸಾಧಾರಣ", "ವಿರೋಧಿಕೃತ್", "ಪರಿಧಾವಿ", "ಪ್ರಮಾದೀಚ", "ಆನಂದ", "ರಾಕ್ಷಸ", "ನಳ", "ಪಿಂಗಳ", "ಕಾಳಯುಕ್ತಿ", "ಸಿದ್ಧಾರ್ಥಿ", "ರೌದ್ರಿ", "ದುರ್ಮತಿ", "ದುಂದುಭಿ", "ರುಧಿರೋದ್ಗಾರಿ", "ರಕ್ತಾಕ್ಷಿ", "ಕ್ರೋಧನ", "ಅಕ್ಷಯ"];
// Which eighth of the daytime each period falls in, Sunday first.
const RAHU = [8, 2, 7, 5, 6, 4, 3];
const YAMA = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];

const norm = (x) => ((x % 360) + 360) % 360;
const ayanamsa = (t) => 23.85306 + 1.39722 * (t.tt / 36525); // Lahiri, degrees
const sunLon = (t) => A.SunPosition(t).elon;
const moonLon = (t) => A.EclipticGeoMoon(t).lon;
const tithiAt = (t) => Math.floor(norm(moonLon(t) - sunLon(t)) / 12); // 0..29
const nakAt = (t) => Math.floor(norm(moonLon(t) - ayanamsa(t)) / (360 / 27));
const yogaAt = (t) => Math.floor(norm(sunLon(t) + moonLon(t) - 2 * ayanamsa(t)) / (360 / 27));
const rashiOfSun = (t) => Math.floor(norm(sunLon(t) - ayanamsa(t)) / 30);

// When does f(t) stop being what it is at `start`? Steps an hour at a time, then halves to the minute.
function endOf(f, start) {
  const v = f(start);
  let a = start, b = start.AddDays(1 / 24);
  while (f(b) === v) { a = b; b = b.AddDays(1 / 24); }
  while ((b.ut - a.ut) * 1440 > 0.5) {
    const m = a.AddDays((b.ut - a.ut) / 2);
    if (f(m) === v) a = m; else b = m;
  }
  return b.date;
}

function panchanga(ymd) {
  const midnight = new Date(Date.parse(ymd + "T00:00:00Z") - IST); // 00:00 IST
  const rise = A.SearchRiseSet(A.Body.Sun, BLR, +1, midnight, 1);
  const set = A.SearchRiseSet(A.Body.Sun, BLR, -1, rise, 1);
  const nextRise = A.SearchRiseSet(A.Body.Sun, BLR, +1, set, 1);
  const wd = new Date(Date.parse(ymd + "T12:00:00Z")).getUTCDay();

  const t = tithiAt(rise);
  const paksha = t < 15 ? "ಶುಕ್ಲ" : "ಕೃಷ್ಣ";
  const tithiName = t === 14 ? "ಹುಣ್ಣಿಮೆ" : t === 29 ? "ಅಮಾವಾಸ್ಯೆ" : TITHI[t % 15];
  const n = nakAt(rise);
  const y = yogaAt(rise);

  // Amanta month: named from the Sun's sign at the new moon that began it.
  const prevNew = A.SearchMoonPhase(0, rise, -35);
  const nextNew = A.SearchMoonPhase(0, rise, 35);
  const sPrev = rashiOfSun(prevNew), sNext = rashiOfSun(nextNew);
  const masa = (sPrev + 1) % 12;
  const adhika = sPrev === sNext;
  // The samvatsara turns at Ugadi (start of Chaitra), so January to Ugadi belongs to the previous
  // year. Margashira (8) counts too: it can run into early January, as in 2027.
  const year = Number(ymd.slice(0, 4)) - (Number(ymd.slice(5, 7)) <= 4 && masa >= 8 ? 1 : 0);
  const samvatsara = SAMVATSARA[(((year - 1987) % 60) + 60) % 60];

  const dayLen = set.ut - rise.ut;
  const part = (k) => [rise.AddDays(((k - 1) * dayLen) / 8).date, rise.AddDays((k * dayLen) / 8).date];

  return {
    date: ymd,
    vara: VARA[wd],
    samvatsara,
    masa: (adhika ? "ಅಧಿಕ " : "") + MASA[masa],
    paksha,
    tithi: { name: tithiName, end: endOf(tithiAt, rise) },
    nakshatra: { name: NAKSHATRA[n], end: endOf(nakAt, rise) },
    yoga: { name: YOGA[y], end: endOf(yogaAt, rise) },
    sunrise: rise.date,
    sunset: set.date,
    nextSunrise: nextRise.date,
    rahu: part(RAHU[wd]),
    yamaganda: part(YAMA[wd]),
    gulika: part(GULIKA[wd]),
  };
}

module.exports = { panchanga };

if (require.main === module) {
  const day = process.argv[2] || new Date(Date.now() + IST).toISOString().slice(0, 10);
  const p = panchanga(day);
  const hm = (d) => new Date(d.getTime() + IST).toISOString().slice(5, 16).replace("T", " ");
  for (const [k, v] of Object.entries(p)) {
    if (v instanceof Date) console.log(k, hm(v));
    else if (Array.isArray(v)) console.log(k, v.map(hm).join(" – "));
    else if (v && v.end) console.log(k, v.name, "until", hm(v.end));
    else console.log(k, v);
  }
}
