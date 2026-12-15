import type { AnatomyStructure } from './anatomyData';

export type BoneCategory =
  | 'cranium'
  | 'facial'
  | 'ossicles_hyoid'
  | 'spine'
  | 'thorax'
  | 'upper_limb'
  | 'lower_limb';

export interface BoneSpec {
  id: string;
  meshName: string;
  name: string;
  finnishName: string;
  latinName: string;
  region: string;
  category: BoneCategory;
  layerDepth?: 1 | 2 | 3 | 4;
  anchor: [number, number, number];
  summary: string;
  function: string;
  classification: string;
  articulations: string;
  landmarks?: string;
  bloodSupply?: string;
  clinicalNotes: string;
  subStructures?: string[];
  /** True for outer cranial vault / thoracic cage bones that turn semi-translucent at low opacity */
  isShellBone?: boolean;
}

const DIGIT_NAMES = [
  { num: 1, roman: 'I', en: 'Thumb (1st)', fi: 'Peukalo (I)', latin: 'pollicis (I)' },
  { num: 2, roman: 'II', en: 'Index Finger (2nd)', fi: 'Etusormi (II)', latin: 'indicis (II)' },
  { num: 3, roman: 'III', en: 'Middle Finger (3rd)', fi: 'Keskisormi (III)', latin: 'digiti medii (III)' },
  { num: 4, roman: 'IV', en: 'Ring Finger (4th)', fi: 'Nimetön (IV)', latin: 'digiti anularis (IV)' },
  { num: 5, roman: 'V', en: 'Little Finger (5th)', fi: 'Pikkusormi (V)', latin: 'digiti minimi (V)' },
];

const TOE_NAMES = [
  { num: 1, roman: 'I', en: 'Great Toe / Hallux (1st)', fi: 'Isovarvas (I)', latin: 'hallucis (I)' },
  { num: 2, roman: 'II', en: '2nd Toe', fi: 'II varvas', latin: 'digiti II' },
  { num: 3, roman: 'III', en: '3rd Toe', fi: 'III varvas', latin: 'digiti III' },
  { num: 4, roman: 'IV', en: '4th Toe', fi: 'IV varvas', latin: 'digiti IV' },
  { num: 5, roman: 'V', en: 'Little Toe (5th)', fi: 'Pikkuvarvas (V)', latin: 'digiti minimi (V)' },
];

type Side = 'r' | 'l';

function sideMeta(side: Side) {
  return side === 'r'
    ? {
        sign: -1,
        en: 'Right',
        fi: 'Oikea',
        latin: 'dexter',
        latinFem: 'dextra',
        latinNeut: 'dextrum',
      }
    : {
        sign: 1,
        en: 'Left',
        fi: 'Vasen',
        latin: 'sinister',
        latinFem: 'sinistra',
        latinNeut: 'sinistrum',
      };
}

/** Shared vertebral curve equation so spine bones and 3D meshes align identically */
export function getVertebraPosition(index0to23: number): { y: number; z: number; r: number } {
  const u = index0to23 / 23;
  const y = 1.31 - u * 1.24;
  const z =
    -0.085 -
    Math.sin(u * Math.PI * 2.15 - 0.5) * 0.034 -
    (u > 0.25 && u < 0.72 ? 0.018 : 0);
  const r = 0.025 + u * 0.022;
  return { y, z, r };
}

/** Shared rib geometry parameters for all 12 pairs */
export const RIB_CONFIGS = [
  { num: 1, roman: 'I', ySpine: 1.07, yFront: 1.02, w: 0.165, df: 0.105, db: -0.095, kind: 'true' as const },
  { num: 2, roman: 'II', ySpine: 1.02, yFront: 0.96, w: 0.21, df: 0.128, db: -0.108, kind: 'true' as const },
  { num: 3, roman: 'III', ySpine: 0.97, yFront: 0.90, w: 0.24, df: 0.145, db: -0.118, kind: 'true' as const },
  { num: 4, roman: 'IV', ySpine: 0.92, yFront: 0.84, w: 0.26, df: 0.155, db: -0.125, kind: 'true' as const },
  { num: 5, roman: 'V', ySpine: 0.87, yFront: 0.78, w: 0.272, df: 0.158, db: -0.128, kind: 'true' as const },
  { num: 6, roman: 'VI', ySpine: 0.81, yFront: 0.72, w: 0.274, df: 0.154, db: -0.126, kind: 'true' as const },
  { num: 7, roman: 'VII', ySpine: 0.75, yFront: 0.66, w: 0.266, df: 0.145, db: -0.122, kind: 'true' as const },
  { num: 8, roman: 'VIII', ySpine: 0.69, yFront: 0.60, w: 0.252, df: 0.132, db: -0.115, kind: 'false' as const },
  { num: 9, roman: 'IX', ySpine: 0.63, yFront: 0.54, w: 0.232, df: 0.115, db: -0.106, kind: 'false' as const },
  { num: 10, roman: 'X', ySpine: 0.57, yFront: 0.49, w: 0.205, df: 0.096, db: -0.098, kind: 'false' as const },
  { num: 11, roman: 'XI', ySpine: 0.51, yFront: 0.45, w: 0.175, df: 0.07, db: -0.092, kind: 'floating' as const },
  { num: 12, roman: 'XII', ySpine: 0.46, yFront: 0.41, w: 0.14, df: 0.05, db: -0.088, kind: 'floating' as const },
];

/** Hand anatomical layout origin (palm facing +Z, thumb lateral) */
export function getHandAnchor(side: Side, dx: number, dy: number, dz = 0): [number, number, number] {
  const s = side === 'r' ? -1 : 1;
  return [s * (0.505 + dx), 0.06 + dy, 0.042 + dz];
}

/** Foot anatomical layout origin */
export function getFootAnchor(side: Side, dx: number, dy: number, dz: number): [number, number, number] {
  const s = side === 'r' ? -1 : 1;
  return [s * (0.19 + dx), -1.69 + dy, 0.055 + dz];
}

function makeBilateralSpec(
  side: Side,
  base: Omit<BoneSpec, 'id' | 'meshName' | 'name' | 'finnishName' | 'latinName' | 'anchor'> & {
    idBase: string;
    nameEn: string;
    nameFi: string;
    latinBase: string;
    latinGender?: 'm' | 'f' | 'n';
    anchorPos: [number, number, number]; // absolute coordinates assuming left (+X); automatically mirrored for right (-X)
  }
): BoneSpec {
  const sm = sideMeta(side);
  const latAdj =
    base.latinGender === 'f'
      ? sm.latinFem
      : base.latinGender === 'n'
      ? sm.latinNeut
      : sm.latin;

  return {
    id: `${base.idBase}_${side}`,
    meshName: `${base.idBase}_${side}`,
    name: `${sm.en} ${base.nameEn}`,
    finnishName: `${sm.fi} ${base.nameFi.toLowerCase()}`,
    latinName: `${base.latinBase} (${latAdj})`,
    region: base.region,
    category: base.category,
    layerDepth: base.layerDepth,
    anchor: [sm.sign * Math.abs(base.anchorPos[0]), base.anchorPos[1], base.anchorPos[2]],
    summary: base.summary,
    function: base.function,
    classification: base.classification,
    articulations: base.articulations,
    landmarks: base.landmarks,
    bloodSupply: base.bloodSupply,
    clinicalNotes: base.clinicalNotes,
    subStructures: base.subStructures,
    isShellBone: base.isShellBone,
  };
}

function buildAll206BoneSpecs(): BoneSpec[] {
  const specs: BoneSpec[] = [];

  // =========================================================================
  // 1. NEUROCRANIUM (8 bones)
  // =========================================================================
  specs.push({
    id: 'frontal_bone',
    meshName: 'frontal_bone',
    name: 'Frontal Bone',
    finnishName: 'Otsaluu',
    latinName: 'Os frontale',
    region: 'Skull / Kallo (Neurocranium)',
    category: 'cranium',
    anchor: [0, 1.62, 0.13],
    summary: 'Unpaired flat cranial bone forming the forehead, superior orbital rims, and anterior cranial fossa floor.',
    function: 'Protects the frontal lobes of the brain and houses the frontal paranasal sinuses.',
    classification: 'Flat / Pneumatic cranial bone',
    articulations: 'Parietals (coronal suture), Sphenoid, Ethmoid, Nasal, Maxilla, Lacrimal, Zygomatic bones',
    landmarks: 'Glabella, Supraorbital notch/foramen, Superciliary arches, Frontal eminences',
    clinicalNotes: 'Supraorbital nerve exits supraorbital notch; frontal sinusitis presents with forehead tenderness.',
    isShellBone: true,
  });

  for (const side of ['r', 'l'] as Side[]) {
    specs.push(
      makeBilateralSpec(side, {
        idBase: 'parietal_bone',
        nameEn: 'Parietal Bone',
        nameFi: 'Päälakiluu',
        latinBase: 'Os parietale',
        latinGender: 'n',
        region: 'Skull / Kallo (Neurocranium)',
        category: 'cranium',
        anchorPos: [0.10, 1.68, -0.02],
        summary: 'Paired curved quadrilateral flat bone forming the superior and lateral roof of the cranial vault.',
        function: 'Shields the parietal cerebral lobes and provides internal grooves for the middle meningeal vessels.',
        classification: 'Flat cranial bone',
        articulations: 'Opposite parietal (sagittal suture), Frontal (coronal), Occipital (lambdoid), Temporal (squamous), Sphenoid',
        landmarks: 'Parietal eminence, Superior & inferior temporal lines, Pterion junction',
        clinicalNotes: 'Fracture crossing the pterion or squamous parietal bone risks lacerating the middle meningeal artery (epidural hematoma).',
        isShellBone: true,
      }),
      makeBilateralSpec(side, {
        idBase: 'temporal_bone',
        nameEn: 'Temporal Bone',
        nameFi: 'Ohimoluu',
        latinBase: 'Os temporale',
        latinGender: 'n',
        region: 'Skull / Kallo (Neurocranium)',
        category: 'cranium',
        anchorPos: [0.135, 1.54, -0.01],
        summary: 'Complex cranial bone forming the lateral skull base and housing the middle and inner ear organs.',
        function: 'Protects the temporal lobe, vestibulocochlear apparatus, and internal carotid/facial nerve canals, and forms the TMJ fossa.',
        classification: 'Irregular cranial bone (squamous, tympanic, mastoid, petrous parts)',
        articulations: 'Parietal, Occipital, Sphenoid, Zygomatic, Mandible (TMJ)',
        landmarks: 'External acoustic meatus, Mastoid process, Styloid process, Zygomatic process, Internal acoustic meatus',
        clinicalNotes: 'Battle sign (mastoid ecchymosis) indicates petrous/basilar skull fracture; mastoiditis can complicate otitis media.',
        isShellBone: true,
      })
    );
  }

  specs.push(
    {
      id: 'occipital_bone',
      meshName: 'occipital_bone',
      name: 'Occipital Bone',
      finnishName: 'Takaraivoluu',
      latinName: 'Os occipitale',
      region: 'Skull / Kallo (Neurocranium)',
      category: 'cranium',
      anchor: [0, 1.55, -0.155],
      summary: 'Trapezoidal cranial bone forming the posterior skull and posterior cranial fossa surrounding the foramen magnum.',
      function: 'Protects the occipital lobes and cerebellum and articulates the skull atop the atlas (C1).',
      classification: 'Flat / Irregular cranial bone',
      articulations: 'Parietals (lambdoid suture), Temporals, Sphenoid, Atlas (C1 at occipital condyles)',
      landmarks: 'Foramen magnum, External occipital protuberance (inion), Occipital condyles, Hypoglossal canal',
      clinicalNotes: 'Brainstem herniation through the foramen magnum is rapidly fatal; occipital condyle fractures compromise C0–C1 stability.',
      isShellBone: true,
    },
    {
      id: 'sphenoid_bone',
      meshName: 'sphenoid_bone',
      name: 'Sphenoid Bone',
      finnishName: 'Kitaluu',
      latinName: 'Os sphenoidale',
      region: 'Skull / Kallo (Neurocranium)',
      category: 'cranium',
      layerDepth: 4,
      anchor: [0, 1.53, 0.04],
      summary: 'Butterfly-shaped keystone bone of the central skull base articulating with nearly every other cranial bone.',
      function: 'Houses the pituitary gland in the sella turcica and transmits CN II–VI through optic canals and orbital fissures.',
      classification: 'Irregular / Pneumatic bone',
      articulations: 'Frontal, Parietals, Temporals, Occipital, Ethmoid, Zygomatics, Palatines, Vomer',
      landmarks: 'Sella turcica, Greater & lesser wings, Pterygoid processes, Optic canal, Foramen ovale/rotundum/spinosum',
      clinicalNotes: 'Pituitary adenomas expand the sella turcica and compress the optic chiasm (bitemporal hemianopsia).',
    },
    {
      id: 'ethmoid_bone',
      meshName: 'ethmoid_bone',
      name: 'Ethmoid Bone',
      finnishName: 'Seulaluu',
      latinName: 'Os ethmoidale',
      region: 'Skull / Kallo (Neurocranium)',
      category: 'cranium',
      layerDepth: 4,
      anchor: [0, 1.52, 0.095],
      summary: 'Delicate spongy midline bone separating the anterior cranial fossa from the nasal cavity.',
      function: 'Transmits olfactory nerve filaments (CN I) through the cribriform plate and forms the superior/middle nasal conchae.',
      classification: 'Irregular / Pneumatic bone',
      articulations: 'Frontal, Sphenoid, Nasal, Maxillae, Lacrimals, Palatines, Inferior conchae, Vomer',
      landmarks: 'Crista galli, Cribriform plate, Perpendicular plate, Superior & middle nasal conchae',
      clinicalNotes: 'Cribriform plate fracture causes CSF rhinorrhea and anosmia (loss of smell).',
    }
  );

  // =========================================================================
  // 2. VISCEROCRANIUM / FACIAL BONES (14 bones)
  // =========================================================================
  for (const side of ['r', 'l'] as Side[]) {
    specs.push(
      makeBilateralSpec(side, {
        idBase: 'nasal_bone',
        nameEn: 'Nasal Bone',
        nameFi: 'Nenäluu',
        latinBase: 'Os nasale',
        latinGender: 'n',
        region: 'Skull / Kallo (Viscerocranium)',
        category: 'facial',
        anchorPos: [0.015, 1.515, 0.155],
        summary: 'Small paired oblong bone forming the superior bony bridge of the external nose.',
        function: 'Supports the nasal bridge and anchors the upper lateral nasal cartilages.',
        classification: 'Flat facial bone',
        articulations: 'Frontal, Opposite nasal, Maxilla (frontal process), Ethmoid',
        clinicalNotes: 'Most frequently fractured facial bone due to its prominent anterior projection.',
      }),
      makeBilateralSpec(side, {
        idBase: 'maxilla',
        nameEn: 'Maxilla',
        nameFi: 'Yläleukaluu',
        latinBase: 'Maxilla',
        latinGender: 'f',
        region: 'Skull / Kallo (Viscerocranium)',
        category: 'facial',
        anchorPos: [0.042, 1.445, 0.132],
        summary: 'Paired fused upper jaw bone forming the hard palate, inferior orbital floor, lateral nasal wall, and upper dental arch.',
        function: 'Anchors upper teeth, transmits infraorbital neurovasculature, and encloses the maxillary sinus.',
        classification: 'Irregular / Pneumatic bone',
        articulations: 'Opposite maxilla, Frontal, Zygomatic, Nasal, Lacrimal, Palatine, Ethmoid, Vomer, Inferior nasal concha',
        landmarks: 'Infraorbital foramen, Alveolar process, Palatine process, Maxillary sinus',
        clinicalNotes: 'Le Fort I–III fractures classify midface instability; maxillary sinusitis can mimic upper molar toothache.',
      }),
      makeBilateralSpec(side, {
        idBase: 'lacrimal_bone',
        nameEn: 'Lacrimal Bone',
        nameFi: 'Kyynelluu',
        latinBase: 'Os lacrimale',
        latinGender: 'n',
        region: 'Skull / Kallo (Viscerocranium)',
        category: 'facial',
        anchorPos: [0.032, 1.515, 0.135],
        summary: 'Smallest and most fragile paired bone of the face situated in the anteromedial orbital wall.',
        function: 'Forms the lacrimal fossa cradling the lacrimal sac that drains tears into the nasolacrimal duct.',
        classification: 'Flat facial bone',
        articulations: 'Frontal, Ethmoid, Maxilla, Inferior nasal concha',
        clinicalNotes: 'Medial orbital blowout fractures or dacryocystitis affect the lacrimal sac fossa.',
      }),
      makeBilateralSpec(side, {
        idBase: 'zygomatic_bone',
        nameEn: 'Zygomatic Bone',
        nameFi: 'Poskiluu',
        latinBase: 'Os zygomaticum',
        latinGender: 'n',
        region: 'Skull / Kallo (Viscerocranium)',
        category: 'facial',
        anchorPos: [0.088, 1.495, 0.098],
        summary: 'Prominent cheek bone forming the lateral orbital rim and anterior zygomatic arch.',
        function: 'Shapes midfacial width, protects the lateral globe, and anchors the masseter muscle.',
        classification: 'Irregular facial bone',
        articulations: 'Frontal, Sphenoid, Temporal (zygomatic arch), Maxilla',
        landmarks: 'Zygomaticofacial foramen, Temporal process, Frontal process',
        clinicalNotes: 'Tripod (zygomaticomaxillary complex) fracture causes cheek flattening and diplopia.',
      }),
      makeBilateralSpec(side, {
        idBase: 'palatine_bone',
        nameEn: 'Palatine Bone',
        nameFi: 'Suulakiluu',
        latinBase: 'Os palatinum',
        latinGender: 'n',
        region: 'Skull / Kallo (Viscerocranium)',
        category: 'facial',
        layerDepth: 4,
        anchorPos: [0.022, 1.445, 0.085],
        summary: 'L-shaped paired bone forming the posterior third of the hard palate and lateral nasal wall.',
        function: 'Separates oral and nasal cavities and transmits greater/lesser palatine nerves.',
        classification: 'Irregular facial bone',
        articulations: 'Opposite palatine, Maxilla, Sphenoid, Ethmoid, Vomer, Inferior nasal concha',
        clinicalNotes: 'Cleft palate involves failure of palatal shelf fusion; greater palatine block anesthetizes posterior palate.',
      }),
      makeBilateralSpec(side, {
        idBase: 'inferior_nasal_concha',
        nameEn: 'Inferior Nasal Concha',
        nameFi: 'Alakuorikko',
        latinBase: 'Concha nasalis inferior',
        latinGender: 'f',
        region: 'Skull / Kallo (Viscerocranium)',
        category: 'facial',
        layerDepth: 4,
        anchorPos: [0.022, 1.472, 0.118],
        summary: 'Independent scroll-like bone projecting into the lateral inferior nasal cavity (unlike superior/middle conchae of the ethmoid).',
        function: 'Increases mucosal surface area to warm, humidify, and filter inspired air.',
        classification: 'Irregular facial bone',
        articulations: 'Maxilla, Lacrimal, Ethmoid, Palatine',
        clinicalNotes: 'Hypertrophy of the inferior turbinate is a frequent cause of chronic nasal obstruction.',
      })
    );
  }

  specs.push(
    {
      id: 'vomer',
      meshName: 'vomer',
      name: 'Vomer',
      finnishName: 'Vannasluu',
      latinName: 'Vomer',
      region: 'Skull / Kallo (Viscerocranium)',
      category: 'facial',
      layerDepth: 4,
      anchor: [0, 1.465, 0.115],
      summary: 'Thin plowshare-shaped midline bone forming the posteroinferior portion of the bony nasal septum.',
      function: 'Divides the nasal cavity into right and left airways alongside the ethmoid perpendicular plate.',
      classification: 'Flat unpaired facial bone',
      articulations: 'Sphenoid, Ethmoid, Maxillae, Palatines',
      clinicalNotes: 'Septal deviation at the vomer-ethmoid junction impairs unilateral nasal airflow.',
    },
    {
      id: 'mandible',
      meshName: 'mandible',
      name: 'Mandible',
      finnishName: 'Alaleukaluu',
      latinName: 'Mandibula',
      region: 'Skull / Kallo (Viscerocranium)',
      category: 'facial',
      anchor: [0, 1.375, 0.125],
      summary: 'Largest, strongest, and only mobile bone of the skull forming the lower jaw.',
      function: 'Supports lower dentition and executes mastication via temporomandibular joint (TMJ) movement.',
      classification: 'Irregular facial bone',
      articulations: 'Temporal bones bilaterally via Temporomandibular joints (TMJ)',
      landmarks: 'Condylar & coronoid processes, Ramus, Angle, Body, Mental foramen, Mandibular foramen',
      clinicalNotes: 'Inferior alveolar nerve block targets the mandibular foramen; ring-like shape often fractures bilaterally ("contrecoup").',
    }
  );

  // =========================================================================
  // 3. AUDITORY OSSICLES (6) & HYOID BONE (1) = 7 bones
  // =========================================================================
  for (const side of ['r', 'l'] as Side[]) {
    specs.push(
      makeBilateralSpec(side, {
        idBase: 'malleus',
        nameEn: 'Malleus (Hammer)',
        nameFi: 'Vasara',
        latinBase: 'Malleus',
        latinGender: 'm',
        region: 'Middle Ear / Välikorva',
        category: 'ossicles_hyoid',
        layerDepth: 4,
        anchorPos: [0.118, 1.545, -0.008],
        summary: 'Outermost auditory ossicle attached directly to the tympanic membrane inside the middle ear cavity.',
        function: 'Receives eardrum vibrations and transmits them mechanically to the incus.',
        classification: 'Auditory ossicle (Irregular)',
        articulations: 'Incus (incudomalleolar synovial joint) and tympanic membrane',
        clinicalNotes: 'Tensor tympani muscle inserts on malleus handle to dampen loud sounds.',
      }),
      makeBilateralSpec(side, {
        idBase: 'incus',
        nameEn: 'Incus (Anvil)',
        nameFi: 'Alasin',
        latinBase: 'Incus',
        latinGender: 'f',
        region: 'Middle Ear / Välikorva',
        category: 'ossicles_hyoid',
        layerDepth: 4,
        anchorPos: [0.112, 1.548, -0.014],
        summary: 'Middle anvil-shaped auditory ossicle bridging the malleus and stapes.',
        function: 'Acts as a mechanical impedance-matching lever amplifying sound pressure toward the inner ear.',
        classification: 'Auditory ossicle (Irregular)',
        articulations: 'Malleus and Stapes (incudostapedial joint)',
        clinicalNotes: 'Long process of the incus is prone to necrosis in chronic otitis media.',
      }),
      makeBilateralSpec(side, {
        idBase: 'stapes',
        nameEn: 'Stapes (Stirrup)',
        nameFi: 'Jalustin',
        latinBase: 'Stapes',
        latinGender: 'm',
        region: 'Middle Ear / Välikorva',
        category: 'ossicles_hyoid',
        layerDepth: 4,
        anchorPos: [0.106, 1.545, -0.018],
        summary: 'Smallest and lightest bone in the entire human body (~3 mm), shaped like a stirrup.',
        function: 'Drives fluid pressure waves into the cochlea via its footplate seated in the oval window.',
        classification: 'Auditory ossicle (Irregular)',
        articulations: 'Incus and Oval window (fenestra vestibuli) of cochlea',
        clinicalNotes: 'Otosclerosis immobilizes the stapes footplate, causing progressive conductive hearing loss.',
      })
    );
  }

  specs.push({
    id: 'hyoid_bone',
    meshName: 'hyoid_bone',
    name: 'Hyoid Bone',
    finnishName: 'Kieliluu',
    latinName: 'Os hyoideum',
    region: 'Neck / Kaula',
    category: 'ossicles_hyoid',
    layerDepth: 3,
    anchor: [0, 1.315, 0.068],
    summary: 'U-shaped midline neck bone at the C3 level — the only bone in the body that does not articulate directly with any other bone.',
    function: 'Suspends the larynx and provides mobile attachment for tongue, suprahyoid, and infrahyoid muscles during swallowing and speech.',
    classification: 'Irregular sesamoid-like axial bone',
    articulations: 'Suspended solely by muscles and stylohyoid ligaments (no direct bone-to-bone joint)',
    landmarks: 'Body, Greater horns (cornua majora), Lesser horns (cornua minora)',
    clinicalNotes: 'Hyoid bone fracture is a classic forensic indicator of manual strangulation or severe neck trauma.',
  });

  // =========================================================================
  // 4. VERTEBRAL COLUMN (26 adult bones: 7C + 12T + 5L + 1 Sacrum + 1 Coccyx)
  // =========================================================================
  const cervicalNames = [
    { num: 1, label: 'C1 (Atlas)', fi: 'Kannattajanikama (C1)', lat: 'Atlas (Vertebra cervicalis I)' },
    { num: 2, label: 'C2 (Axis)', fi: 'Kiertäjänikama (C2)', lat: 'Axis (Vertebra cervicalis II)' },
    { num: 3, label: 'C3', fi: '3. kaulanikama (C3)', lat: 'Vertebra cervicalis III' },
    { num: 4, label: 'C4', fi: '4. kaulanikama (C4)', lat: 'Vertebra cervicalis IV' },
    { num: 5, label: 'C5', fi: '5. kaulanikama (C5)', lat: 'Vertebra cervicalis V' },
    { num: 6, label: 'C6', fi: '6. kaulanikama (C6)', lat: 'Vertebra cervicalis VI' },
    { num: 7, label: 'C7 (Vertebra Prominens)', fi: '7. kaulanikama (C7)', lat: 'Vertebra prominens (C VII)' },
  ];

  cervicalNames.forEach((c, idx) => {
    const pos = getVertebraPosition(idx);
    specs.push({
      id: `vertebra_c${c.num}`,
      meshName: `vertebra_c${c.num}`,
      name: `Cervical Vertebra ${c.label}`,
      finnishName: c.fi,
      latinName: c.lat,
      region: 'Spine / Selkäranka (Cervical)',
      category: 'spine',
      layerDepth: 4,
      anchor: [0, pos.y, pos.z - 0.02],
      summary:
        c.num === 1
          ? 'Ring-shaped first cervical vertebra lacking a vertebral body and spinous process, supporting the skull.'
          : c.num === 2
          ? 'Second cervical vertebra bearing the upward odontoid process (dens) for head rotation.'
          : `Typical cervical vertebra (${c.label}) featuring transverse foramina for the vertebral arteries.`,
      function:
        c.num === 1
          ? 'Enables nodding ("yes") flexion/extension at the atlanto-occipital joint.'
          : c.num === 2
          ? 'Forms the pivot for atlanto-axial ("no") axial head rotation around the dens.'
          : 'Supports cranium, permits wide cervical mobility, and protects the cervical spinal cord and vertebral arteries.',
      classification: 'Irregular axial bone',
      articulations: c.num === 1 ? 'Occipital condyles & Axis (C2)' : `Adjacent cervical vertebrae`,
      landmarks: c.num === 2 ? 'Dens (odontoid process), bifid spinous process' : 'Foramen transversarium, uncinate processes',
      clinicalNotes:
        c.num === 1
          ? 'Jefferson burst fracture from axial crown impact.'
          : c.num === 2
          ? 'Hangman fracture (pars interarticularis) & Type II dens fracture.'
          : 'C5–C7 is the most common site for cervical radiculopathy and disc herniation.',
    });
  });

  for (let t = 1; t <= 12; t++) {
    const pos = getVertebraPosition(6 + t);
    specs.push({
      id: `vertebra_t${t}`,
      meshName: `vertebra_t${t}`,
      name: `Thoracic Vertebra T${t}`,
      finnishName: `${t}. rintanikama (T${t})`,
      latinName: `Vertebra thoracica ${t}`,
      region: 'Spine / Selkäranka (Thoracic)',
      category: 'spine',
      layerDepth: 4,
      anchor: [0, pos.y, pos.z - 0.025],
      summary: `Thoracic vertebra T${t} bearing costal facets on its body and transverse processes for rib articulation.`,
      function: `Anchors Rib pair ${t}, maintains physiological thoracic kyphosis, and shields the thoracic spinal cord.`,
      classification: 'Irregular axial bone',
      articulations: `Adjacent vertebrae and Rib pair ${t} (costovertebral & costotransverse joints)`,
      landmarks: 'Heart-shaped body, costal demifacets, long downward-sloping spinous process',
      clinicalNotes: 'Common site for osteoporotic anterior wedge compression fractures and Scheuermann kyphosis.',
    });
  }

  for (let l = 1; l <= 5; l++) {
    const pos = getVertebraPosition(18 + l);
    specs.push({
      id: `vertebra_l${l}`,
      meshName: `vertebra_l${l}`,
      name: `Lumbar Vertebra L${l}`,
      finnishName: `${l}. lannenikama (L${l})`,
      latinName: `Vertebra lumbalis ${l}`,
      region: 'Spine / Selkäranka (Lumbar)',
      category: 'spine',
      layerDepth: 4,
      anchor: [0, pos.y, pos.z - 0.025],
      summary: `Massive kidney-shaped lumbar vertebra L${l} engineered to bear high upper-body axial loads.`,
      function: 'Supports torso weight, enables sagittal flexion/extension, and houses the lower spinal cord (L1–L2) or cauda equina (L3–L5).',
      classification: 'Irregular axial bone',
      articulations: l === 5 ? 'L4 superiorly and Sacrum (L5–S1 lumbosacral disc) inferiorly' : `Adjacent lumbar vertebrae`,
      landmarks: 'Large kidney-shaped body, sagittal facet joints, hatchet-shaped spinous process, mammillary processes',
      clinicalNotes:
        l >= 4
          ? 'L4–L5 and L5–S1 account for >90% of lumbar disc herniations (sciatica); L3–L4/L4–L5 is the safe lumbar puncture window.'
          : 'Conus medullaris terminates around L1–L2 in adults.',
    });
  }

  specs.push(
    {
      id: 'sacrum',
      meshName: 'sacrum',
      name: 'Sacrum',
      finnishName: 'Ristiluu',
      latinName: 'Os sacrum',
      region: 'Spine & Pelvis / Ristiluu',
      category: 'spine',
      layerDepth: 3,
      anchor: [0, 0.03, -0.095],
      summary: 'Triangular shield-shaped bone formed by fusion of five sacral vertebrae (S1–S5), wedged between the two hip bones.',
      function: 'Transmits full axial load of the trunk into the pelvic ring via the sacroiliac joints and forms the posterior pelvic wall.',
      classification: 'Irregular axial bone (fused S1–S5)',
      articulations: 'L5 vertebra (lumbosacral joint), Right & Left hip bones (sacroiliac joints), Coccyx',
      landmarks: 'Sacral promontory, Anterior/posterior sacral foramina, Sacral hiatus, Median sacral crest',
      clinicalNotes: 'Sacral hiatus gives caudal epidural anesthesia access; sacroiliitis is a hallmark of ankylosing spondylitis.',
    },
    {
      id: 'coccyx',
      meshName: 'coccyx',
      name: 'Coccyx (Tailbone)',
      finnishName: 'Häntäluu',
      latinName: 'Os coccygis',
      region: 'Spine & Pelvis / Häntäluu',
      category: 'spine',
      layerDepth: 3,
      anchor: [0, -0.085, -0.07],
      summary: 'Small triangular terminal segment of the vertebral column formed by 3–5 fused rudimentary coccygeal vertebrae.',
      function: 'Anchors pelvic floor musculature (levator ani, coccygeus), gluteus maximus, and the anococcygeal ligament.',
      classification: 'Irregular axial bone',
      articulations: 'Sacral apex (sacrococcygeal symphysis)',
      clinicalNotes: 'Coccydynia (tailbone pain) commonly follows backward falls onto a hard surface or childbirth.',
    }
  );

  // =========================================================================
  // 5. THORACIC CAGE (25 bones: 1 Sternum + 24 Ribs)
  // =========================================================================
  specs.push({
    id: 'sternum',
    meshName: 'sternum',
    name: 'Sternum (Breastbone)',
    finnishName: 'Rintalasta',
    latinName: 'Sternum',
    region: 'Thorax / Rintakehä',
    category: 'thorax',
    anchor: [0, 0.87, 0.165],
    summary: 'Elongated dagger-shaped flat bone on the anterior chest midline comprising the manubrium, body, and xiphoid process.',
    function: 'Shields the heart and great vessels, anchors costal cartilages 1–7, and houses active red bone marrow throughout adulthood.',
    classification: 'Flat axial bone',
    articulations: 'Clavicles (sternoclavicular joints) and Costal cartilages 1–7',
    landmarks: 'Jugular (suprasternal) notch, Sternal angle of Louis (T4–T5), Xiphisternal junction',
    clinicalNotes: 'Standard site for median sternotomy in cardiac surgery and bone marrow aspiration; CPR compressions target the lower half of the sternal body.',
    isShellBone: true,
  });

  for (const side of ['r', 'l'] as Side[]) {
    const sm = sideMeta(side);
    RIB_CONFIGS.forEach((rc) => {
      const kindLabel =
        rc.kind === 'true'
          ? 'True rib (Costae verae — direct sternal cartilage)'
          : rc.kind === 'false'
          ? 'False rib (Costae spuriae — joins 7th costal cartilage)'
          : 'Floating rib (Costae fluctuantes — free anterior tip)';
      specs.push({
        id: `rib_${rc.num}_${side}`,
        meshName: `rib_${rc.num}_${side}`,
        name: `${sm.en} Rib ${rc.num}`,
        finnishName: `${sm.fi} ${rc.num}. kylkiluu`,
        latinName: `Costa ${rc.roman} (${sm.latinFem})`,
        region: 'Thorax / Rintakehä',
        category: 'thorax',
        anchor: [sm.sign * rc.w * 0.92, (rc.ySpine + rc.yFront) * 0.5, 0.02],
        summary: `${sm.en} rib #${rc.num} arching from thoracic vertebra T${rc.num} around the thoracic wall. ${kindLabel}.`,
        function: 'Protects thoracic and upper abdominal viscera and elevates during inspiration to expand chest volume.',
        classification: 'Flat curved axial bone',
        articulations:
          rc.kind === 'floating'
            ? `Thoracic vertebra T${rc.num} only`
            : `Thoracic vertebra T${rc.num} posteriorly and costal cartilage anteriorly`,
        landmarks: 'Head, Neck, Tubercle, Angle, Shaft, Costal groove (VAN neurovascular bundle)',
        clinicalNotes:
          rc.num <= 2
            ? '1st/2nd rib fractures imply severe high-energy trauma (risk of subclavian vessel or brachial plexus injury).'
            : rc.num >= 9
            ? 'Lower left ribs overlie the spleen; lower right ribs overlie the liver.'
            : 'Mid-rib fractures (ribs 4–8) are most common and risk pneumothorax or hemothorax.',
        isShellBone: true,
      });
    });
  }

  // =========================================================================
  // 6. PECTORAL GIRDLE & UPPER LIMBS (64 bones = 32 per side)
  // =========================================================================
  for (const side of ['r', 'l'] as Side[]) {
    specs.push(
      makeBilateralSpec(side, {
        idBase: 'clavicle',
        nameEn: 'Clavicle (Collarbone)',
        nameFi: 'Solisluu',
        latinBase: 'Clavicula',
        latinGender: 'f',
        region: 'Upper Limb / Yläraaja (Shoulder)',
        category: 'upper_limb',
        anchorPos: [0.19, 1.09, 0.12],
        summary: 'S-shaped horizontal strut bracing the shoulder laterally away from the thoracic cage.',
        function: 'Transmits upper-limb impacts to the axial skeleton and protects the subclavian vessels and brachial plexus.',
        classification: 'Modified long bone (first bone to ossify)',
        articulations: 'Sternum (sternoclavicular joint) and Acromion of scapula (acromioclavicular joint)',
        clinicalNotes: 'Most commonly fractured bone in the body, typically at the junction of the middle and lateral thirds.',
      }),
      makeBilateralSpec(side, {
        idBase: 'scapula',
        nameEn: 'Scapula (Shoulder Blade)',
        nameFi: 'Lapaluu',
        latinBase: 'Scapula',
        latinGender: 'f',
        region: 'Upper Limb / Yläraaja (Shoulder)',
        category: 'upper_limb',
        anchorPos: [0.19, 0.91, -0.15],
        summary: 'Triangular flat bone gliding across the posterior ribcage, linking humerus and clavicle.',
        function: 'Provides mobile glenoid socket and origin/insertion for 17 shoulder and rotator cuff muscles.',
        classification: 'Flat appendicular bone',
        articulations: 'Humerus (glenohumeral joint) and Clavicle (AC joint)',
        landmarks: 'Spine of scapula, Acromion, Coracoid process, Glenoid cavity, Suprascapular notch',
        clinicalNotes: 'Long thoracic nerve injury causes "winged scapula" (scapula alata).',
      }),
      makeBilateralSpec(side, {
        idBase: 'humerus',
        nameEn: 'Humerus',
        nameFi: 'Olkaluu',
        latinBase: 'Humerus',
        latinGender: 'm',
        region: 'Upper Limb / Yläraaja',
        category: 'upper_limb',
        anchorPos: [0.40, 0.74, -0.015],
        summary: 'Longest bone of the upper extremity extending from shoulder to elbow.',
        function: 'Acts as the primary lever arm for glenohumeral motion and forearm flexion/extension.',
        classification: 'Long bone',
        articulations: 'Scapula (glenoid), Radius (capitulum), Ulna (trochlea)',
        landmarks: 'Surgical neck (axillary n.), Radial groove (radial n.), Medial epicondyle (ulnar n.)',
        clinicalNotes: 'Fracture site predicts nerve injury: surgical neck → axillary, midshaft → radial (wrist drop), medial epicondyle → ulnar.',
      }),
      makeBilateralSpec(side, {
        idBase: 'radius',
        nameEn: 'Radius',
        nameFi: 'Värttinäluu',
        latinBase: 'Radius',
        latinGender: 'm',
        region: 'Upper Limb / Yläraaja (Forearm)',
        category: 'upper_limb',
        anchorPos: [0.49, 0.34, 0.025],
        summary: 'Lateral (thumb-side) forearm bone widening distally to form the main wrist joint articulation.',
        function: 'Rotates over the ulna during pronation/supination and transmits ~80% of axial wrist load.',
        classification: 'Long bone',
        articulations: 'Humerus (capitulum), Ulna (radioulnar joints), Scaphoid & Lunate',
        landmarks: 'Radial head, Radial tuberosity (biceps insertion), Styloid process, Lister tubercle',
        clinicalNotes: 'Colles fracture ("dinner fork" deformity) from FOOSH (fall onto outstretched hand).',
      }),
      makeBilateralSpec(side, {
        idBase: 'ulna',
        nameEn: 'Ulna',
        nameFi: 'Kyynärluu',
        latinBase: 'Ulna',
        latinGender: 'f',
        region: 'Upper Limb / Yläraaja (Forearm)',
        category: 'upper_limb',
        anchorPos: [0.455, 0.34, -0.005],
        summary: 'Medial (pinky-side) stabilizing forearm bone with a hook-like proximal olecranon.',
        function: 'Forms the stable hinge of the elbow joint and serves as the axis around which the radius pivots.',
        classification: 'Long bone',
        articulations: 'Humerus (trochlea), Radius (proximal/distal radioulnar joints), Triquetrum via TFCC',
        landmarks: 'Olecranon, Coronoid process, Trochlear notch, Ulnar head & styloid process',
        clinicalNotes: 'Nightstick fracture (isolated ulnar shaft); Monteggia fracture = proximal ulna fracture + radial head dislocation.',
      })
    );

    // 8 Carpals per wrist
    const carpals: {
      idBase: string;
      en: string;
      fi: string;
      latin: string;
      dx: number;
      dy: number;
      dz: number;
      summary: string;
      clinical: string;
    }[] = [
      {
        idBase: 'scaphoid',
        en: 'Scaphoid',
        fi: 'Veneluu',
        latin: 'Os scaphoideum',
        dx: 0.024,
        dy: 0.032,
        dz: 0.002,
        summary: 'Boat-shaped lateral bone of the proximal carpal row forming the floor of the anatomical snuffbox.',
        clinical: 'Most commonly fractured carpal bone; retrograde blood supply puts the proximal pole at high risk of avascular necrosis.',
      },
      {
        idBase: 'lunate',
        en: 'Lunate',
        fi: 'Puolikuuluu',
        latin: 'Os lunatum',
        dx: 0.004,
        dy: 0.034,
        dz: 0.002,
        summary: 'Crescent-shaped central proximal carpal articulating directly with the distal radius.',
        clinical: 'Most frequently dislocated carpal bone (anterior dislocation can compress the median nerve in the carpal tunnel); Kienböck disease.',
      },
      {
        idBase: 'triquetrum',
        en: 'Triquetrum',
        fi: 'Kolmioluu',
        latin: 'Os triquetrum',
        dx: -0.016,
        dy: 0.032,
        dz: 0.0,
        summary: 'Pyramidal medial bone of the proximal carpal row articulating with the TFCC and pisiform.',
        clinical: 'Second most commonly fractured carpal (dorsal avulsion chip fracture).',
      },
      {
        idBase: 'pisiform',
        en: 'Pisiform',
        fi: 'Herneluu',
        latin: 'Os pisiforme',
        dx: -0.022,
        dy: 0.028,
        dz: 0.014,
        summary: 'Pea-shaped sesamoid bone embedded in the flexor carpi ulnaris tendon on the palmar triquetrum.',
        clinical: 'Forms the medial wall of Guyon canal carrying the ulnar nerve and artery.',
      },
      {
        idBase: 'trapezium',
        en: 'Trapezium',
        fi: 'Iso monikulmaluu',
        latin: 'Os trapezium',
        dx: 0.028,
        dy: 0.012,
        dz: 0.004,
        summary: 'Saddle-joint carpal of the distal lateral row supporting the thumb metacarpal.',
        clinical: 'First carpometacarpal (CMC) osteoarthritis is extremely common ("basal thumb arthritis").',
      },
      {
        idBase: 'trapezoid',
        en: 'Trapezoid',
        fi: 'Pieni monikulmaluu',
        latin: 'Os trapezoideum',
        dx: 0.012,
        dy: 0.012,
        dz: 0.002,
        summary: 'Wedge-shaped distal carpal wedged tightly between trapezium and capitate supporting the 2nd metacarpal.',
        clinical: 'Rarely injured due to deep ligamentous stability.',
      },
      {
        idBase: 'capitate',
        en: 'Capitate',
        fi: 'Iso ranneluu',
        latin: 'Os capitatum',
        dx: -0.002,
        dy: 0.013,
        dz: 0.002,
        summary: 'Largest carpal bone sitting centrally in the distal row as the keystone of the wrist arch.',
        clinical: 'Axis of wrist flexion/extension; first carpal ossification center to appear radiographically (~2–4 months).',
      },
      {
        idBase: 'hamate',
        en: 'Hamate',
        fi: 'Hakaluu',
        latin: 'Os hamatum',
        dx: -0.018,
        dy: 0.012,
        dz: 0.004,
        summary: 'Wedge-shaped medial distal carpal distinguished by its palmar hook (hamulus).',
        clinical: 'Hook of hamate fractures (golf/baseball/cycling) irritate the ulnar nerve in Guyon canal.',
      },
    ];

    carpals.forEach((c) => {
      specs.push(
        makeBilateralSpec(side, {
          idBase: c.idBase,
          nameEn: `${c.en} (Carpal)`,
          nameFi: c.fi,
          latinBase: c.latin,
          latinGender: 'n',
          region: 'Upper Limb / Yläraaja (Wrist / Ranne)',
          category: 'upper_limb',
          anchorPos: getHandAnchor(side, c.dx, c.dy, c.dz),
          summary: c.summary,
          function: 'Contributes to multiplanar wrist gliding, carpal arch stability, and carpal tunnel boundary.',
          classification: 'Short bone (Os breve)',
          articulations: 'Adjacent carpal bones and corresponding distal radius/metacarpals',
          clinicalNotes: c.clinical,
        })
      );
    });

    // 5 Metacarpals per hand
    const mcX = [0.032, 0.016, 0.0, -0.015, -0.029];
    const mcY = [-0.014, -0.022, -0.024, -0.022, -0.019];
    DIGIT_NAMES.forEach((d, i) => {
      specs.push(
        makeBilateralSpec(side, {
          idBase: `metacarpal_${d.num}`,
          nameEn: `Metacarpal ${d.roman} (${d.en.split(' ')[0]})`,
          nameFi: `${d.num}. kämmenluu`,
          latinBase: `Os metacarpi ${d.roman}`,
          latinGender: 'n',
          region: 'Upper Limb / Yläraaja (Hand / Käsi)',
          category: 'upper_limb',
          anchorPos: getHandAnchor(side, mcX[i], mcY[i], 0.004),
          summary: `Tubular palm bone ${d.roman} bridging the distal carpal row to the proximal phalanx of the ${d.en.toLowerCase()}.`,
          function: 'Forms the bony skeleton of the palm and knuckles (MCP joints).',
          classification: 'Long (miniature) bone',
          articulations: 'Distal carpals (CMC joint) and Proximal phalanx (MCP joint)',
          clinicalNotes:
            d.num === 5
              ? '5th metacarpal neck fracture ("Boxer fracture") from punching a hard surface.'
              : d.num === 1
              ? 'Bennett & Rolando fractures involve the intra-articular base of the 1st metacarpal.'
              : 'Metacarpal shaft fractures risk rotational finger malalignment.',
        })
      );
    });

    // 14 Hand Phalanges per hand (Thumb: Proximal & Distal; Digits II-V: Proximal, Middle, Distal)
    DIGIT_NAMES.forEach((d, i) => {
      const baseX = i === 0 ? 0.045 : mcX[i];
      const proxY = i === 0 ? -0.044 : -0.068;
      specs.push(
        makeBilateralSpec(side, {
          idBase: `hand_proximal_phalanx_${d.num}`,
          nameEn: `Proximal Phalanx of ${d.en}`,
          nameFi: `${d.fi} tyvijäsen`,
          latinBase: `Phalanx proximalis ${d.latin}`,
          latinGender: 'f',
          region: 'Upper Limb / Yläraaja (Hand / Käsi)',
          category: 'upper_limb',
          anchorPos: getHandAnchor(side, baseX, proxY, 0.006),
          summary: `Proximal finger bone of the ${d.en.toLowerCase()} articulating with metacarpal ${d.roman}.`,
          function: 'Enables MCP flexion/extension/abduction and finger grip closure.',
          classification: 'Long (miniature) bone',
          articulations: `Metacarpal ${d.roman} (MCP) and ${d.num === 1 ? 'Distal phalanx (IP)' : 'Middle phalanx (PIP)'}`,
          clinicalNotes: 'Skier/gamekeeper thumb stresses the ulnar collateral ligament at the 1st MCP joint.',
        })
      );

      if (d.num !== 1) {
        specs.push(
          makeBilateralSpec(side, {
            idBase: `hand_middle_phalanx_${d.num}`,
            nameEn: `Middle Phalanx of ${d.en}`,
            nameFi: `${d.fi} keskijäsen`,
            latinBase: `Phalanx media ${d.latin}`,
            latinGender: 'f',
            region: 'Upper Limb / Yläraaja (Hand / Käsi)',
            category: 'upper_limb',
            anchorPos: getHandAnchor(side, baseX, proxY - 0.032, 0.007),
            summary: `Intermediate phalanx of the ${d.en.toLowerCase()} between PIP and DIP hinge joints.`,
            function: 'Receives FDS tendon insertion and central slip of extensor expansion for precision grip.',
            classification: 'Long (miniature) bone',
            articulations: 'Proximal phalanx (PIP) and Distal phalanx (DIP)',
            clinicalNotes: 'Central slip rupture at middle phalanx base leads to Boutonnière deformity.',
          })
        );
      }

      const distY = d.num === 1 ? proxY - 0.026 : proxY - 0.056;
      specs.push(
        makeBilateralSpec(side, {
          idBase: `hand_distal_phalanx_${d.num}`,
          nameEn: `Distal Phalanx of ${d.en}`,
          nameFi: `${d.fi} kärkijäsen`,
          latinBase: `Phalanx distalis ${d.latin}`,
          latinGender: 'f',
          region: 'Upper Limb / Yläraaja (Hand / Käsi)',
          category: 'upper_limb',
          anchorPos: getHandAnchor(side, i === 0 ? baseX + 0.006 : baseX, distY, 0.008),
          summary: `Terminal fingertip bone of the ${d.en.toLowerCase()} supporting the nail bed and tactile pulp pad.`,
          function: 'Executes fine pinch/pulp-to-pulp manipulation via FDP/FPL and terminal extensor tendons.',
          classification: 'Long (miniature) bone',
          articulations: d.num === 1 ? 'Proximal phalanx of thumb (IP joint)' : 'Middle phalanx (DIP joint)',
          clinicalNotes: 'Terminal extensor avulsion causes Mallet finger; FDP avulsion causes Jersey finger.',
        })
      );
    });
  }

  // =========================================================================
  // 7. PELVIC GIRDLE & LOWER LIMBS (62 bones = 31 per side)
  // =========================================================================
  for (const side of ['r', 'l'] as Side[]) {
    specs.push(
      makeBilateralSpec(side, {
        idBase: 'hip_bone',
        nameEn: 'Hip Bone (Pelvic Bone)',
        nameFi: 'Lonkkaluu',
        latinBase: 'Os coxae',
        latinGender: 'n',
        region: 'Lower Limb / Alaraaja (Pelvis / Lantio)',
        category: 'lower_limb',
        anchorPos: [0.168, 0.06, 0.02],
        summary: 'Large irregular pelvic bone formed by adult fusion of the ilium, ischium, and pubis at the acetabulum.',
        function: 'Transmits trunk weight from the sacroiliac joint to the hip joint and anchors pelvic/thigh muscles.',
        classification: 'Irregular / Flat bone (fused ilium, ischium, pubis)',
        articulations: 'Sacrum (SI joint), Opposite hip bone (pubic symphysis), Femur (acetabulofemoral hip joint)',
        landmarks: 'Iliac crest, ASIS, Ischial tuberosity, Acetabulum, Obturator foramen, Pubic tubercle',
        clinicalNotes: 'Pelvic ring fractures carry severe hemorrhagic risk; iliac crest is a key marrow biopsy & L4 landmark.',
      }),
      makeBilateralSpec(side, {
        idBase: 'femur',
        nameEn: 'Femur (Thigh Bone)',
        nameFi: 'Reisiluu',
        latinBase: 'Os femoris',
        latinGender: 'n',
        region: 'Lower Limb / Alaraaja (Thigh)',
        category: 'lower_limb',
        anchorPos: [0.21, -0.49, 0.02],
        summary: 'Longest, heaviest, and strongest bone in the human body bridging the hip and knee joints.',
        function: 'Supports bipedal weight-bearing and powers locomotion via quadriceps, hamstring, gluteal, and adductor attachments.',
        classification: 'Long bone',
        articulations: 'Hip bone (acetabulum), Patella, Tibia',
        landmarks: 'Head, Neck, Greater & lesser trochanters, Linea aspera, Medial & lateral condyles',
        bloodSupply: 'Medial & lateral femoral circumflex arteries (retinacular vessels)',
        clinicalNotes: 'Intracapsular femoral neck fracture threatens retinacular vessels → avascular necrosis of femoral head.',
      }),
      makeBilateralSpec(side, {
        idBase: 'patella',
        nameEn: 'Patella (Kneecap)',
        nameFi: 'Polvilumpio',
        latinBase: 'Patella',
        latinGender: 'f',
        region: 'Lower Limb / Alaraaja (Knee)',
        category: 'lower_limb',
        anchorPos: [0.188, -0.898, 0.075],
        summary: 'Largest sesamoid bone in the body, embedded within the quadriceps tendon anterior to the knee.',
        function: 'Increases the quadriceps mechanical lever arm by ~30% and shields the anterior tibiofemoral joint.',
        classification: 'Sesamoid bone',
        articulations: 'Femur (patellar surface / trochlear groove)',
        clinicalNotes: 'Lateral patellar dislocation; patellar chondromalacia; bipartite patella (normal anatomical variant).',
      }),
      makeBilateralSpec(side, {
        idBase: 'tibia',
        nameEn: 'Tibia (Shinbone)',
        nameFi: 'Sääriluu',
        latinBase: 'Tibia',
        latinGender: 'f',
        region: 'Lower Limb / Alaraaja (Leg)',
        category: 'lower_limb',
        anchorPos: [0.184, -1.26, 0.025],
        summary: 'Thick medial weight-bearing bone of the lower leg, second longest bone in the body.',
        function: 'Carries ~85–90% of lower-leg axial load from the femoral condyles to the talus at the ankle.',
        classification: 'Long bone',
        articulations: 'Femur, Fibula (proximal/distal tibiofibular joints), Talus',
        landmarks: 'Tibial plateau, Tibial tuberosity, Anterior crest, Medial malleolus',
        clinicalNotes: 'Most common fractured long bone; anteromedial shaft lies directly subcutaneous and is prone to open fractures & compartment syndrome.',
      }),
      makeBilateralSpec(side, {
        idBase: 'fibula',
        nameEn: 'Fibula (Calf Bone)',
        nameFi: 'Pohjeluu',
        latinBase: 'Fibula',
        latinGender: 'f',
        region: 'Lower Limb / Alaraaja (Leg)',
        category: 'lower_limb',
        anchorPos: [0.228, -1.28, -0.015],
        summary: 'Slender lateral lower-leg bone parallel to the tibia, non-weight-bearing but essential for ankle mortise stability.',
        function: 'Forms the lateral malleolus stabilizing the talus and provides broad origin for leg muscles.',
        classification: 'Long bone',
        articulations: 'Tibia (proximal & distal tibiofibular joints) and Talus (ankle)',
        landmarks: 'Fibular head & neck (common fibular nerve), Lateral malleolus',
        clinicalNotes: 'Fibular neck fracture damages the common fibular nerve → foot drop; distal fibular fracture is common in ankle sprains (Weber A–C).',
      })
    );

    // 7 Tarsals per foot
    const tarsals: {
      idBase: string;
      en: string;
      fi: string;
      latin: string;
      dx: number;
      dy: number;
      dz: number;
      summary: string;
      clinical: string;
    }[] = [
      {
        idBase: 'calcaneus',
        en: 'Calcaneus (Heel Bone)',
        fi: 'Kantaluu',
        latin: 'Calcaneus',
        dx: 0.0,
        dy: -0.015,
        dz: -0.055,
        summary: 'Largest and strongest tarsal bone forming the posterior heel prominence and Achilles tendon insertion.',
        clinical: 'Axial fall ("lover\'s fracture") flattens Böhler angle; calcaneal apophysitis (Sever disease).',
      },
      {
        idBase: 'talus',
        en: 'Talus (Ankle Bone)',
        fi: 'Telaluu',
        latin: 'Talus',
        dx: -0.004,
        dy: 0.022,
        dz: -0.032,
        summary: 'Keystone tarsal cradling between medial/lateral malleoli, transmitting all body weight from tibia to foot.',
        clinical: 'Has no muscular attachments and retrograde blood supply → talar neck fracture (Hawkins) risks avascular necrosis.',
      },
      {
        idBase: 'navicular',
        en: 'Navicular',
        fi: 'Veneluu (Jalka)',
        latin: 'Os naviculare',
        dx: -0.016,
        dy: 0.008,
        dz: 0.006,
        summary: 'Boat-shaped medial midfoot tarsal articulating posteriorly with the talar head and anteriorly with the 3 cuneiforms.',
        clinical: 'Navicular stress fractures occur in sprinters/jumpers; tibialis posterior inserts on its medial tuberosity.',
      },
      {
        idBase: 'medial_cuneiform',
        en: 'Medial Cuneiform',
        fi: 'Sisempi vaajaluu',
        latin: 'Os cuneiforme mediale',
        dx: -0.022,
        dy: 0.0,
        dz: 0.032,
        summary: 'Largest of the three wedge-shaped cuneiforms supporting the base of the 1st metatarsal.',
        clinical: 'Key anchor of the Lisfranc midfoot joint complex.',
      },
      {
        idBase: 'intermediate_cuneiform',
        en: 'Intermediate Cuneiform',
        fi: 'Keskimmäinen vaajaluu',
        latin: 'Os cuneiforme intermedium',
        dx: -0.005,
        dy: 0.002,
        dz: 0.030,
        summary: 'Shortest wedge-shaped cuneiform locking the 2nd metatarsal base into the Lisfranc mortise.',
        clinical: 'Disruption of the Lisfranc ligament (medial cuneiform to 2nd metatarsal) destabilizes the midfoot arch.',
      },
      {
        idBase: 'lateral_cuneiform',
        en: 'Lateral Cuneiform',
        fi: 'Ulompi vaajaluu',
        latin: 'Os cuneiforme laterale',
        dx: 0.012,
        dy: 0.0,
        dz: 0.028,
        summary: 'Wedge-shaped tarsal bridging the navicular, cuboid, and 3rd metatarsal.',
        clinical: 'Contributes to the rigid transverse tarsal arch.',
      },
      {
        idBase: 'cuboid',
        en: 'Cuboid',
        fi: 'Kuutioluu',
        latin: 'Os cuboideum',
        dx: 0.026,
        dy: -0.008,
        dz: 0.010,
        summary: 'Cube-shaped lateral midfoot tarsal linking the calcaneus to metatarsals IV and V.',
        clinical: 'Nutcracker fracture from forced abduction; fibularis longus tendon runs through its plantar groove.',
      },
    ];

    tarsals.forEach((t) => {
      specs.push(
        makeBilateralSpec(side, {
          idBase: t.idBase,
          nameEn: `${t.en}`,
          nameFi: t.fi,
          latinBase: t.latin,
          latinGender: 'n',
          region: 'Lower Limb / Alaraaja (Foot / Jalkaterä)',
          category: 'lower_limb',
          anchorPos: getFootAnchor(side, t.dx, t.dy, t.dz),
          summary: t.summary,
          function: 'Maintains longitudinal and transverse pedal arches and absorbs impact during gait.',
          classification: 'Short bone (Os breve)',
          articulations: 'Adjacent tarsals and proximal metatarsals',
          clinicalNotes: t.clinical,
        })
      );
    });

    // 5 Metatarsals per foot (medial -0.024 to lateral +0.028)
    const mtX = [-0.024, -0.010, 0.004, 0.016, 0.028];
    TOE_NAMES.forEach((t, i) => {
      specs.push(
        makeBilateralSpec(side, {
          idBase: `metatarsal_${t.num}`,
          nameEn: `Metatarsal ${t.roman} (${t.en.split(' ')[0]})`,
          nameFi: `${t.num}. jalkapöydänluu`,
          latinBase: `Os metatarsi ${t.roman}`,
          latinGender: 'n',
          region: 'Lower Limb / Alaraaja (Foot / Jalkaterä)',
          category: 'lower_limb',
          anchorPos: getFootAnchor(side, mtX[i], -0.014, 0.068 - i * 0.003),
          summary: `Long forefoot bone ${t.roman} forming the ball of the foot and longitudinal arch.`,
          function: 'Distributes push-off ground reaction forces during walking and running.',
          classification: 'Long (miniature) bone',
          articulations: 'Distal tarsals (TMT joint) and Proximal phalanx (MTP joint)',
          clinicalNotes:
            t.num === 5
              ? 'Jones fracture (proximal diaphysis) vs. dancer/pseudo-Jones styloid avulsion at 5th metatarsal base.'
              : t.num === 2
              ? '"March fracture" (stress fracture of 2nd metatarsal neck).'
              : '1st MTP joint is the classic site of gout (podagra) and hallux valgus (bunion).',
        })
      );
    });

    // 14 Foot Phalanges per foot (Great toe: Proximal & Distal; Toes II-V: Proximal, Middle, Distal)
    TOE_NAMES.forEach((t, i) => {
      const x = mtX[i];
      const proxZ = 0.112 - i * 0.005;
      specs.push(
        makeBilateralSpec(side, {
          idBase: `foot_proximal_phalanx_${t.num}`,
          nameEn: `Proximal Phalanx of ${t.en}`,
          nameFi: `${t.fi} tyvijäsen`,
          latinBase: `Phalanx proximalis ${t.latin}`,
          latinGender: 'f',
          region: 'Lower Limb / Alaraaja (Foot / Jalkaterä)',
          category: 'lower_limb',
          anchorPos: getFootAnchor(side, x, -0.022, proxZ),
          summary: `Proximal toe bone of ${t.en.toLowerCase()} articulating at the MTP joint.`,
          function: 'Stabilizes toe-off push phase and balance during standing.',
          classification: 'Long (miniature) bone',
          articulations: `Metatarsal ${t.roman} (MTP) and ${t.num === 1 ? 'Distal phalanx (IP)' : 'Middle phalanx (PIP)'}`,
          clinicalNotes: 'Hyperextension injury of 1st MTP joint ("turf toe"); claw/hammer toe deformities.',
        })
      );

      if (t.num !== 1) {
        specs.push(
          makeBilateralSpec(side, {
            idBase: `foot_middle_phalanx_${t.num}`,
            nameEn: `Middle Phalanx of ${t.en}`,
            nameFi: `${t.fi} keskijäsen`,
            latinBase: `Phalanx media ${t.latin}`,
            latinGender: 'f',
            region: 'Lower Limb / Alaraaja (Foot / Jalkaterä)',
            category: 'lower_limb',
            anchorPos: getFootAnchor(side, x, -0.024, proxZ + 0.018),
            summary: `Short middle phalanx of ${t.en.toLowerCase()}.`,
            function: 'Links proximal and distal toe phalanges for ground conformity.',
            classification: 'Long (miniature) bone',
            articulations: 'Proximal and Distal phalanges',
            clinicalNotes: 'Frequently stubbed or involved in hammertoe contractures.',
          })
        );
      }

      specs.push(
        makeBilateralSpec(side, {
          idBase: `foot_distal_phalanx_${t.num}`,
          nameEn: `Distal Phalanx of ${t.en}`,
          nameFi: `${t.fi} kärkijäsen`,
          latinBase: `Phalanx distalis ${t.latin}`,
          latinGender: 'f',
          region: 'Lower Limb / Alaraaja (Foot / Jalkaterä)',
          category: 'lower_limb',
          anchorPos: getFootAnchor(side, x, -0.025, t.num === 1 ? proxZ + 0.025 : proxZ + 0.032),
          summary: `Terminal toe bone of ${t.en.toLowerCase()} underlying the toenail.`,
          function: 'Provides terminal toe grip and proprioceptive balance feedback.',
          classification: 'Long (miniature) bone',
          articulations: t.num === 1 ? 'Proximal phalanx of hallux' : 'Middle phalanx (DIP joint)',
          clinicalNotes: 'Common site of stubbing tuft fractures and subungual hematoma.',
        })
      );
    });
  }

  return specs;
}

export const BONE_SPECS_206: BoneSpec[] = buildAll206BoneSpecs();

function translateBoneClassificationFi(classification: string): string {
  const c = classification.toLowerCase();
  if (c.includes('sesamoid')) return 'Jänneluu (seesamluu, os sesamoideum)';
  if (c.includes('ossicle')) return 'Kuuloluu (epäsäännöllinen välikorvan luu)';
  if (c.includes('miniature')) return 'Lyhyt putkiluu (kämmenen / jalkaterän luu)';
  if (c.includes('long')) return 'Pitkä putkiluu (os longum)';
  if (c.includes('short')) return 'Lyhyt luu (os breve)';
  if (c.includes('flat') && c.includes('pneumatic')) return 'Litteä / ilmapitoinen luu (os planum et pneumaticum)';
  if (c.includes('pneumatic')) return 'Epäsäännöllinen ilmapitoinen luu (os pneumaticum)';
  if (c.includes('flat') && c.includes('irregular')) return 'Litteä ja epäsäännöllinen luu';
  if (c.includes('flat')) return 'Litteä luu (os planum)';
  return 'Epäsäännöllinen luu (os irregulare)';
}

function getBoneStem(id: string): string {
  return id.replace(/_(r|l)$/, '');
}

const SPECIFIC_BONE_FI: Record<
  string,
  { summaryFi: string; functionFi: string; clinicalNotesFi: string; articulationsFi?: string }
> = {
  frontal_bone: {
    summaryFi: 'Pariton litteä kallon etuosan luu, joka muodostaa otsan, silmäkuoppien yläreunat ja etummaisen kallokuopan pohjan.',
    functionFi: 'Suojaa aivojen otsalohkoja ja sisältää ilmapitoiset otsaontelot.',
    clinicalNotesFi: 'Otsaontelotulehdus (sinuiitti) aiheuttaa koputusarkuutta otsalla; supraorbitaalihermo kulkee silmäkuopan yläreunan lovesta.',
    articulationsFi: 'Päälakiluut (kietomasauma), kitaluu, seulaluu, nenäluut, yläleukaluut ja poskiluut',
  },
  parietal_bone: {
    summaryFi: 'Parillinen kaareva kallon katon ja sivuseinän luu, joka yhtyy keskiviivassa nuolisaumalla.',
    functionFi: 'Suojaa aivojen päälakilohkoja ja aivokalvovaltimoita.',
    clinicalNotesFi: 'Pterionin alueen murtuma voi katkaista keskimmäisen aivokalvovaltimon aiheuttaen epiduraalihematooman.',
    articulationsFi: 'Vastakkainen päälakiluu, otsaluu, takaraivoluu, ohimoluu ja kitaluu',
  },
  temporal_bone: {
    summaryFi: 'Monimuotoinen kallon sivupohjan luu, jonka kallio-osa suojaa väli- ja sisäkorvaa.',
    functionFi: 'Suojaa ohimolohkoa sekä kuulo- ja tasapainoelimiä ja muodostaa leukanivelen nivelkuopan.',
    clinicalNotesFi: 'Kartiolisäkkeen mustelma (Battlen merkki) viittaa kallonpohjan murtumaan; välikorvatulehdus voi levitä kartiolisäkkeeseen.',
    articulationsFi: 'Päälakiluu, takaraivoluu, kitaluu, poskiluu ja alaleukaluu (leukanivel)',
  },
  occipital_bone: {
    summaryFi: 'Kallon takaosan ja takapohjan muodostava luu, jonka läpi niska-aukko (foramen magnum) kulkee.',
    functionFi: 'Suojaa takaraivolohkoja ja pikkuaivoja sekä niveltyy kannattajanikamaan (C1).',
    clinicalNotesFi: 'Aivorungon herniaatio niska-aukon kautta on hengenvaarallinen; niskakyhmymurtumat vaarantavat yläniskan vakauden.',
    articulationsFi: 'Päälakiluut, ohimoluut, kitaluu ja kannattajanikama (C1)',
  },
  sphenoid_bone: {
    summaryFi: 'Perhosenmuotoinen kallonpohjan avainluu, joka niveltyy lähes kaikkiin muihin kallon luihin.',
    functionFi: 'Muodostaa turkinsatulan (sella turcica) aivolisäkkeelle ja lävistysaukot aivohermoille II–VI.',
    clinicalNotesFi: 'Aivolisäkekasvaimet laajentavat turkinsatulaa ja painavat näköhermoristiä (bitemporaalinen hemianopsia).',
    articulationsFi: 'Otsaluu, päälakiluut, ohimoluut, takaraivoluu, seulaluu ja kasvojen luut',
  },
  ethmoid_bone: {
    summaryFi: 'Hento huokoinen keskiviivaluu etummaisen kallokuopan ja nenäontelon välissä.',
    functionFi: 'Lävistyslevyn kautta kulkevat hajuhermot (CN I); muodostaa nenän ylä- ja keskikuorikot.',
    clinicalNotesFi: 'Seulalevyn murtuma aiheuttaa aivo-selkäydinnesteen vuotoa nenästä ja hajuaistin menetyksen.',
    articulationsFi: 'Otsaluu, kitaluu, nenäluut, yläleukaluut, kyynelluut ja vannasluu',
  },
  nasal_bone: {
    summaryFi: 'Pieni parillinen luu, joka muodostaa nenänselän luisen yläosan.',
    functionFi: 'Tukee nenän selkää ja ulkonemaa.',
    clinicalNotesFi: 'Yleisimmin murtuva kasvojen luu eteenpäin työntyvän sijaintinsa vuoksi.',
  },
  maxilla: {
    summaryFi: 'Parillinen yläleukaluu, joka muodostaa kovan suulaen, silmäkuopan pohjan ja ylähammaskaaren.',
    functionFi: 'Kiinnittää ylähampaat, välittää infraorbitaalihermon ja ympäröi poskiontelon.',
    clinicalNotesFi: 'Le Fort I–III -murtumat kuvaavat keskikasvojen murtumalinjaa; poskiontelotulehdus voi säteillä ylähampaisiin.',
  },
  lacrimal_bone: {
    summaryFi: 'Kasvojen pienin ja haurain parillinen luu silmäkuopan sisäseinämässä.',
    functionFi: 'Muodostaa kyynelpussikuopan kyynelnesteen johtamiseksi nenäonteloon.',
    clinicalNotesFi: 'Kyyneltietukos ja silmäkuopan sisäseinämän murtumat voivat vaurioittaa tätä aluetta.',
  },
  zygomatic_bone: {
    summaryFi: 'Korostunut poskiluu, joka muodostaa poskipään ja silmäkuopan ulko-alareunan.',
    functionFi: 'Muotoilee keskikasvojen leveyden, suojaa silmää ja toimii puremalihaksen kiinnityskohtana.',
    clinicalNotesFi: 'Poskiluumurtuma (tripod-murtuma) voi aiheuttaa posken painumista ja kaksoiskuvia.',
  },
  palatine_bone: {
    summaryFi: 'L-muotoinen parillinen luu kovan suulaen takakolmanneksessa ja nenäontelon sivuseinämässä.',
    functionFi: 'Erottaa suu- ja nenäontelon sekä välittää suulaen hermoja ja verisuonia.',
    clinicalNotesFi: 'Suulakihalkio syntyy, kun suulakilevyt eivät sulaudu yhteen sikiökaudella.',
  },
  inferior_nasal_concha: {
    summaryFi: 'Itsenäinen kierukkamainen luu nenäontelon alaosan sivuseinämässä.',
    functionFi: 'Laajentaa limakalvopinta-alaa lämmittäen, kosteuttaen ja suodattaen sisäänhengitysilmaa.',
    clinicalNotesFi: 'Alakuorikon turvotus on yleinen kroonisen nenän tukkoisuuden syy.',
  },
  vomer: {
    summaryFi: 'Ohut auranmuotoinen pariton luu nenän väliseinän taka-alaosassa.',
    functionFi: 'Jakaa nenäontelon oikeaan ja vasempaan puoliskoon.',
    clinicalNotesFi: 'Nenän väliseinän vinous (septumdeviaatio) voi ahtauttaa nenähengitystä.',
  },
  mandible: {
    summaryFi: 'Kasvojen suurin, vahvin ja ainoa liikkuva luu, joka muodostaa alaleuan.',
    functionFi: 'Kantaa alahampaat ja mahdollistaa purennan ja puheen leukanivelen avulla.',
    clinicalNotesFi: 'Rengasmaisen muotonsa vuoksi murtuu usein kahdesta kohdasta samanaikaisesti.',
    articulationsFi: 'Ohimoluut molemmin puolin (leukanivel, TMJ)',
  },
  malleus: {
    summaryFi: 'Uloin välikorvan kolmesta kuuloluusta; kiinnittyy suoraan tärykalvon sisäpintaan.',
    functionFi: 'Vastaanottaa tärykalvon värähtelyt ja välittää ne alasimeen.',
    clinicalNotesFi: 'Tärykalvon jännittäjälihas kiinnittyy vasaran varteen vaimentaen kovia ääniä.',
  },
  incus: {
    summaryFi: 'Keskimmäinen alasimenmuotoinen kuuloluu vasaran ja jalustimen välissä.',
    functionFi: 'Toimii mekaanisena vipuvartena vahvistaen äänipainetta sisäkorvaan.',
    clinicalNotesFi: 'Alasimen pitkä haara on altis luun kuoliolle kroonisessa välikorvatulehduksessa.',
  },
  stapes: {
    summaryFi: 'Ihmiskehon pienin ja kevyin luu (~3 mm), muistuttaa jalustinta.',
    functionFi: 'Välittää äänivärähtelyn sisäkorvan soikeaan ikkunaan ja simpukan nesteeseen.',
    clinicalNotesFi: 'Otoskleroosi jäykistää jalustimen levyn aiheuttaen etenevää johtumiskuulovikaa.',
  },
  hyoid_bone: {
    summaryFi: 'U-muotoinen keskiviivaluu kaulan yläosassa — kehon ainoa luu, joka ei nivelly suoraan mihinkään toiseen luuhun.',
    functionFi: 'Ripustaa kurkunpään ja toimii kielen sekä nielemislihasten liikkuvana tukipisteenä.',
    clinicalNotesFi: 'Kieliluun murtuma on merkittävä oikeuslääketieteellinen merkki kuristamisesta tai voimakkaasta kaulavammasta.',
    articulationsFi: 'Ei suoraa luuliitosta; ripustettu lihasten ja sidekudosten varaan',
  },
  sacrum: {
    summaryFi: 'Kolmiomainen viidestä yhteen kasvaneesta ristinikamasta (S1–S5) muodostunut luu lantiorenkaan takaosassa.',
    functionFi: 'Siirtää koko ylävartalon painon risti-suoliluunivelten (SI) kautta lantiorenkaaseen.',
    clinicalNotesFi: 'Risti-suoliluunivelen tulehdus (sakroiliitti) on tyypillinen selkärankareumalle.',
  },
  coccyx: {
    summaryFi: 'Selkärangan alin kolmiomainen pääteosa, joka koostuu 3–5 yhteen kasvaneesta häntänikamasta.',
    functionFi: 'Toimii lantionpohjan lihasten ja nivelsiteiden kiinnityskohtana.',
    clinicalNotesFi: 'Kaatuminen takapuolelle voi aiheuttaa häntäluun ruhjeen tai kivuliaan koksyodynian.',
  },
  sternum: {
    summaryFi: 'Tikarimainen litteä luu eturinnan keskiviivassa (kahva, runko ja miekkalisäke).',
    functionFi: 'Suojaa sydäntä ja suuria verisuonia, kiinnittää kylkiluurustot 1–7 ja sisältää punaista luuydintä.',
    clinicalNotesFi: 'Rintalastan halkaisu (sternotomia) avosydänleikkauksissa; elvytyspainelut kohdistetaan rintalastan alaosan keskelle.',
  },
  clavicle: {
    summaryFi: 'S-kirjaimen muotoinen vaakasuora tukiluu rintalastan ja olkalisäkkeen välissä.',
    functionFi: 'Pitää olkanivelen sivulla rintakehästä ja suojaa solisverisuonia sekä hartiapunosta.',
    clinicalNotesFi: 'Ihmiskehon yleisimmin murtuva luu, tyypillisesti keski- ja ulkokolmanneksen rajalta.',
  },
  scapula: {
    summaryFi: 'Kolmiomainen litteä luu rintakehän takapinnalla yhdistäen olkaluun ja solisluun.',
    functionFi: 'Muodostaa liikkuvan olkanivelkuopan ja kiinnityspinnan 17 olka- ja kiertäjäkalvosinlihakselle.',
    clinicalNotesFi: 'Pitkän rintahermon vaurio aiheuttaa ns. siirottavan lapaluun (scapula alata).',
  },
  humerus: {
    summaryFi: 'Yläraajan pisin putkiluu olkanivelen ja kyynärnivelen välissä.',
    functionFi: 'Toimii vipuvarrena olkavarren ja kyynärnivelen liikkeille.',
    clinicalNotesFi: 'Murtumakohta ennustaa hermovaurion: kirurginen kaula → kainalohermo, keskivarsi → värttinähermo, sisänivelnasta → kyynärhermo.',
  },
  radius: {
    summaryFi: 'Kyynärvarren ulompi (peukalonpuoleinen) putkiluu, joka levenee rannetta kohti.',
    functionFi: 'Kiertyy kyynärluun ympäri ja välittää ~80 % ranteen kuormituksesta.',
    clinicalNotesFi: 'Ojennetun käden päälle kaatuminen aiheuttaa tyypillisen Collesin rannemurtuman.',
  },
  ulna: {
    summaryFi: 'Kyynärvarren sisempi (pikkusormenpuoleinen) luu, jonka yläpäässä on koukkumainen kyynärlisäke.',
    functionFi: 'Muodostaa kyynärnivelen vakaan saranan ja akselin värttinäluun kierrolle.',
    clinicalNotesFi: 'Torjuntavammat voivat murtaa kyynärluun varren; Monteggian murtumassa yhdistyy värttinäluun pään sijoiltaanmeno.',
  },
  hip_bone: {
    summaryFi: 'Suuri parillinen lantioluu, joka on muodostunut suoli-, istuin- ja häpyluun sulautuessa yhteen lonkkamaljassa.',
    functionFi: 'Siirtää vartalon kuormituksen selkärangasta alaraajaan ja suojaa lantion elimiä.',
    clinicalNotesFi: 'Suoliluun harju toimii maamerkkinä L4-tasolle (lumbaalipunktio) ja luuydinnäytteille.',
  },
  femur: {
    summaryFi: 'Ihmiskehon pisin, painavin ja vahvin luu lonkka- ja polvinivelen välissä.',
    functionFi: 'Kannattelee koko ylävartalon painoa ja välittää reisi- ja pakaralihasten voiman liikkumiseen.',
    clinicalNotesFi: 'Reisiluun kaulan sisäkapselinen murtuma vaarantaa reisiluun pään verenkierron (avaskulaarinen nekroosi).',
  },
  patella: {
    summaryFi: 'Kehon suurin jänneluu (seesamluu) nelipäisen reisilihaksen jänteen sisällä polven edessä.',
    functionFi: 'Lisää reisilihaksen vipuvarren tehoa ~30 % ja suojaa polvinivelen etuosaa.',
    clinicalNotesFi: 'Polvilumpion sijoiltaanmeno tapahtuu tyypillisesti ulospäin (lateraalisesti).',
  },
  tibia: {
    summaryFi: 'Säären paksu sisempi painoa kantava putkiluu (kehon toiseksi pisin luu).',
    functionFi: 'Siirtää 85–90 % säären aksiaalisesta kuormituksesta polvesta nilkan telaluuhun.',
    clinicalNotesFi: 'Yleisin murtuva pitkä luu; etusisäpinta on suoraan ihon alla ja altis avomurtumille sekä aitiopaineoireyhtymälle.',
  },
  fibula: {
    summaryFi: 'Ohut säären ulompi luu, joka ei kanna pääasiallista pystypainoa mutta vakauttaa nilkkahaarukkaa.',
    functionFi: 'Muodostaa ulkokehräsen (malleolus lateralis) ja tarjoaa kiinnityspinnan säären lihaksille.',
    clinicalNotesFi: 'Pohjeluun kaulan murtuma voi vaurioittaa yhteistä pohjehermoa aiheuttaen riippujalan.',
  },
  calcaneus: {
    summaryFi: 'Suurin ja vahvin nilkkaluu, joka muodostaa kantapään ja akillesjänteen kiinnityskohdan.',
    functionFi: 'Ottaa vastaan askelluksen kantaiskun ja välittää pohjelihasten ponnistusvoiman.',
    clinicalNotesFi: 'Korkealta putoaminen jaloilleen voi aiheuttaa kantaluun pirstalemurtuman.',
  },
  talus: {
    summaryFi: 'Nilkkanivelen avainluu sääri- ja pohjeluun haarukan välissä.',
    functionFi: 'Välittää koko kehon painon säärestä jalkaterän holvirakenteisiin.',
    clinicalNotesFi: 'Telaluulla ei ole lihaskiinnityksiä, joten sen kaulamurtumissa on verenkiertohäiriön riski.',
  },
  scaphoid: {
    summaryFi: 'Venemäinen ranneluu ranteen peukalonpuoleisessa proksimaalirivissä (nuuskakuopan pohja).',
    functionFi: 'Välittää kuormitusta kämmenestä värttinäluuhun.',
    clinicalNotesFi: 'Yleisimmin murtuva ranneluu; heikko verenkierto altistaa luutumishäiriölle ja nekroosille.',
  },
  lunate: {
    summaryFi: 'Puolikuunmuotoinen keskiranneluu proksimaalirivissä.',
    functionFi: 'Niveltyy suoraan värttinäluun nivelpintaan rannekanavan kohdalla.',
    clinicalNotesFi: 'Yleisimmin sijoiltaan menevä ranneluu; voi painaa keskihermoa rannekanavassa.',
  },
};

function buildFinnishBoneCopy(b: BoneSpec): {
  summaryFi: string;
  functionFi: string;
  clinicalNotesFi: string;
  detailsFi: {
    classification: string;
    articulations: string;
    landmarks?: string;
    bloodSupply?: string;
  };
} {
  const stem = getBoneStem(b.id);
  const specific = SPECIFIC_BONE_FI[stem];

  let summaryFi = specific?.summaryFi ?? '';
  let functionFi = specific?.functionFi ?? '';
  let clinicalNotesFi = specific?.clinicalNotesFi ?? '';
  let articulationsFi = specific?.articulationsFi ?? b.articulations;

  if (!specific) {
    if (b.id.startsWith('vertebra_c')) {
      const n = b.id.replace('vertebra_c', '');
      summaryFi =
        n === '1'
          ? 'Rengasmainen ensimmäinen kaulanikama (kannattajanikama, atlas), jolta puuttuu nikamansolmu ja okahaarake.'
          : n === '2'
          ? 'Toinen kaulanikama (kiertäjänikama, axis), jonka ylöspäin suuntautuva hammaslisäke (dens) mahdollistaa pään kiertoliikkeen.'
          : `Kaularangan nikama C${n}, jonka poikkihaarakkeiden aukoista kulkevat nikamavaltimot aivoihin.`;
      functionFi =
        n === '1'
          ? 'Kannattelee kalloa ja mahdollistaa pään nyökkäysliikkeen.'
          : n === '2'
          ? 'Toimii pään kiertoliikkeen ("ei"-liike) akselina.'
          : 'Tukee päätä, mahdollistaa kaulan laajan liikkuvuuden ja suojaa kaulaydintä.';
      clinicalNotesFi =
        n === '1'
          ? 'Jeffersonin murtuma syntyy päälakeen kohdistuvasta aksiaalisesta iskusta.'
          : n === '2'
          ? 'Hammaslisäkkeen (dens) murtumat ja ns. hirttäjän murtuma uhkaavat kaulaydintä.'
          : 'C5–C7 on yleisin kaularangan välilevytyrän ja hermojuurioireen alue.';
      articulationsFi = n === '1' ? 'Takaraivoluun kyhmyt ja kiertäjänikama (C2)' : 'Viereiset kaulanikamat';
    } else if (b.id.startsWith('vertebra_t')) {
      const n = b.id.replace('vertebra_t', '');
      summaryFi = `Rintanikama T${n}, jossa on nivelpinnat ${n}. kylkiluuparia varten.`;
      functionFi = `Kiinnittää ${n}. kylkiluuparin, ylläpitää rintarangan kaarta ja suojaa rintaontelon selkäydintä.`;
      clinicalNotesFi = 'Yleinen alue osteoporoottisille kompressiomurtumille.';
      articulationsFi = `Viereiset nikamat sekä ${n}. kylkiluupari`;
    } else if (b.id.startsWith('vertebra_l')) {
      const n = b.id.replace('vertebra_l', '');
      summaryFi = `Massiivinen lannenikama L${n}, joka on rakentunut kestämään suurta ylävartalon pystykuormitusta.`;
      functionFi = 'Kannattelee ylävartalon painoa ja suojaa selkäytimen alaosaa (L1–L2) sekä hevosenhäntähermostoa (L3–L5).';
      clinicalNotesFi =
        Number(n) >= 4
          ? 'L4–L5 ja L5–S1 aiheuttavat yli 90 % lannerangan välilevytyristä (iskias); L3–L4/L4–L5 on turvallinen lumbaalipunktioväli.'
          : 'Selkäydin päättyy aikuisella L1–L2-tasolle (conus medullaris).';
      articulationsFi = n === '5' ? 'L4 ylhäältä ja ristiluu alhaalta (L5–S1)' : 'Viereiset lannenikamat';
    } else if (b.id.startsWith('rib_')) {
      const match = b.id.match(/^rib_(\d+)_/);
      const num = Number(match?.[1] ?? 1);
      const kindFi =
        num <= 7
          ? 'Varsinainen kylkiluu (kiinnittyy suoraan rintalastaan oman ruston välityksellä).'
          : num <= 10
          ? 'Epävarsinainen kylkiluu (liittyy 7. kylkiluun rustokaareen).'
          : 'Kylkiluun vapaasti päättyvä osa (kelluva kylkiluu).';
      summaryFi = `${num}. kylkiluu kaareutuu T${num}-nikamasta rintakehän sivun kautta eteen. ${kindFi}`;
      functionFi = 'Suojaa sydäntä, keuhkoja ja ylävatsan elimiä sekä laajentaa rintakehää sisäänhengityksessä.';
      clinicalNotesFi =
        num <= 2
          ? '1.–2. kylkiluun murtumat viittaavat voimakkaaseen vammaenergiaan (solisvaltimon ja hartiapunoksen riski).'
          : num >= 9
          ? 'Alimmat vasemmat kylkiluut suojaavat pernaa ja oikeat maksaa.'
          : 'Kylkiluiden 4–8 murtumat ovat yleisimpiä ja voivat aiheuttaa ilmarinnan tai veririnnan.';
      articulationsFi = num >= 11 ? `Rintanikama T${num}` : `Rintanikama T${num} takana ja kylkiluurusto edessä`;
    } else if (b.category === 'upper_limb' && b.region.includes('Wrist')) {
      summaryFi = `${b.finnishName} on yksi ranteen kahdeksasta pienestä ranneluusta proksimaali- tai distaalirivissä.`;
      functionFi = 'Mahdollistaa ranteen monisuuntaisen liukumisen ja muodostaa rannekanavan luisen holvin.';
      clinicalNotesFi = 'Ranteen vammoissa ranneluiden murtumat ja sijoiltaanmenot vaativat tarkkaa kuvantamista.';
      articulationsFi = 'Viereiset ranneluut sekä kyynärvarren/kämmenen luut';
    } else if (b.id.startsWith('metacarpal_')) {
      summaryFi = `${b.finnishName} muodostaa kämmenen luisen rungon ranneluiden ja sormien tyvijäsenten välille.`;
      functionFi = 'Antaa kämmenelle kaaren ja muodostaa rystyset (MCP-nivelet).';
      clinicalNotesFi = b.id.includes('_5_')
        ? '5. kämmenluun kaulamurtuma ("nyrkkeilijän murtuma") on yleinen iskusta.'
        : 'Kämmenluiden murtumissa on tärkeää estää sormien kiertovirheasento.';
      articulationsFi = 'Ranneluut (CMC-nivel) ja sormen tyvijäsen (MCP-nivel)';
    } else if (b.id.startsWith('hand_')) {
      summaryFi = `${b.finnishName} on sormen pieni putkiluu, joka mahdollistaa tarkan tarttumisen ja hienomotoriikan.`;
      functionFi = 'Toimii sormien koukistaja- ja ojentajajänteiden vipuvartena.';
      clinicalNotesFi = 'Sormimurtumat ja jännekiinnitysten irtoamiset (esim. vasarasormi) ovat yleisiä käsivammoja.';
      articulationsFi = 'Viereiset sormen nivelet (MCP / PIP / DIP)';
    } else if (b.category === 'lower_limb' && b.region.includes('Foot') && !b.id.startsWith('metatarsal_') && !b.id.startsWith('foot_')) {
      summaryFi = `${b.finnishName} on yksi jalkaterän seitsemästä nilkkaluusta.`;
      functionFi = 'Ylläpitää jalkaterän pitkittäis- ja poikittaisholveja sekä vaimentaa askelluksen iskuja.';
      clinicalNotesFi = 'Keskijalkaterän (Lisfrancin nivelen) vammat vaativat huolellista diagnostiikkaa holvin romahtamisen estämiseksi.';
      articulationsFi = 'Viereiset nilkkaluut ja jalkapöydänluut';
    } else if (b.id.startsWith('metatarsal_')) {
      summaryFi = `${b.finnishName} muodostaa jalkapöydän pitkittäisen sillan nilkkaluiden ja varpaiden välille.`;
      functionFi = 'Jakaa kehon painon päkiälle ponnistusvaiheessa.';
      clinicalNotesFi = b.id.includes('_5_')
        ? '5. jalkapöydänluun tyven murtuma (Jonesin murtuma / avulsiomurtuma) on yleinen urheiluvamma.'
        : b.id.includes('_2_')
        ? '2. jalkapöydänluu on tyypillisin rasitusmurtuman ("marssimurtuma") paikka.'
        : '1. MTP-nivel on kihdin (podagra) ja vaivaisenluun tyyppipaikka.';
      articulationsFi = 'Nilkkaluut (TMT-nivel) ja varpaan tyvijäsen (MTP-nivel)';
    } else {
      summaryFi = `${b.finnishName} on varpaan pieni putkiluu jalkaterän etuosassa.`;
      functionFi = 'Tukee varpaiden ponnistusta ja tasapainon hallintaa seistessä ja kävellessä.';
      clinicalNotesFi = 'Varpaiden kolhut, murtumat ja vasaravarvasvirheasennot ovat yleisiä.';
      articulationsFi = 'Viereiset varvasnivelet (MTP / PIP / DIP)';
    }
  }

  return {
    summaryFi,
    functionFi,
    clinicalNotesFi,
    detailsFi: {
      classification: translateBoneClassificationFi(b.classification),
      articulations: articulationsFi,
      landmarks: b.landmarks,
      bloodSupply: b.bloodSupply,
    },
  };
}

export const BONES_206_DATA: AnatomyStructure[] = BONE_SPECS_206.map((b) => {
  const fi = buildFinnishBoneCopy(b);
  return {
    id: b.id,
    meshName: b.meshName,
    name: b.name,
    finnishName: b.finnishName,
    latinName: b.latinName,
    system: 'skeletal',
    layerDepth: b.layerDepth ?? 3,
    region: b.region,
    anchor: b.anchor,
    accent: 'cyan',
    summary: b.summary,
    summaryFi: fi.summaryFi,
    function: b.function,
    functionFi: fi.functionFi,
    details: {
      classification: b.classification,
      articulations: b.articulations,
      landmarks: b.landmarks,
      bloodSupply: b.bloodSupply,
      subStructures: b.subStructures,
    },
    detailsFi: fi.detailsFi,
    clinicalNotes: b.clinicalNotes,
    clinicalNotesFi: fi.clinicalNotesFi,
  };
});

export const SHELL_BONE_IDS = new Set(
  BONE_SPECS_206.filter((b) => b.isShellBone).map((b) => b.id)
);
