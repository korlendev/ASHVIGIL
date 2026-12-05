import type { MapId } from './types';

export interface MenuSlideMeta {
  id: string;
  src: string;
  altEn: string;
  altVi: string;
}

export interface LoadingSlideMeta {
  id: MapId | 'overlord';
  src: string;
  altEn: string;
  altVi: string;
}

const MENU_CITADEL_SRC = '/src/assets/images/menu_citadel_night_1796461681322.jpg';
const MENU_SPORE_GROVE_SRC = '/src/assets/images/menu_spore_grove_1796461682054.jpg';
const MENU_ECLIPSE_CRYPT_SRC = '/src/assets/images/menu_eclipse_crypt_1796461683036.jpg';

const LOADING_COURTYARD_SRC = '/src/assets/images/loading_courtyard_siege_1796461684319.jpg';
const LOADING_CATHEDRAL_SRC = '/src/assets/images/loading_cathedral_caverns_1796461685790.jpg';
const LOADING_OVERLORD_SRC = '/src/assets/images/loading_foundry_overlord_1796461685030.jpg';

export const MENU_PLACEHOLDER_SVG_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" shape-rendering="crispEdges">' +
      '<rect width="160" height="90" fill="#070a10"/>' +
      '<rect x="92" y="18" width="52" height="58" fill="#11161f"/>' +
      '<rect x="108" y="34" width="20" height="36" fill="#06080c"/>' +
      '<rect x="117" y="48" width="2" height="4" fill="#fbbf24"/>' +
      '<rect x="0" y="68" width="160" height="22" fill="#0e1318"/>' +
    '</svg>'
  );

export const MENU_SLIDES: MenuSlideMeta[] = [
  {
    id: 'sanctum_moon',
    src: MENU_CITADEL_SRC,
    altEn: 'Moonlit Citadel Gate under starry night sky',
    altVi: 'Cổng Cổ Thành dưới trăng sáng và bầu trời đêm đầy sao',
  },
  {
    id: 'sacred_grove',
    src: MENU_SPORE_GROVE_SRC,
    altEn: 'Sacred Grove of the Blight Treant bathed in emerald moonlight',
    altVi: 'Rừng Thiêng của Mộc Vương ngập ánh trăng và đom đóm bào tử',
  },
  {
    id: 'spore_marsh',
    src: MENU_SPORE_GROVE_SRC,
    altEn: 'Glowing Spore Marsh reflecting luminescent mushrooms in still water',
    altVi: 'Đầm Lầy Bào Tử phát sáng soi bóng nấm huỳnh quang trên mặt nước',
  },
  {
    id: 'torchlit_crypt',
    src: MENU_ECLIPSE_CRYPT_SRC,
    altEn: 'Torchlit Crypt lined with stone coffins and flickering braziers',
    altVi: 'Hầm Mộ Đầy Đuốc với quan tài đá và ánh lửa bập bùng trong đêm',
  },
  {
    id: 'ruined_temple',
    src: MENU_CITADEL_SRC,
    altEn: 'Ruined Stone Temple pierced by moonlight shafts through shattered arches',
    altVi: 'Đền Đá Đổ Nát với cột gãy, dây leo và vệt trăng rọi xuyên mái vòm',
  },
  {
    id: 'abandoned_throne',
    src: MENU_ECLIPSE_CRYPT_SRC,
    altEn: 'Abandoned Throne bathed in eclipse rift light and drifting ash',
    altVi: 'Ngai Vàng Bỏ Hoang dưới khe nứt nhật thực và tro tàn cổ thành',
  },
];

export const LOADING_SLIDES: LoadingSlideMeta[] = [
  {
    id: 'courtyard',
    src: LOADING_COURTYARD_SRC,
    altEn: 'Moss Courtyard — Ranger firing amber bolts under castle torches',
    altVi: 'Sân Đá Cổ Thành — Xạ Thủ bắn tên trong ánh đuốc cổ thành',
  },
  {
    id: 'cathedral',
    src: LOADING_CATHEDRAL_SRC,
    altEn: 'Ruined Cathedral — Sentinel casting frost and flame rings',
    altVi: 'Thánh Đường Đổ Nát — Vệ Binh tung vòng băng hỏa giữa kính màu',
  },
  {
    id: 'caverns',
    src: LOADING_CATHEDRAL_SRC,
    altEn: 'Crystal Caverns — Blademaster cleaving golems with lightning',
    altVi: 'Hang Tinh Thể — Kiếm Sĩ Lôi Ảnh chém sét qua bầy quái đá',
  },
  {
    id: 'foundry',
    src: LOADING_OVERLORD_SRC,
    altEn: 'Molten Foundry — Blood Cleric unleashing crimson soul shards',
    altVi: 'Xưởng Rèn Nham Thạch — Huyết Tu Sĩ phóng mảnh truy hồn',
  },
  {
    id: 'overlord',
    src: LOADING_OVERLORD_SRC,
    altEn: 'Obsidian Throne — Vanguard confronting the Shadow Crown Overlord',
    altVi: 'Ngai Bóng Tối — Kỵ Sĩ đối đầu Hắc Vương Cổ Thành',
  },
];

const decodedImageCache = new Map<string, HTMLImageElement>();
const decodePromiseCache = new Map<string, Promise<void>>();

export function getMenuSlideUrl(index: number): string {
  const safeIdx = ((index % MENU_SLIDES.length) + MENU_SLIDES.length) % MENU_SLIDES.length;
  return MENU_SLIDES[safeIdx].src;
}

export function getAllMenuSlideUrls(): string[] {
  return MENU_SLIDES.map((s) => s.src);
}

/** Distinct AI menu artworks without consecutive duplicates for smooth menu rotation. */
export function getUniqueMenuSlides(): MenuSlideMeta[] {
  const seen = new Set<string>();
  const out: MenuSlideMeta[] = [];
  for (const slide of MENU_SLIDES) {
    if (!seen.has(slide.src)) {
      seen.add(slide.src);
      out.push(slide);
    }
  }
  return out;
}

export function getLoadingSlideUrl(id: LoadingSlideMeta['id']): string {
  const found = LOADING_SLIDES.find((s) => s.id === id);
  return found ? found.src : LOADING_COURTYARD_SRC;
}

/** Distinct AI combat artworks starting with the chosen arena's scene. */
export function getOrderedLoadingSlides(mapId: MapId): LoadingSlideMeta[] {
  const primaryId: LoadingSlideMeta['id'] = mapId === 'tundra' ? 'overlord' : mapId;
  const primarySlide =
    LOADING_SLIDES.find((s) => s.id === primaryId) ?? LOADING_SLIDES[0];

  const seen = new Set<string>([primarySlide.src]);
  const ordered: LoadingSlideMeta[] = [primarySlide];
  for (const slide of LOADING_SLIDES) {
    if (!seen.has(slide.src)) {
      seen.add(slide.src);
      ordered.push(slide);
    }
  }
  return ordered;
}

export function isImageDecoded(src: string): boolean {
  return Boolean(src && decodedImageCache.has(src));
}

export function ensureImageDecoded(src: string): Promise<void> {
  if (!src || typeof Image === 'undefined') return Promise.resolve();
  if (decodedImageCache.has(src)) return Promise.resolve();
  const pending = decodePromiseCache.get(src);
  if (pending) return pending;

  const task = new Promise<void>((resolve) => {
    const img = new Image();
    const finish = () => {
      decodedImageCache.set(src, img);
      decodePromiseCache.delete(src);
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finish, finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = src;
    if (img.complete) {
      if (typeof img.decode === 'function') {
        img.decode().then(finish, finish);
      } else {
        finish();
      }
    }
  });
  decodePromiseCache.set(src, task);
  return task;
}

let prewarmed = false;

/** Synchronously warms primary AI art and decodes remaining unique scenes into persistent memory cache. */
export function prewarmSceneArt(priorityMapId?: MapId): void {
  if (typeof document === 'undefined') return;
  const uniqueMenu = getUniqueMenuSlides();
  if (uniqueMenu[0]) {
    void ensureImageDecoded(uniqueMenu[0].src);
  }
  const startId: LoadingSlideMeta['id'] =
    priorityMapId === 'tundra' ? 'overlord' : priorityMapId ?? 'courtyard';
  void ensureImageDecoded(getLoadingSlideUrl(startId));

  if (prewarmed) return;
  prewarmed = true;

  const uniqueUrls = new Set<string>();
  for (const slide of uniqueMenu) uniqueUrls.add(slide.src);
  for (const slide of LOADING_SLIDES) uniqueUrls.add(slide.src);

  const tasks = Array.from(uniqueUrls).map((url) => () => {
    void ensureImageDecoded(url);
  });

  let cursor = 0;
  const step = () => {
    if (cursor >= tasks.length) return;
    tasks[cursor++]();
    if (cursor < tasks.length) {
      window.setTimeout(step, 16);
    }
  };
  window.setTimeout(step, 20);
}
