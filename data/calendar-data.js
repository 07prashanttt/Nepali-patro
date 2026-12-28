/**
 * Expandable Bikram Sambat (BS) Calendar Dataset (2080–2090 BS)
 * Each array contains the exact number of days in the 12 Nepali months
 * starting from Baisakh (index 0) to Chaitra (index 11).
 *
 * Anchor Date Reference:
 * 2080-01-01 BS == 2023-04-14 AD
 */
window.BS_MONTHS = [
  { ne: "बैशाख", en: "Baisakh" },
  { ne: "जेठ", en: "Jestha" },
  { ne: "असार", en: "Ashadh" },
  { ne: "साउन", en: "Shrawan" },
  { ne: "भदौ", en: "Bhadra" },
  { ne: "असोज", en: "Ashwin" },
  { ne: "कार्तिक", en: "Kartik" },
  { ne: "मंसिर", en: "Mangsir" },
  { ne: "पुष", en: "Poush" },
  { ne: "माघ", en: "Magh" },
  { ne: "फागुन", en: "Falgun" },
  { ne: "चैत", en: "Chaitra" }
];

window.NE_WEEKDAYS = ["आइतबार", "सोमबार", "मंगलबार", "बुधबार", "बिहिबार", "शुक्रबार", "शनिबार"];
window.EN_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

window.BS_CALENDAR_ANCHOR = {
  bsYear: 2080,
  bsMonth: 1,
  bsDay: 1,
  adDate: "2023-04-14"
};

window.BS_MONTH_DAYS = {
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2081: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30],
  2084: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2085: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2086: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2087: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2088: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2089: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2090: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]
};
