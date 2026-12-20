import { pxToPt } from '@shared/theme/units';

export interface ImageBox {
  readonly widthPt: number;
  readonly heightPt: number;
}

export const fitImage = (
  widthPx: number,
  heightPx: number,
  maxWidthPt: number,
  maxHeightPt: number,
): ImageBox => {
  const widthPt = pxToPt(widthPx);
  const heightPt = pxToPt(heightPx);
  const scale = Math.min(1, maxWidthPt / widthPt, maxHeightPt / heightPt);
  return { widthPt: widthPt * scale, heightPt: heightPt * scale };
};
