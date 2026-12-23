import { STAGE_COUNT } from './config.js';

const stage = (name, theme, critters, veggies, bossKind, bossName) => ({ name, theme, critters, veggies, boss: { kind: bossKind, name: bossName } });

const SIGNATURE_THROWABLES = [
  'clover', 'acorn', 'lilypad', 'gourd', 'sunflower', 'pinecone', 'dango', 'moon', 'snowball', 'lollipop',
  'starfish', 'wateringcan', 'honeypot', 'dumpling', 'cartridge', 'rubberduck', 'toadstool', 'apple', 'icecube', 'cactus',
  'crystal', 'umbrella', 'anchor', 'popcorn', 'planet', 'lightning', 'mudball', 'lantern', 'snowflake', 'ketchup',
  'pollen', 'egg', 'lotus', 'lemonade', 'candycorn', 'teacup', 'bananapeel', 'leaf', 'beachball', 'gear',
  'cheese', 'taco', 'hibiscus', 'pillow', 'bubble', 'milk', 'potion', 'coconut', 'mitten', 'fireball',
  'riceball', 'cottoncandy', 'seed', 'boomerang', 'pearl', 'rose', 'bell', 'feather', 'macaron', 'teddy',
];
export const CLASSIC_THROWABLES = ['shoe', 'tomato'];

export const STAGES = [
  stage('CLOVER MEADOW', 'meadow', ['bunny'], ['carrot'], 'bunny', 'MEGA BUN'),
  stage('ACORN WOODS', 'woods', ['squirrel'], ['mushroom'], 'squirrel', 'SIR NUTSALOT'),
  stage('LILY POND', 'pond', ['frog'], ['peapod'], 'frog', 'KING CROAK'),
  stage('PUMPKIN PATCH', 'pumpkin', ['hedgehog'], ['pumpkin'], 'hedgehog', 'PRICKLES'),
  stage('SUNFLOWER HILL', 'sunflower', ['mouse'], ['corn'], 'mouse', 'CHEDDAR CHAMP'),
  stage('MISTY BLUFFS', 'bluffs', ['raccoon'], ['radish'], 'raccoon', 'BANDIT BOSS'),
  stage('SAKURA GROVE', 'sakura', ['fox'], ['eggplant'], 'fox', 'KITSUNE QUEEN'),
  stage('TWILIGHT GLEN', 'twilight', ['owl'], ['onion'], 'owl', 'PROFESSOR HOOT'),
  stage('SNOWDROP PINES', 'snow', ['bear'], ['broccoli'], 'bear', 'GRAND BRUIN'),
  stage('CANDY SUNSET', 'candy', ['fawn', 'bunny'], ['strawberry', 'carrot'], 'strawberry', 'BERRY DUCHESS'),
  stage('SEASHELL SHORE', 'beach', ['crab'], ['peapod', 'strawberry'], 'crab', 'CAPTAIN PINCH'),
  stage('VEGGIE GARDEN', 'garden', ['bunny', 'mouse'], ['carrot', 'radish'], 'carrot', 'COLONEL CARROT'),
  stage('HONEY HOLLOW', 'honey', ['bee'], ['corn', 'pumpkin'], 'bee', 'QUEEN BUZZ'),
  stage('BAMBOO THICKET', 'bamboo', ['panda'], ['peapod', 'eggplant'], 'panda', 'MASTER BAO'),
  stage('PIXEL ARCADE', 'arcade', ['controller', 'invader'], [], 'controller', 'PLAYER TWO'),
  stage('DUCKLING CREEK', 'creek', ['duck', 'frog'], ['onion'], 'duck', 'ADMIRAL QUACK'),
  stage('MUSHROOM HOLLOW', 'fungus', ['mouse', 'hedgehog'], ['mushroom'], 'mushroom', 'KING TRUFFLE'),
  stage('AUTUMN ORCHARD', 'orchard', ['squirrel', 'hedgehog'], ['pumpkin', 'potato'], 'pumpkin', 'LORD GOURD'),
  stage('PENGUIN GLACIER', 'glacier', ['penguin'], ['broccoli'], 'penguin', 'SIR WADDLES'),
  stage('CHILI CANYON', 'canyon', ['raccoon', 'fox'], ['pepper'], 'pepper', 'EL PICANTE'),
  stage('CRYSTAL CAVERN', 'cavern', ['owl', 'mouse'], ['radish', 'onion'], 'radish', 'RUBY RADISH'),
  stage('RAINY FIELDS', 'rainy', ['frog', 'duck'], ['potato'], 'potato', 'SPUDSWORTH'),
  stage('MOONLIT BAY', 'bay', ['crab', 'penguin'], ['peapod'], 'peapod', 'THE POD PIRATES'),
  stage('CORN MAZE', 'cornmaze', ['mouse', 'squirrel'], ['corn', 'pumpkin'], 'corn', 'MAIZE MAESTRO'),
  stage('STARLIGHT GALAXY', 'space', ['invader', 'controller'], ['eggplant'], 'invader', 'ZORP SUPREME'),
  stage('CLOUD KINGDOM', 'clouds', ['bunny', 'owl', 'bee'], ['onion'], 'onion', 'ONIONELLA'),
  stage('BROCCOLI BOG', 'swamp', ['frog', 'duck'], ['broccoli', 'peapod'], 'broccoli', 'BROCCOLORD'),
  stage('LANTERN FESTIVAL', 'festival', ['fox', 'panda'], ['eggplant', 'strawberry'], 'eggplant', 'AUBERGINE ACE'),
  stage('AURORA TUNDRA', 'aurora', ['fawn', 'bear', 'penguin'], ['potato'], 'fawn', 'STARFAWN'),
  stage('SUNNY SUMMIT', 'summit', ['fox', 'bear', 'panda', 'crab', 'invader'], ['tomato', 'pepper', 'carrot'], 'tomato', 'TOMATO TYRANT'),
  stage('BUMBLEBEE BLOSSOMS', 'bumble', ['bee', 'ladybug'], ['strawberry'], 'ladybug', 'LADY DOTS'),
  stage('FARMYARD FUN', 'farm', ['pig', 'chick', 'sheep'], ['cabbage'], 'pig', 'SIR OINKS'),
  stage('KOI GARDEN', 'koi', ['koi', 'turtle'], ['cherry'], 'koi', 'LADY KOI'),
  stage('LEMON GROVE', 'citrus', ['chick', 'ladybug'], ['lemon'], 'lemon', 'SOUR SIRE'),
  stage('HAUNTED HOLLOW', 'haunted', ['bat', 'ghost'], ['garlic'], 'ghost', 'BOO BARON'),
  stage('TEA PARTY LAWN', 'teaparty', ['hamster', 'sheep', 'teapot'], ['cherry'], 'teapot', 'MADAM TEAPOT'),
  stage('BANANA JUNGLE', 'jungle', ['sloth', 'butterfly'], ['banana'], 'banana', 'TOP BANANA'),
  stage('MOSSY GARDEN', 'mossy', ['snail', 'ladybug'], ['cabbage'], 'snail', 'SHELLDON'),
  stage('ICE FLOE SEA', 'icefloe', ['seal', 'penguin'], ['potato'], 'seal', 'SEALVESTER'),
  stage('ROBOT FACTORY', 'factory', ['robot', 'controller'], [], 'robot', 'MEGA BOLT'),
  stage('GRAPE VINEYARD', 'vineyard', ['hamster', 'fox'], ['grape'], 'grape', 'GRAPE DUKE'),
  stage('DESERT OASIS', 'oasis', ['turtle', 'chick'], ['avocado'], 'avocado', 'GUAC GENERAL'),
  stage('BUTTERFLY BOWER', 'bower', ['butterfly', 'bee'], ['cherry'], 'butterfly', 'MONARCHA'),
  stage('SLEEPY CANOPY', 'canopy', ['sloth', 'koala'], ['banana'], 'sloth', 'SNOOZEY'),
  stage('AXOLOTL LAGOON', 'lagoon', ['axolotl', 'koi'], ['peapod'], 'axolotl', 'AXEL LOTL'),
  stage('MOO MEADOWS', 'pasture', ['cow', 'sheep'], ['corn'], 'cow', 'MOOGARET'),
  stage('GARLIC GROTTO', 'grotto', ['bat', 'snail'], ['garlic'], 'garlic', 'COUNT GARLIC'),
  stage('PINEAPPLE ISLAND', 'island', ['turtle', 'crab'], ['pineapple'], 'pineapple', 'KING PINA'),
  stage('SNOW FORT', 'snowfort', ['snowman', 'seal', 'penguin'], ['broccoli'], 'snowman', 'FROSTY FLUFF'),
  stage("DRAGON'S CASTLE", 'castle', ['dragon', 'bat'], ['pepper'], 'dragon', 'EMBERWING'),
  stage('RICE TERRACES', 'terrace', ['chick', 'pig'], ['cabbage'], 'cabbage', 'CABBAGE KHAN'),
  stage('CHERRY CARNIVAL', 'carnival', ['hamster', 'unicorn'], ['cherry'], 'cherry', 'CHERRY TWINS'),
  stage('HAMSTER BURROW', 'burrow', ['hamster', 'snail'], ['potato'], 'hamster', 'HAMSTERDAM'),
  stage('GUM TREE FOREST', 'eucalyptus', ['koala', 'sloth'], ['avocado'], 'koala', 'KOALAFIED'),
  stage('TURTLE REEF', 'reef', ['turtle', 'koi', 'crab'], ['peapod'], 'turtle', 'ELDER SHELLY'),
  stage('ROSE GARDEN', 'rosegarden', ['mole', 'ladybug', 'butterfly'], ['strawberry'], 'mole', 'SIR DIGSBY'),
  stage('BAT BELFRY', 'belfry', ['bat', 'ghost'], ['grape'], 'bat', 'VAMPURR'),
  stage('SUNRISE COOP', 'coop', ['chick', 'cow'], ['corn'], 'chick', 'GENERAL PEEP'),
  stage('RAINBOW CLOUDLAND', 'rainbow', ['unicorn', 'butterfly', 'robot'], ['lemon'], 'unicorn', 'PRISMA'),
  stage('DREAMLAND', 'dreamland', ['sheep', 'unicorn', 'dragon', 'bee'], ['cherry', 'grape', 'pineapple'], 'sheep', 'THE DREAM SHEEP'),
];

if (STAGES.length !== STAGE_COUNT || SIGNATURE_THROWABLES.length !== STAGE_COUNT) throw new Error('Stage table out of sync with STAGE_COUNT');

STAGES.forEach((entry, index) => {
  entry.throwable = SIGNATURE_THROWABLES[index];
});

export const ALL_THROWABLES = [...CLASSIC_THROWABLES, ...SIGNATURE_THROWABLES];

export const CRITTER_KINDS = [
  'bunny', 'squirrel', 'frog', 'hedgehog', 'mouse', 'raccoon', 'fox', 'owl', 'bear', 'fawn', 'crab', 'bee', 'panda', 'duck', 'penguin',
  'mole', 'dragon', 'koi', 'hamster', 'sheep', 'pig', 'cow', 'chick', 'seal', 'turtle', 'snail', 'butterfly', 'unicorn', 'axolotl', 'sloth', 'koala', 'bat', 'ladybug',
];
export const VEGGIE_KINDS = [
  'carrot', 'mushroom', 'peapod', 'pumpkin', 'corn', 'radish', 'eggplant', 'onion', 'broccoli', 'tomato', 'strawberry', 'pepper', 'potato',
  'banana', 'grape', 'lemon', 'avocado', 'garlic', 'cabbage', 'pineapple', 'cherry',
];
export const GIZMO_KINDS = ['controller', 'invader', 'robot', 'ghost', 'snowman', 'teapot'];
export const ENEMY_KINDS = [...CRITTER_KINDS, ...VEGGIE_KINDS, ...GIZMO_KINDS];

export function phaseCountForStage(stageIndex) {
  return 3 + Math.floor(stageIndex / 4);
}

export function phasePlan(stageIndex) {
  return Array.from({ length: phaseCountForStage(stageIndex) }, (_, i) => (i % 2 === 0 ? 'offense' : 'defense'));
}

export function enemyKindsForStage(stageIndex) {
  const { critters, veggies } = STAGES[stageIndex];
  return [...critters, ...veggies];
}
