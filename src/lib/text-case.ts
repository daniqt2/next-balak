/** Spanish words kept lowercase inside a name ("Puerto de la Morcuera"). */
const LOWERCASE_WORDS = new Set([
  'a', 'al', 'de', 'del', 'el', 'en', 'la', 'las', 'los', 'y', 'e', 'o', 'u',
  'les', 'els', 'i',
]);

function capitalize(word: string): string {
  // Handles hyphenated and apostrophe parts: "SANT-JOAN" -> "Sant-Joan".
  return word.replace(/(^|[-'’])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

/**
 * Turn names typed in ALL CAPS in Contentful ("LA PUEBLA") into title case
 * ("La Puebla"). Names with any lowercase letter are returned untouched, so
 * intentional casing ("BALAK Café", "GR-10") is never rewritten.
 */
export function fixAllCaps<T extends string | null | undefined>(value: T): T {
  if (typeof value !== 'string') return value;
  const letters = value.replace(/[^\p{L}]/gu, '');
  if (letters.length < 2 || letters !== letters.toUpperCase()) return value;

  const words = value.toLowerCase().split(/(\s+)/);
  let index = 0;
  return words
    .map((part) => {
      if (/^\s+$/.test(part) || part === '') return part;
      const isFirst = index++ === 0;
      return !isFirst && LOWERCASE_WORDS.has(part) ? part : capitalize(part);
    })
    .join('') as T;
}
