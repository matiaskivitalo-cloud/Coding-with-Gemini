import React, { useMemo } from 'react';
import * as THREE from 'three';
import { AnatomyPart } from './AnatomyPart';
import { getAnatomyTextures } from './anatomyTextures';
import {
  createLoftedAnatomyGeometry,
  createRibArchGeometry,
  longBoneProfile,
} from './anatomyGeometry';
import {
  RIB_CONFIGS,
  getFootAnchor,
  getHandAnchor,
  getVertebraPosition,
} from '../../data/bones206';

interface Skeleton206Props {
  clippingPlanes: THREE.Plane[];
}

type Side = 'r' | 'l';
const SIDES: Side[] = ['r', 'l'];

/**
 * Renders all 206 individual bones of the adult human skeleton (plus the knee_joint
 * articular meniscus/ligament complex). Every single bone is an independently raycasted,
 * hoverable, highlightable, and clickable <AnatomyPart>.
 */
export const Skeleton206: React.FC<Skeleton206Props> = ({ clippingPlanes }) => {
  const tendonTex = useMemo(() => getAnatomyTextures('tendon'), []);

  const geos = useMemo(() => {
    // 24 individual ribs (12 pairs) + costal cartilages for ribs 1-10
    const ribs = SIDES.flatMap((side) => {
      const sign = side === 'r' ? -1 : 1;
      return RIB_CONFIGS.map((rc, idx) => {
        const bone = createRibArchGeometry(
          sign,
          rc.ySpine,
          rc.yFront,
          rc.w,
          rc.df,
          rc.db,
          0.0095,
          rc.kind === 'floating'
        );
        let cartilage: THREE.BufferGeometry | undefined;
        if (rc.kind !== 'floating') {
          const targetSternumY = idx < 7 ? rc.yFront + 0.012 : 0.68 - (idx - 6) * 0.025;
          const targetSternumX = idx < 7 ? sign * 0.024 : sign * (0.04 + (idx - 6) * 0.026);
          cartilage = createLoftedAnatomyGeometry(
            [
              [sign * (rc.w * 0.42), rc.yFront, rc.df],
              [sign * (rc.w * 0.24), (rc.yFront + targetSternumY) * 0.5, rc.df + 0.012],
              [targetSternumX, targetSternumY, 0.156],
            ],
            () => [0.007, 0.009],
            10,
            8
          );
        }
        return { id: `rib_${rc.num}_${side}`, bone, cartilage };
      });
    });

    // Clavicles (2)
    const clavicles = SIDES.map((side) => {
      const sign = side === 'r' ? -1 : 1;
      return {
        id: `clavicle_${side}`,
        geo: createLoftedAnatomyGeometry(
          [
            [sign * 0.024, 1.07, 0.145],
            [sign * 0.13, 1.095, 0.14],
            [sign * 0.25, 1.09, 0.085],
            [sign * 0.355, 1.065, 0.015],
          ],
          (t) => {
            const r = 0.0125 + Math.exp(-Math.pow(t / 0.2, 2)) * 0.005;
            return [r, r * 0.85];
          },
          16,
          10
        ),
      };
    });

    // Upper limb long bones: Humerus (2), Radius (2), Ulna (2)
    const upperLong = SIDES.map((side) => {
      const sign = side === 'r' ? -1 : 1;
      return {
        side,
        sign,
        humerus: createLoftedAnatomyGeometry(
          [
            [sign * 0.37, 1.00, -0.015],
            [sign * 0.395, 0.84, -0.018],
            [sign * 0.42, 0.67, -0.014],
            [sign * 0.44, 0.52, -0.005],
          ],
          longBoneProfile(0.021, 1.85, 1.7),
          20,
          12
        ),
        radius: createLoftedAnatomyGeometry(
          [
            [sign * 0.455, 0.50, 0.005],
            [sign * 0.49, 0.34, 0.025],
            [sign * 0.515, 0.11, 0.042],
          ],
          longBoneProfile(0.013, 1.35, 1.65),
          16,
          10
        ),
        ulna: createLoftedAnatomyGeometry(
          [
            [sign * 0.425, 0.51, -0.015],
            [sign * 0.455, 0.34, -0.005],
            [sign * 0.485, 0.11, 0.028],
          ],
          longBoneProfile(0.013, 1.65, 1.25),
          16,
          10
        ),
      };
    });

    // Femurs (2) + Tibiae (2) + Fibulae (2)
    const lowerLong = SIDES.map((side) => {
      const sign = side === 'r' ? -1 : 1;
      return {
        side,
        sign,
        femurNeck: createLoftedAnatomyGeometry(
          [
            [sign * 0.175, -0.055, 0.012],
            [sign * 0.21, -0.085, 0.008],
            [sign * 0.242, -0.118, 0.005],
          ],
          () => [0.024, 0.024],
          8,
          10
        ),
        femurShaft: createLoftedAnatomyGeometry(
          [
            [sign * 0.24, -0.115, 0.005],
            [sign * 0.222, -0.35, 0.024],
            [sign * 0.20, -0.62, 0.022],
            [sign * 0.188, -0.865, 0.014],
          ],
          longBoneProfile(0.027, 1.7, 1.95),
          22,
          12
        ),
        tibia: createLoftedAnatomyGeometry(
          [
            [sign * 0.186, -0.955, 0.016],
            [sign * 0.184, -1.22, 0.022],
            [sign * 0.184, -1.48, 0.015],
            [sign * 0.186, -1.64, 0.012],
          ],
          longBoneProfile(0.023, 1.85, 1.45),
          20,
          12
        ),
        fibula: createLoftedAnatomyGeometry(
          [
            [sign * 0.228, -0.98, -0.012],
            [sign * 0.228, -1.30, -0.015],
            [sign * 0.222, -1.645, -0.005],
          ],
          longBoneProfile(0.010, 1.55, 1.5),
          16,
          10
        ),
      };
    });

    // Shared miniature long-bone geometries for metacarpals, metatarsals & phalanges
    const miniatureBoneGeo = createLoftedAnatomyGeometry(
      [
        [0, 0.5, 0],
        [0, 0, 0],
        [0, -0.5, 0],
      ],
      longBoneProfile(0.28, 1.5, 1.45),
      8,
      8
    );

    const hyoidArch = createLoftedAnatomyGeometry(
      [
        [-0.036, 1.32, 0.02],
        [-0.028, 1.315, 0.055],
        [0, 1.315, 0.072],
        [0.028, 1.315, 0.055],
        [0.036, 1.32, 0.02],
      ],
      (t) => {
        const thick = 0.006 + Math.sin(t * Math.PI) * 0.003;
        return [thick, thick * 1.15];
      },
      16,
      8
    );

    return { ribs, clavicles, upperLong, lowerLong, miniatureBoneGeo, hyoidArch };
  }, []);

  // 24 individual mobile vertebrae (C1-C7, T1-T12, L1-L5)
  const vertebraeList = useMemo(() => {
    const list: { id: string; idx: number; y: number; z: number; r: number; kind: 'c1' | 'c2' | 'c' | 't' | 'l' }[] = [];
    for (let c = 1; c <= 7; c++) {
      const idx = c - 1;
      const p = getVertebraPosition(idx);
      list.push({ id: `vertebra_c${c}`, idx, ...p, kind: c === 1 ? 'c1' : c === 2 ? 'c2' : 'c' });
    }
    for (let t = 1; t <= 12; t++) {
      const idx = 6 + t;
      const p = getVertebraPosition(idx);
      list.push({ id: `vertebra_t${t}`, idx, ...p, kind: 't' });
    }
    for (let l = 1; l <= 5; l++) {
      const idx = 18 + l;
      const p = getVertebraPosition(idx);
      list.push({ id: `vertebra_l${l}`, idx, ...p, kind: 'l' });
    }
    return list;
  }, []);

  return (
    <group name="skeleton_206_bones">
      {/* ==================== 1. NEUROCRANIUM (8 BONES) ==================== */}
      <AnatomyPart id="frontal_bone" baseColor="#ebe3d0" textureKind="bone" roughness={0.45} clippingPlanes={clippingPlanes}>
        {(mat) => (
          <group>
            <mesh position={[0, 1.62, 0.078]} rotation={[-0.25, 0, 0]} scale={[1.18, 0.92, 0.72]}>
              <sphereGeometry args={[0.115, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {/* Supraorbital brow ridge (heavy chiseled Chad brow) */}
            <mesh position={[0, 1.556, 0.136]} scale={[1.38, 0.40, 0.60]}>
              <sphereGeometry args={[0.084, 20, 14]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
          </group>
        )}
      </AnatomyPart>

      {SIDES.map((side) => {
        const sign = side === 'r' ? -1 : 1;
        return (
          <React.Fragment key={`neuro-${side}`}>
            <AnatomyPart id={`parietal_bone_${side}`} baseColor="#e6decb" textureKind="bone" roughness={0.46} clippingPlanes={clippingPlanes}>
              {(mat) => (
                <mesh
                  position={[sign * 0.068, 1.665, -0.028]}
                  rotation={[0.05, 0, sign * -0.35]}
                  scale={[0.85, 0.92, 1.24]}
                >
                  <sphereGeometry args={[0.098, 22, 18]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              )}
            </AnatomyPart>

            <AnatomyPart id={`temporal_bone_${side}`} baseColor="#e0d7c3" textureKind="bone" roughness={0.47} clippingPlanes={clippingPlanes}>
              {(mat) => (
                <group>
                  {/* Squamous temporal plate */}
                  <mesh position={[sign * 0.125, 1.545, -0.012]} scale={[0.38, 0.72, 0.88]}>
                    <sphereGeometry args={[0.068, 18, 14]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                  {/* Mastoid process */}
                  <mesh position={[sign * 0.11, 1.475, -0.045]} rotation={[0.2, 0, sign * 0.25]}>
                    <coneGeometry args={[0.022, 0.048, 10]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                  {/* Zygomatic arch temporal process */}
                  <mesh position={[sign * 0.115, 1.505, 0.048]} rotation={[Math.PI / 2, 0, sign * 0.18]}>
                    <capsuleGeometry args={[0.009, 0.055, 6, 8]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                </group>
              )}
            </AnatomyPart>
          </React.Fragment>
        );
      })}

      <AnatomyPart id="occipital_bone" baseColor="#e3dbc8" textureKind="bone" roughness={0.46} clippingPlanes={clippingPlanes}>
        {(mat) => (
          <group>
            <mesh position={[0, 1.54, -0.108]} rotation={[0.35, 0, 0]} scale={[1.18, 0.92, 0.72]}>
              <sphereGeometry args={[0.105, 22, 18]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {/* External occipital protuberance */}
            <mesh position={[0, 1.505, -0.168]}>
              <sphereGeometry args={[0.018, 12, 10]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
          </group>
        )}
      </AnatomyPart>

      <AnatomyPart id="sphenoid_bone" baseColor="#ded2b8" textureKind="bone" roughness={0.48} clippingPlanes={clippingPlanes}>
        {(mat) => (
          <group position={[0, 1.525, 0.035]}>
            {/* Body / Sella turcica */}
            <mesh scale={[1.1, 0.85, 1.0]}>
              <boxGeometry args={[0.045, 0.036, 0.042]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {/* Greater wings + Pterygoid plates */}
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position={[s * 0.068, 0.01, 0.015]} rotation={[0.2, s * -0.3, s * 0.22]} scale={[1.4, 0.65, 0.55]}>
                  <sphereGeometry args={[0.038, 14, 12]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh position={[s * 0.026, -0.042, -0.005]}>
                  <boxGeometry args={[0.014, 0.048, 0.02]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              </group>
            ))}
          </group>
        )}
      </AnatomyPart>

      <AnatomyPart id="ethmoid_bone" baseColor="#d9ccb0" textureKind="bone" roughness={0.5} clippingPlanes={clippingPlanes}>
        {(mat) => (
          <group position={[0, 1.515, 0.092]}>
            <mesh scale={[0.9, 0.9, 1.1]}>
              <boxGeometry args={[0.034, 0.044, 0.046]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {/* Crista galli */}
            <mesh position={[0, 0.032, 0.005]}>
              <coneGeometry args={[0.009, 0.022, 6]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
          </group>
        )}
      </AnatomyPart>

      {/* ==================== 2. FACIAL BONES / VISCEROCRANIUM (14 BONES) ==================== */}
      {SIDES.map((side) => {
        const sign = side === 'r' ? -1 : 1;
        return (
          <React.Fragment key={`facial-${side}`}>
            <AnatomyPart id={`nasal_bone_${side}`} baseColor="#eee6d4" textureKind="bone" roughness={0.44} clippingPlanes={clippingPlanes}>
              {(mat) => (
                <mesh
                  position={[sign * 0.012, 1.512, 0.152]}
                  rotation={[-0.32, sign * 0.25, 0]}
                >
                  <boxGeometry args={[0.018, 0.044, 0.014]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              )}
            </AnatomyPart>

            <AnatomyPart id={`lacrimal_bone_${side}`} baseColor="#e6dcc6" textureKind="bone" roughness={0.46} clippingPlanes={clippingPlanes}>
              {(mat) => (
                <mesh position={[sign * 0.028, 1.512, 0.128]} rotation={[0, sign * 0.45, 0]}>
                  <boxGeometry args={[0.012, 0.026, 0.018]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              )}
            </AnatomyPart>

            <AnatomyPart id={`zygomatic_bone_${side}`} baseColor="#eae1ce" textureKind="bone" roughness={0.45} clippingPlanes={clippingPlanes}>
              {(mat) => (
                <group>
                  {/* High chiseled cheekbone prominence */}
                  <mesh
                    position={[sign * 0.092, 1.498, 0.104]}
                    rotation={[0.06, sign * -0.42, sign * 0.14]}
                    scale={[0.74, 0.56, 1.28]}
                  >
                    <sphereGeometry args={[0.043, 18, 14]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                </group>
              )}
            </AnatomyPart>

            <AnatomyPart id={`maxilla_${side}`} baseColor="#ebe3d0" textureKind="bone" roughness={0.45} clippingPlanes={clippingPlanes}>
              {(mat) => (
                <group>
                  <mesh position={[sign * 0.04, 1.45, 0.118]} scale={[0.88, 0.85, 0.92]}>
                    <sphereGeometry args={[0.052, 18, 14]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                  {/* Upper teeth quadrant */}
                  <mesh position={[sign * 0.024, 1.406, 0.146]} rotation={[Math.PI / 2, 0, sign * 0.25]}>
                    <capsuleGeometry args={[0.0085, 0.036, 6, 8]} />
                    <meshPhysicalMaterial color="#f8f5ec" roughness={0.22} clearcoat={0.5} clippingPlanes={clippingPlanes} />
                  </mesh>
                </group>
              )}
            </AnatomyPart>

            <AnatomyPart id={`palatine_bone_${side}`} baseColor="#dfd4bc" textureKind="bone" roughness={0.48} clippingPlanes={clippingPlanes}>
              {(mat) => (
                <mesh position={[sign * 0.02, 1.442, 0.082]}>
                  <boxGeometry args={[0.028, 0.018, 0.034]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              )}
            </AnatomyPart>

            <AnatomyPart id={`inferior_nasal_concha_${side}`} baseColor="#dcd0b8" textureKind="bone" roughness={0.48} clippingPlanes={clippingPlanes}>
              {(mat) => (
                <mesh position={[sign * 0.019, 1.472, 0.116]} rotation={[Math.PI / 2, 0, 0]}>
                  <capsuleGeometry args={[0.007, 0.03, 6, 8]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              )}
            </AnatomyPart>
          </React.Fragment>
        );
      })}

      <AnatomyPart id="vomer" baseColor="#e0d4bc" textureKind="bone" roughness={0.48} clippingPlanes={clippingPlanes}>
        {(mat) => (
          <mesh position={[0, 1.466, 0.114]} rotation={[0.15, 0, 0]}>
            <boxGeometry args={[0.007, 0.044, 0.042]} />
            <meshPhysicalMaterial {...mat} />
          </mesh>
        )}
      </AnatomyPart>

      <AnatomyPart id="mandible" baseColor="#eae2cf" textureKind="bone" roughness={0.45} clippingPlanes={clippingPlanes}>
        {(mat) => (
          <group>
            {/* Square chiseled Chad chin / mental protuberance with subtle cleft */}
            {[-0.022, 0.022].map((cx, ci) => (
              <mesh key={ci} position={[cx, 1.364, 0.142]} rotation={[0.12, 0, 0]} scale={[1.05, 0.85, 0.95]}>
                <boxGeometry args={[0.040, 0.044, 0.056]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
            ))}
            {/* Chiseled jawline bodies + flared gonial angles */}
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh
                  position={[s * 0.066, 1.374, 0.096]}
                  rotation={[0.08, s * 0.58, s * -0.14]}
                >
                  <boxGeometry args={[0.026, 0.046, 0.108]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                {/* Sharp mandibular gonial angle */}
                <mesh position={[s * 0.094, 1.386, 0.042]} rotation={[0.15, 0, s * -0.08]}>
                  <boxGeometry args={[0.028, 0.052, 0.046]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                {/* Vertical ramus */}
                <mesh position={[s * 0.086, 1.434, 0.032]} rotation={[0.18, 0, s * -0.12]}>
                  <boxGeometry args={[0.024, 0.096, 0.044]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              </group>
            ))}
            {/* Lower dental arch */}
            <mesh position={[0, 1.396, 0.146]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.038, 0.0085, 8, 16, Math.PI]} />
              <meshPhysicalMaterial color="#f8f5ec" roughness={0.22} clearcoat={0.5} clippingPlanes={clippingPlanes} />
            </mesh>
          </group>
        )}
      </AnatomyPart>

      {/* ==================== 3. AUDITORY OSSICLES (6) & HYOID (1) ==================== */}
      {SIDES.map((side) => {
        const sign = side === 'r' ? -1 : 1;
        return (
          <React.Fragment key={`ear-${side}`}>
            <AnatomyPart id={`malleus_${side}`} baseColor="#f5edd8" textureKind="bone" roughness={0.38} clippingPlanes={clippingPlanes} forceOpaque>
              {(mat) => (
                <group position={[sign * 0.118, 1.545, -0.008]}>
                  <mesh position={[0, 0.005, 0]}>
                    <sphereGeometry args={[0.006, 10, 10]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                  <mesh position={[0, -0.005, 0]} rotation={[0, 0, sign * 0.25]}>
                    <cylinderGeometry args={[0.0025, 0.002, 0.014, 8]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                </group>
              )}
            </AnatomyPart>

            <AnatomyPart id={`incus_${side}`} baseColor="#f2ead4" textureKind="bone" roughness={0.38} clippingPlanes={clippingPlanes} forceOpaque>
              {(mat) => (
                <mesh position={[sign * 0.111, 1.548, -0.014]} rotation={[0.3, 0, sign * -0.4]}>
                  <boxGeometry args={[0.007, 0.011, 0.006]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              )}
            </AnatomyPart>

            <AnatomyPart id={`stapes_${side}`} baseColor="#f8f2e0" textureKind="bone" roughness={0.35} clippingPlanes={clippingPlanes} forceOpaque>
              {(mat) => (
                <mesh position={[sign * 0.104, 1.545, -0.018]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[0.0045, 0.0016, 6, 12]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              )}
            </AnatomyPart>
          </React.Fragment>
        );
      })}

      <AnatomyPart id="hyoid_bone" baseColor="#eae2cf" textureKind="bone" roughness={0.44} clippingPlanes={clippingPlanes}>
        {(mat) => (
          <mesh geometry={geos.hyoidArch}>
            <meshPhysicalMaterial {...mat} />
          </mesh>
        )}
      </AnatomyPart>

      {/* ==================== 4. VERTEBRAL COLUMN (26 BONES) ==================== */}
      {vertebraeList.map((v, idx) => (
        <AnatomyPart
          key={v.id}
          id={v.id}
          baseColor="#e3dac4"
          textureKind="bone"
          roughness={0.47}
          clippingPlanes={clippingPlanes}
        >
          {(mat) => (
            <group position={[0, v.y, v.z]}>
              {v.kind === 'c1' ? (
                // Atlas (C1) bony ring lacking body
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[v.r * 1.1, 0.009, 10, 18]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              ) : (
                <>
                  {/* Vertebral body */}
                  <mesh>
                    <cylinderGeometry args={[v.r, v.r * 1.05, 0.036, 14]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                  {/* Dens of Axis (C2) */}
                  {v.kind === 'c2' && (
                    <mesh position={[0, 0.028, 0.008]}>
                      <capsuleGeometry args={[0.008, 0.022, 6, 8]} />
                      <meshPhysicalMaterial {...mat} />
                    </mesh>
                  )}
                </>
              )}
              {/* Intervertebral disc */}
              {idx < vertebraeList.length - 1 && (
                <mesh position={[0, -0.025, 0]}>
                  <cylinderGeometry args={[v.r * 0.96, v.r * 0.96, 0.012, 12]} />
                  <meshPhysicalMaterial color="#94a3b8" roughness={0.35} clearcoat={0.2} clippingPlanes={clippingPlanes} />
                </mesh>
              )}
              {/* Transverse processes */}
              <mesh position={[0, 0, -v.r * 0.62]} rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.0075, v.r * 2.1, 6, 8]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
              {/* Spinous process */}
              <mesh position={[0, -0.012, -v.r - 0.02]} rotation={[v.kind === 't' ? 0.62 : 0.35, 0, 0]}>
                <capsuleGeometry args={[0.0065, 0.03, 6, 8]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
            </group>
          )}
        </AnatomyPart>
      ))}

      <AnatomyPart id="sacrum" baseColor="#e5dcc8" textureKind="bone" roughness={0.48} clippingPlanes={clippingPlanes}>
        {(mat) => (
          <mesh position={[0, 0.03, -0.098]} rotation={[Math.PI + 0.18, 0, 0]} scale={[1.15, 1.0, 0.52]}>
            <coneGeometry args={[0.088, 0.21, 14]} />
            <meshPhysicalMaterial {...mat} />
          </mesh>
        )}
      </AnatomyPart>

      <AnatomyPart id="coccyx" baseColor="#dfd5bf" textureKind="bone" roughness={0.48} clippingPlanes={clippingPlanes}>
        {(mat) => (
          <mesh position={[0, -0.085, -0.072]} rotation={[Math.PI + 0.35, 0, 0]}>
            <coneGeometry args={[0.024, 0.055, 10]} />
            <meshPhysicalMaterial {...mat} />
          </mesh>
        )}
      </AnatomyPart>

      {/* ==================== 5. THORACIC CAGE (25 BONES) ==================== */}
      <AnatomyPart id="sternum" baseColor="#ebe3d1" textureKind="bone" roughness={0.44} clippingPlanes={clippingPlanes}>
        {(mat) => (
          <group>
            {/* Manubrium */}
            <mesh position={[0, 1.025, 0.152]} rotation={[0.12, 0, 0]} scale={[1.15, 0.95, 0.45]}>
              <cylinderGeometry args={[0.042, 0.028, 0.088, 12]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {/* Corpus sterni */}
            <mesh position={[0, 0.855, 0.161]} rotation={[0.04, 0, 0]}>
              <boxGeometry args={[0.048, 0.25, 0.02]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
            {/* Xiphoid process */}
            <mesh position={[0, 0.70, 0.156]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.018, 0.055, 8]} />
              <meshPhysicalMaterial {...mat} />
            </mesh>
          </group>
        )}
      </AnatomyPart>

      {geos.ribs.map((rib) => (
        <AnatomyPart
          key={rib.id}
          id={rib.id}
          baseColor="#ebe3d1"
          textureKind="bone"
          roughness={0.45}
          clippingPlanes={clippingPlanes}
        >
          {(mat) => (
            <group>
              <mesh geometry={rib.bone}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
              {rib.cartilage && (
                <mesh geometry={rib.cartilage}>
                  <meshPhysicalMaterial {...mat} color="#cbd5e1" roughness={0.32} clearcoat={0.25} />
                </mesh>
              )}
            </group>
          )}
        </AnatomyPart>
      ))}

      {/* ==================== 6. UPPER APPENDICULAR (64 BONES) ==================== */}
      {geos.clavicles.map((c) => (
        <AnatomyPart key={c.id} id={c.id} baseColor="#eae2cf" textureKind="bone" roughness={0.44} clippingPlanes={clippingPlanes}>
          {(mat) => (
            <mesh geometry={c.geo}>
              <meshPhysicalMaterial {...mat} />
            </mesh>
          )}
        </AnatomyPart>
      ))}

      {SIDES.map((side) => {
        const sign = side === 'r' ? -1 : 1;
        return (
          <AnatomyPart key={`scap-${side}`} id={`scapula_${side}`} baseColor="#e6decb" textureKind="bone" roughness={0.46} clippingPlanes={clippingPlanes}>
            {(mat) => (
              <group>
                {/* Scapular blade */}
                <mesh
                  position={[sign * 0.185, 0.91, -0.145]}
                  rotation={[0.08, sign * -0.25, sign * 0.18]}
                  scale={[0.95, 1.35, 0.18]}
                >
                  <coneGeometry args={[0.105, 0.19, 3]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                {/* Spine of scapula & Acromion */}
                <mesh position={[sign * 0.23, 0.985, -0.115]} rotation={[0.15, sign * -0.45, sign * 0.25]}>
                  <boxGeometry args={[0.17, 0.022, 0.024]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh position={[sign * 0.355, 1.05, -0.005]} scale={[1.2, 0.5, 0.9]}>
                  <sphereGeometry args={[0.024, 12, 10]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              </group>
            )}
          </AnatomyPart>
        );
      })}

      {geos.upperLong.map((limb) => (
        <React.Fragment key={`arm-${limb.side}`}>
          <AnatomyPart id={`humerus_${limb.side}`} baseColor="#eae2cf" textureKind="bone" roughness={0.44} clippingPlanes={clippingPlanes}>
            {(mat) => (
              <group>
                <mesh position={[limb.sign * 0.365, 1.005, -0.015]}>
                  <sphereGeometry args={[0.045, 16, 14]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh geometry={limb.humerus}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              </group>
            )}
          </AnatomyPart>

          <AnatomyPart id={`radius_${limb.side}`} baseColor="#eae2cf" textureKind="bone" roughness={0.44} clippingPlanes={clippingPlanes}>
            {(mat) => (
              <mesh geometry={limb.radius}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>

          <AnatomyPart id={`ulna_${limb.side}`} baseColor="#e6decb" textureKind="bone" roughness={0.44} clippingPlanes={clippingPlanes}>
            {(mat) => (
              <mesh geometry={limb.ulna}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>
        </React.Fragment>
      ))}

      {/* 16 Carpals + 10 Metacarpals + 28 Hand Phalanges = 54 individual hand bones */}
      {SIDES.map((side) => {
        const carpals: { idBase: string; dx: number; dy: number; dz: number; r: [number, number, number] }[] = [
          { idBase: 'scaphoid', dx: 0.024, dy: 0.032, dz: 0.002, r: [0.011, 0.008, 0.008] },
          { idBase: 'lunate', dx: 0.004, dy: 0.034, dz: 0.002, r: [0.009, 0.008, 0.008] },
          { idBase: 'triquetrum', dx: -0.016, dy: 0.032, dz: 0.0, r: [0.0085, 0.008, 0.008] },
          { idBase: 'pisiform', dx: -0.022, dy: 0.028, dz: 0.014, r: [0.006, 0.006, 0.006] },
          { idBase: 'trapezium', dx: 0.028, dy: 0.012, dz: 0.004, r: [0.009, 0.0085, 0.008] },
          { idBase: 'trapezoid', dx: 0.012, dy: 0.012, dz: 0.002, r: [0.008, 0.008, 0.0075] },
          { idBase: 'capitate', dx: -0.002, dy: 0.013, dz: 0.002, r: [0.0095, 0.011, 0.0085] },
          { idBase: 'hamate', dx: -0.018, dy: 0.012, dz: 0.004, r: [0.009, 0.0095, 0.009] },
        ];

        const mcX = [0.032, 0.016, 0.0, -0.015, -0.029];
        const mcY = [-0.014, -0.022, -0.024, -0.022, -0.019];
        const mcLen = [0.036, 0.052, 0.054, 0.048, 0.043];
        const s = side === 'r' ? -1 : 1;

        return (
          <React.Fragment key={`hand-${side}`}>
            {carpals.map((c) => (
              <AnatomyPart
                key={`${c.idBase}_${side}`}
                id={`${c.idBase}_${side}`}
                baseColor="#eae2cf"
                textureKind="bone"
                roughness={0.44}
                clippingPlanes={clippingPlanes}
              >
                {(mat) => (
                  <mesh position={getHandAnchor(side, c.dx, c.dy, c.dz)} scale={c.r}>
                    <sphereGeometry args={[1, 10, 8]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                )}
              </AnatomyPart>
            ))}

            {mcX.map((dx, i) => {
              const num = i + 1;
              const baseX = i === 0 ? 0.045 : dx;
              const proxY = i === 0 ? -0.044 : -0.068;
              const distY = i === 0 ? proxY - 0.026 : proxY - 0.056;
              return (
                <React.Fragment key={`digit-${side}-${num}`}>
                  <AnatomyPart
                    id={`metacarpal_${num}_${side}`}
                    baseColor="#eae2cf"
                    textureKind="bone"
                    roughness={0.44}
                    clippingPlanes={clippingPlanes}
                  >
                    {(mat) => (
                      <mesh
                        geometry={geos.miniatureBoneGeo}
                        position={getHandAnchor(side, dx, mcY[i], 0.004)}
                        rotation={[0.08, 0, i === 0 ? s * 0.35 : 0]}
                        scale={[0.018, mcLen[i], 0.018]}
                      >
                        <meshPhysicalMaterial {...mat} />
                      </mesh>
                    )}
                  </AnatomyPart>

                  <AnatomyPart
                    id={`hand_proximal_phalanx_${num}_${side}`}
                    baseColor="#eae2cf"
                    textureKind="bone"
                    roughness={0.44}
                    clippingPlanes={clippingPlanes}
                  >
                    {(mat) => (
                      <mesh
                        geometry={geos.miniatureBoneGeo}
                        position={getHandAnchor(side, baseX, proxY, 0.006)}
                        rotation={[0.12, 0, i === 0 ? s * 0.3 : 0]}
                        scale={[0.016, i === 0 ? 0.026 : 0.032, 0.016]}
                      >
                        <meshPhysicalMaterial {...mat} />
                      </mesh>
                    )}
                  </AnatomyPart>

                  {num !== 1 && (
                    <AnatomyPart
                      id={`hand_middle_phalanx_${num}_${side}`}
                      baseColor="#eae2cf"
                      textureKind="bone"
                      roughness={0.44}
                      clippingPlanes={clippingPlanes}
                    >
                      {(mat) => (
                        <mesh
                          geometry={geos.miniatureBoneGeo}
                          position={getHandAnchor(side, baseX, proxY - 0.032, 0.007)}
                          rotation={[0.16, 0, 0]}
                          scale={[0.014, 0.024, 0.014]}
                        >
                          <meshPhysicalMaterial {...mat} />
                        </mesh>
                      )}
                    </AnatomyPart>
                  )}

                  <AnatomyPart
                    id={`hand_distal_phalanx_${num}_${side}`}
                    baseColor="#ebe4d2"
                    textureKind="bone"
                    roughness={0.44}
                    clippingPlanes={clippingPlanes}
                  >
                    {(mat) => (
                      <mesh
                        geometry={geos.miniatureBoneGeo}
                        position={getHandAnchor(side, i === 0 ? baseX + 0.006 : baseX, distY, 0.008)}
                        rotation={[0.18, 0, i === 0 ? s * 0.22 : 0]}
                        scale={[0.013, 0.019, 0.012]}
                      >
                        <meshPhysicalMaterial {...mat} />
                      </mesh>
                    )}
                  </AnatomyPart>
                </React.Fragment>
              );
            })}
          </React.Fragment>
        );
      })}

      {/* ==================== 7. LOWER APPENDICULAR (62 BONES + KNEE JOINT) ==================== */}
      {SIDES.map((side) => {
        const sign = side === 'r' ? -1 : 1;
        return (
          <AnatomyPart key={`hip-${side}`} id={`hip_bone_${side}`} baseColor="#e5dcc8" textureKind="bone" roughness={0.47} clippingPlanes={clippingPlanes}>
            {(mat) => (
              <group position={[0, 0.02, 0]}>
                <mesh
                  position={[sign * 0.168, 0.075, -0.005]}
                  rotation={[0.18, sign * 0.42, sign * -0.46]}
                  scale={[1.18, 1.02, 0.32]}
                >
                  <sphereGeometry args={[0.142, 22, 16]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh position={[sign * 0.185, 0.155, 0.012]} rotation={[0.25, sign * 0.4, sign * -0.5]}>
                  <torusGeometry args={[0.095, 0.018, 10, 18, Math.PI * 0.95]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh position={[sign * 0.165, -0.055, 0.015]}>
                  <sphereGeometry args={[0.055, 16, 14]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh position={[sign * 0.105, -0.09, 0.042]} rotation={[0.22, sign * 0.28, 0]}>
                  <torusGeometry args={[0.068, 0.02, 10, 20]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              </group>
            )}
          </AnatomyPart>
        );
      })}

      {geos.lowerLong.map((leg) => (
        <React.Fragment key={`leg-${leg.side}`}>
          <AnatomyPart id={`femur_${leg.side}`} baseColor="#eae2cf" textureKind="bone" roughness={0.44} clippingPlanes={clippingPlanes}>
            {(mat) => (
              <group>
                <mesh position={[leg.sign * 0.17, -0.052, 0.012]}>
                  <sphereGeometry args={[0.046, 16, 14]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh position={[leg.sign * 0.252, -0.105, -0.004]} scale={[0.85, 1.15, 0.9]}>
                  <sphereGeometry args={[0.036, 14, 12]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh geometry={leg.femurNeck}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh geometry={leg.femurShaft}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                {[-0.028, 0.028].map((dx, ci) => (
                  <mesh key={ci} position={[leg.sign * 0.188 + dx, -0.875, 0.008]} scale={[0.85, 0.95, 1.15]}>
                    <sphereGeometry args={[0.034, 14, 12]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                ))}
              </group>
            )}
          </AnatomyPart>

          <AnatomyPart id={`patella_${leg.side}`} baseColor="#eee6d3" textureKind="bone" roughness={0.4} clippingPlanes={clippingPlanes}>
            {(mat) => (
              <mesh position={[leg.sign * 0.188, -0.898, 0.074]} scale={[0.92, 1.08, 0.48]}>
                <sphereGeometry args={[0.035, 16, 14]} />
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>

          <AnatomyPart id={`tibia_${leg.side}`} baseColor="#eae2cf" textureKind="bone" roughness={0.44} clippingPlanes={clippingPlanes}>
            {(mat) => (
              <mesh geometry={leg.tibia}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>

          <AnatomyPart id={`fibula_${leg.side}`} baseColor="#e4dcc8" textureKind="bone" roughness={0.46} clippingPlanes={clippingPlanes}>
            {(mat) => (
              <mesh geometry={leg.fibula}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>
        </React.Fragment>
      ))}

      {/* Knee Joint Complex (Menisci + Ligaments — joint, not counted in 206 bones) */}
      <AnatomyPart id="knee_joint" baseColor="#93c5fd" roughness={0.28} clearcoat={0.45} clippingPlanes={clippingPlanes} forceOpaque>
        {(mat) => (
          <group>
            {[-1, 1].map((sign) => (
              <group key={sign} position={[sign * 0.188, -0.92, 0.018]}>
                <mesh position={[-0.022, 0, 0]} rotation={[Math.PI / 2, 0, 0.2]}>
                  <torusGeometry args={[0.026, 0.01, 10, 18, Math.PI * 1.45]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh position={[0.022, 0, 0]} rotation={[Math.PI / 2, 0, Math.PI - 0.2]}>
                  <torusGeometry args={[0.026, 0.01, 10, 18, Math.PI * 1.45]} />
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh position={[0, -0.026, 0.052]}>
                  <boxGeometry args={[0.026, 0.068, 0.012]} />
                  <meshPhysicalMaterial {...mat} color="#e7e1d6" map={tendonTex.map} roughness={0.35} />
                </mesh>
                <mesh rotation={[0.32, 0, 0.36]}>
                  <cylinderGeometry args={[0.007, 0.007, 0.082, 8]} />
                  <meshPhysicalMaterial {...mat} color="#22d3ee" />
                </mesh>
                <mesh rotation={[-0.32, 0, -0.36]}>
                  <cylinderGeometry args={[0.007, 0.007, 0.082, 8]} />
                  <meshPhysicalMaterial {...mat} color="#60a5fa" />
                </mesh>
                {[-0.048, 0.048].map((lx, li) => (
                  <mesh key={li} position={[lx, 0, -0.004]}>
                    <capsuleGeometry args={[0.006, 0.072, 6, 8]} />
                    <meshPhysicalMaterial {...mat} color="#cbd5e1" />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        )}
      </AnatomyPart>

      {/* 14 Tarsals + 10 Metatarsals + 28 Foot Phalanges = 52 individual foot bones */}
      {SIDES.map((side) => {
        const tarsals: { idBase: string; dx: number; dy: number; dz: number; r: [number, number, number] }[] = [
          { idBase: 'calcaneus', dx: 0.0, dy: -0.015, dz: -0.055, r: [0.026, 0.024, 0.042] },
          { idBase: 'talus', dx: -0.004, dy: 0.022, dz: -0.032, r: [0.022, 0.018, 0.028] },
          { idBase: 'navicular', dx: -0.016, dy: 0.008, dz: 0.006, r: [0.016, 0.014, 0.014] },
          { idBase: 'medial_cuneiform', dx: -0.022, dy: 0.0, dz: 0.032, r: [0.012, 0.013, 0.016] },
          { idBase: 'intermediate_cuneiform', dx: -0.005, dy: 0.002, dz: 0.030, r: [0.010, 0.012, 0.014] },
          { idBase: 'lateral_cuneiform', dx: 0.012, dy: 0.0, dz: 0.028, r: [0.010, 0.012, 0.015] },
          { idBase: 'cuboid', dx: 0.026, dy: -0.008, dz: 0.010, r: [0.015, 0.014, 0.022] },
        ];

        const mtX = [-0.024, -0.010, 0.004, 0.016, 0.028];
        const mtLen = [0.056, 0.062, 0.058, 0.054, 0.050];

        return (
          <React.Fragment key={`foot-${side}`}>
            {tarsals.map((t) => (
              <AnatomyPart
                key={`${t.idBase}_${side}`}
                id={`${t.idBase}_${side}`}
                baseColor="#eae2cf"
                textureKind="bone"
                roughness={0.45}
                clippingPlanes={clippingPlanes}
              >
                {(mat) => (
                  <mesh position={getFootAnchor(side, t.dx, t.dy, t.dz)} scale={t.r}>
                    <sphereGeometry args={[1, 12, 10]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                )}
              </AnatomyPart>
            ))}

            {mtX.map((dx, i) => {
              const num = i + 1;
              const proxZ = 0.112 - i * 0.005;
              const isHallux = num === 1;
              return (
                <React.Fragment key={`toe-${side}-${num}`}>
                  <AnatomyPart
                    id={`metatarsal_${num}_${side}`}
                    baseColor="#eae2cf"
                    textureKind="bone"
                    roughness={0.45}
                    clippingPlanes={clippingPlanes}
                  >
                    {(mat) => (
                      <mesh
                        geometry={geos.miniatureBoneGeo}
                        position={getFootAnchor(side, dx, -0.014, 0.068 - i * 0.003)}
                        rotation={[Math.PI / 2 + 0.12, 0, 0]}
                        scale={[isHallux ? 0.024 : 0.015, mtLen[i], isHallux ? 0.022 : 0.015]}
                      >
                        <meshPhysicalMaterial {...mat} />
                      </mesh>
                    )}
                  </AnatomyPart>

                  <AnatomyPart
                    id={`foot_proximal_phalanx_${num}_${side}`}
                    baseColor="#eae2cf"
                    textureKind="bone"
                    roughness={0.45}
                    clippingPlanes={clippingPlanes}
                  >
                    {(mat) => (
                      <mesh
                        geometry={geos.miniatureBoneGeo}
                        position={getFootAnchor(side, dx, -0.022, proxZ)}
                        rotation={[Math.PI / 2, 0, 0]}
                        scale={[isHallux ? 0.021 : 0.013, isHallux ? 0.026 : 0.020, isHallux ? 0.018 : 0.012]}
                      >
                        <meshPhysicalMaterial {...mat} />
                      </mesh>
                    )}
                  </AnatomyPart>

                  {!isHallux && (
                    <AnatomyPart
                      id={`foot_middle_phalanx_${num}_${side}`}
                      baseColor="#eae2cf"
                      textureKind="bone"
                      roughness={0.45}
                      clippingPlanes={clippingPlanes}
                    >
                      {(mat) => (
                        <mesh
                          geometry={geos.miniatureBoneGeo}
                          position={getFootAnchor(side, dx, -0.024, proxZ + 0.018)}
                          rotation={[Math.PI / 2, 0, 0]}
                          scale={[0.011, 0.014, 0.010]}
                        >
                          <meshPhysicalMaterial {...mat} />
                        </mesh>
                      )}
                    </AnatomyPart>
                  )}

                  <AnatomyPart
                    id={`foot_distal_phalanx_${num}_${side}`}
                    baseColor="#ebe4d2"
                    textureKind="bone"
                    roughness={0.45}
                    clippingPlanes={clippingPlanes}
                  >
                    {(mat) => (
                      <mesh
                        geometry={geos.miniatureBoneGeo}
                        position={getFootAnchor(side, dx, -0.025, isHallux ? proxZ + 0.025 : proxZ + 0.032)}
                        rotation={[Math.PI / 2, 0, 0]}
                        scale={[isHallux ? 0.019 : 0.010, isHallux ? 0.018 : 0.012, isHallux ? 0.015 : 0.009]}
                      >
                        <meshPhysicalMaterial {...mat} />
                      </mesh>
                    )}
                  </AnatomyPart>
                </React.Fragment>
              );
            })}
          </React.Fragment>
        );
      })}
    </group>
  );
};
