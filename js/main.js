import { CanvasManager } from './canvas.js';
import { GameState, GameStateManager } from './state.js';
import { VaultEnvironment } from './vault.js';
import { ParabolicReflector } from './reflector.js';
import { SolarBeamSystem } from './beam.js';
import { FrostFractureSystem } from './fractures.js';

const canvasEl = document.getElementById('game-canvas');
const canvasManager = new CanvasManager(canvasEl);
const stateManager = new GameStateManager();
const vault = new VaultEnvironment();
const reflectors = [
  new ParabolicReflector(canvasManager.width * 0.16, canvasManager.height * 0.5, 'R-1'),
];
let activeReflectorIndex = 0;
const solarBeam = new SolarBeamSystem();
const fractureSystem = new FrostFractureSystem();
let transitionTimer = 0;
const TRANSITION_DURATION = 0.65;

function selectReflector(index) {
  if (index < 0 || index >= reflectors.length) return;
  activeReflectorIndex = index;
  reflectors.forEach((r, i) => {
    r.isSelected = i === activeReflectorIndex;
  });
}

// UI Overlays
const overlays = {
  [GameState.MENU]: document.getElementById('menu-overlay'),
  [GameState.PLAYING]: document.getElementById('hud-overlay'),
  [GameState.PAUSED]: document.getElementById('pause-overlay'),
  [GameState.GAME_OVER]: document.getElementById('gameover-overlay'),
};

const hudScore = document.getElementById('hud-score');
const hudLevel = document.getElementById('hud-level');
const hudObjective = document.getElementById('hud-objective');
const hudEnergy = document.getElementById('hud-energy');
const hudTemp = document.getElementById('hud-temp');
const finalScore = document.getElementById('final-score');
const finalLevel = document.getElementById('final-level');
const finalTime = document.getElementById('final-time');
const finalTemp = document.getElementById('final-temp');
const gameoverTitle = document.getElementById('gameover-title');
const btnNextLevel = document.getElementById('btn-next-level');

function syncOverlays(activeState) {
  for (const [state, el] of Object.entries(overlays)) {
    const isVisible = state === activeState;
    el.classList.toggle('hidden', !isVisible);
    el.setAttribute('aria-hidden', String(!isVisible));
  }
}

function updateHud(data) {
  hudScore.textContent = String(Math.floor(data.score));
  hudLevel.textContent = String(data.level);
  const { activated, total } = vault.getActivationProgress();
  if (data.level === 4) {
    const stage = activated < 2 ? 1 : 2;
    hudObjective.textContent = `Stage ${stage}/2 • Receivers: ${activated}/${total}`;
  } else if (data.level === 3) {
    const { melted, total: totalBarriers } = vault.getThermalProgress();
    hudObjective.textContent = `Melt: ${melted}/${totalBarriers} • Receivers: ${activated}/${total}`;
  } else {
    hudObjective.textContent = `Activate Receivers: ${activated} / ${total}`;
  }
  hudEnergy.textContent = `${Math.round(data.energy ?? 100)}%`;
  const temp = Math.round(data.temperature ?? -20);
  hudTemp.textContent = `${temp}°C`;
  hudTemp.style.color = temp >= 75 ? '#ff5268' : '';
}

function startNewRun(level = 1) {
  stateManager.resetSession();
  stateManager.data.level = level;
  stateManager.data.integrity = 100;
  stateManager.data.energy = 100;
  stateManager.data.temperature = -20;
  vault.setLevel(level);

  // Configure reflectors for the level
  reflectors.forEach((r) => r.destroy());
  reflectors.length = 0;
  if (level === 5) {
    reflectors.push(
      new ParabolicReflector(canvasManager.width * 0.14, canvasManager.height * 0.35, 'R-1'),
      new ParabolicReflector(canvasManager.width * 0.48, canvasManager.height * 0.22, 'R-2'),
      new ParabolicReflector(canvasManager.width * 0.52, canvasManager.height * 0.75, 'R-3')
    );
  } else if (level >= 2) {
    reflectors.push(
      new ParabolicReflector(canvasManager.width * 0.16, canvasManager.height * 0.35, 'R-1'),
      new ParabolicReflector(canvasManager.width * 0.52, canvasManager.height * 0.22, 'R-2')
    );
  } else {
    reflectors.push(
      new ParabolicReflector(canvasManager.width * 0.16, canvasManager.height * 0.5, 'R-1')
    );
  }
  selectReflector(0);
  fractureSystem.setZones(vault.getFrostFractures(canvasManager.width, canvasManager.height));
  transitionTimer = TRANSITION_DURATION;

  btnNextLevel.classList.add('hidden');
  stateManager.setState(GameState.PLAYING);
}

// Register State Behaviors
stateManager.registerState(GameState.MENU, {
  update(dt) {
    vault.update(dt, canvasManager.width, canvasManager.height);
  },
  render(ctx, width, height) {
    vault.render(ctx, width, height);
  },
});

stateManager.registerState(GameState.PLAYING, {
  update(dt, data) {
    data.elapsedTime += dt;
    const bounds = vault.getCollisionBounds(canvasManager.width, canvasManager.height);
    const receivers = vault.getSolarReceivers(canvasManager.width, canvasManager.height);
    const relays = vault.getRelayReflectors(canvasManager.width, canvasManager.height);

    vault.update(dt, canvasManager.width, canvasManager.height);
    fractureSystem.update(dt);

    const canOperate = (data.energy ?? 100) > 0.5;
    let anyActivity = false;
    for (const r of reflectors) {
      const activity = r.update(dt, bounds, canOperate);
      if (activity.isMoving || activity.isRotating) {
        anyActivity = true;
      }
    }

    // Power consumption & cryo-capacitor recharge
    const drainRate = data.level === 5 ? 16 : 12;
    const rechargeRate = data.level === 5 ? 5 : 8;
    if (anyActivity) {
      data.energy = Math.max(0, (data.energy ?? 100) - dt * drainRate);
    } else {
      data.energy = Math.min(100, (data.energy ?? 100) + dt * rechargeRate);
    }

    solarBeam.update(dt, canvasManager.width, canvasManager.height, [...reflectors, ...relays], bounds, receivers);
    vault.updateThermalElements(dt, solarBeam.segments, canvasManager.width, canvasManager.height);
    vault.updateReceivers(dt, solarBeam.hitReceivers);

    // Dynamic temperature control: beam concentration, reflector positioning, & environment
    const bounces = Math.max(0, solarBeam.segments.length - 1);
    const ambientTemp = data.level === 3 ? -25 : -40;
    let tempDelta = (ambientTemp - (data.temperature ?? -20)) * 0.18; // Environmental cooling
    if (anyActivity) tempDelta += 8;
    tempDelta += bounces * 7; // Solar beam concentration heat

    const overheatZones = vault.getOverheatZones(canvasManager.width, canvasManager.height);
    for (const r of reflectors) {
      if (fractureSystem.isOverlapping(r.x, r.y, r.radius)) {
        data.integrity = Math.max(0, (data.integrity ?? 100) - dt * 35);
        tempDelta -= 28; // Cryo-fracture rapid cooling
      }
      for (const oz of overheatZones) {
        if (Math.hypot(r.x - oz.x, r.y - oz.y) < oz.radius + r.radius * 0.45) {
          tempDelta += 32; // Overheating exhaust zone
        }
      }
    }
    data.temperature = Math.max(-45, Math.min(110, (data.temperature ?? -20) + tempDelta * dt));

    if (solarBeam.hitReceivers.size > 0) {
      data.score += dt * 100 * solarBeam.hitReceivers.size;
      data.energy = Math.min(100, (data.energy ?? 100) + dt * 10);
    }

    const { activated, total } = vault.getActivationProgress();
    const { melted } = vault.getThermalProgress();
    const level3Complete = data.level !== 3 || (activated >= total && melted >= 1);
    updateHud(data);

    const maxTemp = data.level === 5 ? 90 : 100;
    if ((data.integrity ?? 100) <= 0) {
      gameoverTitle.textContent = 'CRYO FRACTURE FAILURE';
      btnNextLevel.classList.add('hidden');
      stateManager.setState(GameState.GAME_OVER);
    } else if ((data.temperature ?? -20) >= maxTemp) {
      gameoverTitle.textContent = 'THERMAL OVERLOAD';
      btnNextLevel.classList.add('hidden');
      stateManager.setState(GameState.GAME_OVER);
    } else if (activated >= total && level3Complete) {
      gameoverTitle.textContent =
        data.level >= 5 ? 'ALL VAULTS CLEARED — VICTORY!' : `LEVEL ${data.level} COMPLETE`;
      btnNextLevel.classList.toggle('hidden', data.level >= 5);
      stateManager.setState(GameState.GAME_OVER);
    }
  },
  render(ctx, width, height) {
    vault.render(ctx, width, height);
    fractureSystem.render(ctx);
    solarBeam.render(ctx);
    for (const r of reflectors) {
      r.render(ctx);
    }
    if (transitionTimer > 0) {
      const alpha = transitionTimer / TRANSITION_DURATION;
      ctx.save();
      ctx.fillStyle = `rgba(6, 18, 32, ${alpha})`;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = `rgba(168, 240, 255, ${alpha})`;
      ctx.font = 'bold 28px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`ENTERING VAULT LEVEL ${stateManager.data.level}`, width / 2, height / 2);
      ctx.restore();
    }
  },
});

stateManager.registerState(GameState.PAUSED, {
  render(ctx, width, height) {
    vault.render(ctx, width, height);
    fractureSystem.render(ctx);
    solarBeam.render(ctx);
    for (const r of reflectors) {
      r.render(ctx);
    }
  },
});

stateManager.registerState(GameState.GAME_OVER, {
  onEnter(data) {
    finalScore.textContent = String(Math.floor(data.score));
    finalLevel.textContent = `${data.level} / 5`;
    finalTime.textContent = `${data.elapsedTime.toFixed(1)}s`;
    finalTemp.textContent = `${Math.round(data.temperature ?? -20)}°C`;
  },
  render(ctx, width, height) {
    vault.render(ctx, width, height);
  },
});

// State change listener
stateManager.subscribe((nextState) => {
  syncOverlays(nextState);
});

// UI Button Bindings
document.getElementById('btn-start').addEventListener('click', () => startNewRun(1));

btnNextLevel.addEventListener('click', () => startNewRun(stateManager.data.level + 1));

document.getElementById('btn-pause').addEventListener('click', () => {
  if (stateManager.currentState === GameState.PLAYING) {
    stateManager.setState(GameState.PAUSED);
  }
});

document.getElementById('btn-resume').addEventListener('click', () => {
  if (stateManager.currentState === GameState.PAUSED) {
    stateManager.setState(GameState.PLAYING);
  }
});

document.getElementById('btn-restart-pause').addEventListener('click', () => startNewRun(stateManager.data.level));

document.getElementById('btn-quit').addEventListener('click', () => {
  stateManager.setState(GameState.MENU);
});

document.getElementById('btn-restart').addEventListener('click', () => {
  const replayLevel = gameoverTitle.textContent.includes('VICTORY') ? 1 : stateManager.data.level;
  startNewRun(replayLevel);
});

document.getElementById('btn-menu').addEventListener('click', () => {
  stateManager.setState(GameState.MENU);
});

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (stateManager.currentState === GameState.PLAYING) {
      stateManager.setState(GameState.PAUSED);
    } else if (stateManager.currentState === GameState.PAUSED) {
      stateManager.setState(GameState.PLAYING);
    }
  } else if (e.key === 'Tab' && stateManager.currentState === GameState.PLAYING) {
    e.preventDefault();
    selectReflector((activeReflectorIndex + 1) % reflectors.length);
  } else if ((e.key === '1' || e.key === '2' || e.key === '3') && stateManager.currentState === GameState.PLAYING) {
    selectReflector(Number(e.key) - 1);
  } else if (e.key === ' ' || e.key === 'Enter') {
    if (stateManager.currentState === GameState.MENU) {
      e.preventDefault();
      startNewRun(1);
    }
  }
});

// Click on canvas to select a reflector
canvasEl.addEventListener('mousedown', (e) => {
  if (stateManager.currentState !== GameState.PLAYING) return;
  const rect = canvasEl.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const idx = reflectors.findIndex((r) => Math.hypot(mx - r.x, my - r.y) <= r.radius + 12);
  if (idx !== -1) {
    selectReflector(idx);
  }
});

// Main Game Loop
let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  if (transitionTimer > 0) {
    transitionTimer = Math.max(0, transitionTimer - dt);
  }

  stateManager.update(dt);
  canvasManager.clear();
  stateManager.render(canvasManager.ctx, canvasManager.width, canvasManager.height);

  requestAnimationFrame(gameLoop);
}

syncOverlays(stateManager.currentState);
requestAnimationFrame(gameLoop);
