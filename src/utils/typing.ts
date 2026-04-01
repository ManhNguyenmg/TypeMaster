export const generateWords = async (count: number, language: string = "English"): Promise<string[]> => {
  const wordListsModule = await import('../constants/wordLists.json');
  const wordLists: { [key: string]: string[] } = wordListsModule.default;
  const list = wordLists[language] || wordLists["English"] || ["the", "be", "to", "of", "and"];
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    result.push(list[Math.floor(Math.random() * list.length)]);
  }
  return result;
};

/**
 * Keystroke-based WPM calculation (inspired by 10FastFingers).
 * WPM = (netKeystrokes / 5) / timeInMinutes
 * Where netKeystrokes = correctKeystrokes - penaltyKeystrokes
 */
export function calculateWPM(
  correctKeystrokes: number,
  penaltyKeystrokes: number,
  timeInSeconds: number
): number {
  const netKeystrokes = Math.max(0, correctKeystrokes - penaltyKeystrokes);
  const timeInMinutes = timeInSeconds / 60;
  return timeInMinutes > 0 ? Math.round((netKeystrokes / 5) / timeInMinutes) : 0;
}

/**
 * Accuracy based on correct words vs total words typed (like 10FF).
 */
export function calculateAccuracy(
  correctWordsCount: number,
  totalWordsTyped: number
): number {
  return totalWordsTyped > 0 ? Math.round((correctWordsCount / totalWordsTyped) * 100) : 0;
}

/**
 * Penalty keystrokes for a wrong word (like 10FF).
 * Deducts Math.round(wordLength / 2) keystrokes.
 */
export function calculatePenalty(wordLength: number): number {
  return wordLength; // 10FF standard: full word length deducted for wrong words
}
