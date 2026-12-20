import { theme } from '@shared/constants/theme';
import type { DrawCommand } from '@infrastructure/exporters/pdf/layout/draw-commands';
import {
  type Line,
  type PlacedItem,
  fontOf,
} from '@infrastructure/exporters/pdf/layout/line-breaker';
import type { TextMeasurer } from '@infrastructure/exporters/pdf/layout/text-measurer';

type PlacedText = Extract<PlacedItem, { type: 'text' }>;
type PlacedImage = Extract<PlacedItem, { type: 'image' }>;

const mergeRuns = (items: readonly PlacedItem[]): readonly PlacedText[] => {
  const runs: PlacedText[] = [];
  for (const item of items) {
    if (item.type !== 'text') {
      continue;
    }
    const last = runs.at(-1);
    if (last?.style === item.style && last.x + last.width === item.x) {
      runs[runs.length - 1] = {
        ...last,
        text: last.text + item.text,
        width: last.width + item.width,
      };
    } else {
      runs.push(item);
    }
  }
  return runs;
};

const linkCommand = (
  x: number,
  top: number,
  width: number,
  line: Line,
  url: string | undefined,
): readonly DrawCommand[] =>
  url === undefined
    ? []
    : [
        {
          type: 'link',
          x,
          y: top,
          width,
          height: line.ascent + line.descent,
          url,
        },
      ];

const textRunCommands = (
  run: PlacedText,
  x0: number,
  top: number,
  line: Line,
  measurer: TextMeasurer,
): readonly DrawCommand[] => {
  const { style } = run;
  const font = fontOf(style);
  const x = x0 + run.x;
  const baseline = top + line.ascent - style.risePt;
  const commands: DrawCommand[] = [];
  if (style.code) {
    const ascent = measurer.ascent(font, style.sizePt);
    const padding = theme.codeBlock.inlinePaddingPt;
    commands.push({
      type: 'rect',
      x: x - padding,
      y: baseline - ascent,
      width: run.width + 2 * padding,
      height: ascent + measurer.descent(font, style.sizePt),
      fill: theme.colors.inlineCodeBackground,
    });
  }
  commands.push({
    type: 'text',
    x,
    y: baseline,
    text: run.text,
    font,
    sizePt: style.sizePt,
    color: style.color,
  });
  if (style.strike) {
    const strikeY =
      baseline - style.sizePt * theme.typography.strikePositionRatio;
    commands.push({
      type: 'polyline',
      points: [
        { x, y: strikeY },
        { x: x + run.width, y: strikeY },
      ],
      stroke: {
        color: style.color,
        widthPt: style.sizePt * theme.typography.decorationThicknessRatio,
      },
    });
  }
  return [...commands, ...linkCommand(x, top, run.width, line, style.link)];
};

const imageCommands = (
  item: PlacedImage,
  x0: number,
  top: number,
  line: Line,
): readonly DrawCommand[] => {
  const x = x0 + item.x;
  return [
    {
      type: 'image',
      x,
      y: top + line.ascent - item.height,
      width: item.width,
      height: item.height,
      image: item.image,
    },
    ...linkCommand(x, top, item.width, line, item.link),
  ];
};

export const lineHeightOf = (line: Line): number => line.ascent + line.descent;

export const renderLine = (
  line: Line,
  x0: number,
  top: number,
  measurer: TextMeasurer,
): readonly DrawCommand[] => [
  ...line.items
    .filter((item): item is PlacedImage => item.type === 'image')
    .flatMap((item) => imageCommands(item, x0, top, line)),
  ...mergeRuns(line.items).flatMap((run) =>
    textRunCommands(run, x0, top, line, measurer),
  ),
];
