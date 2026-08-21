import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/useAuth"

// Absolute ("/#pricing"), not bare ("#pricing"). A bare fragment resolves
// against the current route, so from /settings it became /settings#pricing
// — a URL that matches nothing and scrolls nowhere. The navbar renders on
// every page, so every one of these was dead outside the home page.
const SECTION_LINKS = [
  { to: "/#how-it-works", label: "How it works" },
  // A real page now, not a section anchor — this is where people look
  // for it, and the anchor sent them to a teaser instead.
  { to: "/requirements", label: "Requirements" },
  { to: "/#pricing", label: "Pricing" },
  { to: "/#faq", label: "FAQ" },
]

/**
 * The previous nav rendered up to five buttons that wrapped into a cramped
 * stack on mobile. Below 768px everything now collapses into a single menu.
 * See DESIGN.md §7.
 */
function Navbar() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  // Close the menu whenever the route changes — including on browser back,
  // which no click handler would catch. Adjusting state during render is
  // React's documented pattern here and avoids an effect cascade.
  const [lastPath, setLastPath] = useState(location.pathname)
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname)
    setOpen(false)
  }

  async function handleSignOut() {
    setOpen(false)
    await signOut()
    navigate("/")
  }

  function go(path: string) {
    setOpen(false)
    navigate(path)
  }

  return (
    <nav className="fixed top-0 right-0 left-0 z-50 border-b border-border bg-card/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">

        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            T
          </div>

          <span className="text-lg font-bold tracking-tight text-foreground">
            Travora
          </span>
        </Link>

        {/* Desktop */}
        <div className="hidden items-center gap-8 md:flex">
          {SECTION_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => go("/dashboard")}>
                Dashboard
              </Button>
              <Button variant="ghost" size="sm" onClick={() => go("/settings")}>
                Settings
              </Button>
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                Log out
              </Button>
            </>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => go("/login")}>
              Login
            </Button>
          )}

          <Button size="sm" onClick={() => go("/check")}>
            Check visa
          </Button>
        </div>

        {/* Mobile trigger */}
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className="flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary md:hidden"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>

      </div>

      {/* Mobile panel */}
      {open && (
        <div
          id="mobile-menu"
          className="border-t border-border bg-card px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {SECTION_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
            {user ? (
              <>
                <Button variant="outline" onClick={() => go("/dashboard")}>
                  Dashboard
                </Button>
                <Button variant="outline" onClick={() => go("/settings")}>
                  Settings
                </Button>
                <Button variant="ghost" onClick={handleSignOut}>
                  Log out
                </Button>
              </>
            ) : (
              <Button variant="outline" onClick={() => go("/login")}>
                Login
              </Button>
            )}

            <Button onClick={() => go("/check")}>Check visa</Button>
          </div>
        </div>
      )}
    </nav>
  )
}

export default Navbar
