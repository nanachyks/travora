import { Button } from "@/components/ui/button"
import { useState } from "react"
import ProfileStrength from "@/components/visa/ProfileStrength"
import { useNavigate } from "react-router-dom"
import { calculateVisaScore } from "@/lib/visaScore"
import { SUPPORTED_CURRENCIES } from "@/lib/currency"
import type { VisaFormData } from "@/lib/types"

function VisaForm() {

  const navigate = useNavigate()
  const [formData, setFormData] = useState<VisaFormData>({
    nationality: "Ghana",
    destination: "United Kingdom",
    visaType: "Visitor Visa",
    purpose: "Tourism",
    duration: "2 weeks - 1 month",

    employment: "Employed",
    occupation: "Private employee",

    currency: "GHS",
    monthlyIncome: 6000,
    availableFunds: 10000,

    savings: "Yes",

    travelHistory: "Yes",
    visaRefusal: "No",

    ties: [],
    documents: []
  })


  function handleChange(
    e: React.ChangeEvent<HTMLSelectElement>
  ) {

    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    } as VisaFormData)

  }


  function handleNumberChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {

    setFormData({
      ...formData,
      [e.target.name]: Number(e.target.value),
    } as VisaFormData)

  }


  function handleSubmit(e: React.FormEvent) {
  e.preventDefault()

  const score = calculateVisaScore(formData)

  navigate("/result", {
    state: {
      formData,
      score
    }
  })
}

  return (

    <form
      onSubmit={handleSubmit}
      className="
      mx-auto
      max-w-6xl
      rounded-2xl
      border
      border-white/10
      bg-white/5
      p-6
      backdrop-blur-xl
      "
    >


      <div className="grid gap-6 lg:grid-cols-2">



        {/* Travel Information */}

        <section className="rounded-xl border border-white/10 bg-black/20 p-5">

          <h2 className="text-xl font-semibold">
            ✈️ Travel Information
          </h2>

          <p className="mt-1 text-sm text-white/50">
            Tell us about your planned journey.
          </p>


          <div className="mt-5 space-y-5">


            <div>
              <label>
                Where are you planning to travel?
              </label>

              <select
                name="destination"
                value={formData.destination}
                onChange={handleChange}
                className="input-style mt-2"
              >
                <option>United Kingdom</option>
                <option>United States</option>
                <option>Canada</option>
                <option>Schengen Europe</option>
                <option>United Arab Emirates</option>
              </select>
            </div>



            <div>
              <label>
                What type of visa are you applying for?
              </label>

              <select
                name="visaType"
                value={formData.visaType}
                onChange={handleChange}
                className="input-style mt-2"
              >
                <option>Visitor Visa</option>
                <option>Student Visa</option>
                <option>Business Visa</option>
                <option>Work Visa</option>
              </select>
            </div>



            <div>
              <label>
                What is the purpose of your trip?
              </label>

              <select
                name="purpose"
                value={formData.purpose}
                onChange={handleChange}
                className="input-style mt-2"
              >
                <option>Tourism</option>
                <option>Business</option>
                <option>Study</option>
                <option>Work</option>
                <option>Family Visit</option>
              </select>
            </div>



            <div>
              <label>
                How long do you plan to stay?
              </label>

              <select
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                className="input-style mt-2"
              >
                <option>Less than 2 weeks</option>
                <option>2 weeks - 1 month</option>
                <option>1 - 3 months</option>
                <option>More than 3 months</option>
              </select>
            </div>


          </div>


        </section>





        {/* Employment */}

        <section className="rounded-xl border border-white/10 bg-black/20 p-5">


          <h2 className="text-xl font-semibold">
            💼 Employment & Income
          </h2>

          <p className="mt-1 text-sm text-white/50">
            Your financial stability helps determine application strength.
          </p>



          <div className="mt-5 space-y-5">


            <div>

              <label>
                What is your current employment status?
              </label>

              <select
                name="employment"
                value={formData.employment}
                onChange={handleChange}
                className="input-style mt-2"
              >
                <option>Employed</option>
                <option>Self-employed</option>
                <option>Student</option>
                <option>Retired</option>
                <option>Unemployed</option>
              </select>

            </div>



            <div>

              <label>
                What type of work do you do?
              </label>

              <select
                name="occupation"
                value={formData.occupation}
                onChange={handleChange}
                className="input-style mt-2"
              >
                <option>Private employee</option>
                <option>Government employee</option>
                <option>Business owner</option>
                <option>Freelancer</option>
                <option>Student</option>
                <option>Retired</option>
                <option>Not applicable</option>
              </select>

            </div>




            <div>

              <label>
                What currency do you report income/funds in?
              </label>

              <select
                name="currency"
                value={formData.currency}
                onChange={handleChange}
                className="input-style mt-2"
              >
                {SUPPORTED_CURRENCIES.map((code) => (
                  <option key={code}>{code}</option>
                ))}
              </select>

            </div>



            <div>

              <label>
                What is your approximate monthly income?
              </label>

              <input
                type="number"
                min={0}
                name="monthlyIncome"
                value={formData.monthlyIncome}
                onChange={handleNumberChange}
                className="input-style mt-2"
              />

            </div>


          </div>


        </section>





        {/* Financial */}

        <section className="rounded-xl border border-white/10 bg-black/20 p-5">

          <h2 className="text-xl font-semibold">
            💰 Financial Strength
          </h2>

          <p className="mt-1 text-sm text-white/50">
            Immigration officers review your ability to support your trip.
          </p>


          <div className="mt-5 space-y-5">


            <div>

              <label>
                Do you have savings available for this trip?
              </label>

              <select
                name="savings"
                value={formData.savings}
                onChange={handleChange}
                className="input-style mt-2"
              >
                <option>Yes</option>
                <option>No</option>
              </select>

            </div>



            <div>

              <label>
                How much money is available for this trip? ({formData.currency})
              </label>

              <input
                type="number"
                min={0}
                name="availableFunds"
                value={formData.availableFunds}
                onChange={handleNumberChange}
                className="input-style mt-2"
              />

            </div>


          </div>


        </section>





        {/* Travel History */}

        <section className="rounded-xl border border-white/10 bg-black/20 p-5">


          <h2 className="text-xl font-semibold">
            🌍 Travel History
          </h2>


          <p className="mt-1 text-sm text-white/50">
            Previous travel experience can strengthen your profile.
          </p>



          <div className="mt-5 space-y-5">


            <div>

              <label>
                Have you travelled internationally before?
              </label>

              <select
                name="travelHistory"
                value={formData.travelHistory}
                onChange={handleChange}
                className="input-style mt-2"
              >
                <option>Yes</option>
                <option>No</option>
              </select>

            </div>



            <div>

              <label>
                Have you previously had a visa refusal?
              </label>

              <select
                name="visaRefusal"
                value={formData.visaRefusal}
                onChange={handleChange}
                className="input-style mt-2"
              >
                <option>No</option>
                <option>Yes</option>
              </select>

            </div>


          </div>


        </section>



        <div className="lg:col-span-2">

          <ProfileStrength
            formData={formData}
          />

        </div>


      </div>



   <div className="mt-6 flex justify-center">

  <Button
    type="submit"
    size="lg"
    className="
      cursor-pointer
      bg-blue-500
      px-8
      text-black
      font-semibold
      transition-transform
      duration-200
      hover:scale-105
      hover:bg-blue-400
    "
  >
    Analyze My Visa Chances
  </Button>

</div>


    </form>

  )

}


export default VisaForm
