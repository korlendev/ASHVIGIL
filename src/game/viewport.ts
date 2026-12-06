import { Capacitor } from '@capacitor/core';
import { useEffect, useState } from 'react';

export type DeviceKind = 'mobile' | 'pc';

export interface DeviceEnvSignals {
  vw: number;
  vh: number;
  screenW?: number;
  screenH?: number;
  userAgent?: string;
  uaDataMobile?: boolean;
  coarsePointer: boolean;
  noHover: boolean;
  maxTouchPoints: number;
  hasTouchEvent: boolean;
  isStandalone?: boolean;
  search?: string;
}

export interface ResponsiveLayoutMetrics {
  uiScale: number;
  cameraZoom: number;
  isNarrowMobile: boolean;
  isTinyHeight: boolean;
  hudLeftWidth: number;
  minimapSize: number;
  pauseBtnSize: number;
  bossBarMaxWidth: number;
  joystickSize: number;
  dashBtnSize: number;
  logoWidth: number;
  logoHeight: number;
  navWidth: number;
  deployCardW: number;
  deployHeroCardH: number;
  deployMapCardH: number;
  deployCarouselStepX: number;
  deployHeroScale: number;
  deployCtaW: number;
  deployCtaH: number;
  deployRuleBtnW: number;
  deployRuleBtnH: number;
}

export interface ViewportProfile {
  vw: number;
  vh: number;
  deviceKind: DeviceKind;
  isCompact: boolean;
  isTouch: boolean;
  isMobile: boolean;
  isPortrait: boolean;
  isStandaloneApp: boolean;
  isNativeApp: boolean;
  layout: ResponsiveLayoutMetrics;
}

export type SafeAreaSide = 'top' | 'right' | 'bottom' | 'left';
export type SafeCorner = 'tl' | 'tr' | 'br' | 'bl';

export interface SafeAreaInsetsPx {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export function isNativeAppPlatform(): boolean {
  try {
    return typeof window !== 'undefined' && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function computeSafeEdgeCss(side: SafeAreaSide, minPx = 12): string {
  const floor = Math.max(0, Math.round(minPx));
  return `max(${floor}px, var(--safe-${side}, 0px), env(safe-area-inset-${side}, 0px))`;
}

export function computeSafeCornerCss(corner: SafeCorner, minPx = 10): string {
  const floor = Math.max(0, Math.round(minPx));
  const fallbackSide: SafeAreaSide = corner === 'tl' || corner === 'bl' ? 'left' : 'right';
  return `max(${floor}px, var(--safe-corner-${corner}, var(--safe-${fallbackSide}, 0px)), env(safe-area-inset-${fallbackSide}, 0px))`;
}

export function readSafeAreaInsetsPx(): SafeAreaInsetsPx {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { top: 0, right: 0, bottom: 0, left: 0 };
  }
  const win = window as Window & {
    __ASHVIGIL_SAFE_INSETS__?: Partial<SafeAreaInsetsPx>;
  };
  const nativeInsets = win.__ASHVIGIL_SAFE_INSETS__;
  const rootStyle = getComputedStyle(document.documentElement);
  const parseCss = (prop: string, fallback = 0) => {
    const val = parseFloat(rootStyle.getPropertyValue(prop));
    return Number.isFinite(val) ? Math.max(0, val) : fallback;
  };
  return {
    top: Math.max(0, Number(nativeInsets?.top) || 0, parseCss('--safe-top')),
    right: Math.max(0, Number(nativeInsets?.right) || 0, parseCss('--safe-right')),
    bottom: Math.max(0, Number(nativeInsets?.bottom) || 0, parseCss('--safe-bottom')),
    left: Math.max(0, Number(nativeInsets?.left) || 0, parseCss('--safe-left')),
  };
}

function clamp(min: number, value: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function computeUiScale(vw: number, vh: number): number {
  const safeW = Math.max(320, vw);
  const safeH = Math.max(240, vh);
  return Math.round(clamp(0.55, Math.min(safeW / 1366, safeH / 768), 1) * 1000) / 1000;
}

export function computeCameraZoom(vw: number, vh: number): number {
  if (vw >= 960 && vh >= 500) return 1;
  const ratio = Math.min(vw / 940, vh / 520);
  return Math.round(clamp(0.68, ratio, 1) * 100) / 100;
}

export function computeResponsiveLayout(
  vw: number,
  vh: number,
  isCompact: boolean
): ResponsiveLayoutMetrics {
  const safeW = Math.max(320, vw);
  const safeH = Math.max(240, vh);
  const isNarrowMobile = safeW < 760;
  const isTinyHeight = safeH <= 380;
  const cameraZoom = computeCameraZoom(safeW, safeH);
  const uiScale = computeUiScale(safeW, safeH);

  if (!isCompact) {
    const minimapSize = safeW >= 1120 ? 94 : 82;
    const bossBarMaxWidth = Math.round(clamp(360, safeW - 620, 496));
    const deployTight = safeH < 650 || safeW < 1024;
    return {
      uiScale,
      cameraZoom,
      isNarrowMobile: false,
      isTinyHeight: false,
      hudLeftWidth: 274,
      minimapSize,
      pauseBtnSize: 36,
      bossBarMaxWidth,
      joystickSize: 104,
      dashBtnSize: 92,
      logoWidth: Math.round(clamp(300, safeW * 0.28, 376)),
      logoHeight: Math.round(clamp(68, safeW * 0.062, 84)),
      navWidth: Math.round(clamp(288, safeW * 0.26, 348)),
      deployCardW: deployTight ? 176 : 280,
      deployHeroCardH: deployTight ? 156 : 250,
      deployMapCardH: deployTight ? 124 : 200,
      deployCarouselStepX: deployTight ? Math.max(96, Math.round(safeW * 0.12)) : 170,
      deployHeroScale: deployTight ? 6 : 10,
      deployCtaW: deployTight ? 186 : 320,
      deployCtaH: deployTight ? 58 : 84,
      deployRuleBtnW: deployTight ? 108 : 130,
      deployRuleBtnH: deployTight ? 32 : 44,
    };
  }

  const bossScale = Math.min(2, (safeW * 0.45) / 240, (safeH * 0.2) / 60);
  const bossBarW = Math.round(240 * bossScale);
  const sideRoom = Math.max(120, Math.floor((safeW - bossBarW) / 2) - 10);

  const hudLeftWidth = Math.round(clamp(124, Math.min(safeW * 0.22, sideRoom - 6), 192));
  const minimapSize = Math.round(clamp(48, Math.min(safeW * 0.082, safeH * 0.145), 76));
  const pauseBtnSize = Math.round(clamp(30, safeH * 0.085, 36));
  const estTimerBlock = Math.round(clamp(56, safeW * 0.095, 92));
  const estRightCluster = minimapSize + 44 + estTimerBlock + 18;
  const centerRoom = Math.max(168, safeW - hudLeftWidth - estRightCluster);
  const bossBarMaxWidth = Math.round(Math.min(bossBarW, centerRoom));

  const joystickSize = Math.round(clamp(68, Math.min(safeW * 0.115, safeH * 0.21), 94));
  const dashBtnSize = Math.round(clamp(64, Math.min(safeW * 0.105, safeH * 0.195), 86));

  const logoWidth = Math.round(clamp(190, Math.min(safeW * 0.34, safeH * 0.56, 376 * uiScale + 44), 296));
  const logoHeight = Math.round(logoWidth * 0.225);
  const navWidth = Math.round(clamp(200, Math.min(safeW * 0.34, safeH * 0.62), 286));

  // Panel width in 2-col Deploy screen (minus padding and grid gap)
  const panelWidth = Math.max(240, (safeW - 28) * 0.5);
  const deployHeroScale = safeH <= 375 || safeW <= 680 ? 4 : safeH <= 440 ? 5 : 6;
  const deployCardW = Math.round(clamp(112, panelWidth * 0.44, 184));
  const deployHeroCardH = Math.round(clamp(92, safeH * 0.29, 160));
  const deployMapCardH = Math.round(clamp(82, safeH * 0.25, 132));
  const deployCarouselStepX = Math.round(clamp(62, panelWidth * 0.25, 118));
  const deployCtaW = Math.round(clamp(128, safeW * 0.205, 196));
  const deployCtaH = Math.round(clamp(46, safeH * 0.14, 62));
  const deployRuleBtnW = Math.round(clamp(84, safeW * 0.145, 114));
  const deployRuleBtnH = Math.round(clamp(30, safeH * 0.082, 36));

  return {
    uiScale,
    cameraZoom,
    isNarrowMobile,
    isTinyHeight,
    hudLeftWidth,
    minimapSize,
    pauseBtnSize,
    bossBarMaxWidth,
    joystickSize,
    dashBtnSize,
    logoWidth,
    logoHeight,
    navWidth,
    deployCardW,
    deployHeroCardH,
    deployMapCardH,
    deployCarouselStepX,
    deployHeroScale,
    deployCtaW,
    deployCtaH,
    deployRuleBtnW,
    deployRuleBtnH,
  };
}

const MOBILE_UA_REGEX =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet|Silk|Kindle|wv\)/i;

export function classifyDevice(sig: DeviceEnvSignals): {
  deviceKind: DeviceKind;
  isMobile: boolean;
  isTouch: boolean;
  isCompact: boolean;
  isStandaloneApp: boolean;
} {
  const params = new URLSearchParams(sig.search || '');
  const forcePc = params.get('pc') === '1';
  const forceTouch = params.get('touch') === '1' || params.get('mobile') === '1';

  const isStandaloneApp = Boolean(sig.isStandalone);
  const ua = sig.userAgent || '';
  const uaSaysMobile = Boolean(sig.uaDataMobile) || MOBILE_UA_REGEX.test(ua);
  const minScreen = Math.min(sig.screenW || sig.vw, sig.screenH || sig.vh);
  const minViewport = Math.min(sig.vw, sig.vh);

  // Real touch-primary hardware check avoids misclassifying desktop touchscreen laptops
  const primaryTouchInput =
    (sig.coarsePointer && sig.noHover && sig.maxTouchPoints > 0) ||
    (sig.coarsePointer && minScreen <= 920 && sig.maxTouchPoints > 0);
  const narrowTouchDevice =
    (sig.hasTouchEvent || sig.maxTouchPoints > 0) && minViewport <= 560 && Math.max(sig.vw, sig.vh) <= 980;

  let isMobile: boolean;
  if (forcePc) {
    isMobile = false;
  } else if (forceTouch) {
    isMobile = true;
  } else {
    isMobile = uaSaysMobile || primaryTouchInput || narrowTouchDevice;
  }

  const isTouch = forceTouch || (!forcePc && (isMobile || sig.coarsePointer));
  const isCompact = sig.vh < 500 || sig.vw <= 920 || isMobile;

  return {
    deviceKind: isMobile ? 'mobile' : 'pc',
    isMobile,
    isTouch,
    isCompact,
    isStandaloneApp,
  };
}

function measureViewport(): ViewportProfile {
  if (typeof window === 'undefined') {
    return {
      vw: 1280,
      vh: 720,
      deviceKind: 'pc',
      isCompact: false,
      isTouch: false,
      isMobile: false,
      isPortrait: false,
      isStandaloneApp: false,
      isNativeApp: false,
      layout: computeResponsiveLayout(1280, 720, false),
    };
  }
  const vw = Math.min(
    window.innerWidth || Number.POSITIVE_INFINITY,
    document.documentElement.clientWidth || Number.POSITIVE_INFINITY
  );
  const vh = Math.min(
    window.innerHeight || Number.POSITIVE_INFINITY,
    document.documentElement.clientHeight || Number.POSITIVE_INFINITY
  );
  const nav = navigator as Navigator & {
    userAgentData?: { mobile?: boolean };
    standalone?: boolean;
  };
  const win = window as Window & {
    Capacitor?: unknown;
    cordova?: unknown;
    AndroidInterface?: unknown;
  };
  const isNativeApp = isNativeAppPlatform();
  const isStandalone =
    isNativeApp ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    Boolean(nav.standalone) ||
    Boolean(win.Capacitor) ||
    Boolean(win.cordova) ||
    Boolean(win.AndroidInterface) ||
    /;\s*wv\)/.test(navigator.userAgent);

  const classified = classifyDevice({
    vw,
    vh,
    screenW: window.screen?.width,
    screenH: window.screen?.height,
    userAgent: navigator.userAgent,
    uaDataMobile: nav.userAgentData?.mobile,
    coarsePointer: window.matchMedia('(pointer: coarse)').matches,
    noHover: window.matchMedia('(hover: none)').matches,
    maxTouchPoints: navigator.maxTouchPoints || 0,
    hasTouchEvent: 'ontouchstart' in window,
    isStandalone,
    search: window.location.search,
  });

  return {
    vw,
    vh,
    ...classified,
    isPortrait: vw < vh,
    isNativeApp,
    layout: computeResponsiveLayout(vw, vh, classified.isCompact),
  };
}

export async function requestImmersiveLandscape(isMobile: boolean): Promise<void> {
  // Native APK manages permanent sensorLandscape & immersive system bars in AndroidManifest + MainActivity
  if (!isMobile || typeof document === 'undefined' || isNativeAppPlatform()) return;
  try {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
      if (typeof docEl.requestFullscreen === 'function') {
        await docEl.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
      } else if (typeof docEl.webkitRequestFullscreen === 'function') {
        await docEl.webkitRequestFullscreen();
      }
    }
  } catch {
    // Browser may disallow programmatic fullscreen outside direct user gesture or iOS Safari
  }
  try {
    const orient = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (orient && typeof orient.lock === 'function') {
      await orient.lock('landscape');
    }
  } catch {
    // Orientation lock is only supported in fullscreen or standalone/APK WebView contexts
  }
}

export function useViewportProfile(): ViewportProfile {
  const [profile, setProfile] = useState<ViewportProfile>(() => measureViewport());

  useEffect(() => {
    const update = () => {
      const next = measureViewport();
      document.documentElement.style.setProperty('--ui-scale', String(next.layout.uiScale));
      setProfile((prev) =>
        prev.vw === next.vw &&
        prev.vh === next.vh &&
        prev.deviceKind === next.deviceKind &&
        prev.isCompact === next.isCompact &&
        prev.isTouch === next.isTouch &&
        prev.isMobile === next.isMobile &&
        prev.isPortrait === next.isPortrait &&
        prev.isStandaloneApp === next.isStandaloneApp &&
        prev.isNativeApp === next.isNativeApp
          ? prev
          : next
      );
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        update();
        window.setTimeout(update, 140);
      }
    };
    update();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(document.documentElement);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.addEventListener('focus', update);
    window.addEventListener('ashvigil-safe-area', update);
    window.visualViewport?.addEventListener('resize', update);
    window.visualViewport?.addEventListener('scroll', update);
    document.addEventListener('fullscreenchange', update);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.removeEventListener('focus', update);
      window.removeEventListener('ashvigil-safe-area', update);
      window.visualViewport?.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('scroll', update);
      document.removeEventListener('fullscreenchange', update);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return profile;
}
