/**
 * Animated Brittle Ice Frost Fracture System.
 * Fractures spread across designated hazard areas over time,
 * rendering branching crystalline cracks and pulsing cryo-hazard zones.
 */
export class FrostFractureSystem {
  constructor() {
    this.zones = [];
    this.time = 0;
  }

  /**
   * Initializes fracture zones for the current level.
   * @param {Array<{x:number, y:number, radius:number}>} descriptors
   */
  setZones(descriptors) {
    this.time = 0;
    this.zones = descriptors.map((d, i) => ({
      x: d.x,
      y: d.y,
      baseX: d.x,
      baseY: d.y,
      rangeX: d.rangeX || 0,
      rangeY: d.rangeY || 0,
      speed: d.speed || 1.2,
      phase: i * 1.4,
      minRadius: d.radius * 0.45,
      maxRadius: d.radius * 1.25,
      currentRadius: d.radius * 0.45,
      spreadRate: 4.5, // px per second
      branches: this._generateBranches(8),
    }));
  }

  _generateBranches(count) {
    const branches = [];
    for (let i = 0; i < count; i++) {
      const baseAngle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      branches.push({
        angle: baseAngle,
        midOffset: (Math.random() - 0.5) * 0.35,
        endOffset: (Math.random() - 0.5) * 0.45,
        lengthScale: 0.78 + Math.random() * 0.22,
      });
    }
    return branches;
  }

  /**
   * Advances fracture spread and animation timers.
   * @param {number} dt
   */
  update(dt) {
    this.time += dt;
    for (const z of this.zones) {
      if (z.currentRadius < z.maxRadius) {
        z.currentRadius = Math.min(z.maxRadius, z.currentRadius + z.spreadRate * dt);
      }
      if (z.rangeX || z.rangeY) {
        z.x = z.baseX + Math.sin(this.time * z.speed + z.phase) * z.rangeX;
        z.y = z.baseY + Math.cos(this.time * z.speed + z.phase) * z.rangeY;
      }
    }
  }

  /**
   * Returns true if a circular entity overlaps any active frost fracture zone.
   * @param {number} x
   * @param {number} y
   * @param {number} entityRadius
   */
  isOverlapping(x, y, entityRadius) {
    for (const z of this.zones) {
      const dist = Math.hypot(x - z.x, y - z.y);
      if (dist < z.currentRadius + entityRadius * 0.45) {
        return true;
      }
    }
    return false;
  }

  /**
   * Renders all spreading frost fracture zones.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (this.zones.length === 0) return;

    const pulse = 0.72 + 0.28 * Math.sin(this.time * 4.2);
    ctx.save();

    for (const z of this.zones) {
      const r = z.currentRadius;

      // Cryo-hazard radial aura
      const grad = ctx.createRadialGradient(z.x, z.y, 4, z.x, z.y, r);
      grad.addColorStop(0, `rgba(255, 85, 115, ${0.34 * pulse})`);
      grad.addColorStop(0.55, `rgba(92, 225, 230, ${0.22 * pulse})`);
      grad.addColorStop(1, 'rgba(92, 225, 230, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(z.x, z.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Spreading brittle ice crack branches
      ctx.strokeStyle = `rgba(200, 248, 255, ${0.65 * pulse})`;
      ctx.lineWidth = 1.6;
      for (const b of z.branches) {
        const len = r * b.lengthScale;
        const midX = z.x + Math.cos(b.angle + b.midOffset) * (len * 0.5);
        const midY = z.y + Math.sin(b.angle + b.midOffset) * (len * 0.5);
        const endX = z.x + Math.cos(b.angle + b.endOffset) * len;
        const endY = z.y + Math.sin(b.angle + b.endOffset) * len;

        ctx.beginPath();
        ctx.moveTo(z.x, z.y);
        ctx.lineTo(midX, midY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}
