import Hero from "@/components/visa/Hero"
import HowItWorks from "@/components/marketing/HowItWorks"
import DestinationExplorer from "@/components/marketing/DestinationExplorer"
import Features from "@/components/marketing/Features"
import Trust from "@/components/marketing/Trust"
import Pricing from "@/components/marketing/Pricing"
import Faq from "@/components/marketing/Faq"
import ClosingCta from "@/components/marketing/ClosingCta"
import { useDocumentMeta } from "@/lib/useDocumentMeta"

function Home() {
  useDocumentMeta({
    canonicalPath: "/",
  })

  return (
    <>
      <Hero />

      <HowItWorks />

      {/* Proof before pitch: the requirement data comes before the feature
          list, so a visitor sees Travora knows the subject before being
          asked to believe a claim about it. */}
      <DestinationExplorer />

      <Features />

      <Trust />

      <Pricing />

      <Faq />

      <ClosingCta />
    </>
  )
}

export default Home
