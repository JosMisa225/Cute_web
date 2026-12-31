export const ITERATIONS = 600_000;

const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

// «05/03/2020», «5-3-20» o «5 marzo 2020» equivalen a «5 de marzo de 2020».
function normalizeDate(text) {
  const match = text.match(/^(\d{1,2})(?:\s*[/.-]\s*|\s+(?:de\s+)?)(\d{1,2}|[a-z]+)(?:\s*[/.,-]\s*|\s+(?:del?\s+)?)(\d{4}|\d{2})$/);
  if (!match) return text;
  const [, day, month, year] = match;
  const name = /^\d/.test(month) ? MONTHS[month - 1] : MONTHS.find((m) => m === month.replace('setiembre', 'septiembre'));
  return name ? `${Number(day)} de ${name} de ${year.length === 2 ? `20${year}` : year}` : text;
}

// Mayúsculas, tildes y espacios repetidos no cuentan: evita errores al escribir en el celular.
export function normalizePassphrase(text) {
  return normalizeDate(
    text
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' '),
  );
}
