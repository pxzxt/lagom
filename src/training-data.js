// Entraînement : exercises and programmes (French). General guidance for a healthy adult cleared for training;
// the shoulder routine is long-term maintenance after a Latarjet (butée), not rehabilitation.
// kind: 'reps' (sets × a rep range, with load) or 'time' (sets × seconds). load: true if a weight is logged.

export const EX = {
  // ---------- jambes ----------
  presse: { name: 'Presse à cuisses', place: 'salle', muscles: 'Cuisses, fessiers', kind: 'reps', load: true,
    how: ['Dos et bassin bien collés au dossier, pieds à largeur de hanches au milieu de la plateforme.', 'Descends en pliant les genoux jusqu’à environ 90°, sans que le bas du dos décolle.', 'Pousse avec tout le pied, sans verrouiller complètement les genoux en haut.'],
    cues: ['Les genoux suivent la direction des pieds, sans rentrer vers l’intérieur.', 'Si le bassin s’enroule en bas, réduis l’amplitude.'], alt: ['hack', 'goblet'] },
  hack: { name: 'Hack squat (ou squat guidé)', place: 'salle', muscles: 'Cuisses, fessiers', kind: 'reps', load: true,
    how: ['Dos contre le dossier, épaules sous les appuis, pieds légèrement devant toi.', 'Descends lentement jusqu’à ce que les cuisses soient à peu près parallèles.', 'Remonte en poussant dans les talons et le milieu du pied.'],
    cues: ['Garde le buste gainé.', 'Amplitude contrôlée plutôt que charge maximale.'], alt: ['presse', 'goblet'] },
  goblet: { name: 'Squat goblet', place: 'both', muscles: 'Cuisses, fessiers, gainage', kind: 'reps', load: true,
    how: ['Tiens un haltère verticalement contre la poitrine, coudes vers le bas.', 'Pieds un peu plus larges que les hanches, pointes légèrement ouvertes.', 'Descends en poussant les genoux vers l’extérieur, buste droit, puis remonte.'],
    cues: ['Talons au sol tout le long.', 'Descends aussi bas que tu restes le dos droit.'], alt: ['presse', 'fente'] },
  fente: { name: 'Fente bulgare', place: 'both', muscles: 'Cuisses, fessiers, équilibre', kind: 'reps', load: true, each: true,
    how: ['Le pied arrière posé sur un banc ou une chaise, le pied avant à un grand pas devant.', 'Descends droit vers le sol jusqu’à ce que le genou arrière frôle le sol.', 'Remonte en poussant dans le talon avant. Fais toutes les répétitions d’un côté, puis de l’autre.'],
    cues: ['Le genou avant reste aligné avec le pied.', 'Commence sans charge, puis avec un haltère dans chaque main.'], alt: ['goblet'] },
  rdl: { name: 'Soulevé de terre jambes tendues (roumain) aux haltères', place: 'both', muscles: 'Ischio-jambiers, fessiers, bas du dos', kind: 'reps', load: true,
    how: ['Debout, un haltère dans chaque main devant les cuisses, genoux légèrement fléchis.', 'Pousse les fesses vers l’arrière en gardant le dos plat ; les haltères glissent le long des jambes.', 'Descends jusqu’à sentir l’étirement derrière les cuisses, puis remonte en serrant les fessiers.'],
    cues: ['Le dos ne s’arrondit jamais.', 'C’est un mouvement de hanches, pas un squat.'], alt: ['legcurl', 'pont'] },
  legcurl: { name: 'Leg curl (machine)', place: 'salle', muscles: 'Ischio-jambiers', kind: 'reps', load: true,
    how: ['Règle la machine pour que tes genoux soient alignés avec l’axe de rotation.', 'Plie les genoux en ramenant les talons vers les fesses.', 'Redescends lentement, en 2 à 3 secondes.'], cues: ['Le bassin reste plaqué.', 'Pas d’à-coups.'], alt: ['rdl'] },
  legext: { name: 'Leg extension (machine)', place: 'salle', muscles: 'Quadriceps', kind: 'reps', load: true,
    how: ['Genoux alignés avec l’axe de la machine, le rouleau juste au-dessus des chevilles.', 'Tends les jambes en contrôlant.', 'Redescends lentement.'], cues: ['Garde les fesses sur le siège.'], alt: ['fente'] },
  mollets: { name: 'Mollets debout', place: 'both', muscles: 'Mollets', kind: 'reps', load: true,
    how: ['Pointes de pieds sur une marche, talons dans le vide.', 'Monte le plus haut possible, tiens une seconde.', 'Descends lentement sous le niveau de la marche.'], cues: ['Amplitude complète, sans rebond.'], alt: [] },
  pont: { name: 'Pont fessier', place: 'both', muscles: 'Fessiers, ischio-jambiers', kind: 'reps', load: true,
    how: ['Allongé sur le dos, genoux pliés, pieds à plat. Un haltère posé sur les hanches si tu veux de la charge.', 'Pousse dans les talons pour monter le bassin jusqu’à aligner épaules, hanches et genoux.', 'Serre les fessiers une seconde en haut, puis redescends.'], cues: ['Ne cambre pas le bas du dos : c’est le bassin qui monte.'], alt: ['rdl'] },

  // ---------- poussée ----------
  dcmachine: { name: 'Développé poitrine (machine ou haltères)', place: 'salle', muscles: 'Pectoraux, triceps, épaules', kind: 'reps', load: true,
    how: ['Règle le siège pour que les poignées soient à hauteur du milieu de la poitrine.', 'Omoplates serrées et basses, pousse vers l’avant en expirant.', 'Reviens lentement jusqu’à ce que les mains soient à hauteur de poitrine, pas plus loin.'],
    cues: ['Coudes à environ 45° du corps, pas à 90°.', 'Pour l’épaule : pas besoin de descendre très bas ; garde une amplitude confortable.'], alt: ['dch', 'pompes'] },
  dch: { name: 'Développé couché aux haltères', place: 'both', muscles: 'Pectoraux, triceps, épaules', kind: 'reps', load: true,
    how: ['Allongé sur un banc (ou au sol à la maison), un haltère dans chaque main au-dessus de la poitrine.', 'Descends les haltères sur les côtés de la poitrine, coudes à environ 45°.', 'Pousse en rapprochant légèrement les haltères en haut.'],
    cues: ['Au sol, les coudes s’arrêtent au contact du sol : c’est une amplitude sûre pour l’épaule.', 'Omoplates serrées.'], alt: ['dcmachine', 'pompes'] },
  incline: { name: 'Développé incliné aux haltères', place: 'salle', muscles: 'Haut des pectoraux, épaules', kind: 'reps', load: true,
    how: ['Banc incliné à environ 30°.', 'Haltères au-dessus du haut de la poitrine, prise neutre ou légèrement tournée.', 'Descends contrôlé, pousse en expirant.'], cues: ['Une prise neutre (paumes face à face) est souvent plus confortable pour l’épaule.'], alt: ['dch'] },
  pompes: { name: 'Pompes', place: 'both', muscles: 'Pectoraux, triceps, gainage', kind: 'reps', load: false,
    how: ['Mains un peu plus larges que les épaules, corps gainé en planche.', 'Descends la poitrine vers le sol, coudes à environ 45°.', 'Pousse en gardant le corps droit.'], cues: ['Trop dur : mains sur une chaise ou sur un banc.', 'Trop facile : pieds surélevés ou tempo lent.'], alt: ['dch'] },
  devepaule: { name: 'Développé épaules aux haltères (assis)', place: 'both', muscles: 'Épaules, triceps', kind: 'reps', load: true,
    how: ['Assis, dos appuyé, haltères à hauteur d’épaules, paumes face à face ou légèrement vers l’avant.', 'Pousse au-dessus de la tête sans cambrer.', 'Redescends à hauteur du menton.'], cues: ['Toujours devant la tête, jamais derrière la nuque.', 'Commence léger : c’est un mouvement qui sollicite beaucoup l’épaule.'], alt: ['laterales'] },
  laterales: { name: 'Élévations latérales', place: 'both', muscles: 'Épaules (deltoïdes moyens)', kind: 'reps', load: true,
    how: ['Debout, haltères légers le long du corps, coudes très légèrement pliés.', 'Monte les bras sur les côtés jusqu’à hauteur d’épaules, légèrement en avant du corps.', 'Redescends en 2 à 3 secondes.'], cues: ['Pas plus haut que les épaules.', 'Pas d’élan avec le dos.'], alt: [] },
  triceps: { name: 'Extension triceps (poulie ou élastique)', place: 'both', muscles: 'Triceps', kind: 'reps', load: true,
    how: ['Coudes collés au corps, mains sur la corde ou l’élastique accroché en hauteur.', 'Tends les bras vers le bas.', 'Remonte lentement jusqu’à ce que les avant-bras soient horizontaux.'], cues: ['Les coudes ne bougent pas.'], alt: [] },

  // ---------- tirage ----------
  tirvert: { name: 'Tirage vertical (poulie haute)', place: 'salle', muscles: 'Dos (grand dorsal), biceps', kind: 'reps', load: true,
    how: ['Assis, cuisses bloquées, prise un peu plus large que les épaules.', 'Tire la barre vers le haut de la poitrine en abaissant les omoplates.', 'Remonte en contrôlant jusqu’à bras presque tendus.'], cues: ['Toujours devant, jamais derrière la nuque.', 'Une prise neutre (poignées parallèles) ménage l’épaule.'], alt: ['tractions', 'rowingh'] },
  tractions: { name: 'Tractions (ou tractions assistées)', place: 'salle', muscles: 'Dos, biceps', kind: 'reps', load: false,
    how: ['Suspendu à la barre, épaules engagées vers le bas.', 'Tire la poitrine vers la barre.', 'Redescends lentement jusqu’à bras presque tendus.'], cues: ['Machine d’assistance ou élastique si besoin.'], alt: ['tirvert'] },
  rowingm: { name: 'Rowing assis (machine ou poulie)', place: 'salle', muscles: 'Dos (milieu), arrière des épaules', kind: 'reps', load: true,
    how: ['Assis, buste droit, bras tendus devant.', 'Tire les poignées vers le ventre en serrant les omoplates.', 'Reviens lentement en laissant les omoplates s’écarter.'], cues: ['Le buste ne bascule pas d’avant en arrière.'], alt: ['rowingh'] },
  rowingh: { name: 'Rowing haltère un bras', place: 'both', muscles: 'Dos, biceps', kind: 'reps', load: true, each: true,
    how: ['Une main et un genou sur un banc ou une chaise, dos plat.', 'Tire l’haltère vers la hanche, coude près du corps.', 'Redescends en étirant le dos. Toutes les répétitions d’un côté, puis l’autre.'], cues: ['Pense à amener le coude vers la poche arrière.'], alt: ['rowingm', 'rowelast'] },
  rowelast: { name: 'Rowing à l’élastique', place: 'maison', muscles: 'Dos, arrière des épaules', kind: 'reps', load: false,
    how: ['Élastique accroché à hauteur de poitrine (porte, poteau).', 'Tire vers le ventre en serrant les omoplates.', 'Reviens lentement.'], cues: ['Recule pour augmenter la tension.'], alt: ['rowingh'] },
  facepull: { name: 'Face pull (poulie ou élastique)', place: 'both', muscles: 'Arrière des épaules, coiffe des rotateurs, haut du dos', kind: 'reps', load: true,
    how: ['Corde ou élastique accroché à hauteur du visage.', 'Tire vers le visage en écartant les mains, coudes hauts.', 'Termine mains de chaque côté de la tête, comme pour montrer tes biceps. Reviens lentement.'], cues: ['Charge légère, mouvement propre : c’est un exercice de santé de l’épaule.'], alt: ['ytw'] },
  curl: { name: 'Curl biceps aux haltères', place: 'both', muscles: 'Biceps', kind: 'reps', load: true,
    how: ['Debout, haltères le long du corps, paumes vers l’avant.', 'Plie les coudes sans les avancer.', 'Redescends lentement.'], cues: ['Pas d’élan avec le dos.'], alt: [] },

  // ---------- gainage ----------
  planche: { name: 'Gainage (planche)', place: 'both', muscles: 'Abdominaux, gainage', kind: 'time',
    how: ['Sur les avant-bras et les pointes de pieds, coudes sous les épaules.', 'Corps aligné de la tête aux talons, fessiers serrés.', 'Respire normalement.'], cues: ['Arrête dès que le bas du dos se creuse.'], alt: ['deadbug'] },
  deadbug: { name: 'Dead bug', place: 'both', muscles: 'Abdominaux profonds', kind: 'reps', load: false,
    how: ['Sur le dos, bras tendus vers le plafond, hanches et genoux à 90°.', 'Tends lentement un bras derrière la tête et la jambe opposée, sans que le bas du dos décolle.', 'Reviens et alterne.'], cues: ['Lent et contrôlé ; compte un côté et l’autre comme une répétition.'], alt: ['planche'] },
  pallof: { name: 'Pallof press (élastique ou poulie)', place: 'both', muscles: 'Gainage anti-rotation', kind: 'reps', load: false, each: true,
    how: ['De profil par rapport à l’ancrage, élastique tenu à deux mains contre la poitrine.', 'Tends les bras devant toi sans laisser le buste tourner.', 'Ramène. Toutes les répétitions d’un côté, puis l’autre.'], cues: ['Plus tu t’éloignes, plus c’est dur.'], alt: ['planche'] },

  // ---------- épaule (maintien après butée) ----------
  re_elast: { name: 'Rotation externe à l’élastique', place: 'both', muscles: 'Coiffe des rotateurs (rotateurs externes)', kind: 'reps', load: false, each: true, shoulder: true,
    how: ['Élastique accroché à hauteur du coude, coude plié à 90° et collé au corps (une serviette roulée entre le coude et le flanc aide).', 'Tourne l’avant-bras vers l’extérieur sans décoller le coude.', 'Reviens lentement en 2 à 3 secondes.'], cues: ['Petite amplitude, sans douleur.', 'Le coude reste collé : c’est tout l’intérêt.'], alt: ['re_cote'] },
  ri_elast: { name: 'Rotation interne à l’élastique', place: 'both', muscles: 'Coiffe des rotateurs (sous-scapulaire)', kind: 'reps', load: false, each: true, shoulder: true,
    how: ['Élastique accroché à hauteur du coude, du côté de l’épaule travaillée, coude plié à 90° et collé au corps.', 'Ramène l’avant-bras vers le ventre.', 'Reviens lentement.'], cues: ['Le sous-scapulaire est le muscle que traverse la butée : le renforcer en douceur est utile.'], alt: [] },
  re_cote: { name: 'Rotation externe couché sur le côté', place: 'both', muscles: 'Coiffe des rotateurs', kind: 'reps', load: true, each: true, shoulder: true,
    how: ['Allongé sur le côté gauche pour travailler l’épaule droite, coude droit plié à 90° posé sur le flanc.', 'Avec un haltère très léger (1 à 3 kg), tourne l’avant-bras vers le plafond.', 'Redescends lentement.'], cues: ['Léger : la coiffe se travaille avec des petites charges et beaucoup de contrôle.'], alt: ['re_elast'] },
  ytw: { name: 'Y-T-W allongé sur le ventre', place: 'both', muscles: 'Haut du dos, stabilisateurs de l’omoplate', kind: 'reps', load: false, shoulder: true,
    how: ['Allongé sur le ventre (sur un banc incliné ou au sol), front posé, pouces vers le plafond.', 'Monte les bras en Y, puis en T, puis en W (coudes pliés), en serrant les omoplates à chaque fois.', 'Tiens une seconde en haut de chaque position. Un Y + un T + un W = une répétition.'], cues: ['Sans poids au début, puis avec 0,5 à 1 kg.', 'Monte seulement aussi haut que c’est confortable.'], alt: ['facepull'] },
  wallslide: { name: 'Glissements au mur (wall slides)', place: 'both', muscles: 'Dentelé, trapèzes inférieurs', kind: 'reps', load: false, shoulder: true,
    how: ['Face au mur, avant-bras posés dessus, coudes à hauteur d’épaules.', 'Fais glisser les avant-bras vers le haut en poussant légèrement dans le mur, les omoplates s’écartent et montent.', 'Redescends lentement.'], cues: ['Ne hausse pas les épaules vers les oreilles.'], alt: ['pushplus'] },
  pushplus: { name: 'Pompes « plus » (push-up plus)', place: 'both', muscles: 'Dentelé antérieur (stabilité de l’omoplate)', kind: 'reps', load: false, shoulder: true,
    how: ['En position de pompe (ou sur les genoux, ou contre un mur), bras tendus.', 'Sans plier les coudes, laisse la poitrine descendre entre les omoplates, puis pousse le sol loin de toi en arrondissant légèrement le haut du dos.', 'C’est un tout petit mouvement, fait par les omoplates.'], cues: ['Les coudes restent tendus tout le temps.'], alt: ['wallslide'] },
  crossbody: { name: 'Étirement de l’arrière de l’épaule (bras croisé)', place: 'both', muscles: 'Arrière de l’épaule', kind: 'time', each: true, shoulder: true,
    how: ['Amène le bras droit devant toi, à hauteur de poitrine, vers l’épaule gauche.', 'Avec la main gauche, appuie doucement au-dessus du coude.', 'Garde l’épaule droite basse, respire, puis change de côté.'], cues: ['Étirement doux, jamais douloureux.'], alt: [] },
  pecdoux: { name: 'Étirement doux des pectoraux', place: 'both', muscles: 'Pectoraux, avant de l’épaule', kind: 'time', each: true, shoulder: true,
    how: ['Avant-bras posé dans l’encadrement d’une porte, coude un peu plus bas que l’épaule.', 'Avance légèrement le buste jusqu’à sentir un étirement léger dans la poitrine.', 'Respire et relâche, puis change de côté.'], cues: ['Coude plus bas que l’épaule et sans forcer : on évite d’étirer fort l’avant de l’épaule opérée, bras en arrière et tourné vers l’extérieur.'], alt: [] },
  thoracique: { name: 'Rotation thoracique à quatre pattes', place: 'both', muscles: 'Mobilité du haut du dos', kind: 'reps', load: false, each: true, shoulder: true,
    how: ['À quatre pattes, une main derrière la tête.', 'Tourne le buste pour amener le coude vers le plafond en suivant du regard.', 'Reviens en amenant le coude vers le bras d’appui. Toutes les répétitions d’un côté, puis l’autre.'], cues: ['Le bassin ne bouge pas : c’est le haut du dos qui tourne.'], alt: [] },
  pendule: { name: 'Cercles de bras et balancements', place: 'both', muscles: 'Échauffement de l’épaule', kind: 'time', shoulder: true,
    how: ['Debout, fais de petits cercles avec les bras tendus, vers l’avant puis vers l’arrière.', 'Agrandis progressivement les cercles.', 'Termine par quelques balancements croisés devant la poitrine.'], cues: ['Toujours dans une amplitude confortable.'], alt: [] },
  corde: { name: 'Mobilité générale (genoux, hanches, chevilles)', place: 'both', muscles: 'Échauffement général', kind: 'time',
    how: ['Cercles de chevilles, de genoux et de hanches.', 'Quelques squats sans charge et fentes lentes.', 'Termine par une minute de marche rapide sur place ou de vélo.'], cues: ['Il faut avoir un peu chaud avant de commencer les séries.'], alt: [] },
};

export const PROGRAMS = [
  { id: 'epaule', title: 'Épaule droite : stabilité et mobilité', place: 'Maison ou salle · 12 min',
    blurb: 'Renforcer la coiffe des rotateurs et les muscles qui tiennent l’omoplate, garder de la mobilité. À faire 3 à 5 fois par semaine, ou en échauffement.',
    note: 'Pour une épaule opérée d’une butée il y a plus d’un an, avec feu vert pour reprendre sans limite. Charges légères, aucune douleur vive : une gêne inhabituelle, un claquement douloureux ou une sensation d’instabilité, on arrête et on en parle à son kiné ou à son chirurgien.',
    days: [{ id: 'e', title: 'Routine épaule', items: [
      { ex: 'pendule', sets: 1, secs: 60 }, { ex: 're_elast', sets: 2, reps: [12, 15], rest: 45 }, { ex: 'ri_elast', sets: 2, reps: [12, 15], rest: 45 },
      { ex: 'ytw', sets: 2, reps: [6, 8], rest: 45 }, { ex: 'wallslide', sets: 2, reps: [10, 12], rest: 45 }, { ex: 'pushplus', sets: 2, reps: [10, 15], rest: 45 },
      { ex: 'facepull', sets: 2, reps: [12, 15], rest: 45 }, { ex: 'thoracique', sets: 1, reps: [8, 10], rest: 30 },
      { ex: 'crossbody', sets: 2, secs: 30, rest: 15 }, { ex: 'pecdoux', sets: 2, secs: 30, rest: 15 },
    ] }] },
  { id: 'salle3', title: 'Salle : corps entier, 3 séances', place: 'Salle · 60 min · lundi, mercredi, vendredi par exemple',
    blurb: 'Deux séances A et B qui alternent. Idéal pour prendre du muscle avec un temps limité : chaque muscle est travaillé 2 à 3 fois par semaine.',
    note: 'Échauffement épaule (5 min) avant chaque séance. Machines et haltères plutôt que barre derrière la nuque : plus confortable pour l’épaule.',
    days: [
      { id: 'A', title: 'Séance A', items: [
        { ex: 'corde', sets: 1, secs: 300 }, { ex: 're_elast', sets: 1, reps: [12, 15], rest: 30 }, { ex: 'presse', sets: 3, reps: [8, 12], rest: 120 },
        { ex: 'dcmachine', sets: 3, reps: [8, 12], rest: 120 }, { ex: 'tirvert', sets: 3, reps: [8, 12], rest: 90 }, { ex: 'legcurl', sets: 3, reps: [10, 15], rest: 90 },
        { ex: 'laterales', sets: 3, reps: [12, 15], rest: 60 }, { ex: 'planche', sets: 3, secs: 40, rest: 45 },
      ] },
      { id: 'B', title: 'Séance B', items: [
        { ex: 'corde', sets: 1, secs: 300 }, { ex: 'facepull', sets: 2, reps: [12, 15], rest: 45 }, { ex: 'hack', sets: 3, reps: [8, 12], rest: 120 },
        { ex: 'incline', sets: 3, reps: [8, 12], rest: 120 }, { ex: 'rowingm', sets: 3, reps: [8, 12], rest: 90 }, { ex: 'rdl', sets: 3, reps: [8, 12], rest: 90 },
        { ex: 'curl', sets: 2, reps: [10, 15], rest: 60 }, { ex: 'triceps', sets: 2, reps: [10, 15], rest: 60 }, { ex: 'pallof', sets: 2, reps: [10, 12], rest: 45 },
      ] },
    ] },
  { id: 'salle4', title: 'Salle : haut / bas, 4 séances', place: 'Salle · 60 min · 4 jours par semaine',
    blurb: 'Pour s’entraîner plus souvent avec plus de volume par muscle. Haut A, Bas A, repos, Haut B, Bas B.',
    note: 'Si une séance est ratée, on reprend simplement à la suivante : la régularité sur des mois compte plus qu’une semaine parfaite.',
    days: [
      { id: 'HA', title: 'Haut A', items: [
        { ex: 'pendule', sets: 1, secs: 60 }, { ex: 're_elast', sets: 1, reps: [12, 15], rest: 30 }, { ex: 'dcmachine', sets: 4, reps: [6, 10], rest: 120 },
        { ex: 'rowingm', sets: 4, reps: [8, 12], rest: 90 }, { ex: 'devepaule', sets: 3, reps: [8, 12], rest: 90 }, { ex: 'tirvert', sets: 3, reps: [10, 12], rest: 90 },
        { ex: 'curl', sets: 2, reps: [10, 15], rest: 60 }, { ex: 'triceps', sets: 2, reps: [10, 15], rest: 60 },
      ] },
      { id: 'BA', title: 'Bas A', items: [
        { ex: 'corde', sets: 1, secs: 300 }, { ex: 'hack', sets: 4, reps: [6, 10], rest: 150 }, { ex: 'rdl', sets: 3, reps: [8, 10], rest: 120 },
        { ex: 'legext', sets: 3, reps: [10, 15], rest: 75 }, { ex: 'legcurl', sets: 3, reps: [10, 15], rest: 75 }, { ex: 'mollets', sets: 3, reps: [10, 15], rest: 60 }, { ex: 'planche', sets: 3, secs: 45, rest: 45 },
      ] },
      { id: 'HB', title: 'Haut B', items: [
        { ex: 'pendule', sets: 1, secs: 60 }, { ex: 'facepull', sets: 2, reps: [12, 15], rest: 45 }, { ex: 'incline', sets: 4, reps: [8, 12], rest: 120 },
        { ex: 'tractions', sets: 4, reps: [6, 10], rest: 120 }, { ex: 'rowingh', sets: 3, reps: [8, 12], rest: 75 }, { ex: 'laterales', sets: 3, reps: [12, 15], rest: 60 },
        { ex: 'pushplus', sets: 2, reps: [10, 15], rest: 45 },
      ] },
      { id: 'BB', title: 'Bas B', items: [
        { ex: 'corde', sets: 1, secs: 300 }, { ex: 'presse', sets: 4, reps: [10, 15], rest: 120 }, { ex: 'fente', sets: 3, reps: [8, 12], rest: 90 },
        { ex: 'pont', sets: 3, reps: [10, 15], rest: 75 }, { ex: 'legcurl', sets: 3, reps: [10, 15], rest: 75 }, { ex: 'mollets', sets: 3, reps: [10, 15], rest: 60 }, { ex: 'deadbug', sets: 3, reps: [8, 12], rest: 45 },
      ] },
    ] },
  { id: 'maison', title: 'Maison : haltères et élastiques', place: 'Maison · 45 min · 3 fois par semaine',
    blurb: 'Deux séances A et B avec ce que tu as chez toi. Quand c’est trop facile, ralentis la descente (3 secondes) ou ajoute une série.',
    note: 'Une chaise solide ou un canapé sert de banc. Échauffement épaule au début de chaque séance.',
    days: [
      { id: 'A', title: 'Séance A', items: [
        { ex: 'corde', sets: 1, secs: 240 }, { ex: 're_elast', sets: 1, reps: [12, 15], rest: 30 }, { ex: 'goblet', sets: 4, reps: [10, 15], rest: 90 },
        { ex: 'dch', sets: 4, reps: [8, 12], rest: 90 }, { ex: 'rowingh', sets: 4, reps: [8, 12], rest: 75 }, { ex: 'pont', sets: 3, reps: [12, 20], rest: 60 },
        { ex: 'laterales', sets: 3, reps: [12, 15], rest: 60 }, { ex: 'planche', sets: 3, secs: 40, rest: 45 },
      ] },
      { id: 'B', title: 'Séance B', items: [
        { ex: 'corde', sets: 1, secs: 240 }, { ex: 'facepull', sets: 2, reps: [12, 15], rest: 45 }, { ex: 'fente', sets: 3, reps: [8, 12], rest: 90 },
        { ex: 'pompes', sets: 4, reps: [8, 15], rest: 90 }, { ex: 'rowelast', sets: 3, reps: [12, 15], rest: 60 }, { ex: 'rdl', sets: 3, reps: [10, 12], rest: 75 },
        { ex: 'devepaule', sets: 3, reps: [8, 12], rest: 75 }, { ex: 'curl', sets: 2, reps: [10, 15], rest: 60 }, { ex: 'triceps', sets: 2, reps: [12, 15], rest: 60 }, { ex: 'deadbug', sets: 3, reps: [8, 12], rest: 45 },
      ] },
    ] },
];

export const PRINCIPLES = [
  ['Surcharge progressive', 'Les muscles grossissent quand on leur demande un peu plus au fil des semaines. Ici on utilise la double progression : quand tu fais le haut de la fourchette de répétitions sur toutes les séries, l’app te propose d’augmenter la charge.'],
  ['Près de l’échec, pas jusqu’à l’échec', 'La plupart des séries s’arrêtent quand il te reste 1 à 3 répétitions « dans le réservoir ». Tu progresses aussi bien, avec moins de fatigue et moins de risque.'],
  ['Volume', 'Pour progresser, on vise souvent environ 10 à 20 séries par muscle et par semaine, en commençant par le bas de la fourchette.'],
  ['Récupération', 'Le muscle se construit entre les séances : 48 heures avant de retravailler lourdement le même muscle, et un sommeil suffisant (7 à 9 heures).'],
  ['Protéines', 'Pour prendre du muscle, on recommande souvent environ 1,6 g de protéines par kilo de poids de corps et par jour, réparties sur les repas.'],
  ['Technique d’abord', 'Une amplitude contrôlée et une descente lente valent mieux qu’une charge lourde mal maîtrisée. Ajoute du poids seulement quand le mouvement est propre.'],
  ['Échauffement', 'Quelques minutes de mobilité, puis une ou deux séries légères du premier exercice. Pour l’épaule, la routine de rotation externe est un bon échauffement.'],
];

// target muscles for the muscle map and the 3D figure: [primary, secondary] (names of src/musclemap.json)
export const TARGET = {"presse": {"p": ["quadriceps", "gluteal"], "s": ["hamstring", "adductor", "calves"]}, "hack": {"p": ["quadriceps", "gluteal"], "s": ["adductor", "hamstring"]}, "goblet": {"p": ["quadriceps", "gluteal"], "s": ["adductor", "abs", "lower-back"]}, "fente": {"p": ["quadriceps", "gluteal"], "s": ["hamstring", "adductor", "calves"]}, "rdl": {"p": ["hamstring", "gluteal"], "s": ["lower-back", "forearm", "trapezius"]}, "legcurl": {"p": ["hamstring"], "s": ["calves"]}, "legext": {"p": ["quadriceps"], "s": []}, "mollets": {"p": ["calves", "left-soleus", "right-soleus"], "s": []}, "pont": {"p": ["gluteal"], "s": ["hamstring", "lower-back"]}, "dcmachine": {"p": ["chest"], "s": ["front-deltoids", "triceps"]}, "dch": {"p": ["chest"], "s": ["front-deltoids", "triceps"]}, "incline": {"p": ["chest", "front-deltoids"], "s": ["triceps"]}, "pompes": {"p": ["chest"], "s": ["triceps", "front-deltoids", "abs"]}, "devepaule": {"p": ["front-deltoids"], "s": ["triceps", "trapezius"]}, "laterales": {"p": ["front-deltoids", "back-deltoids"], "s": ["trapezius"]}, "triceps": {"p": ["triceps"], "s": ["forearm"]}, "tirvert": {"p": ["upper-back"], "s": ["biceps", "back-deltoids", "forearm"]}, "tractions": {"p": ["upper-back"], "s": ["biceps", "forearm", "back-deltoids", "abs"]}, "rowingm": {"p": ["upper-back"], "s": ["back-deltoids", "biceps", "trapezius"]}, "rowingh": {"p": ["upper-back"], "s": ["biceps", "back-deltoids", "forearm"]}, "rowelast": {"p": ["upper-back"], "s": ["back-deltoids", "biceps"]}, "facepull": {"p": ["back-deltoids", "trapezius"], "s": ["upper-back"]}, "curl": {"p": ["biceps"], "s": ["forearm"]}, "planche": {"p": ["abs"], "s": ["obliques", "front-deltoids", "quadriceps"]}, "deadbug": {"p": ["abs"], "s": ["obliques"]}, "pallof": {"p": ["obliques", "abs"], "s": []}, "re_elast": {"p": ["back-deltoids"], "s": ["upper-back"]}, "ri_elast": {"p": ["front-deltoids"], "s": ["chest"]}, "re_cote": {"p": ["back-deltoids"], "s": ["upper-back"]}, "ytw": {"p": ["trapezius", "upper-back", "back-deltoids"], "s": []}, "wallslide": {"p": ["trapezius"], "s": ["front-deltoids", "upper-back"]}, "pushplus": {"p": ["chest"], "s": ["front-deltoids", "triceps"]}, "crossbody": {"p": ["back-deltoids"], "s": ["upper-back"]}, "pecdoux": {"p": ["chest", "front-deltoids"], "s": []}, "thoracique": {"p": ["upper-back", "lower-back"], "s": ["obliques"]}, "pendule": {"p": ["front-deltoids", "back-deltoids"], "s": []}, "corde": {"p": ["quadriceps", "gluteal"], "s": ["calves"]}};
