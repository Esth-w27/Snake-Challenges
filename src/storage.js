const BEST_APPLES_KEYS = {
  infinite: "snake-challenges-best-apples-infinite",
  adventure: "snake-challenges-best-apples-adventure",
};

export function loadBestApples(mode) {
  const key = BEST_APPLES_KEYS[mode];
  if (!key) throw new Error(`Mode de jeu inconnu : ${mode}`);
  try {
    const savedApples = Number(localStorage.getItem(key));
    return Number.isFinite(savedApples) && savedApples > 0 ? savedApples : 0;
  } catch (error) {
    console.warn("Le record de pommes ne peut pas être lu depuis ce navigateur.", error);
    return 0;
  }
}

export function saveBestApples(apples, mode) {
  const key = BEST_APPLES_KEYS[mode];
  if (!key) throw new Error(`Mode de jeu inconnu : ${mode}`);
  try {
    localStorage.setItem(key, String(apples));
  } catch (error) {
    console.warn("Le record de pommes ne peut pas être sauvegardé dans ce navigateur.", error);
  }
}
