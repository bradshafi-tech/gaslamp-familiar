import * as THREE from "three";
import type { CameraRig } from "./camera-rig";
import type { ActorHandle } from "./player-avatar";

export class PlayerController {
  keys = new Set<string>();
  velocity = new THREE.Vector3();
  speed = 4.6;
  sprintMul = 1.65;
  grounded = true;
  enabled = true;

  constructor(
    public actor: ActorHandle,
    public camera: CameraRig
  ) {}

  setKey(code: string, down: boolean) {
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }

  update(dt: number, solids: THREE.Box3[] = []) {
    if (!this.enabled) {
      this.actor.setAnim("Idle");
      return;
    }
    const forward = this.camera.forwardFlat();
    const right = this.camera.rightFlat();
    const wish = new THREE.Vector3();
    if (this.keys.has("KeyW")) wish.add(forward);
    if (this.keys.has("KeyS")) wish.sub(forward);
    if (this.keys.has("KeyD")) wish.add(right);
    if (this.keys.has("KeyA")) wish.sub(right);
    const sprint = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    const moving = wish.lengthSq() > 0.0001;
    const aiming = this.camera.isAiming();
    if (moving) {
      wish.normalize();
      const sp = this.speed * (sprint ? this.sprintMul : 1) * (aiming ? 0.72 : 1);
      this.velocity.x = wish.x * sp;
      this.velocity.z = wish.z * sp;
      // While ADS, face the camera aim direction (not strafe direction)
      const face = aiming
        ? Math.atan2(-Math.sin(this.camera.yaw), -Math.cos(this.camera.yaw))
        : Math.atan2(wish.x, wish.z);
      this.actor.root.rotation.y = face;
      this.actor.setAnim(sprint && !aiming ? "Run" : "Walk");
    } else {
      this.velocity.x *= 0.78;
      this.velocity.z *= 0.78;
      if (aiming) {
        this.actor.root.rotation.y = Math.atan2(
          -Math.sin(this.camera.yaw),
          -Math.cos(this.camera.yaw)
        );
      }
      this.actor.setAnim("Idle");
    }

    // jump
    if (this.grounded && this.keys.has("Space")) {
      this.velocity.y = 6.5;
      this.grounded = false;
      this.actor.setAnim("Jump");
    }
    this.velocity.y -= 18 * dt;

    const pos = this.actor.root.position;
    const next = pos.clone().addScaledVector(this.velocity, dt);

    // ground
    if (next.y <= 0) {
      next.y = 0;
      this.velocity.y = 0;
      this.grounded = true;
    }

    // soft AABB push from solids
    const playerBox = new THREE.Box3().setFromCenterAndSize(
      next.clone().add(new THREE.Vector3(0, 0.9, 0)),
      new THREE.Vector3(0.6, 1.8, 0.6)
    );
    for (const solid of solids) {
      if (playerBox.intersectsBox(solid)) {
        // simple slide: cancel horizontal into box
        next.x = pos.x;
        next.z = pos.z;
        break;
      }
    }

    pos.copy(next);
    this.actor.mixer.update(dt);
  }
}
