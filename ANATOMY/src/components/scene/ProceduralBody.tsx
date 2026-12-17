import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { AnatomyPart } from './AnatomyPart';
import { Skeleton206 } from './Skeleton206';
import { Muscles600 } from './Muscles600';
import { createLoftedAnatomyGeometry } from './anatomyGeometry';

interface ProceduralBodyProps {
  clippingPlanes: THREE.Plane[];
}

/**
 * High-detail sculpted procedural 3D human anatomy figure spanning all 8 systems
 * and 4 dissection depths. Uses variable-profile lofted organic geometry, fibrous
 * muscle striations, white aponeurotic tendons, costal cartilages, sulci/gyri brain,
 * coronary-veined heart, and moist visceral clearcoat materials.
 */
export const ProceduralBody: React.FC<ProceduralBodyProps> = ({ clippingPlanes }) => {
  const heartRef = useRef<THREE.Group>(null);
  const lungsRef = useRef<THREE.Group>(null);

  // Physiological resting heartbeat (~72 bpm) and breathing (~14 breaths/min)
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (heartRef.current) {
      const beat = Math.pow(Math.max(0, Math.sin(t * 3.8)), 7) * 0.048;
      heartRef.current.scale.setScalar(1 + beat);
    }
    if (lungsRef.current) {
      const breath = Math.sin(t * 1.4) * 0.022;
      lungsRef.current.scale.set(1 + breath, 1 + breath * 0.65, 1 + breath * 1.15);
    }
  });

  // Precompute sculpted organic visceral & vascular geometries once
  const geos = useMemo(() => {
    // ---- CARDIOVASCULAR & VISCERA ----
    const aortaGeo = createLoftedAnatomyGeometry(
      [
        [0.03, 0.81, 0.048],
        [0.008, 0.94, 0.032],
        [0.038, 0.965, -0.02],
        [0.04, 0.78, -0.062],
        [0.022, 0.45, -0.052],
        [0.008, 0.11, -0.042],
      ],
      (t) => {
        const r = 0.023 - t * 0.006;
        return [r, r];
      },
      38,
      14
    );

    const carotidBranches = [
      createLoftedAnatomyGeometry(
        [
          [-0.012, 0.955, 0.02],
          [-0.038, 1.09, 0.012],
          [-0.044, 1.32, 0.005],
        ],
        () => [0.008, 0.008],
        16,
        10
      ),
      createLoftedAnatomyGeometry(
        [
          [0.018, 0.965, 0.005],
          [0.042, 1.11, 0.006],
          [0.044, 1.32, 0.005],
        ],
        () => [0.008, 0.008],
        16,
        10
      ),
      createLoftedAnatomyGeometry(
        [
          [0.036, 0.96, -0.015],
          [0.18, 1.04, 0.0],
          [0.34, 0.96, 0.0],
        ],
        () => [0.008, 0.008],
        16,
        10
      ),
      createLoftedAnatomyGeometry(
        [
          [-0.028, 1.04, 0.015],
          [-0.18, 1.04, 0.0],
          [-0.34, 0.96, 0.0],
        ],
        () => [0.008, 0.008],
        16,
        10
      ),
    ];

    const coronaryLAD = createLoftedAnatomyGeometry(
      [
        [0.02, 0.825, 0.118],
        [0.048, 0.785, 0.132],
        [0.072, 0.735, 0.118],
        [0.088, 0.70, 0.095],
      ],
      (t) => [0.0045 * (1 - t * 0.45), 0.0045 * (1 - t * 0.45)],
      16,
      8
    );

    const stomachGeo = createLoftedAnatomyGeometry(
      [
        [0.035, 0.56, 0.02],
        [0.125, 0.53, 0.05],
        [0.142, 0.45, 0.072],
        [0.095, 0.39, 0.078],
        [0.015, 0.40, 0.055],
      ],
      (t) => {
        const belly = 0.022 + Math.sin(Math.pow(t, 0.8) * Math.PI) * 0.046;
        return [belly, belly * 0.85];
      },
      26,
      16
    );

    const siPoints: [number, number, number][] = [];
    for (let i = 0; i <= 34; i++) {
      const u = i / 34;
      const y = 0.35 - u * 0.27;
      const x = Math.sin(u * Math.PI * 9) * 0.118;
      const z = 0.072 + Math.cos(u * Math.PI * 18) * 0.026;
      siPoints.push([x, y, z]);
    }
    const smallIntestineGeo = createLoftedAnatomyGeometry(
      siPoints,
      (t) => {
        const h = 0.022 + Math.sin(t * Math.PI * 36) * 0.003;
        return [h, h];
      },
      96,
      10
    );

    const largeIntestineGeo = createLoftedAnatomyGeometry(
      [
        [-0.175, 0.07, 0.06],
        [-0.185, 0.21, 0.066],
        [-0.168, 0.365, 0.075],
        [-0.05, 0.388, 0.094],
        [0.08, 0.382, 0.092],
        [0.172, 0.36, 0.074],
        [0.182, 0.20, 0.062],
        [0.145, 0.06, 0.035],
        [0.04, -0.02, -0.008],
        [0.0, -0.08, -0.03],
      ],
      (t) => {
        // Haustra sacculations along colon
        const haustra = 0.031 + Math.sin(t * Math.PI * 44) * 0.0055;
        return [haustra, haustra * 0.92];
      },
      92,
      12
    );

    const sciaticGeos = [-1, 1].map((sign) =>
      createLoftedAnatomyGeometry(
        [
          [sign * 0.048, 0.08, -0.092],
          [sign * 0.145, -0.05, -0.096],
          [sign * 0.175, -0.45, -0.075],
          [sign * 0.182, -0.88, -0.045],
          [sign * 0.188, -1.36, -0.032],
        ],
        (t) => {
          const r = 0.011 * (1 - t * 0.35);
          return [r, r];
        },
        32,
        8
      )
    );

    return {
      aortaGeo,
      carotidBranches,
      coronaryLAD,
      stomachGeo,
      smallIntestineGeo,
      largeIntestineGeo,
      sciaticGeos,
    };
  }, []);

  const vertebraeData = useMemo(() => {
    const arr: { y: number; z: number; r: number }[] = [];
    for (let i = 0; i < 24; i++) {
      const u = i / 23;
      const y = 1.31 - u * 1.24;
      // Physiological cervical lordosis, thoracic kyphosis, lumbar lordosis
      const z =
        -0.085 -
        Math.sin(u * Math.PI * 2.15 - 0.5) * 0.034 -
        (u > 0.25 && u < 0.72 ? 0.018 : 0);
      const r = 0.028 + u * 0.022;
      arr.push({ y, z, r });
    }
    return arr;
  }, []);

  return (
    <group name="procedural_human_rig">
      {/* ==================== SKELETAL SYSTEM (All 206 Bones + Knee Joint) ==================== */}
      <Skeleton206 clippingPlanes={clippingPlanes} />

      {/* ==================== NERVOUS SYSTEM ==================== */}
      <AnatomyPart
        id="brain"
        baseColor="#e7b2a4"
        textureKind="brain"
        roughness={0.42}
        clearcoat={0.35}
        clearcoatRoughness={0.28}
        clippingPlanes={clippingPlanes}
        forceOpaque
      >
        {(mat) => (
          <group position={[0, 1.62, -0.01]}>
            {/* Sculpted Left & Right Cerebral Hemispheres */}
            {[-0.052, 0.052].map((x, idx) => (
              <group key={idx} position={[x, 0.022, 0]}>
                {/* Frontal + Parietal + Occipital main hemisphere */}
                <mesh scale={[0.76, 0.94, 1.24]}>
                  <sphereGeometry args={[0.094, 32, 24]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                {/* Temporal lobe bulge */}
                <mesh position={[x > 0 ? 0.022 : -0.022, -0.036, 0.01]} scale={[0.68, 0.56, 1.05]}>
                  <sphereGeometry args={[0.054, 20, 16]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              </group>
            ))}
            {/* Foliated Cerebellum */}
            {[-0.038, 0.038].map((cx, ci) => (
              <mesh key={ci} position={[cx, -0.068, -0.068]} scale={[0.92, 0.68, 0.78]}>
                <sphereGeometry args={[0.048, 20, 16]} />
                <meshPhysicalMaterial {...mat} color="#d49283" />
              </mesh>
            ))}
            {/* Pons & Medulla oblongata (Brainstem) */}
            <mesh position={[0, -0.082, -0.014]} scale={[1.15, 0.95, 0.95]}>
              <sphereGeometry args={[0.030, 16, 14]} />
              <meshPhysicalMaterial {...mat} color="#f2cbb8" />
            </mesh>
            <mesh position={[0, -0.132, -0.028]} rotation={[0.18, 0, 0]}>
              <cylinderGeometry args={[0.021, 0.014, 0.095, 14]} />
              <meshPhysicalMaterial {...mat} color="#f2cbb8" />
            </mesh>
          </group>
        )}
      </AnatomyPart>

      <AnatomyPart
        id="spinal_cord"
        baseColor="#facc15"
        roughness={0.32}
        clearcoat={0.25}
        clippingPlanes={clippingPlanes}
        forceOpaque
      >
        {(mat) => (
          <group>
            <mesh position={[0, 0.72, -0.105]}>
              <cylinderGeometry args={[0.013, 0.010, 1.24, 14]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {/* Segmental spinal nerve roots */}
            {vertebraeData.slice(2, 19).map((v, idx) => (
              <group key={idx} position={[0, v.y, v.z + 0.005]}>
                {[-1, 1].map((sign) => (
                  <mesh
                    key={sign}
                    position={[sign * 0.042, -0.01, 0.005]}
                    rotation={[0, 0, sign * -1.22]}
                  >
                    <cylinderGeometry args={[0.0035, 0.0025, 0.075, 6]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        )}
      </AnatomyPart>

      <AnatomyPart
        id="sciatic_nerve"
        baseColor="#eab308"
        roughness={0.34}
        clearcoat={0.2}
        clippingPlanes={clippingPlanes}
      >
        {(mat) => (
          <group>
            {geos.sciaticGeos.map((geo, idx) => (
              <mesh key={idx} geometry={geo}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            ))}
          </group>
        )}
      </AnatomyPart>

      {/* ==================== CARDIOVASCULAR SYSTEM ==================== */}
      <AnatomyPart
        id="heart"
        baseColor="#b91c1c"
        textureKind="organ"
        roughness={0.26}
        clearcoat={0.65}
        clearcoatRoughness={0.18}
        clippingPlanes={clippingPlanes}
        forceOpaque
      >
        {(mat) => (
          <group ref={heartRef}>
            <group position={[0.042, 0.785, 0.062]} rotation={[0.14, -0.22, -0.38]}>
              {/* Left & Right Ventricular Mass */}
              <mesh scale={[0.92, 1.2, 0.86]}>
                <sphereGeometry args={[0.086, 28, 24]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
              {/* Apex tip */}
              <mesh position={[0.015, -0.085, 0.012]} rotation={[0.1, 0, 0.12]}>
                <coneGeometry args={[0.048, 0.068, 20]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
              {/* Right & Left Atria */}
              <mesh position={[-0.048, 0.064, -0.012]} scale={[1.0, 0.9, 0.92]}>
                <sphereGeometry args={[0.046, 20, 16]} />
                <meshPhysicalMaterial {...mat} color="#991b1b" />
              </mesh>
              <mesh position={[0.036, 0.062, -0.022]} scale={[1.05, 0.85, 0.9]}>
                <sphereGeometry args={[0.044, 20, 16]} />
                <meshPhysicalMaterial {...mat} color="#dc2626" />
              </mesh>
              {/* Pulmonary Trunk */}
              <mesh position={[0.012, 0.086, 0.034]} rotation={[0.38, 0.22, 0.28]}>
                <cylinderGeometry args={[0.020, 0.023, 0.095, 14]} />
                <meshPhysicalMaterial {...mat} color="#3b82f6" />
              </mesh>
            </group>
            {/* Epicardial Left Anterior Descending Coronary Artery */}
            <mesh geometry={geos.coronaryLAD}>
              <meshPhysicalMaterial {...mat} color="#ef4444" clearcoat={0.7} />
            </mesh>
          </group>
        )}
      </AnatomyPart>

      <AnatomyPart
        id="aorta"
        baseColor="#dc2626"
        textureKind="organ"
        roughness={0.28}
        clearcoat={0.55}
        clippingPlanes={clippingPlanes}
        forceOpaque
      >
        {(mat) => (
          <group>
            <mesh geometry={geos.aortaGeo}>
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {geos.carotidBranches.map((geo, idx) => (
              <mesh key={idx} geometry={geo}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            ))}
            {/* Common Iliac bifurcation */}
            {[-1, 1].map((sign) => (
              <mesh
                key={sign}
                position={[sign * 0.072, 0.01, -0.022]}
                rotation={[0.16, 0, sign * 0.54]}
              >
                <cylinderGeometry args={[0.015, 0.012, 0.23, 12]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
            ))}
          </group>
        )}
      </AnatomyPart>

      <AnatomyPart
        id="vena_cava"
        baseColor="#2563eb"
        textureKind="organ"
        roughness={0.32}
        clearcoat={0.48}
        clippingPlanes={clippingPlanes}
        forceOpaque
      >
        {(mat) => (
          <group>
            <mesh position={[-0.048, 0.94, 0.02]}>
              <cylinderGeometry args={[0.019, 0.021, 0.24, 14]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            <mesh position={[-0.055, 0.44, -0.03]}>
              <cylinderGeometry args={[0.021, 0.023, 0.68, 14]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {[-1, 1].map((sign) => (
              <mesh
                key={sign}
                position={[sign * 0.072 - 0.028, 1.09, 0.01]}
                rotation={[0, 0, sign * -0.52]}
              >
                <cylinderGeometry args={[0.012, 0.014, 0.17, 12]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
            ))}
          </group>
        )}
      </AnatomyPart>

      <AnatomyPart
        id="femoral_artery"
        baseColor="#e11d48"
        roughness={0.3}
        clearcoat={0.45}
        clippingPlanes={clippingPlanes}
      >
        {(mat) => (
          <group>
            {[-1, 1].map((sign) => (
              <group key={sign}>
                <mesh position={[sign * 0.162, -0.44, 0.046]} rotation={[0.03, 0, sign * -0.05]}>
                  <cylinderGeometry args={[0.011, 0.008, 0.82, 12]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh position={[sign * 0.144, -0.44, 0.042]} rotation={[0.03, 0, sign * -0.05]}>
                  <cylinderGeometry args={[0.010, 0.008, 0.82, 12]} />
                  <meshPhysicalMaterial {...mat} color="#3b82f6" />
                </mesh>
              </group>
            ))}
          </group>
        )}
      </AnatomyPart>

      {/* ==================== RESPIRATORY SYSTEM ==================== */}
      <AnatomyPart
        id="lungs"
        baseColor="#e497a8"
        textureKind="lung"
        roughness={0.5}
        clearcoat={0.28}
        clearcoatRoughness={0.35}
        clippingPlanes={clippingPlanes}
      >
        {(mat) => (
          <group ref={lungsRef} position={[0, 0.815, 0.018]}>
            {/* Right Lung (Superior, Middle, Inferior lobes sculpted) */}
            <group position={[-0.142, 0, 0]}>
              <mesh position={[0.008, 0.115, -0.006]} scale={[0.76, 0.92, 0.78]}>
                <sphereGeometry args={[0.098, 24, 20]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
              <mesh position={[-0.006, 0.0, 0.018]} scale={[0.92, 0.78, 0.82]}>
                <sphereGeometry args={[0.106, 24, 20]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
              <mesh position={[-0.01, -0.105, -0.012]} scale={[0.98, 0.82, 0.86]}>
                <sphereGeometry args={[0.106, 24, 20]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
            </group>
            {/* Left Lung (Superior & Inferior lobes with cardiac notch) */}
            <group position={[0.155, 0.01, -0.005]}>
              <mesh position={[-0.008, 0.105, -0.004]} scale={[0.72, 0.95, 0.76]}>
                <sphereGeometry args={[0.095, 24, 20]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
              <mesh position={[0.014, -0.065, -0.014]} scale={[0.88, 1.12, 0.82]}>
                <sphereGeometry args={[0.102, 24, 20]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
            </group>
          </group>
        )}
      </AnatomyPart>

      <AnatomyPart
        id="trachea"
        baseColor="#cbd5e1"
        roughness={0.34}
        clearcoat={0.28}
        clippingPlanes={clippingPlanes}
        forceOpaque
      >
        {(mat) => (
          <group>
            {/* Larynx / Thyroid cartilage */}
            <mesh position={[0, 1.28, 0.032]} scale={[1.15, 0.9, 0.95]}>
              <cylinderGeometry args={[0.028, 0.024, 0.055, 16]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            <mesh position={[0, 1.09, 0.025]}>
              <cylinderGeometry args={[0.020, 0.021, 0.34, 16]} />
              <meshPhysicalMaterial {...mat} color="#94a3b8" />
            </mesh>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
              <mesh key={idx} position={[0, 1.23 - idx * 0.034, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.022, 0.004, 8, 18]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
            ))}
            <mesh position={[-0.055, 0.90, 0.02]} rotation={[0, 0, -0.78]}>
              <cylinderGeometry args={[0.015, 0.014, 0.13, 12]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            <mesh position={[0.06, 0.895, 0.02]} rotation={[0, 0, 0.92]}>
              <cylinderGeometry args={[0.014, 0.013, 0.15, 12]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
          </group>
        )}
      </AnatomyPart>

      <AnatomyPart
        id="diaphragm"
        baseColor="#b85b64"
        textureKind="muscle"
        roughness={0.5}
        clippingPlanes={clippingPlanes}
      >
        {(mat) => (
          <mesh position={[0, 0.59, 0.012]} scale={[1.18, 0.38, 0.72]}>
            <sphereGeometry args={[0.205, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
            <meshPhysicalMaterial {...mat} side={THREE.DoubleSide} />
          </mesh>
        )}
      </AnatomyPart>

      {/* ==================== DIGESTIVE SYSTEM ==================== */}
      <AnatomyPart
        id="liver"
        baseColor="#7c2b24"
        textureKind="organ"
        roughness={0.24}
        clearcoat={0.72}
        clearcoatRoughness={0.16}
        clippingPlanes={clippingPlanes}
        forceOpaque
      >
        {(mat) => (
          <group position={[-0.085, 0.475, 0.068]}>
            {/* Right hepatic lobe */}
            <mesh position={[-0.048, 0, 0]} rotation={[0.06, 0.12, -0.24]} scale={[1.32, 0.82, 0.84]}>
              <sphereGeometry args={[0.104, 26, 20]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {/* Tapered left hepatic lobe */}
            <mesh position={[0.068, 0.024, 0.018]} rotation={[0.08, -0.15, 0.3]} scale={[1.05, 0.52, 0.62]}>
              <sphereGeometry args={[0.078, 22, 18]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {/* Falciform ligament accent */}
            <mesh position={[0.015, 0.015, 0.072]} rotation={[0, 0, 0.1]}>
              <boxGeometry args={[0.008, 0.095, 0.018]} />
              <meshPhysicalMaterial color="#e2ddd4" roughness={0.35} clippingPlanes={clippingPlanes} />
            </mesh>
            {/* Gallbladder (Vesica biliaris) */}
            <mesh position={[-0.045, -0.072, 0.048]} rotation={[0.2, 0, -0.38]} scale={[0.72, 1.22, 0.72]}>
              <sphereGeometry args={[0.026, 16, 14]} />
              <meshPhysicalMaterial {...mat} color="#16a34a" clearcoat={0.8} />
            </mesh>
          </group>
        )}
      </AnatomyPart>

      <AnatomyPart
        id="stomach"
        baseColor="#d67a6a"
        textureKind="organ"
        roughness={0.34}
        clearcoat={0.48}
        clippingPlanes={clippingPlanes}
      >
        {(mat) => (
          <mesh geometry={geos.stomachGeo}>
            <meshPhysicalMaterial {...mat} />
          </mesh>
        )}
      </AnatomyPart>

      <AnatomyPart
        id="small_intestine"
        baseColor="#db8f79"
        textureKind="intestine"
        roughness={0.38}
        clearcoat={0.42}
        clippingPlanes={clippingPlanes}
      >
        {(mat) => (
          <mesh geometry={geos.smallIntestineGeo}>
            <meshPhysicalMaterial {...mat} />
          </mesh>
        )}
      </AnatomyPart>

      <AnatomyPart
        id="large_intestine"
        baseColor="#ba6c5b"
        textureKind="intestine"
        roughness={0.42}
        clearcoat={0.36}
        clippingPlanes={clippingPlanes}
      >
        {(mat) => (
          <mesh geometry={geos.largeIntestineGeo}>
            <meshPhysicalMaterial {...mat} />
          </mesh>
        )}
      </AnatomyPart>

      {/* ==================== URINARY SYSTEM ==================== */}
      <AnatomyPart
        id="kidneys"
        baseColor="#8f3432"
        textureKind="organ"
        roughness={0.28}
        clearcoat={0.6}
        clippingPlanes={clippingPlanes}
        forceOpaque
      >
        {(mat) => (
          <group>
            <mesh position={[-0.122, 0.31, -0.055]} rotation={[0, 0.25, -0.18]} scale={[0.72, 1.28, 0.62]}>
              <sphereGeometry args={[0.054, 22, 18]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            <mesh position={[0.126, 0.35, -0.055]} rotation={[0, -0.25, 0.18]} scale={[0.72, 1.28, 0.62]}>
              <sphereGeometry args={[0.054, 22, 18]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {/* Renal arteries/veins + Ureters */}
            {[-1, 1].map((sign) => (
              <group key={sign}>
                <mesh position={[sign * 0.065, 0.33, -0.048]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.008, 0.008, 0.10, 8]} />
                  <meshPhysicalMaterial {...mat} color="#dc2626" />
                </mesh>
                <mesh position={[sign * 0.075, 0.14, -0.01]} rotation={[0.26, 0, sign * -0.22]}>
                  <cylinderGeometry args={[0.0055, 0.0055, 0.36, 8]} />
                  <meshPhysicalMaterial {...mat} color="#e5c1a4" />
                </mesh>
              </group>
            ))}
          </group>
        )}
      </AnatomyPart>

      <AnatomyPart
        id="urinary_bladder"
        baseColor="#d4956a"
        textureKind="organ"
        roughness={0.36}
        clearcoat={0.4}
        clippingPlanes={clippingPlanes}
      >
        {(mat) => (
          <mesh position={[0, -0.04, 0.066]} scale={[1.06, 0.84, 0.92]}>
            <sphereGeometry args={[0.057, 20, 18]} />
            <meshPhysicalMaterial {...mat} />
          </mesh>
        )}
      </AnatomyPart>

      {/* ==================== LYMPHATIC SYSTEM ==================== */}
      <AnatomyPart
        id="spleen"
        baseColor="#6f2447"
        textureKind="organ"
        roughness={0.26}
        clearcoat={0.62}
        clippingPlanes={clippingPlanes}
        forceOpaque
      >
        {(mat) => (
          <mesh position={[0.212, 0.46, -0.022]} rotation={[0.15, 0.3, -0.35]} scale={[0.74, 1.18, 0.62]}>
            <sphereGeometry args={[0.052, 20, 18]} />
            <meshPhysicalMaterial {...mat} />
          </mesh>
        )}
      </AnatomyPart>

      <AnatomyPart
        id="thymus_lymph_nodes"
        baseColor="#4ade80"
        roughness={0.32}
        clearcoat={0.35}
        clippingPlanes={clippingPlanes}
      >
        {(mat) => (
          <group>
            <mesh position={[0, 0.97, 0.115]} scale={[1.2, 0.9, 0.45]}>
              <sphereGeometry args={[0.045, 18, 16]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {[
              [-0.08, 1.24, 0.045],
              [0.08, 1.24, 0.045],
              [-0.068, 1.17, 0.052],
              [0.068, 1.17, 0.052],
              [-0.29, 0.93, 0.032],
              [0.29, 0.93, 0.032],
              [-0.145, 0.01, 0.095],
              [0.145, 0.01, 0.095],
            ].map((pos, idx) => (
              <mesh key={idx} position={pos as [number, number, number]}>
                <sphereGeometry args={[0.015, 12, 12]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
            ))}
          </group>
        )}
      </AnatomyPart>

      {/* ==================== MUSCULAR SYSTEM (All 600 Skeletal Muscles) ==================== */}
      <Muscles600 clippingPlanes={clippingPlanes} />
    </group>
  );
};
