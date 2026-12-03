import { useMemo } from 'react';
import { SPRITE_DEFS, getSpriteDataUrl, type SpriteName } from '../game/sprites';

interface PixelSpriteProps {
  name: SpriteName;
  scale?: number;
  frame?: number;
  className?: string;
  alt?: string;
}

export function PixelSprite({
  name,
  scale = 3,
  frame = 0,
  className = '',
  alt = '',
}: PixelSpriteProps) {
  const src = useMemo(() => getSpriteDataUrl(name, scale, frame), [name, scale, frame]);
  const [rows] = SPRITE_DEFS[name];
  const width = (rows[0].length + 2) * scale;
  const height = (rows.length + 2) * scale;

  return (
    <img
      src={src}
      width={width}
      height={height}
      alt={alt}
      aria-hidden={alt === ''}
      draggable={false}
      style={{ imageRendering: 'pixelated' }}
      className={`inline-block shrink-0 select-none ${className}`}
    />
  );
}
