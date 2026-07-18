import { Link } from "react-router-dom"

function Footer() {
  return (
    <footer className="border-t border-white/10 bg-foreground px-6 py-10 text-sm text-background/70">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 md:flex-row">
        <p>© {new Date().getFullYear()} Travora. All rights reserved.</p>

        <div className="flex gap-6">
          <Link to="/privacy" className="hover:text-primary">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-primary">
            Terms of Service
          </Link>
        </div>
      </div>
    </footer>
  )
}

export default Footer
