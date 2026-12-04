import type { HeroId, MapId, MetaUpgradeId, PassiveId, WeaponId } from './types';

export type SpriteName =
  | 'archer'
  | 'guard'
  | 'knight'
  | 'acolyte'
  | 'vanguard'
  | 'slime'
  | 'slimeAsh'
  | 'slimeFog'
  | 'wasp'
  | 'mage'
  | 'golem'
  | 'treantBoss'
  | 'crimsonBoss'
  | 'boss'
  | 'bomber'
  | 'shieldman'
  | 'leech'
  | 'mender'
  | 'overlord'
  | 'bat'
  | 'wraith'
  | 'skeleton'
  | 'spider'
  | 'bellTower'
  | 'lavaForge'
  | 'crystalNode'
  | 'iconShield'
  | 'torch'
  | 'torchOut'
  | 'gem'
  | 'coin'
  | 'heart'
  | 'chest'
  | 'magnet'
  | 'xbow'
  | 'saw'
  | 'bolt'
  | 'nova'
  | 'seeker'
  | 'mine'
  | 'lance'
  | 'flail'
  | 'lamp'
  | 'bignbow'
  | 'bloodsaw'
  | 'lightweb'
  | 'sunring'
  | 'soulstorm'
  | 'bloodedge'
  | 'mineEvo'
  | 'lanceEvo'
  | 'flailEvo'
  | 'lampEvo'
  | 'arrow'
  | 'orbRed'
  | 'orbDark'
  | 'wall'
  | 'banner'
  | 'leaf'
  | 'spikeOff'
  | 'spikeOn'
  | 'bones'
  | 'tree'
  | 'shroom'
  | 'pew'
  | 'candelabra'
  | 'statue'
  | 'stainedGlass'
  | 'coffin'
  | 'crystalTeal'
  | 'crystalAmber'
  | 'stalagmite'
  | 'minecart'
  | 'lantern'
  | 'anvil'
  | 'furnace'
  | 'ventOff'
  | 'ventOn'
  | 'lavaRock'
  | 'snowPine'
  | 'iceSpike'
  | 'snowMound'
  | 'campfire'
  | 'frost'
  | 'burn'
  | 'star'
  | 'skull'
  | 'lock'
  | 'iSound'
  | 'iPause'
  | 'boots'
  | 'ring'
  | 'badge'
  | 'core'
  | 'armor'
  | 'eye'
  | 'horn'
  | 'regen'
  | 'clover'
  | 'edge'
  | 'bag'
  | 'relicFang'
  | 'relicHourglass'
  | 'relicCrown'
  | 'relicBell'
  | 'relicSoulLamp'
  | 'relicSkull'
  | 'relicFeather'
  | 'relicShield'
  | 'gear'
  | 'trophy';

type SpriteDef = [string[], Record<string, string>];

const SLIME_ROWS = [
  '...gggg...',
  '..gllgggg.',
  '.gllgggggG',
  'gglgpgggGG',
  'gwkgggwkGG',
  'ggggggpgGG',
  '.gggggggG.',
  '..GGGGGG..',
];

const TORCH_ROWS = [
  '....ff....',
  '...fFFf...',
  '...fFFf...',
  '..bbbbbb..',
  '..bBBBBb..',
  '..SSSSSS..',
  '..SssSSD..',
  '..SSSSSD..',
  '..SSmSSD..',
  '.SSSSSSDD.',
  'DDDDDDDDDD',
];

const TORCH_PAL: Record<string, string> = {
  f: '#e8602a',
  F: '#ffd24a',
  b: '#e0a83a',
  B: '#8a5a1a',
  S: '#8c948c',
  s: '#b4bcb0',
  D: '#4a524a',
  m: '#4a7a3a',
};

export const SPRITE_DEFS: Record<SpriteName, SpriteDef> = {
  archer: [
    [
      '....HH....',
      '...HHHH...',
      '..HHHHHH..',
      '..HkkkkH..',
      '..HwkkwH..',
      '..HHkkHH..',
      '.cHHHHHHc.',
      'cHHHbbHHHc',
      'xxxxHHHHHc',
      'xx.HHHHHH.',
      '...tt.tt..',
    ],
    {
      H: '#5a8a42',
      k: '#0c1208',
      w: '#ffffff',
      c: '#3a5f2c',
      b: '#d99b38',
      x: '#8a5a2a',
      t: '#b89a5a',
    },
  ],
  guard: [
    [
      '....pp....',
      '..aaaaaa..',
      '.aaaaaaaa.',
      '.aAkkkkAa.',
      '.aaaaaaaa.',
      'ooaaaaaaoo',
      'oooobboooo',
      'oooobboooo',
      'OooooooooO',
      '.OOOOOOOO.',
      '..aa..aa..',
    ],
    {
      p: '#c23a3a',
      a: '#a9a99f',
      A: '#6f6f68',
      k: '#0c0c0c',
      o: '#e07a2a',
      O: '#9a4a12',
      b: '#f2cf7e',
    },
  ],
  knight: [
    [
      '..w.ww.w..',
      '.wwwwwwww.',
      '.wwwwwwww.',
      '.ssssssss.',
      '.sKssssKs.',
      '.bbbbbbbb.',
      'bbbbyybbbb',
      'bbbbbybbbB',
      'BbbbbbbbbB',
      '.BBBBBBBB.',
      '..BB..BB..',
    ],
    {
      w: '#e8f0ff',
      s: '#e8c9a0',
      K: '#1a1a2a',
      b: '#3a7be0',
      B: '#1f4aa0',
      y: '#f2cf7e',
    },
  ],
  acolyte: [
    [
      '...vvvv...',
      '..vVVVVv..',
      '.vVVVVVVv.',
      '.VVkkkkVV.',
      '.VkykkykV.',
      '..VVkkVV..',
      '.rrrrrrrr.',
      'rrVVggrrrr',
      'pRVVVVVVRp',
      '.RRRRRRRR.',
      '...kk.kk..',
    ],
    {
      v: '#7a4ca8',
      V: '#44245e',
      k: '#0b0810',
      y: '#ffd27a',
      r: '#9e324a',
      R: '#61192a',
      g: '#d99b38',
      p: '#c48cf0',
    },
  ],
  vanguard: [
    [
      '...gggg...',
      '..gGGGGg..',
      '.GGGGGGGG.',
      '.GkkkkkkG.',
      '.GkwwkwwG.',
      'SSGGGGGGSS',
      'SSSggggSSS',
      'SSsGGGGsSS',
      'DDsGGGGsDD',
      '.DDDDDDDD.',
      '..GG..GG..',
    ],
    {
      g: '#f2cf7e',
      G: '#c88c28',
      k: '#100c08',
      w: '#fff2cc',
      S: '#aeb5b0',
      s: '#dfe6e0',
      D: '#5d635e',
    },
  ],
  slime: [
    SLIME_ROWS,
    {
      g: '#7fb83a',
      l: '#c8ee70',
      G: '#4a7a22',
      p: '#eef7b0',
      w: '#ffffff',
      k: '#10200a',
    },
  ],
  slimeAsh: [
    SLIME_ROWS,
    {
      g: '#8a7a76',
      l: '#c8b8a8',
      G: '#5a4a46',
      p: '#e8d8c0',
      w: '#ffffff',
      k: '#200a08',
    },
  ],
  slimeFog: [
    SLIME_ROWS,
    {
      g: '#6aa0a8',
      l: '#b8e0e0',
      G: '#3a6a78',
      p: '#e0f4f4',
      w: '#ffffff',
      k: '#08202a',
    },
  ],
  wasp: [
    [
      '...WWWW.....',
      '..WWWWW.....',
      '..yyYyyYyyy.',
      'ssyyYyyYyyry',
      '..yyYyyYyyy.',
      '...yyYyyyy..',
      '....yy.yy...',
    ],
    {
      W: '#dff0f0',
      y: '#f2b630',
      Y: '#2a1a0a',
      s: '#c8c8c8',
      r: '#ff3b3b',
    },
  ],
  mage: [
    [
      '...RRRR.oo',
      '..RRRRRRoo',
      '.RRkkkkRRq',
      '.RkyykyyRq',
      '.RRkkkkRRq',
      '..RRRRRR.q',
      '.RRRrrRRRq',
      'RRRRrrRRRq',
      'RRRRRRRRRq',
      'RRRRRRRRRq',
      '.RRRRRRRR.',
      '..rr..rr..',
    ],
    {
      R: '#a82a2a',
      r: '#d84a3a',
      k: '#1a0508',
      y: '#ffd24a',
      q: '#6a4a2a',
      o: '#ff6a5a',
    },
  ],
  golem: [
    [
      '..SSSSSSSS..',
      '.SssSSSSSSD.',
      '.SSaSSSSaSD.',
      '.SSSSSSSSSD.',
      'SSSSDDDDSSSD',
      'SssSSaaSSSDD',
      'SSSSSaSSSSDD',
      'DSSSSSSSSSDD',
      'DDSSmmSSSDDD',
      '.DSSSSSSSSD.',
      '..SSS..SSS..',
      '..DDD..DDD..',
    ],
    {
      S: '#8c948c',
      s: '#b4bcb0',
      D: '#5a625a',
      a: '#ffb030',
      m: '#4a7a3a',
    },
  ],
  treantBoss: [
    [
      '..b..bbbb..b..',
      '.bbbBBBBBBbbb.',
      '..BBBBmmBBBB..',
      '.BBbmmmmmmbBB.',
      '.BmmeeBBemmBB.',
      '.BBmmmmmmmmBB.',
      'BBBBbbbbbbBBBB',
      'BBmBbbGGbbBmBB',
      'BBmmBGGGGBmmBB',
      '.BBBbbbbbbBBB.',
      '.BBBBmmmmBBBB.',
      '..BBbBBBBbBB..',
      '..BBB....BBB..',
      '..bbb....bbb..',
    ],
    {
      B: '#4a3520',
      b: '#7a5832',
      m: '#3f6e2d',
      G: '#7fb83a',
      e: '#ff6030',
    },
  ],
  crimsonBoss: [
    [
      'R..r......r..R',
      'RRrrSSSSSSrrRR',
      '.RRRRRRRRRRRR.',
      '.RRkkRRRRkkRR.',
      '.RRkeRRRReKRR.',
      '.SSSSRRRRSSSS.',
      'SSsSSRRRRSSsSS',
      'SSsRRGGGGGRsSS',
      'DDRRRRRRRRRRDD',
      '.DDRRRrrRRRDD.',
      '.SSRRRrrRRRSS.',
      '..DDRR..RRDD..',
      '..SSRR..RRSS..',
      '..kkkk..kkkk..',
    ],
    {
      R: '#8a1e20',
      r: '#d84a3a',
      S: '#8c9494',
      s: '#d0d8d8',
      D: '#454a4a',
      G: '#f2cf7e',
      k: '#100608',
      e: '#ff4444',
      K: '#ff4444',
    },
  ],
  boss: [
    [
      'G..G..GG..G..G',
      'GGGGGGGGGGGGGG',
      '.vvvVVVVVVvvv.',
      '.vVVVVVVVVVVv.',
      '.VVkkVVVVkkVV.',
      '.VVkeVVVVekVV.',
      '.VVVVVkkVVVVV.',
      'CVVVVVVVVVVVVC',
      'CCvvVVGGVVvvCC',
      'CCVVVVGGVVVVCC',
      'CCVVVVVVVVVVCC',
      'CCCVVVVVVVVCCC',
      '.CCVVV..VVVCC.',
      '..kkkk..kkkk..',
    ],
    {
      G: '#e0a83a',
      V: '#2d2238',
      v: '#52406a',
      k: '#0a060d',
      e: '#ff3a3a',
      C: '#7a1f1f',
    },
  ],
  bomber: [
    [
      '....oo....',
      '...oYYo...',
      '..oooooo..',
      '.ookkkkoo.',
      '.okYkkYko.',
      '.oooooooo.',
      '..oo..oo..',
      '.kk....kk.',
    ],
    { o: '#ea580c', Y: '#fef08a', k: '#1c1917' },
  ],
  shieldman: [
    [
      '....MMMM....',
      '...MMMMMM...',
      'SS.MkEkEM...',
      'SSsMMMMMM...',
      'SSsMMMMMMm..',
      'SSsMMMMMMm..',
      'SSsMMMMMM...',
      'SS..MM..MM..',
      '....kk..kk..',
    ],
    { M: '#334155', m: '#64748b', k: '#090a0d', S: '#cbd5e1', s: '#f59e0b', E: '#ffb347' },
  ],
  leech: [
    [
      '...vvvv...',
      '..vVVVVv..',
      '.vVkppkVv.',
      '.vVVVVVVv.',
      '..vVVVVv..',
      '.v.v..v.v.',
      'v..v..v..v',
    ],
    { v: '#7e22ce', V: '#3b0764', k: '#090a0d', p: '#f0abfc' },
  ],
  mender: [
    [
      '....gg....',
      '...gGGg...',
      '..gkkkkk..',
      '..gkeeek..',
      '.tGGGGGGt.',
      'tGGyGGyGGt',
      'tGGGGGGGGt',
      '.tGGGGGGt.',
      '..tt..tt..',
    ],
    { g: '#10b981', G: '#065f46', t: '#047857', k: '#090a0d', e: '#a7f3d0', y: '#fde047' },
  ],
  overlord: [
    [
      'Y...Y....Y...Y',
      'YY..YY..YY..YY',
      '.YYYYYYYYYYYY.',
      '.YkkkkkkkkkkY.',
      '.YkrrkkkkrrkY.',
      '.YkkkkkkkkkkY.',
      'dYYYYYYYYYYYYd',
      'ddYYggggggYYdd',
      'ddYYgYYYYgYYdd',
      'ddYYggggggYYdd',
      'dddYYYYYYYYddd',
      '.dddYY..YYddd.',
      '..kkk....kkk..',
    ],
    { Y: '#f59e0b', k: '#090a0d', r: '#ef4444', d: '#78350f', g: '#fef08a' },
  ],
  bat: [
    [
      'W.W.....W.W',
      'WWWW.b.WWWW',
      'WWWWbbbWWWW',
      'WWWbEbEbWWW',
      '.WWbbbbbWW.',
      '..W..b..W..',
    ],
    { W: '#4a3a5a', b: '#2e2438', E: '#ff5a3a' },
  ],
  wraith: [
    [
      '..ggggg..',
      '.ggggggg.',
      'ggkEgEkgg',
      'gggkkkggg',
      'ggggkgggg',
      'ggggggggg',
      '.ggggggg.',
      'gg.ggg.gg',
      'g...g...g',
    ],
    { g: '#9fb4c4', k: '#1a2230', E: '#b8f0ff' },
  ],
  skeleton: [
    [
      '..hhhhh..',
      '.hhhhhhh.',
      '.hbEbEbh.',
      '..bbkbb..',
      '..bkbkb..',
      '.bkbkbkb.',
      '.bbbbbbb.',
      '..bbkbb..',
      '..b...b..',
      '..b...b..',
      '.bb...bb.',
    ],
    { h: '#8a5a3a', b: '#d8d0b8', k: '#1a1410', E: '#ff8a3a' },
  ],
  spider: [
    [
      '.l.......l.',
      'l.l.bbb.l.l',
      '..lbbbbbl..',
      'l.bEbbbEb.l',
      '.l.bbbbb.l.',
      'l..l.b.l..l',
    ],
    { l: '#4a4038', b: '#2e2a26', E: '#ff4a3a' },
  ],
  bellTower: [
    [
      '....yy....',
      '...yyyy...',
      '..yyyyyy..',
      '..yYYYYy..',
      '.yyyyyyyy.',
      'yyyyyyyyyy',
      '....kk....',
    ],
    { y: '#d97706', Y: '#fbbf24', k: '#1c1917' },
  ],
  lavaForge: [
    [
      '..kkkkkk..',
      '.koorrook.',
      'korYYYYrok',
      'korYYYYrok',
      '.koorrook.',
      '..kkkkkk..',
    ],
    { k: '#292524', o: '#ea580c', r: '#dc2626', Y: '#fef08a' },
  ],
  crystalNode: [
    [
      '....cc....',
      '...cwwc...',
      '..ccwwcc..',
      '.cccwwccc.',
      '..cccccc..',
      '...cCCc...',
    ],
    { c: '#06b6d4', w: '#cffafe', C: '#164e63' },
  ],
  iconShield: [
    ['ccccccc', 'cwwwwwc', 'cwwwwwc', '.cwwwc.', '..cwc..', '...c...'],
    { c: '#0284c7', w: '#bae6fd' },
  ],
  torch: [TORCH_ROWS, TORCH_PAL],
  torchOut: [
    TORCH_ROWS,
    {
      ...TORCH_PAL,
      f: '#55524c',
      F: '#77746c',
    },
  ],
  gem: [
    ['...w...', '..cwc..', '.cwccC.', 'cwcccCC', '.ccccC.', '..cCC..', '...C...'],
    { w: '#e8fff0', c: '#3ed68a', C: '#17895a' },
  ],
  coin: [
    ['..ooo..', '.owwooO', 'owooooO', 'owoYooO', 'owooooO', '.oooooO', '..OOO..'],
    { o: '#f2b630', w: '#fff0b0', O: '#b8741a', Y: '#c8861a' },
  ],
  heart: [
    [
      '.rrr.rrr.',
      'rwwrrrrrR',
      'rwrrrrrrR',
      'rrrrrrrrR',
      '.rrrrrrR.',
      '..rrrrR..',
      '...rrR...',
      '....R....',
    ],
    { r: '#ff5a5a', w: '#ffd0d0', R: '#a82424' },
  ],
  chest: [
    [
      '.mmmmmmmm.',
      'mLLLLLLLLM',
      'mLLLLLLLLM',
      'MMMMyyMMMM',
      'mLLLyyLLLM',
      'mLLLLLLLLM',
      'mLLLLLLLLM',
      'MMMMMMMMMM',
      '.MMMMMMMM.',
    ],
    { m: '#b07a3c', L: '#d39a55', M: '#6e4524', y: '#ffd23f' },
  ],
  magnet: [
    [
      'ww.....ww',
      'rr.....bb',
      'rr.....bb',
      'rr.....bb',
      'Rrr...bbB',
      '.Rrrrbbb.',
      '..Rrrbb..',
    ],
    { w: '#e8f0f0', r: '#ff4d4d', R: '#a82020', b: '#4d8dff', B: '#2040a8' },
  ],
  xbow: [
    [
      'b...a...b',
      'bb..a..bb',
      '.bb.a.bb.',
      '..bbabb..',
      '....t....',
      '....t....',
      '....t....',
    ],
    { b: '#8a5a2a', a: '#ffffff', t: '#c98f4c' },
  ],
  saw: [
    [
      '..s.s.s..',
      '.sSSSSSs.',
      'sSSSSSSSs',
      '.SSSkSSS.',
      'sSSkkkSSs',
      '.SSSkSSS.',
      'sSSSSSSSs',
      '.sSSSSSs.',
      '..s.s.s..',
    ],
    { S: '#9aa0a0', s: '#e8eeee', k: '#202622' },
  ],
  bolt: [
    ['....ccc', '...ccc.', '..ccc..', '.cccccc', '...ccc.', '..cc...', '.cc....'],
    { c: '#ffe27a' },
  ],
  nova: [
    [
      '...ccwoo...',
      '.ccc...ooo.',
      '.cc.....oo.',
      'cc.......oo',
      'cc.......oo',
      'cc...w...oo',
      'cc.......oo',
      '.cc.....oo.',
      '.ccc...ooo.',
      '..cccooo...',
      '....cwo....',
    ],
    { c: '#7ec8e8', o: '#e8802a', w: '#ffffff' },
  ],
  seeker: [
    ['......pp.', '.....pwPp', '....pwPP.', '..tpPPP..', '.tTpPP...', 'tT.pP....'],
    { p: '#9a6ad8', P: '#5a3a98', w: '#f0e0ff', t: '#c8a0ff', T: '#8a60c0' },
  ],
  mine: [
    [
      '....s....',
      '.s..s..s.',
      '..sSSSs..',
      '..SSSSS..',
      'ssSSrSSss',
      '..SSSSS..',
      '..sSSSs..',
      '.s..s..s.',
      '....s....',
    ],
    { s: '#a0a4a8', S: '#5a5e64', r: '#ff4a3a' },
  ],
  mineEvo: [
    [
      'Y.........Y',
      '.....s.....',
      '..s..s..s..',
      '...sSSSs...',
      '...SSSSS...',
      '.ssSSrSSss.',
      '...SSSSS...',
      '...sSSSs...',
      '..s..s..s..',
      '.....s.....',
      'Y.........Y',
    ],
    { s: '#a0a4a8', S: '#5a5e64', r: '#ff4a3a', Y: '#f2cf7e' },
  ],
  lance: [
    [
      '....w....',
      '...wWw...',
      '...wWw...',
      '...bbb...',
      '....h....',
      '....h....',
      '....h....',
      '....h....',
      '....o....',
    ],
    { w: '#ffffff', W: '#b4bcbc', b: '#d99b38', h: '#7a5832', o: '#d99b38' },
  ],
  lanceEvo: [
    [
      'Y.........Y',
      '.....w.....',
      '....wWw....',
      '....wWw....',
      '....bbb....',
      '.....h.....',
      '.....h.....',
      '.....h.....',
      '.....h.....',
      '.....o.....',
      'Y.........Y',
    ],
    { w: '#ffffff', W: '#b4bcbc', b: '#d99b38', h: '#7a5832', o: '#d99b38', Y: '#f2cf7e' },
  ],
  flail: [
    [
      'c........',
      '.c.......',
      '..c......',
      '...c.s...',
      '....sSSs.',
      '...sSSSSs',
      '....SSSS.',
      '....sSSs.',
      '.....ss..',
    ],
    { c: '#a0a4a8', s: '#e8eeee', S: '#7a8088' },
  ],
  flailEvo: [
    [
      'Y.........Y',
      '.c.........',
      '..c........',
      '...c.......',
      '....c.s....',
      '.....sSSs..',
      '....sSSSSs.',
      '.....SSSS..',
      '.....sSSs..',
      '......ss...',
      'Y.........Y',
    ],
    { c: '#a0a4a8', s: '#e8eeee', S: '#7a8088', Y: '#f2cf7e' },
  ],
  lamp: [
    [
      '....b....',
      '...bbb...',
      '..bFFFb..',
      '.bFfFfFb.',
      '.bFFwFFb.',
      '.bFfFfFb.',
      '..bFFFb..',
      '...bbb...',
      '....b....',
    ],
    { b: '#4a3a28', F: '#ffd24a', f: '#e8802a', w: '#ffffff' },
  ],
  lampEvo: [
    [
      'Y.........Y',
      '.....b.....',
      '....bbb....',
      '...bFFFb...',
      '..bFfFfFb..',
      '..bFFwFFb..',
      '..bFfFfFb..',
      '...bFFFb...',
      '....bbb....',
      '.....b.....',
      'Y.........Y',
    ],
    { b: '#4a3a28', F: '#ffd24a', f: '#e8802a', w: '#ffffff', Y: '#f2cf7e' },
  ],
  bignbow: [
    [
      '...a.a.a...',
      '...h.h.h...',
      'b..h.h.h..b',
      'bb.h.h.h.bb',
      '.bbbbbbbbb.',
      '..ttttttt..',
      '....ttt....',
      '....ttt....',
      '...ggggg...',
    ],
    { a: '#ffffff', h: '#c98f4c', b: '#8a5a2a', t: '#6a4a2a', g: '#f2cf7e' },
  ],
  bloodsaw: [
    [
      '...r.r.r...',
      '..rRRRRRr..',
      '.rRRRRRRRr.',
      'rRRRwwRRRRr',
      'rRRwRRRRRRr',
      'rRRwRkRRRRr',
      'rRRRRRRRRRr',
      'rRRRRRRRRRr',
      '.rRRRRRRRr.',
      '..rRRRRRr..',
      '...r.r.r...',
    ],
    { r: '#e04a3a', R: '#a82020', w: '#ffd0c0', k: '#2a0808' },
  ],
  lightweb: [
    [
      'N....y....N',
      '.y...y...y.',
      '..y..y..y..',
      '...y.y.y...',
      '....yyy....',
      'yyyyyNyyyyy',
      '....yyy....',
      '...y.y.y...',
      '..y..y..y..',
      '.y...y...y.',
      'N....y....N',
    ],
    { y: '#ffe27a', N: '#ffffff' },
  ],
  sunring: [
    [
      '...ooooo...',
      '..oOOOOOo..',
      '.oOg...gOo.',
      'oOg.....gOo',
      'oOg.....gOo',
      'oOg..w..gOo',
      'oOg.....gOo',
      'oOg.....gOo',
      '.oOg...gOo.',
      '..oOOOOOo..',
      '...ooooo...',
    ],
    { o: '#f2b630', O: '#e8802a', g: '#7fd04a', w: '#ffffff' },
  ],
  soulstorm: [
    [
      '....w...w..',
      '...pP..pwPp',
      '..pP..pwPP.',
      '.pPPtpPPP..',
      'wPPtTpPP...',
      '..tT.pP....',
      '.pP..pp....',
      'pP.........',
    ],
    { p: '#c48cf0', P: '#7a42c8', w: '#fff4ff', t: '#f2cf7e', T: '#a86ad8' },
  ],
  bloodedge: [
    [
      '....rww....',
      '...rRwWr...',
      '...rRwWr...',
      '..rRRwWRr..',
      '..rRRwWRr..',
      '..ggggggg..',
      '....hkh....',
      '....hkh....',
      '...ggggg...',
    ],
    { r: '#ff6a5a', R: '#a82020', w: '#ffffff', W: '#ffd6c0', g: '#f2cf7e', h: '#6a4a2a', k: '#1a0808' },
  ],
  arrow: [
    ['f......a.', 'fhhhhhhaa', 'f......a.'],
    { f: '#c8c8c0', h: '#c98f4c', a: '#ffffff' },
  ],
  orbRed: [
    [
      '..rrr..',
      '.rRRRr.',
      'rRyyyRr',
      'rRyYyRr',
      'rRyyyRr',
      '.rRRRr.',
      '..rrr..',
    ],
    { r: '#e04a3a', R: '#a82020', y: '#ffd24a', Y: '#ffffff' },
  ],
  orbDark: [
    [
      '..vvv..',
      '.vVVVv.',
      'vVeeeVv',
      'vVeEeVv',
      'vVeeeVv',
      '.vVVVv.',
      '..vvv..',
    ],
    { v: '#7a5aa0', V: '#2d2238', e: '#ff3a3a', E: '#ffd0d0' },
  ],
  wall: [
    [
      'SSSS..SSSS..',
      'SsSS..SsSS..',
      'SSSSSSSSSSSS',
      'SsSSSSsSSSSD',
      'DDDDDDDDDDDD',
      'SSSsSSSSsSSS',
    ],
    { S: '#6a7068', s: '#8c948c', D: '#3a403a' },
  ],
  banner: [
    [
      'bbbbbbb',
      'RRRRRRR',
      'RRRyRRR',
      'RRyyyRR',
      'RRRyRRR',
      'RRRRRRR',
      'RRRRRRR',
      'RRR.RRR',
      'RR...RR',
      'R.....R',
    ],
    { b: '#d99b38', R: '#9a2a2a', y: '#f2cf7e' },
  ],
  leaf: [
    ['.ll..', 'lllgg', '.lgg.', '..g..'],
    { l: '#a87a30', g: '#6a4a1a' },
  ],
  spikeOff: [
    ['DDDDDDDDDD', 'DkDDkDDkDD', 'DDkDDkDDkD', 'DDDDDDDDDD'],
    { D: '#4a4642', k: '#0e0c0c' },
  ],
  spikeOn: [
    [
      'w...w...w.',
      's...s...s.',
      'ss..ss..ss',
      'ss..ss..ss',
      'DDDDDDDDDD',
      'DkDDkDDkDD',
    ],
    { w: '#f0f0e8', s: '#a8a8a0', D: '#4a4642', k: '#0e0c0c' },
  ],
  bones: [
    ['..www...b', '.wkwkw.bb', '.wwwww.b.', 'bb.w.w...', '.bbbbbb..'],
    { w: '#d8d0b8', k: '#1a1410', b: '#a89c80' },
  ],
  tree: [
    [
      '...ffffff...',
      '..ffFffffff.',
      '.ffffffFfff.',
      'ffFfffffffFf',
      '.ffffFffff..',
      '..ffffff....',
      '.....tt.....',
      '.....tT.....',
      '.....tt.....',
      '.....tT.....',
      '....tttt....',
      '...tt..tt...',
    ],
    { f: '#2c4a32', F: '#3a6040', t: '#4a3a2a', T: '#6a5440' },
  ],
  shroom: [
    [
      '..ccc....',
      '.cwccc.cc',
      'ccccccccC',
      '..sss.ss.',
      '..sss.ss.',
      '..sss.ss.',
    ],
    { c: '#5aa8a0', w: '#c8f0e8', C: '#2a6a68', s: '#d8d8c8' },
  ],
  pew: [
    ['wwwwwwwwwwww', 'wWWWWWWWWWWw', 'wwwwwwwwwwww', 'w..........w', 'w..........w'],
    { w: '#5a3a24', W: '#7a5236' },
  ],
  candelabra: [
    [
      '.f.f.f.',
      '.F.F.F.',
      '.c.c.c.',
      'bbbbbbb',
      '..bbb..',
      '...b...',
      '...b...',
      '..bbb..',
      '.bbbbb.',
    ],
    { f: '#e8602a', F: '#ffd24a', c: '#e8e0c8', b: '#b88a30' },
  ],
  statue: [
    [
      '...sss...',
      '..sSSSs..',
      '...sSs...',
      'ww.sSs.ww',
      'wWwsSswWw',
      'wWwsSswWw',
      '.wssSssw.',
      '..sSSSs..',
      '..sSSSs..',
      '.sSSSSSs.',
      'DDDDDDDDD',
      'DDDDDDDDD',
    ],
    { s: '#a8aaa4', S: '#8a8c86', w: '#b8bab4', W: '#8a8c86', D: '#5a5c56' },
  ],
  stainedGlass: [
    [
      '..dddd..',
      '.dRRBBd.',
      'dRRRBBBd',
      'dRYYYBBd',
      'dRYYYBBd',
      'dGGGPPPd',
      'dGGGPPPd',
      'dGGGPPPd',
      'dRRRBBBd',
      'dRRRBBBd',
      'dddddddd',
    ],
    { d: '#2a2a34', R: '#a83a3a', B: '#3a5a9a', Y: '#d9a83a', G: '#3a7a4a', P: '#7a4a9a' },
  ],
  coffin: [
    [
      '..dddd..',
      '.dDDDDd.',
      'dDDDDDDd',
      'dDDDcDDd',
      'dDccccDd',
      'dDDDcDDd',
      'dDDDcDDd',
      'dDDDDDDd',
      '.dDDDDd.',
      '..dddd..',
    ],
    { d: '#2a1c14', D: '#4a3020', c: '#d99b38' },
  ],
  crystalTeal: [
    [
      '.....w.....',
      '.....m.....',
      '....cmC....',
      '....cmC....',
      '....cmC.w..',
      '..w.cmC.m..',
      '..m.cmC.m..',
      '..m.cmC.m..',
      '.cmccmCcmC.',
      '.cmccmCcmC.',
      '.cmccmCcmC.',
      '.cmccmCcmC.',
    ],
    { w: '#d8f4f0', m: '#8ad0c8', c: '#5aa8a0', C: '#2a6a68' },
  ],
  crystalAmber: [
    [
      '......w....',
      '......m....',
      '.....cmC...',
      '...w.cmC...',
      '...m.cmC...',
      '...m.cmC...',
      '...m.cmC.w.',
      '..cmCcmC.m.',
      '..cmccmCCm.',
      '..cmccmCcmC',
      '..cmccmCcmC',
      '..cmccmCcmC',
    ],
    { w: '#fff0c8', m: '#f0c060', c: '#d99b38', C: '#8a5a14' },
  ],
  stalagmite: [
    [
      '.........',
      '.........',
      '...w.....',
      '...m.....',
      '..cmC.w..',
      '..cmC.m..',
      '..cmC.m..',
      '..cmCcmC.',
      '.ccmCcmC.',
      '.ccmCcmC.',
    ],
    { w: '#8a847c', m: '#6a645e', c: '#625c56', C: '#403c38' },
  ],
  minecart: [
    [
      '..gGg.gGg...',
      '.gggggggggg.',
      'bbbbbbbbbbbb',
      'bRRRRRRRRRRb',
      'bRRRRRRRRRRb',
      'bbbbbbbbbbbb',
      '.kk......kk.',
      '.kk......kk.',
    ],
    { g: '#e0a83a', G: '#b88a30', b: '#4a4540', R: '#6a4a30', k: '#1a1816' },
  ],
  lantern: [
    ['..b..', '.bbb.', 'bFfFb', 'bFFFb', 'bFfFb', '.bbb.', '..b..'],
    { b: '#4a3a28', F: '#ffd24a', f: '#e8802a' },
  ],
  anvil: [
    [
      'sSSSSSSSSS.',
      'sSSSSSSSSSS',
      '.DSSSSSSDD.',
      '...DSSSD...',
      '...DSSSD...',
      '..DDSSSDD..',
      '.DDDDDDDDD.',
      'DDDDDDDDDDD',
    ],
    { s: '#b8bcc0', S: '#7a8088', D: '#4a4e54' },
  ],
  furnace: [
    [
      '..SSSSSS..',
      '.SssSSSsS.',
      'SSSSSSSSSS',
      'SDffffffDS',
      'SDfFFFFFfD',
      'SDfFFFFFfD',
      'SDDDDDDDDS',
      'SSSSSSSSSS',
      'DDDDDDDDDD',
    ],
    { S: '#6a6e6a', s: '#8c908c', D: '#34383a', f: '#e8602a', F: '#ffd24a' },
  ],
  ventOff: [
    ['DDDDDDDD', 'DkkDDkkD', 'DkkDDkkD', 'DDDDDDDD'],
    { D: '#4a4e54', k: '#14100e' },
  ],
  ventOn: [
    [
      '.w..w...',
      '..www.w.',
      '.wwwwww.',
      'wwwwwwww',
      '.wwwwww.',
      'DDDDDDDD',
      'DkkDDkkD',
      'DkkDDkkD',
      'DDDDDDDD',
    ],
    { w: '#cfd4d8', D: '#4a4e54', k: '#14100e' },
  ],
  lavaRock: [
    [
      '..RRRR...',
      '.RRlRRRR.',
      'RRRlLRRRR',
      'RRRRlRRlR',
      'RlRRRRRLR',
      '.RRlRRRR.',
      '..RRRRR..',
    ],
    { R: '#3a3430', l: '#ff7a2a', L: '#ffd24a' },
  ],
  snowPine: [
    [
      '....nnn....',
      '....nnn....',
      '...FfffF...',
      '...FnnnF...',
      '...nnnnn...',
      '...FfffF...',
      '..FfnnnfF..',
      '..nnnnnnn..',
      '..FfffffF..',
      '.FfffffffF.',
      'nnfffffffnn',
      '.....t.....',
      '.....t.....',
      '....ttt....',
    ],
    { n: '#e8f0f4', f: '#24402e', F: '#1a3022', t: '#4a3a2a' },
  ],
  iceSpike: [
    [
      '....w....',
      '....m....',
      '...cmC...',
      '...cmC.w.',
      '..wcmC.m.',
      '..mcmC.m.',
      '..mcmC.m.',
      '.cmcmCcmC',
      '.cccmCcmC',
      '.cccmCcmC',
      '.cccmCcmC',
    ],
    { w: '#e8f6ff', m: '#b8dcf0', c: '#9ccbe0', C: '#5a8aa8' },
  ],
  snowMound: [
    ['...nnnnn...', '.nnnNnnnnn.', 'nnnnnnnnnnn', 'NnnnnnnnnnN', '.NNNNNNNNN.'],
    { n: '#e8f0f4', N: '#aab8c4' },
  ],
  campfire: [
    [
      '....f....',
      '...fFf...',
      '..fFFFf..',
      '..fFFFf..',
      '.lllllll.',
      'llLLLLLll',
      '.sssssss.',
    ],
    { f: '#e8602a', F: '#ffd24a', l: '#6a4a2a', L: '#8a6a3a', s: '#7a7e7a' },
  ],
  frost: [
    ['...w...', '.w.w.w.', '..www..', 'wwwwwww', '..www..', '.w.w.w.', '...w...'],
    { w: '#a8e0f8' },
  ],
  burn: [
    ['...o...', '..oo.o.', '.ooooo.', '.ooyyoo', 'ooyyyoo', '.oyyyo.', '..ooo..'],
    { o: '#e8602a', y: '#ffd24a' },
  ],
  star: [
    ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'],
    { y: '#f2cf7e' },
  ],
  skull: [
    [
      '.wwwwwww.',
      'wwwwwwwww',
      'wkkwwwkkw',
      'wkkwwwkkw',
      'wwwwkwwww',
      '.wwwwwww.',
      '..wkwkw..',
      '..wwwww..',
      '...w.w...',
    ],
    { w: '#e8e0d0', k: '#1a0a0a' },
  ],
  lock: [
    ['..sss..', '.s...s.', '.s...s.', 'ggggggg', 'gggkggg', 'gggkggg', 'ggggggg'],
    { s: '#c8c8c0', g: '#b88a30', k: '#1a1204' },
  ],
  iSound: [
    [
      '....w....',
      '...ww.w..',
      'wwwww..w.',
      'wwwww.w.w',
      'wwwww.w.w',
      'wwwww..w.',
      '...ww.w..',
      '....w....',
    ],
    { w: '#e9e4d4' },
  ],
  iPause: [
    [
      '.www.www.',
      '.www.www.',
      '.www.www.',
      '.www.www.',
      '.www.www.',
      '.www.www.',
      '.www.www.',
    ],
    { w: '#e9e4d4' },
  ],
  boots: [
    [
      '..tttt...',
      '..bbbb...',
      'cc.bbbb..',
      '..bbbb...',
      'ccc.bbbb.',
      '.bbbbbbbb',
      'bbbbbbbbB',
      'BBBBBBBBB',
    ],
    { t: '#e8f0f0', b: '#c98f4c', B: '#6e4524', c: '#c8e8f0' },
  ],
  ring: [
    [
      '...ccc...',
      '..cwcCc..',
      '...ccC...',
      '..yyyyy..',
      '.yy...yy.',
      'yy.....yY',
      'yy.....yY',
      '.yy...yY.',
      '..yyyyY..',
    ],
    { c: '#5aa0e8', w: '#d8ecff', C: '#2a64b0', y: '#e0a83a', Y: '#a8741a' },
  ],
  badge: [
    [
      'BBBBBBBBB',
      'BrrrWrrrB',
      'BrrrWrrrB',
      'BrrrWrrrB',
      'BrWWWWWrB',
      'BrrrYrrrB',
      '.BrrYrrB.',
      '..BrrrB..',
      '...BBB...',
    ],
    { B: '#d99b38', r: '#b93838', W: '#e8eeee', Y: '#c8861a' },
  ],
  core: [
    [
      '.ss...ss.',
      '..ss.ss..',
      '....t....',
      '..ooooo..',
      '.oLLooooO',
      'oLooooooO',
      'oooooooOO',
      '.oooooOO.',
      '..OOOOO..',
    ],
    { o: '#e6a93a', L: '#fff0b0', O: '#a8701a', s: '#7be05a', t: '#6e4524' },
  ],
  armor: [
    [
      'SS.....SS',
      'SSS...SSS',
      'SSSSsSSSS',
      '.SSSsSSS.',
      '.SSbbbSS.',
      '.SSSbSSS.',
      '..SSSSS..',
      '..SSSSS..',
      '...DDD...',
    ],
    { S: '#9aa0a0', s: '#d8dede', b: '#d99b38', D: '#5a625a' },
  ],
  eye: [
    [
      '..bbbbb..',
      '.bwwwwwb.',
      'bwiiIiiwb',
      'bwiIkIiwb',
      'bwiiIiiwb',
      '.bwwwwwb.',
      '..bbbbb..',
    ],
    { b: '#d99b38', w: '#f0ead8', i: '#c88c28', I: '#8a5a10', k: '#100c08' },
  ],
  horn: [
    ['......bbb', '.....bwwb', '....bwwb.', '...bwwb..', '..bwwb...', '.bwwb....', 'bbbb.....'],
    { b: '#a8741a', w: '#e8c070' },
  ],
  regen: [
    [
      '...ggg...',
      '...gGg...',
      '...gGg...',
      'gggGGGggg',
      'gGGGGGGGg',
      'gggGGGggg',
      '...gGg...',
      '...gGg...',
      '...ggg...',
    ],
    { g: '#5aa84a', G: '#8fd070' },
  ],
  clover: [
    [
      '.ggg.ggg.',
      'gGGGgGGGg',
      'gGGGgGGGg',
      '.ggggggg.',
      '....g....',
      '.ggggggg.',
      'gGGGgGGGg',
      'gGGGgGGGg',
      '.ggg.ggg.',
      '....s....',
    ],
    { g: '#3a8a3a', G: '#6ac060', s: '#5a4a2a' },
  ],
  edge: [
    [
      '....w....',
      '...wWw...',
      '...wWw...',
      '...wWw...',
      '...wWw...',
      '..bbbbb..',
      '....h....',
      '....h....',
      '...ooo...',
    ],
    { w: '#ffffff', W: '#b4bcbc', b: '#e0a83a', h: '#6a4a2a', o: '#e0a83a' },
  ],
  bag: [
    [
      '..tt.tt..',
      '...ttt...',
      '..bbbbb..',
      '.bbbyybb.',
      'bbbyYybbb',
      'bbbbybbbb',
      'bbbyYybbb',
      '.bbbbbbb.',
      '..BBBBB..',
    ],
    { t: '#6a4a2a', b: '#b07a3a', B: '#6e4524', y: '#f2cf7e', Y: '#c8861a' },
  ],
  relicFang: [
    ['ppppppp', 'pwwpwwp', 'pwwpwwp', '.ww.ww.', '.ww.ww.', '..w..w.', '..r..r.'],
    { p: '#a83a4a', w: '#f4efe4', r: '#d83a3a' },
  ],
  relicHourglass: [
    ['bbbbbbb', '.sssss.', '..sys..', '...y...', '..sss..', '.syyys.', 'bbbbbbb'],
    { b: '#a8741a', s: '#b8d8e8', y: '#f2cf7e' },
  ],
  relicCrown: [
    ['y..y..y', 'yy.y.yy', 'yyyyyyy', 'yrywyry', 'yyyyyyy', 'YYYYYYY'],
    { y: '#e0a83a', Y: '#a8741a', r: '#c83a3a', w: '#ffffff' },
  ],
  relicBell: [
    ['...b...', '..bbb..', '.bBBBb.', '.bBBBb.', 'bBBBBBb', 'bbbbbbb', '...y...'],
    { b: '#b88a30', B: '#e0b850', y: '#6a4a20' },
  ],
  relicSoulLamp: [
    ['..bbb..', '.bcccb.', 'bcCwCcb', 'bcCCCcb', '.bcccb.', '..bbb..'],
    { b: '#5a6a70', c: '#9ae0f0', C: '#5ab0d0', w: '#ffffff' },
  ],
  relicSkull: [
    ['.wwwww.', 'wwwwwww', 'wkkwkkw', 'wkEwEkw', '.wwkww.', '.wkwkw.', '..www..'],
    { w: '#e8e0d0', k: '#1a0a0a', E: '#ff3a3a' },
  ],
  relicFeather: [
    ['....ooo', '...oyyo', '..oyyo.', '.oyyo..', 'oyyo...', 'sO.....'],
    { o: '#e8602a', y: '#ffd24a', s: '#8a5a1a', O: '#e8602a' },
  ],
  relicShield: [
    ['bbbbbbb', 'bSSSSSb', 'bSSASSb', 'bSAAASb', '.bSASb.', '..bSb..', '...b...'],
    { b: '#4a4e54', S: '#8a8e94', A: '#e8802a' },
  ],
  gear: [
    [
      '....g....',
      '.g.ggg.g.',
      '..ggggg..',
      '.ggg.ggg.',
      'gggg.gggg',
      '.ggg.ggg.',
      '..ggggg..',
      '.g.ggg.g.',
      '....g....',
    ],
    { g: '#d8d0b8' },
  ],
  trophy: [
    ['yyyyyyy', 'ywyyyyY', '.yyyyY.', '..yyY..', '...y...', '..yyY..', '.YYYYY.'],
    { y: '#f2cf7e', w: '#fff3b0', Y: '#c98a10' },
  ],
};

export const WALK_FRAME_ROWS: Partial<Record<SpriteName, string>> = {
  archer: '..tt...tt.',
  guard: '.aa....aa.',
  knight: '.BB....BB.',
  acolyte: '..kk...kk.',
  vanguard: '.GG....GG.',
};

export const EYE_GLOW_SPECS: Partial<Record<SpriteName, [string, string]>> = {
  slime: ['w', '#d8f070'],
  slimeAsh: ['w', '#ff8a3a'],
  slimeFog: ['w', '#8ae8f0'],
  wasp: ['r', '#ff4a3a'],
  mage: ['y', '#ffd24a'],
  golem: ['a', '#ffb030'],
  bomber: ['Y', '#fef08a'],
  leech: ['p', '#f0abfc'],
  mender: ['e', '#a7f3d0'],
  shieldman: ['E', '#ffb347'],
  treantBoss: ['e', '#ff6030'],
  crimsonBoss: ['eK', '#ff4444'],
  boss: ['e', '#ff3a3a'],
  overlord: ['r', '#ef4444'],
  bat: ['E', '#ff5a3a'],
  wraith: ['E', '#b8f0ff'],
  skeleton: ['E', '#ff8a3a'],
  spider: ['E', '#ff4a3a'],
};

export const PROP_LIGHT_SPECS: Partial<Record<SpriteName, [number, string, number]>> = {
  torch: [250, '#d99b38', 0.12],
  candelabra: [155, '#ffb85a', 0.16],
  stainedGlass: [175, '#9a7ad0', 0.04],
  crystalTeal: [155, '#5aa8a0', 0.05],
  crystalAmber: [155, '#e0a83a', 0.05],
  lantern: [140, '#ffc060', 0.14],
  furnace: [240, '#ff6a2a', 0.15],
  lavaRock: [125, '#ff7a2a', 0.1],
  ventOn: [115, '#ffb070', 0.18],
  campfire: [225, '#ff9a40', 0.18],
  lamp: [200, '#ffd24a', 0.08],
  relicSoulLamp: [95, '#9ae0f0', 0.05],
};

export const HERO_SPRITES: Record<HeroId, SpriteName> = {
  ranger: 'archer',
  pyro: 'guard',
  volt: 'knight',
  reaper: 'acolyte',
  paladin: 'vanguard',
};

export const WEAPON_SPRITES: Record<WeaponId, SpriteName> = {
  pulse: 'xbow',
  blades: 'saw',
  arc: 'bolt',
  nova: 'nova',
  seeker: 'seeker',
  cleaver: 'edge',
  mine: 'mine',
  lance: 'lance',
  flail: 'flail',
  lamp: 'lamp',
};

export const EVOLVED_WEAPON_SPRITES: Record<WeaponId, SpriteName> = {
  pulse: 'bignbow',
  blades: 'bloodsaw',
  arc: 'lightweb',
  nova: 'sunring',
  seeker: 'soulstorm',
  cleaver: 'bloodedge',
  mine: 'mineEvo',
  lance: 'lanceEvo',
  flail: 'flailEvo',
  lamp: 'lampEvo',
};

export const PASSIVE_SPRITES: Record<PassiveId, SpriteName> = {
  haste: 'boots',
  magnet: 'ring',
  might: 'badge',
  vitality: 'core',
  ward: 'armor',
  eye: 'eye',
  horn: 'horn',
  regen: 'regen',
  clover: 'clover',
};

export const META_SPRITES: Record<MetaUpgradeId, SpriteName> = {
  armor: 'armor',
  edge: 'edge',
  stride: 'boots',
  greed: 'bag',
  fang: 'relicFang',
  hourglass: 'relicHourglass',
  crown: 'relicCrown',
  bell: 'relicBell',
  soulLamp: 'relicSoulLamp',
  skull: 'relicSkull',
  feather: 'relicFeather',
  shield: 'relicShield',
};

export const MAP_SPRITES: Record<MapId, SpriteName> = {
  courtyard: 'torch',
  cathedral: 'stainedGlass',
  caverns: 'crystalNode',
  foundry: 'lavaForge',
  tundra: 'campfire',
};

const spriteCache = new Map<string, HTMLCanvasElement>();
const whiteSpriteCache = new Map<string, HTMLCanvasElement>();
const eyeGlowCache = new Map<string, { canvas: HTMLCanvasElement; pad: number }>();
const dataUrlCache = new Map<string, string>();

export function buildSpriteCanvas(
  name: SpriteName,
  scale: number,
  options?: { frame?: number; white?: boolean; overridePalette?: Record<string, string> }
): HTMLCanvasElement {
  const [baseRows, pal] = SPRITE_DEFS[name];
  const frame = options?.frame ? 1 : 0;
  const altFoot = frame ? WALK_FRAME_ROWS[name] : undefined;
  const rows = altFoot ? [...baseRows.slice(0, -1), altFoot] : baseRows;
  const h = rows.length;
  const w = rows[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = (w + 2) * scale;
  canvas.height = (h + 2) * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const activePal = options?.overridePalette ? { ...pal, ...options.overridePalette } : pal;
  const on = (i: number, j: number) =>
    i >= 0 && j >= 0 && i < w && j < h && rows[j][i] !== '.';

  for (let j = -1; j <= h; j++) {
    for (let i = -1; i <= w; i++) {
      if (on(i, j)) {
        ctx.fillStyle = options?.white ? '#ffffff' : activePal[rows[j][i]] || '#ffffff';
      } else if (
        !options?.white &&
        (on(i + 1, j) || on(i - 1, j) || on(i, j + 1) || on(i, j - 1))
      ) {
        ctx.fillStyle = '#070907';
      } else {
        continue;
      }
      ctx.fillRect((i + 1) * scale, (j + 1) * scale, scale, scale);
    }
  }
  return canvas;
}

export function getSprite(name: SpriteName, scale = 3, frame = 0): HTMLCanvasElement {
  const f = frame ? 1 : 0;
  const key = `${name}:${scale}:${f}`;
  let cached = spriteCache.get(key);
  if (!cached) {
    cached = buildSpriteCanvas(name, scale, { frame: f });
    spriteCache.set(key, cached);
  }
  return cached;
}

export function getWhiteSprite(name: SpriteName, scale = 3, frame = 0): HTMLCanvasElement {
  const f = frame ? 1 : 0;
  const key = `${name}:${scale}:${f}`;
  let cached = whiteSpriteCache.get(key);
  if (!cached) {
    cached = buildSpriteCanvas(name, scale, { frame: f, white: true });
    whiteSpriteCache.set(key, cached);
  }
  return cached;
}

export function getEyeGlowCanvas(
  name: SpriteName,
  scale = 3
): { canvas: HTMLCanvasElement; pad: number } | null {
  const spec = EYE_GLOW_SPECS[name];
  if (!spec) return null;
  const key = `${name}:${scale}`;
  let cached = eyeGlowCache.get(key);
  if (cached) return cached;

  const [rows] = SPRITE_DEFS[name];
  const [chars, col] = spec;
  const h = rows.length;
  const w = rows[0].length;
  const pad = 5 * scale;
  const canvas = document.createElement('canvas');
  canvas.width = (w + 2) * scale + pad * 2;
  canvas.height = (h + 2) * scale + pad * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const pts: Array<[number, number]> = [];
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      if (chars.includes(rows[j][i])) {
        pts.push([(i + 1.5) * scale + pad, (j + 1.5) * scale + pad]);
      }
    }
  }

  for (const [px, py] of pts) {
    const grad = ctx.createRadialGradient(px, py, 0, px, py, scale * 3.2);
    grad.addColorStop(0, `${col}cc`);
    grad.addColorStop(1, `${col}00`);
    ctx.fillStyle = grad;
    ctx.fillRect(px - scale * 3.2, py - scale * 3.2, scale * 6.4, scale * 6.4);
  }
  ctx.fillStyle = col;
  for (const [px, py] of pts) {
    ctx.fillRect(px - scale / 2, py - scale / 2, scale, scale);
  }

  cached = { canvas, pad };
  eyeGlowCache.set(key, cached);
  return cached;
}

export function getGemTierSprite(tier: 'green' | 'cyan' | 'gold', scale = 2): HTMLCanvasElement {
  const key = `gem:${tier}:${scale}`;
  let cached = spriteCache.get(key);
  if (!cached) {
    const overridePalette =
      tier === 'gold'
        ? { w: '#fff6cc', c: '#f2b630', C: '#a86b14' }
        : tier === 'cyan'
          ? { w: '#e8f8ff', c: '#5cc4e8', C: '#266996' }
          : undefined;
    cached = buildSpriteCanvas('gem', scale, { overridePalette });
    spriteCache.set(key, cached);
  }
  return cached;
}

export function getSpriteDataUrl(name: SpriteName, scale = 3, frame = 0): string {
  const f = frame ? 1 : 0;
  const key = `${name}:${scale}:${f}`;
  let url = dataUrlCache.get(key);
  if (!url) {
    url = getSprite(name, scale, f).toDataURL();
    dataUrlCache.set(key, url);
  }
  return url;
}
