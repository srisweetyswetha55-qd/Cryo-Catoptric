/**
 * Tutorial Vault Environment:
 * Renders frozen walls, industrial structures, solar receivers,
 * and atmospheric cryogenic background effects.
 */
export class VaultEnvironment {
  constructor() {
    this.level = 1;
    this.particles = [];
    this.particleCount = 55;
    this.time = 0;
    this._initialized = false;
    this.receiverStates = {};
    this.heatBarriers = [];
    this.resetReceivers();
  }

  /**
   * Sets the active vault level (1 = Tutorial, 2 = Advanced, 3 = Thermal Vault).
   * @param {number} level
   */
  setLevel(level) {
    this.level = level;
    this.resetReceivers();
    this.heatBarriers =
      level === 3 || level === 5
        ? [
            { id: 'HB-1', rx: 0.45, ry: 0.25, w: 24, h: 0.26, heat: 0, melted: false },
            { id: 'HB-2', rx: 0.62, ry: 0.52, w: 24, h: 0.26, heat: 0, melted: false },
          ]
        : [];
    this.colorBarriers =
      level === 4 || level === 5
        ? [
            { id: 'CB-1', phaseOffset: 0, rx: 0.4, ry: 0.18, w: 20, h: 0.22 },
            { id: 'CB-2', phaseOffset: 3.5, rx: 0.58, ry: 0.42, w: 20, h: 0.22 },
            { id: 'CB-3', phaseOffset: 7.0, rx: 0.72, ry: 0.64, w: 20, h: 0.22 },
          ]
        : [];
  }

  /**
   * Resets all solar receiver activation states for the current level.
   */
  resetReceivers() {
    if (this.level === 5) {
      this.receiverStates = {
        'SR-01': { charge: 0, activated: false },
        'SR-02': { charge: 0, activated: false },
        'SR-03': { charge: 0, activated: false },
        'SR-04': { charge: 0, activated: false },
      };
    } else if (this.level >= 3) {
      this.receiverStates = {
        'SR-01': { charge: 0, activated: false },
        'SR-02': { charge: 0, activated: false },
        'SR-03': { charge: 0, activated: false },
      };
    } else if (this.level === 2) {
      this.receiverStates = {
        'SR-01': { charge: 0, activated: false },
        'SR-02': { charge: 0, activated: false },
        'SR-03': { charge: 0, activated: false },
      };
    } else {
      this.receiverStates = {
        'SR-01': { charge: 0, activated: false },
        'SR-02': { charge: 0, activated: false },
      };
    }
  }

  /**
   * Updates receiver charge based on active beam hits.
   * @param {number} dt
   * @param {Set<string>} hitReceivers
   */
  updateReceivers(dt, hitReceivers) {
    const chargeRate = 0.85; // ~1.2s of beam contact to activate
    const labels = Object.keys(this.receiverStates);
    for (let i = 0; i < labels.length; i++) {
      const label = labels[i];
      const state = this.receiverStates[label];
      if (state.activated) continue;

      // In Level 4, receiver only charges when its linked barrier is in CYAN phase.
      // In Level 5, receivers must be activated sequentially (SR-01 -> SR-02 -> SR-03 -> SR-04).
      let canCharge = true;
      if (this.level === 4 && this.colorBarriers[i]) {
        canCharge = this._getBarrierPhase(this.colorBarriers[i]).name === 'CYAN';
      } else if (this.level === 5 && i > 0) {
        canCharge = this.receiverStates[labels[i - 1]].activated;
      }

      if (hitReceivers.has(label) && canCharge) {
        state.charge = Math.min(1, state.charge + dt * chargeRate);
        if (state.charge >= 1) {
          state.activated = true;
        }
      } else {
        state.charge = Math.max(0, state.charge - dt * 0.25);
      }
    }

    // Heat-transfer pathway: distribute concentrated heat from activated receivers to adjacent ones
    for (let i = 0; i < labels.length - 1; i++) {
      const src = this.receiverStates[labels[i]];
      const dst = this.receiverStates[labels[i + 1]];
      if (src.activated && !dst.activated) {
        dst.charge = Math.min(1, dst.charge + dt * 0.28);
        if (dst.charge >= 1) dst.activated = true;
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
   * Returns count of melted heat-sensitive barriers.
   */
  getThermalProgress() {
    const melted = this.heatBarriers.filter((b) => b.melted).length;
    return { melted, total: this.heatBarriers.length };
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
    this._drawFrostFractures(ctx, width, height);
    this._drawOverheatZones(ctx, width, height);
    this._drawIndustrialStructures(ctx, width, height);
    this._drawFrozenMachinery(ctx, width, height);
    this._drawFrozenWalls(ctx, width, height);
    this._drawHeatBarriers(ctx, width, height);
    this._drawColorBarriers(ctx, width, height);
    this._drawHeatPathways(ctx, width, height);
    this._drawRelayReflectors(ctx, width, height);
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
    let baffles;
    if (this.level === 5) {
      // Interconnected chambers with optical apertures + moving cryo-bulkheads
      const osc = Math.sin(this.time * 1.8) * height * 0.12;
      baffles = [
        { x: width * 0.32, y: height * 0.08, w: 22, h: height * 0.32 },
        { x: width * 0.32, y: height * 0.58, w: 22, h: height * 0.34 },
        { x: width * 0.5, y: height * 0.38 + osc, w: 20, h: height * 0.22 },
        { x: width * 0.66, y: height * 0.12, w: 22, h: height * 0.28 },
        { x: width * 0.66, y: height * 0.62, w: 22, h: height * 0.3 },
      ];
      for (const hb of this.heatBarriers) {
        if (!hb.melted) {
          baffles.push({ x: width * hb.rx, y: height * hb.ry, w: hb.w, h: height * hb.h });
        }
      }
      for (const cb of this.colorBarriers || []) {
        if (this._getBarrierPhase(cb).name !== 'CYAN') {
          baffles.push({ x: width * cb.rx, y: height * cb.ry, w: cb.w, h: height * cb.h });
        }
      }
    } else if (this.level === 4) {
      const osc1 = Math.sin(this.time * 1.6) * height * 0.14;
      const osc2 = Math.cos(this.time * 1.3) * height * 0.14;
      baffles = [
        { x: width * 0.3, y: height * 0.35 + osc1, w: 22, h: height * 0.22 },
        { x: width * 0.5, y: height * 0.45 + osc2, w: 22, h: height * 0.22 },
      ];
      for (const cb of this.colorBarriers || []) {
        const phase = this._getBarrierPhase(cb);
        if (phase.name !== 'CYAN') {
          baffles.push({ x: width * cb.rx, y: height * cb.ry, w: cb.w, h: height * cb.h });
        }
      }
    } else if (this.level === 3) {
      baffles = [
        { x: width * 0.28, y: height * 0.45, w: 22, h: height * 0.3 },
      ];
      for (const hb of this.heatBarriers) {
        if (!hb.melted) {
          baffles.push({ x: width * hb.rx, y: height * hb.ry, w: hb.w, h: height * hb.h });
        }
      }
    } else if (this.level === 2) {
      baffles = [
        { x: width * 0.28, y: height * 0.18, w: 22, h: height * 0.28 },
        { x: width * 0.48, y: height * 0.52, w: 22, h: height * 0.3 },
        { x: width * 0.68, y: height * 0.22, w: 22, h: height * 0.32 },
      ];
    } else {
      baffles = [
        { x: width * 0.34, y: height * 0.28, w: 22, h: height * 0.28 },
        { x: width * 0.64, y: height * 0.44, w: 22, h: height * 0.28 },
      ];
    }
    return { wallThickness, width, height, baffles };
  }

  /**
   * Updates heat-sensitive barriers when struck by the solar beam.
   * @param {number} dt
   * @param {Array<{x2:number, y2:number}>} beamSegments
   * @param {number} width
   * @param {number} height
   */
  updateThermalElements(dt, beamSegments, width, height) {
    for (const hb of this.heatBarriers) {
      if (hb.melted) continue;
      const bx = width * hb.rx;
      const by = height * hb.ry;
      const bh = height * hb.h;
      const hit = beamSegments.some(
        (s) => s.x2 >= bx - 6 && s.x2 <= bx + hb.w + 6 && s.y2 >= by - 6 && s.y2 <= by + bh + 6
      );
      if (hit) {
        hb.heat = Math.min(1, hb.heat + dt * 0.65);
        if (hb.heat >= 1) hb.melted = true;
      } else {
        hb.heat = Math.max(0, hb.heat - dt * 0.15);
      }
    }
  }

  _drawFrozenMachinery(ctx, width, height) {
    if (this.level !== 3 && this.level !== 5) return;
    const turbines =
      this.level === 5
        ? [
            { x: width * 0.18, y: height * 0.2 },
            { x: width * 0.5, y: height * 0.5 },
            { x: width * 0.78, y: height * 0.2 },
            { x: width * 0.78, y: height * 0.8 },
          ]
        : [
            { x: width * 0.2, y: height * 0.22 },
            { x: width * 0.76, y: height * 0.22 },
          ];
    ctx.save();
    for (const t of turbines) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(this.time * 0.6);
      ctx.strokeStyle = 'rgba(125, 226, 255, 0.35)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(20, 0);
        ctx.stroke();
      }
      ctx.restore();

      // Thermal indicator ring
      ctx.beginPath();
      ctx.arc(t.x, t.y, 24, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 160, 80, 0.4)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawHeatPathways(ctx, width, height) {
    const receivers = this.getSolarReceivers(width, height);
    if (receivers.length < 2) return;

    ctx.save();
    for (let i = 0; i < receivers.length - 1; i++) {
      const a = receivers[i];
      const b = receivers[i + 1];
      const srcState = this.receiverStates[a.label];
      const active = srcState && srcState.activated;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineWidth = active ? 5 : 3;
      ctx.strokeStyle = active
        ? 'rgba(255, 195, 75, 0.75)'
        : 'rgba(92, 225, 230, 0.2)';
      ctx.stroke();
    }
    ctx.restore();
  }

  _getBarrierPhase(cb) {
    const cycleDuration = 10.5; // 3.5s Red, 3.5s Amber, 3.5s Cyan
    const t = (this.time + cb.phaseOffset) % cycleDuration;
    if (t < 3.5) {
      return { name: 'RED', color: '#ff5268', alpha: 0.65, progress: t / 3.5 };
    }
    if (t < 7.0) {
      return { name: 'AMBER', color: '#ffb84d', alpha: 0.55, progress: (t - 3.5) / 3.5 };
    }
    return { name: 'CYAN', color: '#5ce1e6', alpha: 0.18, progress: (t - 7.0) / 3.5 };
  }

  _drawColorBarriers(ctx, width, height) {
    if (!this.colorBarriers || this.colorBarriers.length === 0) return;
    ctx.save();
    for (const cb of this.colorBarriers) {
      const phase = this._getBarrierPhase(cb);
      const x = width * cb.rx;
      const y = height * cb.ry;
      const h = height * cb.h;

      ctx.globalAlpha = phase.alpha;
      ctx.fillStyle = phase.color;
      ctx.fillRect(x, y, cb.w, h);

      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = phase.color;
      ctx.lineWidth = 2.5;
      if (phase.name === 'CYAN') {
        ctx.setLineDash([5, 5]);
      }
      ctx.strokeRect(x, y, cb.w, h);
      ctx.setLineDash([]);

      // Synchronized phase indicator pip
      ctx.fillStyle = phase.color;
      ctx.beginPath();
      ctx.arc(x + cb.w / 2, y - 10, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawHeatBarriers(ctx, width, height) {
    if (this.heatBarriers.length === 0) return;
    ctx.save();
    for (const hb of this.heatBarriers) {
      if (hb.melted) continue;
      const x = width * hb.rx;
      const y = height * hb.ry;
      const h = height * hb.h;
      const r = Math.floor(80 + hb.heat * 175);
      const g = Math.floor(210 - hb.heat * 90);
      const b = Math.floor(255 - hb.heat * 180);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.55)`;
      ctx.fillRect(x, y, hb.w, h);
      ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, hb.w, h);
    }
    ctx.restore();
  }

  /**
   * Returns stationary relay reflectors for advanced levels.
   */
  getRelayReflectors(width, height) {
    if (this.level === 5) {
      return [
        { x: width * 0.28, y: height * 0.45, angle: Math.PI * 0.15, radius: 32, arcSpan: Math.PI * 0.68 },
        { x: width * 0.56, y: height * 0.18, angle: Math.PI * 0.72, radius: 32, arcSpan: Math.PI * 0.68 },
        { x: width * 0.72, y: height * 0.48, angle: -Math.PI * 0.18, radius: 32, arcSpan: Math.PI * 0.68 },
      ];
    }
    if (this.level === 5) {
      // Interconnected chambers with optical apertures + moving cryo-bulkheads
      const osc = Math.sin(this.time * 1.8) * height * 0.12;
      baffles = [
        { x: width * 0.32, y: height * 0.08, w: 22, h: height * 0.32 },
        { x: width * 0.32, y: height * 0.58, w: 22, h: height * 0.34 },
        { x: width * 0.5, y: height * 0.38 + osc, w: 20, h: height * 0.22 },
        { x: width * 0.66, y: height * 0.12, w: 22, h: height * 0.28 },
        { x: width * 0.66, y: height * 0.62, w: 22, h: height * 0.3 },
      ];
      for (const hb of this.heatBarriers) {
        if (!hb.melted) {
          baffles.push({ x: width * hb.rx, y: height * hb.ry, w: hb.w, h: height * hb.h });
        }
      }
      for (const cb of this.colorBarriers || []) {
        if (this._getBarrierPhase(cb).name !== 'CYAN') {
          baffles.push({ x: width * cb.rx, y: height * cb.ry, w: cb.w, h: height * cb.h });
        }
      }
    } else if (this.level === 4) {
      return [
        { x: width * 0.36, y: height * 0.16, angle: Math.PI * 0.68, radius: 32, arcSpan: Math.PI * 0.68 },
        { x: width * 0.56, y: height * 0.82, angle: -Math.PI * 0.32, radius: 32, arcSpan: Math.PI * 0.68 },
        { x: width * 0.74, y: height * 0.2, angle: Math.PI * 0.78, radius: 32, arcSpan: Math.PI * 0.68 },
      ];
    }
    if (this.level !== 2) return [];
    return [
      { x: width * 0.42, y: height * 0.24, angle: Math.PI * 0.72, radius: 34, arcSpan: Math.PI * 0.68 },
      { x: width * 0.6, y: height * 0.76, angle: -Math.PI * 0.28, radius: 34, arcSpan: Math.PI * 0.68 },
    ];
  }

  /**
   * Returns overheating thermal exhaust zones for Level 3.
   */
  getOverheatZones(width, height) {
    if (this.level === 5) {
      return [
        { x: width * 0.42, y: height * 0.68, radius: 42 },
        { x: width * 0.74, y: height * 0.34, radius: 40 },
      ];
    }
    if (this.level !== 3) return [];
    return [
      { x: width * 0.36, y: height * 0.68, radius: 44 },
      { x: width * 0.72, y: height * 0.36, radius: 40 },
    ];
  }

  _drawOverheatZones(ctx, width, height) {
    const zones = this.getOverheatZones(width, height);
    if (zones.length === 0) return;

    const pulse = 0.7 + 0.3 * Math.sin(this.time * 4.5);
    ctx.save();
    for (const z of zones) {
      const grad = ctx.createRadialGradient(z.x, z.y, 4, z.x, z.y, z.radius);
      grad.addColorStop(0, `rgba(255, 95, 45, ${0.42 * pulse})`);
      grad.addColorStop(0.6, `rgba(255, 165, 60, ${0.22 * pulse})`);
      grad.addColorStop(1, 'rgba(255, 95, 45, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius * 0.65, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 140, 60, ${0.5 * pulse})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  /**
   * Returns dangerous frost fracture hazard zones.
   */
  getFrostFractures(width, height) {
    if (this.level === 5) {
      // Interconnected chambers with optical apertures + moving cryo-bulkheads
      const osc = Math.sin(this.time * 1.8) * height * 0.12;
      baffles = [
        { x: width * 0.32, y: height * 0.08, w: 22, h: height * 0.32 },
        { x: width * 0.32, y: height * 0.58, w: 22, h: height * 0.34 },
        { x: width * 0.5, y: height * 0.38 + osc, w: 20, h: height * 0.22 },
        { x: width * 0.66, y: height * 0.12, w: 22, h: height * 0.28 },
        { x: width * 0.66, y: height * 0.62, w: 22, h: height * 0.3 },
      ];
      for (const hb of this.heatBarriers) {
        if (!hb.melted) {
          baffles.push({ x: width * hb.rx, y: height * hb.ry, w: hb.w, h: height * hb.h });
        }
      }
      for (const cb of this.colorBarriers || []) {
        if (this._getBarrierPhase(cb).name !== 'CYAN') {
          baffles.push({ x: width * cb.rx, y: height * cb.ry, w: cb.w, h: height * cb.h });
        }
      }
    } else if (this.level === 4) {
      return [
        { x: width * 0.25, y: height * 0.65, radius: 38, rangeX: 55, rangeY: 25, speed: 1.4 },
        { x: width * 0.64, y: height * 0.3, radius: 38, rangeX: 25, rangeY: 60, speed: 1.2 },
      ];
    }
    if (this.level !== 2) return [];
    return [
      { x: width * 0.36, y: height * 0.72, radius: 46 },
      { x: width * 0.58, y: height * 0.32, radius: 42 },
      { x: width * 0.76, y: height * 0.56, radius: 44 },
    ];
  }

  _drawFrostFractures(ctx, width, height) {
    const fractures = this.getFrostFractures(width, height);
    if (fractures.length === 0) return;

    const pulse = 0.7 + 0.3 * Math.sin(this.time * 3.5);
    ctx.save();
    for (const f of fractures) {
      const grad = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, f.radius);
      grad.addColorStop(0, `rgba(255, 90, 120, ${0.32 * pulse})`);
      grad.addColorStop(0.6, `rgba(92, 225, 230, ${0.22 * pulse})`);
      grad.addColorStop(1, 'rgba(92, 225, 230, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();

      // Jagged fracture lines
      ctx.strokeStyle = `rgba(185, 245, 255, ${0.55 * pulse})`;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.lineTo(
          f.x + Math.cos(a) * f.radius * 0.55,
          f.y + Math.sin(a) * f.radius * 0.55
        );
        ctx.lineTo(
          f.x + Math.cos(a + 0.18) * f.radius * 0.9,
          f.y + Math.sin(a + 0.18) * f.radius * 0.9
        );
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawRelayReflectors(ctx, width, height) {
    const relays = this.getRelayReflectors(width, height);
    if (relays.length === 0) return;

    ctx.save();
    for (const r of relays) {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle);

      const startA = -r.arcSpan / 2;
      const endA = r.arcSpan / 2;

      ctx.beginPath();
      ctx.arc(0, 0, r.radius, startA, endA);
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1b3b58';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r.radius - 2, startA + 0.05, endA - 0.05);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#7de2ff';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#7de2ff';
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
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
    if (this.level === 5) {
      return [
        { x: width * 0.88, y: height * 0.18, radius: 22, label: 'SR-01' },
        { x: width * 0.88, y: height * 0.39, radius: 22, label: 'SR-02' },
        { x: width * 0.88, y: height * 0.61, radius: 22, label: 'SR-03' },
        { x: width * 0.88, y: height * 0.82, radius: 22, label: 'SR-04' },
      ];
    }
    if (this.level >= 2) {
      return [
        { x: width * 0.86, y: height * 0.22, radius: 24, label: 'SR-01' },
        { x: width * 0.86, y: height * 0.5, radius: 24, label: 'SR-02' },
        { x: width * 0.86, y: height * 0.78, radius: 24, label: 'SR-03' },
      ];
    }
    return [
      { x: width * 0.84, y: height * 0.26, radius: 24, label: 'SR-01' },
      { x: width * 0.84, y: height * 0.72, radius: 24, label: 'SR-02' },
    ];
  }

  _drawSolarReceivers(ctx, width, height) {
    const receivers = this.getSolarReceivers(width, height);

    const pulse = 0.65 + 0.35 * Math.sin(this.time * 2.6);

    ctx.save();
    for (let i = 0; i < receivers.length; i++) {
      const r = receivers[i];
      const state = this.receiverStates[r.label] || { charge: 0, activated: false };
      const linkedPhase =
        this.level === 4 && this.colorBarriers[i]
          ? this._getBarrierPhase(this.colorBarriers[i])
          : null;

      // Outer housing ring
      ctx.beginPath();
      ctx.arc(r.x, r.y, 24, 0, Math.PI * 2);
      ctx.fillStyle = state.activated ? '#183b4e' : '#102438';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = state.activated
        ? '#ffe999'
        : linkedPhase
          ? linkedPhase.color
          : 'rgba(125, 226, 255, 0.55)';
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
