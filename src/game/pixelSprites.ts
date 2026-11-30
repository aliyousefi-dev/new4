import { AllySpiritKind, EnemyKind, NightfarerId, WeaponDef } from './types';

type PixelGrid = string[];
type Palette = Record<string, string>;

const spriteCache = new Map<string, HTMLCanvasElement>();

function bakeGrid(key: string, grid: PixelGrid, palette: Palette): HTMLCanvasElement {
  const existing = spriteCache.get(key);
  if (existing) return existing;

  const h = grid.length;
  const w = grid[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

const WYLDER_IDLE: PixelGrid = [
  '...............oo.....',
  '......oooooo..oWWo....',
  '....ooHHHHHHooGGoo....',
  '...oWWWHHHHHHHSo......',
  '....ooSHBBBHHSo.......',
  '.....oSDDDDDDSo.......',
  '....ooDDDDDDDDoo......',
  '...oHHHDDDDDDHHHo.....',
  '..oHHSSCCCCCCSSHHo....',
  '..oHSSCCCCCCCCSSHo....',
  '..oDDSCCCCCCCCSDDo....',
  '...ooSCCCCCCCCSoo.....',
  '....oDGGGGGGGGDo......',
  '....oCCCCCCCCCCo......',
  '....oCCCHHHHCCCo......',
  '....oCCCCCCCCCCo......',
  '.....oDDDooDDDo.......',
  '.....oSSSooSSSo.......',
  '......oSSo..oSSo......',
  '......oDDo..oDDo......',
  '......oBBo..oBBo......',
  '......oBBo..oBBo......',
  '......ooo....ooo......',
  '......................',
];

const GUARDIAN_IDLE: PixelGrid = [
  '.......oooooo.........',
  '......oGGGGGGoo.......',
  '.....oGGoGGGGYYo......',
  '.....oGGGGGYYYo.......',
  '......oWWWWWWo........',
  '..ooo.oWWWWWWo.ooo....',
  '.oMMMoHHHHHHHHoMMMo...',
  'oMFFMoHHWGGWHHoMFFMo..',
  'oMFFMoSHSSSSSHoMFFMo..',
  'oMMBBoSHHGGHHSoBBMMo..',
  '.oMBo.oSSSSSSo.oBBo...',
  '.ooo..oSGGGGSo..ooo...',
  '......oBBBBBBoo.......',
  '......oSSHHSSo........',
  '......oSSSSSSo........',
  '......oSSooSSo........',
  '......oSSo..oSSo......',
  '......oHHo..oHHo......',
  '......oSSo..oSSo......',
  '......oBBo..oBBo......',
  '......oBBo..oBBo......',
  '......ooo....ooo......',
  '......................',
  '......................',
];

const RECLUSE_IDLE: PixelGrid = [
  '.........oooo.........',
  '........oPPPMo........',
  '.......oPPPPPPo.......',
  '......oPPPMPPPPo......',
  '..ooooPPPPPPPPPPoooo..',
  '.oPPPPPPPPPPPPPPPPPPo.',
  '..ooooWWBBBBBBWWoooo..',
  '....oWWSSBBBBSSWWo....',
  '....oWWoSSSSSSoWWo....',
  '...oWWoPPRRRRPPoWWo...',
  '..oMMoPPPRRRRPPPoMMo..',
  '..oMMoRPPPPPPPPRoMMo..',
  '..oPBoRPPPPPPPPRoBPo..',
  '...oo.oPPPPPPPPo.oo...',
  '......oPPRRRRPPo......',
  '......oPPPPPPPPo......',
  '......oPPRRRRPPo......',
  '......oPPooooPPo......',
  '......oPPo..oPPo......',
  '......oDDo..oDDo......',
  '......oDDo..oDDo......',
  '......ooo....ooo......',
  '......................',
  '......................',
];

const IRONEYE_IDLE: PixelGrid = [
  '.........oo.oo........',
  '........oWWoSWo.......',
  '.......oCCCCCCCo......',
  '......oCCGGGGCCCo.....',
  '......oCMBBBBBMCo.....',
  '....ooCMBBBBBBMCoWWo..',
  '...oLLoCCCCCCCCCoDDo..',
  '..oDDCoCCGGGGGCCoLLo..',
  '..oDDDoCCGGGGGCCoDDo..',
  '..oBBDoCCCCCCCCCoBBo..',
  '...ooo.oCMMMMMCo.ooo..',
  '.......oLLLLLLLo......',
  '......oCCCCCCCCCo.....',
  '......oCCGGGGGCCo.....',
  '......oCMMMMMMMCo.....',
  '......oDDooooDDo......',
  '......oDDo..oDDo......',
  '......oDDo..oDDo......',
  '......oDDo..oDDo......',
  '......oBBo..oBBo......',
  '......oBBo..oBBo......',
  '......ooo....ooo......',
  '......................',
  '......................',
];

const DUCHESS_IDLE: PixelGrid = [
  '........ooooo.........',
  '.......oWWWWSo........',
  '......oWWSSSWWo.......',
  '......oWSLLLSWWo......',
  '......oWSFEFFSWo......',
  '.......oSFFSSGo.......',
  '.....ooBBWWBBBoWWo....',
  '....oDDDDCCCCDDDoo....',
  '...oRBDoGGCCCCGGDo....',
  '...oRBCoBCCCCCCoCo....',
  '..oRBoCoSGGGGSoCo.....',
  '..oRBoGoCCSSCCoGo.....',
  '..oRBoGoCCCCCCoGo.....',
  '..oRBoWoCCWWCCoWo.....',
  '..oBCo.oCCWWCCo.......',
  '...oo..oCCWWCCo.......',
  '......oCCWWWWCCo......',
  '......oWSo..oSWo......',
  '......oWSo..oSWo......',
  '......oBBo..oBBo......',
  '......oBBo..oBBo......',
  '......ooo....ooo......',
  '......................',
  '......................',
];

const RAIDER_IDLE: PixelGrid = [
  '..ooo............ooo..',
  '.oWWoo..........ooWWo.',
  '.oWHHoo.oooooo.ooHHWo.',
  '..oHHHooHHHHHHooHHHo..',
  '...oooHHBBBBBBHHooo...',
  '....ooHSSWWWWSSHoo....',
  '..ooFFSSDDDDDDSSFFoo..',
  '.oFFFSGGGGGGGGGGSFFFo.',
  'oFFFSDDDSSSSSSDDDSFFFo',
  'oFFSSDDSSGGGGSSDDSSFFo',
  'oBBSSDDDSSSSSSDDDSSBBo',
  '.oo.oGGGGGGGGGGGGGo.oo',
  '....oFFDDDDDDDDDFFo...',
  '....oFFFDDDDDDFFFo....',
  '....oDDDDDDDDDDDDoo...',
  '.....oDDDooooDDDo.....',
  '.....oDDDo..oDDDo.....',
  '.....oSSSo..oSSSo.....',
  '......oDDo..oDDo......',
  '......oBBo..oBBo......',
  '......oBBo..oBBo......',
  '......ooo....ooo......',
  '......................',
  '......................',
];

const EXECUTOR_IDLE: PixelGrid = [
  '.......oooooo.........',
  '......oYYYYYYoo.......',
  '.....oYGGGGGGYTo......',
  '.....oGGGGGGGGTo......',
  '.....oGCCGGCCGTTo.....',
  '....ooGGGGGGGGToo.....',
  '...oTTGYYYYYYGTTTo....',
  '..oMMGGGGGGGGGGMTo....',
  '..oGGGCCGGGGCCCGGo....',
  '..oGGGCGGGGGGCGGGo....',
  '..oDDoTTTTTTTTToDDo...',
  '...oo.oGWWGGGGoo.oo...',
  '......oGWWGGGGGo......',
  '......oGGGGGGGGo......',
  '......oCCGGGGCCo......',
  '......oCCooooCCo......',
  '......oGGo..oGGo......',
  '......oGGo..oGGo......',
  '......oCCo..oCCo......',
  '......oDDo..oDDo......',
  '......oDDo..oDDo......',
  '......ooo....ooo......',
  '......................',
  '......................',
];

const REVENANT_IDLE: PixelGrid = [
  '.....oooBBBBBBooo.....',
  '....oBBCCWWWWCCBBo....',
  '....oLLWWWWWWWWLLo....',
  '...oLLWWFFFFFFWWLLo...',
  '...oLWWFEFFEFWWLMo....',
  '...oLMWWFFFFFFWWMLo...',
  '..oMMLWWGWWWWGWWMLLo..',
  '.oMMLLoSWWGWWGSoLLMMo.',
  '.oMLLoWWWWSSWWWWoLLMo.',
  '.oMLoWWWWSGGSWWWWoLMo.',
  '..oo.oFFoSWWSoFFo.oo..',
  '....oMWWWWWWWWWWMo....',
  '...oMWWWSWWWWWSWWMo...',
  '...oMWWWSWWWWWSWWMo...',
  '..oMWWWWSWWWWWSWWWMo..',
  '..oMWWWWSWWWWWSWWWMo..',
  '..oMSWWWSWWWWWSWWSMo..',
  '..oSSWWWSWWWWWSWWSSo..',
  '..oSSSSSSGGGGSSSSSSo..',
  '...ooWWWWWWWWWWWWoo...',
  '.....ooDDooooDDoo.....',
  '.......oo....oo.......',
  '......................',
  '......................',
];

const SCHOLAR_CLASS_IDLE: PixelGrid = [
  '.......oooooo.........',
  '......oHHHHHHo........',
  '.....oHHHHHHHHo.......',
  '.....oHFFBBFFHo.......',
  '.....oFBFFFFBFo.......',
  '.....oFHHHHHHFo.......',
  '....ooDRRRRRRDoo......',
  '...oDDDDWWWWDDDDoo....',
  '..oRWWWLWWWWWWWWWRo...',
  '..oRWWWLWWWWWWWWWRo...',
  '..oLLooWWLLLWWWWLLo...',
  '...oo.oWWLLLLLWo.oo...',
  '......oLLLLLLLLo......',
  '......oWWWWWWWWo......',
  '......oWWSSSSWWo......',
  '......oWWWWWWWWo......',
  '......oDDooooDDo......',
  '......oDDo..oDDo......',
  '......oDDo..oDDo......',
  '......oBBo..oBBo......',
  '......oBBo..oBBo......',
  '......ooo....ooo......',
  '......................',
  '......................',
];

const UNDERTAKER_IDLE: PixelGrid = [
  '.......oooooo.........',
  '......oBBBBBBoo.......',
  '.....oBBCCCCBBBo......',
  '.....oBCFFFFFFBo......',
  '.....oBCFBFFBFBo......',
  '....ooBBWWWWWWBBoo....',
  '...oBBBCWWWWWWCBBBo...',
  '..oBWWBBBBBBBBBBWWBo..',
  '..oBWWBCBBBBBBCBWWBo..',
  '..oBBoBBBBBBBBBoBBo...',
  '...oo.oBGGGGGBo.oo....',
  '......oBBBBBBBBo......',
  '.....oBBBBWWBBBBo.....',
  '.....oBBBBWWWSBBo.....',
  '.....oBBBBWWWSBBo.....',
  '.....oBBBoWWoBBBo.....',
  '......oBBo..oBBo......',
  '......oBBo..oBBo......',
  '......oBBo..oBBo......',
  '......oBBo..oBBo......',
  '......oBBo..oBBo......',
  '......ooo....ooo......',
  '......................',
  '......................',
];

const CRUCIBLE_BEAST_GRID: PixelGrid = [
  '..oo..........oo..',
  '.oYYoo..oo..ooYYo.',
  '..oYYYoYYYYoYYYo..',
  '..oYYYYGGGGYYYYo..',
  '.ooGGGRRWWWRGGoo..',
  'oGGGGGGGGGGGGGGGGo',
  'oGYYGGRRRRRRGGYYGo',
  'oGGGGGGGGGGGGGGGGo',
  '.oGGGGYYYYYYGGGGo.',
  '..oGGGGGGGGGGGGo..',
  '..oGGGGooooGGGGo..',
  '..oGGGo....oGGGo..',
  '..oYYo......oYYo..',
  '..ooo........ooo..',
];

const SPIRIT_HELEN_GRID: PixelGrid = [
  '.....oooooo.....',
  '....oCCCCCCo....',
  '...oCCWWWWCCo...',
  '....oCWWWWCo....',
  '...ooCCCCCCoo...',
  '..oWWCCCCCCWWo..',
  '...oCCCCCCCCo...',
  '...oCCWWWWCCo...',
  '....oCCooCCo....',
  '....oCC..CCo....',
  '....ooo..ooo....',
];

const SPIRIT_FREDERICK_GRID: PixelGrid = [
  '....oooooooo....',
  '...oYYYYYYYYo...',
  '..oYYBBBBBBYYo..',
  '..oYYYYYYYYYYo..',
  '.ooCCCCCCCCCCoo.',
  'oWWCCCCCCCCCCWWo',
  'oWWCCWWWWWWCCWWo',
  '.oCCCCCCCCCCCCo.',
  '..oCCCooooCCCo..',
  '..oCCo....oCCo..',
  '..ooo......ooo..',
];

const SPIRIT_SEBASTIAN_GRID: PixelGrid = [
  '...oo..oo..oo...',
  '..oWWooWWooWWo..',
  '...oWWWWWWWWo...',
  '...oWBBWWBBWo...',
  '....oWWWWWWo....',
  '.oooCCCCCCCCooo.',
  'oWWCCWWWWWWCCWWo',
  'oWWCCCCCCCCCCWWo',
  '.ooCCWWWWWWCCoo.',
  '...oCCCCCCCCo...',
  '...oCCo..oCCo...',
  '...ooo....ooo...',
];

const SPIRIT_GHOST_GRID: PixelGrid = [
  '.....oooooo.....',
  '....oCCCCCCo....',
  '...oCCWWWWCCo...',
  '....oCCCCCCo....',
  '...ooCCCCCCoo...',
  '..oCCWWWWWWCCo..',
  '..oCCCCCCCCCCo..',
  '...oCCCCCCCCo...',
  '...oCCo..oCCo...',
  '....oo....oo....',
];

const FOOTMAN_GRID: PixelGrid = [
  '.....oooooo.....',
  '....oMMMMMMo....',
  '....oMDDDDMo....',
  '....oDRRRDDo....',
  '...ooDDDDDDo....',
  '..oTTDDDDDDTTo..',
  '..oTTDMMMMDTTo..',
  '..oTTDDDDDDTTo..',
  '...oDDDDDDDDo...',
  '....oDDDDDDo....',
  '....oDDoDDDo....',
  '....oDD..DDo....',
  '....oBo..oBo....',
  '....ooo..ooo....',
];

const SCHOLAR_GRID: PixelGrid = [
  '.....oooooo.....',
  '....oCCCCCCo....',
  '...oCCCCCCCCo...',
  '...oCCBBBBCCo...',
  '....oCBBBBCo....',
  '...ooBBBBBBoo...',
  '..oBBCWWWWCBBo..',
  '..oBBCCCCCCBBo..',
  '..oBBBBBBBBBBoo.',
  '...oBBBBBBBBo...',
  '...oBBBBBBBBo...',
  '....oBBooBBo....',
  '....oBo..oBo....',
  '....ooo..ooo....',
];

const RAIDER_GRID: PixelGrid = [
  '....oooooooo....',
  '...oHHHHHHHHo...',
  '..oHHBBBBBBHHo..',
  '..oHBBRRRRBBHo..',
  '..ooBBBBBBBBoo..',
  '.oFFBBBBBBBBFFo.',
  '.oFFBBMMMMBBFFo.',
  '.oFFBBRRRRBBFFo.',
  '..oFFBBBBBBFFo..',
  '...oBBBBBBBBo...',
  '...oBBBBBBBBo...',
  '...oBBBo.oBBBo..',
  '...oBBo...oBBo..',
  '...ooo.....ooo..',
];

const CRUCIBLE_GRID: PixelGrid = [
  '...oooooooooo...',
  '..oGGGGGGGGGGoo.',
  '..oGGYYYYYYGGGo.',
  '..oGGGBBBBGGGGo.',
  '..oGGGooooGGGGo.',
  '.ooGGGGGGGGGGoo.',
  'oCCGGGGMMMMGGGGo',
  'oCCGGGMYRYMGGGGo',
  'oCCGGGGMMMMGGGGo',
  '.oCGGGGGGGGGGGo.',
  '..oGGGGGGGGGGoo.',
  '..oGGGGBBBBGGGo.',
  '...oGGGo.oGGGo..',
  '...oGGGo.oGGGo..',
  '...oBBo...oBBo..',
  '...ooo.....ooo..',
];

const WOLF_GRID: PixelGrid = [
  '................',
  '..oo.......oo...',
  '.oSSo.....oSSo..',
  '.oSSSooooSSSSo..',
  '..oSSCCCCSSSo...',
  '..oCCWWSSCCCo...',
  '..oSSSSSSSSSo...',
  '...oSSSSSSSo....',
  '..ooSSSSSSSoo...',
  '.oSSo.oo..oSSo..',
  '.oBo.......oBo..',
  '.ooo.......ooo..',
];

const TREE_SENTINEL_GRID: PixelGrid = [
  '.....ooYYoo.....',
  '....oGGGGGGoo...',
  '...oGGYYYYGGGo..',
  '...oGGBBBBGGo...',
  '..ooGGGGGGGGoo..',
  '.oYYGGGGGGGGYYo.',
  'oGGGGGGGGGGGGGG.',
  'oGGMMMMYYMMMMGGo',
  'oGGMMGGGGGGMMGGo',
  '.oGGGGGGGGGGGGo.',
  '..oGGGo..oGGGo..',
  '..oGGo....oGGo..',
  '..oBBo....oBBo..',
  '..ooo......ooo..',
];

const BLOODHOUND_GRID: PixelGrid = [
  '....oooooooo....',
  '...oSSSSSSSSo...',
  '..oSSSRRRRSSSo..',
  '..ooSSSSSSSSoo..',
  '.oCCSSSSSSSSCCo.',
  '.oCCSSMMMMSSCCo.',
  '..oCCSSSSSSCCo..',
  '..oCCSSRRSSCCo..',
  '...oSSSSSSSSo...',
  '...oSSSo.oSSSo..',
  '..oSSo.....oSSo.',
  '..ooo.......ooo.',
];

const LORETTA_GRID: PixelGrid = [
  '....ooCCCCoo....',
  '...oCWWWWWWCo...',
  '...oCCBBBBCCo...',
  '..ooCCCCCCCCoo..',
  '.oBBCCCCCCCCBBo.',
  'oBBBCCWWWWCCBBBo',
  'oBBBCCCCCCCCBBBo',
  '.oBBCCCCCCCCBBo.',
  '..oBBBBBBBBBBo..',
  '..oBBo.oo.oBBo..',
  '..ooo......ooo..',
];

const MAGMA_WYRM_GRID: PixelGrid = [
  '.oo..........oo.',
  'oFFoo..oooo..oo.',
  'oFRFFooFFFFooFFo',
  '.oFFFFFFFFFFFFo.',
  '..oFFRRRRRRFFo..',
  '.ooFFRYYYYRFFoo.',
  'oFFFFRRRRRRFFFFo',
  'oFFFFFFFFFFFFFFo',
  '.oFFFooFFooFFFo.',
  '..oFFo.oo.oFFo..',
  '..oRRo....oRRo..',
  '..ooo......ooo..',
];

const ERDTREE_AVATAR_GRID: PixelGrid = [
  '...ooYYYYYYoo...',
  '..oYYGGGGGGYYo..',
  '.oGGGGWWWWGGGGo.',
  '.oGGGBBBBBBGGBo.',
  'oGGGGGGGGGGGGGGo',
  'oGYYGMMMMMMGYYGo',
  'oGGGGMYYYYMGGGGo',
  'oGGGGMMMMMMGGGGo',
  '.oGGGGGGGGGGGGo.',
  '..oGGGooooGGGo..',
  '..oGGGo..oGGGo..',
  '..oBBo....oBBo..',
  '..ooo......ooo..',
];

const DEATH_BIRD_GRID: PixelGrid = [
  '.oo..........oo.',
  'oCCo..oooo..oCCo',
  'oCCCoCCCCCCoCCCo',
  '.oCCCWWCCWWCCCo.',
  '..oCCCCCCCCCCo..',
  '.ooCCBBBBBBCCoo.',
  'oCCCCBBWWBBCCCCo',
  'oCCCCBBBBBBCCCCo',
  '.oCCCooCCooCCCo.',
  '..oCCo....oCCo..',
  '..oBBo....oBBo..',
  '..ooo......ooo..',
];

const GODSKIN_GRID: PixelGrid = [
  '.....ooWWoo.....',
  '....oWWWWWWo....',
  '....oWBBBBWo....',
  '...ooWWWWWWoo...',
  '..oPPWWWWWWPPo..',
  '..oPPWGGGGWPPo..',
  '..oPPWWWWWWPPo..',
  '...oPPPPPPPPo...',
  '...oPPWWWWPPo...',
  '...oPPWWWWPPo...',
  '....oPPooPPo....',
  '....oBo..oBo....',
  '....ooo..ooo....',
];

const MARGIT_GRID: PixelGrid = [
  '...oo......oo...',
  '..oYYo....oYYo..',
  '...oYYooooYYo...',
  '...oHHHHHHHHo...',
  '..oHHHRRRRHHHo..',
  '..oHHHHHHHHHHo..',
  '.ooTTTTTTTTTToo.',
  'oTTTGGGGGGGGTTTo',
  'oTTTGGMMMMGGTTTo',
  'oTTTGGGGGGGGTTTo',
  '.oTTTTTTTTTTTTo.',
  '..oTTTTTTTTTTo..',
  '..oTTTToTTTTo...',
  '...oTTo..oTTo...',
  '...oBBo..oBBo...',
  '...ooo....ooo...',
];

const GLADIUS_GRID: PixelGrid = [
  '.oo......oooo......oo...',
  'oVVoo...oVVVVo...ooVVo..',
  'oVRVVo.oVVRRVVo.oVVRVo..',
  '.oVVVVooVVVVVVooVVVVo...',
  '..oVVVFFVVFFVVFFVVVo....',
  '...oVVFFFFFFFFFVVVo.....',
  '..ooVVFFRRRRRRFFVVoo....',
  '.oVVVVFRRRRRRRRFVVVVo...',
  '.oVVVFFRRRRRRRRFFVVVo...',
  '..oVVVVFFFFFFFFVVVVo....',
  '...oVVVVVVVVVVVVVVo.....',
  '...oVVVooVVVVooVVVo.....',
  '..oVVVo..oVVo..oVVVo....',
  '..oRRo...oRRo...oRRo....',
  '..ooo....ooo....ooo.....',
];

const HEOLSTOR_GRID: PixelGrid = [
  '..oo...oooo...oo....oo..',
  '.oCCo.oCCCCo.oCCo..oCCo.',
  '.oCVVoCVVVVCoCVVo.oCVVo.',
  '..oVVVVWWWWVVVVooVVVVo..',
  '...oVVVCCCCVVVVVVVVVo...',
  '..ooVVCCCCCCVVVVCCVVo...',
  '.oCCVVCWWWWCVVVVWWVCo...',
  'oCCCVVCCCCCCVVVVCCVVCoo.',
  '.oCCVVVVVVVVVVVVVVVVCCo.',
  '..oVVVVCCCCVVVVCCCCVVo..',
  '...oVVVo..oVVVo..oVVVo..',
  '..oCCCo...oCCCo...oCCCo.',
  '..oooo....oooo....oooo..',
];

const GRACE_GRID: PixelGrid = [
  '.......yy.......',
  '......yYYy......',
  '.....yYWWYy.....',
  '.....yYYYYy.....',
  '......yYYy......',
  '.......GG.......',
  '......GGGG......',
  '.....GGYYGG.....',
  '....oSSSSSSo....',
  '...oSSDDDDSSo...',
  '..oSSDDDDDDSSo..',
  '..oooooooooooo..',
];

const HAWK_TREE_GRID: PixelGrid = [
  '.....ooCCoo.....',
  '....oCCWWCCo....',
  '..ooCCCCCCCCoo..',
  '.oCCWWCCCCWWCCo.',
  '..oCCCCCCCCCCo..',
  '....ooCCCCoo....',
  '......oBBo......',
  '.....oBBBBoo....',
  '....oBBSSBBBo...',
  '....oSSSSSSSo...',
  '...ooSDDDDSSoo..',
  '...ooooooooooo..',
];

const SPIRIT_HAWK_UP: PixelGrid = [
  '.oo............oo.',
  'oCCo..........oCCo',
  'oCWWo...oo...oWWCo',
  '.oCCCooCCCCooCCCo.',
  '..oCCCCWWWWCCCCo..',
  '...ooCCCCCCCCoo...',
  '.....oCCYYCCo.....',
  '......oCCCCo......',
  '.....oCC..CCo.....',
  '.....oo....oo.....',
];

const SPIRIT_HAWK_DOWN: PixelGrid = [
  '.......oooo.......',
  '......oWWWWo......',
  '....ooCCCCCCoo....',
  '..ooCCYYYYYYCCoo..',
  '.oCCCooCCCCooCCCo.',
  'oCCCo..oCCo..oCCCo',
  'oCCo...oCCo...oCCo',
  '.oo....oCCo....oo.',
  '.......oCCo.......',
  '........oo........',
];

const SHRINE_CHEST_GRID: PixelGrid = [
  '....oooooooo....',
  '...oGGGGGGGGo...',
  '..oGGYYYYYYGGo..',
  '..oGGCCCCCCGGoo.',
  '..oGGGGGGGGGGGo.',
  '..oDDDDDDDDDDDo.',
  '..oDDGGGGGGDDDo.',
  '..oDDDDDDDDDDDo.',
  '..ooooooooooooo.',
];

const FLASK_PICKUP_GRID: PixelGrid = [
  '.....oooo.....',
  '....oGGGGoo...',
  '....oYYYYGo...',
  '.....oGGo.....',
  '...ooRRRRoo...',
  '..oRRRRRRRRo..',
  '..oRRRWWWRRo..',
  '..oRRRRRRRRo..',
  '...oRRRRRRo...',
  '...oooooooo...',
];

const WEAPON_PEDESTAL_GRID: PixelGrid = [
  '......oo......',
  '.....oCCo.....',
  '.....oWWo.....',
  '.....oCCo.....',
  '....oGGGGoo...',
  '.....oCCo.....',
  '...ooSSSSoo...',
  '..oSSDDDDSSo..',
  '..oooooooooo..',
];

const PEDESTAL_PLINTH_GRID: PixelGrid = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '...oooooooooo...',
  '..oSSSSSSSSSSo..',
  '.oSSDDDDDDDDSSo.',
  '.oSDGGGGGGGGDSo.',
  '.oDDDDDDDDDDDDo.',
  '.oooooooooooooo.',
];

const WEAPON_GRIDS: Record<WeaponDef['weaponType'], PixelGrid> = {
  greatsword: [
    '............oooo',
    '...........oWWCo',
    '..........oWWCCo',
    '.........oWWCCo.',
    '........oWWCCo..',
    '.......oWWCCo...',
    '......oWWCCo....',
    '.....oWWCCo.....',
    '..oooWWCCo......',
    '.oGGWWCCo.......',
    '..ooGGoo........',
    '..oBGo..........',
    '.oBGo...........',
    'oGGo............',
    'ooo.............',
    '................',
  ],
  colossal: [
    '...........ooooo',
    '..........oWWWCo',
    '.........oWWCCCo',
    '........oWWCCCo.',
    '.......oWWCCCo..',
    '......oWWCCCo...',
    '.....oWWCCCo....',
    '....oWWCCCo.....',
    '.ooooWWCCo......',
    'oGGGGWCCo.......',
    '.ooooGGoo.......',
    '..oBBGo.........',
    '.oBBGo..........',
    'oGGGo...........',
    'oooo............',
    '................',
  ],
  katana: [
    '..............oo',
    '.............oWo',
    '............oWCo',
    '...........oWCo.',
    '..........oWCo..',
    '.........oWCo...',
    '........oWCo....',
    '.......oWCo.....',
    '......oWCo......',
    '....ooWCo.......',
    '...oGGCo........',
    '...oGGoo........',
    '..oBBo..........',
    '.oBBo...........',
    'oGGo............',
    'ooo.............',
  ],
  halberd: [
    '............oooo',
    '...........oWWCo',
    '..........oWWCCo',
    '........oooWCCCo',
    '.......oCCWWCCo.',
    '......oCCWWCCo..',
    '......oCCWSoo...',
    '.......ooSSo....',
    '.......oBBo.....',
    '......oBBo......',
    '.....oBBo.......',
    '....oBBo........',
    '...oBBo.........',
    '..oBBo..........',
    '.oGGo...........',
    '.ooo............',
  ],
  rapier: [
    '..............oo',
    '.............oWo',
    '............oWCo',
    '...........oWCo.',
    '..........oWCo..',
    '.........oWCo...',
    '........oWCo....',
    '.......oWCo.....',
    '......oWCo......',
    '....ooGCo.......',
    '...oGGGo........',
    '..oGoBGo........',
    '.oGoBGo.........',
    'oGGoGo..........',
    'oooo............',
    '................',
  ],
  curved_sword: [
    '...........ooooo',
    '.........ooWWWCo',
    '........oWWCCCo.',
    '.......oWWCCoo..',
    '.......oWCCo....',
    '......oWCCo.....',
    '.....oWCCo......',
    '....oWCCo.......',
    '...oWCCo........',
    '..oWCCo.........',
    '.oGGoo..........',
    '.oBGo...........',
    'oBGo............',
    'oGo.............',
    'oo..............',
    '................',
  ],
  dagger: [
    '................',
    '................',
    '...........ooo..',
    '..........oWCo..',
    '.........oWWCo..',
    '........oWWCo...',
    '.......oWWCo....',
    '......oWWCo.....',
    '....ooGGoo......',
    '...oBGGoo.......',
    '..oBGo..........',
    '..ooo...........',
    '................',
    '................',
    '................',
    '................',
  ],
  hammer: [
    '...........oooo.',
    '..........oCCSSo',
    '.........oCCWSSo',
    '........oCCSSSSo',
    '........oSSSSSSo',
    '.........ooGGoo.',
    '........oBBo....',
    '.......oBBo.....',
    '......oBBo......',
    '.....oBBo.......',
    '....oBBo........',
    '...oBBo.........',
    '..oBBo..........',
    '.oGGo...........',
    '.ooo............',
    '................',
  ],
  staff: [
    '...........oooo.',
    '..........oCCWCo',
    '.........oCWWWCo',
    '.........oCCCCCo',
    '..........ooGoo.',
    '.........oGGo...',
    '........oBBo....',
    '.......oBBo.....',
    '......oBBo......',
    '.....oBBo.......',
    '....oBBo........',
    '...oBBo.........',
    '..oBBo..........',
    '.oBBo...........',
    '.ooo............',
    '................',
  ],
  claws: [
    '...........ooo..',
    '..........oWWCo.',
    '.......ooooWCo..',
    '......oWWCoCo...',
    '.....oWCo..ooo..',
    '....oWCo..oWWCo.',
    '...ooCo..oWCo...',
    '..oDDoo.oWCo....',
    '.oDDCDooCCo.....',
    '.oDDDDDDoo......',
    '..oGGGGoo.......',
    '..oDDDDo........',
    '...oooo.........',
    '................',
    '................',
    '................',
  ],
  bow: [
    '.......oooo.....',
    '......oBBCCo....',
    '.....oBo.ooWo...',
    '....oBo...oWo...',
    '...oBo...oWWCo..',
    '..oBo...oWCoWo..',
    '..oBo..oBCo.oWo.',
    '..oBo.oBCo..oWo.',
    '..oCCoBCo...oWo.',
    '..oBoBCo...oBCo.',
    '...ooBCo..oBBo..',
    '....oBo..oBBo...',
    '...oWCo.oCCo....',
    '..oCCo.oooo.....',
    '...oo...........',
    '................',
  ],
  shield: [
    '..oooooooooooo..',
    '.oGGGGGGGGGGGGo.',
    '.oGCCCCCCCCCCGo.',
    '.oGCDDDWWDDDCGo.',
    '.oGCDDDYYDDDCGo.',
    '.oGCWWWWWWWWCGo.',
    '.oGCDDDYYDDDCGo.',
    '.oGCDDDWWDDDCGo.',
    '..oCCDDSSDDCCo..',
    '..oCCDDDDDDCCo..',
    '...oCCDDDDCCo...',
    '....oCCDDCCo....',
    '.....oCCCCo.....',
    '......oGGo......',
    '.......oo.......',
    '................',
  ],
  seal: [
    '................',
    '......oooo......',
    '....ooGGGGoo....',
    '...oGGCCCCGGo...',
    '..oGCW.YY.WCGo..',
    '..oGC.YWWY.CGo..',
    '..oGCYYWWYYCGo..',
    '..oGC.YWWY.CGo..',
    '...oGCWYYWCGo...',
    '....oGGCCGGoo...',
    '.....ooGGoo.....',
    '......oCCo......',
    '......oGGo......',
    '.......oo.......',
    '................',
    '................',
  ],
};

const TRAINING_DUMMY_GRID: PixelGrid = [
  '.....oooooo.....',
  '....oSSSSSSo....',
  '....oSMMMMSo....',
  '....oSSSSSSo....',
  '.....ooBBoo.....',
  '.oooBBBBBBBBooo.',
  '.oWWBTTTTTTBWWo.',
  '.oooBTTTTTTBooo.',
  '....oTTGGTTTo...',
  '....oTTTTTTTo...',
  '.....oBBBBoo....',
  '......oBBo......',
  '......oBBo......',
  '....ooBBBBo.....',
  '...oBBBBBBBoo...',
  '...oooooooooo...',
];

const LIBRA_GRID: PixelGrid = [
  '..oo..............oo..',
  '.oYYo...oooooo...oYYo.',
  '..oYYooYYYYYYYYooYYo..',
  '...oYYoYGGGGGGYoYYo...',
  '....ooGVVVVVVVVGoo....',
  '...ooGVVYYYYYYVVGoo...',
  '..oGGVVVWWWWWWVVVGGo..',
  '..oGGVVVVVVVVVVVVGGo..',
  '.oYYGGVVVRRRRVVVGGYYo.',
  '.oYYGGVVVVVVVVVVGGYYo.',
  '..ooGGVVVVGGVVVVGGoo..',
  '....oGVVVVVVVVVVGo....',
  '...oGGVVVVVVVVVVGGo...',
  '...oGVVVVVVVVVVVVGo...',
  '....oVVVVVVVVVVVVo....',
  '....oVVVoo..ooVVVo....',
  '....oYYo......oYYo....',
  '....ooo........ooo....',
];

const ADEL_GRID: PixelGrid = [
  '..ooo............ooo..',
  '.oVVVo..oooooo..oVVVo.',
  '.oVYYVooVVVVVVooVYYVo.',
  '..oVVVVVVWWWWVVVVVVo..',
  '.ooVVVWWYYYYYYWWVVVoo.',
  'oVVVVWRRRVVVVRRRWWVVVo',
  'oVVVWWWRRWWWWWRRWWVVVo',
  '.oVVVWWYYYYYYYYWWVVVo.',
  '..ooVVVVVVVVVVVVVVoo..',
  '..oFFVVVVYYYYVVVVFFo..',
  '.oFFFVVVVVVVVVVVVFFFo.',
  '..ooFVVVVVVVVVVVVFoo..',
  '....oVVVVooooVVVVo....',
  '...oVVVVo....oVVVVo...',
  '...oFFVo......oVFFo...',
  '...oooo........oooo...',
];

const GNOSTER_BEETLE_GRID: PixelGrid = [
  '.oo................oo.',
  'oCCo....oooooo....oCCo',
  'oCCCo..oCCCCCCo..oCCCo',
  '.oCCCoCCCCCCCCCCoCCCo.',
  '..ooCCGGGGGGGGGGCCoo..',
  '..oGGGGGGGGGGGGGGGGo..',
  '.oGGGGGYYGGGGYYGGGGGo.',
  'oGGGGGCCCCCCCCCCGGGGGo',
  'oGGGGGCCBBBBBBCCGGGGGo',
  '.oGGGGCCCCCCCCCCGGGGo.',
  '..oGGGGGGGGGGGGGGGGo..',
  '..oCCGGGGooooGGGGCCo..',
  '.oCCo.oGGo..oGGo.oCCo.',
  '.ooo..ooo....ooo..ooo.',
];

const GNOSTER_MOTH_GRID: PixelGrid = [
  'ooo....oooooo....ooo..',
  'oWWoo.oCCCCCCo.ooWWo..',
  'oWCCCoCCWWWWCCoCCCWo..',
  '.oWCCCCCCCCCCCCCCWo...',
  '..oWCCYYYYYYYYCCWo....',
  '..ooCCWWWWWWWWCCoo....',
  '.oCCCBBBBBBBBBBCCCo...',
  'oCCCBBBBWWWWBBBBCCCo..',
  '.ooCCBBBBBBBBBBCCoo...',
  '...ooCCCCCCCCCCoo.....',
  '.....oCCo..oCCo.......',
  '.....ooo....ooo.......',
];

const MARIS_GRID: PixelGrid = [
  '.....oooooooooooo.....',
  '...ooCCCCCCCCCCCCoo...',
  '..oCCWWWWWWWWWWWWCCo..',
  '.oCCWWCCCCCCCCCCWWCCo.',
  '.oCCWCCYYYYYYYYCCWCCo.',
  '.oCCCCCCCCCCCCCCCCCCo.',
  '..oCCCCCCCCCCCCCCCCo..',
  '..ooCCoCCoCCoCCoCCoo..',
  '..oCCo.oCo.oCo.oCCo...',
  '.oCCo..oCo.oCo..oCCo..',
  '.oWo...oWo.oWo...oWo..',
  '.oo....oo...oo....oo..',
];

const MARIS_JELLY_GRID: PixelGrid = [
  '....oooooo....',
  '..ooCCCCCCoo..',
  '.oCCWWWWWWCCo.',
  '.oCCYYYYYYCCo.',
  '.oCCCCCCCCCCo.',
  '..oCo.oo.oCo..',
  '..oCo....oCo..',
  '..oo......oo..',
];

const FULGHOR_GRID: PixelGrid = [
  '......oooo....oo......',
  '.....oYYYYo..oVVo.....',
  '....oYYGGYYooVVVo.....',
  '....oGGGGGGVVVVVo.....',
  '...ooGGGGGGGGGVVoo....',
  '..oYYGGGGWWGGGGYYVo...',
  '.oYYYGGGGGGGGGGVVVVo..',
  '..oGGGGGGGGGGGGGGVVo..',
  '..oGGGGGGGGGGGGGGGGo..',
  '..oGGGooooooooGGGGGo..',
  '.oGGGo.oGGo..oGGo.oGGo',
  '.oYYo..oYYo..oYYo..oYo',
  '.ooo...ooo...ooo...oo.',
];

const CALIGO_GRID: PixelGrid = [
  'ooo......oooo......ooo',
  'oWWoo...oWWWWo...ooWWo',
  'oWCCCoo.oCCCCo.ooCCCWo',
  '.oWCCCCooCCCCooCCCCWo.',
  '..ooCCCCCCCCCCCCCCoo..',
  '..oCCCCWWWWWWWWCCCCo..',
  '.oCCCCWWCCCCCCWWCCCCo.',
  '..oCCCCWWWWWWWWCCCCo..',
  '...ooCCCCCCCCCCCCoo...',
  '...oCCBBBBBBBBBBCCo...',
  '..oCCCo..oCCo..oCCCo..',
  '..oWWo....oo....oWWo..',
  '..ooo............ooo..',
];

const BALANCERS_GRID: PixelGrid = [
  '.oo....oooooo....oo...',
  'oYYo..oWWWWWWo..oYYo..',
  'oWYYooWYYYYYYWooYYWo..',
  '.oWWWWWWWWWWWWWWWWo...',
  '..ooWWYYYYYYYYWWoo....',
  '..oWWGGGGGGGGGGWWo....',
  '.oWWWGGWWWWWWGGWWWo...',
  '.oWWGGGGGGGGGGGGWWo...',
  '..ooWWGGGGGGGGWWoo....',
  '...oWWGGooooGGWWo.....',
  '...oWGGGo..oGGGWo.....',
  '...oYYYo....oYYYo.....',
  '...oooo......oooo.....',
];

const DREGLORD_GRID: PixelGrid = [
  '...ooo...oooo...ooo...',
  '..oRRRo.oWWWWo.oRRRo..',
  '..oRRWWRRWWWWWRRWRRo..',
  '.ooRRRRBBBBBBBBRRRRoo.',
  'oBBBBWWWWBBBBWWWWBBBBo',
  'oBBBBRRRRBBBBRRRRBBBBo',
  'oBBRRRRRRWWWWWRRRRRBBo',
  '.oBBBBBBBBBBBBBBBBBBoo',
  '..oBBRRRBBBBBBBBRRBBo.',
  '..oBBBBBBBBBBBBBBBBo..',
  '..oBBBoooBBBBoooBBBo..',
  '..oRRo...oBBo...oRRo..',
  '..ooo....ooo....ooo...',
];

const HUB_DUCHESS_GRID: PixelGrid = [
  '.....oooooo.....',
  '....oWWWWWWo....',
  '...oWWCCCCWWo...',
  '...oWCBBBBCCo...',
  '....oSSSSSSo....',
  '...ooCCCCCCoo...',
  '..oCCCSSSSCCCo..',
  '..oCCGGGGGGCCo..',
  '..oCCCCCCCCCCo..',
  '...oCCCCCCCCo...',
  '...oCCBBBBCCo...',
  '....oCCCCCCo....',
  '....oCC..CCo....',
  '....oBo..oBo....',
  '....ooo..ooo....',
];

const HUB_SMITH_GRID: PixelGrid = [
  '.....oooooo.....',
  '....oHHHHHHo....',
  '...oHDDDDDDHo...',
  '...oHDRRRRDHo...',
  '....oBBBBBBoo...',
  '..ooDDDDDDDDoo..',
  '.oMMDDDDDDDDMMo.',
  '.oMMDDRRRRMMDMo.',
  '..oMDDDDDDDDMo..',
  '...oDDDDDDDDo...',
  '...oDDGGGGDDo...',
  '....oDD..DDo....',
  '....oBo..oBo....',
  '....ooo..ooo....',
];

const NIGHTFARER_MIRROR_GRID: PixelGrid = [
  '.....oooooooo.....',
  '....oGGGGGGGGoo...',
  '...oGGYYYYYYGGo...',
  '...oGYCCCCCCYGo...',
  '..oGGYCCWWCCYGGo..',
  '..oGYCCCCCCCCYGo..',
  '..oGYCCWWWWCCYGo..',
  '..oGYCCCCCCCCYGo..',
  '..oGYCCSSSSCCYGo..',
  '..oGGYCCCCCCYGGo..',
  '...oGGYYYYYYGGo...',
  '....oGGGGGGGGo....',
  '....oDDDDDDDDo....',
  '...oDDDGGGGDDDo...',
  '...oooooooooooo...',
];

const RELIC_ALTAR_GRID: PixelGrid = [
  '......oooooo......',
  '....ooCCCCCCoo....',
  '...oCCWWWWWWCCo...',
  '...oCCGGGGGGCCo...',
  '....ooGGGGGGoo....',
  '.....oDDDDDDo.....',
  '...ooDDDDDDDDoo...',
  '..oDDGGGGGGGGDDo..',
  '..oDDDDDDDDDDDDo..',
  '..oDDSSSSSSSSDDoo.',
  '..oDDDDDDDDDDDDDo.',
  '..ooooooooooooooo.',
];

const WEAPON_RACK_GRID: PixelGrid = [
  '.oooooooooooooooo.',
  '.oBBBBBBBBBBBBBBo.',
  '..oBoSSoCCoYYoBo..',
  '..oBoSSoCCoYYoBo..',
  '..oBoGGooooGGoBo..',
  '..oBoSSoSSoSSoBo..',
  '..oBoSSoSSoSSoBo..',
  '..oBBBBBBBBBBBBo..',
  '.oBo..........oBo.',
  '.ooo..........ooo.',
];

const CONSUMABLE_POUCH_GRID: PixelGrid = [
  '......oooo......',
  '.....oGGGGoo....',
  '....oGYYYYGo....',
  '.....oooooo.....',
  '....oBBBBBBoo...',
  '...oBCCCCCCBBo..',
  '..oBCCCCCCCCBBo.',
  '..oBCCCWWCCCBBo.',
  '..oBCCCCCCCCBBo.',
  '..oBDDDDDDDDBBo.',
  '...oBBBBBBBBBo..',
  '....ooooooooo...',
];

const NIGHTFARER_PALETTES: Record<NightfarerId, Palette> = {
  wylder: {
    o: '#090b10',
    W: '#f1f5f9',
    H: '#cbd5e1',
    S: '#64748b',
    D: '#334155',
    C: '#2b4570',
    B: '#172033',
    G: '#b48a3e',
  },
  guardian: {
    o: '#090b10',
    G: '#d97706',
    Y: '#fbbf24',
    W: '#f8fafc',
    H: '#cbd5e1',
    S: '#64748b',
    M: '#92400e',
    F: '#b45309',
    B: '#292524',
  },
  recluse: {
    o: '#090b10',
    P: '#6b3b6e',
    M: '#9d689f',
    R: '#4c1d45',
    W: '#f8fafc',
    S: '#cbd5e1',
    B: '#3f2e3c',
    D: '#1f1724',
  },
  ironeye: {
    o: '#090b10',
    W: '#e2e8f0',
    S: '#94a3b8',
    C: '#4d7c3f',
    G: '#65a30d',
    M: '#2f4f27',
    D: '#334155',
    B: '#1c1917',
    L: '#78350f',
  },
  duchess: {
    o: '#090b10',
    W: '#f8fafc',
    S: '#cbd5e1',
    L: '#94a3b8',
    F: '#f3dfd8',
    E: '#1e293b',
    C: '#1e253d',
    B: '#0f1322',
    D: '#334155',
    R: '#881337',
    G: '#c69a4b',
  },
  raider: {
    o: '#090b10',
    W: '#e7e5e4',
    H: '#a8a29e',
    F: '#78716c',
    S: '#57534e',
    G: '#92400e',
    D: '#292524',
    B: '#1c1917',
  },
  executor: {
    o: '#090b10',
    Y: '#e59e4d',
    G: '#a15c29',
    C: '#733d1a',
    T: '#4f7368',
    M: '#324d46',
    W: '#fde047',
    D: '#292524',
  },
  revenant: {
    o: '#090b10',
    B: '#0284c7',
    C: '#38bdf8',
    L: '#93c5fd',
    M: '#64748b',
    W: '#f8fafc',
    S: '#cbd5e1',
    F: '#fce7f3',
    E: '#1e293b',
    G: '#d4af37',
    D: '#334155',
  },
  scholar: {
    o: '#090b10',
    H: '#6b5b4f',
    F: '#e2cbb8',
    D: '#334155',
    R: '#991b1b',
    W: '#e2e8f0',
    S: '#94a3b8',
    L: '#78350f',
    B: '#1e293b',
  },
  undertaker: {
    o: '#090b10',
    B: '#141821',
    C: '#2b3242',
    W: '#f8fafc',
    S: '#cbd5e1',
    F: '#f1dcd6',
    G: '#94a3b8',
  },
};

const ENEMY_PALETTES: Record<EnemyKind, Palette> = {
  footman: { o: '#0a0b0e', M: '#64748b', D: '#3f3f46', R: '#dc2626', T: '#57534e', B: '#18181b' },
  scholar: { o: '#0a0b0e', C: '#38bdf8', B: '#1e3a8a', W: '#e0f2fe' },
  raider: { o: '#0a0b0e', H: '#71717a', B: '#3f2e26', R: '#ef4444', F: '#a8a29e', M: '#27272a' },
  crucible: { o: '#0a0b0e', G: '#92400e', Y: '#f59e0b', B: '#1c1917', C: '#b45309', M: '#451a03', R: '#ef4444' },
  cleanrot: { o: '#0a0b0e', G: '#ca8a04', Y: '#fef08a', B: '#451a03', C: '#fb7185', M: '#9f1239', R: '#e11d48' },
  banished_knight: { o: '#0a0b0e', H: '#94a3b8', B: '#1e293b', R: '#b91c1c', F: '#64748b', M: '#334155' },
  fire_monk: { o: '#0a0b0e', M: '#7c2d12', D: '#431407', R: '#fb923c', T: '#c2410c', B: '#1c1917' },
  frost_wolf: { o: '#0a0b0e', S: '#94a3b8', C: '#7dd3fc', W: '#e0f2fe', B: '#1e293b' },
  albinauric: { o: '#0a0b0e', C: '#a5f3fc', B: '#334155', W: '#f8fafc' },
  omen_brute: { o: '#0a0b0e', H: '#57534e', B: '#292524', R: '#f59e0b', F: '#78716c', M: '#1c1917' },
  misbegotten: { o: '#0a0b0e', H: '#991b1b', B: '#450a0a', R: '#fbbf24', F: '#dc2626', M: '#292524' },
  tree_sentinel: { o: '#0a0b0e', G: '#ca8a04', Y: '#fef08a', B: '#422006', M: '#78350f' },
  draconic_sentinel: { o: '#0a0b0e', G: '#a16207', Y: '#facc15', B: '#451a03', M: '#dc2626' },
  bloodhound: { o: '#0a0b0e', S: '#64748b', R: '#ef4444', C: '#334155', M: '#1e293b' },
  loretta: { o: '#0a0b0e', C: '#60a5fa', W: '#e0f2fe', B: '#1e3a8a' },
  magma_wyrm: { o: '#0a0b0e', F: '#7c2d12', R: '#ef4444', Y: '#facc15' },
  black_knife: { o: '#07060b', S: '#312e81', R: '#ef4444', C: '#6366f1', M: '#1e1b4b' },
  bell_hunter: { o: '#0a0b0e', S: '#44403c', R: '#dc2626', C: '#991b1b', M: '#1c1917' },
  erdtree_avatar: { o: '#0a0b0e', Y: '#fde047', G: '#78350f', W: '#fef9c3', B: '#451a03', M: '#ca8a04' },
  fallingstar: { o: '#07060b', F: '#3b0764', R: '#c084fc', Y: '#f5d0fe' },
  death_bird: { o: '#07060b', C: '#cbd5e1', W: '#93c5fd', B: '#0f172a' },
  nights_cavalry: { o: '#050508', G: '#1e293b', Y: '#94a3b8', B: '#090b10', M: '#334155' },
  godskin: { o: '#0a0b0e', W: '#e7e5e4', B: '#1c1917', P: '#581c87', G: '#f59e0b' },
  margit: { o: '#0a0b0e', Y: '#fde047', H: '#78716c', R: '#f59e0b', T: '#44403c', G: '#656058', M: '#b45309', B: '#1c1917' },
  morgott: { o: '#0a0b0e', Y: '#fef08a', H: '#a8a29e', R: '#ef4444', T: '#581c87', G: '#ca8a04', M: '#f97316', B: '#1c1917' },
  gladius: { o: '#07060b', V: '#4c1d95', R: '#f97316', F: '#1e1b4b' },
  gladius_echo: { o: '#07060b', V: '#3b82f6', R: '#93c5fd', F: '#172554' },
  adel: { o: '#07060b', V: '#581c87', R: '#c084fc', F: '#1e1b4b', Y: '#e879f9', W: '#faf5ff' },
  gnoster: { o: '#07060b', C: '#15803d', G: '#4d7c0f', Y: '#bef264', B: '#14532d' },
  gnoster_moth: { o: '#07060b', C: '#2dd4bf', W: '#ecfeff', Y: '#fde047', B: '#0f766e' },
  maris: { o: '#050814', C: '#38bdf8', W: '#e0f2fe', Y: '#c4b5fd' },
  maris_jelly: { o: '#050814', C: '#60a5fa', W: '#e0f2fe', Y: '#a5b4fc' },
  libra: { o: '#07060b', Y: '#fde047', G: '#a16207', V: '#4c1d95', W: '#fef9c3', R: '#f43f5e' },
  fulghor: { o: '#07060b', Y: '#fde047', G: '#a16207', V: '#4c1d95', W: '#fef9c3' },
  caligo: { o: '#070b14', C: '#7dd3fc', W: '#f0f9ff', B: '#1e3a8a' },
  heolstor: { o: '#05040a', C: '#38bdf8', V: '#312e81', W: '#f8fafc' },
  balancers: { o: '#0a0806', Y: '#fde047', G: '#ca8a04', W: '#fefce8' },
  dreglord: { o: '#080507', R: '#e11d48', W: '#e2e8f0', B: '#27272a' },
  training_dummy: { o: '#0c0e14', S: '#94a3b8', M: '#475569', B: '#78350f', T: '#ca8a04', W: '#e2e8f0', G: '#d4af37' },
};

function deriveNightfarerStepGrid(idle: PixelGrid): PixelGrid {
  return idle.map((row, y) => {
    if (y < 17) return row;
    const leftHalf = row.slice(0, 11);
    const rightHalf = row.slice(11);
    // Stride left leg 1px left, right leg 1px right for crisp walk cycle
    const shiftedLeft = leftHalf.slice(1) + '.';
    const shiftedRight = '.' + rightHalf.slice(0, -1);
    return shiftedLeft + shiftedRight;
  });
}

export function getPlayerSprite(classId: NightfarerId, stepFrame: boolean): HTMLCanvasElement {
  const pal = NIGHTFARER_PALETTES[classId];
  let idleGrid: PixelGrid;
  switch (classId) {
    case 'wylder':
      idleGrid = WYLDER_IDLE;
      break;
    case 'guardian':
      idleGrid = GUARDIAN_IDLE;
      break;
    case 'recluse':
      idleGrid = RECLUSE_IDLE;
      break;
    case 'ironeye':
      idleGrid = IRONEYE_IDLE;
      break;
    case 'duchess':
      idleGrid = DUCHESS_IDLE;
      break;
    case 'raider':
      idleGrid = RAIDER_IDLE;
      break;
    case 'executor':
      idleGrid = EXECUTOR_IDLE;
      break;
    case 'revenant':
      idleGrid = REVENANT_IDLE;
      break;
    case 'scholar':
      idleGrid = SCHOLAR_CLASS_IDLE;
      break;
    case 'undertaker':
      idleGrid = UNDERTAKER_IDLE;
      break;
    default:
      idleGrid = WYLDER_IDLE;
      break;
  }
  const grid = stepFrame ? deriveNightfarerStepGrid(idleGrid) : idleGrid;
  return bakeGrid(`player_${classId}_${stepFrame ? 1 : 0}`, grid, pal);
}

export function getBeastFormSprite(): HTMLCanvasElement {
  return bakeGrid('executor_crucible_beast', CRUCIBLE_BEAST_GRID, {
    o: '#0a0806',
    Y: '#fde047',
    G: '#b45309',
    R: '#ef4444',
    W: '#fef9c3',
  });
}

export function getSpiritSprite(kind: AllySpiritKind): HTMLCanvasElement {
  const pal: Palette =
    kind === 'frederick'
      ? { o: '#090d16', Y: '#fde047', B: '#1e293b', C: '#7dd3fc', W: '#e0f2fe' }
      : { o: '#090d16', C: '#67e8f9', W: '#ecfeff', B: '#0f172a' };
  const grid =
    kind === 'helen'
      ? SPIRIT_HELEN_GRID
      : kind === 'frederick'
        ? SPIRIT_FREDERICK_GRID
        : kind === 'sebastian'
          ? SPIRIT_SEBASTIAN_GRID
          : SPIRIT_GHOST_GRID;
  return bakeGrid(`ally_spirit_${kind}`, grid, pal);
}

export function getEnemySprite(kind: EnemyKind): HTMLCanvasElement {
  const pal = ENEMY_PALETTES[kind];
  let grid: PixelGrid;
  switch (kind) {
    case 'footman':
    case 'fire_monk':
      grid = FOOTMAN_GRID;
      break;
    case 'scholar':
    case 'albinauric':
      grid = SCHOLAR_GRID;
      break;
    case 'raider':
    case 'banished_knight':
    case 'omen_brute':
    case 'misbegotten':
      grid = RAIDER_GRID;
      break;
    case 'crucible':
    case 'cleanrot':
      grid = CRUCIBLE_GRID;
      break;
    case 'frost_wolf':
      grid = WOLF_GRID;
      break;
    case 'tree_sentinel':
    case 'draconic_sentinel':
    case 'nights_cavalry':
      grid = TREE_SENTINEL_GRID;
      break;
    case 'bloodhound':
    case 'black_knife':
    case 'bell_hunter':
      grid = BLOODHOUND_GRID;
      break;
    case 'loretta':
      grid = LORETTA_GRID;
      break;
    case 'magma_wyrm':
    case 'fallingstar':
      grid = MAGMA_WYRM_GRID;
      break;
    case 'erdtree_avatar':
      grid = ERDTREE_AVATAR_GRID;
      break;
    case 'death_bird':
      grid = DEATH_BIRD_GRID;
      break;
    case 'godskin':
      grid = GODSKIN_GRID;
      break;
    case 'margit':
    case 'morgott':
      grid = MARGIT_GRID;
      break;
    case 'gladius':
    case 'gladius_echo':
      grid = GLADIUS_GRID;
      break;
    case 'adel':
      grid = ADEL_GRID;
      break;
    case 'gnoster':
      grid = GNOSTER_BEETLE_GRID;
      break;
    case 'gnoster_moth':
      grid = GNOSTER_MOTH_GRID;
      break;
    case 'maris':
      grid = MARIS_GRID;
      break;
    case 'maris_jelly':
      grid = MARIS_JELLY_GRID;
      break;
    case 'libra':
      grid = LIBRA_GRID;
      break;
    case 'fulghor':
      grid = FULGHOR_GRID;
      break;
    case 'caligo':
      grid = CALIGO_GRID;
      break;
    case 'heolstor':
      grid = HEOLSTOR_GRID;
      break;
    case 'balancers':
      grid = BALANCERS_GRID;
      break;
    case 'dreglord':
      grid = DREGLORD_GRID;
      break;
    case 'training_dummy':
      grid = TRAINING_DUMMY_GRID;
      break;
    default:
      grid = GLADIUS_GRID;
      break;
  }
  return bakeGrid(`enemy_${kind}`, grid, pal);
}

export function getGraceSprite(): HTMLCanvasElement {
  return bakeGrid('prop_grace', GRACE_GRID, {
    o: '#0c0e14',
    y: '#fbbf24',
    Y: '#fde047',
    W: '#fef9c3',
    G: '#d4af37',
    S: '#57534e',
    D: '#292524',
  });
}

export function getHawkTreeSprite(): HTMLCanvasElement {
  return bakeGrid('prop_hawk_tree', HAWK_TREE_GRID, {
    o: '#0c0e14',
    C: '#38bdf8',
    W: '#e0f2fe',
    B: '#78350f',
    S: '#64748b',
    D: '#334155',
  });
}

export function getSpiritHawkSprite(flapUp: boolean): HTMLCanvasElement {
  return bakeGrid(`prop_spirit_hawk_${flapUp ? 1 : 0}`, flapUp ? SPIRIT_HAWK_UP : SPIRIT_HAWK_DOWN, {
    o: '#070b14',
    C: '#38bdf8',
    W: '#e0f2fe',
    Y: '#fde047',
  });
}

export function getShrineChestSprite(claimed: boolean): HTMLCanvasElement {
  return bakeGrid(`prop_chest_${claimed ? 1 : 0}`, SHRINE_CHEST_GRID, {
    o: '#0c0e14',
    G: claimed ? '#475569' : '#b45309',
    Y: claimed ? '#64748b' : '#fbbf24',
    C: claimed ? '#334155' : '#38bdf8',
    D: '#27272a',
  });
}

export function getFlaskPickupSprite(): HTMLCanvasElement {
  return bakeGrid('prop_flask', FLASK_PICKUP_GRID, {
    o: '#0c0e14',
    G: '#d4af37',
    Y: '#fde047',
    R: '#dc2626',
    W: '#fca5a5',
  });
}

export function getConsumablePouchSprite(accentHex: string): HTMLCanvasElement {
  return bakeGrid(`prop_pouch_${accentHex}`, CONSUMABLE_POUCH_GRID, {
    o: '#0c0e14',
    G: '#b48a3e',
    Y: '#fde047',
    B: '#78350f',
    D: '#451a03',
    C: accentHex,
    W: '#f8fafc',
  });
}

export function getWeaponSprite(
  weaponType: WeaponDef['weaponType'],
  accentHex: string
): HTMLCanvasElement {
  const grid = WEAPON_GRIDS[weaponType] ?? WEAPON_GRIDS.greatsword;
  return bakeGrid(`weapon_${weaponType}_${accentHex}`, grid, {
    o: '#090b10',
    B: '#78350f',
    b: '#b45309',
    G: '#d4af37',
    Y: '#fde047',
    S: '#94a3b8',
    D: '#334155',
    W: '#f8fafc',
    C: accentHex,
  });
}

export function getPedestalPlinthSprite(): HTMLCanvasElement {
  return bakeGrid('prop_pedestal_plinth', PEDESTAL_PLINTH_GRID, {
    o: '#090b10',
    S: '#64748b',
    D: '#334155',
    G: '#d4af37',
  });
}

export function getWeaponPedestalSprite(
  accentHex: string,
  weaponType?: WeaponDef['weaponType']
): HTMLCanvasElement {
  if (weaponType) {
    return getWeaponSprite(weaponType, accentHex);
  }
  return bakeGrid(`prop_weapon_${accentHex}`, WEAPON_PEDESTAL_GRID, {
    o: '#0c0e14',
    C: accentHex,
    W: '#f8fafc',
    G: '#d4af37',
    S: '#64748b',
    D: '#334155',
  });
}

export function getHubStationSprite(
  kind: 'mirror' | 'altar' | 'rack' | 'duchess' | 'smith'
): HTMLCanvasElement {
  switch (kind) {
    case 'mirror':
      return bakeGrid('hub_mirror', NIGHTFARER_MIRROR_GRID, {
        o: '#090b10',
        G: '#b48a3e',
        Y: '#fde047',
        C: '#38bdf8',
        W: '#e0f2fe',
        S: '#94a3b8',
        D: '#334155',
      });
    case 'altar':
      return bakeGrid('hub_altar', RELIC_ALTAR_GRID, {
        o: '#090b10',
        C: '#818cf8',
        W: '#e0e7ff',
        G: '#d4af37',
        D: '#2b303d',
        S: '#64748b',
      });
    case 'rack':
      return bakeGrid('hub_rack', WEAPON_RACK_GRID, {
        o: '#090b10',
        B: '#78350f',
        S: '#cbd5e1',
        C: '#38bdf8',
        Y: '#fde047',
        G: '#d4af37',
      });
    case 'duchess':
      return bakeGrid('hub_duchess', DUCHESS_IDLE, NIGHTFARER_PALETTES.duchess);
    case 'smith':
      return bakeGrid('hub_smith', HUB_SMITH_GRID, {
        o: '#090b10',
        H: '#78716c',
        D: '#44403c',
        R: '#f97316',
        B: '#1c1917',
        M: '#64748b',
        G: '#d4af37',
      });
  }
}
