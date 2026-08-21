import { Analytics } from "@vercel/analytics/react"

import InstallPrompt from "@/components/pwa/InstallPrompt"

import AppRoutes from "@/routes/AppRoutes"
import { AuthProvider } from "@/context/AuthProvider"

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
      <InstallPrompt />
      <Analytics />
    </AuthProvider>
  )
}

export default App
