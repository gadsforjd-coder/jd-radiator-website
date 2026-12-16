// Attachment content check by file header (audit F1-P1-04): the extension
// alone is not trusted. Pass the first bytes of the file (1 KB is plenty).
//
// Images: any known image signature is accepted whatever the image extension
// (a PNG saved as .jpg is still a picture; Feishu's image API sniffs itself).
// Office documents: doc/xls/docx/xlsx accept either container — legacy OLE2
// or OOXML zip — because Office happily saves one under the other's extension;
// .doc also accepts RTF (Word's "Save as .doc" from many editors). PDF: the
// "%PDF-" marker anywhere in the first 1 KB, as readers allow.
//
// Dependency-free so node:test can import it.

const IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "gif", "webp", "bmp", "tif", "tiff", "heic", "heif"]);
const HEIF_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "hevm", "hevs", "mif1", "msf1", "avif"]);

const startsWith = (h: Uint8Array, sig: number[], at = 0) =>
  h.length >= at + sig.length && sig.every((b, i) => h[at + i] === b);
const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const text = (h: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...Array.from(h.subarray(from, to)));

export function isImageHeader(h: Uint8Array): boolean {
  return (
    startsWith(h, [0xff, 0xd8, 0xff]) || // JPEG
    startsWith(h, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) || // PNG
    startsWith(h, ascii("GIF87a")) ||
    startsWith(h, ascii("GIF89a")) ||
    (startsWith(h, ascii("RIFF")) && startsWith(h, ascii("WEBP"), 8)) ||
    startsWith(h, ascii("BM")) ||
    startsWith(h, [0x49, 0x49, 0x2a, 0x00]) || // TIFF little-endian
    startsWith(h, [0x4d, 0x4d, 0x00, 0x2a]) || // TIFF big-endian
    (startsWith(h, ascii("ftyp"), 4) && HEIF_BRANDS.has(text(h, 8, 12)))
  );
}

const OLE2 = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const ZIP = [0x50, 0x4b, 0x03, 0x04];

/** True when the file's first bytes match what its extension claims. */
export function headerMatchesExt(ext: string, h: Uint8Array): boolean {
  const e = ext.toLowerCase();
  if (IMAGE_EXTS.has(e)) return isImageHeader(h);
  switch (e) {
    case "pdf":
      return text(h, 0, Math.min(h.length, 1024)).includes("%PDF-");
    case "doc":
      return startsWith(h, OLE2) || startsWith(h, ZIP) || startsWith(h, ascii("{\\rtf"));
    case "xls":
    case "docx":
    case "xlsx":
      return startsWith(h, OLE2) || startsWith(h, ZIP);
    default:
      return false;
  }
}
