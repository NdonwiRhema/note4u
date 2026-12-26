import sharp, { type OverlayOptions } from 'sharp';
import { SERVER_LIMITS } from '../../config/constants';
import {
  SERVER_HANDWRITING_FONTS,
  SERVER_NOTE_TEMPLATES,
  type ServerHandwritingStyleId,
  type ServerNoteTemplateId,
} from '../../config/templates';
import { escapeXml } from '../../shared/utils/ids';
import { computeNoteTextLayout, type NoteTextSections } from './textLayoutService';

export interface NoteRendererInput {
  backgroundBuffer: Buffer;
  templateId: ServerNoteTemplateId;
  fontStyleId: ServerHandwritingStyleId;
  sections: NoteTextSections;
  width?: number;
  height?: number;
}

export interface NoteRendererOutput {
  buffer: Buffer;
  contentType: 'image/png';
  width: number;
  height: number;
  fontSizePx: number;
}

/**
 * Deterministic still-image composition service using Sharp + SVG text overlay.
 * Isolated behind `NoteRendererInput -> NoteRendererOutput` so an animated
 * writing-video renderer can be added later without changing auth or billing.
 */
export async function composeStillNoteImage(input: NoteRendererInput): Promise<NoteRendererOutput> {
  const width = input.width ?? SERVER_LIMITS.outputWidth;
  const height = input.height ?? SERVER_LIMITS.outputHeight;
  const template = SERVER_NOTE_TEMPLATES[input.templateId];
  const font = SERVER_HANDWRITING_FONTS[input.fontStyleId];

  const layout = computeNoteTextLayout(sectionsToClean(input.sections), width, height, template.paperBounds, font);

  const svgTextNodes = layout.lines
    .map((line) => {
      const opacity =
        line.kind === 'salutation' ? '0.94' : line.kind === 'signOff' ? '0.84' : '0.9';
      const weight = line.kind === 'salutation' ? '500' : '400';
      return `<text x="${line.x}" y="${line.y}" font-family="${escapeXml(font.svgFontFamily)}" font-size="${layout.fontSizePx}" font-weight="${weight}" fill="${template.inkColor}" fill-opacity="${opacity}">${escapeXml(line.text)}</text>`;
    })
    .join('\n  ');

  const svgOverlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  ${svgTextNodes}
</svg>`;

  const composites: OverlayOptions[] = [];

  if (template.accentTint) {
    composites.push({
      input: {
        create: {
          width,
          height,
          channels: 4,
          background: template.accentTint,
        },
      },
      blend: 'multiply',
    });
  }

  composites.push({
    input: Buffer.from(svgOverlay, 'utf-8'),
    top: 0,
    left: 0,
  });

  const buffer = await sharp(input.backgroundBuffer)
    .resize(width, height, { fit: 'cover', position: 'centre' })
    .composite(composites)
    .toColorspace('srgb')
    .png({ compressionLevel: 8 })
    .toBuffer();

  return {
    buffer,
    contentType: 'image/png',
    width,
    height,
    fontSizePx: layout.fontSizePx,
  };
}

function sectionsToClean(sections: NoteTextSections): NoteTextSections {
  return {
    salutation: sections.salutation?.trim() || null,
    body: sections.body.trim(),
    closing: sections.closing?.trim() || null,
    signOff: sections.signOff?.trim() || null,
  };
}
