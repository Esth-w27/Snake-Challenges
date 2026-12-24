const BEST_SCORE_KEY = "snake-challenges-best-score";

export function loadBestScore() {
  try {
    const savedScore = Number(localStorage.getItem(BEST_SCORE_KEY));
    return Number.isFinite(savedScore) && savedScore > 0 ? savedScore : 0;
  } catch (error) {
    console.warn("Le meilleur score ne peut pas être lu depuis ce navigateur.", error);
    return 0;
  }
}

export function saveBestScore(score) {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch (error) {
    console.warn("Le meilleur score ne peut pas être sauvegardé dans ce navigateur.", error);
  }
}
