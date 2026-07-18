import { describe, expect, it } from "vitest"
import { getDestinationNote, getVisaRequirementProfile } from "@/lib/visaRequirements"

describe("getVisaRequirementProfile", () => {
  it("returns the Student Visa profile with a higher funds bar than Visitor", () => {
    const student = getVisaRequirementProfile("Student Visa")
    const visitor = getVisaRequirementProfile("Visitor Visa")

    expect(student.minAvailableFundsUSD).toBeGreaterThan(visitor.minAvailableFundsUSD)
  })

  it("returns a non-empty document checklist for every known visa type", () => {
    for (const type of ["Visitor Visa", "Student Visa", "Business Visa", "Work Visa"] as const) {
      const profile = getVisaRequirementProfile(type)
      expect(profile.documentChecklist.length).toBeGreaterThan(0)
    }
  })

  it("returns the Work Visa profile with a funds bar between Visitor and Student", () => {
    const work = getVisaRequirementProfile("Work Visa")
    const visitor = getVisaRequirementProfile("Visitor Visa")
    const student = getVisaRequirementProfile("Student Visa")

    expect(work.minAvailableFundsUSD).toBeGreaterThan(visitor.minAvailableFundsUSD)
    expect(work.minAvailableFundsUSD).toBeLessThan(student.minAvailableFundsUSD)
  })

  it("falls back to the Visitor Visa profile for an unknown visa type", () => {
    const fallback = getVisaRequirementProfile("Some Made Up Visa")
    const visitor = getVisaRequirementProfile("Visitor Visa")
    expect(fallback).toEqual(visitor)
  })

  it("falls back to the Visitor Visa profile when no visa type is given", () => {
    const fallback = getVisaRequirementProfile(undefined)
    const visitor = getVisaRequirementProfile("Visitor Visa")
    expect(fallback).toEqual(visitor)
  })
})

describe("getDestinationNote", () => {
  it("returns a note for a known destination", () => {
    expect(getDestinationNote("United Kingdom")).toBeTruthy()
  })

  it("returns null for an unknown destination", () => {
    expect(getDestinationNote("Atlantis")).toBeNull()
  })

  it("returns null when no destination is given", () => {
    expect(getDestinationNote(undefined)).toBeNull()
  })
})
