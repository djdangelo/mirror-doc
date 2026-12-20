import type { FontFaceStyle } from '../../../../domain/contracts/font-provider';
import type { ResolvedImage } from '../../../../domain/contracts/image-resolver';
import type { HexColor } from '../../../../shared/theme/tokens';

export type FontRole = 'body' | 'mono';

export interface FontRef {
  readonly role: FontRole;
  readonly face: FontFaceStyle;
}

export interface Stroke {
  readonly color: HexColor;
  readonly widthPt: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export type DrawCommand =
  | {
      readonly type: 'text';
      readonly x: number;
      readonly y: number;
      readonly text: string;
      readonly font: FontRef;
      readonly sizePt: number;
      readonly color: HexColor;
    }
  | {
      readonly type: 'rect';
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly fill?: HexColor;
      readonly stroke?: Stroke;
    }
  | {
      readonly type: 'circle';
      readonly x: number;
      readonly y: number;
      readonly radius: number;
      readonly fill?: HexColor;
      readonly stroke?: Stroke;
    }
  | {
      readonly type: 'polyline';
      readonly points: readonly Point[];
      readonly stroke: Stroke;
    }
  | {
      readonly type: 'image';
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly image: ResolvedImage;
    }
  | {
      readonly type: 'link';
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly url: string;
    };

export const translateCommand = (
  command: DrawCommand,
  dx: number,
  dy: number,
): DrawCommand =>
  command.type === 'polyline'
    ? {
        ...command,
        points: command.points.map((point) => ({
          x: point.x + dx,
          y: point.y + dy,
        })),
      }
    : { ...command, x: command.x + dx, y: command.y + dy };

export const translateCommands = (
  commands: readonly DrawCommand[],
  dx: number,
  dy: number,
): readonly DrawCommand[] =>
  commands.map((command) => translateCommand(command, dx, dy));
