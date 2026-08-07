import { useId, useState } from "react"
import { Check, Eye, EyeOff, X } from "lucide-react"
import { checkPassword } from "@/lib/password"

type Props = {
  value: string
  onChange: (value: string) => void
  label?: string
  /** Hide the rule checklist — used on sign-in, where the rules are noise. */
  showRequirements?: boolean
  autoComplete?: string
  required?: boolean
  id?: string
}

const STRENGTH_BAR = [
  "bg-transparent",
  "bg-destructive",
  "bg-score-warning",
  "bg-score-medium",
  "bg-score-strong",
] as const

/**
 * Password input with live policy feedback.
 *
 * The rules are shown as the user types rather than thrown back after a
 * failed submit — the point is that nobody should have to guess what the
 * server wants. Reveal toggle included deliberately: it lets people use a
 * longer password they can actually verify, which beats a shorter one typed
 * blind.
 */
function PasswordField({
  value,
  onChange,
  label = "Password",
  showRequirements = true,
  autoComplete = "new-password",
  required = true,
  id,
}: Props) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const listId = `${fieldId}-requirements`

  const [visible, setVisible] = useState(false)
  const [touched, setTouched] = useState(false)

  const check = checkPassword(value)
  const showList = showRequirements && (touched || value.length > 0)

  return (
    <div>
      <label htmlFor={fieldId} className="text-sm text-foreground/70">
        {label}
      </label>

      <div className="relative mt-2">
        <input
          id={fieldId}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => setTouched(true)}
          autoComplete={autoComplete}
          required={required}
          aria-describedby={showList ? listId : undefined}
          // Not aria-invalid until blurred: flagging an error on the very
          // first keystroke is hostile to screen-reader users.
          aria-invalid={touched && value.length > 0 && !check.valid}
          className="input-style pr-12"
        />

        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>

      {showRequirements && value.length > 0 && (
        <div className="mt-3">
          <div className="flex items-center justify-between gap-3">
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-border"
              role="presentation"
            >
              <div
                className={`h-full rounded-full transition-[width,background-color] duration-300 ${
                  STRENGTH_BAR[check.strength]
                }`}
                style={{ width: `${(check.strength / 4) * 100}%` }}
              />
            </div>

            <span className="shrink-0 text-xs font-medium text-muted-foreground">
              {check.strengthLabel}
            </span>
          </div>
        </div>
      )}

      {showList && (
        <ul id={listId} className="mt-3 space-y-1.5">
          {check.results.map((rule) => (
            <li
              key={rule.id}
              className={`flex items-center gap-2 text-xs ${
                rule.passed ? "text-score-strong" : "text-muted-foreground"
              }`}
            >
              {rule.passed ? (
                <Check className="size-3.5 shrink-0" aria-hidden />
              ) : (
                <X className="size-3.5 shrink-0 opacity-50" aria-hidden />
              )}
              <span>{rule.label}</span>
              <span className="sr-only">
                {rule.passed ? " — met" : " — not met yet"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default PasswordField
