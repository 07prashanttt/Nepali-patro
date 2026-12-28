/**
 * Accurate BS <-> AD Date Converter using BS_MONTH_DAYS table
 */
window.BSConverter = (() => {
  const ANCHOR = window.BS_CALENDAR_ANCHOR;
  const MONTHS = window.BS_MONTH_DAYS;
  const NE_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

  function toDevanagari(val) {
    return String(val).replace(/\d/g, (d) => NE_DIGITS[Number(d)]);
  }

  function parseAD(adStr) {
    const [y, m, d] = adStr.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }

  function formatAD(date) {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, "0");
    const d = String(date.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function bsToAd(bsYear, bsMonth, bsDay) {
    if (!MONTHS[bsYear]) return null;
    let totalDays = 0;

    if (bsYear >= ANCHOR.bsYear) {
      for (let y = ANCHOR.bsYear; y < bsYear; y++) {
        if (!MONTHS[y]) return null;
        totalDays += MONTHS[y].reduce((a, b) => a + b, 0);
      }
      for (let m = 0; m < bsMonth - 1; m++) {
        totalDays += MONTHS[bsYear][m];
      }
      totalDays += bsDay - 1;
    } else {
      return null;
    }

    const base = parseAD(ANCHOR.adDate);
    base.setUTCDate(base.getUTCDate() + totalDays);
    return base;
  }

  function adToBs(adStr) {
    const target = parseAD(adStr);
    const base = parseAD(ANCHOR.adDate);
    let diffDays = Math.round((target - base) / 86400000);
    if (diffDays < 0) return null;

    let y = ANCHOR.bsYear;
    let m = 1;
    let d = 1;

    while (diffDays > 0 && MONTHS[y]) {
      const daysInMonth = MONTHS[y][m - 1];
      const remainingInMonth = daysInMonth - d;
      if (diffDays <= remainingInMonth) {
        d += diffDays;
        diffDays = 0;
      } else {
        diffDays -= remainingInMonth + 1;
        d = 1;
        m++;
        if (m > 12) {
          m = 1;
          y++;
        }
      }
    }
    return MONTHS[y] ? { year: y, month: m, day: d } : null;
  }

  function getBSKey(y, m, d) {
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  return { toDevanagari, formatAD, bsToAd, adToBs, getBSKey };
})();
