import { useMemo } from "react"
import { calculateVisaScore, scoreTier } from "@/lib/visaScore"
import type { VisaFormData } from "@/lib/types"

type Props = {
  formData: VisaFormData
}

const TIER_BAR: Record<ReturnType<typeof scoreTier>, string> = {
  strong: "bg-score-strong",
  medium: "bg-score-warning",
  weak: "bg-destructive",
}

function ProfileStrength({ formData }: Props) {
  const score = useMemo(() => calculateVisaScore(formData), [formData])
  const tier = scoreTier(score)

  const message =
    tier === "strong"
      ? "Strong profile. Your application appears well prepared."
      : tier === "medium"
        ? "Good foundation. Some areas can be improved."
        : "Your profile needs strengthening before applying."

  return (
    <div className="rounded-2xl bg-secondary p-5">
      <h2 className="text-xl font-semibold">Profile Strength</h2>

      <div className="mt-4">
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Assessment readiness</span>
          <span className="numeric font-medium text-foreground">{score}%</span>
        </div>

        <div className="mt-2 h-3 overflow-hidden rounded-full bg-border">
          <div
            className={`h-full rounded-full transition-[width] duration-700 ease-out ${TIER_BAR[tier]}`}
            style={{
              width: `${score}%`,
            }}
          />
        </div>

        <p className="mt-4 text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  )
}

export default ProfileStrength