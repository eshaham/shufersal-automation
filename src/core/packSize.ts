import type { PackSize, PackUnit } from './types';

const UNITS: Array<{ pattern: string; unit: PackUnit; multiplier: number }> = [
  { pattern: 'ק["״]?ג', unit: 'g', multiplier: 1000 },
  { pattern: "גרם|גר['׳]?|ג['׳]?", unit: 'g', multiplier: 1 },
  { pattern: "ליטר|ל['׳]?", unit: 'ml', multiplier: 1000 },
  { pattern: 'מ["״]?ל', unit: 'ml', multiplier: 1 },
  {
    pattern: "יחידות|יח['׳]?|טבליות|כמוסות|גלילים",
    unit: 'unit',
    multiplier: 1,
  },
];

const MULTIPACK_WORDS: Array<{ pattern: RegExp; count: number }> = [
  { pattern: /(?<![א-ת])שלישי(?:ה|יה|ית|יית)(?![א-ת])/, count: 3 },
  { pattern: /(?<![א-ת])רביעי(?:ה|יה|ית|יית)(?![א-ת])/, count: 4 },
  { pattern: /(?<![א-ת])שישי(?:ה|יה|ית|יית)(?![א-ת])/, count: 6 },
  { pattern: /(?<![א-ת])שמיני(?:ה|יה|ית|יית)(?![א-ת])/, count: 8 },
];

const NUMBER = '(\\d+(?:\\.\\d+)?)';
const WORD_END = "(?![א-ת])(?!['׳]?\\s*חלבון)";

export function parsePackSize(
  description: string | null | undefined,
): PackSize | undefined {
  if (!description) {
    return undefined;
  }
  for (const { pattern, unit, multiplier } of UNITS) {
    const multipack = new RegExp(
      `${NUMBER}\\s*[*×x]\\s*${NUMBER}\\s*(?:${pattern})${WORD_END}`,
    ).exec(description);
    if (multipack) {
      return {
        amount: Number(multipack[1]) * Number(multipack[2]) * multiplier,
        unit,
      };
    }
    const single = new RegExp(`${NUMBER}\\s*(?:${pattern})${WORD_END}`).exec(
      description,
    );
    if (single) {
      return {
        amount: Number(single[1]) * multiplier * multipackCount(description),
        unit,
      };
    }
  }
  const count = multipackCount(description);
  return count > 1 ? { amount: count, unit: 'unit' } : undefined;
}

function multipackCount(description: string): number {
  return (
    MULTIPACK_WORDS.find(({ pattern }) => pattern.test(description))?.count ?? 1
  );
}
