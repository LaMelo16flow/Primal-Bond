// Primal Bond — English / French text
const STR = {
  en: {
    subtitle: 'Bond with the broken legends.',
    newGame: 'New Game', continue: 'Continue',
    controlsHint: 'WASD / arrows: move · Mouse drag: camera · 1–4: Kin moves · Space: dodge · Q: call back · F: Tether strike · R: call Echo · E: talk / bond · Esc: menu',
    createTitle: 'Create your tamer', name: 'Name', gender: 'Gender', skin: 'Skin tone',
    hairStyle: 'Hair style', hairColor: 'Hair color', outfit: 'Outfit color', begin: 'Begin',
    boy: 'Boy', girl: 'Girl', short: 'Short', long: 'Long', spiky: 'Spiky', bun: 'Bun',
    chooseStarter: 'Choose your partner', choose: 'Choose',
    calmTag: 'CALM — press E to bond', calmPurify: 'CALM — press E to purify', tether: 'TETHER', dodgeBtn: 'Dodge', backBtn: 'Back', tetherBtn: 'Tether',
    resonance: 'RESONANCE', resonanceHint: 'Tap (Space / E / screen) when the rings meet',
    menu: 'Menu', save: 'Save', close: 'Close', saved: 'Game saved',
    lv: 'Lv', talk: 'E: Talk', bond: 'E: Bond', purify: 'E: Purify', rest: 'E: Rest',
    bonded: '{kin} bonded with you!', fled: '{kin} fled…', fainted: '{kin} is exhausted!',
    levelUp: '{kin} reached level {lv}!', superEff: 'Strong!', weakEff: 'Weak…',
    resFail: 'The bond did not take…', purified: 'The darkness lifts from {kin}!',
    allFainted: 'Your Kin are exhausted. You wake at the lighthouse…',
    sentToSanctuary: '{kin} went to the Sanctuary (party full).',
    healed: 'Your Kin are fully rested.', partyFull: 'Party full',
    switchTo: 'Go, {kin}!', tetherReady: 'Tether ready! (F)', tetherStrike: 'TETHER STRIKE!',
    wildAppears: 'A wild {kin} attacks!', hollowAppears: 'A Hollow {kin}!',
    trust: 'Trust', sanctuary: 'Sanctuary',
    awakenNeedShards: '{kin} is ready to Awaken, but needs {n} Primal Shards.',
    awakenAsk: '{kin} is resonating with {primal}… A piece of the old Primal wants to return.',
    awakenPathQ: 'How will {kin} awaken?', calmPath: 'Calm: protect and heal', furyPath: 'Fury: strike and overwhelm', notYet: 'Not yet',
    awakenAsk2: '{kin} resonates with {primal} again. Its full Awakening is near.', awakenYes: 'Awaken it',
    awakenLater: 'You can Awaken it later from the menu.', awakened: '{kin} awakened as {next}!',
    calmDesc: '{kin} chose calm. Its crystals hum softly, like a promise kept.', furyDesc: '{kin} chose fury. Old anger burns along its seams.',
    grewMove: '{kin} learned {move}!',
    noEcho: 'Bond with another Kin to call an Echo.', echoNoTarget: 'Echoes only answer in battle.', echoCalled: '{kin} answers as an Echo!',
    shardGot: 'Primal Shard found! ({n})', firstEcho: '{kin} is your Echo now. Press R (or Echo) in battle to call it.',
    makePartner: 'Partner', makeEcho: 'Echo', awakenBtn: 'Awaken', partner: 'Partner', echo: 'Echo',
    calmName: 'Calm', furyName: 'Fury', awakenNext: 'Awakens at level {lv}, trust {tr}, {sh} shard(s)', awakenMax: 'Fully awakened',
    shards: 'Primal Shards', stepsIn: '{kin} steps in!', echoKey: 'R: call Echo', echoBtn: 'Echo',
    growBtn: 'Grow', growNext: 'Grows at level {lv} with trust {tr}', formMax: 'Fully grown',
    growAsk: '{kin} is glowing… It is ready to grow up!', growYes: 'Let it grow into {next}', growNo: 'Not yet',
    growLater: 'You can let it grow later from the menu.', grew: '{kin} grew into {next}!',
    grewMove: '{kin} learned {move}!', grewType: '{kin} gained the {type} type!',
    obj_wake: 'Talk to Maren', obj_starter: 'Choose your partner Kin',
    obj_hollow: 'Calm the Hollow Kin on the beach', obj_maren2: 'Return to Maren at the lighthouse',
    obj_bond: 'Bond with Kin on the coast ({n}/2)', obj_done: 'The north path to the Thornwood is open (coming in v0.2)',
    // characters
    maren: 'Maren', odo: 'Odo the fisher', pip: 'Pip', scout: 'Covenant Scout',
    d_wake: [
      'Ah, {name}. Up before the gulls again.',
      'Your mother asked me to give you something. She couldn\'t bring herself to do it.',
    ],
    d_bell: ['That bell… Hollow Kin, on the beach!', 'You can\'t face it with bare hands. Take one of my Kin. Choose, quickly!'],
    d_afterStarter: [
      '{kin} trusts you already. Strange… wild Kin were always calm around your family.',
      'Listen: calm it, don\'t destroy it. A Hollow Kin is in pain, not evil. Wear it down until it stops fighting, then reach for it.',
    ],
    d_return: [
      'You calmed a Hollow Kin… Elara could do that too.',
      'This is what your mother couldn\'t give you. Elara\'s last letter. It came from the Thornwood, five years ago.',
      'The League says she\'s dead. I\'ve never believed it.',
    ],
    d_whyQ: 'Why do you want to find her?',
    d_whyA: ['Because she\'s my sister.', 'Because someone has to learn the truth.', 'I\'m not sure yet.'],
    d_whyR: [
      'Then hold on to that. It will be tested.',
      'Truth… careful, {name}. Some truths are buried for a reason. Not good reasons. But reasons.',
      'Honest. Most people pretend to know.',
    ],
    d_license: [
      'Here: a tamer\'s license. Bond with the Kin of the coast and grow strong together.',
      'When you\'re ready, the north path leads to the Thornwood. Come back to me anytime to rest.',
    ],
    d_rest: ['Rest a while. Your Kin need it as much as you do.'],
    d_maren_end: ['The Thornwood is waiting. Be careful, {name}. And… come back.'],
    d_odo: [
      'Third Hollow attack this month. My grandfather said they used to come once in a lifetime.',
      'Something is pulling at the Kin. You can see it in their eyes before they turn.',
    ],
    d_pip: ['Is it true your family can talk to Kin? My Kin is a rock. I named it Rock.', 'It doesn\'t do anything. I love it.'],
    d_scout: [
      'Hold it, kid. Iron Covenant. We\'re scouting for Hollow Kin.',
      'You calmed one with a bond? Cute. Next time it turns, it\'ll take your village with it.',
      'Director Voss has a cleaner answer. A Chain doesn\'t panic. A Chain doesn\'t betray you.',
    ],
    d_scoutQ: 'What do you say?',
    d_scoutA: ['A Chained Kin isn\'t saved. It\'s silenced.', 'Maybe you\'re right…'],
    d_scoutR: ['Talk to me after you\'ve buried someone. Then we\'ll see what you believe.', 'Smart kid. The Covenant is always recruiting.'],
    d_purifiedBond: ['The Thalossk looks at you, no longer afraid. Its coral glows a calm blue. It wants to come with you.'],
  },
  fr: {
    subtitle: 'Lie-toi aux légendes brisées.',
    newGame: 'Nouvelle partie', continue: 'Continuer',
    controlsHint: 'ZQSD / flèches : bouger · Glisser la souris : caméra · 1–4 : attaques · Espace : esquive · A : rappel · F : Frappe Lien · R : appeler l\'Écho · E : parler / lier · Échap : menu',
    createTitle: 'Crée ton dresseur', name: 'Nom', gender: 'Genre', skin: 'Teint',
    hairStyle: 'Coiffure', hairColor: 'Couleur des cheveux', outfit: 'Couleur de tenue', begin: 'Commencer',
    boy: 'Garçon', girl: 'Fille', short: 'Courts', long: 'Longs', spiky: 'Hérissés', bun: 'Chignon',
    chooseStarter: 'Choisis ton partenaire', choose: 'Choisir',
    calmTag: 'CALME — appuie sur E pour te lier', calmPurify: 'CALME — appuie sur E pour purifier', tether: 'LIEN', dodgeBtn: 'Esquive', backBtn: 'Rappel', tetherBtn: 'Lien',
    resonance: 'RÉSONANCE', resonanceHint: 'Touche (Espace / E / écran) quand les cercles se rejoignent',
    menu: 'Menu', save: 'Sauvegarder', close: 'Fermer', saved: 'Partie sauvegardée',
    lv: 'Niv', talk: 'E : Parler', bond: 'E : Se lier', purify: 'E : Purifier', rest: 'E : Se reposer',
    bonded: '{kin} s\'est lié à toi !', fled: '{kin} s\'est enfui…', fainted: '{kin} est épuisé !',
    levelUp: '{kin} passe au niveau {lv} !', superEff: 'Efficace !', weakEff: 'Peu efficace…',
    resFail: 'Le lien n\'a pas pris…', purified: 'Les ténèbres quittent {kin} !',
    allFainted: 'Tes Kin sont épuisés. Tu te réveilles au phare…',
    sentToSanctuary: '{kin} est parti au Sanctuaire (équipe pleine).',
    healed: 'Tes Kin sont reposés.', partyFull: 'Équipe pleine',
    switchTo: 'À toi, {kin} !', tetherReady: 'Lien prêt ! (F)', tetherStrike: 'FRAPPE LIEN !',
    wildAppears: 'Un {kin} sauvage attaque !', hollowAppears: 'Un {kin} Creux !',
    trust: 'Confiance', sanctuary: 'Sanctuaire',
    awakenNeedShards: '{kin} est prêt à s\'Éveiller, mais il faut {n} Éclats Primaux.',
    awakenAsk: '{kin} entre en résonance avec {primal}… Un fragment de l\'ancien Primal veut revenir.',
    awakenPathQ: 'Comment {kin} va-t-il s\'éveiller ?', calmPath: 'Calme : protéger et soigner', furyPath: 'Fureur : frapper et submerger', notYet: 'Pas encore',
    awakenAsk2: '{kin} résonne encore avec {primal}. Son Éveil complet approche.', awakenYes: 'L\'éveiller',
    awakenLater: 'Tu pourras l\'Éveiller plus tard depuis le menu.', awakened: '{kin} s\'est éveillé en {next} !',
    calmDesc: '{kin} a choisi le calme. Ses cristaux vibrent doucement, comme une promesse tenue.', furyDesc: '{kin} a choisi la fureur. Une vieille colère brûle dans ses fissures.',
    grewMove: '{kin} a appris {move} !',
    noEcho: 'Lie-toi à un autre Kin pour appeler un Écho.', echoNoTarget: 'Les Échos ne répondent qu\'en combat.', echoCalled: '{kin} répond en Écho !',
    shardGot: 'Éclat Primal trouvé ! ({n})', firstEcho: '{kin} est ton Écho. Appuie sur R (ou Écho) en combat pour l\'appeler.',
    makePartner: 'Partenaire', makeEcho: 'Écho', awakenBtn: 'Éveiller', partner: 'Partenaire', echo: 'Écho',
    calmName: 'Calme', furyName: 'Fureur', awakenNext: 'S\'éveille au niveau {lv}, confiance {tr}, {sh} éclat(s)', awakenMax: 'Pleinement éveillé',
    shards: 'Éclats Primaux', stepsIn: '{kin} prend le relais !', echoKey: 'R : appeler l\'Écho', echoBtn: 'Écho',
    growBtn: 'Grandir', growNext: 'Grandit au niveau {lv} avec {tr} de confiance', formMax: 'Forme adulte',
    growAsk: '{kin} brille… Il est prêt à grandir !', growYes: 'Le laisser devenir {next}', growNo: 'Pas encore',
    growLater: 'Tu pourras le faire grandir plus tard depuis le menu.', grew: '{kin} est devenu {next} !',
    grewMove: '{kin} a appris {move} !', grewType: '{kin} a gagné le type {type} !',
    obj_wake: 'Parle à Maren', obj_starter: 'Choisis ton Kin partenaire',
    obj_hollow: 'Calme le Kin Creux sur la plage', obj_maren2: 'Retourne voir Maren au phare',
    obj_bond: 'Lie-toi à des Kin de la côte ({n}/2)', obj_done: 'Le chemin nord vers la Forêt d\'Épines est ouvert (arrive en v0.2)',
    maren: 'Maren', odo: 'Odo le pêcheur', pip: 'Pip', scout: 'Éclaireur du Pacte',
    d_wake: [
      'Ah, {name}. Encore debout avant les mouettes.',
      'Ta mère m\'a demandé de te donner quelque chose. Elle n\'a pas eu la force de le faire.',
    ],
    d_bell: ['Cette cloche… Des Kin Creux, sur la plage !', 'Tu ne peux pas y aller les mains vides. Prends un de mes Kin. Choisis, vite !'],
    d_afterStarter: [
      '{kin} te fait déjà confiance. Étrange… les Kin sauvages ont toujours été calmes près de ta famille.',
      'Écoute : calme-le, ne le détruis pas. Un Kin Creux souffre, il n\'est pas mauvais. Épuise-le jusqu\'à ce qu\'il arrête de se battre, puis tends-lui la main.',
    ],
    d_return: [
      'Tu as calmé un Kin Creux… Elara savait le faire, elle aussi.',
      'Voici ce que ta mère n\'a pas pu te donner. La dernière lettre d\'Elara. Elle venait de la Forêt d\'Épines, il y a cinq ans.',
      'La Ligue dit qu\'elle est morte. Je ne l\'ai jamais cru.',
    ],
    d_whyQ: 'Pourquoi veux-tu la retrouver ?',
    d_whyA: ['Parce que c\'est ma sœur.', 'Parce que quelqu\'un doit connaître la vérité.', 'Je ne sais pas encore.'],
    d_whyR: [
      'Alors accroche-toi à ça. Ce sera mis à l\'épreuve.',
      'La vérité… prudence, {name}. Certaines vérités sont enterrées pour une raison. Pas une bonne. Mais une raison.',
      'C\'est honnête. La plupart font semblant de savoir.',
    ],
    d_license: [
      'Tiens : une licence de dresseur. Lie-toi aux Kin de la côte et devenez forts ensemble.',
      'Quand tu seras prêt, le chemin du nord mène à la Forêt d\'Épines. Reviens me voir pour te reposer.',
    ],
    d_rest: ['Repose-toi un peu. Tes Kin en ont autant besoin que toi.'],
    d_maren_end: ['La Forêt d\'Épines t\'attend. Sois prudent, {name}. Et… reviens.'],
    d_odo: [
      'Troisième attaque de Kin Creux ce mois-ci. Mon grand-père disait qu\'on en voyait une par vie.',
      'Quelque chose attire les Kin. On le voit dans leurs yeux avant qu\'ils basculent.',
    ],
    d_pip: ['C\'est vrai que ta famille parle aux Kin ? Mon Kin est un caillou. Il s\'appelle Caillou.', 'Il ne fait rien. Je l\'adore.'],
    d_scout: [
      'Halte, gamin. Pacte de Fer. On cherche des Kin Creux.',
      'Tu en as calmé un avec un lien ? Mignon. La prochaine fois qu\'il bascule, il emportera ton village.',
      'Le Directeur Voss a une solution plus propre. Une Chaîne ne panique pas. Une Chaîne ne trahit pas.',
    ],
    d_scoutQ: 'Que réponds-tu ?',
    d_scoutA: ['Un Kin enchaîné n\'est pas sauvé. Il est réduit au silence.', 'Tu as peut-être raison…'],
    d_scoutR: ['Reparle-moi quand tu auras enterré quelqu\'un. On verra ce que tu crois.', 'Malin, le gamin. Le Pacte recrute toujours.'],
    d_purifiedBond: ['Le Thalossk te regarde, sans peur. Son corail brille d\'un bleu apaisé. Il veut venir avec toi.'],
  },
};

let lang = 'en';
try { lang = localStorage.getItem('pb_lang') || (navigator.language || 'en').slice(0, 2); } catch (e) {}
if (!STR[lang]) lang = 'en';

export function getLang() { return lang; }
export function setLang(l) {
  if (!STR[l]) return;
  lang = l;
  try { localStorage.setItem('pb_lang', l); } catch (e) {}
  applyDom();
}
export function t(key, vars = {}) {
  let s = STR[lang][key] ?? STR.en[key] ?? key;
  if (typeof s === 'string') return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  return s.map(x => x.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? ''));
}
export function applyDom() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('button.lang').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
}
