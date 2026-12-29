/**
 * Canonical game states.
 * @readonly
 * @enum {string}
 */
export const GameState = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
});

/**
 * Coordinates game state transitions, lifecycle hooks, and shared session data.
 */
export class GameStateManager {
  constructor() {
    this.currentState = GameState.MENU;
    this.previousState = null;
    this.data = {
      score: 0,
      level: 1,
      elapsedTime: 0,
    };
    this._listeners = new Set();
    this._handlers = new Map();
  }

  /**
   * Registers update/render/lifecycle handlers for a specific state.
   * @param {string} state
   * @param {{ onEnter?: Function, onExit?: Function, update?: Function, render?: Function }} handlers
   */
  registerState(state, handlers) {
    this._handlers.set(state, handlers);
  }

  /**
   * Subscribes to state change notifications.
   * @param {(nextState: string, prevState: string | null, data: object) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  subscribe(callback) {
    this._listeners.add(callback);
    return () => this._listeners.delete(callback);
  }

  /**
   * Transitions to a new state if it differs from the current state.
   * @param {string} nextState
   */
  setState(nextState) {
    if (!Object.values(GameState).includes(nextState)) {
      throw new Error(`Invalid game state: ${nextState}`);
    }
    if (this.currentState === nextState) return;

    const prevHandler = this._handlers.get(this.currentState);
    if (prevHandler && typeof prevHandler.onExit === 'function') {
      prevHandler.onExit(this.data);
    }

    this.previousState = this.currentState;
    this.currentState = nextState;

    const nextHandler = this._handlers.get(this.currentState);
    if (nextHandler && typeof nextHandler.onEnter === 'function') {
      nextHandler.onEnter(this.data);
    }

    for (const listener of this._listeners) {
      listener(this.currentState, this.previousState, this.data);
    }
  }

  /**
   * Resets session data for a fresh run.
   */
  resetSession() {
    this.data.score = 0;
    this.data.level = 1;
    this.data.elapsedTime = 0;
  }

  /**
   * Updates the active state.
   * @param {number} dt - Delta time in seconds
   */
  update(dt) {
    const handler = this._handlers.get(this.currentState);
    if (handler && typeof handler.update === 'function') {
      handler.update(dt, this.data);
    }
  }

  /**
   * Renders the active state.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    const handler = this._handlers.get(this.currentState);
    if (handler && typeof handler.render === 'function') {
      handler.render(ctx, width, height, this.data);
    }
  }
}
