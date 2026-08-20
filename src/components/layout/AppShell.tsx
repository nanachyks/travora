import type { ReactNode } from "react"
import Navbar from "@/components/layout/Navbar"
import Footer from "@/components/layout/Footer"
import VisaAssistant from "@/components/visa/VisaAssistant"

function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-background text-foreground">
      <Navbar />

      <div className="flex-1">{children}</div>

      <Footer />

      {/* Mounted once here rather than per page, so it is reachable
          everywhere — including mid-application, which is exactly when
          questions come up. */}
      <VisaAssistant />
    </div>
  )
}

export default AppShell
