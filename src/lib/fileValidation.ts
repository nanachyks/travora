/**
 * Upload validation.
 *
 * The `accept` attribute on a file input is a picker hint and nothing more —
 * it is trivially bypassed by drag-and-drop or by renaming a file. So is
 * `File.type`, which the browser infers from the extension rather than the
 * bytes. Neither is a check.
 *
 * These files are then handed to pdf.js and tesseract, and pdf.js has
 * historically carried parser vulnerabilities serious enough to reach
 * arbitrary code execution. Reading the first few bytes and confirming the
 * file is what it claims to be is cheap, and it is the difference between
 * "the extension said PDF" and "the content is a PDF".
 *
 * This is not a malware scanner. It stops a mislabelled or disguised file
 * reaching a parser; it cannot vouch for a genuinely malformed PDF that is
 * still structurally a PDF.
 */

export const MAX_FILE_BYTES = 15 * 1024 * 1024

export type AcceptedKind = "pdf" | "png" | "jpeg"

type Signature = {
  kind: AcceptedKind
  label: string
  /** Byte prefix, or null for a byte to skip. */
  magic: (number | null)[]
}

const SIGNATURES: Signature[] = [
  // "%PDF-"
  { kind: "pdf", label: "PDF", magic: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  // PNG signature
  { kind: "png", label: "PNG", magic: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  // JPEG SOI + marker; the fourth byte varies by segment type
  { kind: "jpeg", label: "JPEG", magic: [0xff, 0xd8, 0xff] },
]

export type ValidationResult =
  | { ok: true; kind: AcceptedKind }
  | { ok: false; reason: string }

function matches(bytes: Uint8Array, magic: (number | null)[]): boolean {
  if (bytes.length < magic.length) return false
  return magic.every((b, i) => b === null || bytes[i] === b)
}

/**
 * Reads only the first bytes, so this stays cheap on a 15MB scan and never
 * pulls the whole file into memory just to check its header.
 */
async function readHeader(file: File, length = 16): Promise<Uint8Array> {
  const buf = await file.slice(0, length).arrayBuffer()
  return new Uint8Array(buf)
}

export async function validateUpload(file: File): Promise<ValidationResult> {
  if (file.size === 0) {
    return { ok: false, reason: `${file.name} is empty.` }
  }

  if (file.size > MAX_FILE_BYTES) {
    return {
      ok: false,
      reason: `${file.name} is larger than 15MB. Please upload a smaller file.`,
    }
  }

  const header = await readHeader(file)
  const match = SIGNATURES.find((sig) => matches(header, sig.magic))

  if (!match) {
    // Deliberately does not echo the detected type back. Naming what it
    // thinks the file is only helps someone probing the check.
    return {
      ok: false,
      reason: `${file.name} is not a PDF, JPG, or PNG. Please upload one of those.`,
    }
  }

  return { ok: true, kind: match.kind }
}

export const ACCEPTED_MIME_TYPES = ["application/pdf", "image/png", "image/jpeg"]
