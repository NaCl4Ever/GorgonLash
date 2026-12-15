import type { HudTextStyle } from '../themes/types';

export function createTextStyle(style: HudTextStyle) {
  return {
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    fill: style.fill,
    ...(style.letterSpacing !== undefined
      ? { letterSpacing: style.letterSpacing }
      : {}),
    ...(style.align !== undefined ? { align: style.align } : {}),
    ...(style.wordWrap !== undefined ? { wordWrap: style.wordWrap } : {}),
    ...(style.wordWrapWidth !== undefined
      ? { wordWrapWidth: style.wordWrapWidth }
      : {}),
    ...(style.stroke
      ? { stroke: { color: style.stroke.color, width: style.stroke.width } }
      : {}),
    ...(style.dropShadow
      ? {
          dropShadow: {
            color: style.dropShadow.color,
            alpha: style.dropShadow.alpha,
            blur: style.dropShadow.blur,
            distance: style.dropShadow.distance,
            angle: style.dropShadow.angle,
          },
        }
      : {}),
    ...(style.padding !== undefined ? { padding: style.padding } : {}),
  };
}
