// Reads back the text of a PDF written by pdfkit (pdfmake 0.2), for US-6.5 AC-5. It inflates the
// streams, maps each font's glyph ids through the font's ToUnicode CMap, and joins the text runs in
// drawing order. This is not a general PDF parser. It handles only what pdfkit writes: no object
// streams, `/Length` as a number, and Identity-H fonts with 2-byte glyph ids.
import { inflateSync } from 'node:zlib';

export interface PdfText {
  /** Every text run, in drawing order, joined with nothing between them (pdfmake draws word by word). */
  text: string;
  /** Glyphs drawn as .notdef (subset id 0): characters the embedded font has no glyph for. */
  missingGlyphs: number;
  /** BaseFont of every embedded font, e.g. `ABCDEF+Roboto-Regular`. */
  fonts: string[];
}

interface PdfObject {
  dict: string;
  stream: string | null;
}

function objectsOf(pdf: Buffer): Map<number, PdfObject> {
  // latin1 keeps one character per byte, so stream offsets and lengths stay exact.
  const raw = pdf.toString('latin1');
  const objects = new Map<number, PdfObject>();
  const header = /(\d+) 0 obj\s*/g;
  for (let match = header.exec(raw); match; match = header.exec(raw)) {
    const start = header.lastIndex;
    const streamAt = raw.indexOf('stream\n', start);
    const endAt = raw.indexOf('endobj', start);
    if (streamAt === -1 || streamAt > endAt) {
      objects.set(Number(match[1]), { dict: raw.slice(start, endAt), stream: null });
      continue;
    }
    const dict = raw.slice(start, streamAt);
    const length = Number(/\/Length (\d+)/.exec(dict)?.[1]);
    const data = raw.slice(streamAt + 'stream\n'.length, streamAt + 'stream\n'.length + length);
    const stream = dict.includes('/FlateDecode') ? inflateSync(Buffer.from(data, 'latin1')).toString('latin1') : data;
    objects.set(Number(match[1]), { dict, stream });
    header.lastIndex = streamAt + 'stream\n'.length + length;
  }
  return objects;
}

/** Glyph id → text, from pdfkit's `<start> <end> [<utf16> …]` ranges. */
function cmapOf(cmap: string): Map<number, string> {
  const glyphs = new Map<number, string>();
  for (const [, start, entries] of cmap.matchAll(/<([0-9a-f]+)> <[0-9a-f]+> \[([^\]]*)\]/gi)) {
    [...entries!.matchAll(/<([0-9a-f ]*)>/gi)].forEach(([, units], offset) => {
      const codes = units!.split(' ').filter(Boolean).map((unit) => parseInt(unit, 16));
      glyphs.set(parseInt(start!, 16) + offset, String.fromCharCode(...codes));
    });
  }
  return glyphs;
}

export function pdfText(pdf: Buffer): PdfText {
  const objects = objectsOf(pdf);
  const cmaps = new Map<number, Map<number, string>>();
  const fonts: string[] = [];
  for (const [id, object] of objects) {
    const toUnicode = /\/Subtype \/Type0[\s\S]*?\/ToUnicode (\d+) 0 R|\/ToUnicode (\d+) 0 R[\s\S]*?\/Subtype \/Type0/.exec(object.dict);
    const cmapId = toUnicode?.[1] ?? toUnicode?.[2];
    if (cmapId) cmaps.set(id, cmapOf(objects.get(Number(cmapId))?.stream ?? ''));
    const baseFont = /\/Type \/FontDescriptor[\s\S]*?\/FontName \/([^\s/>]+)/.exec(object.dict)?.[1];
    if (baseFont) fonts.push(baseFont);
  }
  // Resource name (F1, F2…) → glyph map. pdfkit names fonts once per document.
  const byName = new Map<string, Map<number, string>>();
  for (const object of objects.values()) {
    for (const [, entries] of object.dict.matchAll(/\/Font\s*<<([^>]*)>>/g)) {
      for (const [, name, ref] of entries!.matchAll(/\/(\w+) (\d+) 0 R/g)) {
        const glyphs = cmaps.get(Number(ref));
        if (glyphs) byName.set(name!, glyphs);
      }
    }
  }

  let text = '';
  let missingGlyphs = 0;
  for (const object of objects.values()) {
    if (!object.stream?.includes(' Tf')) continue;
    for (const [, block] of object.stream.matchAll(/\bBT\b([\s\S]*?)\bET\b/g)) {
      let glyphs: Map<number, string> | undefined;
      for (const [, font, hex] of block!.matchAll(/\/(\w+) [\d.]+ Tf|<([0-9a-f]+)>/gi)) {
        if (font) {
          glyphs = byName.get(font);
          continue;
        }
        for (let at = 0; at < hex!.length; at += 4) {
          const glyph = parseInt(hex!.slice(at, at + 4), 16);
          if (glyph === 0) missingGlyphs += 1;
          text += glyph === 0 ? '�' : (glyphs?.get(glyph) ?? '�');
        }
      }
    }
  }
  return { text, missingGlyphs, fonts };
}
