import { type BulletShape } from '@shared/theme/tokens';
import { theme } from '@shared/constants/theme';
import type { DrawCommand } from '@infrastructure/exporters/pdf/layout/draw-commands';
import type { TextMeasurer } from '@infrastructure/exporters/pdf/layout/text-measurer';
import { MARKER_FONT } from '@infrastructure/constants/pdf';

export type ListMarker =
  | { readonly type: 'bullet'; readonly shape: BulletShape }
  | { readonly type: 'number'; readonly value: number }
  | { readonly type: 'checkbox'; readonly checked: boolean };

export interface MarkerPosition {
  readonly contentX: number;
  readonly baseline: number;
  readonly sizePt: number;
}

const bullet = (
  shape: BulletShape,
  position: MarkerPosition,
): readonly DrawCommand[] => {
  const { list, colors, typography } = theme;
  const size = position.sizePt * list.bulletSizeRatio;
  const centerX = position.contentX - list.markerGapPt - size / 2;
  const centerY = position.baseline - position.sizePt * list.markerCenterRatio;
  switch (shape) {
    case 'disc':
      return [
        {
          type: 'circle',
          x: centerX,
          y: centerY,
          radius: size / 2,
          fill: colors.text,
        },
      ];
    case 'circle':
      return [
        {
          type: 'circle',
          x: centerX,
          y: centerY,
          radius: size / 2,
          stroke: {
            color: colors.text,
            widthPt: position.sizePt * typography.decorationThicknessRatio,
          },
        },
      ];
    case 'square':
      return [
        {
          type: 'rect',
          x: centerX - size / 2,
          y: centerY - size / 2,
          width: size,
          height: size,
          fill: colors.text,
        },
      ];
  }
};

const checkbox = (
  checked: boolean,
  position: MarkerPosition,
): readonly DrawCommand[] => {
  const { list, colors } = theme;
  const size = list.checkboxSizePt;
  const x = position.contentX - list.markerGapPt - size;
  const y =
    position.baseline - position.sizePt * list.markerCenterRatio - size / 2;
  const box: DrawCommand = {
    type: 'rect',
    x,
    y,
    width: size,
    height: size,
    fill: colors.checkboxFill,
    stroke: {
      color: colors.checkboxBorder,
      widthPt: list.checkboxBorderWidthPt,
    },
  };
  return checked
    ? [
        box,
        {
          type: 'polyline',
          points: list.checkmarkPoints.map(([px, py]) => ({
            x: x + px * size,
            y: y + py * size,
          })),
          stroke: {
            color: colors.checkboxMark,
            widthPt: size * list.checkmarkWidthRatio,
          },
        },
      ]
    : [box];
};

const numberMarker = (
  value: number,
  position: MarkerPosition,
  measurer: TextMeasurer,
): readonly DrawCommand[] => {
  const text = `${String(value)}.`;
  const width = measurer.width(text, MARKER_FONT, position.sizePt);
  return [
    {
      type: 'text',
      x: position.contentX - theme.list.markerGapPt - width,
      y: position.baseline,
      text,
      font: MARKER_FONT,
      sizePt: position.sizePt,
      color: theme.colors.text,
    },
  ];
};

export const markerCommands = (
  marker: ListMarker,
  position: MarkerPosition,
  measurer: TextMeasurer,
): readonly DrawCommand[] => {
  switch (marker.type) {
    case 'bullet':
      return bullet(marker.shape, position);
    case 'number':
      return numberMarker(marker.value, position, measurer);
    case 'checkbox':
      return checkbox(marker.checked, position);
  }
};
