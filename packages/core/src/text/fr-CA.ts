import { PERK_DIALS, UPGRADE_STEPS } from '@content/goals';
import { fmt1, fmt2, fmtInt, fmtPct, NNBSP, ordinal, unsplit } from './format';
import type { Strings } from './Strings';

/**
 * Français (Québec) — la première langue du jeu (Marc, 2026-08-28 :
 * « introduce i18n for fr(qc) first, then en »).
 *
 * Les règles d’écriture, tenues par `text.test.ts` là où un test peut les
 * tenir :
 *
 * - Typographie de l’OQLF, usage québécois : espace fine insécable (U+202F,
 *   `NNBSP`) devant `:` et `%`, et AUCUNE devant `;` `!` `?` (contrairement à
 *   la France); apostrophe typographique `’` partout; accents conservés sur
 *   les majuscules (`RÉSERVE`, `MÛRIT`, `RIVIÈRES`).
 * - **Aucun tiret cadratin** (2026-08-30, Marc : « no em dashes ... be concise
 *   and simple »). Il en tenait 125 dans ce fichier, faisant à lui seul le
 *   travail du deux-points, du point, de la virgule et du point-médian. Un
 *   deux-points annonce, un point sépare, une virgule joint, et `·` découpe
 *   une étiquette. `text.test.ts` le vérifie, dans les deux langues.
 * - Les NOMS des sols sont des titres, jamais des noms communs avec article,
 *   pour que l’accord ne dépende jamais de la direction artistique chargée.
 * - Le glossaire est celui de Marc : MÛR, RÉCOLTER, BRÛLER, POCHE, RÉSERVE,
 *   RELIQUES, CHANCE; les sols du torchlit sont LICHEN · TISONS · CENDRES ·
 *   RIVIÈRES. Tutoiement, comme le « you » anglais est familier.
 * - Mêmes conditions que l’anglais, par construction : ce fichier ne décide
 *   jamais QUAND une phrase se dit, seulement comment elle se dit.
 *
 * Marc relit : la trace `__snapshots__/*.snap` est la surface de révision, puis
 * le manuel sur le téléphone.
 */

/** L’espace fine avant un signe double — `Valeur${D}: 3`. */
const D = NNBSP;
/** Pluriel français : 0 et 1 au singulier. */
const pl = (n: number, one: string, many: string): string => (n > 1 ? many : one);
const nb = (n: number): string => fmtInt(n, 'fr-CA');
/** Une valeur qui peut porter une décimale, arrondie à un dixième. */
const d1 = (n: number): string => fmt1(n, 'fr-CA');
const pc = (n: number): string => fmtPct(n, 'fr-CA');
const capitalize = (s: string): string => `${s[0]!.toLocaleUpperCase('fr-CA')}${s.slice(1)}`;

const LUCK_CORE = 'La CHANCE est une bourse, pas un score.';
const RARE_STAR =
  'Une tuile rare posée porte un anneau de sa couleur et se tient plus haute, pour que son pouvoir reste repérable sur une carte pleine.';
const LAST_GASP_RULE = `Tu peux poser tant qu’il te reste UNE tuile. La différence est pardonnée à zéro, et ça ne s’enchaîne pas${D}: seule une récolte te ramène au-dessus de zéro.`;
/** The two rarity rules (2026-10-13): the MAGIC lesson, its UNIQUE row and the
 *  tap-a-tile answers (`view.rarity`) all say these, and only these. */
const MAGIC_RULE = `MAGIQUE est passe-partout${D}: elle ressemble à chaque voisine, peu importe la couleur, et elles lui ressemblent en retour.`;
const UNIQUE_RULE = `UNIQUE est passe-partout et pèse lourd${D}: chaque ressemblance qu’elle fait compte DOUBLE, des deux côtés.`;
/** The clock and the shape of the game (2026-10-13): each is read by both of
 *  its doors — the cost's lesson and its stat note, the coach's last step and
 *  the manual's opening — so neither is worded twice. */
const CLOCK = 'il ne redescend jamais. C’est l’horloge qui finit chaque partie.';
const SHAPE = 'C’est la forme du jeu, pas une erreur de ta part.';
/** A whole sentence begun mid-sentence: `et c’est la forme du jeu…`. */
const mid = (s: string): string => `${s[0]!.toLocaleLowerCase('fr-CA')}${s.slice(1)}`;
/** The cost curve and the reach rule, shared between the stat note and the
 *  manual's own sections (2026-09-03) — the `LUCK_CORE` pattern: one clause,
 *  two doors, no second wording to drift. */
const COST_CURVE_GRACE = (base: number, grace: number, every: number): string =>
  `Il reste à ${base} pour les ${grace} premières poses, puis monte de +1 toutes les ${every} poses`;
const COST_CURVE_PLAIN = (every: number): string => `Il monte de +1 toutes les ${every} poses`;
const REACH_RULE = (step: number): string =>
  `Chaque ${step} hex de plus monte le multiplicateur de distance de 1, alors la même poche marque plus loin qu’elle est récoltée.`;

export const STRINGS_FR: Strings = {
  locale: 'fr-CA',
  typography: { sentenceEnd: /[.!?…»]$/ },

  lesson: {
    /**
     * L’EXPÉDITION (2026-10-13): ce que tu fais ici, avant toute règle. Son
     * cœur est `howItWorks`, que la carte du but cite aussi; elle garde les
     * trois lignes sur ce que coûte une partie et ce qui rentre, et les marques
     * du plateau qui ne sont pas des règles. Les phrases n’ont pas bougé.
     */
    expedition: {
      name: 'L’EXPÉDITION',
      terms: [],
      lines: [
        'Tu marches vers une plaine noire, et tu pousses aussi loin que tes tuiles le permettent.',
        `Chaque pose coûte des tuiles. Récolter en redonne. Une partie finit quand tu n’en as plus, et ${mid(SHAPE)}`,
        'Les reliques rentrent avec toi. La boutique les dépense, alors la prochaine expédition commence plus forte que celle-ci.',
      ],
      row: {
        wall: {
          name: 'MUR',
          terms: [],
          core: `Mur${D}: impossible d’y bâtir. Il entoure quand même.`,
        },
        legal: {
          name: 'BORD PERMIS',
          terms: [],
          core: `Bord permis${D}: tu peux poser ici.`,
        },
      },
    },
    /**
     * RÉCOLTER (2026-10-13): mûrir, la poche, la valeur, la récolte et ce qu’elle
     * laisse sont un seul concept (MÛR, POCHE, VALEUR, RÉCOLTER, BONUS DE TAILLE,
     * PIERRE et PORTÉE). Les phrases n’ont pas bougé; les deux phrases d’accueil
     * de MÛR sont mortes, car le cœur, la suite et la carte les disent déjà.
     */
    /** MÛR et RÉCOLTER étaient une seule leçon du 2026-10-13 au 2026-10-14; la
     *  carte était un mur de texte (Marc), alors elles sont deux de nouveau,
     *  chacune plus courte. */
    ripe: {
      name: 'MÛR',
      terms: ['VALEUR', 'MÛRIT', 'POCHE'],
      ripens: `Entourée sur ses six côtés, une tuile MÛRIT et montre sa VALEUR${D}: le nombre de voisines qui lui ressemblent.`,
      pocket:
        'Une POCHE, c’est une tuile mûre et toutes les tuiles mûres qui la touchent. Elles se récoltent ensemble, d’un coup.',
      worth: `La VALEUR compte combien des six côtés d’une tuile touchent une ressemblance${D}: la même couleur, ou une tuile rare passe-partout.`,
      surroundsAsh: (red) =>
        `La pierre, les murs et le bord de la carte entourent aussi. Seules ${red} comptent la pierre comme une ressemblance.`,
      surrounds: 'La pierre, les murs et le bord de la carte entourent aussi; aucun ne ressemble.',
      row: {
        ripeEdge: {
          name: 'BORD MÛR',
          terms: [],
          core: `Bord MÛR${D}: cette tuile est prête à récolter.`,
        },
      },
    },
    pop: {
      name: 'RÉCOLTER',
      terms: ['RÉCOLTER', 'RÉCOLTE'],
      verb: ['RÉCOLTER', 'RÉCOLTE'],
      core: `RÉCOLTER encaisse une poche mûre${D}: ça paie des tuiles pour continuer à poser, et des points pour le score.`,
      paid: 'Une récolte marque la valeur totale de la poche, alors plus il en mûrit ensemble, plus ça paie.',
      wait: `Attendre laisse la poche grandir et paie plus, mais chaque pose coûte encore des tuiles. Une poche mûre n’expire jamais${D}: tu peux la récolter même à zéro.`,
      lean: 'RÉCOLTER fait aussi pencher tes prochaines pioches vers la couleur récoltée.',
      when: 'Petit et souvent achète de la CHANCE et oriente tes pioches. Gros et tard achète des tuiles et du score.',
      row: {
        stone: {
          name: 'PIERRE',
          terms: ['PIERRE'],
          coreAsh: (red) =>
            `La PIERRE, c’est du sol usé${D}: ce qu’une tuile devient après sa récolte. Elle entoure encore ses voisines et les aide à mûrir, mais seules ${red} la comptent comme une ressemblance.`,
          core: `La PIERRE, c’est du sol usé${D}: ce qu’une tuile devient après sa récolte. Elle entoure encore ses voisines et les aide à mûrir, mais elle ne ressemble jamais.`,
        },
        sizeBonus: {
          name: 'BONUS DE TAILLE',
          terms: ['BONUS DE TAILLE'],
          coreCapped: (cap) =>
            `Le BONUS DE TAILLE, c’est un point de multiplicateur par tuile dans une poche, jusqu’à ${cap}. Passé ça, une plus grosse poche paie plus de valeur, mais pas plus de multiplicateur.`,
          core: 'Le BONUS DE TAILLE, c’est un point de multiplicateur par tuile dans une poche. Plus il s’en récolte ensemble, plus la valeur est multipliée.',
        },
        reach: {
          name: 'PORTÉE',
          terms: [],
          core: 'La PORTÉE, c’est jusqu’où tu as bâti depuis le départ.',
          multiplier: (step) => REACH_RULE(step),
        },
      },
    },
    /** MAGIQUE (2026-10-13): rare et unique sont un seul concept; ses rangées
     *  portent les mots. Les phrases n’ont pas bougé. */
    magic: {
      name: 'MAGIQUE',
      terms: [],
      core: MAGIC_RULE,
      card: 'Dépense-la là où beaucoup de tuiles se touchent.',
      row: {
        magic: { name: 'MAGIQUE', terms: ['MAGIQUE'] },
        unique: { name: 'UNIQUE', terms: ['UNIQUE'], core: UNIQUE_RULE },
      },
    },
    luck: {
      name: 'CHANCE',
      terms: ['CHANCE'],
      core: `${LUCK_CORE} Chaque récolte en paie un peu, et la rangée sous ta main la dépense${D}: une nouvelle pioche, une couleur appelée, une tuile rare forgée.`,
      spend: (lost) =>
        `Chaque bouton sous ta main se paie en chance, et tu PEUX tout perdre${D}: ${lost}. Dépense-la.`,
    },
    /** LA FIN DE LA PARTIE (2026-10-13): le coût, la dernière pose et les
     *  reliques. Les phrases n’ont pas bougé; l’horloge est partagée avec la
     *  note du COÛT. */
    end: {
      name: 'LA FIN DE LA PARTIE',
      terms: [],
      core: 'Chaque pose dépense des tuiles; la stat COÛT est le prix de la prochaine.',
      rises: `Le prix ne fait que monter; ${CLOCK}`,
      curveGrace: (base, grace, every) => `${COST_CURVE_GRACE(base, grace, every)}.`,
      curvePlain: (every) => `${COST_CURVE_PLAIN(every)}.`,
      row: {
        relic: {
          name: 'RELIQUES',
          terms: ['RELIQUES', 'RELIQUE'],
          core: `Les reliques ne sont pas des points. Elles achètent la PROCHAINE partie${D}: elles te suivent quand une partie finit, et LA BOUTIQUE de l’écran de fin les dépense, alors chaque partie démarre plus fort que la précédente.`,
        },
      },
    },
    caravan: {
      name: 'CARAVANE',
      terms: ['CARAVANE'],
      core: 'De temps en temps, la CARAVANE arrive en ville et veut une poche d’une certaine taille, petite ou grande, sans jamais dire laquelle.',
      try: 'Tant qu’elle est EN VILLE, récolte une poche de trois tuiles ou plus. Si elle convient, la caravane la prend et tu choisis une marchandise parmi trois, bonne jusqu’à la fin de la partie.',
      refused: 'Si elle n’en veut pas, elle voulait l’autre taille.',
      card: `La ligne sous l’en-tête dit quand elle est EN VILLE${D}: c’est le moment d’essayer une récolte.`,
      sizes: (smallMin, smallMax, bigMin) =>
        `Petite, c’est de ${nb(smallMin)} à ${nb(smallMax)} tuiles; grande, ${nb(bigMin)} ou plus. Chaque visite en veut une, et paie une fois.`,
      visits: (every, away) =>
        `Elle reste ${nb(every)} placements, puis s’absente de 1 à ${nb(away)} placements avant de revenir.`,
      ware: (name, note) => `${name}${D}: ${note}`,
    },
    grounds: {
      name: 'LES QUATRE SOLS',
      terms: ['LES QUATRE SOLS'],
      core: 'Chaque tuile est l’un de ces quatre sols, et chacun marque à sa façon.',
      pickWhen: 'À CHOISIR QUAND',
      watchFor: 'ATTENTION À',
      general: {
        pocket:
          'Une récolte paie la valeur de toutes ses tuiles additionnées, alors planifie la poche et non la tuile seule.',
        compare: (n) =>
          `Aucun sol ne gagne partout${D}: ${n.yellow} est régulier, ${n.green} monte le plus haut en foule, ${n.red} s’enrichit à mesure que le sol s’use, et ${n.blue} paie loin du départ.`,
        stone: (red) =>
          red === null
            ? 'Le sol récolté devient pierre. Elle aide les tuiles à mûrir, mais ne donne de ressemblance à personne.'
            : `Le sol récolté devient pierre. Elle aide les tuiles à mûrir, mais ne donne de ressemblance qu’à ${red}.`,
        distance:
          'La distance relève le multiplicateur de toutes les poches de la même façon, alors bâtis vers l’extérieur à mesure que la partie avance.',
        hand: 'Tu ne choisis pas toujours ton sol. Prends celui qui convient à l’endroit que tu t’apprêtes à remplir, et dépense de la CHANCE pour orienter ta main quand une grosse poche en attend un.',
      },
      green: {
        pick: (ring) =>
          `Quand tu peux faire grossir une seule foule${D}: entourée de sa propre couleur, elle vaut ${d1(ring)}.`,
        watch:
          'Seule en terrain mixte, elle ne gagne aucun bonus, seulement les ressemblances ordinaires.',
      },
      yellow: {
        pick: (ring) =>
          ring === null
            ? 'Quand le terrain autour est mélangé.'
            : `Quand le terrain autour est mélangé${D}: une fois entourée, elle vaut ${d1(ring)}.`,
        watch:
          'La pierre, les murs et le bord de la carte ne lui rapportent rien, et elle ne donne aucune ressemblance aux autres couleurs. En fin de partie, quand les récoltes ont laissé de la pierre, elle rapporte moins.',
      },
      red: {
        pick: (walls) =>
          `À côté de la pierre${walls ? ' et des murs' : ''}. Tes propres récoltes laissent de la pierre, alors elle s’améliore à mesure que la partie avance.`,
        watch: 'Sur un sol neuf et ouvert, elle ne rapporte que les ressemblances ordinaires.',
      },
      blue: {
        pick: (cap) => (cap > 0 ? `Loin du départ, jusqu’à +${cap}.` : 'Loin du départ.'),
        watch: (cap) =>
          cap > 0
            ? `Son extra est petit (+${cap} au plus), alors près du départ ou seule elle ne rapporte que les ressemblances ordinaires. Choisis-la là où elle a aussi des voisines de sa couleur.`
            : 'Près du départ, elle ne rapporte rien de plus.',
      },
    },
    stash: {
      name: 'RÉSERVE',
      terms: ['RÉSERVE'],
      coreMany: (slots) =>
        `Les cases pointillées RÉSERVE mettent ${slots} tuiles de côté. Touches-en une pour y mettre la tuile choisie; touche une tuile en réserve pour la reprendre à la place.`,
      coreOne:
        'La case pointillée RÉSERVE met une tuile de côté. Touche-la pour y mettre la tuile choisie; touche-la encore pour reprendre cette tuile.',
      more: 'Les tuiles en réserve survivent à une repioche. Mets-y une rare, ou la couleur qu’une poche attend.',
    },
    /**
     * LA CARTE (2026-10-13): le brouillard, ses destinations et la lentille
     * sont un seul concept. Huit leçons (cache, site, sanctuaire, territoire,
     * trouvaille, prime, terre natale, brouillard) et le bloc du manuel sur la
     * lentille y sont devenus des rangées; les phrases n’ont pas bougé, sauf
     * celle du SITE, qui ne renvoie plus à la PRIME (la règle est dessous).
     */
    map: {
      name: 'LA CARTE',
      terms: [],
      core: 'Le monde se souvient. Le sol que tu as parcouru reste sur la carte entre les parties, tamisé sous le brouillard, et les destinations non réclamées luisent au travers.',
      coreKept:
        'Ce plateau ne se souvient de rien entre les parties, à moins que tu le gardes comme un monde à la fin. Les destinations non réclamées luisent sous le brouillard.',
      pays: 'Chaque destination paie dès qu’une tuile posée la touche.',
      rearm:
        'Les caches et les sites se réarment à chaque partie, alors un terrain déjà connu vaut encore le détour.',
      oneBounty:
        'Une seule prime à la fois; un autre site n’en ouvre pas une deuxième tant qu’une attend.',
      row: {
        cache: {
          name: 'CACHE',
          terms: ['CACHE'],
          coreRing: (pays, perRing) =>
            `Une CACHE paie ${pays} tuiles sur-le-champ, +${perRing} par anneau de distance, dès que tu poses une tuile qui la touche.`,
          core: (pays) =>
            `Une CACHE paie ${pays} tuiles sur-le-champ dès que tu poses une tuile qui la touche.`,
        },
        site: {
          name: 'SITE',
          terms: ['PRIME', 'SITE'],
          bountyName: 'PRIME',
          core: (pays) =>
            `Un SITE se réclame en posant une tuile qui le touche. Il paie alors ${pays} points × sa distance du départ, et il ouvre une PRIME.`,
          bounty: (need, radius, bonus) =>
            `Une PRIME, c’est le deuxième paiement d’un site${D}: elle s’ouvre quand tu le réclames. Pour l’encaisser, récolte une poche de ${need} tuiles ou plus à ${radius} hex de l’étoile du site${D}: cette récolte marque ×${bonus}.`,
        },
        shrine: {
          name: 'SANCTUAIRE',
          terms: ['SANCTUAIRE'],
          core: 'Un SANCTUAIRE allume un système pour ton monde, pour de bon, dès que tu le réclames. Une fois tous les sanctuaires éveillés, le suivant offre plutôt un passage vers un nouveau monde.',
        },
        territory: {
          name: 'TERRITOIRE',
          terms: ['TERRITOIRE'],
          core: (radius, tiles, cap) =>
            `Un TERRITOIRE rend le sol à ${radius} hex à la ronde natal de sa couleur, pour de bon.${
              tiles > 0
                ? ` Chacun que tu tiens fait commencer tes prochaines parties avec +${tiles} tuiles, jusqu’à +${cap}.`
                : ''
            }`,
          pays: (radius, tiles) =>
            `Un TERRITOIRE te donne +${nb(tiles)} tuiles et rend le sol à ${radius} hex à la ronde natal de sa couleur. Sur ce plateau, ça dure la partie, à moins que tu gardes le plateau comme l’un de tes mondes.`,
          native: `Le sol qu’un TERRITOIRE tient est natal de sa couleur${D}: une tuile de cette couleur posée là vaut un de plus.`,
        },
        find: {
          name: 'TROUVAILLE',
          terms: ['TROUVAILLES', 'TROUVAILLE'],
          core: 'Une TROUVAILLE, c’est un trésor enfoui. Touche-la avec une tuile et elle te donne un ATOUT, à toi pour de bon dans ce monde. Les trouvailles ne reviennent pas, et chacune ne donne que ce que tu ne portes pas déjà.',
        },
        lens: {
          name: 'LA LENTILLE',
          terms: [],
          open: `Le bouton loupe à côté de la CHANCE ouvre la lentille${D}: une ligne par sol, avec combien de ses tuiles sont en place, ce qu’elles valent et combien sont mûres.`,
          hold: 'Touche une ligne pour tenir la lentille sur ce sol. Le plateau l’éclaire, et le panneau montre son pouvoir et ses stats; l’onglet LE PRIX montre ce que sa meilleure poche rapporterait si tu la récoltais maintenant. Touche la ligne encore pour lâcher.',
          read: 'Touche n’importe quelle ligne d’un tableau pour lire ce qu’elle veut dire. Garder le doigt appuyé sur une tuile de ta main éclaire son sol de la même façon.',
        },
      },
    },
    native: {
      name: 'LE SOL NATAL',
      terms: ['SOL NATAL'],
      core: `Un SOL NATAL porte la couleur d’un sol${D}: une tuile de cette couleur posée là vaut un de plus.`,
      more: 'Il ne gêne rien d’autre; on bâtit n’importe quoi dessus.',
      card: 'Garde-le pour la bonne couleur quand ta main l’a.',
    },
    kinds: {
      name: 'LES TROIS SORTES DE PARTIE',
      terms: [],
      core: `Trois sortes de partie, le même sol et les mêmes règles${D}: ce qui change, c’est ce qui te suit après.`,
      row: {
        world: {
          name: 'LE MONDE',
          terms: [],
          lines: [
            `Un MONDE est un plateau à toi, qui grandit d’une partie à l’autre${D}: le sol parcouru reste sur la carte, les territoires réclamés aussi.`,
            'Les sanctuaires éveillés débloquent pour de bon (plus de tuiles magiques et uniques, une main plus large), les trouvailles donnent des atouts, et les reliques achètent la boutique.',
            'Chaque partie commence plus forte que la dernière.',
          ],
        },
        daily: {
          name: 'LE QUOTIDIEN',
          terms: [],
          lines: [
            'LE QUOTIDIEN est le même plateau pour tout le monde aujourd’hui, une fois par jour.',
            `Ton score monte sur l’échelle du jour; rien ne rentre avec toi${D}: pas de reliques, pas de monde.`,
            'À la fin, GARDE CE PLATEAU pour en faire un monde à toi.',
          ],
        },
        shared: {
          name: 'UN PLATEAU PARTAGÉ',
          terms: [],
          lines: [
            `Un PLATEAU PARTAGÉ est celui que quelqu’un t’a envoyé${D}: le même sol, les mêmes caches, les mêmes sites.`,
            `Rien ne rentre avec toi${D}: pas de reliques, pas de monde.`,
            'À la fin, GARDE CE PLATEAU pour en faire un monde à toi.',
          ],
        },
      },
    },
  },
  luckCore: LUCK_CORE,
  rareStar: RARE_STAR,
  lastGaspRule: LAST_GASP_RULE,
  lensHint: 'Touche le brouillard dont tu te souviens pour éclairer son sol.',
  coach: {
    place: `Touche une arête lumineuse pour poser la tuile éclairée de ta main${D}: entoure tes tuiles jusqu’à ce qu’elles mûrissent, puis RÉCOLTE-les pour marquer et gagner des tuiles.`,
    // The number on a lit edge named (2026-10-21, `LOG.md` Session 140): five
    // of nine strangers called turns 2–5 their most lost moment, "+3 — je ne
    // savais pas ce que ça voulait dire".
    match: `Pose les prochaines tuiles contre des tuiles de la même couleur${D}: les voisines semblables donnent de la VALEUR. Le chiffre sur une arête lumineuse est la valeur que ta tuile y prendrait.`,
    grow: 'Continue d’entourer tes tuiles. Une tuile mûrit quand ses six côtés sont couverts, et seules les tuiles mûres s’encaissent.',
    popFirst: 'Récolte d’abord cette poche.',
    build: `Maintenant, continue de bâtir. Fais grandir UNE couleur en un seul bloc${D}: les voisines de même couleur augmentent la VALEUR, et une grosse poche paie plus. Chaque tuile posée coûte le COÛT. TUILES est ce qu’il te reste.`,
    bank: `Tes tuiles s’épuisent. Une récolte redonne des tuiles${D}: touche ta plus grosse poche mûre, puis appuie sur RÉCOLTER. Une poche mûre se récolte encore rendu à zéro.`,
    // The hoard named at the end (2026-10-21, `LOG.md` Session 140): five
    // strangers finished with 219 to 330 of CHANCE unspent, three calling it
    // their biggest mistake afterwards.
    end: `Moins de tuiles que le COÛT${D}: tu peux quand même poser. À zéro, récolte ce qui est mûr; sans rien de mûr, la partie finit. La CHANCE qui reste à la fin est presque toute perdue${D}: dépense-la avant. ${SHAPE}`,
    pop: 'Une poche est mûre. Touche une tuile mûre pour voir ce que la poche rapporte, puis appuie sur RÉCOLTER.',
  },
  rerollHint: (cost) =>
    `Une main faible? REPIOCHER la jette pour une nouvelle, au prix de ${cost} de CHANCE.`,
  undoHint: 'Une pose ratée? ANNULER reprend ta dernière tuile.',

  view: {
    groundHead: (name, word) => `${name}${D}: ${word}.`,
    arc: {
      late: `La partie a monté jusque-là${D}: ta plus grosse récolte est tombée dans la dernière ligne droite.`,
      mid: 'Ta plus grosse récolte est venue au milieu; la fin ne l’a jamais dépassée.',
      early: 'Ta plus grosse récolte est venue tôt, et tout le reste a poussé dans son ombre.',
    },
    guide: {
      tilesSpare: 'Plus de tuiles que tu peux en dépenser. RÉCOLTE pour des PTS dorénavant',
      tilesSpareSingle:
        'Plus de tuiles que tu peux en dépenser. Seuls les points comptent dorénavant',
      pockets: (n) => (n > 1 ? `${n} poches prêtes` : 'Poche prête'),
    },
    destination: {
      cache: (tiles) => `une cache de ${tiles} tuiles`,
      site: 'un site à points',
      shrine: 'un sanctuaire',
      territory: 'un territoire à réclamer',
    },
    hint: (destination, dist) => `${capitalize(destination)} luit à ${dist} de distance.`,
    glows: {
      atEdge: (destination) => `${capitalize(destination)} luit encore, juste à ton bord.`,
      past: (destination, beyond) =>
        `${capitalize(destination)} luit encore à ${beyond} au-delà de ton bord.`,
    },
    odds: (magic, unique) => `magique ${pc(magic)} · unique ${pc(unique)}`,
    epitaph: {
      broke: [
        (p, cost) =>
          `Plus de tuiles sur la plaine, après ${p} poses. Elles coûtaient ${cost} chacune à la fin.`,
        (p, cost) =>
          `La bourse s’est vidée après ${p} poses. Les tuiles étaient à ${cost} pièce, et il ne restait rien pour les payer.`,
        (p, cost) =>
          `${p} poses, et la dernière tuile est tombée toute seule. La suivante aurait coûté ${cost}.`,
        (p, cost) => `L’expédition s’est dépensée${D}: ${p} poses, le prix monté à ${cost}.`,
        (p, cost) =>
          `Plus une tuile après ${p} poses. La plaine en demandait ${cost} chacune rendu là.`,
        (p, cost) =>
          `Les lampes ont porté ${p} poses. À ${cost} la tuile, le noir a eu la dernière.`,
        (p, cost) =>
          `Chaque tuile dépensée${D}: ${p} poses, le coût à ${cost} et la bourse à rien.`,
        (p, cost) =>
          `${p} poses, puis la main est revenue vide. Les tuiles étaient à ${cost} pièce à la fin.`,
      ],
      walled: [
        (p) => `Emmuré après ${p} poses. Plus nulle part où bâtir, plus rien à récolter.`,
        (p) => `La pierre s’est refermée à ${p} poses. Chaque hex libre était pris.`,
        (p) => `${p} poses, et les murs ont eu le dernier mot.`,
        (p) => `Plus nulle part où se tenir après ${p} poses. La plaine a emmuré la partie.`,
        (p) =>
          `La partie s’est bâtie dans un coin${D}: ${p} poses, et plus un sol qu’une tuile pouvait prendre.`,
        (p) => `De la pierre de tous côtés après ${p} poses. Le passage ne s’est jamais ouvert.`,
      ],
      spent: (placements, unripe) =>
        `L’expédition est finie${D}: ${placements} poses dépensées. ` +
        (unripe > 0
          ? `${unripe} tuile${pl(unripe, '', 's')} restée${pl(unripe, '', 's')} debout sans être récoltée${pl(unripe, '', 's')}.`
          : `Tout ce que tu as bâti a été récolté.`),
    },
    rarity: {
      magic: MAGIC_RULE,
      unique: UNIQUE_RULE,
    },
    pocket: {
      head: (count, worth) => `POCHE DE ${count}, valeur totale ${d1(worth)}.`,
      pays: (tiles, pts) => `RÉCOLTER paie +${tiles} tuiles et ${nb(pts)} pts.`,
      score: (worth, sizeBonus, multiplier, bounty, placedRate, rare) => {
        const added =
          (placedRate === null ? '' : ` + valeur ${d1(worth)} × ${d1(placedRate)} pour la pose`) +
          (rare === null ? '' : ` + valeur rare ${d1(rare.worth)} × ${d1(rare.rate)} en gros lot`);
        const product = `valeur ${d1(worth)} × bonus de taille ${d1(sizeBonus)} × distance ${multiplier}${added}`;
        return `Le score${D}: ${bounty === null ? product : added === '' ? `${product} × prime ${bounty}` : `(${product}) × prime ${bounty}`}.`;
      },
      bar: (count, cap) => `POCHE ${count}/${cap}`,
      bounty: (bonus) => `Cette poche encaisse la prime${D}: ×${bonus} sur son score.`,
      rares: (n) =>
        `${n} tuile${pl(n, '', 's')} rare${pl(n, '', 's')} là-dedans ser${pl(n, 'a', 'ont')} dépensée${pl(n, '', 's')} par la récolte.`,
    },
    harvest: {
      firstPop: (red) => `TA PREMIÈRE RÉCOLTE
La poche est devenue de la PIERRE. ${red === null ? 'Elle entoure encore, mais elle ne ressemble jamais.' : `Elle entoure encore, et seules ${red} la comptent comme une ressemblance.`} Le sol déjà récolté s’appauvrit; le monde reste riche plus loin.`,

      head: (count, worth) => `RÉCOLTÉ ${count}, valeur totale ${d1(worth)}`,
      bountyCollected: (bonus) => `Prime ×${bonus}${D}: ENCAISSÉE.`,
      bountyMissed: (bonus, need, radius) =>
        `Prime ×${bonus}${D}: manquée (+0). Récolte ${need} tuiles ou plus à ${radius} du site.`,
      tiles: (tiles, perTile, worthPerExtra, depthRings) =>
        `+${tiles} tuiles${D}: ${perTile} par tuile, +1 de plus par ${worthPerExtra} de valeur${depthRings === null ? '' : `, +${depthRings} pour la profondeur`}.`,
      scored: (pts) => `+${nb(pts)} pts`,
      luck: (gained, oddsRose) =>
        `Chance +${gained}.${oddsRose ? ' Tes chances de tuile rare viennent de monter.' : ''}`,
      points: (pts, worth, count, sizeBonus, cap, multiplier, bounty, placedRate, rare) => {
        const added =
          (placedRate === null ? '' : ` + valeur ${d1(worth)} × ${d1(placedRate)} pour la pose`) +
          (rare === null ? '' : ` + valeur rare ${d1(rare.worth)} × ${d1(rare.rate)} en gros lot`);
        const product = `valeur ${d1(worth)} × bonus de taille ${d1(sizeBonus)} pour ${count} tuile${pl(count, '', 's')}${cap === null ? '' : ` (arrêté à ${cap})`} × distance ${multiplier}${added}`;
        return `+${nb(pts)} pts = ${bounty === null ? product : added === '' ? `${product} × PRIME ${bounty}` : `(${product}) × PRIME ${bounty}`}`;
      },
    },
    purse: {
      redraw: (cost) => `REPIOCHER · ${cost}. Jette cette main pour une nouvelle.`,
      steer: (name, cost, draws) =>
        `${name} · ${cost}. Une main qui penche ${name}, et les ${draws} prochaines pioches avec.`,
      steerSure: (name, cost, draws) =>
        `${name} · ${cost}. Une main entière de ${name}${draws === 0 ? '' : draws === 1 ? ', et la prochaine pioche aussi' : `, et les ${nb(draws)} prochaines pioches aussi`}.`,
      forge: (cost) => `FORGER · ${cost}. Rends UNIQUE la tuile choisie.`,
      sacrifice: (pct) =>
        `SACRIFIER LA CHANCE${D}: TOUTE la bourse échangée contre des reliques à ${pc(pct)}. Mieux que de mourir dessus.`,
      lostPartly: (pct) =>
        `la fin de la partie ne rend que ${pc(pct)} de ce qui reste, alors une bourse pleine sur laquelle tu meurs est presque toute perdue`,
      lostAll: 'ce qui reste à la fin de la partie est perdu net',
    },
    stat: {
      tiles: `TUILES${D}: ce qui te garde en vie. Chaque pose en dépense; les récoltes, les caches et les territoires en redonnent. À zéro sans rien de mûr à récolter, la partie finit.`,
      // The formula left this line on 2026-10-21 (`LOG.md` Session 140, Marc:
      // the rate is not for the player): it omitted `pointsPerPop`, so a
      // reader who multiplied got a number the receipt never paid. The
      // receipt is where the arithmetic lives.
      points: `POINTS${D}: le score.`,
      luck: (rate) =>
        `${LUCK_CORE} La rangée sous ta main la dépense` +
        (rate === null
          ? '.'
          : `; ce qui reste à la fin de la partie revient en reliques, à ${pc(rate)}.`),
      reach: (step) => `PORTÉE${D}: jusqu’où tu as bâti depuis le départ. ${REACH_RULE(step)}`,
      costCurveGrace: COST_CURVE_GRACE,
      costCurvePlain: COST_CURVE_PLAIN,
      cost: (cost, curve) =>
        `COÛT${D}: le prix de la prochaine pose, ${cost}. ${curve}, et ${CLOCK} ${LAST_GASP_RULE}`,
      left: `RESTE${D}: les poses qu’il reste à l’expédition. À zéro elle finit; ce qui est déjà mûr peut encore être récolté.`,
    },
    colour: {
      green: (head, name, bonus) =>
        `${head} Veut une seule grosse gang de sa couleur${D}: +${bonus} de valeur par voisine ${name} passé la première.`,
      yellow: (head, bonus, all) =>
        `${head} Marque dans le sol mêlé${D}: +${bonus} de valeur par ${all ? 'voisine d’une autre couleur' : 'couleur différente à côté'}.`,
      red: (head, walls) =>
        `${head} La pierre${walls ? ' et les murs' : ''} compte${walls ? 'nt' : ''} comme des ressemblances pour elles${D}: elles se nourrissent du sol usé que tout le monde abandonne.`,
      blue: (head, every) =>
        `${head} Vaut peu au départ, beaucoup à la frontière${D}: +1 de valeur par ${every} hex de distance du départ.`,
    },
    hex: {
      cacheClaimed: `CACHE${D}: déjà réclamée. Elle a donné ses tuiles.`,
      cache: (tiles) =>
        `CACHE${D}: pose une tuile qui la touche pour réclamer ${tiles} tuiles sur-le-champ.`,
      siteClaimed: `SITE${D}: déjà réclamé.`,
      site: (pays, bonus) =>
        `SITE${D}: pose une tuile qui le touche pour le réclamer${D}: ${pays} pts × sa distance. Ça ouvre une prime${D}: récolte ensuite une grosse poche près de lui pour ×${bonus}.`,
      shrineDetourClaimed: `SANCTUAIRE${D}: éveillé. Sur ton propre monde, ça allume un système pour de bon.`,
      shrineDetour: `SANCTUAIRE${D}: touche-le avec une tuile. Sur ton propre monde, en éveiller un allume un système pour de bon.`,
      shrineClaimed: `SANCTUAIRE${D}: éveillé. Il a allumé un système pour ce monde.`,
      shrineCrossing: (dowry) =>
        `SANCTUAIRE${D}: ce monde est tout éveillé, alors l’atteindre offre le passage. Un NOUVEAU MONDE, avec ${dowry} reliques emportées pour ce que tu laisses.`,
      shrineAwake: `SANCTUAIRE${D}: ce monde est tout éveillé. Il ne reste plus rien à débloquer, alors c’est une marche dont tu n’as pas besoin.`,
      shrine: (next) =>
        `SANCTUAIRE${D}: réclame-le pour débloquer ${next ?? 'un système'} pour ce monde, pour de bon.`,
      findClaimed: 'Une trouvaille cachée, dépensée. Elle a donné ce qu’elle avait.',
      find: 'Il y a quelque chose ici. Touche-le avec une tuile.',
      territoryClaimed: (radius, owns) =>
        `TERRITOIRE${D}: à toi. Le sol à ${radius} hex à la ronde est natal de ${owns}.`,
      territory: (radius, owns) =>
        `TERRITOIRE${D}: réclame-le et le sol à ${radius} hex à la ronde devient natal de ${owns}, pour de bon.`,
      territoryPays: (radius, owns, tiles) =>
        `TERRITOIRE${D}: réclame-le pour +${nb(tiles)} tuiles, et le sol à ${radius} hex à la ronde devient natal de ${owns} pour cette partie.`,
      someColour: 'une couleur',
      chainOut: (sentence) => `${sentence} Fais grandir ta chaîne jusque-là.`,
      shimmers: 'Quelque chose scintille ici. Fais grandir ton sol jusque-là.',
      remembered: 'Souvenir d’une partie d’avant. Cette partie n’a pas encore poussé ici.',
      dark: `Sol noir${D}: rien qu’aucune partie n’a encore vu. Pousse vers lui.`,
      wallBuildable: (mult) => `Mur${D}: tu peux bâtir dessus, à ${mult}× le coût de la pose.`,
      wall: `Mur${D}: on ne peut pas bâtir dessus.`,
      wallAsh: (standing, red) =>
        `${standing} Il entoure, alors il aide à mûrir, mais il ne ressemble jamais, sauf pour ${red}, qui le comptent.`,
      wallPlain: (standing) =>
        `${standing} Il entoure, alors il aide à mûrir, mais il ne ressemble jamais.`,
      stone: (red) =>
        `Sol usé, une tuile récoltée. Il entoure mais ne ressemble jamais, sauf pour ${red}, qui s’en nourrissent.`,
      // The ripening rule follows as `lesson.ripe.ripens`, one wording
      // (2026-10-21, `LOG.md` Session 140): this line used to carry a second
      // one that never said what VALEUR counts.
      tile: (name, worth) => `Tuile ${name}, valeur ${worth}.`,
      open: `Sol libre${D}: tu peux bâtir ici dès que quelque chose à toi le touche.`,
      native: (name) => `Sol natal de ${name}${D}: une tuile ${name} ici vaut un de plus.`,
    },
  },

  perkRow: {
    gain: (text) => `TU GAGNES${D}: ${text}`,
    lose: (text) => `TU PERDS${D}: ${text}`,
    play: (text) => `COMMENT JOUER${D}: ${text}`,
  },
  figure: {
    ripen: `Six côtés couverts${D}: la tuile du milieu est mûre, et vaut ce qui lui ressemble.`,
    destinations: 'Allumé, c’est non réclamé et ça paie encore. Éteint, tu l’as déjà dépensé.',
    place:
      'Les bords qui luisent sont là où une tuile peut aller. Le chiffre pâle est ce qu’elle paierait.',
    pop: 'Des tuiles mûres qui se touchent font UNE poche. Elles se récoltent ensemble, et laissent de la pierre.',
    rare: `Une rare posée porte un anneau de sa couleur${D}: magique, puis unique.`,
    stash: 'La case pointillée, c’est la RÉSERVE. Touche-la pour y mettre la tuile choisie.',
  },

  perk: {
    rootbound: {
      name: 'ENRACINÉ',
      note: `Le sol natal paie jusqu’à ${PERK_DIALS.rootboundNativeMax}×, et le sol qui n’est pas à toi paie moins. Les deux se durcissent à mesure que ta chance se remplit.`,
      gain: `Ton propre sol paie ${PERK_DIALS.rootboundNative}× au départ et ${PERK_DIALS.rootboundNativeMax}× à pleine chance. Le bonus du sol est compté d’abord, puis le tout multiplie.`,
      lose: `Le sol qui n’est pas à toi paie ${PERK_DIALS.rootboundStray}× au départ, et RIEN une fois ta chance pleine. Plus tes chances montent, moins la plaine pardonne.`,
      play: 'Pousse le long du champ d’UNE couleur et récolte dedans. Au début, une poche qui déborde paie encore quelque chose; amasse assez de chance et elle ne paie plus du tout, alors la règle se durcit exactement quand tu t’enrichis.',
    },
    secondwind: {
      name: 'SECOND SOUFFLE',
      note: `La première fois qu’une partie finirait à sec, on tire à pile ou face${D}: ${pc(Math.round(PERK_DIALS.secondWindChance * 100))} du temps tu continues avec ${PERK_DIALS.secondWindTiles} tuiles, et le reste du temps non.`,
      gain: `La première fois qu’une partie finirait À SEC, on tire à pile ou face${D}: ${pc(Math.round(PERK_DIALS.secondWindChance * 100))} du temps tu continues avec ${PERK_DIALS.secondWindTiles} tuiles.`,
      lose: 'Rien de ce que tu avais. La pièce ne se lance qu’une fois par partie, et seulement pour une fin À SEC; toute autre fin reste une fin.',
      play: `Un sursis sur lequel tu ne peux pas compter, alors ça vaut une pose de plus que tu n’oserais, pas dix. Si la pièce tombe du bon bord, rejoins une poche et RÉCOLTE avant que les ${PERK_DIALS.secondWindTiles} tuiles soient parties.`,
    },
    stonewalker: {
      name: 'MARCHE-PIERRE',
      note: `Les poses à côté de la pierre coûtent ${PERK_DIALS.stoneDiscount} de moins.`,
      gain: `Les poses à côté de la pierre coûtent ${PERK_DIALS.stoneDiscount} de moins, jusqu’à gratuit et jamais en dessous.`,
      lose: 'Rien. Celui-là, c’est du rabais pur.',
      play: 'La pierre arrête d’être un sol à contourner et devient le sol le moins cher qui soit. Bâtis LE LONG d’une crête plutôt qu’en t’en éloignant.',
    },
    wallbreaker: {
      name: 'BRISE-MUR',
      note: `On peut bâtir sur les murs, à ${PERK_DIALS.wallBuildCostMult}× le coût.`,
      gain: 'On peut bâtir SUR les murs, ce que rien d’autre dans le jeu ne peut faire.',
      lose: `Une pose sur un mur coûte ${PERK_DIALS.wallBuildCostMult}× une pose normale, et les tuiles sont dépensées que la poche mûrisse un jour ou non.`,
      play: 'Un mur entoure sans jamais ressembler, alors en briser un JOINT deux poches qui n’auraient jamais pu se toucher. Ça vaut la peine pour fermer une grosse poche; jamais pour sauver un pas.',
    },
    openhand: {
      name: 'MAIN OUVERTE',
      note: `Pioche ${PERK_DIALS.openHandDraft} tuiles. Pas de réserve.`,
      gain: `Tu pioches ${PERK_DIALS.openHandDraft} tuiles à chaque main au lieu de la donne habituelle.`,
      lose: 'PAS DE RÉSERVE. L’étagère disparaît tant que tu le portes, alors rien ne peut être mis de côté pour plus tard.',
      play: `Plus de choix maintenant, rien de gardé. Prends la meilleure des ${PERK_DIALS.openHandDraft} à chaque tour au lieu de mettre une tuile de côté pour une poche à deux coups de là.`,
    },
  },
  upgrade: {
    tiles: {
      name: 'BOURSE PLUS PROFONDE',
      note: `+${UPGRADE_STEPS.tiles} tuiles au départ de chaque partie.`,
    },
    odds: {
      name: 'ŒIL PLUS FIN',
      note: 'Les tuiles magiques et uniques sortent plus souvent, à chaque partie, pour de bon.',
    },
    world: {
      name: 'MONDES PLUS RICHES',
      note: 'Plus de caches, de sites et de territoires à trouver là-bas, et des caches plus riches quand tu les atteins.',
    },
    pace: {
      name: 'PAS RÉGULIER',
      note: 'Les poses restent pas chères plus longtemps, à chaque partie, pour de bon.',
    },
    sense: {
      name: 'BON FLAIR',
      note: `Les trouvailles cachées scintillent quand ton sol pousse près d’elles, +${UPGRADE_STEPS.sense} hex de plus loin par niveau.`,
    },
  },
  onceARun: {
    newGround: `TERRAIN NEUF${D}: plus loin que ce monde n’est jamais allé.`,
    unique: `UNIQUE${D}: chaque ressemblance compte DOUBLE, des deux côtés.`,
  },
  goalMet: (goal, relics) => `OBJECTIF ATTEINT${D}: ${goal} · +${relics} reliques`,
  goal: {
    reach20: 'Atteindre 20 hex du départ',
    territories4: 'Tenir 4 territoires',
    known40: `Connaître ${pc(40)} du monde`,
    shrinesAll: 'Éveiller chaque sanctuaire',
    perksAll: 'Trouver chaque atout',
  },
  unlock: {
    draft: 'Une quatrième tuile à piocher',
    hold: 'Une deuxième case de réserve',
    luck: 'Deux fois les chances de tuile rare',
    reach: 'Les destinations luisent de deux fois plus loin',
    camp: `Les camps${D}: les prochaines parties peuvent commencer à ton territoire le plus loin`,
  },
  shed: {
    lastError:
      'Le stockage était plein. Un rapport de diagnostic a été effacé pour que ta partie puisse être sauvegardée.',
    otherReceipts:
      'Le stockage était plein. Des notes de tes autres mondes ont été effacées pour que ta partie puisse être sauvegardée.',
    replays:
      'Le stockage était plein. Les rediffusions de tes parties ont été effacées pour que ta partie puisse être sauvegardée; ton journal garde ce que chaque partie a fait.',
    timeline:
      'Le stockage était plein. Ton journal a été effacé pour que ta partie puisse être sauvegardée; tes mondes, tes reliques et tes atouts sont intacts.',
    otherWorlds:
      'Le stockage était plein. Tes AUTRES mondes ont été oubliés pour que cette partie puisse être sauvegardée; le monde où tu es est intact.',
    lost: 'Le stockage est plein et cette partie ne peut pas être sauvegardée. Libère de l’espace sur ton appareil, ou finis la partie dans cet onglet.',
  },
  feature: {
    'debug.overlay': {
      label: 'Calque de débogage',
      note: 'Affiche les chiffres bruts de la partie sous le plateau, pour signaler un bogue.',
    },
    'ui.sound': {
      label: 'Son',
      note: 'Quelques notes discrètes quand tu récoltes et réclames.',
    },
    'ui.haptics': {
      label: 'Vibrations',
      note: 'Une brève vibration quand tu poses, récoltes et réclames.',
    },
    // TEMPORAIRE (2026-09-11) — voir `meta/features.ts`.
    'board.awake': {
      label: 'Plateau toujours éveillé',
      note: 'D’habitude, le plateau cesse de respirer après quinze secondes sans être touché, pour ménager la batterie. Allumé, il ne s’endort jamais.',
    },
    'ui.firstRun': {
      label: 'Première partie soulignée',
      note: 'À la fin de la première partie terminée sur ce téléphone, une ligne dit ce qu’elle vient d’ouvrir.',
    },
  },
  // Le cadre bouge, les verbes ne bougent pas : ce sont ceux du glossaire (D4).
  story: [
    'Un établissement au bord d’une plaine noire. Le sol connaît déjà ton pas.',
    'Personne ne se souvient qui est resté ici le premier. Certains soirs, on dirait que c’était toi.',
    `Tu sors au crépuscule avec une lampe et un peu de terrain${D}: un champ, un étal, une entaille dans la pierre, un chemin. Tu le poses là où il rapporte, sur un sol qui semble déjà l’attendre.`,
    'Ce que tu ramènes n’est jamais grand-chose. Cet endroit en a plus qu’hier, certains soirs plus que ce que tu te souviens d’y avoir laissé.',
  ],

  howItWorks:
    'Pose des tuiles jusqu’à ce qu’elles soient entourées et mûres, puis RÉCOLTE-les pour marquer des points ou gagner des tuiles et continuer. Chaque geste est un pari entre encaisser maintenant et bâtir vers plus grand. Pour commencer, fais grandir UNE couleur en un seul gros bloc.',

  share: {
    run: (name, pts, placements, arc) =>
      `${name}${D}: ${nb(pts)} pts en ${placements} poses${arc === '' ? '' : ` · ${arc}`}. Bats ma partie${D}:`,
    daily: (name, day, pts, reach, arc, tries) =>
      `${name} ${day} · ${nb(pts)} pts · portée ${reach}${arc === '' ? '' : ` · ${arc}`} · ${ordinal(tries, 'fr-CA')} essai · bats-la${D}:`,
    cardScore: (points) => `${nb(points)} pts`,
    cardReach: (reach) => `PORTÉE ${reach}`,
    cardSeed: (seed) => `GRAINE ${seed}`,
  },
  daily: {
    badge: (day, record, streak) =>
      `QUOTIDIEN ${day}` +
      (record === null
        ? ''
        : ` · meilleur ${nb(record.best)} · ${record.tries} essai${pl(record.tries, '', 's')}`) +
      (streak > 1 ? ` · ${streak} jours d’affilée` : ''),
  },
  claim: {
    cachePlain: (tiles) => `+${nb(tiles)} tuiles.`,
    sitePlain: (pts) => `+${nb(pts)} points.`,
    cache: (tiles) => `CACHE RÉCLAMÉE
+${nb(tiles)} tuiles, sur-le-champ.`,
    site: (pts, need, radius, bonus) =>
      `SITE RÉCLAMÉ
+${nb(pts)} pts en banque, et cette étoile ouvre une PRIME${D}: récolte une poche de ${need}+ à moins de ${radius} hexes de lui pour ×${bonus}.`,
    territory: (radius, owns) =>
      `TERRITOIRE RÉCLAMÉ
Le sol à moins de ${radius} hexes est natif de ${owns} maintenant, et il te reste entre les parties.`,
    territoryPays: (radius, owns, tiles) =>
      `TERRITOIRE RÉCLAMÉ
+${nb(tiles)} tuiles, et le sol à moins de ${radius} hexes est natif de ${owns}. Continue ce plateau dans un monde pour le garder.`,
    shrine: (unlock) =>
      `SANCTUAIRE ÉVEILLÉ
${unlock}
À toi dès ta prochaine partie, dans ce monde pour de bon.`,
    shrineCrossing: (dowry, carried) =>
      `LE MONDE EST ÉVEILLÉ
Chaque déblocage est à toi, et ce sanctuaire est un passage. Traverse vers un NOUVEAU MONDE en emportant ${nb(dowry)} reliques pour ce que tu laisses${carried > dowry ? `, plus ${nb(carried - dowry)} de cette partie` : ''}. Tes reliques et tes trouvailles te suivent. Le sol, les territoires, les sanctuaires éveillés ici et tout ce que tu as ACHETÉ restent derrière. Ou reste, et continue de bâtir ce monde.`,
    crossLabel: (carried) => `TRAVERSER · EMPORTER ${nb(carried)} RELIQUES`,
    crossArmed: `TOUCHE ENCORE${D}: CE MONDE EST OUBLIÉ`,
    stay: 'RESTER',
    shrineAwake: `SANCTUAIRE ÉVEILLÉ
Ce monde est entièrement éveillé. Chaque déblocage est à toi.`,
    shrineDetour: `SANCTUAIRE ÉVEILLÉ
Sur ton propre monde, un sanctuaire allume un système pour de bon. Une partie partagée ne garde rien, mais elle compte quand même la prise.`,
    found: (perk, worn) =>
      `TROUVÉ${D}: ${perk}
${worn ? 'Déjà porté, ça fonctionne à partir d’ici.' : 'À toi pour de bon, dans CE monde. PORTE-le ici pour jouer sous son effet dès cette pose.'}`,
    findNothing: `UNE TROUVAILLE CACHÉE
Rien de neuf dedans. Une trouvaille ne donne que ce que tu ne portes pas déjà, et seulement sur ton propre monde.`,
  },

  caravan: {
    coming: 'CARAVANE · EN ROUTE',
    town: 'CARAVANE · EN VILLE',
    left: 'CARAVANE · PARTIE',
    answered: (picks) =>
      picks > 1
        ? `La caravane la prend${D}: ${nb(picks)} marchandises à choisir.`
        : `La caravane la prend${D}: une marchandise à choisir.`,
    passed: 'La caravane n’en a pas voulu.',
    choose: `La caravane paie. Prends-en une${D}:`,
    waiting: (n) => `Encore ${nb(n)} à prendre après celle-ci.`,
    later: 'PLUS TARD',
    open: (n) =>
      n > 1
        ? `CARAVANE · ${nb(n)} MARCHANDISES EN ATTENTE`
        : 'CARAVANE · UNE MARCHANDISE EN ATTENTE',
    took: (name) => `Pris à la caravane${D}: ${name}.`,
    ware: {
      placing: {
        name: 'LA POSE PAIE',
        note: 'Chaque récolte paie davantage sa pose, jusqu’à la fin de la partie.',
      },
      size: {
        name: 'LA TAILLE PAIE',
        note: 'Chaque tuile de plus dans une poche vaut davantage, jusqu’à la fin de la partie.',
      },
      hand: {
        name: 'UNE TUILE DE PLUS',
        note: 'Une tuile de plus dans ta main, jusqu’à la fin de la partie (5 au plus).',
      },
      luck: { name: 'CHANCE', note: 'Un bon paquet de chance, tout de suite.' },
      forge: {
        name: 'FORGE MOINS CHÈRE',
        note: 'Forger coûte moins cher, jusqu’à la fin de la partie.',
      },
      pops: {
        name: 'CHAQUE RÉCOLTE PAIE',
        note: 'Chaque récolte rapporte davantage, jusqu’à la fin de la partie.',
      },
      rares: {
        name: 'TIRAGES RARES',
        note: 'Les tuiles magiques et uniques sortent plus souvent, jusqu’à la fin de la partie.',
      },
      jackpot: {
        name: 'LES RARES PAIENT',
        note: 'Une tuile rare dans une récolte rapporte un plus gros lot, jusqu’à la fin de la partie.',
      },
      powers: {
        name: 'TOUS LES POUVOIRS',
        note: 'Le bonus propre à chaque couleur (vert, jaune, rouge, bleu) grimpe de moitié, jusqu’à la fin de la partie. Une seule fois par partie.',
      },
      road: {
        name: 'LA ROUTE PAIE',
        note: 'Les récoltes loin de chez toi peuvent être multipliées davantage, jusqu’à la fin de la partie.',
      },
      bounty: {
        name: 'PRIMES PLUS GROSSES',
        note: 'Le multiplicateur d’une prime (le ×) est plus gros, jusqu’à la fin de la partie.',
      },
      lucky: {
        name: 'RÉCOLTES CHANCEUSES',
        note: 'Chaque récolte rapporte plus de chance, jusqu’à la fin de la partie.',
      },
      hold: {
        name: 'UNE PLUS GRANDE RÉSERVE',
        note: 'Une place de plus dans la RÉSERVE pour mettre une tuile de côté, jusqu’à la fin de la partie.',
      },
    },
  },
  spent: {
    reroll: (paid) => `Une main neuve, pour ${nb(paid)} chance.`,
    steer: (name, draws, paid) =>
      `${name} chauffe${D}: une nouvelle main tirée sous cette couleur, et les ${draws} prochaines pioches penchent de son côté. ${nb(paid)} chance.`,
    steerSure: (name, draws, paid) =>
      `${name} à coup sûr${D}: une main entière${draws === 0 ? '' : draws === 1 ? ', et la prochaine pioche aussi' : `, et les ${nb(draws)} prochaines pioches aussi`}. ${nb(paid)} chance.`,
    forge: (paid) =>
      `Forgé UNIQUE${D}: sauvage, et chaque ressemblance compte double, des deux côtés. ${nb(paid)} chance.`,
    tithe: (paid, relics) =>
      `${nb(paid)} chance sacrifiée pour ${nb(relics)} relique${pl(relics, '', 's')}.`,
  },

  backup: {
    describe: (worlds, relics, date) =>
      `${worlds} monde${pl(worlds, '', 's')} · ${nb(relics)} relique${pl(relics, '', 's')}${date === null ? '' : ` · ${date}`}`,
    fromV1: 'Vient d’Ashwake 1. Ces mondes seront transportés ici.',
    refused:
      'Ce n’est pas une sauvegarde d’Ashwake. Colle le texte au complet, de la première accolade à la dernière.',
    refusedFile: 'Ce fichier n’est pas une sauvegarde d’Ashwake.',
    paste: 'Colle une sauvegarde ici',
    chooseFile: 'CHOISIR LE FICHIER',
    saved: (how) =>
      how === 'shared'
        ? 'Sauvegarde envoyée au menu de partage.'
        : how === 'downloaded'
          ? 'Sauvegarde enregistrée comme fichier.'
          : 'Sauvegarde copiée. Colle-la quelque part où tu l’auras encore le mois prochain.',
    failed:
      'Cet appareil a refusé de laisser sortir la sauvegarde. Rien n’est perdu. Essaie dans un onglet ordinaire.',
  },

  ui: {
    begin: 'COMMENCER',
    newRun: 'NOUVELLE PARTIE',
    mainMenu: 'MENU PRINCIPAL',
    settings: 'RÉGLAGES',
    restart: 'RECOMMENCER LA PARTIE',
    advanced: 'AVANCÉ',
    newWorld: 'NOUVEAU MONDE',
    back: 'RETOUR',
    closeAll: 'TOUT FERMER',
    daily: 'QUOTIDIEN',
    shop: 'LA BOUTIQUE',
    hold: 'RÉSERVE',
    undo: 'ANNULER',
    holdEmpty: 'Mettre la tuile choisie en réserve',
    holdSwap: (ground) => `Reprendre la tuile ${ground} de la réserve`,
    holdNothing: 'Rien en main à mettre en réserve. Touche d’abord une tuile.',
    holdTrades: `Touche d’abord une tuile${D}: la réserve échange, elle ne distribue pas.`,
    pop: 'RÉCOLTER',
    sacrifice: 'SACRIFIER',
    relicsPaid: (n) => `${nb(n)} relique${pl(n, '', 's')}`,
    luckPaid: (n) => `+${nb(n)} chance`,
    redraw: 'REPIOCHER',
    forge: 'FORGER',
    sacrificeLuck: 'SACRIFIER LA CHANCE',
    sacrificeLuckFor: (relics) => `SACRIFIER LA CHANCE POUR ${relics}`,
    tabs: { start: 'EXPÉDITION', grounds: 'SOLS', world: 'MONDE', hand: 'MAIN' },
    fame: {
      title: 'TEMPLE DE LA RENOMMÉE',
      diary: 'JOURNAL',
      totals: 'TOTAUX',
      shared: (seed) => `PLATEAU PARTAGÉ ${nb(seed)}`,
      marks: (n) => `${nb(n)} fait${pl(n, '', 's')} marquant${pl(n, '', 's')}`,
      mark: {
        bestScore: (score) => `NOUVEAU RECORD · ${nb(score)} pts`,
        bestReach: (reach) => `LE PLUS LOIN À CE JOUR · portée ${nb(reach)}`,
        shrine: (n) => (n === 1 ? 'Un sanctuaire éveillé' : `${nb(n)} sanctuaires éveillés`),
        perk: (n) => (n === 1 ? 'Un atout trouvé' : `${nb(n)} atouts trouvés`),
        goal: (n) =>
          n === 1 ? 'Un objectif d’arpentage atteint' : `${nb(n)} objectifs d’arpentage atteints`,
        territory: (n) => (n === 1 ? 'Un territoire réclamé' : `${nb(n)} territoires réclamés`),
        camp: 'Partie commencée au camp',
      },
      event: {
        crossed: (relics) =>
          relics === null
            ? 'Tu as traversé vers un nouveau monde'
            : `Tu as traversé vers un nouveau monde en emportant ${nb(relics)} relique${pl(relics, '', 's')}`,
        settled: (world) => `Un plateau que tu as gardé est devenu ton monde ${world}`,
        awake: (world) => `Ton monde ${world} est tout éveillé`,
        surveyed: (world) => `L’arpentage de ton monde ${world} est complet`,
        allFinds: (world) => `Toutes les trouvailles de ton monde ${world} sont réclamées`,
      },
      emptyDiary: 'Rien au journal pour l’instant. Les quotidiens ont leur propre onglet.',
      emptyDaily: 'Aucun quotidien terminé pour l’instant.',
      atlas: 'ATLAS',
      atlasNote: 'Le monde où tu es, à travers toutes les parties jouées dessus.',
      /**
       * LA FORME DE LA PARTIE (2026-09-13, décision de Marc, `PASS.md` P7.7).
       *
       * Chaque partie terminée garde neuf faits et la rangée dépliée en
       * montrait quatre. Les cinq autres sont la FORME de la partie, et son
       * propre commentaire cite Marc : « un “plein détail” de la partie ».
       * L’autre option était de les effacer pour récupérer 24,5 % du journal —
       * 0,45 % d’un espace de 5 Mo à trois cents parties. Marc a tranché :
       * on les imprime.
       *
       * `bigPop` porte DEUX nombres parce que le plus gros coup sans son
       * moment n’est que la moitié du fait : l’arc le dessine déjà et le
       * chiffre n’a jamais été dit.
       */
      detail: {
        placements: 'TUILES POSÉES',
        popped: 'TUILES RÉCOLTÉES',
        bigPop: 'PLUS GROS COUP',
        bigPopAt: (points, at) => `${nb(points)} · à ${pc(Math.round(at * 100))}`,
        claims: 'DESTINATIONS',
        quests: 'PRIMES',
      },
    },
    language: 'LANGUE',
    languages: { 'fr-CA': 'FRANÇAIS', en: 'ENGLISH' },
    appearance: 'APPARENCE',
    auto: 'AUTO',
    sound: 'SON',
    soundOn: 'Le son est allumé. Touche pour couper.',
    soundOff: 'Le son est coupé. Touche pour l’allumer.',
    menu: 'MENU',
    menuGroups: { play: 'JOUER', record: 'TON PARCOURS', device: 'CET APPAREIL' },
    luckPurse: (luck) => `CHANCE${D}: ${luck}. Ouvre la bourse.`,
    replayTutorial: 'REFAIRE LE TUTORIEL',
    details: 'DÉTAILS',
    theStory: 'L’HISTOIRE',
    theGoal: 'COMMENT ÇA MARCHE',
    howToPlay: 'COMMENT JOUER',
    perkFound: (name) => `UNE TROUVAILLE${D}: tu portes ${name} maintenant.`,
    woke: (what) => `ÉVEILLÉ${D}: ${what}`,
    theMap: 'LE SOL QUE TU AS PARCOURU',
    backToEnding: 'RETOUR À LA FIN',
    watchRun: 'REVOIR LA PARTIE',
    watchSkip: 'PASSER',
    watching: (step, of) => `Rediffusion · ${step} / ${of}`,
    camera: { flat: 'À PLAT', home: 'DÉFAUT', mine: 'MA VUE' },
    sharpness: {
      label: 'NETTETÉ',
      value: (scale) => `${fmt2(scale, 'fr-CA')}×`,
      note: 'Combien de l’écran le plateau dessine vraiment. Plus net, mais plus énergivore.',
    },
    board: {
      label: 'Le plateau',
      reach:
        'Les flèches promènent un repère sur le plateau et disent ce qu’il touche. Entrée fait ce qu’un doigt ferait sur cette case.',
      keys: {
        title: 'CLAVIER',
        move: `Flèches${D}: promène le repère, et dit ce qu’il touche.`,
        act: `Entrée ou Espace${D}: fait ce qu’un doigt ferait sur cette case.`,
        pan: `Majuscule et une flèche${D}: fait glisser le plateau.`,
        zoom: `+ et −${D}: plus près, plus loin.`,
        turn: `Q et E, ou Origine et Fin${D}: fait tourner le plateau.`,
        lean: `R et F, ou Page précédente et Page suivante${D}: incline la caméra.`,
        view: `0${D}: le bouton de vue, sans aller le chercher.`,
        cards: `1 à 8${D}: prend cette tuile dans la main.`,
        hold: `H${D}: mets la tuile choisie en RÉSERVE, ou reprends celle qui y est.`,
        undo: `U${D}: reprends ta dernière tuile.`,
        mouse:
          'Glisse avec le bouton droit, ou en tenant Majuscule, pour tourner et incliner. La roulette zoome.',
      },
    },
    resume: 'REPRENDRE',
    fromTerritories: (tiles) => `+${tiles} tuiles des territoires que tu tiens.`,
    gotIt: 'COMPRIS',
    cardNext: 'SUIVANT',
    newChip: 'NOUVEAU',
    thisDevice: 'CET APPAREIL',
    noStorage: `Ce navigateur ne garde rien${D}: ta partie ne survivra pas à la fermeture de l’onglet.`,
    backUp: 'SAUVEGARDER MES MONDES',
    restore: 'RESTAURER UNE SAUVEGARDE',
    restoreArmed: 'TOUT REMPLACER SUR CET APPAREIL?',
    resetAll: 'TOUT EFFACER',
    resetAllArmed: 'EFFACER TOUS LES MONDES?',
    restartArmed: 'FINIR CETTE PARTIE ET RECOMMENCER?',
    replayTutorialArmed: 'OUVRIR UN MONDE TUTORIEL? TES MONDES RESTENT COMME ILS SONT.',
    tutorialNoRoom: 'Les trois mondes sont pris. Libère-en un dans MONDES pour ouvrir le tutoriel.',
    newWorldArmed: (n) => `ABANDONNER LE MONDE ${nb(n)} ET TOUT SON TERRAIN?`,
    worlds: 'MES MONDES',
    worldN: (n) => `MONDE ${n}`,
    perksFound: 'ATOUTS TROUVÉS',
    noPerksYet: 'Aucun pour l’instant. Les trouvailles cachées sont là, dehors.',
    atlasRuns: 'PARTIES',
    atlasBest: 'MEILLEUR',
    atlasFarthest: 'PLUS LOIN',
    atlasKnown: 'CONNU',
    atlasTerritories: 'TERRITOIRES',
    atlasShrines: 'SANCTUAIRES',
    atlasFinds: 'TROUVAILLES',
    atlasUnlocked: 'DÉBLOQUÉ',
    survey: 'L’ARPENTAGE',
    surveyPays: (relics) => `+${nb(relics)} relique${pl(relics, '', 's')}`,
    thisWorld: 'CE MONDE',
    worldTally: (runs, best, reach) =>
      unsplit(
        `${nb(runs)} partie${pl(runs, '', 's')}`,
        `record ${nb(best)}`,
        `portée ${nb(reach)}`,
      ),
    emptyWorld: 'nouvelle partie',
    hereNow: 'tu es ici',
    which: {
      title: 'QUELLE PARTIE',
      nowWorld: `EN CE MOMENT${D}: TON PROPRE MONDE. Tout ce manuel s’applique.`,
      nowShared: `EN CE MOMENT${D}: UNE PARTIE PARTAGÉE. Rien de ce qui suit sur acheter ne s’applique ici.`,
      nowDaily: `EN CE MOMENT${D}: LE QUOTIDIEN. Rien de ce qui suit sur acheter ne s’applique ici.`,
      world:
        'TON MONDE est un des trois que cet appareil garde. Il se souvient d’une partie à l’autre, et se joue avec tout ce que tu as acheté et trouvé.',
      shared: `UNE PARTIE PARTAGÉE est un lien qui porte une graine. Le monde de quelqu’un d’autre, joué nu${D}: pas d’améliorations, pas d’atout. À la fin, tu peux garder le plateau comme l’un de tes mondes.`,
      daily:
        'LE QUOTIDIEN est un monde que tout le monde reçoit pour cette date. Joué nu, tes essais comptés, ton propre monde intact. À la fin, tu peux garder le plateau comme l’un de tes mondes.',
      howToShare: 'PARTAGER, à la fin d’une partie, transforme la tienne en un tel lien.',
      doorShared: 'Le plateau de quelqu’un d’autre, joué nu.',
      doorDaily: 'Un plateau, tout le monde, aujourd’hui. Joué nu.',
    },
    beginShared: 'COMMENCER · PARTIE PARTAGÉE',
    beginDaily: (day) => `COMMENCER LE QUOTIDIEN ${day}`,
    learnFirst: 'APPRENDRE D’ABORD',
    learnFirstNote: 'Première fois? Apprends sur un plateau d’essai, puis reviens à celui-ci.',
    pitch: 'Pose des tuiles, fais-les mûrir, récolte. Une partie dure quelques minutes.',
    cameByLink: 'Ce monde t’est arrivé par un lien. Il repart par le même chemin.',
    ending: {
      scored: (n) => `Partie terminée${D}: ${nb(n)} point${pl(n, '', 's')}`,
      newBest: 'NOUVEAU RECORD',
      shortOfBest: (n) => `${nb(n)} sous le record`,
      run: (n) => `PARTIE ${n}`,
      try: (n) => `ESSAI ${n}`,
      streak: (days) => `${nb(days)} JOURS D’AFFILÉE. Un nouveau plateau demain.`,
      comeBack: 'Un nouveau plateau demain.',
      tryAgain: 'REJOUER',
      continueInWorld: 'CONTINUER DANS MON MONDE',
      importInto: `GARDE CE PLATEAU COMME L’UN DE TES MONDES${D}:`,
      importKeeps:
        'Le terrain que tu as parcouru et les territoires que tu as réclamés te suivent. Le score et les reliques restent derrière, et les sanctuaires s’éveillent.',
      relicsBanked: (n) => `${nb(n)} ${pl(n, 'relique mise', 'reliques mises')} de côté`,
      firstRun:
        'Ta première partie est faite, et ton monde s’en souvient. LA BOUTIQUE plus bas dépense les reliques, et ce que tu achètes te suit dans chaque partie qui vient.',
      tutorialDone: 'TUTORIEL TERMINÉ',
      tutorialDoneNote: 'Tu connais l’essentiel. Le plateau du quotidien t’attend.',
      placements: 'POSES',
      popped: 'RÉCOLTES',
      biggestPop: 'PLUS GROSSE',
      biggestPopAt: (points, pct) => `${nb(points)} à ${pc(pct)}`,
      destinations: 'DESTINATIONS',
      bounties: 'PRIMES',
      none: '0',
    },
    camp: (ring) => `PARTIR DU CAMP · ton territoire le plus loin, anneau ${ring}`,
    stats: { tiles: 'TUILES', points: 'PTS', map: 'PORTÉE', cost: 'COÛT', left: 'RESTE' },
    flag: { on: 'ACTIVÉ', off: 'DÉSACTIVÉ', notBuilt: 'PAS ENCORE FAIT' },
    worn: 'PORTÉ',
    wear: 'PORTER',
    takeOff: 'RETIRER',
    maxed: 'AU MAX',
    buy: (name, price) => `Acheter ${name} pour ${nb(price)} reliques`,
    wearPerk: (name) => `Porter ${name}`,
    takeOffPerk: (name) => `Retirer ${name}`,
    maxedUpgrade: (name) => `${name}, au max`,
    relicsHeld: (n) => `${nb(n)} relique${pl(n, '', 's')}`,
    perksTally: (found, all) =>
      `${nb(found)} atout${pl(found, '', 's')} trouvé${pl(found, '', 's')} sur ${nb(all)}`,
    handEmpty: 'Ta main est vide. Touche une tuile en bas pour en prendre une.',
    lensOn: (ground) =>
      `Sol ${ground} dont on se souvient${D}: chaque parcelle connue est éclairée. Touche encore le brouillard pour lâcher.`,
    lensTile: (ground) =>
      `Chaque tuile ${ground} est éclairée. Garde le doigt sur l’une d’elles pour lâcher.`,
    holdHint: (ground) => `Garde le doigt sur une tuile pour éclairer chaque tuile ${ground}.`,
    lensOff: 'La lentille est éteinte.',
    lensClear: 'ÉTEINDRE',
    lensClearLabel: (ground) => `Éteindre la lentille ${ground}`,
    hintClose: 'Fermer cette explication',
    popClose: 'Fermer ce résultat',
    lensPanel: {
      buttonLabel: 'Ce que vaut le plateau, sol par sol',
      standing: 'EN PLACE',
      worth: (n) => `valeur ${d1(n)}`,
      tiles: (n) => `${n} tuile${pl(n, '', 's')}`,
      power: (n) => `pouvoir +${d1(n)}`,
      ripe: (count, worth) =>
        `${count} tuile${pl(count, '', 's')} mûre${pl(count, '', 's')} (${d1(worth)})`,
      ripeNone: 'rien de mûr',
      foot: 'Touche un sol pour tenir la lentille dessus. Touche-le encore pour lâcher.',
      rows: {
        share: 'Part du plateau',
        perTile: 'Valeur par tuile',
        pockets: 'Poches mûres',
        best: 'Meilleure poche',
        inHand: 'Dans ta main',
      },
      share: (pct) => pc(pct),
      best: (count, points) =>
        `${count} tuile${pl(count, '', 's')}${points === null ? '' : ` · ${nb(points)} pts`}`,
      tabs: { label: 'Ce sol', ground: 'LE SOL', price: 'LE PRIX' },
      hints: {
        share: 'Ce que ce sol pèse dans tout ce qui tient sur le plateau.',
        perTile: `Sa valeur, répartie sur ses tuiles${D}: ce qu’une d’elles ajoute à une poche.`,
        pockets: 'Les poches mûres où ce sol se trouve. Une poche peut mêler les sols.',
        best: 'La meilleure de ces poches, entière, au prix que RÉCOLTER paierait maintenant.',
        inHand: 'Les tuiles de ce sol dans ta main et ta réserve, pas encore posées.',
      },
      sum: {
        title: 'La meilleure poche, si tu la récoltes maintenant',
        none: `Rien de mûr sur ce sol. Voici comment une poche se paie${D}:`,
        unknown: '?',
        worth: 'Valeur',
        size: (count) => `Bonus de taille, ${count} tuile${pl(count, '', 's')}`,
        sizeAny: 'Bonus de taille',
        distance: 'Distance',
        placing: 'Pour la pose',
        jackpot: 'Gros lot rare',
        bounty: 'Prime',
        caravan: 'Caravane',
        perPop: 'Payé par récolte',
        points: 'Points',
        hints: {
          worth:
            'La valeur de chaque tuile de la poche, additionnée. Une tuile gagne 1 par voisine de son sol, plus le pouvoir de son sol, et davantage si elle est rare ou posée sur son propre terrain.',
          size: (pct, cap) =>
            `${pc(pct)} de plus pour chaque tuile après la première.${cap > 0 ? ` Compté jusqu’à ${cap} tuiles.` : ''}`,
          distance: (step, cap) =>
            `×${D}1, plus 1 tous les ${step} anneaux entre la poche et l’endroit où la partie a commencé, en moyenne.${cap > 0 ? ` Au plus ×${D}${cap}.` : ''}`,
          placing: (pct) =>
            `${pc(pct)} de la valeur, payée en plus. Ni la taille ni la distance ne la multiplient.`,
          jackpot: (rate) =>
            `La valeur des tuiles magiques et uniques de la poche, ×${D}${d1(rate)}.`,
          bounty:
            'La prime en cours, touchée, parce que cette poche est assez grande et assez proche.',
          caravan:
            'La caravane demandait une poche de cette taille, et celle-ci est la première à répondre.',
          perPop: (pct) => `Chaque récolte paie ${pc(pct)} du prix calculé au-dessus.`,
          points: 'Ce que RÉCOLTER paie pour cette poche, arrondi vers le bas.',
        },
      },
      equals: (n) => `= ${nb(n)} pts`,
    },
    newVersion: 'NOUVELLE VERSION · TOUCHER POUR CHARGER',
    install: 'INSTALLER ASHWAKE',
    openFull: 'OUVRIR LE JEU COMPLET',
    handInstall: `Ashwake sur ton écran d’accueil${D}: touche Partager dans Safari, puis Sur l’écran d’accueil.`,
    backUpNote:
      'Tes mondes vivent seulement sur ce téléphone. SAUVEGARDER, dans les RÉGLAGES, les met à l’abri.',
    inApp:
      'Tu es dans le navigateur d’une autre application, et ton monde risque de ne pas être gardé ici. Ouvre cette page dans Safari ou Chrome pour le garder.',
    share: 'PARTAGER',
    copied: 'COPIÉ',
    shareFailed: 'PARTAGE IMPOSSIBLE',
    crash: {
      broke:
        'Quelque chose a brisé. Ta partie est sauvegardée. CONTINUER si le jeu fonctionne encore en dessous, RECHARGER sinon.',
      boardLost:
        'Le plateau a cessé de dessiner. Cet appareil a repris sa mémoire graphique et ne l’a pas rendue. Ta partie est sauvegardée. Recharge la page pour retrouver le plateau.',
      noWebgl:
        'Ashwake a besoin de WebGL pour dessiner son plateau, et ce navigateur ne l’a pas ou l’a désactivé. Essaie Safari ou Chrome, ou réactive l’accélération matérielle.',
      seen: (n) => `vu ×${n}`,
      continue: 'CONTINUER',
      reload: 'RECHARGER',
      send: 'ENVOYER LE RAPPORT',
      sending: 'ENVOI…',
      sent: 'ENVOYÉ, merci',
      sendFailed: 'PAS DE CONNEXION, réessaie ou copie',
      copy: 'COPIER LE RAPPORT',
      selectAbove: 'SÉLECTIONNE LE TEXTE CI-DESSUS',
      lastError: 'DERNIÈRE ERREUR',
      noError: 'Rien n’a brisé sur cet appareil.',
    },
    privacy: `Rien ne quitte ton téléphone${D}: pas de compte, pas d’analytique, pas de serveur. Partager n’envoie que ce que tu vois dans la feuille de partage, et un rapport de plantage seulement si tu touches ENVOYER LE RAPPORT.`,
    builtBy: 'Conçu par marc.portal',
    notices: 'Polices et icônes : les mentions',
  },
  payout: {
    byColour: 'PAR COULEUR',
    byRarity: 'PAR RARETÉ',
    bySource: 'PAR SOURCE',
    rarity: { common: 'COMMUNE', magic: 'MAGIQUE', unique: 'UNIQUE' },
    source: {
      matches: 'VOISINES PAREILLES',
      power: 'POUVOIR DE COULEUR',
      rare: 'TUILES RARES',
      native: 'TERRE NATALE',
      pocket: 'TAILLE DE LA POCHE',
      distance: 'DISTANCE',
      bounty: 'PRIMES',
      caravan: 'CARAVANE',
    },
    sites: 'SITES RÉCLAMÉS',
    arc: 'LA COURBE DE LA PARTIE',
    pops: 'RÉCOLTES',
    reachBonus: (reach, per) => `PORTÉE ${reach} × ${per}`,
    claimBonus: (claims, per) => `RÉCLAMÉS ${claims} × ${per}`,
    total: 'TOTAL',
  },
};
