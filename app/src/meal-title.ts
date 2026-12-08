const smallWords = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with',
]);

export function formatMealTitle(title: string) {
  const words = /[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu;
  const lastWord = [...title.matchAll(words)].length - 1;
  let index = 0;

  return title.replace(words, (word) => {
    const isMiddle = index > 0 && index < lastWord;
    index += 1;
    const lower = word.toLowerCase();
    if (isMiddle && smallWords.has(lower)) return lower;
    return lower.replace(/^\p{L}/u, (initial) => initial.toUpperCase());
  });
}
