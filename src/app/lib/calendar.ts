const dateInLaPaz = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/La_Paz",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const displayDate = new Intl.DateTimeFormat("es-BO", {
  timeZone: "UTC",
  dateStyle: "long",
});

export function todayInLaPaz(now = Date.now()) {
  return dateInLaPaz.format(now);
}

export function parseCalendarDate(value: string): string | undefined {
  const text = value.trim();
  const manual = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const date = manual
    ? `${manual[3]}-${manual[2].padStart(2, "0")}-${manual[1].padStart(2, "0")}`
    : text;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000-")) return undefined;
  const timestamp = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(timestamp.getTime()) || timestamp.toISOString().slice(0, 10) !== date) return undefined;
  return date;
}

export function formatCalendarDate(date: string) {
  return displayDate.format(new Date(`${date}T00:00:00Z`));
}
