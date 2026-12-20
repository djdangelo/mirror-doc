import { jsPDF } from 'jspdf';
import type {
  FontFaceStyle,
  FontFaces,
  FontSet,
} from '../../../../domain/contracts/font-provider';
import { FONT_FACE_STYLES } from '../../../../shared/theme/font-catalog';
import type { DrawCommand, FontRole, Stroke } from '../layout/draw-commands';
import type { PdfLayout } from '../layout/document-layout';

const JSPDF_STYLES = {
  regular: 'normal',
  bold: 'bold',
  italic: 'italic',
  boldItalic: 'bolditalic',
} as const satisfies Record<FontFaceStyle, string>;

const UNICODE_ENCODING = 'Identity-H';
const BINARY_CHUNK = 0x8000;
const ROUND = 'round';

const fontId = (role: FontRole): string => `mirror-doc-${role}`;

const fontFileName = (faces: FontFaces, face: FontFaceStyle): string =>
  `${faces.familyName.replace(/\s+/g, '')}-${JSPDF_STYLES[face]}.ttf`;

const binaryString = (bytes: Uint8Array): string => {
  let result = '';
  for (let offset = 0; offset < bytes.length; offset += BINARY_CHUNK) {
    result += String.fromCharCode(
      ...bytes.subarray(offset, offset + BINARY_CHUNK),
    );
  }
  return result;
};

const registerFonts = (pdf: jsPDF, fonts: FontSet): void => {
  const roles: readonly (readonly [FontRole, FontFaces])[] = [
    ['body', fonts.body],
    ['mono', fonts.mono],
  ];
  for (const [role, faces] of roles) {
    for (const face of FONT_FACE_STYLES) {
      const file = fontFileName(faces, face);
      pdf.addFileToVFS(file, binaryString(faces[face]));
      pdf.addFont(
        file,
        fontId(role),
        JSPDF_STYLES[face],
        undefined,
        UNICODE_ENCODING,
      );
    }
  }
};

const paintStyle = (fill: boolean, stroke: boolean): string => {
  if (fill && stroke) {
    return 'FD';
  }
  return fill ? 'F' : 'S';
};

const applyPaint = (
  pdf: jsPDF,
  fill: string | undefined,
  stroke: Stroke | undefined,
): string => {
  if (fill !== undefined) {
    pdf.setFillColor(fill);
  }
  if (stroke !== undefined) {
    pdf.setDrawColor(stroke.color);
    pdf.setLineWidth(stroke.widthPt);
  }
  return paintStyle(fill !== undefined, stroke !== undefined);
};

const drawPolyline = (
  pdf: jsPDF,
  command: Extract<DrawCommand, { type: 'polyline' }>,
): void => {
  const [first, ...rest] = command.points;
  if (first === undefined) {
    return;
  }
  let previous = first;
  const deltas = rest.map((point) => {
    const delta = [point.x - previous.x, point.y - previous.y];
    previous = point;
    return delta;
  });
  pdf.setDrawColor(command.stroke.color);
  pdf.setLineWidth(command.stroke.widthPt);
  pdf.setLineCap(ROUND);
  pdf.setLineJoin(ROUND);
  pdf.lines(deltas, first.x, first.y, [1, 1], 'S', false);
};

const drawCommand = (pdf: jsPDF, command: DrawCommand): void => {
  switch (command.type) {
    case 'text':
      pdf.setFont(fontId(command.font.role), JSPDF_STYLES[command.font.face]);
      pdf.setFontSize(command.sizePt);
      pdf.setTextColor(command.color);
      pdf.text(command.text, command.x, command.y, { baseline: 'alphabetic' });
      return;
    case 'rect':
      pdf.rect(
        command.x,
        command.y,
        command.width,
        command.height,
        applyPaint(pdf, command.fill, command.stroke),
      );
      return;
    case 'circle':
      pdf.circle(
        command.x,
        command.y,
        command.radius,
        applyPaint(pdf, command.fill, command.stroke),
      );
      return;
    case 'polyline':
      drawPolyline(pdf, command);
      return;
    case 'image':
      pdf.addImage(
        command.image.data,
        command.image.mimeType === 'image/png' ? 'PNG' : 'JPEG',
        command.x,
        command.y,
        command.width,
        command.height,
      );
      return;
    case 'link':
      pdf.link(command.x, command.y, command.width, command.height, {
        url: command.url,
      });
      return;
  }
};

export const renderPdf = (
  layout: PdfLayout,
  fonts: FontSet,
  title: string | undefined,
): Blob => {
  const format = [layout.widthPt, layout.heightPt];
  const pdf = new jsPDF({
    unit: 'pt',
    format,
    orientation: 'portrait',
    compress: true,
    putOnlyUsedFonts: true,
  });
  registerFonts(pdf, fonts);
  if (title !== undefined) {
    pdf.setProperties({ title });
  }
  layout.pages.forEach((page, index) => {
    if (index > 0) {
      pdf.addPage(format, 'portrait');
    }
    for (const command of page.commands) {
      drawCommand(pdf, command);
    }
  });
  return pdf.output('blob');
};
