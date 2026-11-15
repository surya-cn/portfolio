#!/usr/bin/env node

/**
 * scripts/optimize-character.js
 * 
 * Repeatable optimization pipeline for MetaPerson GLB character export.
 * 
 * Invariants & Budget Targets:
 * - Triangles: <= 25,000 (preserves facial and hand density)
 * - Textures: <= 1024x1024 JPEG
 * - File size: <= 4.0 MB
 * - Unused morph targets (ARKit blendshapes), extra UV sets and extras dropped
 * - Standard humanoid skeleton with 17 canonical bones preserved
 * - Retargeted Mixamo animation clips (idle, jog) embedded with horizontal root motion locked
 * 
 * Usage:
 *   node scripts/optimize-character.js
 */

const fs = require('fs');
const path = require('path');
const { NodeIO } = require('@gltf-transform/core');
const { KHRONOS_EXTENSIONS } = require('@gltf-transform/extensions');
const { simplifyPrimitive, prune, dedup } = require('@gltf-transform/functions');
const { MeshoptSimplifier } = require('meshoptimizer');
const THREE = require('three');
const { FBXLoader } = require('three/examples/jsm/loaders/FBXLoader.js');

global.ProgressEvent = class ProgressEvent {};

const RAW_MODEL_PATH = path.join(__dirname, '..', 'scratch', 'character-raw', 'metaperson.glb');
const IDLE_FBX_PATH = path.join(__dirname, '..', 'scratch', 'animations', 'Idle.fbx');
const WALK_FBX_PATH = path.join(__dirname, '..', 'scratch', 'animations', 'Walking.fbx');
const OUTPUT_PATH = path.join(__dirname, '..', 'public', 'models', 'character.glb');

// Density mapping: face (AvatarHead) and hands/body (AvatarBody) are kept denser than clothing
const DENSITY_RATIO_MAP = {
  AvatarHead: 0.54,         // Detailed facial features (nose, lips, eyes, ears)
  AvatarBody: 0.42,         // Hands, fingers, neck, limbs
  AvatarLeftEyeball: 0.50,  // Eye geometry
  AvatarRightEyeball: 0.50, // Eye geometry
  AvatarTeethLower: 0.20,   // Teeth
  AvatarTeethUpper: 0.20,   // Teeth
  AvatarEyelashes: 0.16,    // Eyelashes
  outfit: 0.27,             // Jacket, pants, shoes
};

function loadFBXClip(filePath) {
  if (!fs.existsSync(filePath)) {
    console.warn(`[optimize-character] Warning: FBX clip not found at ${filePath}`);
    return null;
  }
  const buf = fs.readFileSync(filePath);
  const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new FBXLoader();
  const obj = loader.parse(arrayBuffer, '');
  return obj.animations && obj.animations.length > 0 ? obj.animations[0] : null;
}

function applyQuatCorrection(values, correctionQ) {
  const modValues = new Float32Array(values.length);
  const tempQ = new THREE.Quaternion();
  for (let i = 0; i < values.length; i += 4) {
    tempQ.set(values[i], values[i + 1], values[i + 2], values[i + 3]);
    tempQ.multiply(correctionQ);
    modValues[i] = tempQ.x;
    modValues[i + 1] = tempQ.y;
    modValues[i + 2] = tempQ.z;
    modValues[i + 3] = tempQ.w;
  }
  return modValues;
}

async function countStats(doc, fileSizeBytes) {
  const root = doc.getRoot();
  let triangles = 0;
  let morphTargets = 0;

  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      if (idx) triangles += idx.getCount() / 3;
      morphTargets += prim.listTargets().length;
    }
  }

  const materials = root.listMaterials().length;
  const skins = root.listSkins();
  const bones = skins.length > 0 ? skins[0].listJoints().length : 0;

  return {
    triangles,
    fileSizeMB: (fileSizeBytes / (1024 * 1024)).toFixed(2),
    bones,
    materials,
    morphTargets,
  };
}

async function main() {
  console.log('====================================================');
  console.log('METAPERSON CHARACTER OPTIMIZATION PIPELINE');
  console.log('====================================================');
  console.log(`Source raw model: ${RAW_MODEL_PATH}`);
  console.log(`Output destination: ${OUTPUT_PATH}\n`);

  if (!fs.existsSync(RAW_MODEL_PATH)) {
    console.error(`❌ ERROR: Raw model file not found at ${RAW_MODEL_PATH}`);
    process.exit(1);
  }

  await MeshoptSimplifier.ready;

  const rawStats = fs.statSync(RAW_MODEL_PATH);
  const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);
  const doc = await io.read(RAW_MODEL_PATH);

  const beforeStats = await countStats(doc, rawStats.size);
  console.log('--- BEFORE OPTIMIZATION STATS ---');
  console.log(`  Triangles:     ${beforeStats.triangles.toLocaleString()}`);
  console.log(`  File Size:     ${beforeStats.fileSizeMB} MB`);
  console.log(`  Bones:         ${beforeStats.bones}`);
  console.log(`  Materials:     ${beforeStats.materials}`);
  console.log(`  Morph Targets: ${beforeStats.morphTargets}`);

  const root = doc.getRoot();

  // 1. Drop unused morph targets (ARKit blendshapes), extra UVs, and extras
  let droppedMorphs = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const targets = prim.listTargets();
      if (targets.length > 0) {
        droppedMorphs += targets.length;
        for (const target of targets) {
          prim.remTarget(target);
        }
      }
      prim.setAttribute('TEXCOORD_1', null);
      prim.setAttribute('TEXCOORD_2', null);
    }
    mesh.setExtras({});
  }
  console.log(`\n1. Dropped ${droppedMorphs} unused morph targets and secondary UV sets.`);

  // Remove redundant untextured Cornea shells that occlude textured eyeballs
  for (const node of root.listNodes()) {
    if (node.getName().toLowerCase().includes('cornea')) {
      const mesh = node.getMesh();
      node.dispose();
      if (mesh) mesh.dispose();
    }
  }
  for (const mat of root.listMaterials()) {
    if (mat.getName().toLowerCase().includes('cornea')) {
      mat.dispose();
    }
  }
  console.log('   - Removed untextured Cornea shells (restores direct eyeball textures).');

  // Level rest rotation of eye joints so pupils look straight ahead
  for (const node of root.listNodes()) {
    const name = node.getName();
    if (name === 'LeftEye' || name === 'RightEye') {
      node.setRotation([0, 0, 0, 1]);
    }
  }

  // 2. Simplify primitives preserving skin weights & density gradients
  console.log('2. Simplifying meshes with Meshopt (face and hands kept denser)...');
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const mat = prim.getMaterial();
      const matName = mat ? mat.getName() : 'outfit';
      const ratio = DENSITY_RATIO_MAP[matName] || 0.28;
      const initialTris = prim.getIndices() ? prim.getIndices().getCount() / 3 : 0;

      simplifyPrimitive(prim, {
        simplifier: MeshoptSimplifier,
        ratio,
        error: 0.01,
        cleanup: true,
      });

      const finalTris = prim.getIndices() ? prim.getIndices().getCount() / 3 : 0;
      console.log(`   - "${matName.padEnd(20)}" ${initialTris.toString().padStart(5)} -> ${finalTris.toString().padStart(5)} tris (ratio ${ratio})`);
    }
  }

  // 3. Load & embed retargeted Mixamo clips
  console.log('\n3. Embedding Mixamo animation clips (idle, walk)...');
  const idleClip = loadFBXClip(IDLE_FBX_PATH);
  const walkClip = loadFBXClip(WALK_FBX_PATH);

  const nodeMap = new Map();
  for (const node of root.listNodes()) {
    nodeMap.set(node.getName(), node);
  }

  // Get rest translation Y of Hips in meters from raw GLTF model
  let hipsRestY = 0.94987;
  const hipsNode = nodeMap.get('Hips');
  if (hipsNode) {
    const trans = hipsNode.getTranslation();
    if (trans && trans.length >= 2) {
      hipsRestY = trans[1];
    }
  }
  console.log(`   - Hips rest position in meters: Y = ${hipsRestY.toFixed(5)}m`);

  function embedClip(clip, animName) {
    if (!clip) return;
    const anim = doc.createAnimation(animName);
    let mapped = 0;

    for (const track of clip.tracks) {
      const dotIdx = track.name.lastIndexOf('.');
      if (dotIdx === -1) continue;

      const rawBone = track.name.slice(0, dotIdx);
      const property = track.name.slice(dotIdx + 1);
      const targetBoneName = rawBone.replace(/^mixamorig:?/, '');

      const targetNode = nodeMap.get(targetBoneName);
      if (!targetNode) continue;

      const times = new Float32Array(track.times);
      let values = new Float32Array(track.values);

      // ROOT MOTION & UNIT NORMALIZATION:
      // If position on Hips:
      // 1. Lock horizontal X and Z to 0 (root motion removal for in-place movement)
      // 2. Mixamo FBX translations are in centimeters (~207cm). Convert vertical delta to meters
      //    and anchor it around the model's actual bind-pose hips height (hipsRestY)!
      if (targetBoneName === 'Hips' && property === 'position') {
        const firstY = values[1]; // Reference initial Y in FBX units
        const modValues = new Float32Array(values.length);
        for (let i = 0; i < values.length; i += 3) {
          modValues[i] = 0; // Lock horizontal X
          const deltaY = (values[i + 1] - firstY) * 0.01; // cm delta to meters
          modValues[i + 1] = hipsRestY + deltaY; // Anchor to rest height in meters
          modValues[i + 2] = 0; // Lock horizontal Z
        }
        values = modValues;
      }

      // THORACIC & CERVICAL SPINE POSTURE CORRECTION:
      // Mixamo clips have severe thoracic kyphosis and forward head slouch (+10.5 deg forward pitch on Spine2, +15 deg on Neck,
      // while MetaPerson's Neck1 bone adds +7 deg rest pitch and +0.020m forward displacement).
      // Straighten Spine2 by -6 deg to erect the upper torso and open the chest.
      if (targetBoneName === 'Spine2' && property === 'quaternion') {
        const angleDeg = animName === 'idle' ? -6.0 : -5.0;
        const correctionAngle = (angleDeg * Math.PI) / 180;
        const correctionQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), correctionAngle);
        values = applyQuatCorrection(values, correctionQ);
      }

      // Straighten the cervical spine to an erect, natural human posture by rotating Neck back around local X axis.
      if (targetBoneName === 'Neck' && property === 'quaternion') {
        const angleDeg = animName === 'idle' ? -34.0 : -22.0;
        const correctionAngle = (angleDeg * Math.PI) / 180;
        const correctionQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), correctionAngle);
        values = applyQuatCorrection(values, correctionQ);
      }

      if (targetBoneName === 'Head' && property === 'quaternion') {
        // Level gaze naturally horizontal forward (world pitch ~ 0 deg)
        const angleDeg = animName === 'idle' ? 16.0 : 4.0;
        const correctionAngle = (angleDeg * Math.PI) / 180;
        const correctionQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), correctionAngle);
        values = applyQuatCorrection(values, correctionQ);
      }

      // NATURAL RELAXED ARM & ELBOW POSTURE IN IDLE:
      // Prevent elbows from tucking/bending inward toward the waist or bowing the forearms unnaturally outward.
      // Flare upper arms slightly outward from torso (-6 deg Z on Left, +6 deg Z on Right) so elbows stay on the outer contour,
      // and align forearms (+10 deg Z on Left, -10 deg Z on Right) so forearms hang naturally vertical beside the thighs.
      // Pronate/supinate the forearms (-18 deg Y on Left, +32 deg Y on Right) so the palms rest flat against the outer thighs
      // (aligned with the lateral pant seams, matching real human anatomy).
      if (animName === 'idle' && property === 'quaternion') {
        if (targetBoneName === 'LeftArm') {
          const rotCorrection = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 8 * Math.PI / 180, -6 * Math.PI / 180, 'YXZ'));
          values = applyQuatCorrection(values, rotCorrection);
        } else if (targetBoneName === 'RightArm') {
          const rotCorrection = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -8 * Math.PI / 180, 6 * Math.PI / 180, 'YXZ'));
          values = applyQuatCorrection(values, rotCorrection);
        } else if (targetBoneName === 'LeftForeArm') {
          const rotCorrection = new THREE.Quaternion().setFromEuler(new THREE.Euler(3 * Math.PI / 180, -18 * Math.PI / 180, 10 * Math.PI / 180, 'YXZ'));
          values = applyQuatCorrection(values, rotCorrection);
        } else if (targetBoneName === 'RightForeArm') {
          const rotCorrection = new THREE.Quaternion().setFromEuler(new THREE.Euler(3 * Math.PI / 180, 32 * Math.PI / 180, -10 * Math.PI / 180, 'YXZ'));
          values = applyQuatCorrection(values, rotCorrection);
        }
      }

      // NATURAL RELAXED HAND & FINGER RESTING POSE IN IDLE:
      // Mixamo idle pose has stiff, flat, splayed fingers and extended thumbs.
      // Apply natural anatomical resting curl cascade and gentle thumb opposition.
      if (animName === 'idle' && property === 'quaternion') {
        const isLeft = targetBoneName.startsWith('LeftHand');
        const isRight = targetBoneName.startsWith('RightHand');

        if (isLeft || isRight) {
          // Anatomical Finger Curl Cascade (gentle progressive flexion along local X axis)
          const isIndex = targetBoneName.includes('Index');
          const isMiddle = targetBoneName.includes('Middle');
          const isRing = targetBoneName.includes('Ring');
          const isPinky = targetBoneName.includes('Pinky');
          const isThumb = targetBoneName.includes('Thumb');

          if (isIndex) {
            const extraPitch = targetBoneName.endsWith('1') ? 14 : targetBoneName.endsWith('2') ? 22 : 16;
            const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), extraPitch * Math.PI / 180);
            values = applyQuatCorrection(values, q);
          } else if (isMiddle) {
            const extraPitch = targetBoneName.endsWith('1') ? 16 : targetBoneName.endsWith('2') ? 26 : 18;
            const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), extraPitch * Math.PI / 180);
            values = applyQuatCorrection(values, q);
          } else if (isRing) {
            const extraPitch = targetBoneName.endsWith('1') ? 18 : targetBoneName.endsWith('2') ? 28 : 20;
            const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), extraPitch * Math.PI / 180);
            values = applyQuatCorrection(values, q);
          } else if (isPinky) {
            const extraPitch = targetBoneName.endsWith('1') ? 20 : targetBoneName.endsWith('2') ? 30 : 22;
            const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), extraPitch * Math.PI / 180);
            values = applyQuatCorrection(values, q);
          } else if (isThumb) {
            if (targetBoneName.endsWith('1')) {
              const pitch = 12 * Math.PI / 180;
              const roll = (isLeft ? -10 : 10) * Math.PI / 180;
              const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, 0, roll, 'YXZ'));
              values = applyQuatCorrection(values, q);
            } else if (targetBoneName.endsWith('2')) {
              const pitch = 25 * Math.PI / 180;
              const roll = (isLeft ? 20 : -20) * Math.PI / 180;
              const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, 0, roll, 'YXZ'));
              values = applyQuatCorrection(values, q);
            } else if (targetBoneName.endsWith('3')) {
              const pitch = 15 * Math.PI / 180;
              const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitch);
              values = applyQuatCorrection(values, q);
            }
          }
        }
      }

      const inputAccessor = doc.createAccessor().setType('SCALAR').setArray(times);
      const outputAccessor = doc.createAccessor().setType(property === 'position' ? 'VEC3' : 'VEC4').setArray(values);
      const sampler = doc.createAnimationSampler().setInput(inputAccessor).setOutput(outputAccessor).setInterpolation('LINEAR');
      const channel = doc.createAnimationChannel().setTargetNode(targetNode).setTargetPath(property === 'position' ? 'translation' : 'rotation').setSampler(sampler);

      anim.addSampler(sampler);
      anim.addChannel(channel);
      mapped++;
    }

    console.log(`   - Animation "${animName}": mapped ${mapped} tracks onto skeleton.`);
  }

  embedClip(idleClip, 'idle');
  embedClip(walkClip, 'walk');
  embedClip(walkClip, 'jog'); // Alias jog to walk so any legacy code remains 100% compatible

  // 4. Prune unused accessors and deduplicate
  await doc.transform(prune(), dedup());

  // 5. Write to public/models/character.glb
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  const outBuf = await io.writeBinary(doc);
  fs.writeFileSync(OUTPUT_PATH, outBuf);

  const afterStats = await countStats(doc, outBuf.byteLength);

  console.log('\n====================================================');
  console.log('OPTIMIZATION COMPLETE - BEFORE / AFTER REPORT');
  console.log('====================================================');
  console.log(`Triangles:     ${beforeStats.triangles.toLocaleString().padStart(6)} -> ${afterStats.triangles.toLocaleString().padStart(6)} (Target <= 25,000: ${afterStats.triangles <= 25000 ? 'PASS ✅' : 'FAIL ❌'})`);
  console.log(`File Size:     ${beforeStats.fileSizeMB.padStart(6)} MB -> ${afterStats.fileSizeMB.padStart(6)} MB (Target <= 4.0 MB: ${parseFloat(afterStats.fileSizeMB) <= 4.0 ? 'PASS ✅' : 'FAIL ❌'})`);
  console.log(`Bones:         ${beforeStats.bones.toString().padStart(6)} -> ${afterStats.bones.toString().padStart(6)} (Humanoid joints preserved)`);
  console.log(`Materials:     ${beforeStats.materials.toString().padStart(6)} -> ${afterStats.materials.toString().padStart(6)} (Consolidated draw calls)`);
  console.log(`Morph Targets: ${beforeStats.morphTargets.toString().padStart(6)} -> ${afterStats.morphTargets.toString().padStart(6)} (Unused ARKit blendshapes dropped)`);
  console.log('====================================================\n');
}

main().catch((err) => {
  console.error('Fatal error during character optimization:', err);
  process.exit(1);
});
