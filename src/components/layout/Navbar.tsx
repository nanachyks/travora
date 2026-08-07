import { Link, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"

function Navbar() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate("/")
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-card/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 sm:py-4">

        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-black text-primary-foreground">
            T
          </div>

          <span className="text-xl font-black tracking-tight text-foreground">
            Travora
          </span>
        </Link>


        <div className="hidden items-center gap-8 md:flex">
          <a
            href="#how-it-works"
            className="text-sm font-semibold text-foreground/70 hover:text-foreground"
          >
            How it works
          </a>

          <a
            href="#features"
            className="text-sm font-semibold text-foreground/70 hover:text-foreground"
          >
            Features
          </a>

          <a
            href="#pricing"
            className="text-sm font-semibold text-foreground/70 hover:text-foreground"
          >
            Pricing
          </a>
        </div>


        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          {user ? (
            <>
              <Button variant="ghost" onClick={() => navigate("/dashboard")}>
                Dashboard
              </Button>

              <Button variant="ghost" onClick={() => navigate("/settings")}>
                Settings
              </Button>

              <Button variant="ghost" onClick={handleSignOut}>
                Log out
              </Button>
            </>
          ) : (
            <Button variant="ghost" onClick={() => navigate("/login")}>
              Login
            </Button>
          )}

          <Button onClick={() => navigate("/check")}>
            Check Visa
          </Button>
        </div>

      </div>
    </nav>
  )
}

export default Navbar
