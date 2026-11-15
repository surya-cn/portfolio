import * as THREE from "three";

export type HumanoidBoneKey =
  | "hips"
  | "spine"
  | "chest"
  | "neck"
  | "head"
  | "leftShoulder"
  | "leftArm"
  | "leftForeArm"
  | "leftHand"
  | "rightShoulder"
  | "rightArm"
  | "rightForeArm"
  | "rightHand"
  | "leftUpLeg"
  | "leftLeg"
  | "leftFoot"
  | "rightUpLeg"
  | "rightLeg"
  | "rightFoot";

export interface HumanoidBonePattern {
  key: HumanoidBoneKey;
  patterns: RegExp[];
}

export const HUMANOID_BONE_PATTERNS: HumanoidBonePattern[] = [
  { key: "hips", patterns: [/mixamorig:?hips$/i, /^hips$/i, /^pelvis$/i, /^root_motion$/i] },
  { key: "spine", patterns: [/mixamorig:?spine$/i, /^spine$/i, /^spine_?0?1?$/i] },
  { key: "chest", patterns: [/mixamorig:?spine[12]$/i, /^spine[12]$/i, /^chest$/i, /^upper_?chest$/i] },
  { key: "neck", patterns: [/mixamorig:?neck$/i, /^neck$/i] },
  { key: "head", patterns: [/mixamorig:?head$/i, /^head$/i] },
  { key: "leftShoulder", patterns: [/mixamorig:?leftshoulder$/i, /^leftshoulder$/i, /^shoulder[._]?l$/i, /^clavicle[._]?l$/i] },
  { key: "leftArm", patterns: [/mixamorig:?leftarm$/i, /^leftarm$/i, /^upperarm[._]?l$/i, /^arm[._]?l$/i, /^l[._]arm$/i] },
  { key: "leftForeArm", patterns: [/mixamorig:?leftforearm$/i, /^leftforearm$/i, /^lowerarm[._]?l$/i, /^forearm[._]?l$/i, /^l[._]forearm$/i] },
  { key: "leftHand", patterns: [/mixamorig:?lefthand$/i, /^lefthand$/i, /^hand[._]?l$/i, /^l[._]hand$/i] },
  { key: "rightShoulder", patterns: [/mixamorig:?rightshoulder$/i, /^rightshoulder$/i, /^shoulder[._]?r$/i, /^clavicle[._]?r$/i] },
  { key: "rightArm", patterns: [/mixamorig:?rightarm$/i, /^rightarm$/i, /^upperarm[._]?r$/i, /^arm[._]?r$/i, /^r[._]arm$/i] },
  { key: "rightForeArm", patterns: [/mixamorig:?rightforearm$/i, /^rightforearm$/i, /^lowerarm[._]?r$/i, /^forearm[._]?r$/i, /^r[._]forearm$/i] },
  { key: "rightHand", patterns: [/mixamorig:?righthand$/i, /^righthand$/i, /^hand[._]?r$/i, /^r[._]hand$/i] },
  { key: "leftUpLeg", patterns: [/mixamorig:?leftupleg$/i, /^leftupleg$/i, /^thigh[._]?l$/i, /^upleg[._]?l$/i, /^l[._]thigh$/i] },
  { key: "leftLeg", patterns: [/mixamorig:?leftleg$/i, /^leftleg$/i, /^calf[._]?l$/i, /^leg[._]?l$/i, /^l[._]leg$/i] },
  { key: "leftFoot", patterns: [/mixamorig:?leftfoot$/i, /^leftfoot$/i, /^foot[._]?l$/i, /^l[._]foot$/i] },
  { key: "rightUpLeg", patterns: [/mixamorig:?rightupleg$/i, /^rightupleg$/i, /^thigh[._]?r$/i, /^upleg[._]?r$/i, /^r[._]thigh$/i] },
  { key: "rightLeg", patterns: [/mixamorig:?rightleg$/i, /^rightleg$/i, /^calf[._]?r$/i, /^leg[._]?r$/i, /^r[._]leg$/i] },
  { key: "rightFoot", patterns: [/mixamorig:?rightfoot$/i, /^rightfoot$/i, /^foot[._]?r$/i, /^r[._]foot$/i] },
];

/**
 * Traverses a 3D object to find bones matching standard humanoid keys.
 */
export function resolveHumanoidBones(root: THREE.Object3D): Map<HumanoidBoneKey, THREE.Object3D> {
  const resolved = new Map<HumanoidBoneKey, THREE.Object3D>();
  const allBones: THREE.Object3D[] = [];

  root.traverse((child) => {
    if ((child as THREE.Bone).isBone || child.type === "Bone" || (child.name && /bone|joint|mixamo|arm|leg|hip|head|spine/i.test(child.name))) {
      allBones.push(child);
    }
  });

  for (const def of HUMANOID_BONE_PATTERNS) {
    for (const b of allBones) {
      if (def.patterns.some((p) => p.test(b.name))) {
        resolved.set(def.key, b);
        break;
      }
    }
  }

  return resolved;
}

/**
 * Retargets animation clips to the target skeleton bone names and disables root motion.
 */
export function retargetAnimationClip(
  clip: THREE.AnimationClip,
  sourceToCanonicalMap: Map<string, HumanoidBoneKey>,
  canonicalToTargetNameMap: Map<HumanoidBoneKey, string>
): THREE.AnimationClip {
  const newTracks: THREE.KeyframeTrack[] = [];

  for (const track of clip.tracks) {
    const dotIdx = track.name.lastIndexOf(".");
    if (dotIdx === -1) continue;

    const sourceBoneName = track.name.slice(0, dotIdx);
    const property = track.name.slice(dotIdx + 1);

    // Identify which canonical bone this source track belongs to
    let canonicalKey: HumanoidBoneKey | null = null;
    if (sourceToCanonicalMap.has(sourceBoneName)) {
      canonicalKey = sourceToCanonicalMap.get(sourceBoneName)!;
    } else {
      for (const def of HUMANOID_BONE_PATTERNS) {
        if (def.patterns.some((p) => p.test(sourceBoneName))) {
          canonicalKey = def.key;
          break;
        }
      }
    }

    if (!canonicalKey) continue;
    const targetBoneName = canonicalToTargetNameMap.get(canonicalKey);
    if (!targetBoneName) continue;

    // ROOT MOTION REMOVAL:
    // If this is a position track on the hips/pelvis bone, lock horizontal movement (X=0, Z=0)
    // while keeping vertical bounce/bob (Y) for natural gait.
    if (canonicalKey === "hips" && property === "position") {
      const values = track.values.slice();
      for (let i = 0; i < values.length; i += 3) {
        values[i] = 0; // Lock X
        values[i + 2] = 0; // Lock Z
      }
      const clonedTrack = track.clone();
      clonedTrack.name = `${targetBoneName}.${property}`;
      (clonedTrack as unknown as { values: Float32Array }).values = new Float32Array(values);
      newTracks.push(clonedTrack);
    } else {
      const clonedTrack = track.clone();
      clonedTrack.name = `${targetBoneName}.${property}`;
      newTracks.push(clonedTrack);
    }
  }

  return new THREE.AnimationClip(clip.name, clip.duration, newTracks);
}
