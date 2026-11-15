/**
 * Ring buffer of the last 600 frames for ?debug=move diagnostics.
 * Tracks input vector, pressed-key set, body velocity, grounded flag,
 * animation state and clip time, control owner, and dt.
 * Auto-flags:
 *  - "glide": horizontal speed > 0.5 m/s while animation is idle or paused (blend < 0.25)
 *  - "stuck input": keys down while window lacks focus, or no real keydown seen recently (> 2.0s)
 */

export interface MoveDebugFrame {
  frame: number;
  time: number;
  dt: number;
  input: { x: number; z: number };
  keys: string[];
  velocity: { x: number; y: number; z: number; horizontalSpeed: number };
  grounded: boolean;
  animation: {
    state: "idle" | "jog" | "sit";
    blend: number;
    strideTime: number;
    speedRatio: number;
  };
  controlOwner: string;
  flags: {
    glide: boolean;
    stuckInput: boolean;
  };
}

export interface FlaggedEvent {
  frame: number;
  time: number;
  type: "glide" | "stuck_input";
  detail: string;
}

export class MoveDebugBuffer {
  private static readonly CAPACITY = 600;
  private buffer: MoveDebugFrame[] = [];
  private head: number = 0;
  private totalFrameCount: number = 0;

  private glideFlagCount: number = 0;
  private stuckInputFlagCount: number = 0;
  private flaggedEventsList: FlaggedEvent[] = [];

  private lastRealKeydownTime: number = 0;
  private lastLoggedTime: number = 0;

  constructor() {
    if (typeof window !== "undefined") {
      this.lastRealKeydownTime = performance.now();
    }
  }

  public recordRealKeydown(code?: string): void {
    if (code) {
      // Record key interaction timestamp
    }
    this.lastRealKeydownTime = performance.now();
  }

  public recordRealKeyup(code?: string): void {
    if (code) {
      // Record key release timestamp
    }
    this.lastRealKeydownTime = performance.now();
  }

  public getLastRealKeydownTime(): number {
    return this.lastRealKeydownTime;
  }

  public push(frame: Omit<MoveDebugFrame, "frame" | "flags">): MoveDebugFrame {
    this.totalFrameCount++;
    const now = frame.time;

    const horizontalSpeed = frame.velocity.horizontalSpeed;
    const isAnimJogging = frame.animation.state === "jog" && frame.animation.blend >= 0.25;

    // Auto-flag "glide": horizontal speed > 0.5 m/s while animation is idle or paused
    const glide = horizontalSpeed > 0.5 && !isAnimJogging;

    // Auto-flag "stuck input": keys down while window lacks focus, or no real keydown seen recently (> 2.0s)
    const hasKeysDown = frame.keys.length > 0;
    const hasFocus = typeof document !== "undefined" ? document.hasFocus() : true;
    const timeSinceLastKey = now - this.lastRealKeydownTime;
    const stuckInput = hasKeysDown && (!hasFocus || timeSinceLastKey > 2000);

    if (glide) {
      this.glideFlagCount++;
      if (this.flaggedEventsList.length < 500) {
        this.flaggedEventsList.push({
          frame: this.totalFrameCount,
          time: Number(now.toFixed(1)),
          type: "glide",
          detail: `speed=${horizontalSpeed.toFixed(2)}m/s, anim=${frame.animation.state}, blend=${frame.animation.blend.toFixed(2)}`,
        });
      }
    }

    if (stuckInput) {
      this.stuckInputFlagCount++;
      if (this.flaggedEventsList.length < 500) {
        this.flaggedEventsList.push({
          frame: this.totalFrameCount,
          time: Number(now.toFixed(1)),
          type: "stuck_input",
          detail: `keys=[${frame.keys.join(",")}], hasFocus=${hasFocus}, idleTime=${timeSinceLastKey.toFixed(0)}ms`,
        });
      }
    }

    const fullFrame: MoveDebugFrame = {
      frame: this.totalFrameCount,
      ...frame,
      flags: { glide, stuckInput },
    };

    if (this.buffer.length < MoveDebugBuffer.CAPACITY) {
      this.buffer.push(fullFrame);
    } else {
      this.buffer[this.head] = fullFrame;
      this.head = (this.head + 1) % MoveDebugBuffer.CAPACITY;
    }

    // Dev-only ?debug=move logging (throttled to 1s or on flag detection)
    if (typeof window !== "undefined" && window.location.search.includes("debug=move")) {
      const shouldLog = (glide || stuckInput) || (now - this.lastLoggedTime >= 1000);
      if (shouldLog) {
        this.lastLoggedTime = now;
        const flagStr = glide || stuckInput 
          ? `⚠️ [FLAGS: ${glide ? "GLIDE " : ""}${stuckInput ? "STUCK_INPUT" : ""}]` 
          : "OK";
        console.log(
          `[?debug=move] #${this.totalFrameCount} ${flagStr} | ` +
          `speed=${horizontalSpeed.toFixed(2)}m/s | ` +
          `anim=${frame.animation.state}(blend=${frame.animation.blend.toFixed(2)}) | ` +
          `keys=[${frame.keys.join(",")}] | ` +
          `owner=${frame.controlOwner} | ` +
          `grounded=${frame.grounded} | ` +
          `dt=${(frame.dt * 1000).toFixed(1)}ms`
        );
      }
    }

    return fullFrame;
  }

  public getFrames(): MoveDebugFrame[] {
    if (this.buffer.length < MoveDebugBuffer.CAPACITY) {
      return [...this.buffer];
    }
    return [
      ...this.buffer.slice(this.head),
      ...this.buffer.slice(0, this.head),
    ];
  }

  public getFlagSummary(): {
    glideCount: number;
    stuckInputCount: number;
    totalFrames: number;
    flaggedEvents: FlaggedEvent[];
  } {
    return {
      glideCount: this.glideFlagCount,
      stuckInputCount: this.stuckInputFlagCount,
      totalFrames: this.totalFrameCount,
      flaggedEvents: [...this.flaggedEventsList],
    };
  }

  public clear(): void {
    this.buffer = [];
    this.head = 0;
    this.totalFrameCount = 0;
    this.glideFlagCount = 0;
    this.stuckInputFlagCount = 0;
    this.flaggedEventsList = [];
    if (typeof window !== "undefined") {
      this.lastRealKeydownTime = performance.now();
    }
  }
}

export const moveDebugBuffer = new MoveDebugBuffer();
