import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowRight, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  askAssistant,
  VISA_TYPES,
  type ChatMessage,
} from "@/lib/assistant"
import {
  DESTINATIONS,
  type DestinationKey,
  type VisaTypeKey,
} from "@/lib/visaRequirements"

const STARTER_QUESTIONS = [
  "What documents do I need?",
  "How much money should I show?",
  "I'm self-employed — what proves my income?",
  "What counts as proof of ties to Ghana?",
]

/**
 * Pre-upload assistant.
 *
 * Destination and visa type are chosen with selects rather than inferred
 * from the conversation. That does three things: the answers are grounded
 * in exactly one requirement profile, the handoff into the readiness check
 * carries real values instead of a guess, and the model never has to parse
 * intent out of free text to decide which rules apply.
 */
function VisaAssistant() {
  const navigate = useNavigate()

  const [destination, setDestination] = useState<DestinationKey | "">("")
  const [visaType, setVisaType] = useState<VisaTypeKey | "">("")
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)

  const threadRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Keep the newest turn in view as the conversation grows.
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight })
  }, [messages, sending])

  async function send(text: string) {
    const trimmed = text.trim()
    if (!trimmed || sending) return

    setError(null)
    setInput("")

    const history = messages
    setMessages([...history, { role: "user", content: trimmed }])
    setSending(true)

    try {
      const result = await askAssistant({
        message: trimmed,
        history,
        destination: destination || undefined,
        visaType: visaType || undefined,
      })

      setMessages((current) => [
        ...current,
        { role: "assistant", content: result.reply },
      ])
      setRemaining(result.remaining)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.")
      // Drop the unanswered question so retrying doesn't duplicate it.
      setMessages(history)
      setInput(trimmed)
    } finally {
      setSending(false)
    }
  }

  return (
    <section
      id="assistant"
      className="scroll-mt-24 border-t border-border bg-background px-6 py-16 text-foreground sm:py-24"
    >
      <div className="mx-auto max-w-3xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Ask before you gather anything
          </h2>

          <p className="mt-3 text-muted-foreground">
            Answers come from the same requirement data Travora scores
            against — not from a general chatbot's memory.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="assistant-destination"
              className="text-sm font-medium text-muted-foreground"
            >
              Destination
            </label>
            <select
              id="assistant-destination"
              value={destination}
              onChange={(event) =>
                setDestination(event.target.value as DestinationKey | "")
              }
              className="input-style mt-2"
            >
              <option value="">Not sure yet</option>
              {DESTINATIONS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="assistant-visa-type"
              className="text-sm font-medium text-muted-foreground"
            >
              Visa type
            </label>
            <select
              id="assistant-visa-type"
              value={visaType}
              onChange={(event) =>
                setVisaType(event.target.value as VisaTypeKey | "")
              }
              className="input-style mt-2"
            >
              <option value="">Not sure yet</option>
              {VISA_TYPES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-border bg-card">
          <div
            ref={threadRef}
            className="max-h-[26rem] space-y-4 overflow-y-auto p-5"
            aria-live="polite"
            aria-atomic="false"
          >
            {messages.length === 0 && (
              <div>
                <p className="text-sm text-muted-foreground">
                  Ask anything about preparing your application. Travora
                  measures how complete an application is — it can't predict
                  whether an embassy will approve you, and won't pretend to.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {STARTER_QUESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => send(question)}
                      className="min-h-9 rounded-full border border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={
                  message.role === "user" ? "flex justify-end" : "flex justify-start"
                }
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-foreground"
                  }`}
                >
                  {message.content}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="skeleton h-9 w-40 rounded-2xl" aria-label="Thinking" />
              </div>
            )}
          </div>

          {error && (
            <p className="mx-5 mb-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </p>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault()
              send(input)
            }}
            className="flex items-center gap-2 border-t border-border p-3"
          >
            <label htmlFor="assistant-input" className="sr-only">
              Your question
            </label>
            <input
              id="assistant-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={1500}
              placeholder="Ask about documents, funds, or evidence..."
              className="input-style"
            />

            <Button type="submit" size="icon" disabled={sending || !input.trim()}>
              <Send className="size-4" />
              <span className="sr-only">Send</span>
            </Button>
          </form>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {remaining === null
              ? "Guidance only — always confirm with the relevant embassy."
              : `${remaining} assistant ${
                  remaining === 1 ? "message" : "messages"
                } left today. Guidance only — always confirm with the embassy.`}
          </p>

          <Button
            variant="outline"
            onClick={() =>
              navigate("/check", {
                // Whatever was chosen above carries into the form, so the
                // conversation ends in a started check rather than a
                // blank one.
                state: {
                  prefill: {
                    destination: destination || undefined,
                    visaType: visaType || undefined,
                  },
                },
              })
            }
          >
            Run my readiness check
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </section>
  )
}

export default VisaAssistant
