export type VisaReportData = {
  destination?: string
  visaType?: string
  purpose?: string
  duration?: string
  employment?: string
  occupation?: string
  income?: string
  availableFunds?: string

  score: number
  documentProgress: number
  profileScore: number
  documentScore: number
  completedDocuments: number
  totalRequiredDocuments: number

  summary: string
  riskLevel: string

  documentsReviewed: { fileName: string; documentType: string; confidence?: string | number }[]
  extractedInformation: {
    name?: string
    nationality?: string
    documentNumber?: string
    dateOfBirth?: string
    expiryDate?: string
    otherDetails?: string
  }

  strengths: string[]
  issues: string[]
  consistencyChecks: string[]
  missingDocuments: string[]
  recommendations: string[]

  requiredDocuments: { name: string; complete: boolean }[]
}

type RGB = readonly [number, number, number]
  // Mirrors the score-tier palette in src/index.css (--score-strong,
  // --score-warning, etc.), darkened where needed so they stay legible on a
  // white, printable background. CSS variables are the source of truth, so
  // if the brand palette changes these constants should too.
const COLORS = {
  navy: [15, 23, 42] as RGB,
  blue: [59, 130, 246] as RGB,
  blueLight: [191, 219, 254] as RGB,
  green: [22, 163, 74] as RGB,
  purple: [147, 51, 234] as RGB,
  amber: [180, 130, 6] as RGB,
  red: [220, 38, 38] as RGB,
  textDark: [31, 41, 55] as RGB,
  textMuted: [107, 114, 128] as RGB,
  cardBg: [247, 248, 250] as RGB,
  border: [229, 231, 235] as RGB,
  white: [255, 255, 255] as RGB,
}

/**
 * Builds the Travora AI Visa Review Report as a styled PDF and triggers a
 * browser download. jsPDF is dynamically imported so it never adds to the
 * initial bundle — only loaded when a user actually clicks "Download Report".
 */
export async function downloadVisaReportPdf(data: VisaReportData): Promise<void> {
  const { jsPDF } = await import("jspdf")
  const doc = new jsPDF({ unit: "pt", format: "a4" })

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const marginX = 40
  const contentWidth = pageWidth - marginX * 2
  const footerHeight = 40
  const headerHeight = 96

  let y = 0

  function setColor(target: "text" | "fill" | "draw", color: RGB) {
    const [r, g, b] = color
    if (target === "text") doc.setTextColor(r, g, b)
    if (target === "fill") doc.setFillColor(r, g, b)
    if (target === "draw") doc.setDrawColor(r, g, b)
  }

  function drawContinuationHeader() {
    setColor("draw", COLORS.blue)
    doc.setLineWidth(2)
    doc.line(marginX, 36, pageWidth - marginX, 36)

    doc.setFont("helvetica", "bold")
    doc.setFontSize(10)
    setColor("text", COLORS.textMuted)
    doc.text("Travora — AI Visa Review Report", marginX, 28)

    y = 56
    doc.setFont("helvetica", "normal")
    doc.setFontSize(10)
    setColor("text", COLORS.textDark)
  }

  function ensureSpace(height: number) {
    if (y + height > pageHeight - footerHeight) {
      doc.addPage()
      drawContinuationHeader()
    }
  }

  // ---- Header band (page 1 only) ----
  setColor("fill", COLORS.navy)
  doc.rect(0, 0, pageWidth, headerHeight, "F")

  doc.setFont("helvetica", "bold")
  doc.setFontSize(22)
  setColor("text", COLORS.white)
  doc.text("Travora", marginX, 38)

  doc.setFont("helvetica", "normal")
  doc.setFontSize(12)
  doc.text("AI Visa Review Report", marginX, 58)

  doc.setFontSize(9)
  setColor("text", COLORS.blueLight)
  doc.text("Preparation-quality assessment — not a visa approval prediction.", marginX, 76)
  doc.text(`Generated ${new Date().toLocaleString()}`, pageWidth - marginX, 38, { align: "right" })

  y = headerHeight + 30

  // ---- Score cards ----
  const cards: { label: string; value: string; color: RGB }[] = [
    { label: "AI Readiness Score", value: `${data.score}%`, color: COLORS.blue },
    { label: "Document Completion", value: `${data.documentProgress}%`, color: COLORS.green },
    { label: "Profile Strength", value: `${data.profileScore}%`, color: COLORS.purple },
    { label: "Document Readiness", value: `${data.documentScore}%`, color: COLORS.amber },
  ]

  const cardGap = 10
  const cardWidth = (contentWidth - cardGap * 3) / 4
  const cardHeight = 74

  cards.forEach((card, index) => {
    const cardX = marginX + index * (cardWidth + cardGap)

    setColor("fill", COLORS.cardBg)
    setColor("draw", COLORS.border)
    doc.setLineWidth(1)
    doc.roundedRect(cardX, y, cardWidth, cardHeight, 6, 6, "FD")

    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    setColor("text", COLORS.textMuted)
    doc.text(doc.splitTextToSize(card.label, cardWidth - 12), cardX + 10, y + 18)

    doc.setFont("helvetica", "bold")
    doc.setFontSize(22)
    setColor("text", card.color)
    doc.text(card.value, cardX + 10, y + 54)
  })

  y += cardHeight + 26
  doc.setFont("helvetica", "normal")
  setColor("text", COLORS.textDark)

  function sectionHeading(title: string) {
    ensureSpace(28)
    setColor("fill", COLORS.blue)
    doc.rect(marginX, y - 10, 3, 14, "F")

    doc.setFont("helvetica", "bold")
    doc.setFontSize(12.5)
    setColor("text", COLORS.navy)
    doc.text(title, marginX + 10, y)

    y += 18
    doc.setFont("helvetica", "normal")
    doc.setFontSize(10)
    setColor("text", COLORS.textDark)
  }

  function paragraph(text: string) {
    const lines = doc.splitTextToSize(text, contentWidth) as string[]
    for (const line of lines) {
      ensureSpace(14)
      doc.text(line, marginX, y)
      y += 14
    }
    y += 8
  }

  function labelValueGrid(rows: { label: string; value?: string }[]) {
    const colWidth = contentWidth / 2 - 10

    for (let i = 0; i < rows.length; i += 2) {
      ensureSpace(34)
      const rowY = y

      for (let col = 0; col < 2; col++) {
        const row = rows[i + col]
        if (!row) continue
        const colX = marginX + col * (colWidth + 20)

        doc.setFont("helvetica", "normal")
        doc.setFontSize(8.5)
        setColor("text", COLORS.textMuted)
        doc.text(row.label.toUpperCase(), colX, rowY)

        doc.setFontSize(10.5)
        setColor("text", COLORS.textDark)
        doc.text(row.value || "Not available", colX, rowY + 14)
      }

      y += 32
    }

    y += 6
  }

  function bulletList(items: string[], emptyLabel = "None detected.") {
    if (!items.length) {
      paragraph(emptyLabel)
      return
    }

    for (const item of items) {
      const lines = doc.splitTextToSize(`•  ${item}`, contentWidth - 4) as string[]
      for (const line of lines) {
        ensureSpace(14)
        doc.text(line, marginX, y)
        y += 14
      }
    }
    y += 8
  }

  function riskBadge(riskLevel: string) {
    ensureSpace(24)

    const riskColor =
      riskLevel.toLowerCase() === "low"
        ? COLORS.green
        : riskLevel.toLowerCase() === "high"
          ? COLORS.red
          : COLORS.amber

    doc.setFont("helvetica", "normal")
    doc.setFontSize(10)
    setColor("text", COLORS.textDark)
    doc.text("Risk Level:", marginX, y)

    const labelWidth = doc.getTextWidth("Risk Level: ")
    const badgeWidth = doc.getTextWidth(riskLevel) + 16

    setColor("fill", riskColor)
    doc.roundedRect(marginX + labelWidth, y - 10, badgeWidth, 15, 4, 4, "F")

    setColor("text", COLORS.white)
    doc.setFont("helvetica", "bold")
    doc.text(riskLevel, marginX + labelWidth + 8, y)

    y += 24
    doc.setFont("helvetica", "normal")
    setColor("text", COLORS.textDark)
  }

  function checklist(items: { name: string; complete: boolean }[]) {
    for (const item of items) {
      ensureSpace(18)

      // A drawn dot avoids relying on ✓/✕ glyphs, which the standard
      // Helvetica encoding can't render (they show as stray marks).
      setColor("fill", item.complete ? COLORS.green : COLORS.red)
      doc.circle(marginX + 3, y - 3, 3, "F")

      setColor("text", COLORS.textDark)
      doc.setFont("helvetica", "normal")
      doc.text(item.name, marginX + 16, y)

      setColor("text", item.complete ? COLORS.green : COLORS.red)
      doc.setFont("helvetica", "bold")
      doc.text(item.complete ? "Complete" : "Missing", pageWidth - marginX, y, { align: "right" })

      y += 18
    }
    y += 6
    doc.setFont("helvetica", "normal")
    setColor("text", COLORS.textDark)
  }

  // ---- Content ----
  sectionHeading("Applicant Profile")
  labelValueGrid([
    { label: "Destination", value: data.destination },
    { label: "Visa Type", value: data.visaType },
    { label: "Purpose", value: data.purpose },
    { label: "Duration", value: data.duration },
    { label: "Employment", value: data.employment },
    { label: "Occupation", value: data.occupation },
    { label: "Income", value: data.income },
    { label: "Available Funds", value: data.availableFunds },
  ])

  sectionHeading("Application Summary")
  paragraph(data.summary)
  riskBadge(data.riskLevel)

  sectionHeading("AI Document Detection")
  if (!data.documentsReviewed.length) {
    paragraph("No documents detected.")
  } else {
    for (const reviewed of data.documentsReviewed) {
      paragraph(
        `${reviewed.fileName} — Detected: ${reviewed.documentType} (Confidence: ${
          reviewed.confidence ?? "n/a"
        })`
      )
    }
  }

  sectionHeading("Extracted Applicant Information")
  labelValueGrid([
    { label: "Name", value: data.extractedInformation.name },
    { label: "Nationality", value: data.extractedInformation.nationality },
    { label: "Document Number", value: data.extractedInformation.documentNumber },
    { label: "Date of Birth", value: data.extractedInformation.dateOfBirth },
    { label: "Expiry Date", value: data.extractedInformation.expiryDate },
    { label: "Other Details", value: data.extractedInformation.otherDetails },
  ])

  sectionHeading("Application Strengths")
  bulletList(data.strengths)

  sectionHeading("Issues & Risks")
  bulletList(data.issues)

  sectionHeading("Consistency Check")
  bulletList(data.consistencyChecks, "No inconsistencies detected.")

  sectionHeading("Missing Documents")
  bulletList(data.missingDocuments)

  sectionHeading("Recommendations")
  bulletList(data.recommendations)

  sectionHeading(
    `Required Documents Checklist (${data.completedDocuments}/${data.totalRequiredDocuments})`
  )
  checklist(data.requiredDocuments)

  // ---- Footer, stamped on every page once pagination is final ----
  const totalPages = doc.getNumberOfPages()
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page)

    setColor("draw", COLORS.border)
    doc.setLineWidth(0.75)
    doc.line(
      marginX,
      pageHeight - footerHeight + 8,
      pageWidth - marginX,
      pageHeight - footerHeight + 8
    )

    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    setColor("text", COLORS.textMuted)
    doc.text("Travora — Not a visa approval prediction", marginX, pageHeight - footerHeight + 22)
    doc.text(`Page ${page} of ${totalPages}`, pageWidth - marginX, pageHeight - footerHeight + 22, {
      align: "right",
    })
  }

  doc.save("travora-visa-report.pdf")
}
