import { Link } from "react-router-dom"

function PrivacyPolicy() {
  return (
    <main className="min-h-screen bg-black px-6 py-20 text-white">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl font-bold">Privacy Policy</h1>
        <p className="mt-2 text-sm text-white/50">Last updated: {new Date().toLocaleDateString()}</p>

        <p className="mt-6 rounded-xl border border-yellow-500/30 bg-yellow-500/5 p-4 text-sm text-yellow-200">
          This policy is a starting point describing what Travora actually collects and does
          today. It is not legal advice — have it reviewed by a lawyer before relying on it for
          a live product handling passports and financial documents.
        </p>

        <Section title="What we collect">
          <p>Travora collects the following categories of information:</p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-white/70">
            <li>
              <strong>Account information:</strong> your email address, password (stored securely
              by Supabase Auth, never in plain text), and full name.
            </li>
            <li>
              <strong>Application details:</strong> destination country, visa type, employment
              status, income and available funds, travel history, and visa refusal history.
            </li>
            <li>
              <strong>Uploaded documents:</strong> passports, bank statements, employment
              letters, and similar evidence you upload for AI analysis. Text is extracted from
              these documents (OCR) and sent to our AI provider for analysis.
            </li>
            <li>
              <strong>Usage data:</strong> timestamps of when you run an AI analysis, used only
              to enforce a daily usage limit and prevent abuse.
            </li>
          </ul>
        </Section>

        <Section title="How we use your information">
          <ul className="list-disc space-y-2 pl-5 text-white/70">
            <li>To calculate your visa readiness score and generate recommendations.</li>
            <li>To let you save and revisit past applications from your dashboard.</li>
            <li>To enforce fair usage limits on AI analysis.</li>
            <li>To maintain and improve Travora's reliability and security.</li>
          </ul>
          <p className="mt-3 text-white/70">
            We do not sell your information, and we do not use your documents to train AI
            models.
          </p>
        </Section>

        <Section title="Third parties">
          <p className="text-white/70">
            Extracted document text and application details are sent to OpenRouter (and the
            underlying AI model provider it routes to) solely to generate your readiness
            analysis. Account data and application records are stored with Supabase, our
            database and authentication provider.
          </p>
        </Section>

        <Section title="Data retention & deletion">
          <p className="text-white/70">
            Your data is retained for as long as your account exists. You can permanently delete
            your account and all associated applications, documents, and scores at any time from{" "}
            <Link to="/settings" className="text-blue-400 hover:underline">
              Settings
            </Link>
            . Deletion is immediate and cannot be undone.
          </p>
        </Section>

        <Section title="Security">
          <p className="text-white/70">
            Application data is stored with row-level security so only you can access your own
            records. AI provider credentials are never exposed to your browser — all AI calls
            run through a server-side function.
          </p>
        </Section>

        <Section title="Contact">
          <p className="text-white/70">
            Questions about this policy or your data can be sent to the Travora team through the
            contact details provided on our website.
          </p>
        </Section>
      </div>
    </main>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

export default PrivacyPolicy
