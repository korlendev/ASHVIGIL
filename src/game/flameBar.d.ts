import type { FlameTier } from './types';

export interface FlameBarFx {
  t: number;
  acc: number;
  lastTier: FlameTier | null;
  burst: number;
  ash: number;
  shock: number;
  px: Float32Array;
  py: Float32Array;
  vy: Float32Array;
  ph: Float32Array;
  life: Float32Array;
  max: Float32Array;
  kind: Uint8Array;
}

export interface FlameBarUpdateState {
  fill: number;
  tier: FlameTier;
  flame: number;
  reduceMotion?: boolean;
  s?: number;
}

export interface FlameBarBoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
  u?: number;
}

export interface FlameBarDrawOptions {
  x: number;
  y: number;
  boxW: number;
  barX: number;
  barW: number;
  h: number;
  s?: number;
  fill: number;
  flame: number;
  tier: FlameTier;
  tierFlash: number;
  reduceMotion?: boolean;
  label?: string;
  pal: Record<FlameTier, string[]>;
  rim: { ember: string; burning: string };
  white: string;
  gold: string;
  frameBox: (
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    rim: string
  ) => FlameBarBoxRect;
  drawLabel: (
    g: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    align?: CanvasTextAlign,
    maxW?: number
  ) => void;
}

export function createFlameBarFx(): FlameBarFx;

export function updateFlameBarFx(
  fx: FlameBarFx,
  dt: number,
  st: FlameBarUpdateState
): void;

export function drawFlameBar(
  g: CanvasRenderingContext2D,
  fx: FlameBarFx,
  o: FlameBarDrawOptions
): FlameBarBoxRect;
