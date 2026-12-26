
import { useNavigate } from "react-router-dom";

const plans = [
  {
    id: "free",
    name: "Free",
    price: 0,
    prompts: 10,
    description: "Get started with AI",
  },
  {
    id: "starter",
    name: "Starter",
    price: 500,
    prompts: 500,
    description: "For everyday questions",
  },
  {
    id: "plus",
    name: "Plus",
    price: 600,
    prompts: 1000,
    description: "For regular AI users",
    popular: true,
  },
  {
    id: "pro",
    name: "Pro",
    price: 900,
    prompts: 2000,
    description: "For power users",
  },
];

function Subscription() {
  const navigate = useNavigate();

  
const handleSelectPlan = async (plan) => {
  if (plan.id === "free") {
    navigate("/dashboard");
    return;
  }

  try {
    const response = await fetch(
      "https://chat-bot-ttan.onrender.com/api/payment/create-order",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          planId: plan.id,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Unable to initiate payment.");
      return;
    }

    console.log("Payment initiated:", data);
     // Redirect to Easebuzz sandbox checkout
   const paymentURL = `https://testpay.easebuzz.in/pay/${data.accessKey}`;
   window.location.href = paymentURL;
  } catch (error) {
    console.error("Payment error:", error);
    alert("Unable to connect to the payment server.");
  }
};


  return (
    <div className="min-h-dvh bg-[#080b19] px-5 py-6 text-white">
      <div className="mx-auto max-w-7xl">
        <button
          onClick={() => navigate("/dashboard")}
          className="mb-5 text-sm text-slate-400 hover:text-white"
        >
          ← Back to Chatbot
        </button>

        <div className="mb-8 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-indigo-400">
            Upgrade your experience
          </p>

          <h1 className="text-3xl font-bold sm:text-4xl">
            Choose your plan
          </h1>

          <p className="mt-3 text-sm text-slate-400">
            More prompts. More possibilities.
          </p>
        </div>

        {/* Side-by-side pricing cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative flex flex-col rounded-2xl border p-5 transition duration-300 hover:-translate-y-1 ${
                plan.popular
                  ? "border-indigo-500 bg-indigo-500/10 shadow-lg shadow-indigo-950/30"
                  : "border-slate-800 bg-slate-900/60 hover:border-indigo-500/60"
              }`}
            >
              {plan.popular && (
                <span className="mb-3 self-start rounded-full bg-indigo-600 px-3 py-1 text-[10px] font-bold tracking-wider">
                  MOST POPULAR
                </span>
              )}

              <h2 className="text-lg font-semibold">{plan.name}</h2>

              <p className="mt-1 text-xs text-slate-400">
                {plan.description}
              </p>

              <div className="mt-5 flex items-baseline gap-1">
                <span className="text-3xl font-bold">₹{plan.price}</span>
                {plan.price > 0 && (
                  <span className="text-xs text-slate-400">/ year</span>
                )}
              </div>

              <div className="my-5 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-2xl font-bold text-indigo-300">
                  {plan.prompts.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  AI prompts
                </p>
              </div>

              <ul className="mb-6 flex-1 space-y-3 text-sm text-slate-300">
                <li>✓ {plan.prompts.toLocaleString("en-IN")} AI prompts</li>
                {plan.price > 0 && <li>✓ One-year validity</li>}
                <li>✓ AI chatbot access</li>
                {plan.price === 0 && <li>✓ No payment required</li>}
              </ul>

              <button
                onClick={() => handleSelectPlan(plan)}
                className={`w-full rounded-xl px-3 py-3 text-sm font-semibold transition ${
                  plan.popular
                    ? "bg-indigo-600 hover:bg-indigo-500"
                    : "border border-slate-700 bg-slate-800 hover:border-indigo-500 hover:bg-indigo-600"
                }`}
              >
                {plan.id === "free" ? "Continue Free" : "Choose Plan"}
              </button>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Paid plans are valid for one year. Payments are not enabled yet.
        </p>
      </div>
    </div>
  );
}

export default Subscription;
