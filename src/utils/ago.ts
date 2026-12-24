const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

/** "3 hours ago". Empty if the date isn't valid. */
export const ago = (date: Date, now: Date) => {
  const seconds = (now.getTime() - date.getTime()) / 1000;
  if (Number.isNaN(seconds)) return "";
  const [unit, size] = UNITS.find(([, size]) => seconds >= size) ?? [];
  if (!unit || !size) return "just now";
  return new Intl.RelativeTimeFormat("en").format(
    -Math.floor(seconds / size),
    unit
  );
};
