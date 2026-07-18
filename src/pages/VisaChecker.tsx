import VisaForm from "@/components/visa/VisaForm"

function VisaChecker() {
  return (
    <main className="min-h-screen overflow-hidden bg-background px-6 py-20 text-foreground">

      <div className="mx-auto mb-10 max-w-2xl text-center">

        <h1 className="text-4xl font-black">
          Check Your Visa Eligibility
        </h1>

        <p className="mt-4 text-muted-foreground">
          Answer a few questions and get an AI-powered assessment.
        </p>

      </div>

      <VisaForm />

    </main>
  )
}

export default VisaChecker