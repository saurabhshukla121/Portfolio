import * as THREE from 'three';

export class PhysicsBody {
  id: string;
  mass: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  force: THREE.Vector3;
  isFixed: boolean; // For the central avatar

  constructor(id: string, mass: number, position: THREE.Vector3, velocity: THREE.Vector3, isFixed: boolean = false) {
    this.id = id;
    this.mass = mass;
    this.position = position.clone();
    this.velocity = velocity.clone();
    this.force = new THREE.Vector3(0, 0, 0);
    this.isFixed = isFixed;
  }
}

export class NBodySimulation {
  bodies: PhysicsBody[] = [];
  G: number = 0.5; // Gravitational constant (tuned for visuals)
  softening: number = 0.5; // Prevent infinite forces at distance 0
  maxVelocity: number = 5;

  addBody(body: PhysicsBody) {
    this.bodies.push(body);
  }

  update(dt: number) {
    // 1. Reset forces
    for (const body of this.bodies) {
      body.force.set(0, 0, 0);
    }

    // 2. Accumulate pairwise gravitational forces
    for (let i = 0; i < this.bodies.length; i++) {
      for (let j = i + 1; j < this.bodies.length; j++) {
        const b1 = this.bodies[i];
        const b2 = this.bodies[j];

        const diff = new THREE.Vector3().subVectors(b2.position, b1.position);
        const distSq = diff.lengthSq() + this.softening;
        const dist = Math.sqrt(distSq);

        // F = G * (m1 * m2) / r^2
        const forceMag = (this.G * b1.mass * b2.mass) / distSq;
        
        // Force vector direction
        const forceVec = diff.normalize().multiplyScalar(forceMag);

        b1.force.add(forceVec);
        b2.force.sub(forceVec); // Newton's third law
      }
    }

    // 3. Integrate (Semi-implicit Euler)
    for (const body of this.bodies) {
      if (body.isFixed) continue;

      // a = F / m
      const acceleration = body.force.clone().divideScalar(body.mass);
      
      // v = v + a * dt
      body.velocity.add(acceleration.multiplyScalar(dt));

      // Velocity damping/clamping
      body.velocity.clampLength(0, this.maxVelocity);

      // p = p + v * dt
      body.position.add(body.velocity.clone().multiplyScalar(dt));
    }
  }

  getBody(id: string) {
    return this.bodies.find(b => b.id === id);
  }
}
