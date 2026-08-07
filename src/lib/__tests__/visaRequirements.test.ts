import { describe, expect, it } from "vitest"
import {
  DESTINATIONS,
  getVisaRequirementProfile,
  isKnownDestination,
} from "@/lib/visaRequirements"

describe("getVisaRequirementProfile", () => {
  it("returns the Student Visa profile with a higher funds bar than Visitor, for every destination", () => {
    for (const destination of DESTINATIONS) {
      const student = getVisaRequirementProfile("Student Visa", destination)
      const visitor = getVisaRequirementProfile("Visitor Visa", destination)

      expect(student.minAvailableFundsUSD).toBeGreaterThan(visitor.minAvailableFundsUSD)
    }
  })

  it("returns a non-empty document checklist for every destination and visa type", () => {
    for (const destination of DESTINATIONS) {
      for (const type of ["Visitor Visa", "Student Visa", "Business Visa", "Work Visa"] as const) {
        const profile = getVisaRequirementProfile(type, destination)
        expect(profile.documentChecklist.length).toBeGreaterThan(0)
        expect(profile.note.length).toBeGreaterThan(0)
      }
    }
  })

  it("gives different checklists for the same visa type across destinations", () => {
    const ukStudent = getVisaRequirementProfile("Student Visa", "United Kingdom")
    const usStudent = getVisaRequirementProfile("Student Visa", "United States")

    expect(ukStudent.documentChecklist).not.toEqual(usStudent.documentChecklist)
    expect(ukStudent.minAvailableFundsUSD).not.toBe(usStudent.minAvailableFundsUSD)
  })

  it("falls back to the Visitor Visa profile for an unknown visa type", () => {
    const fallback = getVisaRequirementProfile("Some Made Up Visa", "United Kingdom")
    const visitor = getVisaRequirementProfile("Visitor Visa", "United Kingdom")
    expect(fallback).toEqual(visitor)
  })

  it("falls back to the United Kingdom profile for an unknown destination", () => {
    const fallback = getVisaRequirementProfile("Visitor Visa", "Atlantis")
    const uk = getVisaRequirementProfile("Visitor Visa", "United Kingdom")
    expect(fallback).toEqual(uk)
  })

  it("falls back to the Visitor Visa / United Kingdom profile when nothing is given", () => {
    const fallback = getVisaRequirementProfile()
    const uk = getVisaRequirementProfile("Visitor Visa", "United Kingdom")
    expect(fallback).toEqual(uk)
  })
})

describe("isKnownDestination", () => {
  it("recognizes every listed destination", () => {
    for (const destination of DESTINATIONS) {
      expect(isKnownDestination(destination)).toBe(true)
    }
  })

  it("returns false for an unknown destination", () => {
    expect(isKnownDestination("Atlantis")).toBe(false)
  })

  it("returns false when no destination is given", () => {
    expect(isKnownDestination(undefined)).toBe(false)
  })
})
