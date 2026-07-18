import { useMemo } from "react"
import { calculateVisaScore } from "@/lib/visaScore"
import type { VisaFormData } from "@/lib/types"

type Props = {
  formData: VisaFormData
}

function ProfileStrength({ formData }: Props) {
  const score = useMemo(() => calculateVisaScore(formData), [formData])

  const tierColor =
    score >= 80 ? "bg-[#2ead4b]" : score >= 50 ? "bg-[#ffd11a]" : "bg-destructive"

  return (
    <div className="rounded-3xl bg-secondary p-5">
      <h2 className="text-xl font-semibold">Profile Strength</h2>

      <div className="mt-4">
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Assessment readiness</span>
          <span>{score}%</span>
        </div>

        <div className="mt-2 h-3 overflow-hidden rounded-full bg-border">
          <div
            className={`h-full rounded-full transition-all ${tierColor}`}
            style={{
              width: `${score}%`,
            }}
          />
        </div>

        <p className="mt-4 text-sm text-muted-foreground">
          {score >= 80 && "Strong profile. Your application appears well prepared."}

          {score >= 50 && score < 80 && "Good foundation. Some areas can be improved."}

          {score < 50 && "Your profile needs strengthening before applying."}
        </p>
      </div>
    </div>
  )
}

export default ProfileStrength
