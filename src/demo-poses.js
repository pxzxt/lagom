// Movement demos: keyframe poses of a simple human figure for each exercise.
// view 'side': the figure faces right. Angles in degrees, measured from "pointing down", positive = towards the front (right).
//   t: torso lean (0 = upright, positive = leaning forward), a: [upper arm, forearm], l: [thigh, shin], a2/l2: far limbs.
//   foot: [x, y] anchors the ankle (standing exercises); hip: [x, y] anchors the hip (sitting or lying).
// view 'front' (or from behind): arms as [upper, forearm] angles out from the body (0 = down, 90 = horizontal, 180 = up).
// view 'top': seen from above; fa = forearm angle (0 = across the belly, 90 = straight ahead, 150 = turned out).
// marks: numbered points on the figure, each with what to watch. tempo: [up, down] seconds.
// props: floor, bench {x,y,w}, seat {x,y,w}, back (backrest along the torso), wall {x}, db (dumbbells in the hands),
//        cable {x,y} (a line from an anchor to the hands), band {x,y}, plate (foot platform), pad (roller at the ankle).

const stand = { foot: [122, 182], t: 0, a: [4, 4], l: [0, 0] };

export const POSES = {
  presse: { view: 'side', tempo: [1, 2], props: ['seat', 'back', 'plate'],
    frames: [
      { hip: [100, 140], t: -52, a: [30, 70], l: [128, 30] },
      { hip: [100, 140], t: -52, a: [30, 70], l: [118, 110] },
    ],
    marks: [{ at: 'back', text: 'Dos et bassin collés au dossier' }, { at: 'knee', text: 'Genoux dans l’axe des pieds' }, { at: 'foot', text: 'Pousse avec tout le pied' }] },
  hack: { view: 'side', tempo: [1, 2], props: ['back', 'floor'],
    frames: [
      { foot: [132, 182], t: -12, a: [-10, 40], l: [-6, 0] },
      { foot: [132, 182], t: -12, a: [-10, 40], l: [72, -18] },
    ],
    marks: [{ at: 'back', text: 'Dos plaqué contre le dossier' }, { at: 'knee', text: 'Genoux au-dessus des pieds' }] },
  goblet: { view: 'side', tempo: [1, 2], props: ['floor', 'db'],
    frames: [
      { foot: [122, 182], t: 0, a: [8, 168], l: [0, 0] },
      { foot: [122, 182], t: 28, a: [30, 175], l: [82, -28] },
    ],
    marks: [{ at: 'back', text: 'Dos droit, poitrine haute' }, { at: 'heel', text: 'Talons au sol' }, { at: 'knee', text: 'Genoux vers l’extérieur' }] },
  fente: { view: 'side', tempo: [1, 2], props: ['floor', 'bench2', 'db'],
    frames: [
      { foot: [126, 182], t: 6, a: [2, 2], l: [6, 0], l2: [-38, -80] },
      { foot: [126, 182], t: 12, a: [8, 6], l: [80, -6], l2: [-8, -72] },
    ],
    marks: [{ at: 'knee', text: 'Genou avant aligné avec le pied' }, { at: 'back', text: 'Buste droit' }] },
  rdl: { view: 'side', tempo: [1, 2], props: ['floor', 'db'],
    frames: [
      { foot: [82, 182], t: 0, a: [4, 4], l: [4, -4] },
      { foot: [82, 182], t: 72, a: [76, 76], l: [-14, -6] },
    ],
    marks: [{ at: 'back', text: 'Dos plat, jamais arrondi' }, { at: 'hip', text: 'Fesses vers l’arrière' }, { at: 'hand', text: 'Haltères près des jambes' }] },
  legcurl: { view: 'side', tempo: [1, 2], props: ['benchlow', 'pad'],
    frames: [
      { hip: [124, 138], t: -96, a: [-150, -100], l: [96, 96] },
      { hip: [124, 138], t: -96, a: [-150, -100], l: [96, 200] },
    ],
    marks: [{ at: 'hip', text: 'Bassin plaqué sur le banc' }, { at: 'knee', text: 'Genoux sur l’axe de la machine' }] },
  legext: { view: 'side', tempo: [1, 2], props: ['seat', 'back', 'pad'],
    frames: [
      { hip: [92, 122], t: -8, a: [10, 60], l: [92, 2] },
      { hip: [92, 122], t: -8, a: [10, 60], l: [92, 90] },
    ],
    marks: [{ at: 'knee', text: 'Genou aligné avec l’axe' }, { at: 'hip', text: 'Fesses sur le siège' }] },
  mollets: { view: 'side', tempo: [1, 2], props: ['step'],
    frames: [
      { foot: [122, 180], t: 0, a: [4, 4], l: [0, 0], toe: 70 },
      { foot: [119, 170], t: 0, a: [4, 4], l: [0, 0], toe: 135 },
    ],
    marks: [{ at: 'heel', text: 'Monte haut, descends sous la marche' }] },
  pont: { view: 'side', tempo: [1, 2], props: ['floor'],
    frames: [
      { hip: [104, 172], t: -88, a: [92, 92], l: [128, 0] },
      { hip: [104, 152], t: -70, a: [72, 72], l: [102, -4] },
    ],
    marks: [{ at: 'hip', text: 'Serre les fessiers en haut' }, { at: 'back', text: 'Ne cambre pas' }] },

  dcmachine: { view: 'side', tempo: [1, 2], props: ['seat', 'back', 'handles'],
    frames: [
      { hip: [92, 124], t: -6, a: [-48, 86], l: [92, 2] },
      { hip: [92, 124], t: -6, a: [72, 86], l: [92, 2] },
    ],
    marks: [{ at: 'shoulder', text: 'Omoplates serrées et basses' }, { at: 'elbow', text: 'Coudes à 45° du corps' }] },
  dch: { view: 'side', tempo: [1, 2], props: ['bench', 'db'],
    frames: [
      { hip: [96, 140], t: -90, a: [178, 178], l: [120, 4] },
      { hip: [96, 140], t: -90, a: [-130, 160], l: [120, 4] },
    ],
    marks: [{ at: 'elbow', text: 'Coudes à 45°, pas à 90°' }, { at: 'shoulder', text: 'Omoplates serrées' }] },
  incline: { view: 'side', tempo: [1, 2], props: ['bench30', 'db'],
    frames: [
      { hip: [96, 150], t: -58, a: [170, 172], l: [100, 4] },
      { hip: [96, 150], t: -58, a: [-120, 150], l: [100, 4] },
    ],
    marks: [{ at: 'hand', text: 'Prise neutre : paumes face à face' }, { at: 'shoulder', text: 'Descente contrôlée' }] },
  pompes: { view: 'side', tempo: [1, 2], props: ['floor'],
    frames: [
      { hip: [100, 150], t: 104, a: [-2, -2], l: [-76, -78] },
      { hip: [100, 166], t: 98, a: [-58, 22], l: [-84, -84] },
    ],
    marks: [{ at: 'hip', text: 'Corps gainé, bassin aligné' }, { at: 'elbow', text: 'Coudes à 45°' }] },
  devepaule: { view: 'front', tempo: [1, 2], props: ['seatf', 'db'],
    frames: [
      { a: [80, 170] },
      { a: [165, 175] },
    ],
    marks: [{ at: 'hand', text: 'Devant la tête, jamais derrière la nuque' }, { at: 'back', text: 'Pas de cambrure' }] },
  laterales: { view: 'front', tempo: [1, 2.5], props: ['db', 'floorf'],
    frames: [
      { a: [8, 12] },
      { a: [86, 92] },
    ],
    marks: [{ at: 'elbow', text: 'Pas plus haut que les épaules' }, { at: 'shoulder', text: 'Épaules basses' }] },
  triceps: { view: 'side', tempo: [1, 2], props: ['floor', 'cablehigh'],
    frames: [
      { foot: [116, 182], t: 10, a: [8, 100], l: [0, 0] },
      { foot: [116, 182], t: 10, a: [8, 12], l: [0, 0] },
    ],
    marks: [{ at: 'elbow', text: 'Les coudes ne bougent pas' }] },

  tirvert: { view: 'side', tempo: [1, 2], props: ['seat', 'cabletop'],
    frames: [
      { hip: [100, 130], t: -10, a: [168, 172], l: [92, 2] },
      { hip: [100, 130], t: -14, a: [12, 150], l: [92, 2] },
    ],
    marks: [{ at: 'hand', text: 'Barre vers le haut de la poitrine' }, { at: 'shoulder', text: 'Omoplates vers le bas' }] },
  tractions: { view: 'side', tempo: [1, 2], props: ['pullbar'],
    frames: [
      { hip: [118, 142], t: -4, a: [176, 178], l: [6, -10] },
      { hip: [118, 112], t: -10, a: [30, 160], l: [6, -10] },
    ],
    marks: [{ at: 'shoulder', text: 'Épaules engagées vers le bas' }, { at: 'head', text: 'Poitrine vers la barre' }] },
  rowingm: { view: 'side', tempo: [1, 2], props: ['seat', 'cablelow'],
    frames: [
      { hip: [86, 132], t: 4, a: [80, 84], l: [86, 50] },
      { hip: [86, 132], t: -2, a: [-40, 70], l: [86, 50] },
    ],
    marks: [{ at: 'shoulder', text: 'Serre les omoplates' }, { at: 'back', text: 'Le buste ne bascule pas' }] },
  rowingh: { view: 'side', tempo: [1, 2], props: ['benchhigh', 'db'],
    frames: [
      { foot: [110, 182], t: 80, a: [2, 2], l: [-14, -4], arm2: [12, 12] },
      { foot: [110, 182], t: 80, a: [-80, 4], l: [-14, -4], arm2: [12, 12] },
    ],
    marks: [{ at: 'back', text: 'Dos plat' }, { at: 'elbow', text: 'Coude vers la hanche' }] },
  rowelast: { view: 'side', tempo: [1, 2], props: ['floor', 'band'],
    frames: [
      { foot: [120, 182], t: 0, a: [84, 86], l: [8, -8] },
      { foot: [120, 182], t: 0, a: [-40, 72], l: [8, -8] },
    ],
    marks: [{ at: 'shoulder', text: 'Serre les omoplates' }] },
  facepull: { view: 'side', tempo: [1, 2], props: ['floor', 'cableface'],
    frames: [
      { foot: [116, 182], t: -4, a: [96, 96], l: [6, -6] },
      { foot: [116, 182], t: -4, a: [-94, 178], l: [6, -6] },
    ],
    marks: [{ at: 'elbow', text: 'Coudes hauts' }, { at: 'hand', text: 'Mains de chaque côté de la tête' }] },
  curl: { view: 'side', tempo: [1, 2], props: ['floor', 'db'],
    frames: [
      { foot: [122, 182], t: 0, a: [4, 6], l: [0, 0] },
      { foot: [122, 182], t: 0, a: [6, 160], l: [0, 0] },
    ],
    marks: [{ at: 'elbow', text: 'Coudes fixes, pas d’élan' }] },

  planche: { view: 'side', tempo: [0, 0], hold: true, props: ['floor'],
    frames: [{ hip: [96, 160], t: 100, a: [-2, 88], l: [-80, -80] }],
    marks: [{ at: 'hip', text: 'Corps aligné, fessiers serrés' }, { at: 'elbow', text: 'Coudes sous les épaules' }] },
  deadbug: { view: 'side', tempo: [1.5, 1.5], props: ['floor'],
    frames: [
      { hip: [128, 172], t: -90, a: [178, 178], l: [178, 88] },
      { hip: [128, 172], t: -90, a: [-112, -112], l: [96, 96], a2: [178, 178], l2: [178, 88] },
    ],
    marks: [{ at: 'back', text: 'Bas du dos collé au sol' }] },
  pallof: { view: 'top', tempo: [1, 2], props: ['bandside'],
    frames: [{ press: 0 }, { press: 1 }],
    marks: [{ at: 'body', text: 'Le buste ne tourne pas' }] },

  re_elast: { view: 'top', tempo: [1, 2.5], props: ['bandin'],
    frames: [{ fa: 20 }, { fa: 120 }],
    marks: [{ at: 'elbow', text: 'Coude collé au corps (serviette roulée)' }, { at: 'hand', text: 'Petite amplitude, sans douleur' }] },
  ri_elast: { view: 'top', tempo: [1, 2.5], props: ['bandout'],
    frames: [{ fa: 120 }, { fa: 20 }],
    marks: [{ at: 'elbow', text: 'Coude collé au corps' }] },
  re_cote: { view: 'top', tempo: [1, 2.5], props: ['lying'],
    frames: [{ fa: 10 }, { fa: 105 }],
    marks: [{ at: 'elbow', text: 'Coude posé sur le flanc' }, { at: 'hand', text: 'Haltère très léger' }] },
  ytw: { view: 'front', tempo: [1, 1], props: ['prone'],
    frames: [{ a: [150, 150] }, { a: [92, 92] }, { a: [70, 150] }],
    marks: [{ at: 'shoulder', text: 'Serre les omoplates à chaque position' }, { at: 'hand', text: 'Pouces vers le plafond' }] },
  wallslide: { view: 'front', tempo: [1.5, 1.5], props: ['wallf'],
    frames: [{ a: [100, 178] }, { a: [150, 165] }],
    marks: [{ at: 'shoulder', text: 'Épaules loin des oreilles' }] },
  pushplus: { view: 'side', tempo: [1, 1], props: ['floor'],
    frames: [
      { hip: [100, 160], t: 104, a: [-4, -4], l: [-78, -78] },
      { hip: [100, 155], t: 100, a: [0, 0], l: [-78, -78] },
    ],
    marks: [{ at: 'elbow', text: 'Coudes tendus tout le temps' }, { at: 'back', text: 'Le haut du dos s’arrondit un peu' }] },
  crossbody: { view: 'front', tempo: [0, 0], hold: true, props: ['floorf'],
    frames: [{ cross: true }],
    marks: [{ at: 'shoulder', text: 'Épaule basse, étirement doux' }] },
  pecdoux: { view: 'side', tempo: [0, 0], hold: true, props: ['floor', 'door'],
    frames: [{ foot: [118, 182], t: 6, a: [-80, 160], l: [8, -8] }],
    marks: [{ at: 'elbow', text: 'Coude plus bas que l’épaule' }, { at: 'back', text: 'Avance à peine, sans forcer' }] },
  thoracique: { view: 'side', tempo: [1.5, 1.5], props: ['floor'],
    frames: [
      { hip: [80, 140], t: 92, a: [20, 150], a2: [-2, -2], l: [-6, 88] },
      { hip: [80, 140], t: 92, a: [176, 120], a2: [-2, -2], l: [-6, 88] },
    ],
    marks: [{ at: 'head', text: 'Suis le coude du regard' }, { at: 'hip', text: 'Le bassin reste immobile' }] },
  pendule: { view: 'front', tempo: [1, 1], props: ['floorf'],
    frames: [{ a: [40, 40] }, { a: [120, 120] }, { a: [40, 40] }],
    marks: [{ at: 'hand', text: 'Petits cercles qui grandissent' }] },
  corde: { view: 'side', tempo: [1, 1], props: ['floor'],
    frames: [
      { foot: [122, 182], t: 0, a: [4, 4], l: [0, 0] },
      { foot: [122, 182], t: 10, a: [60, 70], l: [60, -20] },
    ],
    marks: [{ at: 'knee', text: 'Mouvements souples, sans forcer' }] },
};
