/**
 * Tilt-based Parabolic Reflector with keyboard & mouse controls,
 * smooth rotation, and vault collision boundaries.
 */
export class ParabolicReflector {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x = 200, y = 300, label = 'R-1') {
    this.x = x;
    this.y = y;
    this.label = label;
    this.isSelected = true;
    this.vx = 0;
    this.vy = 0;

    this.angle = 0; // Facing angle in radians (0 = right)
    this.targetAngle = 0;
    this.radius = 36;
    this.arcSpan = Math.PI * 0.68; // Parabolic dish opening

    this.moveSpeed = 280; // px/s
    this.rotateSpeed = 3.4; // rad/s for keyboard tilt
    this.mouseAimActive = false;

    this.keys = new Set();
    this._bindInput();
  }

  _bindInput() {
    this._onKeyDown = (e) => {
      this.keys.add(e.key.toLowerCase());
      if (this.isSelected && ['q', 'e', 'j', 'l'].includes(e.key.toLowerCase())) {
        this.mouseAimActive = false;
      }
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.key.toLowerCase());
    };
    this._onMouseMove = (e) => {
      if (!this.isSelected) return;
      const canvas = document.getElementById('game-canvas');
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      this.targetAngle = Math.atan2(my - this.y, mx - this.x);
      this.mouseAimActive = true;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
  }

  /**
   * Resets reflector position and velocity.
   * @param {number} x
   * @param {number} y
   */
  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.targetAngle = 0;
    this.mouseAimActive = false;
  }

  /**
   * Updates position, smooth tilt rotation, and resolves vault collisions.
   * @param {number} dt
   * @param {{ wallThickness: number, width: number, height: number, baffles: Array<{x:number,y:number,w:number,h:number}> }} bounds
   * @param {boolean} canOperate - Whether energy is available for movement/rotation
   * @returns {{ isMoving: boolean, isRotating: boolean }}
   */
  update(dt, bounds, canOperate = true) {
    // 1. Movement input (only when selected and energy is available)
    let ix = 0;
    let iy = 0;
    if (this.isSelected && canOperate) {
      if (this.keys.has('a') || this.keys.has('arrowleft')) ix -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) ix += 1;
      if (this.keys.has('w') || this.keys.has('arrowup')) iy -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) iy += 1;
    }

    if (ix !== 0 && iy !== 0) {
      const inv = 1 / Math.SQRT2;
      ix *= inv;
      iy *= inv;
    }

    const targetVx = ix * this.moveSpeed;
    const targetVy = iy * this.moveSpeed;
    const damping = Math.min(1, dt * 12);
    this.vx += (targetVx - this.vx) * damping;
    this.vy += (targetVy - this.vy) * damping;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // 2. Tilt / Rotation input (Shift for fine alignment)
    let isRotating = false;
    if (this.isSelected && canOperate) {
      let rotInput = 0;
      if (this.keys.has('q') || this.keys.has('j')) rotInput -= 1;
      if (this.keys.has('e') || this.keys.has('l')) rotInput += 1;

      const precision = this.keys.has('shift') ? 0.35 : 1;
      if (rotInput !== 0) {
        this.targetAngle = this.angle + rotInput * this.rotateSpeed * precision * dt;
        this.angle = this.targetAngle;
        isRotating = true;
      } else if (this.mouseAimActive) {
        // Smooth shortest-angle interpolation toward mouse cursor
        let diff = this.targetAngle - this.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > 0.02) isRotating = true;
        this.angle += diff * Math.min(1, dt * 10);
      }
    }

    // 3. Collision boundaries (outer walls + interior baffles)
    this._resolveCollisions(bounds);

    return {
      isMoving: Math.hypot(this.vx, this.vy) > 10,
      isRotating,
    };
  }

  _resolveCollisions(bounds) {
    const pad = bounds.wallThickness + this.radius;
    this.x = Math.max(pad, Math.min(bounds.width - pad, this.x));
    this.y = Math.max(pad, Math.min(bounds.height - pad, this.y));

    for (const b of bounds.baffles) {
      const closestX = Math.max(b.x, Math.min(this.x, b.x + b.w));
      const closestY = Math.max(b.y, Math.min(this.y, b.y + b.h));
      const dx = this.x - closestX;
      const dy = this.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < this.radius * this.radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = this.radius - dist;
        this.x += (dx / dist) * overlap;
        this.y += (dy / dist) * overlap;
      }
    }
  }

  /**
   * Renders the parabolic reflector dish and focal core.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Selection ring for active reflector
    if (this.isSelected) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 10, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(92, 225, 230, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Outer parabolic dish arc
    const startA = -this.arcSpan / 2;
    const endA = this.arcSpan / 2;

    // Dish backing
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, startA, endA);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1b3b58';
    ctx.stroke();

    // Reflective cryo-mirror inner surface
    ctx.beginPath();
    ctx.arc(0, 0, this.radius - 2, startA + 0.05, endA - 0.05);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#a8f0ff';
    ctx.shadowColor = '#5ce1e6';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Focal emitter / mount hub
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#5ce1e6';
    ctx.fill();

    // Subtle aim direction indicator
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(this.radius + 10, 0);
    ctx.strokeStyle = 'rgba(168, 240, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();

    ctx.restore();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
  }
}
