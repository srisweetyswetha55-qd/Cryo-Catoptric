/**
 * Ray-casted Golden Solar Beam System.
 * Emits a solar beam, reflects off the parabolic mirror,
 * terminates on walls/baffles, and energizes solar receivers.
 */
export class SolarBeamSystem {
  constructor() {
    this.maxBounces = 7;
    this.maxDistance = 3000;
    this.segments = [];
    this.hitReceivers = new Set();
    this.time = 0;
  }

  /**
   * Computes the beam path for the current frame.
   * @param {number} dt
   * @param {number} width
   * @param {number} height
   * @param {import('./reflector.js').ParabolicReflector} reflector
   * @param {{ wallThickness: number, width: number, height: number, baffles: Array<{x:number,y:number,w:number,h:number}> }} bounds
   * @param {Array<{x:number,y:number,radius:number,label:string}>} receivers
   */
  update(dt, width, height, reflectors, bounds, receivers) {
    this.time += dt;
    this.segments = [];
    this.hitReceivers.clear();
    const reflectorList = Array.isArray(reflectors) ? reflectors : [reflectors];

    // Solar aperture emitter on the left wall
    let ox = bounds.wallThickness + 2;
    let oy = height * 0.24;
    let dx = 1;
    let dy = 0.22;
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;

    for (let bounce = 0; bounce <= this.maxBounces; bounce++) {
      let closestT = this.maxDistance;
      let hitType = 'none';
      let hitNormal = { x: 0, y: 0 };
      let hitReceiverLabel = null;

      // 1. Check outer vault walls
      const wallHit = this._raycastBounds(ox, oy, dx, dy, bounds);
      if (wallHit && wallHit.t < closestT) {
        closestT = wallHit.t;
        hitType = 'wall';
        hitNormal = wallHit.normal;
      }

      // 2. Check interior frozen baffles
      for (const b of bounds.baffles) {
        const bHit = this._raycastAABB(ox, oy, dx, dy, b);
        if (bHit && bHit.t < closestT) {
          closestT = bHit.t;
          hitType = 'wall';
          hitNormal = bHit.normal;
        }
      }

      // 3. Check solar receivers
      for (const r of receivers) {
        const rHit = this._raycastCircle(ox, oy, dx, dy, r.x, r.y, r.radius);
        if (rHit && rHit.t < closestT) {
          closestT = rHit.t;
          hitType = 'receiver';
          hitReceiverLabel = r.label;
        }
      }

      // 4. Check parabolic reflector mirrors (player + relays)
      for (const refl of reflectorList) {
        const mHit = this._raycastReflector(ox, oy, dx, dy, refl);
        if (mHit && mHit.t < closestT) {
          closestT = mHit.t;
          hitType = 'mirror';
          hitNormal = mHit.normal;
        }
      }

      const ex = ox + dx * closestT;
      const ey = oy + dy * closestT;
      this.segments.push({ x1: ox, y1: oy, x2: ex, y2: ey, hitType });

      if (hitType === 'receiver' && hitReceiverLabel) {
        this.hitReceivers.add(hitReceiverLabel);
        break;
      }

      if (hitType === 'mirror') {
        // Reflect direction: r = d - 2(d·n)n
        const dot = dx * hitNormal.x + dy * hitNormal.y;
        dx = dx - 2 * dot * hitNormal.x;
        dy = dy - 2 * dot * hitNormal.y;
        ox = ex + dx * 2;
        oy = ey + dy * 2;
      } else {
        break;
      }
    }
  }

  _raycastBounds(ox, oy, dx, dy, bounds) {
    const minX = bounds.wallThickness;
    const maxX = bounds.width - bounds.wallThickness;
    const minY = bounds.wallThickness;
    const maxY = bounds.height - bounds.wallThickness;

    let bestT = Infinity;
    let normal = { x: 0, y: 0 };

    if (dx < -1e-6) {
      const t = (minX - ox) / dx;
      if (t > 0.5 && t < bestT) {
        bestT = t;
        normal = { x: 1, y: 0 };
      }
    } else if (dx > 1e-6) {
      const t = (maxX - ox) / dx;
      if (t > 0.5 && t < bestT) {
        bestT = t;
        normal = { x: -1, y: 0 };
      }
    }

    if (dy < -1e-6) {
      const t = (minY - oy) / dy;
      if (t > 0.5 && t < bestT) {
        bestT = t;
        normal = { x: 0, y: 1 };
      }
    } else if (dy > 1e-6) {
      const t = (maxY - oy) / dy;
      if (t > 0.5 && t < bestT) {
        bestT = t;
        normal = { x: 0, y: -1 };
      }
    }

    return bestT < Infinity ? { t: bestT, normal } : null;
  }

  _raycastAABB(ox, oy, dx, dy, rect) {
    const invX = dx !== 0 ? 1 / dx : 1e9;
    const invY = dy !== 0 ? 1 / dy : 1e9;

    const t1 = (rect.x - ox) * invX;
    const t2 = (rect.x + rect.w - ox) * invX;
    const t3 = (rect.y - oy) * invY;
    const t4 = (rect.y + rect.h - oy) * invY;

    const tminX = Math.min(t1, t2);
    const tmaxX = Math.max(t1, t2);
    const tminY = Math.min(t3, t4);
    const tmaxY = Math.max(t3, t4);

    const tEnter = Math.max(tminX, tminY);
    const tExit = Math.min(tmaxX, tmaxY);

    if (tExit < 0 || tEnter > tExit || tEnter < 0.5) return null;

    const normal =
      tminX > tminY
        ? { x: dx > 0 ? -1 : 1, y: 0 }
        : { x: 0, y: dy > 0 ? -1 : 1 };

    return { t: tEnter, normal };
  }

  _raycastCircle(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;

    const sqrtDisc = Math.sqrt(disc);
    const t = (-b - sqrtDisc) / 2;
    if (t < 0.5) return null;
    return { t };
  }

  _raycastReflector(ox, oy, dx, dy, reflector) {
    // Intersect ray with reflector circle, then check if hit point lies on the reflective arc
    const fx = ox - reflector.x;
    const fy = oy - reflector.y;
    const r = reflector.radius - 2;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;

    const sqrtDisc = Math.sqrt(disc);
    const candidates = [(-b - sqrtDisc) / 2, (-b + sqrtDisc) / 2];

    for (const t of candidates) {
      if (t < 1) continue;
      const hx = ox + dx * t;
      const hy = oy + dy * t;
      const hitAngle = Math.atan2(hy - reflector.y, hx - reflector.x);

      let diff = hitAngle - reflector.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      if (Math.abs(diff) <= reflector.arcSpan / 2) {
        // Inward-facing normal of the concave mirror
        const nx = (reflector.x - hx) / r;
        const ny = (reflector.y - hy) / r;
        if (dx * nx + dy * ny < 0) {
          return { t, normal: { x: nx, y: ny } };
        }
      }
    }
    return null;
  }

  /**
   * Renders the multi-layered golden solar beam and impact flares.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (this.segments.length === 0) return;

    const flicker = 0.9 + 0.1 * Math.sin(this.time * 18);
    ctx.save();
    ctx.lineCap = 'round';

    for (const seg of this.segments) {
      // Outer warm amber bloom
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.strokeStyle = `rgba(255, 185, 50, ${0.22 * flicker})`;
      ctx.lineWidth = 14;
      ctx.stroke();

      // Mid golden beam
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.strokeStyle = `rgba(255, 220, 100, ${0.65 * flicker})`;
      ctx.lineWidth = 6;
      ctx.stroke();

      // Crisp white-gold core
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.strokeStyle = '#fff9d6';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Impact / reflection flare
      const flareGrad = ctx.createRadialGradient(seg.x2, seg.y2, 1, seg.x2, seg.y2, 14);
      flareGrad.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
      flareGrad.addColorStop(0.5, 'rgba(255, 195, 60, 0.45)');
      flareGrad.addColorStop(1, 'rgba(255, 195, 60, 0)');
      ctx.fillStyle = flareGrad;
      ctx.beginPath();
      ctx.arc(seg.x2, seg.y2, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
