const screens = {
  start: document.getElementById("start"),
  game: document.getElementById("game"),
  over: document.getElementById("over")
};

const dino = document.getElementById("dino");
const scoreEl = document.getElementById("score");
const highEl = document.getElementById("high");
const shield = document.getElementById("shield");
const multiplierEl = document.getElementById("multiplier");
const comboEl = document.getElementById("combo");
const powerupsDisplay = document.getElementById("powerupsDisplay");

let y = 20;
let velocity = 0;
let gravity = 0.7;
let score = 0;
let highScore = localStorage.getItem("dinoClassicHigh") || 0;
let running = false;
let obstacleTimer;
let powerupTimer;
let spawnRate = 2000;
let obstacleSpeed = 5;

// Advanced mechanics
let combo = 0;
let multiplier = 1;
let doubleJumpAvailable = false;
let hasShield = false;
let speedBoost = 1;
let shieldTimer = null;
let speedBoostTimer = null;
let multiplierTimer = null;

highEl.textContent = highScore;

function show(screen) {
  Object.values(screens).forEach(s => s.classList.remove("active"));
  screens[screen].classList.add("active");
}

function startGame() {
  score = 0;
  y = 20;
  velocity = 0;
  running = true;
  combo = 0;
  multiplier = 1;
  spawnRate = 2000;
  obstacleSpeed = 5;
  doubleJumpAvailable = false;
  hasShield = false;
  speedBoost = 1;

  scoreEl.textContent = 0;
  comboEl.textContent = 0;
  multiplierEl.textContent = "x1";

  document.querySelectorAll(".obstacle").forEach(o => o.remove());
  document.querySelectorAll(".powerup").forEach(p => p.remove());
  clearInterval(shieldTimer);
  clearInterval(speedBoostTimer);
  clearInterval(multiplierTimer);
  
  show("game");

  obstacleTimer = setInterval(spawnObstacle, spawnRate);
  powerupTimer = setInterval(spawnPowerup, 5000);
  requestAnimationFrame(update);
}

function restart() {
  show("start");
}

function jump() {
  if (!running) return;
  
  if (y === 20) {
    // On ground, jump normally
    velocity = 12;
    doubleJumpAvailable = true;
  } else if (doubleJumpAvailable) {
    // In air, use double jump
    velocity = 12;
    doubleJumpAvailable = false;
    showFloatingText("Double Jump!", "#ff00ff");
  }
}

document.addEventListener("click", jump);
document.addEventListener("keydown", e => {
  if (e.code === "Space") jump();
});

function update() {
  if (!running) return;

  velocity -= gravity;
  y += velocity;

  if (y < 20) { // hit the ground
    y = 20;
    velocity = 0;
  }

  dino.style.bottom = y + "px";
  requestAnimationFrame(update);
}

function spawnObstacle() {
  if (!running) return;

  const obstacle = document.createElement("div");
  obstacle.className = "obstacle";
  
  // Varying obstacle types based on difficulty
  const rand = Math.random();
  if (rand > 0.6) {
    obstacle.classList.add("tall");
  } else if (rand > 0.3) {
    obstacle.classList.add("flying");
  }
  
  obstacle.style.left = "600px";
  document.querySelector(".world").appendChild(obstacle);

  let x = 600;
  const move = setInterval(() => {
    if (!running) return clearInterval(move);

    x -= (5 + obstacleSpeed * speedBoost);
    obstacle.style.left = x + "px";

    if (x < -20) {
      clearInterval(move);
      obstacle.remove();
      combo++;
      multiplier = 1 + Math.floor(combo / 5) * 0.5;
      const points = Math.floor(1 * multiplier);
      score += points;
      scoreEl.textContent = score;
      comboEl.textContent = combo;
      multiplierEl.textContent = "x" + multiplier.toFixed(1);
      showFloatingText("+" + points, "#00ff00");
    }

    // Collision detection - accurate bounding box collision
    const dinoSize = 40;
    const dinoLeft = 50;
    const dinoRight = 90;
    const dinoBottom = y;
    const dinoTop = y + dinoSize;
    
    const obstacleSize = obstacle.classList.contains("tall") ? 60 : obstacle.classList.contains("flying") ? 20 : 40;
    const minY = obstacle.classList.contains("flying") ? 100 : 20;
    const obstacleWidth = 20;
    const obstacleLeft = x;
    const obstacleRight = x + obstacleWidth;
    const obstacleBottom = minY;
    const obstacleTop = minY + obstacleSize;

    // Ranges overlap if: A.left < B.right AND A.right > B.left AND A.bottom < B.top AND A.top > B.bottom
    const isColliding = dinoLeft < obstacleRight && dinoRight > obstacleLeft && dinoBottom < obstacleTop && dinoTop > obstacleBottom;

    if (isColliding) {
      if (hasShield) {
        hasShield = false;
        shield.classList.remove("active");
        clearInterval(shieldTimer);
        showFloatingText("Shield Broken!", "#ff0000");
        clearInterval(move);
        obstacle.remove();
      } else {
        endGame();
        clearInterval(move);
      }
    }
  }, 20);

  // Progressive difficulty
  if (score % 10 === 0 && spawnRate > 1000) {
    clearInterval(obstacleTimer);
    spawnRate -= 100;
    obstacleTimer = setInterval(spawnObstacle, spawnRate);
  }
}

function endGame() {
  running = false;
  clearInterval(obstacleTimer);
  clearInterval(powerupTimer);
  clearInterval(shieldTimer);
  clearInterval(speedBoostTimer);
  clearInterval(multiplierTimer);

  if (score > highScore) {
    highScore = score;
    localStorage.setItem("dinoClassicHigh", highScore);
  }

  document.getElementById("finalScore").textContent = score;
  document.getElementById("finalHigh").textContent = highScore;
  show("over");
}

// Power-up system
function spawnPowerup() {
  if (!running) return;

  const powerup = document.createElement("div");
  const types = ["shield-powerup", "speed-powerup", "multiplier-powerup"];
  const type = types[Math.floor(Math.random() * types.length)];
  powerup.className = "powerup " + type;
  powerup.style.left = "600px";

  document.querySelector(".world").appendChild(powerup);

  let x = 600;
  const move = setInterval(() => {
    if (!running) return clearInterval(move);

    x -= (5 + obstacleSpeed * speedBoost);
    powerup.style.left = x + "px";

    if (x < -30) {
      clearInterval(move);
      powerup.remove();
    }

    // Collision with dino
    if (x < 90 && x > 50 && y < 60) {
      clearInterval(move);
      powerup.remove();

      if (type === "shield-powerup") {
        activateShield();
      } else if (type === "speed-powerup") {
        activateSpeedBoost();
      } else if (type === "multiplier-powerup") {
        activateMultiplier();
      }
    }
  }, 20);
}

function activateShield() {
  hasShield = true;
  shield.classList.add("active");
  showFloatingText("Shield!", "#00ff00");
  
  clearInterval(shieldTimer);
  shieldTimer = setTimeout(() => {
    if (hasShield) {
      hasShield = false;
      shield.classList.remove("active");
    }
  }, 10000);
  
  updatePowerupsDisplay();
}

function activateSpeedBoost() {
  speedBoost = 1.5;
  showFloatingText("Speed Boost!", "#ffff00");
  
  clearInterval(speedBoostTimer);
  speedBoostTimer = setTimeout(() => {
    speedBoost = 1;
  }, 8000);
  
  updatePowerupsDisplay();
}

function activateMultiplier() {
  multiplier = multiplier * 2;
  multiplierEl.textContent = "x" + multiplier.toFixed(1);
  showFloatingText("2x Multiplier!", "#ff00ff");
  
  clearInterval(multiplierTimer);
  multiplierTimer = setTimeout(() => {
    multiplier = Math.max(1, multiplier / 2);
    multiplierEl.textContent = "x" + multiplier.toFixed(1);
  }, 7000);
  
  updatePowerupsDisplay();
}

function updatePowerupsDisplay() {
  powerupsDisplay.innerHTML = "";
  
  if (hasShield) {
    const item = document.createElement("div");
    item.className = "powerup-item shield";
    item.textContent = "🛡️ Shield";
    powerupsDisplay.appendChild(item);
  }
  
  if (speedBoost > 1) {
    const item = document.createElement("div");
    item.className = "powerup-item speed";
    item.textContent = "⚡ Boost";
    powerupsDisplay.appendChild(item);
  }
  
  if (multiplier > 1.5) {
    const item = document.createElement("div");
    item.className = "powerup-item multiplier";
    item.textContent = "⭐ Bonus";
    powerupsDisplay.appendChild(item);
  }
}

function showFloatingText(text, color) {
  const floatingText = document.createElement("div");
  floatingText.className = "floating-text";
  floatingText.textContent = text;
  floatingText.style.color = color;
  floatingText.style.left = (50 + 20) + "px";
  floatingText.style.bottom = (y + 40) + "px";
  
  document.querySelector(".world").appendChild(floatingText);
  
  setTimeout(() => floatingText.remove(), 1000);
}
