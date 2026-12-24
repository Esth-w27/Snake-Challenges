import { LEVELS } from "./levels.js";
import { loadBestScore, saveBestScore } from "./storage.js";

const CELL_SIZE = 24;
const COLUMNS = 25;
const ROWS = 20;
const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const KEY_DIRECTIONS = {
  ArrowUp: "up", z: "up", Z: "up",
  ArrowDown: "down", s: "down", S: "down",
  ArrowLeft: "left", q: "left", Q: "left",
  ArrowRight: "right", d: "right", D: "right",
};

const canvas = document.querySelector("#game-board");
const context = canvas.getContext("2d");
const ui = {
  score: document.querySelector("#score"),
  bestScore: document.querySelector("#best-score"),
  levelNumber: document.querySelector("#level-number"),
  missionTitle: document.querySelector("#mission-title"),
  missionDescription: document.querySelector("#mission-description"),
  levelTip: document.querySelector("#level-tip"),
  progressCount: document.querySelector("#progress-count"),
  progressTrack: document.querySelector("#progress-track"),
  progressBar: document.querySelector("#progress-bar"),
  levelList: document.querySelector("#level-list"),
  overlay: document.querySelector("#game-overlay"),
  overlayIcon: document.querySelector("#overlay-icon"),
  overlayKicker: document.querySelector("#overlay-kicker"),
  overlayTitle: document.querySelector("#overlay-title"),
  overlayCopy: document.querySelector("#overlay-copy"),
  mainAction: document.querySelector("#main-action"),
  pauseButton: document.querySelector("#pause-button"),
};

let state = "ready";
let score = 0;
let bestScore = loadBestScore();
let levelIndex = 0;
let applesCollected = 0;
let snake = [];
let food = null;
let direction = DIRECTIONS.right;
let queuedDirection = direction;
let lastStep = 0;
let touchStart = null;
let completedLevels = 0;

ui.bestScore.textContent = formatScore(bestScore);

function formatScore(value) {
  return String(value).padStart(3, "0");
}

function currentLevel() {
  return LEVELS[levelIndex];
}

function setOverlay(kicker, title, copy, button, icon = "fa-arrow-up-right-from-square") {
  ui.overlayKicker.textContent = kicker;
  ui.overlayTitle.textContent = title;
  ui.overlayCopy.textContent = copy;
  ui.mainAction.innerHTML = `${button} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>`;
  ui.overlayIcon.className = `fa-solid ${icon}`;
  ui.overlay.classList.remove("is-hidden");
}

function hideOverlay() {
  ui.overlay.classList.add("is-hidden");
}

function updateUI() {
  const level = currentLevel();
  ui.score.textContent = formatScore(score);
  ui.bestScore.textContent = formatScore(bestScore);
  ui.levelNumber.innerHTML = `${String(levelIndex + 1).padStart(2, "0")} <span>/ ${String(LEVELS.length).padStart(2, "0")}</span>`;
  ui.missionTitle.textContent = level.name;
  ui.missionDescription.textContent = `Ramasse ${level.goal} pommes ${level.goal === 1 ? "" : "pour passer le niveau."}`;
  ui.levelTip.textContent = level.tip;
  ui.progressCount.textContent = `${applesCollected} / ${level.goal}`;
  ui.progressTrack.setAttribute("aria-valuemax", String(level.goal));
  ui.progressTrack.setAttribute("aria-valuenow", String(applesCollected));
  ui.progressBar.style.width = `${Math.min(100, (applesCollected / level.goal) * 100)}%`;
  [...ui.levelList.children].forEach((item, index) => {
    const isComplete = index < completedLevels;
    const displayedLevel = completedLevels > levelIndex ? levelIndex + 1 : levelIndex;
    const isCurrent = index === displayedLevel && !isComplete;
    item.classList.toggle("is-current", isCurrent);
    item.classList.toggle("is-complete", isComplete);
    const status = item.querySelector(".level-state");
    if (status) status.textContent = isComplete ? "TERMINÉ" : isCurrent ? "EN COURS" : "";
  });
}

function newLevel() {
  const startX = 5;
  const startY = 10;
  snake = [
    { x: startX + 2, y: startY },
    { x: startX + 1, y: startY },
    { x: startX, y: startY },
  ];
  direction = DIRECTIONS.right;
  queuedDirection = direction;
  applesCollected = 0;
  food = spawnFood();
  lastStep = 0;
  updateUI();
  draw();
}

function startGame() {
  state = "playing";
  ui.pauseButton.disabled = false;
  hideOverlay();
  lastStep = 0;
  requestAnimationFrame(gameLoop);
}

function beginFreshGame() {
  score = 0;
  levelIndex = 0;
  completedLevels = 0;
  newLevel();
  startGame();
}

function spawnFood() {
  const occupied = new Set([
    ...snake.map((part) => `${part.x},${part.y}`),
    ...currentLevel().obstacles.map((part) => `${part.x},${part.y}`),
  ]);
  const available = [];
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLUMNS; x += 1) {
      if (!occupied.has(`${x},${y}`)) available.push({ x, y });
    }
  }
  if (available.length === 0) return null;
  return available[Math.floor(Math.random() * available.length)];
}

function requestDirection(next) {
  if (state !== "playing") return;
  const nextDirection = DIRECTIONS[next];
  if (!nextDirection) return;
  if (nextDirection.x + direction.x === 0 && nextDirection.y + direction.y === 0) return;
  queuedDirection = nextDirection;
}

function gameLoop(timestamp) {
  if (state !== "playing") return;
  if (!lastStep) lastStep = timestamp;
  if (timestamp - lastStep >= currentLevel().speed) {
    updateGame();
    lastStep = timestamp;
  }
  if (state === "playing") requestAnimationFrame(gameLoop);
}

function updateGame() {
  direction = queuedDirection;
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y,
  };
  const level = currentLevel();
  const hitWall = head.x < 0 || head.x >= COLUMNS || head.y < 0 || head.y >= ROWS;
  const hitObstacle = level.obstacles.some((part) => part.x === head.x && part.y === head.y);
  const eatsFood = food && head.x === food.x && head.y === food.y;
  const bodyToCheck = eatsFood ? snake : snake.slice(0, -1);
  const hitSelf = bodyToCheck.some((part) => part.x === head.x && part.y === head.y);

  if (hitWall || hitObstacle || hitSelf) {
    endGame();
    return;
  }

  snake.unshift(head);
  if (eatsFood) {
    score += 10;
    applesCollected += 1;
    if (score > bestScore) {
      bestScore = score;
      saveBestScore(bestScore);
    }
    food = spawnFood();
    if (applesCollected >= level.goal) {
      completeLevel();
      return;
    }
  } else {
    snake.pop();
  }

  updateUI();
  draw();
}

function completeLevel() {
  completedLevels = levelIndex + 1;
  updateUI();
  if (levelIndex === LEVELS.length - 1) {
    state = "won";
    ui.pauseButton.disabled = true;
    setOverlay("PARCOURS TERMINÉ", "Bien joué !", `Tu as terminé les 3 niveaux avec ${score} points.`, "Rejouer les défis", "fa-trophy");
  } else {
    state = "level-complete";
    ui.pauseButton.disabled = true;
    setOverlay("NIVEAU TERMINÉ", "Bien joué !", `${LEVELS[levelIndex + 1].name} t'attend. Prêt·e pour la suite ?`, "Continuer", "fa-circle-check");
  }
}

function endGame() {
  state = "game-over";
  ui.pauseButton.disabled = true;
  setOverlay("FIN DE PARTIE", "Aïe, collision !", `Tu as marqué ${score} points. Un autre essai ?`, "Recommencer", "fa-rotate-right");
}

function togglePause() {
  if (state === "playing") {
    state = "paused";
    ui.pauseButton.innerHTML = '<i class="fa-solid fa-play" aria-hidden="true"></i> Reprendre';
    setOverlay("PAUSE", "On souffle un peu ?", "Ton serpent attend sagement.", "Reprendre", "fa-pause");
    return;
  }
  if (state === "paused") {
    ui.pauseButton.innerHTML = '<i class="fa-solid fa-pause" aria-hidden="true"></i> Pause';
    startGame();
  }
}

function handleMainAction() {
  if (state === "ready" || state === "game-over" || state === "won") {
    beginFreshGame();
  } else if (state === "level-complete") {
    levelIndex += 1;
    newLevel();
    startGame();
  } else if (state === "paused") {
    togglePause();
  }
}

function draw() {
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#111a14";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.strokeStyle = "rgb(180 210 180 / 5%)";
  context.lineWidth = 1;
  for (let x = 0; x <= COLUMNS; x += 1) {
    context.beginPath();
    context.moveTo(x * CELL_SIZE + 0.5, 0);
    context.lineTo(x * CELL_SIZE + 0.5, canvas.height);
    context.stroke();
  }
  for (let y = 0; y <= ROWS; y += 1) {
    context.beginPath();
    context.moveTo(0, y * CELL_SIZE + 0.5);
    context.lineTo(canvas.width, y * CELL_SIZE + 0.5);
    context.stroke();
  }

  currentLevel().obstacles.forEach((part) => drawCell(part, "#66745e", 5));
  snake.forEach((part, index) => drawCell(part, index === 0 ? "#c8ff83" : "#91d852", index === 0 ? 7 : 6));
  if (food) drawFood(food);
}

function drawCell(part, color, radius) {
  const inset = 2;
  const x = part.x * CELL_SIZE + inset;
  const y = part.y * CELL_SIZE + inset;
  const size = CELL_SIZE - inset * 2;
  context.fillStyle = color;
  context.beginPath();
  context.roundRect(x, y, size, size, radius);
  context.fill();
}

function drawFood(part) {
  const centerX = part.x * CELL_SIZE + CELL_SIZE / 2;
  const centerY = part.y * CELL_SIZE + CELL_SIZE / 2 + 1;
  context.fillStyle = "#ff766c";
  context.beginPath();
  context.arc(centerX, centerY, 7, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#b7f36b";
  context.beginPath();
  context.ellipse(centerX + 3, centerY - 8, 3.5, 1.8, -.55, 0, Math.PI * 2);
  context.fill();
}

document.addEventListener("keydown", (event) => {
  const nextDirection = KEY_DIRECTIONS[event.key];
  if (nextDirection) {
    event.preventDefault();
    requestDirection(nextDirection);
  }
  if (event.key === " " && (state === "ready" || state === "paused")) {
    event.preventDefault();
    handleMainAction();
  }
  if (event.key === "Escape" && state === "playing") togglePause();
});

ui.mainAction.addEventListener("click", handleMainAction);
ui.pauseButton.addEventListener("click", togglePause);
document.querySelectorAll(".direction-button").forEach((button) => {
  button.addEventListener("click", () => requestDirection(button.dataset.direction));
});

canvas.addEventListener("touchstart", (event) => {
  const touch = event.changedTouches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
}, { passive: true });

canvas.addEventListener("touchend", (event) => {
  if (!touchStart) return;
  const touch = event.changedTouches[0];
  const deltaX = touch.clientX - touchStart.x;
  const deltaY = touch.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 18) return;
  requestDirection(Math.abs(deltaX) > Math.abs(deltaY)
    ? (deltaX > 0 ? "right" : "left")
    : (deltaY > 0 ? "down" : "up"));
}, { passive: true });

newLevel();
setOverlay("PRÊT·E À JOUER ?", "À toi de jouer.", "Ramasse 4 pommes pour passer le niveau.", "Lancer la partie", "↗");
