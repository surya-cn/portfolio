/**
 * Central Interaction Manager (WORLD_RULES.md Rule 8)
 *
 * One interaction manager owns every "Press E" target in every district.
 * A target is valid only while the player is within its radius, and the key press
 * re-validates that at the moment of pressing.
 *
 * Hint copy comes from the target's own data (kind + title + verb), never a shared generic string.
 * At most one hint is visible. Hints never cover the character or the screen centre.
 * Opening a panel hides the hint; closing recomputes it from scratch.
 *
 * Automatically binds anchors to objects' own transforms via child anchor nodes or refs.
 */

import { useState, useEffect } from "react";
import * as THREE from "three";
import { districtStore, normalizeDistrictId } from "./districtStore";

export interface TargetStatus {
  enabled: boolean;
  reason?: string;
}

export type EnabledPredicate = boolean | (() => boolean | TargetStatus) | TargetStatus;

export interface ViewingZone {
  type?: "arc" | "rect";
  origin?: [number, number]; // [x, z], defaults to [anchor[0], anchor[2]]
  faceNormal?: [number, number]; // [nx, nz] normalized vector facing outwards towards player
  minDist: number; // e.g. 4.0
  maxDist: number; // e.g. 18.0
  halfAngle: number; // in radians, e.g. 50 * Math.PI / 180
  underRadius?: number; // active directly under it, e.g. 4.8
  rectWidth?: number; // for rect type
}

export interface ZoneEvaluationResult {
  inRange: boolean;
  distance: number;
  edgeFactor: number; // 0..1 (1 = deep inside zone, 0 = at boundary edge)
}

export function evaluateViewingZone(
  playerPos: { x: number; y: number; z: number },
  target: InteractableTarget,
  isCurrentlyActive: boolean = false
): ZoneEvaluationResult {
  const zone = target.viewingZone;
  const anchor = target.anchor;
  const ox = zone?.origin ? zone.origin[0] : anchor[0];
  const oz = zone?.origin ? zone.origin[1] : anchor[2];

  const dx = playerPos.x - ox;
  const dz = playerPos.z - oz;
  const d = Math.hypot(dx, dz);

  if (!zone) {
    const r = target.radius + (isCurrentlyActive ? 0.35 : 0);
    const inRange = d <= r;
    const edgeFactor = inRange ? Math.max(0, Math.min(1, 1 - (d - 1.0) / Math.max(0.5, r - 1.0))) : 0;
    return { inRange, distance: d, edgeFactor };
  }

  // Hysteresis buffers when target is currently active
  const hDist = isCurrentlyActive ? 0.6 : 0;
  const hAngle = isCurrentlyActive ? 0.06 : 0; // ~3.5 degrees
  const hUnder = isCurrentlyActive ? 0.4 : 0;

  const underR = (zone.underRadius ?? target.radius) + hUnder;
  if (d <= underR) {
    return { inRange: true, distance: d, edgeFactor: 1.0 };
  }

  // Normal vector
  const nx = zone.faceNormal?.[0] ?? 0;
  const nz = zone.faceNormal?.[1] ?? 1;

  if (zone.type === "rect") {
    // Rectangular viewing zone
    const dAlong = dx * nx + dz * nz;
    const dAcross = Math.abs(-dx * nz + dz * nx);
    const halfW = (zone.rectWidth ?? 12.0) / 2 + (isCurrentlyActive ? 0.5 : 0);
    const maxD = zone.maxDist + hDist;
    const minD = Math.max(0, zone.minDist - (isCurrentlyActive ? 0.4 : 0));

    if (dAlong >= minD && dAlong <= maxD && dAcross <= halfW) {
      const edgeAlong = Math.min((maxD - dAlong) / 2.0, (dAlong - minD) / 1.0);
      const edgeAcross = (halfW - dAcross) / 1.5;
      const edgeFactor = Math.max(0.4, Math.min(1.0, Math.min(edgeAlong, edgeAcross)));
      return { inRange: true, distance: d, edgeFactor };
    }
    return { inRange: false, distance: d, edgeFactor: 0 };
  }

  // Arc viewing zone (default)
  const maxD = zone.maxDist + hDist;
  const minD = Math.max(0, zone.minDist - (isCurrentlyActive ? 0.4 : 0));
  const maxAngle = zone.halfAngle + hAngle;

  if (d >= minD && d <= maxD && d > 0.001) {
    const dot = (dx * nx + dz * nz) / d;
    const clampedDot = Math.max(-1, Math.min(1, dot));
    const angle = Math.acos(clampedDot);

    if (angle <= maxAngle) {
      // Fades near zone edges: distance edge and angular edge
      const edgeDist = Math.max(0, Math.min(1, (maxD - d) / 2.5));
      const edgeAngle = Math.max(0, Math.min(1, (maxAngle - angle) / 0.25));
      // Ensure marker is clearly visible even near outer limit (min 0.4 opacity)
      const edgeFactor = Math.max(0.4, Math.min(1.0, edgeDist * edgeAngle));
      return { inRange: true, distance: d, edgeFactor };
    }
  }

  return { inRange: false, distance: d, edgeFactor: 0 };
}

export interface InteractableTarget {
  id: string;
  districtId?: string; // Canonical district ID ("city", "arcade", "skills", "contact", "green-valley")
  kind: string; // e.g. "kiosk", "sign", "pod", "cabinet", "forge", "skills-console", "postbox", "kite-stand", "lantern-table", "pet", "fish-tank", "interest", "billboard"
  title: string;
  verb: string;
  anchor: [number, number, number];
  objectRef?: { current: THREE.Object3D | null } | THREE.Object3D | null;
  radius: number;
  onInteract: () => void;
  // Optional viewing zone for large objects (Rule 8 extension)
  viewingZone?: ViewingZone;
  priority?: number; // Priority weight to prevent background objects stealing landmark interaction
  // Dynamic enabled predicate or boolean
  enabled?: EnabledPredicate;
  disabledReason?: string | (() => string);
  disabled?: boolean;
  // Optional metadata for 3D markers and camera
  cameraPos?: [number, number, number];
  lookAt?: [number, number, number];
  floatingMarkerOffset?: [number, number, number];
  ringRadius?: number;
  showWorldLabel?: boolean;
  labelSubtitle?: string;
  metadata?: Record<string, unknown>;
}

export function evaluateTargetStatus(target: InteractableTarget): TargetStatus {
  if (typeof target.enabled === "function") {
    const res = target.enabled();
    if (typeof res === "boolean") {
      const reason = !res
        ? typeof target.disabledReason === "function"
          ? target.disabledReason()
          : target.disabledReason
        : undefined;
      return { enabled: res, reason };
    }
    return {
      enabled: res.enabled,
      reason: !res.enabled
        ? res.reason ||
          (typeof target.disabledReason === "function"
            ? target.disabledReason()
            : target.disabledReason)
        : undefined,
    };
  }
  if (typeof target.enabled === "boolean") {
    const reason = !target.enabled
      ? typeof target.disabledReason === "function"
        ? target.disabledReason()
        : target.disabledReason
      : undefined;
    return { enabled: target.enabled, reason };
  }
  if (target.enabled && typeof target.enabled === "object" && "enabled" in target.enabled) {
    return {
      enabled: target.enabled.enabled,
      reason: !target.enabled.enabled
        ? target.enabled.reason ||
          (typeof target.disabledReason === "function"
            ? target.disabledReason()
            : target.disabledReason)
        : undefined,
    };
  }
  if (target.disabled !== undefined) {
    const reason = target.disabled
      ? typeof target.disabledReason === "function"
        ? target.disabledReason()
        : target.disabledReason
      : undefined;
    return { enabled: !target.disabled, reason };
  }
  return { enabled: true };
}

export interface AnchorAuditEntry {
  id: string;
  kind: string;
  districtId: string;
  title: string;
  anchor: [number, number, number];
  objectFound: boolean;
  isMounted: boolean;
  distanceToBBox: number;
  hasViewingZone: boolean;
  viewingZone?: {
    minDist: number;
    maxDist: number;
    halfAngleDeg: number;
  };
  fitsInView?: boolean;
  minDistToFit?: number;
  status: string;
}

type Listener = (
  target: InteractableTarget | null,
  distance: number,
  isTargetDisabled: boolean,
  disabledReason?: string,
  edgeFactor?: number
) => void;
type DebugListener = () => void;

class InteractionManager {
  private registry = new Map<string, InteractableTarget>();
  private activeTarget: InteractableTarget | null = null;
  private activeDistance: number = Infinity;
  private activeEdgeFactor: number = 1.0;
  private isTargetDisabled: boolean = false;
  private disabledReason?: string;
  private isPanelOpen: boolean = false;
  private listeners = new Set<Listener>();
  private debugListeners = new Set<DebugListener>();
  private lastEvaluationTime: number = 0;
  private _tempVec = new THREE.Vector3();

  /**
   * Resolves the current world anchor position from the object's transform if an objectRef is attached.
   */
  public resolveAnchor(target: InteractableTarget): [number, number, number] {
    const obj =
      target.objectRef && ("current" in target.objectRef ? target.objectRef.current : target.objectRef);
    if (obj && obj instanceof THREE.Object3D) {
      // Look for child named "interaction-anchor" or "anchor"
      const anchorChild = obj.getObjectByName("interaction-anchor") || obj.getObjectByName("anchor");
      const source = anchorChild || obj;
      source.getWorldPosition(this._tempVec);
      target.anchor[0] = this._tempVec.x;
      target.anchor[1] = this._tempVec.y;
      target.anchor[2] = this._tempVec.z;

      // Auto-derive faceNormal from object's forward direction if viewingZone has no faceNormal specified
      if (target.viewingZone && !target.viewingZone.faceNormal) {
        const dir = new THREE.Vector3();
        obj.getWorldDirection(dir);
        const len = Math.hypot(dir.x, dir.z);
        if (len > 0.001) {
          target.viewingZone.faceNormal = [dir.x / len, dir.z / len];
        } else {
          target.viewingZone.faceNormal = [0, 1];
        }
      }
    }
    return target.anchor;
  }

  /**
   * Register an interactable target. Returns unregister cleanup function.
   */
  public register(target: InteractableTarget): () => void {
    // Attempt initial anchor resolution from transform
    this.resolveAnchor(target);
    this.registry.set(target.id, target);
    this.notifyDebug();
    return () => {
      this.unregister(target.id);
    };
  }

  /**
   * Unregister an interactable target by ID.
   */
  public unregister(id: string): void {
    if (this.registry.has(id)) {
      this.registry.delete(id);
      if (this.activeTarget?.id === id) {
        this.activeTarget = null;
        this.activeDistance = Infinity;
        this.activeEdgeFactor = 1.0;
        this.notifyListeners();
      }
      this.notifyDebug();
    }
  }

  /**
   * Unregisters all interactables associated with a specific district.
   */
  public unregisterDistrict(districtId: string): void {
    const norm = normalizeDistrictId(districtId);
    const toRemove: string[] = [];
    this.registry.forEach((target, id) => {
      if (target.districtId && normalizeDistrictId(target.districtId) === norm) {
        toRemove.push(id);
      }
    });
    toRemove.forEach((id) => this.unregister(id));
  }

  /**
   * Update properties of an existing interactable target.
   */
  public update(id: string, updates: Partial<InteractableTarget>): void {
    const existing = this.registry.get(id);
    if (existing) {
      const updated = { ...existing, ...updates };
      this.resolveAnchor(updated);
      this.registry.set(id, updated);
      if (this.activeTarget?.id === id) {
        this.activeTarget = updated;
        this.notifyListeners();
      }
      this.notifyDebug();
    }
  }

  public get(id: string): InteractableTarget | undefined {
    return this.registry.get(id);
  }

  public getAll(): InteractableTarget[] {
    return Array.from(this.registry.values());
  }

  public clearAll(): void {
    this.registry.clear();
    this.activeTarget = null;
    this.activeDistance = Infinity;
    this.activeEdgeFactor = 1.0;
    this.isTargetDisabled = false;
    this.disabledReason = undefined;
    this.notifyListeners();
    this.notifyDebug();
  }

  public getActiveTarget(): InteractableTarget | null {
    return this.activeTarget;
  }

  public getActiveDistance(): number {
    return this.activeDistance;
  }

  public getActiveEdgeFactor(): number {
    return this.activeEdgeFactor;
  }

  public getIsTargetDisabled(): boolean {
    return this.isTargetDisabled;
  }

  public getDisabledReason(): string | undefined {
    return this.disabledReason;
  }

  public getIsPanelOpen(): boolean {
    return this.isPanelOpen;
  }

  /**
   * Update proximity against registered targets at ~10Hz (every 100ms).
   * Applies hysteresis to prevent flip-flopping.
   * Zero per-frame React state: listeners are notified ONLY when target or state changes.
   */
  public updateProximity(
    playerPos: { x: number; y: number; z: number },
    forceNow = false
  ): InteractableTarget | null {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (!forceNow && now - this.lastEvaluationTime < 95) {
      return this.activeTarget;
    }
    this.lastEvaluationTime = now;

    // Opening a panel hides the hint; suppressed while panel is open
    if (this.isPanelOpen) {
      if (this.activeTarget !== null) {
        this.activeTarget = null;
        this.activeDistance = Infinity;
        this.activeEdgeFactor = 1.0;
        this.isTargetDisabled = false;
        this.disabledReason = undefined;
        this.notifyListeners();
      }
      return null;
    }

    const currentDistrict = districtStore.getDistrict();
    let bestEnabledTarget: InteractableTarget | null = null;
    let bestEnabledDist = Infinity;

    let bestDisabledTarget: InteractableTarget | null = null;
    let bestDisabledDist = Infinity;
    let bestDisabledReason: string | undefined = undefined;

    // 1. Evaluate distance, zone membership, and enabled state for all registered targets in active district
    const allTargets = Array.from(this.registry.values());
    for (let i = 0; i < allTargets.length; i++) {
      const target = allTargets[i];

      // District scoping: only evaluate interactables belonging to the current district (or global)
      if (target.districtId && normalizeDistrictId(target.districtId) !== currentDistrict) {
        continue;
      }

      this.resolveAnchor(target);
      const isCurrentActive = this.activeTarget?.id === target.id;
      const zoneEval = evaluateViewingZone(playerPos, target, isCurrentActive);

      if (zoneEval.inRange) {
        const status = evaluateTargetStatus(target);
        // Priority weight allows large viewing zone objects (priority > 0) to maintain prominence
        // while within their viewing zone so smaller background items don't steal the target!
        const priority = target.priority ?? 0;
        const candidateScore = zoneEval.distance - priority * 25.0;

        if (status.enabled) {
          if (candidateScore < bestEnabledDist) {
            bestEnabledDist = candidateScore;
            bestEnabledTarget = target;
          }
        } else {
          if (candidateScore < bestDisabledDist) {
            bestDisabledDist = candidateScore;
            bestDisabledTarget = target;
            bestDisabledReason = status.reason;
          }
        }
      }
    }

    let finalTarget: InteractableTarget | null = null;
    let finalDist = Infinity;
    let finalEdgeFactor = 1.0;
    let finalIsDisabled = false;
    let finalDisabledReason: string | undefined = undefined;

    if (bestEnabledTarget) {
      // 2. Hysteresis on enabled targets:
      let chosenTarget = bestEnabledTarget;

      if (this.activeTarget && !this.isTargetDisabled && this.registry.has(this.activeTarget.id)) {
        const currentActive = this.registry.get(this.activeTarget.id)!;
        const isStillInSameDistrict =
          !currentActive.districtId || normalizeDistrictId(currentActive.districtId) === currentDistrict;

        if (isStillInSameDistrict) {
          this.resolveAnchor(currentActive);
          const status = evaluateTargetStatus(currentActive);
          const activeZoneEval = evaluateViewingZone(playerPos, currentActive, true);

          if (activeZoneEval.inRange && status.enabled) {
            const currentPriority = currentActive.priority ?? 0;
            const currentScore = activeZoneEval.distance - currentPriority * 25.0;

            if (bestEnabledTarget.id !== currentActive.id) {
              const bestPriority = bestEnabledTarget.priority ?? 0;
              // If new candidate has higher priority, or is significantly closer (>0.4m better score)
              if (bestPriority > currentPriority || bestEnabledDist < currentScore - 0.4) {
                // New best candidate wins
              } else {
                chosenTarget = currentActive;
              }
            } else {
              chosenTarget = currentActive;
            }
          }
        }
      }

      finalTarget = chosenTarget;
      const finalEval = evaluateViewingZone(playerPos, finalTarget, true);
      finalDist = finalEval.distance;
      finalEdgeFactor = finalEval.edgeFactor;
      finalIsDisabled = false;
      finalDisabledReason = undefined;
    } else if (bestDisabledTarget) {
      finalTarget = bestDisabledTarget;
      const finalEval = evaluateViewingZone(playerPos, finalTarget, true);
      finalDist = finalEval.distance;
      finalEdgeFactor = finalEval.edgeFactor;
      finalIsDisabled = true;
      finalDisabledReason = bestDisabledReason;
    }

    // 3. Publish to store ONLY when target, disabled state, or distance step crossed
    const prevId = this.activeTarget?.id ?? null;
    const nextId = finalTarget?.id ?? null;
    const prevDisabled = this.isTargetDisabled;
    const nextDisabled = finalIsDisabled;
    const prevReason = this.disabledReason;
    const nextReason = finalDisabledReason;
    const prevEdge = this.activeEdgeFactor;

    if (
      prevId !== nextId ||
      prevDisabled !== nextDisabled ||
      prevReason !== nextReason ||
      Math.abs(finalDist - this.activeDistance) > 0.4 ||
      Math.abs(finalEdgeFactor - prevEdge) > 0.1
    ) {
      this.activeTarget = finalTarget;
      this.activeDistance = finalDist;
      this.activeEdgeFactor = finalEdgeFactor;
      this.isTargetDisabled = finalIsDisabled;
      this.disabledReason = finalDisabledReason;
      this.notifyListeners();
      this.notifyDebug();
    }

    return this.activeTarget;
  }

  /**
   * Re-validate on keypress (Rule 8):
   * A target is valid only while player is within its radius / viewing zone at the exact moment of pressing.
   * Disabled targets NEVER consume E.
   */
  public triggerInteraction(playerPos: { x: number; y: number; z: number }): boolean {
    if (this.isPanelOpen) return false;
    if (!this.activeTarget) return false;

    // Disabled targets are NEVER selected to consume E
    if (this.isTargetDisabled) {
      return false;
    }

    this.resolveAnchor(this.activeTarget);

    // Instant re-validation at keypress: check zone or radius
    const zoneEval = evaluateViewingZone(playerPos, this.activeTarget, true);

    if (!zoneEval.inRange) {
      // Player walked away or out of range before pressing E
      this.activeTarget = null;
      this.activeDistance = Infinity;
      this.activeEdgeFactor = 1.0;
      this.isTargetDisabled = false;
      this.disabledReason = undefined;
      this.notifyListeners();
      this.notifyDebug();
      return false;
    }

    // Re-validate enabled state at keypress
    const status = evaluateTargetStatus(this.activeTarget);
    if (!status.enabled) {
      this.isTargetDisabled = true;
      this.disabledReason = status.reason;
      this.notifyListeners();
      this.notifyDebug();
      return false;
    }

    // Handler that runs belongs to the SAME target the hint showed!
    const target = this.activeTarget;
    target.onInteract();
    return true;
  }

  /**
   * Panel state lifecycle:
   * Opening a panel hides the hint; closing recomputes it from scratch.
   */
  public setPanelOpen(open: boolean, playerPos?: { x: number; y: number; z: number }): void {
    this.isPanelOpen = open;
    if (open) {
      this.activeTarget = null;
      this.activeDistance = Infinity;
      this.activeEdgeFactor = 1.0;
      this.isTargetDisabled = false;
      this.disabledReason = undefined;
      this.notifyListeners();
      this.notifyDebug();
    } else {
      if (playerPos) {
        this.updateProximity(playerPos, true);
      } else {
        this.notifyListeners();
      }
      this.notifyDebug();
    }
  }

  /**
   * Dev audit for ?debug=interact:
   * Verifies that each interactable's anchor is bound to a mounted object's transform
   * and within 1.5m of the object's bounding box.
   * Also verifies that for any interactable with a viewingZone, the zone contains a point
   * from which the object's bounding box fits in the default camera view (55 deg FOV).
   */
  public runAnchorAudit(): AnchorAuditEntry[] {
    const currentDistrict = districtStore.getDistrict();
    const results: AnchorAuditEntry[] = [];
    const box = new THREE.Box3();
    const pt = new THREE.Vector3();
    const size = new THREE.Vector3();

    // Default camera parameters: FOV 55 degrees, 16:9 aspect ratio
    const fovRad = (55 * Math.PI) / 180;
    const tanHalfFov = Math.tan(fovRad / 2); // ~0.5206
    const aspectRatio = 16 / 9; // ~1.778

    this.registry.forEach((target) => {
      if (target.districtId && normalizeDistrictId(target.districtId) !== currentDistrict) {
        return; // Only audit active district
      }

      const anchor = this.resolveAnchor(target);
      pt.set(anchor[0], anchor[1], anchor[2]);

      const obj =
        target.objectRef && ("current" in target.objectRef ? target.objectRef.current : target.objectRef);
      let objectFound = false;
      let isMounted = false;
      let distToBBox = Infinity;
      let fitsInView = true;
      let minDistToFit = 0;

      if (obj && obj instanceof THREE.Object3D) {
        objectFound = true;
        // Check if mounted in scene
        let curr: THREE.Object3D | null = obj;
        while (curr && curr.parent) {
          curr = curr.parent;
        }
        isMounted = curr !== null && curr.type === "Scene";

        // Compute bounding box
        box.setFromObject(obj);
        distToBBox = box.distanceToPoint(pt);

        // Check if bounding box fits in default camera view within the viewing zone
        box.getSize(size);
        const reqDistV = size.y / (2 * tanHalfFov);
        const reqDistH = size.x / (2 * tanHalfFov * aspectRatio);
        minDistToFit = parseFloat(Math.max(reqDistV, reqDistH).toFixed(2));

        if (target.viewingZone) {
          // Assert that the viewing zone contains a point from which the object fits in the camera view
          fitsInView = target.viewingZone.maxDist >= minDistToFit;
        }
      }

      const anchorPass = objectFound && isMounted && distToBBox <= 1.5;
      const pass = anchorPass && fitsInView;

      results.push({
        id: target.id,
        kind: target.kind,
        districtId: target.districtId || currentDistrict,
        title: target.title,
        anchor: [
          parseFloat(anchor[0].toFixed(2)),
          parseFloat(anchor[1].toFixed(2)),
          parseFloat(anchor[2].toFixed(2)),
        ],
        objectFound,
        isMounted,
        distanceToBBox: distToBBox === Infinity ? 999 : parseFloat(distToBBox.toFixed(3)),
        hasViewingZone: Boolean(target.viewingZone),
        viewingZone: target.viewingZone
          ? {
              minDist: target.viewingZone.minDist,
              maxDist: target.viewingZone.maxDist,
              halfAngleDeg: Math.round((target.viewingZone.halfAngle * 180) / Math.PI),
            }
          : undefined,
        fitsInView,
        minDistToFit,
        status: pass ? "PASS ✅" : "FAIL ❌",
      });
    });

    return results;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    // Initial emit
    listener(
      this.activeTarget,
      this.activeDistance,
      this.isTargetDisabled,
      this.disabledReason,
      this.activeEdgeFactor
    );
    return () => {
      this.listeners.delete(listener);
    };
  }

  public subscribeDebug(listener: DebugListener): () => void {
    this.debugListeners.add(listener);
    return () => {
      this.debugListeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((listener) => {
      try {
        listener(
          this.activeTarget,
          this.activeDistance,
          this.isTargetDisabled,
          this.disabledReason,
          this.activeEdgeFactor
        );
      } catch (err) {
        console.error("[InteractionManager] Error in listener:", err);
      }
    });
  }

  private notifyDebug(): void {
    this.debugListeners.forEach((listener) => {
      try {
        listener();
      } catch (err) {
        console.error("[InteractionManager] Error in debug listener:", err);
      }
    });
  }
}

// Global Singleton Instance
export const interactionManager = new InteractionManager();

if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
  (window as unknown as { __interactionManager?: InteractionManager }).__interactionManager = interactionManager;
  (window as unknown as { __runAnchorAudit?: () => AnchorAuditEntry[] }).__runAnchorAudit = () =>
    interactionManager.runAnchorAudit();
}

export function useActiveInteractable() {
  const [state, setState] = useState<{
    activeTarget: InteractableTarget | null;
    activeDistance: number;
    activeEdgeFactor: number;
    isPanelOpen: boolean;
    isTargetDisabled: boolean;
    disabledReason?: string;
  }>({
    activeTarget: interactionManager.getActiveTarget(),
    activeDistance: interactionManager.getActiveDistance(),
    activeEdgeFactor: interactionManager.getActiveEdgeFactor(),
    isPanelOpen: interactionManager.getIsPanelOpen(),
    isTargetDisabled: interactionManager.getIsTargetDisabled(),
    disabledReason: interactionManager.getDisabledReason(),
  });

  useEffect(() => {
    const unsub = interactionManager.subscribe(
      (target, dist, isTargetDisabled, disabledReason, edgeFactor = 1.0) => {
        setState({
          activeTarget: target,
          activeDistance: dist,
          activeEdgeFactor: edgeFactor,
          isPanelOpen: interactionManager.getIsPanelOpen(),
          isTargetDisabled,
          disabledReason,
        });
      }
    );
    return unsub;
  }, []);

  return state;
}
