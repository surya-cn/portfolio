/**
 * Live third-person camera pose, written every frame by CharacterController and read by
 * gameplay code that needs the current camera (e.g. the Comms Tower cinematic start shot).
 *
 * This is a plain module object rather than a window global so production bundles don't
 * leak debug hooks. E2E builds mirror it to window for the acceptance scripts.
 */
export const cameraTelemetry: {
  pos?: [number, number, number];
  lookAt?: [number, number, number];
} = {};
