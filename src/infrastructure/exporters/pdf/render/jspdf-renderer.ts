import { jsPDF } from 'jspdf';
import type {
  FontFaceStyle,
  FontFaces,
  FontSet,
} from '@domain/contracts/font-provider';
import { FONT_FACE_STYLES } from '@shared/constants/font-catalog';
import type {
  DrawCommand,
  FontRole,
  Stroke,
} from '@infrastructure/exporters/pdf/layout/draw-commands';
import type { PdfLayout } from '@infrastructure/exporters/pdf/layout/document-layout';
import {
  JSPDF_STYLES,
  UNICODE_ENCODING,
  BINARY_CHUNK,
  ROUND_STROKE,
  FONT_ID_PREFIX,
  FONT_FILE_EXTENSION,
  FONT_NAME_SPACES,
  PDF_UNIT,
  PDF_ORIENTATION,
  PDF_OUTPUT_TYPE,
  TEXT_BASELINE,
  PAINT_FILL,
  PAINT_STROKE,
  PAINT_FILL_AND_STROKE,
  UNIT_SCALE,
  IMAGE_FORMATS,
} from '@infrastructure/constants/pdf';

const fontId = (role: FontRole): string => `${FONT_ID_PREFIX}-${role}`;

const fontFileName = (faces: FontFaces, face: FontFaceStyle): string =>
  `${faces.familyName.replace(FONT_NAME_SPACES, '')}-${JSPDF_STYLES[face]}${FONT_FILE_EXTENSION}`;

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
    return PAINT_FILL_AND_STROKE;
  }
  return fill ? PAINT_FILL : PAINT_STROKE;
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
  pdf.setLineCap(ROUND_STROKE);
  pdf.setLineJoin(ROUND_STROKE);
  pdf.lines(deltas, first.x, first.y, UNIT_SCALE, PAINT_STROKE, false);
};

const drawCommand = (pdf: jsPDF, command: DrawCommand): void => {
  switch (command.type) {
    case 'text':
      pdf.setFont(fontId(command.font.role), JSPDF_STYLES[command.font.face]);
      pdf.setFontSize(command.sizePt);
      pdf.setTextColor(command.color);
      pdf.text(command.text, command.x, command.y, { baseline: TEXT_BASELINE });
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
        IMAGE_FORMATS[command.image.mimeType],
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
    unit: PDF_UNIT,
    format,
    orientation: PDF_ORIENTATION,
    compress: true,
    putOnlyUsedFonts: true,
  });
  registerFonts(pdf, fonts);
  if (title !== undefined) {
    pdf.setProperties({ title });
  }
  layout.pages.forEach((page, index) => {
    if (index > 0) {
      pdf.addPage(format, PDF_ORIENTATION);
    }
    for (const command of page.commands) {
      drawCommand(pdf, command);
    }
  });
  return pdf.output(PDF_OUTPUT_TYPE);
};
