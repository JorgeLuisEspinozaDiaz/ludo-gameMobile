/** Mismos formatos que frontend/src/lib/money.ts (soles peruanos, es-PE). */
function twoDecimals(n: number) {
  const fixed = n.toFixed(2);
  const [int, dec] = fixed.split('.');
  return `${int!.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${dec}`;
}

/** 600 → "S/ 6.00" (sin signo). */
export const formatSoles = (cents: number) =>
  `S/ ${twoDecimals(Math.abs(cents) / 100)}`;

/** -600 → "-S/ 6.00", 400 → "+S/ 4.00", 0 → "S/ 0.00". */
export const formatSignedSoles = (cents: number) =>
  cents > 0
    ? `+${formatSoles(cents)}`
    : cents < 0
    ? `-${formatSoles(cents)}`
    : formatSoles(0);

/** "10,50" | "10.5" → 1050. NaN si no es un número válido. */
export const parseSolesToCents = (input: string) => {
  const n = Number(input.trim().replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
};

/** 12345 → "12,345". */
export const fmtInt = (n: number) =>
  Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const pad = (n: number) => String(n).padStart(2, '0');
const MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sept',
  'oct',
  'nov',
  'dic',
];

/** "14:05" (hora local del celular). */
export const formatTime = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** "24 nov, 14:05". */
export const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())} ${MONTHS[d.getMonth()]}, ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
};

/** "24/11/2026". */
export const formatDate = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};
