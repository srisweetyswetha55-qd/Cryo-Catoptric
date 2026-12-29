/**
 * Tutorial Vault Environment:
 * Renders frozen walls, industrial structures, solar receivers,
 * and atmospheric cryogenic background effects.
 */
export class VaultEnvironment {
  constructor() {
    this.particles = [];
    this.particleCount = 55;
    this.time = 0;
    this._initialized = false;
    this.receiverStates = {
      'SR-01': { charge: 0, activated: false },
      'SR-02': { charge: 0, activated: false },
    };
  }

  /**
   * Resets all solar receiver activation states.
   */
  resetReceivers() {
    for (const key of Object.keys(this.receiverStates)) {
      this.receiverStates[key].charge = 0;
      this.receiverStates[key].activated = false;
    }
  }

  /**
   * Updates receiver charge based on active beam hits.
   * @param {number} dt
   * @param {Set<string>} hitReceivers
   */
  updateReceivers(dt, hitReceivers) {
    const chargeRate = 0.85; // ~1.2s of beam contact to activate
    for (const [label, state] of Object.entries(this.receiverStates)) {
      if (state.activated) continue;
      if (hitReceivers.has(label)) {
        state.charge = Math.min(1, state.charge + dt * chargeRate);
        if (state.charge >= 1) {
          state.activated = true;
        }
      } else {
        state.charge = Math.max(0, state.charge - dt * 0.25);
      }
    }
  }

  /**
   * Returns count of activated receivers and total receivers.
   */
  getActivationProgress() {
    const values = Object.values(this.receiverStates);
    const activated = values.filter((s) => s.activated).length;
    return { activated, total: values.length };
  }

  /**
   * Initializes cryogenic dust/frost particles within the given bounds.
   * @param {number} width
   * @param {number} height
   */
  _initParticles(width, height) {
    this.particles = [];
    for (let i = 0; i < this.particleCount; i++) {
      this.particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.8 + Math.random() * 2.2,
        vx: -8 + Math.random() * 16,
        vy: 10 + Math.random() * 22,
        alpha: 0.15 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this._initialized = true;
  }

  /**
   * Updates atmospheric particles and animations.
   * @param {number} dt
   * @param {number} width
   * @param {number} height
   */
  update(dt, width, height) {
    this.time += dt;
    if (!this._initialized && width > 0 && height > 0) {
      this._initParticles(width, height);
    }

    for (const p of this.particles) {
      p.x += (p.vx + Math.sin(this.time * 0.8 + p.phase) * 6) * dt;
      p.y += p.vy * dt;

      if (p.y > height + 10) {
        p.y = -10;
        p.x = Math.random() * width;
      }
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;
    }
  }

  /**
   * Renders the full tutorial vault environment.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    if (!this._initialized && width > 0 && height > 0) {
      this._initParticles(width, height);
    }

    this._drawBackground(ctx, width, height);
    this._drawIndustrialStructures(ctx, width, height);
    this._drawFrozenWalls(ctx, width, height);
    this._drawSolarReceivers(ctx, width, height);
    this._drawCryoAtmosphere(ctx, width, height);
  }

  _drawBackground(ctx, width, height) {
    // Deep subterranean vault gradient
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.1,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.75
    );
    bgGrad.addColorStop(0, '#0c2036');
    bgGrad.addColorStop(0.55, '#071424');
    bgGrad.addColorStop(1, '#040a12');

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle floor/wall panel grid
    const gridSize = 64;
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 210, 240, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawIndustrialStructures(ctx, width, height) {
    ctx.save();

    // Overhead cryo-conduit pipes
    const pipeY = Math.max(54, height * 0.1);
    ctx.fillStyle = '#13263a';
    ctx.fillRect(0, pipeY, width, 14);
    ctx.fillStyle = 'rgba(140, 230, 255, 0.18)';
    ctx.fillRect(0, pipeY + 2, width, 3);

    // Pipe flange joints
    ctx.fillStyle = '#1c3752';
    for (let x = 80; x < width; x += 160) {
      ctx.fillRect(x - 6, pipeY - 4, 12, 22);
    }

    // Vertical support pillars
    const pillarPositions = [width * 0.22, width * 0.78];
    for (const px of pillarPositions) {
      const pw = 26;
      const grad = ctx.createLinearGradient(px - pw / 2, 0, px + pw / 2, 0);
      grad.addColorStop(0, '#0a1624');
      grad.addColorStop(0.5, '#162d44');
      grad.addColorStop(1, '#09131f');

      ctx.fillStyle = grad;
      ctx.fillRect(px - pw / 2, 0, pw, height);

      // Pillar rivets/cross-bracing
      ctx.strokeStyle = 'rgba(125, 226, 255, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px - pw / 2, 0, pw, height);
    }

    ctx.restore();
  }

  /**
   * Returns wall thickness and interior baffle rectangles for collision checks.
   * @param {number} width
   * @param {number} height
   */
  getCollisionBounds(width, height) {
    const wallThickness = Math.max(22, Math.min(width, height) * 0.035);
    const baffles = [
      { x: width * 0.34, y: height * 0.28, w: 22, h: height * 0.28 },
      { x: width * 0.64, y: height * 0.44, w: 22, h: height * 0.28 },
    ];
    return { wallThickness, width, height, baffles };
  }

  _drawFrozenWalls(ctx, width, height) {
    ctx.save();
    const { wallThickness, baffles } = this.getCollisionBounds(width, height);

    // Outer vault perimeter walls
    ctx.fillStyle = '#0f2338';
    ctx.fillRect(0, 0, width, wallThickness); // Top
    ctx.fillRect(0, height - wallThickness, width, wallThickness); // Bottom
    ctx.fillRect(0, 0, wallThickness, height); // Left
    ctx.fillRect(width - wallThickness, 0, wallThickness, height); // Right

    // Frosted inner rim highlight
    ctx.strokeStyle = 'rgba(168, 240, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      wallThickness,
      wallThickness,
      width - wallThickness * 2,
      height - wallThickness * 2
    );

    for (const b of baffles) {
      ctx.fillStyle = '#132c45';
      ctx.fillRect(b.x, b.y, b.w, b.h);

      // Ice crust sheen
      const iceGrad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      iceGrad.addColorStop(0, 'rgba(168, 240, 255, 0.35)');
      iceGrad.addColorStop(0.5, 'rgba(92, 225, 230, 0.12)');
      iceGrad.addColorStop(1, 'rgba(168, 240, 255, 0.28)');
      ctx.strokeStyle = iceGrad;
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    }

    ctx.restore();
  }

  /**
   * Returns solar receiver descriptors for rendering and beam collision.
   * @param {number} width
   * @param {number} height
   */
  getSolarReceivers(width, height) {
    return [
      { x: width * 0.84, y: height * 0.26, radius: 24, label: 'SR-01' },
      { x: width * 0.84, y: height * 0.72, radius: 24, label: 'SR-02' },
    ];
  }

  _drawSolarReceivers(ctx, width, height) {
    const receivers = this.getSolarReceivers(width, height);

    const pulse = 0.65 + 0.35 * Math.sin(this.time * 2.6);

    ctx.save();
    for (const r of receivers) {
      const state = this.receiverStates[r.label] || { charge: 0, activated: false };

      // Outer housing ring
      ctx.beginPath();
      ctx.arc(r.x, r.y, 24, 0, Math.PI * 2);
      ctx.fillStyle = state.activated ? '#183b4e' : '#102438';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = state.activated ? '#ffe999' : 'rgba(125, 226, 255, 0.55)';
      ctx.stroke();

      // Charge progress arc
      if (state.charge > 0) {
        ctx.beginPath();
        ctx.arc(r.x, r.y, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.charge);
        ctx.lineWidth = 3;
        ctx.strokeStyle = state.activated ? '#ffe999' : '#5ce1e6';
        ctx.stroke();
      }

      // Photovoltaic / cryo-solar core glow
      const glow = ctx.createRadialGradient(r.x, r.y, 2, r.x, r.y, state.activated ? 26 : 20);
      glow.addColorStop(0, `rgba(255, 230, 140, ${(state.activated ? 1 : 0.85) * pulse})`);
      glow.addColorStop(0.5, `rgba(92, 225, 230, ${(state.activated ? 0.65 : 0.45) * pulse})`);
      glow.addColorStop(1, 'rgba(92, 225, 230, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(r.x, r.y, state.activated ? 26 : 20, 0, Math.PI * 2);
      ctx.fill();

      // Core node
      ctx.beginPath();
      ctx.arc(r.x, r.y, state.activated ? 9 : 7, 0, Math.PI * 2);
      ctx.fillStyle = state.activated ? '#fff6cc' : '#ffe999';
      ctx.fill();
    }
    ctx.restore();
  }

  _drawCryoAtmosphere(ctx, width, height) {
    ctx.save();

    // Drifting frost particles
    for (const p of this.particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(185, 245, 255, ${p.alpha})`;
      ctx.fill();
    }

    // Subtle cold mist vignette at the bottom
    const mistGrad = ctx.createLinearGradient(0, height * 0.72, 0, height);
    mistGrad.addColorStop(0, 'rgba(92, 225, 230, 0)');
    mistGrad.addColorStop(1, 'rgba(120, 225, 255, 0.08)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, height * 0.72, width, height * 0.28);

    ctx.restore();
  }
}
