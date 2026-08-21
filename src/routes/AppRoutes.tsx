import { Routes, Route } from "react-router-dom"

import Home from "@/pages/Home"
import VisaChecker from "@/pages/VisaChecker"
import VisaResult from "@/pages/VisaResult"
import DocumentReview from "@/pages/DocumentReview"
import DocumentResult from "@/pages/DocumentResult"
import Login from "@/pages/Login"
import Register from "@/pages/Register"
import ForgotPassword from "@/pages/ForgotPassword"
import ResetPassword from "@/pages/ResetPassword"
import Dashboard from "@/pages/Dashboard"
import ApplicantDashboard from "@/pages/ApplicantDashboard"
import Settings from "@/pages/Settings"
import PrivacyPolicy from "@/pages/PrivacyPolicy"
import Requirements, { RequirementsIndex } from "@/pages/Requirements"
import TermsOfService from "@/pages/TermsOfService"
import ProtectedRoute from "@/components/auth/ProtectedRoute"
import AppShell from "@/components/layout/AppShell"
import ScrollManager from "@/components/layout/ScrollManager"

function AppRoutes() {
  return (
    <>
      {/* Must sit inside the router — it reads the current location. The
          router itself lives in the entry, so prerendering can supply a
          static one. */}
      <ScrollManager />

      <AppShell>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/check" element={<VisaChecker />} />
          <Route path="/result" element={<VisaResult />} />
          <Route path="/documents" element={<DocumentReview />} />
          <Route path="/document-result" element={<DocumentResult />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/requirements" element={<RequirementsIndex />} />
          <Route
            path="/requirements/:destination/:visaType"
            element={<Requirements />}
          />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/application/:id"
            element={
              <ProtectedRoute>
                <ApplicantDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AppShell>
    </>
  )
}

export default AppRoutes
