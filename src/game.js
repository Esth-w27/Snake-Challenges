import { LEVELS } from "./levels.js";
import { loadBestApples, saveBestApples } from "./storage.js";

const CELL_SIZE = 24;
const COLUMNS = 25;
const ROWS = 20;
const MODES = {
  infinite: {
    name: "Infini",
    speed: 145,
    tip: "Carte vide, aucune limite de pommes : continue tant que tu évites les murs et ta queue.",
  },
  adventure: {
    name: "Aventure",
  },
};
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
  appleCount: document.querySelector("#apple-count"),
  bestCount: document.querySelector("#best-count"),
  levelNumber: document.querySelector("#level-number"),
  thirdStatLabel: document.querySelector("#third-stat-label"),
  modeButtons: document.querySelectorAll(".mode-button"),
  objectiveCard: document.querySelector("#objective-card"),
  tipCard: document.querySelector("#tip-card"),
  levelCard: document.querySelector("#level-card"),
  missionTitle: document.querySelector("#mission-title"),
  missionDescription: document.querySelector("#mission-description"),
  levelTip: document.querySelector("#level-tip"),
  progressCount: document.querySelector("#progress-count"),
  progressLabel: document.querySelector("#progress-label"),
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
let mode = "adventure";
let applesCollected = 0;
let bestApples = loadBestApples(mode);
let levelIndex = 0;
let levelProgress = 0;
let snake = [];
let food = null;
let direction = DIRECTIONS.right;
let queuedDirection = direction;
let lastStep = 0;
let touchStart = null;
let completedLevels = 0;

ui.bestCount.textContent = String(bestApples);

function currentLevel() {
  return mode === "adventure" ? LEVELS[levelIndex] : MODES.infinite;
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

function setModeButtonsDisabled(disabled) {
  ui.modeButtons.forEach((button) => {
    button.disabled = disabled;
  });
}

function updateUI() {
  const level = currentLevel();
  const isAdventure = mode === "adventure";
  ui.appleCount.textContent = String(applesCollected);
  ui.bestCount.textContent = String(bestApples);
  ui.thirdStatLabel.textContent = isAdventure ? "NIVEAU" : "MODE";
  ui.levelNumber.innerHTML = isAdventure
    ? `${String(levelIndex + 1).padStart(2, "0")} <span>/ ${String(LEVELS.length).padStart(2, "0")}</span>`
    : '<i class="fa-solid fa-infinity" aria-label="Sans limite"></i>';
  ui.objectiveCard.hidden = !isAdventure;
  ui.tipCard.hidden = !isAdventure;
  ui.levelCard.hidden = !isAdventure;
  ui.missionTitle.textContent = isAdventure ? level.name : "À toi de jouer";
  ui.missionDescription.textContent = isAdventure
    ? `Ramasse ${level.goal} pommes pour passer le niveau.`
    : "Ramasse autant de pommes que tu peux. Ici, pas de fin ni d'obstacles.";
  ui.levelTip.textContent = level.tip;
  ui.progressCount.textContent = `${levelProgress} / ${level.goal}`;
  ui.progressTrack.setAttribute("aria-valuemax", String(level.goal ?? 0));
  ui.progressTrack.setAttribute("aria-valuenow", String(levelProgress));
  ui.progressBar.style.width = `${level.goal ? Math.min(100, (levelProgress / level.goal) * 100) : 0}%`;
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
  levelProgress = 0;
  food = spawnFood();
  lastStep = 0;
  updateUI();
  draw();
}

function startGame() {
  state = "playing";
  ui.pauseButton.disabled = false;
  setModeButtonsDisabled(true);
  hideOverlay();
  lastStep = 0;
  requestAnimationFrame(gameLoop);
}

function beginFreshGame() {
  applesCollected = 0;
  levelIndex = 0;
  completedLevels = 0;
  newLevel();
  startGame();
}

function spawnFood() {
  const obstacles = mode === "adventure" ? currentLevel().obstacles : [];
  const occupied = new Set([
    ...snake.map((part) => `${part.x},${part.y}`),
    ...obstacles.map((part) => `${part.x},${part.y}`),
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
  if (timestamp - lastStep >= (currentLevel().speed ?? LEVELS[levelIndex].speed)) {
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
  const hitObstacle = mode === "adventure" && level.obstacles.some((part) => part.x === head.x && part.y === head.y);
  const eatsFood = food && head.x === food.x && head.y === food.y;
  const bodyToCheck = eatsFood ? snake : snake.slice(0, -1);
  const hitSelf = bodyToCheck.some((part) => part.x === head.x && part.y === head.y);

  if (hitWall || hitObstacle || hitSelf) {
    endGame();
    return;
  }

  snake.unshift(head);
  if (eatsFood) {
    applesCollected += 1;
    if (mode === "adventure") levelProgress += 1;
    if (applesCollected > bestApples) {
      bestApples = applesCollected;
      saveBestApples(bestApples, mode);
    }
    food = spawnFood();
    if (mode === "adventure" && levelProgress >= level.goal) {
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
  setModeButtonsDisabled(false);
  if (levelIndex === LEVELS.length - 1) {
    state = "won";
    ui.pauseButton.disabled = true;
    setOverlay("PARCOURS TERMINÉ", "Bien joué !", `Tu as terminé les 3 niveaux et mangé ${applesCollected} pommes.`, "Rejouer l'aventure", "fa-trophy");
  } else {
    state = "level-complete";
    ui.pauseButton.disabled = true;
    setOverlay("NIVEAU TERMINÉ", "Bien joué !", `${LEVELS[levelIndex + 1].name} t'attend. Prêt·e pour la suite ?`, "Continuer", "fa-circle-check");
  }
}

function endGame() {
  state = "game-over";
  ui.pauseButton.disabled = true;
  setModeButtonsDisabled(false);
  setOverlay("FIN DE PARTIE", "Aïe, collision !", `Tu as mangé ${applesCollected} pommes. Un autre essai ?`, "Recommencer", "fa-rotate-right");
}

function togglePause() {
  if (state === "playing") {
    state = "paused";
    setModeButtonsDisabled(false);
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

function selectMode(nextMode) {
  if (!MODES[nextMode] || nextMode === mode || state === "playing") return;
  mode = nextMode;
  bestApples = loadBestApples(mode);
  state = "ready";
  ui.pauseButton.disabled = true;
  setModeButtonsDisabled(false);
  ui.modeButtons.forEach((button) => {
    const isSelected = button.dataset.mode === mode;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
  applesCollected = 0;
  levelIndex = 0;
  completedLevels = 0;
  newLevel();
  if (mode === "infinite") {
    setOverlay("MODE INFINI", "La carte est à toi.", "Ramasse autant de pommes que tu peux. Prêt·e à commencer ?", "Lancer la partie", "fa-infinity");
  } else {
    setOverlay("MODE AVENTURE", "À toi de jouer.", "Ramasse 4 pommes pour passer le niveau.", "Lancer l'aventure", "fa-compass");
  }
}

function draw() {
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#f8fcfe";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.strokeStyle = "rgb(72 126 159 / 9%)";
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

  if (mode === "adventure") currentLevel().obstacles.forEach((part) => drawObstacle(part));
  drawSnake();
  if (food) drawFood(food);
}

function cellCenter(part) {
  return {
    x: part.x * CELL_SIZE + CELL_SIZE / 2,
    y: part.y * CELL_SIZE + CELL_SIZE / 2,
  };
}

function drawObstacle(part) {
  const inset = 3;
  const x = part.x * CELL_SIZE + inset;
  const y = part.y * CELL_SIZE + inset;
  const size = CELL_SIZE - inset * 2;
  context.fillStyle = "#d4e2eb";
  context.beginPath();
  context.roundRect(x, y, size, size, 6);
  context.fill();
  context.fillStyle = "rgb(255 255 255 / 75%)";
  context.beginPath();
  context.roundRect(x + 2, y + 2, size - 4, 3, 2);
  context.fill();
}

function drawSnake() {
  if (snake.length === 0) return;

  context.beginPath();
  const tail = cellCenter(snake[snake.length - 1]);
  context.moveTo(tail.x, tail.y);
  for (let index = snake.length - 2; index >= 0; index -= 1) {
    const point = cellCenter(snake[index]);
    context.lineTo(point.x, point.y);
  }
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = "#317eaa";
  context.lineWidth = 19;
  context.stroke();
  context.strokeStyle = "#67b8e3";
  context.lineWidth = 15;
  context.stroke();

  const head = cellCenter(snake[0]);
  const angle = Math.atan2(direction.y, direction.x);
  context.save();
  context.translate(head.x, head.y);
  context.rotate(angle);

  context.fillStyle = "#8bd0f1";
  context.beginPath();
  context.ellipse(2, 0, 10, 8.5, 0, 0, Math.PI * 2);
  context.fill();

  for (const side of [-1, 1]) {
    context.fillStyle = "#ffffff";
    context.beginPath();
    context.arc(3, side * 4.1, 2.4, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#24445a";
    context.beginPath();
    context.arc(4, side * 4.1, 1.2, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawFood(part) {
  const { x: centerX, y: centerY } = cellCenter(part);
  context.fillStyle = "#ff806f";
  context.beginPath();
  context.arc(centerX, centerY + 1, 7, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#3284b7";
  context.beginPath();
  context.ellipse(centerX + 3, centerY - 7, 3.5, 1.8, -0.55, 0, Math.PI * 2);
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
ui.modeButtons.forEach((button) => {
  button.addEventListener("click", () => selectMode(button.dataset.mode));
});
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
ui.modeButtons.forEach((button) => {
  const isSelected = button.dataset.mode === mode;
  button.classList.toggle("is-selected", isSelected);
  button.setAttribute("aria-pressed", String(isSelected));
});
updateUI();
setOverlay("PRÊT·E À JOUER ?", "À toi de jouer.", "Ramasse 4 pommes pour passer le niveau.", "Lancer la partie", "↗");
