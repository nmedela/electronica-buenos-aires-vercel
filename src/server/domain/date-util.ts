export interface ParsedDate {
  year: number;
  month: number;
  day: number;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const VIEW_DATE_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2200) {
    return false;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatSqlDateFromParts(parts: ParsedDate): string {
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

export function formatViewDateFromParts(parts: ParsedDate): string {
  return `${pad2(parts.day)}/${pad2(parts.month)}/${parts.year}`;
}

export function stripWrappingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function parseDateToSql(raw: string | null | undefined): string | null {
  if (raw == null) {
    return null;
  }
  const cleaned = stripWrappingQuotes(raw);
  if (cleaned === '') {
    return null;
  }

  const isoMatch = ISO_DATE_RE.exec(cleaned);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (!isValidCalendarDate(year, month, day)) {
      throw new Error(`Invalid calendar date: ${cleaned}`);
    }
    return formatSqlDateFromParts({ year, month, day });
  }

  const viewMatch = VIEW_DATE_RE.exec(cleaned);
  if (viewMatch) {
    const day = Number(viewMatch[1]);
    const month = Number(viewMatch[2]);
    const year = Number(viewMatch[3]);
    if (!isValidCalendarDate(year, month, day)) {
      throw new Error(`Invalid calendar date: ${cleaned}`);
    }
    return formatSqlDateFromParts({ year, month, day });
  }

  const parsed = new Date(cleaned);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Unsupported date format: ${cleaned}`);
  }

  // Prefer the YYYY-MM-DD prefix if present on ISO timestamps with timezone offset
  const prefixMatch = /^(\d{4})-(\d{2})-(\d{2})[T ]/.exec(cleaned);
  if (prefixMatch) {
    const year = Number(prefixMatch[1]);
    const month = Number(prefixMatch[2]);
    const day = Number(prefixMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return formatSqlDateFromParts({ year, month, day });
    }
  }

  return formatSqlDateFromParts({
    year: parsed.getUTCFullYear(),
    month: parsed.getUTCMonth() + 1,
    day: parsed.getUTCDate(),
  });
}

export function formatSqlDateToView(sqlDate: string | null | undefined): string | null {
  if (!sqlDate) {
    return null;
  }
  const isoMatch = ISO_DATE_RE.exec(sqlDate.trim());
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const normalized = parseDateToSql(sqlDate);
  if (!normalized) {
    return null;
  }
  const match = ISO_DATE_RE.exec(normalized);
  if (!match) {
    return null;
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function sqlDateToTimestamp(sqlDate: string | null | undefined): Date {
  if (!sqlDate) {
    return new Date();
  }
  const normalized = parseDateToSql(sqlDate);
  if (!normalized) {
    return new Date();
  }
  return new Date(`${normalized}T00:00:00.000Z`);
}
