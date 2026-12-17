import * as THREE from 'three';

/**
 * Builds a smooth, organic variable-radius lofted tube along a 3D spline.
 * Used to sculpt realistic tapered muscle bellies, long-bone shafts with epiphyses,
 * tapered ribs, and branching blood vessels / nerve trunks.
 */
export function createLoftedAnatomyGeometry(
  points: [number, number, number][],
  radiusFn: (t: number) => [number, number], // [rx, rz] elliptical cross-section at normalized t in [0,1]
  tubularSegments = 28,
  radialSegments = 16
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const [rx, ry] = radiusFn(t);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const cos = Math.cos(v);
      const sin = Math.sin(v);

      const px = center.x + rx * cos * N.x + ry * sin * B.x;
      const py = center.y + rx * cos * N.y + ry * sin * B.y;
      const pz = center.z + rx * cos * N.z + ry * sin * B.z;

      positions.push(px, py, pz);
      uvs.push(j / radialSegments, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Cap start and end smoothly
  const startCenterIdx = positions.length / 3;
  const pStart = curve.getPointAt(0);
  positions.push(pStart.x, pStart.y, pStart.z);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(startCenterIdx, j + 1, j);
  }

  const endCenterIdx = positions.length / 3;
  const pEnd = curve.getPointAt(1);
  positions.push(pEnd.x, pEnd.y, pEnd.z);
  uvs.push(0.5, 1);
  const lastRow = tubularSegments * stride;
  for (let j = 0; j < radialSegments; j++) {
    indices.push(endCenterIdx, lastRow + j, lastRow + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Fusiform anatomical muscle profile: tapers cleanly to narrow tendons at origin/insertion
 * and swells asymmetrically into a natural muscle belly.
 */
export function muscleBellProfile(
  maxRx: number,
  maxRz: number,
  peakAt = 0.45,
  tendonScale = 0.22
): (t: number) => [number, number] {
  return (t: number) => {
    const shaped =
      t < peakAt
        ? Math.sin((t / peakAt) * (Math.PI / 2))
        : Math.sin(((1 - t) / (1 - peakAt)) * (Math.PI / 2));
    const swell = tendonScale + (1 - tendonScale) * Math.pow(Math.max(0, shaped), 0.72);
    return [maxRx * swell, maxRz * swell];
  };
}

/**
 * Long-bone profile: flared metaphyses/epiphyses at both ends and slender diaphysis shaft.
 */
export function longBoneProfile(
  shaftR: number,
  proximalFlare = 1.65,
  distalFlare = 1.55
): (t: number) => [number, number] {
  return (t: number) => {
    const prox = Math.exp(-Math.pow(t / 0.14, 2)) * (proximalFlare - 1);
    const dist = Math.exp(-Math.pow((1 - t) / 0.14, 2)) * (distalFlare - 1);
    const r = shaftR * (1 + prox + dist);
    return [r, r * 0.94];
  };
}

/**
 * Builds an anatomical curved rib arch on one side (sign = -1 right, +1 left)
 * curving posteriorly from the thoracic spine, sweeping laterally & inferiorly,
 * and terminating anteriorly where costal cartilage attaches.
 */
export function createRibArchGeometry(
  sign: number,
  ySpine: number,
  yFront: number,
  width: number,
  depthFront: number,
  depthBack: number,
  thickness = 0.0105,
  isFloating = false
): THREE.BufferGeometry {
  const pts: [number, number, number][] = isFloating
    ? [
        [sign * 0.032, ySpine, depthBack],
        [sign * (width * 0.65), ySpine - 0.025, depthBack * 0.6],
        [sign * (width * 0.95), yFront + 0.01, -0.01],
        [sign * (width * 0.84), yFront - 0.02, depthFront * 0.35],
      ]
    : [
        [sign * 0.032, ySpine, depthBack],
        [sign * (width * 0.52), ySpine - 0.015, depthBack - 0.015],
        [sign * width, (ySpine + yFront) * 0.5 - 0.015, 0.01],
        [sign * (width * 0.76), yFront - 0.012, depthFront * 0.85],
        [sign * (width * 0.42), yFront, depthFront],
      ];

  return createLoftedAnatomyGeometry(
    pts,
    (t) => {
      const flat = 0.78 + Math.sin(t * Math.PI) * 0.32;
      return [thickness * 0.55 * flat, thickness * 1.25 * flat];
    },
    22,
    8
  );
}
