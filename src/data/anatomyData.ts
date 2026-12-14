import { BONES_206_DATA, BONE_SPECS_206 } from './bones206';
import { MUSCLES_600_DATA, TOTAL_MUSCLES_COUNT } from './muscles600';

export type AnatomySystem =
  | 'skeletal'
  | 'muscular'
  | 'cardiovascular'
  | 'nervous'
  | 'respiratory'
  | 'digestive'
  | 'urinary'
  | 'lymphatic';

export interface AnatomyStructure {
  id: string;
  meshName: string;
  name: string;
  finnishName: string;
  latinName: string;
  system: AnatomySystem;
  layerDepth: 1 | 2 | 3 | 4; // 1 = superficial, 4 = deepest
  region: string;
  anchor: [number, number, number];
  accent: 'cyan' | 'amber';
  summary: string;
  summaryFi?: string;
  function: string;
  functionFi?: string;
  details: {
    origin?: string;
    insertion?: string;
    action?: string;
    innervation?: string;
    bloodSupply?: string;
    articulations?: string;
    landmarks?: string;
    classification?: string;
    location?: string;
    subStructures?: string[];
  };
  detailsFi?: {
    origin?: string;
    insertion?: string;
    action?: string;
    innervation?: string;
    bloodSupply?: string;
    articulations?: string;
    landmarks?: string;
    classification?: string;
    location?: string;
  };
  clinicalNotes: string;
  clinicalNotesFi?: string;
}

export interface SystemMeta {
  id: AnatomySystem;
  labelEn: string;
  labelFi: string;
  color: string;
  badgeClass: string;
}

export const ANATOMY_SYSTEMS: SystemMeta[] = [
  {
    id: 'skeletal',
    labelFi: 'Luusto',
    labelEn: 'Skeletal',
    color: '#e2d9c8',
    badgeClass: 'text-amber-200 border-amber-300/30 bg-amber-500/10',
  },
  {
    id: 'muscular',
    labelFi: 'Lihaksisto',
    labelEn: 'Muscular',
    color: '#c95b53',
    badgeClass: 'text-rose-200 border-rose-400/30 bg-rose-500/10',
  },
  {
    id: 'cardiovascular',
    labelFi: 'Verenkierto',
    labelEn: 'Cardiovascular',
    color: '#ef4444',
    badgeClass: 'text-red-200 border-red-400/30 bg-red-500/10',
  },
  {
    id: 'nervous',
    labelFi: 'Hermosto',
    labelEn: 'Nervous',
    color: '#facc15',
    badgeClass: 'text-yellow-200 border-yellow-400/30 bg-yellow-500/10',
  },
  {
    id: 'respiratory',
    labelFi: 'Hengityselimet',
    labelEn: 'Respiratory',
    color: '#f497a9',
    badgeClass: 'text-pink-200 border-pink-400/30 bg-pink-500/10',
  },
  {
    id: 'digestive',
    labelFi: 'Ruoansulatus',
    labelEn: 'Digestive',
    color: '#d97742',
    badgeClass: 'text-orange-200 border-orange-400/30 bg-orange-500/10',
  },
  {
    id: 'urinary',
    labelFi: 'Virtsatiet',
    labelEn: 'Urinary',
    color: '#c26d5a',
    badgeClass: 'text-amber-100 border-amber-400/30 bg-amber-500/10',
  },
  {
    id: 'lymphatic',
    labelFi: 'Imusuonisto',
    labelEn: 'Lymphatic',
    color: '#4ade80',
    badgeClass: 'text-emerald-200 border-emerald-400/30 bg-emerald-500/10',
  },
];

export const ANATOMY_DATA: AnatomyStructure[] = [
  // ==================== NERVOUS ====================
  {
    id: 'brain',
    meshName: 'brain',
    name: 'Brain',
    finnishName: 'Aivot',
    latinName: 'Encephalon',
    system: 'nervous',
    layerDepth: 4,
    region: 'Head & Neck / Pää ja kaula',
    anchor: [0.0, 1.61, 0.04],
    accent: 'cyan',
    summary:
      'Central command organ of the nervous system housed within the cranial vault, integrating sensory input, cognition, motor control, and autonomic homeostasis.',
    summaryFi:
      'Kallo-ontelossa sijaitseva keskushermoston komentokeskus, joka yhdistää aistitiedon, ajattelun, tahdonalaisen motoriikan ja autonomisen säätelyn.',
    function:
      'Executes higher cognitive processing, voluntary motor planning, sensory perception, memory consolidation, and vital autonomic regulation (respiration, heart rate, blood pressure).',
    functionFi:
      'Vastaa korkeammista kognitiivisista toiminnoista, liikkeiden suunnittelusta, aistihavainnoista, muistista sekä hengityksen ja verenkierron autonomisesta säätelystä.',
    details: {
      location: 'Cranial cavity (Cavitas cranii), enveloped by dura, arachnoid, and pia mater',
      bloodSupply: 'Internal carotid arteries & vertebral arteries via Circle of Willis (Circulus arteriosus cerebri)',
      innervation: 'Origin of Cranial Nerves I–XII (Aivohermot I–XII)',
      subStructures: [
        'Cortex cerebri (Cerebral cortex)',
        'Corpus callosum',
        'Cerebellum (Pikkuaivot)',
        'Brainstem / Aivorunko (Midbrain, Pons, Medulla)',
        'Basal ganglia & Thalamus',
      ],
    },
    detailsFi: {
      location: 'Kallo-ontelo (cavitas cranii) kovakalvon, lukinkalvon ja pehmytkalvon suojaamana',
      bloodSupply: 'Sisemmät kaulavaltimot ja nikamavaltimot Willisin valtimokehän kautta',
      innervation: 'Aivohermojen I–XII lähtöalue',
    },
    clinicalNotes:
      'Ischemic stroke (aivoinfarkti), intracranial hemorrhage, hydrocephalus (ventricle dilation), and neurodegenerative disorders such as Alzheimer and Parkinson disease.',
    clinicalNotesFi:
      'Iskeeminen aivoinfarkti, aivoverenvuoto, hydrokefalia (aivokammioiden laajeneminen) sekä Alzheimerin ja Parkinsonin taudit.',
  },
  {
    id: 'spinal_cord',
    meshName: 'spinal_cord',
    name: 'Spinal Cord',
    finnishName: 'Selkäydin',
    latinName: 'Medulla spinalis',
    system: 'nervous',
    layerDepth: 4,
    region: 'Trunk / Vartalo',
    anchor: [0.0, 0.56, -0.12],
    accent: 'cyan',
    summary:
      'Cylindrical extension of the central nervous system running from the foramen magnum to L1–L2 (conus medullaris), transmitting ascending sensory and descending motor tracts.',
    summaryFi:
      'Selkärankakanavassa niska-aukosta L1–L2-tasolle kulkeva keskushermoston osa, joka välittää nousevia tunto- ja laskevia liikeratoja.',
    function:
      'Conducts bidirectional neural signals between brain and periphery and coordinates spinal reflex arcs independently.',
    functionFi:
      'Johtaa hermoimpulsseja aivojen ja ääreishermoston välillä sekä ohjaa selkäydinheijasteita.',
    details: {
      location: 'Vertebral canal (Canalis vertebralis), terminating as conus medullaris at L1–L2',
      bloodSupply: 'Anterior spinal artery, paired posterior spinal arteries, and radicular arteries (including artery of Adamkiewicz)',
      subStructures: [
        'Cervical & Lumbar enlargements',
        'Dorsal & Ventral horns (gray matter)',
        'Corticospinal & Spinothalamic tracts',
        'Cauda equina & Filum terminale',
      ],
    },
    detailsFi: {
      location: 'Selkärankakanava (canalis vertebralis), päättyy aikuisella L1–L2-tasolle (conus medullaris)',
      bloodSupply: 'Etummainen ja takimmaiset selkäydinvaltimot sekä radikulaariset haarat',
    },
    clinicalNotes:
      'Spinal cord compression, Brown-Séquard hemisection syndrome, lumbar puncture safety zone (L3–L4 / L4–L5 below conus medullaris), and cauda equina syndrome.',
    clinicalNotesFi:
      'Selkäydinkompressio, Brown-Séquardin oireyhtymä, lumbaalipunktion turva-alue (L3–L4 / L4–L5) ja cauda equina -oireyhtymä.',
  },
  {
    id: 'sciatic_nerve',
    meshName: 'sciatic_nerve',
    name: 'Sciatic Nerve',
    finnishName: 'Iskiashermo',
    latinName: 'Nervus ischiadicus',
    system: 'nervous',
    layerDepth: 2,
    region: 'Lower Limb / Alaraaja',
    anchor: [0.16, -0.45, -0.07],
    accent: 'cyan',
    summary:
      'Largest peripheral nerve in the human body, arising from the lumbosacral plexus (L4–S3) and descending through the posterior thigh.',
    summaryFi:
      'Ihmiskehon suurin ääreishermo, joka lähtee lanne-ristipunoksesta (L4–S3) ja kulkee takareittä pitkin alaspäin.',
    function:
      'Supplies motor innervation to the posterior thigh muscles and, via its tibial and common fibular divisions, all muscles of the leg and foot plus extensive cutaneous sensation.',
    functionFi:
      'Hermottaa takareiden lihakset sekä haarojensa (sääris- ja pohjehermo) kautta kaikki säären ja jalkaterän lihakset sekä laajan ihoalueen.',
    details: {
      location: 'Exits pelvis via greater sciatic foramen inferior to piriformis; bifurcates near popliteal fossa',
      innervation: 'L4–S3 nerve roots; splits into Tibial nerve & Common fibular (peroneal) nerve',
      bloodSupply: 'Arteria comitans nervi ischiadici (branch of inferior gluteal artery)',
      subStructures: ['Tibial division (N. tibialis)', 'Common fibular division (N. fibularis communis)'],
    },
    detailsFi: {
      location: 'Poistuu lantiosta päärynänmuotoisen lihaksen alta ja jakautuu polvitaipeessa',
      innervation: 'Hermojuuret L4–S3 (sääris- ja yhteinen pohjehermo)',
      bloodSupply: 'Alemman pakaravaltimon seuralaisvaltimo',
    },
    clinicalNotes:
      'Sciatica (iskias) caused by L4–S1 intervertebral disc herniation, piriformis syndrome, or improper gluteal intramuscular injection (avoid by targeting superolateral quadrant).',
    clinicalNotesFi:
      'Iskiasoire L4–S1-välilevytyrän tai piriformis-pinnetilan seurauksena; pakarapistos annetaan aina ylä-ulkoneljännekseen hermon suojaamiseksi.',
  },

  // ==================== CARDIOVASCULAR ====================
  {
    id: 'heart',
    meshName: 'heart',
    name: 'Heart',
    finnishName: 'Sydän',
    latinName: 'Cor',
    system: 'cardiovascular',
    layerDepth: 4,
    region: 'Thorax / Rintakehä',
    anchor: [0.06, 0.78, 0.09],
    accent: 'amber',
    summary:
      'Four-chambered muscular pump located in the middle mediastinum, propelling deoxygenated blood to the lungs and oxygenated blood throughout systemic circulation.',
    summaryFi:
      'Välikarsinassa sijaitseva nelilokeroinen lihaspumppu, joka pumppaa vähähappisen veren keuhkoihin ja hapekkaan veren kaikkialle elimistöön.',
    function:
      'Maintains continuous pulmonary and systemic perfusion (~5 L/min cardiac output at rest) through rhythmic electrical depolarization and mechanical systole/diastole.',
    functionFi:
      'Ylläpitää jatkuvaa keuhko- ja systeemiverenkiertoa (minuuttitilavuus levossa ~5 l/min) rytmisen sähköisen johtoradan ja supistussyklinsä avulla.',
    details: {
      location: 'Middle mediastinum, posterior to sternum, apex at left 5th intercostal space midclavicular line',
      bloodSupply: 'Left & Right Coronary Arteries (A. coronaria sinistra et dextra) arising from aortic sinuses',
      innervation: 'Cardiac plexus (sympathetic T1–T4 accelerates; parasympathetic vagus CN X slows SA/AV nodes)',
      subStructures: [
        'Atrium dextrum & Atrium sinistrum',
        'Ventriculus dexter & Ventriculus sinister',
        'Valva aortae, mitralis, tricuspidalis, pulmonalis',
        'SA node, AV node, Bundle of His & Purkinje fibers',
      ],
    },
    detailsFi: {
      location: 'Keskivälikarsina rintalastan takana; sydämen kärki vasemmassa 5. kylkiluuvälissä',
      bloodSupply: 'Vasen ja oikea sepelvaltimo (a. coronaria sinistra et dextra)',
      innervation: 'Sydänpunos (sympaattinen kiihdyttää, kiertäjähermo CN X hidastaa)',
    },
    clinicalNotes:
      'Coronary artery disease & myocardial infarction (sepelvaltimotauti / sydäninfarkti), valvular stenosis/regurgitation (läppävika), atrial fibrillation, and heart failure.',
    clinicalNotesFi:
      'Sepelvaltimotauti ja sydäninfarkti, läppäviat (aorttastenoosi, mitraalivuoto), eteisvärinä ja sydämen vajaatoiminta.',
  },
  {
    id: 'aorta',
    meshName: 'aorta',
    name: 'Aorta',
    finnishName: 'Aortta',
    latinName: 'Aorta',
    system: 'cardiovascular',
    layerDepth: 4,
    region: 'Thorax & Abdomen / Rintakehä & Vatsa',
    anchor: [0.02, 0.56, -0.02],
    accent: 'amber',
    summary:
      'Primary elastic systemic artery originating from the left ventricle, arching superiorly before descending through the thorax and abdomen to bifurcate at L4.',
    summaryFi:
      'Vasemmasta kammiosta lähtevä elimistön suurin elastinen päävaltimo, joka kaareutuu ylöspäin ja haarautuu L4-nikaman tasolla lonkkavaltimoiksi.',
    function:
      'Distributes high-pressure oxygenated blood to the entire body and dampens systolic pressure pulses via its elastic Windkessel effect.',
    functionFi:
      'Jakaa hapekkaan veren koko elimistöön ja tasaa systolisia paineaaltoja kimmoisan seinämänsä avulla.',
    details: {
      location: 'Ascends from left ventricle, arches at T4 (sternal angle), pierces diaphragm at T12, bifurcates at L4',
      subStructures: [
        'Aorta ascendens',
        'Arcus aortae (brachiocephalic, L. common carotid, L. subclavian)',
        'Aorta thoracica & Aorta abdominalis',
        'Bifurcatio aortae (Common iliac arteries)',
      ],
    },
    detailsFi: {
      location: 'Nousee vasemmasta kammiosta, kaareutuu T4-tasolla, läpäisee pallean T12-tasolla ja jakautuu L4-tasolla',
    },
    clinicalNotes:
      'Abdominal aortic aneurysm (AAA), acute aortic dissection (Stanford A/B), and coarctation of the aorta.',
    clinicalNotesFi:
      'Vatsa-aortan aneurysma (pullistuma), akuutti aortan dissekaatio (repeämä seinämässä) ja aortan koarktaatio.',
  },
  {
    id: 'vena_cava',
    meshName: 'vena_cava',
    name: 'Vena Cava',
    finnishName: 'Onttolaskimo',
    latinName: 'Vena cava superior et inferior',
    system: 'cardiovascular',
    layerDepth: 4,
    region: 'Thorax & Abdomen / Rintakehä & Vatsa',
    anchor: [-0.06, 0.62, -0.02],
    accent: 'cyan',
    summary:
      'Paired great systemic veins returning deoxygenated blood from the upper and lower body directly into the right atrium.',
    summaryFi:
      'Ylä- ja alaonttolaskimo palauttavat vähähappisen laskimoveren ylä- ja alaruumiista suoraan sydämen oikeaan eteiseen.',
    function:
      'Completes venous return (preload) to the right heart; inferior vena cava traverses the caval opening of the diaphragm at T8.',
    functionFi:
      'Turvaa laskimopaluun (esikuorman) oikeaan sydämeen; alaonttolaskimo kulkee pallean läpi T8-tasolla.',
    details: {
      location: 'Right of midline; IVC ascends anterior to vertebral column to right of abdominal aorta',
      subStructures: [
        'Vena cava superior (drains brachiocephalic & azygos veins)',
        'Vena cava inferior (drains iliac, renal & hepatic veins)',
      ],
    },
    detailsFi: {
      location: 'Keskiviivan oikealla puolella selkärangan edessä',
    },
    clinicalNotes:
      'Superior vena cava (SVC) syndrome from mediastinal masses, IVC filter placement for recurrent deep vein thrombosis/PE, and supine hypotensive syndrome in late pregnancy.',
    clinicalNotesFi:
      'Yläonttolaskimo-oireyhtymä välikarsinan kasvaimissa, syvän laskimotukoksen seuranta ja raskaudenaikainen alaonttolaskimon puristus selinmakuulla.',
  },
  {
    id: 'femoral_artery',
    meshName: 'femoral_artery',
    name: 'Femoral Artery',
    finnishName: 'Reisivaltimo',
    latinName: 'Arteria femoralis',
    system: 'cardiovascular',
    layerDepth: 2,
    region: 'Lower Limb / Alaraaja',
    anchor: [0.16, -0.34, 0.07],
    accent: 'amber',
    summary:
      'Continuation of the external iliac artery beneath the inguinal ligament, serving as the main arterial supply to the lower extremity.',
    summaryFi:
      'Ulomman lonkkavaltimon jatko nivussiteen alapuolella; alaraajan pääasiallinen verisuoni.',
    function:
      'Perfuses anterior/medial thigh via profunda femoris and continues through the adductor hiatus as the popliteal artery.',
    functionFi:
      'Huolehtii reiden ja alaraajan verenkierrosta jatkuen polvitaivevaltimona.',
    details: {
      location: 'Femoral triangle (NAVEL lateral-to-medial: Nerve, Artery, Vein, Empty space, Lymphatics)',
      subStructures: ['Arteria profunda femoris', 'Medial & lateral circumflex femoral arteries', 'Adductor canal segment'],
    },
    detailsFi: {
      location: 'Nivuskolmio (ulkoa sisään: hermo, valtimo, laskimo, imusuonet)',
    },
    clinicalNotes:
      'Key access site for cardiac catheterization, angiography, arterial blood gas sampling, and palpating femoral pulse at the mid-inguinal point.',
    clinicalNotesFi:
      'Keskeinen punktio- ja katetrointipaikka sydän- ja verisuonitoimenpiteissä sekä nivuspulssin tunnustelussa.',
  },

  // ==================== RESPIRATORY ====================
  {
    id: 'lungs',
    meshName: 'lungs',
    name: 'Lungs',
    finnishName: 'Keuhkot',
    latinName: 'Pulmo',
    system: 'respiratory',
    layerDepth: 3,
    region: 'Thorax / Rintakehä',
    anchor: [-0.18, 0.80, 0.06],
    accent: 'cyan',
    summary:
      'Paired spongy respiratory organs occupying the pleural cavities; the right lung has three lobes and the left lung has two lobes plus the cardiac notch.',
    summaryFi:
      'Keuhkopussionteloissa sijaitsevat parilliset hengityselimet: oikeassa keuhkossa on kolme lohkoa ja vasemmassa kaksi lohkoa sekä sydänlovi.',
    function:
      'Facilitates alveolar-capillary gas exchange (O₂ uptake and CO₂ elimination) across ~70 m² of respiratory membrane.',
    functionFi:
      'Huolehtii hapen otosta ja hiilidioksidin poistosta keuhkorakkuloiden (~70 m² pinta-ala) ja hiussuonten välillä.',
    details: {
      location: 'Right & left pleural cavities (Cavitas pleuralis), extending from 1st rib apex to diaphragmatic dome',
      bloodSupply: 'Pulmonary arteries/veins (gas exchange) & Bronchial arteries (parenchymal nutrition)',
      innervation: 'Pulmonary plexus (parasympathetic bronchoconstriction; sympathetic bronchodilation)',
      subStructures: [
        'Right lung: Lobus superior, medius, inferior',
        'Left lung: Lobus superior, inferior & Lingula',
        'Bronchioles & Alveoli (Alveolit)',
        'Visceral & Parietal pleura',
      ],
    },
    detailsFi: {
      location: 'Oikea ja vasen keuhkopussiontelo 1. kylkiluusta palleaan',
      bloodSupply: 'Keuhkovaltimot/-laskimot (kaasujenvaihto) ja keuhkoputkivaltimot',
      innervation: 'Keuhkopunos (parasympaattinen supistaa keuhkoputkia, sympaattinen laajentaa)',
    },
    clinicalNotes:
      'Pneumonia (keuhkokuume), pneumothorax (ilmarinta), pulmonary embolism (keuhkoembolia), COPD, and pleural effusion.',
    clinicalNotesFi:
      'Keuhkokuume (pneumonia), ilmarinta (pneumothorax), keuhkoembolia, keuhkoahtaumatauti (COPD) ja pleuraneste.',
  },
  {
    id: 'trachea',
    meshName: 'trachea',
    name: 'Trachea & Bronchi',
    finnishName: 'Henkitorvi & Keuhkoputket',
    latinName: 'Trachea et Bronchi',
    system: 'respiratory',
    layerDepth: 4,
    region: 'Neck & Thorax / Kaula & Rintakehä',
    anchor: [0.0, 1.07, 0.03],
    accent: 'cyan',
    summary:
      'Fibrocartilaginous airway reinforced by 16–20 C-shaped hyaline cartilage rings extending from the larynx (C6) to the carina (T4–T5).',
    summaryFi:
      '16–20 C-muotoisen rustorenkaan tukema ilmatie kurkunpäästä (C6) keuhkoputkien haarautumiskohtaan (T4–T5).',
    function:
      'Conducts, warms, humidifies, and filters inspired air via mucociliary escalator before bifurcating into right and left main bronchi.',
    functionFi:
      'Johtaa, lämmittää, kosteuttaa ja puhdistaa sisäänhengitysilman värekarvaepiteelin avulla pääkeuhkoputkiin.',
    details: {
      location: 'Anterior to esophagus in neck and superior mediastinum; bifurcates at sternal angle (T4/T5)',
      bloodSupply: 'Inferior thyroid and bronchial arteries',
      subStructures: ['Cartilagines tracheales', 'Carina tracheae', 'Bronchus principalis dexter (wider, steeper) & sinister'],
    },
    detailsFi: {
      location: 'Ruokatorven edessä kaulalla ja ylävälikarsinassa; haarautuu rintalastakulman tasolla (T4/T5)',
      bloodSupply: 'Alempi kilpirauhasvaltimo ja keuhkoputkivaltimot',
    },
    clinicalNotes:
      'Aspirated foreign bodies preferentially enter the wider, more vertical right main bronchus; emergency airway access occurs at the cricothyroid membrane or tracheostomy.',
    clinicalNotesFi:
      'Vierasaineet kulkeutuvat herkemmin leveämpään ja pystympään oikeaan pääkeuhkoputkeen; hätäilmatie avataan koniotomialla tai trakeostomialla.',
  },
  {
    id: 'diaphragm',
    meshName: 'diaphragm',
    name: 'Diaphragm',
    finnishName: 'Pallea',
    latinName: 'Diaphragma',
    system: 'respiratory',
    layerDepth: 3,
    region: 'Thorax / Rintakehä',
    anchor: [0.0, 0.59, 0.04],
    accent: 'cyan',
    summary:
      'Dome-shaped musculotendinous partition separating the thoracic and abdominal cavities, acting as the chief muscle of inspiration.',
    summaryFi:
      'Kupolimainen lihas-jännelvy, joka erottaa rinta- ja vatsaontelon toisistaan ja toimii tärkeimpänä sisäänhengityslihaksena.',
    function:
      'Contraction flattens the dome, expanding vertical thoracic volume and creating negative intrathoracic pressure to draw air into the lungs.',
    functionFi:
      'Supistuessaan kupoli laskeutuu alaspäin suurentaen rintaontelon tilavuutta ja imien ilmaa keuhkoihin.',
    details: {
      origin: 'Xiphoid process, lower six costal cartilages (7–12), and lumbar vertebrae L1–L3 (crura)',
      insertion: 'Central tendon (Centrum tendineum)',
      innervation: 'Phrenic nerve (N. phrenicus, C3–C5 — "C3, 4, 5 keeps the diaphragm alive")',
      bloodSupply: 'Pericardiacophrenic, musculophrenic, and inferior phrenic arteries',
      subStructures: ['Caval hiatus (T8)', 'Esophageal hiatus (T10)', 'Aortic hiatus (T12)'],
    },
    detailsFi: {
      origin: 'Miekkalisäke, alimmat 6 kylkiluuta sekä lannenikamat L1–L3',
      insertion: 'Pallean keskijänne (centrum tendineum)',
      innervation: 'Palleahermo (N. phrenicus, C3–C5)',
      bloodSupply: 'Palleavaltimot (aa. phrenicae)',
    },
    clinicalNotes:
      'Phrenic nerve palsy causes paradoxical elevation of the hemidiaphragm; hiatal hernia occurs through the T10 esophageal hiatus; diaphragmatic irritation refers pain to the C4 shoulder dermatome.',
    clinicalNotesFi:
      'Palleahermon halvaus nostaa pallean puoliskoa; palleatyrä syntyy T10-aukosta; pallean ärsytys säteilee hartian C4-ihovastaanottoalueelle.',
  },

  // ==================== DIGESTIVE ====================
  {
    id: 'liver',
    meshName: 'liver',
    name: 'Liver & Gallbladder',
    finnishName: 'Maksa & Sappi',
    latinName: 'Hepar et Vesica biliaris',
    system: 'digestive',
    layerDepth: 3,
    region: 'Abdomen / Vatsa',
    anchor: [-0.14, 0.47, 0.10],
    accent: 'amber',
    summary:
      'Largest internal visceral organ and metabolic gland, occupying the right upper quadrant with the pear-shaped gallbladder nestled on its inferior visceral surface.',
    summaryFi:
      'Elimistön suurin sisäelin ja aineenvaihduntarauhanen oikeassa ylävatsassa; sappirakko sijaitsee sen alapinnalla.',
    function:
      'Detoxifies portal venous blood, synthesizes plasma proteins/clotting factors, regulates glycogen/lipid metabolism, and produces bile stored and concentrated in the gallbladder.',
    functionFi:
      'Suodattaa porttilaskimoveren, tuottaa plasmaproteiineja ja hyytymistekijöitä, säätelee sokeri- ja rasva-aineenvaihduntaa ja erittää sappea.',
    details: {
      location: 'Right hypochondriac & epigastric regions beneath the right hemidiaphragm',
      bloodSupply: 'Dual supply: ~75% Hepatic Portal Vein (Vena portae hepatis) & ~25% Proper Hepatic Artery',
      subStructures: [
        'Lobus dexter & Lobus sinister (8 Couinaud segments)',
        'Vesica biliaris (Gallbladder / Sappirakko)',
        'Vena portae hepatis (Portal triad)',
        'Ductus choledochus (Common bile duct)',
      ],
    },
    detailsFi: {
      location: 'Oikea ylävatsa suoraan pallean alapuolella',
      bloodSupply: 'Kaksoisverenkierto: ~75 % porttilaskimo (vena portae) ja ~25 % maksavaltimo',
    },
    clinicalNotes:
      'Portal hypertension (porttilaskimopaine), cirrhosis, hepatitis, cholelithiasis (sappikivet), and acute cholecystitis (positive Murphy sign).',
    clinicalNotesFi:
      'Maksakirroosi, porttilaskimohypertensio, hepatiitti, sappikivet ja akuutti sappirakkotulehdus (positiivinen Murphyn merkki).',
  },
  {
    id: 'stomach',
    meshName: 'stomach',
    name: 'Stomach',
    finnishName: 'Mahalaukku',
    latinName: 'Gaster',
    system: 'digestive',
    layerDepth: 3,
    region: 'Abdomen / Vatsa',
    anchor: [0.13, 0.44, 0.09],
    accent: 'amber',
    summary:
      'J-shaped dilated muscular reservoir of the GI tract situated between the distal esophagus and duodenum in the left upper quadrant.',
    summaryFi:
      'J-kirjaimen muotoinen lihaksikas ruoansulatuskanavan laajentuma vasemmassa ylävatsassa ruokatorven ja pohjukaissuolen välissä.',
    function:
      'Mechanically churns food and secretes hydrochloric acid, pepsinogen, and intrinsic factor (for vitamin B₁₂ absorption) to form acidic chyme.',
    functionFi:
      'Sekoittaa ruokaa mekaanisesti ja erittää suolahappoa, pepsiiniä ja sisäistä tekijää (B₁₂-vitamiinin imeytyminen).',
    details: {
      location: 'Epigastric and left hypochondriac regions',
      bloodSupply: 'Celiac trunk branches (left/right gastric, gastro-omental, and short gastric arteries)',
      innervation: 'Vagus nerve (CN X) parasympathetic & greater splanchnic (T5–T9) sympathetic fibers',
      subStructures: ['Cardia', 'Fundus gastricus', 'Corpus gastricum', 'Pylorus & Pyloric sphincter'],
    },
    detailsFi: {
      location: 'Ylävatsa (epigastrium) ja vasen kylkikaaren alus',
      bloodSupply: 'Sisusvaltimorungon (truncus coeliacus) haarat',
      innervation: 'Kiertäjähermo (CN X) ja sympaattinen hermosto',
    },
    clinicalNotes:
      'Peptic ulcer disease (H. pylori / NSAIDs), gastroesophageal reflux disease (GERD), and gastric adenocarcinoma.',
    clinicalNotesFi:
      'Mahahaava (H. pylori / tulehduskipulääkkeet), refluksitauti (GERD) ja mahasyöpä.',
  },
  {
    id: 'small_intestine',
    meshName: 'small_intestine',
    name: 'Small Intestine',
    finnishName: 'Ohutsuoli',
    latinName: 'Intestinum tenue',
    system: 'digestive',
    layerDepth: 3,
    region: 'Abdomen / Vatsa',
    anchor: [0.0, 0.21, 0.10],
    accent: 'amber',
    summary:
      'Coiled ~6-meter tubular organ comprising the duodenum, jejunum, and ileum, specialized with plicae circulares, villi, and microvilli.',
    summaryFi:
      'Noin 6-metrinen kiemurteleva elin (pohjukaissuoli, tyhjäsuoli, sykkyräsuoli), jonka nukkalisäkkeet maksimoivat imeytymispinta-alan.',
    function:
      'Primary site of enzymatic digestion and absorption of macronutrients, water, electrolytes, iron (duodenum), folate (jejunum), and vitamin B₁₂/bile salts (terminal ileum).',
    functionFi:
      'Pääasiallinen ravintoaineiden, vitamiinien (rauta, folaatti, B₁₂) ja nesteiden pilkkoutumis- ja imeytymispaikka.',
    details: {
      location: 'Central abdominal cavity framed by the large intestine; suspended by the mesentery',
      bloodSupply: 'Superior mesenteric artery (SMA) via jejunal & ileal arcades; proximal duodenum via celiac branches',
      subStructures: ['Duodenum (retroperitoneal C-loop)', 'Jejunum', 'Ileum & Peyer patches'],
    },
    detailsFi: {
      location: 'Keskivatsa paksusuolen kehystämänä suoliliepeen kannattelemana',
      bloodSupply: 'Ylempi suolilievevaltimo (a. mesenterica superior)',
    },
    clinicalNotes:
      'Celiac disease (keliaakia), Crohn disease (often terminal ileum), Meckel diverticulum, and small bowel obstruction.',
    clinicalNotesFi:
      'Keliakia (nukkalisäkekato), Crohnin tauti (tyypillisesti ohutsuolen loppuosassa), Meckelin divertikkeli ja suolitukos.',
  },
  {
    id: 'large_intestine',
    meshName: 'large_intestine',
    name: 'Large Intestine',
    finnishName: 'Paksusuoli',
    latinName: 'Intestinum crassum',
    system: 'digestive',
    layerDepth: 3,
    region: 'Abdomen / Vatsa',
    anchor: [-0.18, 0.26, 0.08],
    accent: 'amber',
    summary:
      '~1.5-meter terminal segment of the GI tract distinguished by haustra, taeniae coli, and omental appendices.',
    summaryFi:
      'Noin 1,5 metrin pituinen ruoansulatuskanavan loppuosa, jolle on tunnusomaista pussitukset (haustrat) ja pitkittäisjuosteet.',
    function:
      'Reabsorbs water and electrolytes, hosts symbiotic microbiota synthesizing vitamin K and short-chain fatty acids, and compacts feces.',
    functionFi:
      'Imeyttää takaisin veden ja suolat, ylläpitää suolistomikrobistoa (K-vitamiinin tuotanto) ja muodostaa ulosteen.',
    details: {
      location: 'Frames abdominal periphery from right iliac fossa (cecum/appendix) to rectum',
      bloodSupply: 'Superior mesenteric artery (up to proximal 2/3 transverse colon) & Inferior mesenteric artery (distal 1/3 to rectum)',
      subStructures: ['Cecum & Appendix vermiformis', 'Ascending, Transverse, Descending & Sigmoid colon', 'Rectum'],
    },
    detailsFi: {
      location: 'Kiertää vatsaontelon reunoja oikealta umpisuolesta peräsuoleen',
      bloodSupply: 'Ylempi ja alempi suolilievevaltimo',
    },
    clinicalNotes:
      'Acute appendicitis (McBurney point tenderness), diverticulitis (typically sigmoid), ulcerative colitis, and colorectal carcinoma.',
    clinicalNotesFi:
      'Umpilisäketulehdus (McBurneyn piste), divertikuliitti (yleensä sigmasuolessa), haavainen paksusuolitulehdus ja suolistosyöpä.',
  },

  // ==================== URINARY ====================
  {
    id: 'kidneys',
    meshName: 'kidneys',
    name: 'Kidneys',
    finnishName: 'Munuaiset',
    latinName: 'Ren',
    system: 'urinary',
    layerDepth: 4,
    region: 'Retroperitoneum / Vatsaontelon takaosa',
    anchor: [0.14, 0.34, -0.06],
    accent: 'amber',
    summary:
      'Paired bean-shaped retroperitoneal organs flanking the T12–L3 vertebrae; the right kidney lies slightly lower due to the liver.',
    summaryFi:
      'Parilliset pavunmuotoiset vatsakalvontakaiset elimet T12–L3-nikamien sivuilla; oikea munuainen on maksan vuoksi hieman alempana.',
    function:
      'Filters ~180 L/day of plasma through ~1 million nephrons per kidney to maintain fluid, electrolyte, acid-base balance, blood pressure (RAAS), erythropoietin, and vitamin D activation.',
    functionFi:
      'Suodattaa ~180 l plasmaa päivässä nefronien avulla; säätelee neste-, suola- ja happo-emästasapainoa, verenpainetta (RAAS) ja punasolutuotantoa (EPO).',
    details: {
      location: 'Retroperitoneal at T12–L3; protected superiorly by ribs 11–12',
      bloodSupply: 'Renal arteries (A. renalis) directly off abdominal aorta (~20–25% of cardiac output); drained by renal veins',
      subStructures: [
        'Cortex renalis (Glomeruli & PCT/DCT)',
        'Medulla renalis (Renal pyramids & Loop of Henle)',
        'Pelvis renalis & Calyces',
        'A. & V. renalis + Ureter',
      ],
    },
    detailsFi: {
      location: 'Vatsakalvon takana (retroperitoneaalitila) T12–L3 tasolla',
      bloodSupply: 'Munuaisvaltimot suoraan vatsa-aortasta (~20–25 % sydämen minuuttitilavuudesta)',
    },
    clinicalNotes:
      'Nephrolithiasis (munuaiskivet) causing flank-to-groin renal colic, pyelonephritis, diabetic nephropathy, and chronic kidney disease (CKD).',
    clinicalNotesFi:
      'Munuaiskivitauti (koliikkikipu), munuaistulehdus (pyelonefriitti), diabeettinen nefropatia ja krooninen munuaisten vajaatoiminta.',
  },
  {
    id: 'urinary_bladder',
    meshName: 'urinary_bladder',
    name: 'Urinary Bladder',
    finnishName: 'Virtsarakko',
    latinName: 'Vesica urinaria',
    system: 'urinary',
    layerDepth: 4,
    region: 'Pelvis / Lantio',
    anchor: [0.0, -0.04, 0.08],
    accent: 'amber',
    summary:
      'Distensible hollow smooth-muscle reservoir lined by urothelium in the anterior true pelvis behind the pubic symphysis.',
    summaryFi:
      'Pikkulantiossa häpyliitoksen takana sijaitseva venyvä sileälihaksinen virtsasäiliö.',
    function:
      'Stores urine at low intravesical pressure and contracts the detrusor muscle coordinately with sphincter relaxation during micturition.',
    functionFi:
      'Varastoi virtsan matalassa paineessa ja tyhjentää sen virtsatessa detrusor-lihaksen supistuessa.',
    details: {
      location: 'Subperitoneal in lesser pelvis posterior to pubic symphysis',
      bloodSupply: 'Superior and inferior vesical arteries (from internal iliac artery)',
      innervation: 'Pelvic splanchnic nerves S2–S4 (detrusor contraction); hypogastric T11–L2 (storage); pudendal nerve (external sphincter)',
      subStructures: ['Detrusor muscle', 'Trigonum vesicae (ureteric orifices + internal urethral orifice)', 'Apex & Neck'],
    },
    detailsFi: {
      location: 'Pikkulantio häpyliitoksen takana',
      bloodSupply: 'Rakovaltimot sisemmästä lonkkavaltimosta',
      innervation: 'Lantion splanchnicus-hermot (S2–S4) ja häpyhermo',
    },
    clinicalNotes:
      'Urinary tract infection (virtsatietulehdus), benign prostatic hyperplasia causing urinary retention, and transitional cell (urothelial) carcinoma.',
    clinicalNotesFi:
      'Virtsatieinfektio, eturauhasen liikakasvun aiheuttama virtsaumpi ja uroteelikarsinooma.',
  },

  // ==================== LYMPHATIC ====================
  {
    id: 'spleen',
    meshName: 'spleen',
    name: 'Spleen',
    finnishName: 'Perna',
    latinName: 'Splen (Lien)',
    system: 'lymphatic',
    layerDepth: 4,
    region: 'Abdomen / Vatsa',
    anchor: [0.22, 0.46, -0.02],
    accent: 'cyan',
    summary:
      'Largest secondary lymphoid organ tucked beneath left ribs 9–11 in the left upper quadrant.',
    summaryFi:
      'Elimistön suurin toissijainen imukudoselin vasemmassa ylävatsassa 9.–11. kylkiluiden suojassa.',
    function:
      'Filters senescent erythrocytes and encapsulated bacteria (red pulp), mounts adaptive B/T-cell immune responses (white pulp), and acts as a platelet reservoir.',
    functionFi:
      'Hajottaa vanhentuneita punasoluja (punainen ydin), käynnistää immuunivasteita kapselillisia bakteereja vastaan (valkea ydin) ja varastoi verihiutaleita.',
    details: {
      location: 'Intraperitoneal in left hypochondrium along long axis of 10th rib',
      bloodSupply: 'Splenic artery (tortuous branch of celiac trunk); drained by splenic vein into portal system',
      subStructures: ['Red pulp (splenic cords & sinusoids)', 'White pulp (PALS & lymphoid follicles)', 'Splenic hilum'],
    },
    detailsFi: {
      location: 'Vasen ylävatsa 10. kylkiluun suuntaisesti',
      bloodSupply: 'Pernavaltimo (a. splenica) ja pernalaskimo porttilaskimoon',
    },
    clinicalNotes:
      'Most frequently injured solid organ in blunt abdominal trauma (left lower rib fractures); splenomegaly in mononucleosis/portal hypertension; post-splenectomy patients require vaccination against encapsulated organisms.',
    clinicalNotesFi:
      'Yleisin tylpässä vatsavammassa repeävä kiinteä elin; pernan poiston jälkeen tarvitaan rokotukset kapselillisia bakteereja vastaan.',
  },
  {
    id: 'thymus_lymph_nodes',
    meshName: 'thymus_lymph_nodes',
    name: 'Thymus & Lymph Nodes',
    finnishName: 'Kateenkorva & Imusolmukkeet',
    latinName: 'Thymus et Nodi lymphoidei',
    system: 'lymphatic',
    layerDepth: 2,
    region: 'Thorax & Systemic / Rintakehä',
    anchor: [0.0, 0.96, 0.11],
    accent: 'cyan',
    summary:
      'Primary lymphoid organ in the anterior superior mediastinum (thymus) paired with regional cervical, axillary, and inguinal lymph node clusters.',
    summaryFi:
      'Ylävälikarsinassa rintalastan takana sijaitseva kateenkorva sekä kaulan, kainaloiden ja nivusten imusolmukeketjut.',
    function:
      'Thymus drives T-lymphocyte maturation and central tolerance; lymph nodes filter interstitial lymph fluid and initiate adaptive immune surveillance.',
    functionFi:
      'Kateenkorva kypsyttää T-lymfosyyttejä; imusolmukkeet suodattavat imunestettä ja aktivoivat puolustusjärjestelmää.',
    details: {
      location: 'Anterior superior mediastinum posterior to manubrium; major node chains in neck, axilla, mediastinum, and groin',
      bloodSupply: 'Internal thoracic and inferior thyroid arterial branches',
      subStructures: ['Thymic cortex & medulla', 'Thoracic duct (Ductus thoracicus)', 'Cervical, Axillary & Inguinal lymph nodes'],
    },
    detailsFi: {
      location: 'Ylävälikarsinan etuosa sekä kaulan, kainaloiden ja nivusten imusolmukealueet',
      bloodSupply: 'Sisäinen rintavaltimo ja alempi kilpirauhasvaltimo',
    },
    clinicalNotes:
      'Thymoma (associated with myasthenia gravis), DiGeorge syndrome (22q11.2 deletion with thymic aplasia), Virchow left supraclavicular node (metastatic GI malignancy), and lymphoma.',
    clinicalNotesFi:
      'Tymooma (liittyy myasthenia gravikseen), DiGeorgen oireyhtymä, Virchowin imusolmuke (vasen soliskuoppa) ja lymfoomat.',
  },

  // ==================== SKELETAL (All 206 Bones + Knee Joint Complex) ====================
  ...BONES_206_DATA,
  {
    id: 'knee_joint',
    meshName: 'knee_joint',
    name: 'Knee Joint',
    finnishName: 'Polvinivel',
    latinName: 'Articulatio genus',
    system: 'skeletal',
    layerDepth: 3,
    region: 'Lower Limb / Alaraaja',
    anchor: [-0.19, -0.92, 0.07],
    accent: 'cyan',
    summary:
      'Largest and most complex synovial modified-hinge joint in the body, stabilized by cruciate/collateral ligaments and cushioned by C-shaped fibrocartilaginous menisci.',
    summaryFi:
      'Kehon suurin ja monimutkaisin nivel, jota vakauttavat ristisiteet (ACL/PCL) sekä sivusiteet ja pehmentävät C-muotoiset nivelkierukat.',
    function:
      'Enables flexion/extension plus slight axial rotation ("screw-home" locking mechanism in terminal extension) while absorbing high weight-bearing shock.',
    functionFi:
      'Mahdollistaa polven koukistuksen, ojennuksen ja pienen kiertoliikkeen sekä vaimentaa askelluksen iskuja.',
    details: {
      classification: 'Synovial modified hinge (bicondylar) joint',
      articulations: 'Tibiofemoral (medial & lateral) and Patellofemoral articulations',
      bloodSupply: 'Genicular arterial anastomosis around the knee',
      subStructures: [
        'Lig. cruciatum anterius (ACL) & posterius (PCL)',
        'Meniscus medialis & Meniscus lateralis',
        'Lig. collaterale tibiale (MCL) & fibulare (LCL)',
        'Patella & Ligamentum patellae',
      ],
    },
    detailsFi: {
      classification: 'Muuntunut sarananivel (synoviaalinivel)',
      articulations: 'Sääri-reisiluunivel ja polvilumpio-reisiluunivel',
      bloodSupply: 'Polven ympäröivä valtimoverkosto',
    },
    clinicalNotes:
      'ACL tear (eturistisiteen repeämä, positive Lachman/anterior drawer test), meniscal tears (McMurray test), "unhappy triad" (ACL + MCL + medial meniscus), and osteoarthritis.',
    clinicalNotesFi:
      'Eturistisiteen (ACL) repeämä (Lachmanin testi), nivelkierukkavamma (McMurrayn testi), ns. "unhappy triad" (ACL + MCL + sisempi kierukka) ja polven nivelrikko.',
  },

  // ==================== MUSCULAR (All 600 Skeletal Muscles) ====================
  ...MUSCLES_600_DATA,
];

export const TOTAL_BONES_COUNT = BONE_SPECS_206.length;
export { TOTAL_MUSCLES_COUNT };

export const ANATOMY_BY_ID: Record<string, AnatomyStructure> = Object.fromEntries(
  ANATOMY_DATA.map((item) => [item.id, item])
);

const LEGACY_GLB_ALIASES: Record<string, string> = {
  skull: 'frontal_bone',
  cranium: 'frontal_bone',
  ribcage: 'sternum',
  pelvis: 'hip_bone_l',
  spine: 'vertebra_t6',
  cervical_thoracic_spine: 'vertebra_t6',
  humerus: 'humerus_l',
  femur: 'femur_l',
  tibia: 'tibia_l',
  fibula: 'fibula_l',
  patella: 'patella_l',
  clavicle: 'clavicle_l',
  scapula: 'scapula_l',
  radius: 'radius_l',
  ulna: 'ulna_l',
  pectoralis_major: 'pectoralis_major_l',
  deltoid: 'deltoid_l',
  biceps_brachii: 'biceps_brachii_l',
  rectus_abdominis: 'rectus_abdominis_l',
  latissimus_dorsi: 'latissimus_dorsi_l',
  quadriceps_femoris: 'rectus_femoris_l',
  gastrocnemius: 'gastrocnemius_l',
};

/**
 * Resolves an arbitrary GLB mesh name (e.g. from Z-Anatomy or BodyParts3D)
 * to a known AnatomyStructure via exact match, alias, or Latin/English substring.
 */
export function resolveMeshToStructure(rawMeshName: string): AnatomyStructure | undefined {
  if (!rawMeshName) return undefined;
  const normalized = rawMeshName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

  const exact = ANATOMY_DATA.find(
    (s) => s.meshName.toLowerCase() === normalized || s.id.toLowerCase() === normalized
  );
  if (exact) return exact;

  const aliasId = LEGACY_GLB_ALIASES[normalized];
  if (aliasId && ANATOMY_BY_ID[aliasId]) return ANATOMY_BY_ID[aliasId];

  return ANATOMY_DATA.find((s) => {
    const tokens = [
      s.meshName.toLowerCase(),
      s.name.toLowerCase(),
      s.finnishName.toLowerCase(),
      ...s.latinName.toLowerCase().split(/[\s(),]+/),
    ].filter((t) => t.length >= 4);
    return tokens.some((tok) => normalized.includes(tok.replace(/[^a-z0-9]+/g, '_')));
  });
}

export function getSystemMeta(system: AnatomySystem): SystemMeta {
  return ANATOMY_SYSTEMS.find((s) => s.id === system) ?? ANATOMY_SYSTEMS[0];
}
