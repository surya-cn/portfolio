import * as THREE from "three";

export type CharacterAttachName = "rightHand" | "leftHand" | "head" | "root";

class CharacterAttachManager {
  private targets = new Map<CharacterAttachName, THREE.Object3D>();
  private scratchPos = new THREE.Vector3();
  private scratchQuat = new THREE.Quaternion();
  private scratchScale = new THREE.Vector3();

  register(name: CharacterAttachName, obj: THREE.Object3D) {
    this.targets.set(name, obj);
  }

  unregister(name: CharacterAttachName, obj?: THREE.Object3D) {
    const existing = this.targets.get(name);
    if (!obj || existing === obj) {
      this.targets.delete(name);
    }
  }

  getObject(name: CharacterAttachName): THREE.Object3D | null {
    return this.targets.get(name) || null;
  }

  getWorldTransform(
    name: CharacterAttachName,
    outPosition: THREE.Vector3,
    outQuaternion?: THREE.Quaternion
  ): boolean {
    const obj = this.targets.get(name);
    if (!obj) return false;
    obj.updateWorldMatrix(true, false);
    obj.matrixWorld.decompose(outPosition, outQuaternion || this.scratchQuat, this.scratchScale);
    return true;
  }
}

export const characterAttachManager = new CharacterAttachManager();
