import type { ReactNode } from "react"
import { Analytics } from "@vercel/analytics/react"

import InstallPrompt from "@/components/pwa/InstallPrompt"

import AppRoutes from "@/routes/AppRoutes"
import { AuthProvider } from "@/context/AuthProvider"

/**
 * The shared tree.
 *
 * The router is supplied by whichever entry renders this — BrowserRouter in
 * the browser, StaticRouter during prerendering — so both render exactly the
 * same components and cannot drift apart.
 */
function App({ router }: { router: (children: ReactNode) => ReactNode }) {
  return (
    <AuthProvider>
      {router(<AppRoutes />)}
      <InstallPrompt />
      <Analytics />
    </AuthProvider>
  )
}

export default App
