import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowRight, MessageCircle, Send, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/useAuth"
import { askAssistant, VISA_TYPES, type ChatMessage } from "@/lib/assistant"
import {
  DESTINATIONS,
  type DestinationKey,
  type VisaTypeKey,
} from "@/lib/visaRequirements"

const STARTER_QUESTIONS = [
  "What documents do I need?",
  "How much money should I show?",
  "What proves my income if I'm self-employed?",
  "What counts as proof of ties to Ghana?",
]

/**
 * Floating assistant, mounted once in AppShell so it follows the user
 * across every page rather than living on the home page only.
 *
 * Destination and visa type are chosen with selects rather than inferred
 * from the conversation. That grounds answers in exactly one requirement
 * profile, avoids the model parsing intent out of free text to decide which
 * rules apply, and gives the handoff real values to carry into the form.
 */
function VisaAssistant() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [open, setOpen] = useState(false)
  const [destination, setDestination] = useState<DestinationKey | "">("")
  const [visaType, setVisaType] = useState<VisaTypeKey | "">("")
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)

  const threadRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Keep the newest turn in view as the conversation grows.
  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight })
  }, [messages, sending])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  // Escape closes. The panel is deliberately non-modal — it sits alongside
  // the page rather than trapping focus, so someone can keep reading while
  // it is open.
  useEffect(() => {
    if (!open) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false)
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open])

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

      setMessages((current) => [...current, { role: "assistant", content: result.reply }])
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
    <>
      {/* Launcher */}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="visa-assistant-panel"
        aria-label={open ? "Close visa assistant" : "Open visa assistant"}
        className="fixed right-4 bottom-4 z-50 flex min-h-14 items-center gap-2.5 rounded-full bg-foreground px-5 text-background shadow-[0_12px_32px_-8px_rgba(14,15,12,0.45)] transition-transform active:translate-y-px sm:right-6 sm:bottom-6"
      >
        {open ? (
          <X className="size-5 shrink-0" aria-hidden />
        ) : (
          <MessageCircle className="size-5 shrink-0 text-primary" aria-hidden />
        )}
        <span className="text-sm font-semibold">
          {open ? "Close" : "Ask about your visa"}
        </span>
      </button>

      {open && (
        <div
          id="visa-assistant-panel"
          role="dialog"
          aria-label="Visa readiness assistant"
          // Near full-screen on phones, anchored panel on larger screens.
          className="fixed inset-x-3 top-20 bottom-24 z-50 flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_60px_-20px_rgba(14,15,12,0.4)] sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-24 sm:h-[34rem] sm:w-[26rem]"
        >
          <div className="border-b border-border px-4 py-3">
            <p className="font-semibold">Visa assistant</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Answers from Travora's requirement data. It can't predict
              approval and won't pretend to.
            </p>
          </div>

          {!user ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
              <p className="text-sm text-muted-foreground">
                Sign in to ask the assistant. Your questions stay tied to your
                account.
              </p>
              <Button onClick={() => navigate("/login")}>Sign in</Button>
            </div>
          ) : (
            <>
              {/* Grounding controls */}
              <div className="grid grid-cols-2 gap-2 border-b border-border px-4 py-3">
                <div>
                  <label htmlFor="assistant-destination" className="sr-only">
                    Destination
                  </label>
                  <select
                    id="assistant-destination"
                    value={destination}
                    onChange={(event) =>
                      setDestination(event.target.value as DestinationKey | "")
                    }
                    className="input-style text-sm"
                  >
                    <option value="">Destination</option>
                    {DESTINATIONS.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="assistant-visa-type" className="sr-only">
                    Visa type
                  </label>
                  <select
                    id="assistant-visa-type"
                    value={visaType}
                    onChange={(event) =>
                      setVisaType(event.target.value as VisaTypeKey | "")
                    }
                    className="input-style text-sm"
                  >
                    <option value="">Visa type</option>
                    {VISA_TYPES.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                ref={threadRef}
                className="flex-1 space-y-3 overflow-y-auto p-4"
                aria-live="polite"
              >
                {messages.length === 0 && (
                  <div className="flex flex-wrap gap-2">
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
                )}

                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={
                      message.role === "user" ? "flex justify-end" : "flex justify-start"
                    }
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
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
                    {/* Shaped like an assistant message, so the reply appears
                        to arrive in place rather than replacing a grey bar. */}
                    <div
                      role="status"
                      aria-label="Travora is typing"
                      className="flex items-center gap-1.5 rounded-2xl bg-secondary px-4 py-3.5"
                    >
                      <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
                      <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
                      <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
                    </div>
                  </div>
                )}

                {messages.length > 0 && !sending && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false)
                      navigate("/check", {
                        // Whatever was chosen above carries into the form, so
                        // the conversation ends in a started check.
                        state: {
                          prefill: {
                            destination: destination || undefined,
                            visaType: visaType || undefined,
                          },
                        },
                      })
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-foreground underline-offset-4 hover:underline"
                  >
                    Run my readiness check
                    <ArrowRight className="size-3.5" aria-hidden />
                  </button>
                )}
              </div>

              {error && (
                <p className="mx-4 mb-2 rounded-xl bg-destructive/10 p-2.5 text-xs text-destructive">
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
                  ref={inputRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  maxLength={1500}
                  placeholder="Ask about documents or funds..."
                  className="input-style text-sm"
                />

                <Button type="submit" size="icon" disabled={sending || !input.trim()}>
                  <Send className="size-4" />
                  <span className="sr-only">Send</span>
                </Button>
              </form>

              {remaining !== null && (
                <p className="px-4 pb-3 text-xs text-muted-foreground">
                  {remaining} {remaining === 1 ? "message" : "messages"} left today
                </p>
              )}
            </>
          )}
        </div>
      )}
    </>
  )
}

export default VisaAssistant
