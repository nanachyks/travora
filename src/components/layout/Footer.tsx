import { Link } from "react-router-dom"

const PRODUCT_LINKS = [
  { to: "/check", label: "Readiness check" },
  { to: "/#requirements", label: "Visa requirements" },
  { to: "/#pricing", label: "Pricing" },
  { to: "/#faq", label: "FAQ" },
]

const COMPANY_LINKS = [
  { to: "/#how-it-works", label: "How it works" },
  { to: "/#features", label: "Features" },
  { to: "/#privacy", label: "Data handling" },
]

const LEGAL_LINKS = [
  { to: "/privacy", label: "Privacy Policy" },
  { to: "/terms", label: "Terms of Service" },
]

const LINK_CLASS =
  "inline-flex min-h-9 items-center text-background/70 transition-colors hover:text-primary"

function FooterColumn({
  title,
  links,
}: {
  title: string
  links: { to: string; label: string }[]
}) {
  return (
    <div>
      <h3 className="text-xs font-semibold tracking-[0.12em] text-background/50 uppercase">
        {title}
      </h3>

      <ul className="mt-4 space-y-3">
        {links.map((link) => (
          <li key={link.to}>
            {/* Hash targets use a plain anchor: react-router's Link does not
                scroll to a fragment, so "/#pricing" from another route would
                land at the top of the home page and appear broken. */}
            {link.to.includes("#") ? (
              <a href={link.to} className={LINK_CLASS}>
                {link.label}
              </a>
            ) : (
              <Link to={link.to} className={LINK_CLASS}>
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Footer() {
  return (
    <footer className="border-t border-white/10 bg-foreground px-6 py-14 text-sm text-background/70">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                T
              </div>
              <span className="text-lg font-bold tracking-tight text-background">
                Travora
              </span>
            </div>

            <p className="mt-4 max-w-xs leading-relaxed text-background/60">
              Visa readiness for travellers — see how complete your
              application is before you submit it.
            </p>
          </div>

          <FooterColumn title="Product" links={PRODUCT_LINKS} />
          <FooterColumn title="Learn" links={COMPANY_LINKS} />
          <FooterColumn title="Legal" links={LEGAL_LINKS} />
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-8 md:flex-row md:items-center md:justify-between">
          <p className="text-background/50">
            © {new Date().getFullYear()} Travora. All rights reserved.
          </p>

          <p className="max-w-xl text-xs leading-relaxed text-background/50">
            Travora measures application readiness, not approval likelihood,
            and does not provide legal or immigration advice. Always confirm
            requirements with the relevant embassy or consulate.
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
