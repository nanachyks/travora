import { describe, expect, it } from "vitest"
import { MAX_FILE_BYTES, validateUpload } from "@/lib/fileValidation"

function fileFrom(bytes: number[], name: string, type = ""): File {
  return new File([new Uint8Array(bytes)], name, { type })
}

const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]

describe("validateUpload", () => {
  it("accepts a real PDF, PNG, and JPEG", async () => {
    await expect(validateUpload(fileFrom(PDF, "passport.pdf"))).resolves.toEqual({
      ok: true,
      kind: "pdf",
    })
    await expect(validateUpload(fileFrom(PNG, "scan.png"))).resolves.toEqual({
      ok: true,
      kind: "png",
    })
    await expect(validateUpload(fileFrom(JPEG, "photo.jpg"))).resolves.toEqual({
      ok: true,
      kind: "jpeg",
    })
  })

  it("accepts a real PDF even when the extension and MIME type lie", async () => {
    // The bytes are what matter, so a correctly-formed file is not rejected
    // just because it was saved with the wrong name.
    const result = await validateUpload(fileFrom(PDF, "statement.png", "image/png"))
    expect(result).toEqual({ ok: true, kind: "pdf" })
  })

  // The case the whole module exists for.
  it("rejects a non-PDF disguised with a .pdf extension and MIME type", async () => {
    const executable = [0x4d, 0x5a, 0x90, 0x00, 0x03] // "MZ" — a Windows PE
    const result = await validateUpload(
      fileFrom(executable, "bank-statement.pdf", "application/pdf")
    )

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.reason).toContain("not a PDF, JPG, or PNG")
      // Must not tell a prober what it detected.
      expect(result.reason).not.toContain("MZ")
    }
  })

  it("rejects an empty file", async () => {
    const result = await validateUpload(fileFrom([], "empty.pdf"))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toContain("empty")
  })

  it("rejects a file whose header is too short to match anything", async () => {
    const result = await validateUpload(fileFrom([0x25, 0x50], "truncated.pdf"))
    expect(result.ok).toBe(false)
  })

  it("rejects anything over the size ceiling", async () => {
    const big = new File([new Uint8Array(MAX_FILE_BYTES + 1)], "huge.pdf")
    const result = await validateUpload(big)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toContain("15MB")
  })
})
