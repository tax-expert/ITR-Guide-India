import { useState } from "react";
import { cn } from "../lib/utils";

type AgeGroup = "below60" | "60to80" | "above80";
type IncomeSource =
  | "salary"
  | "business"
  | "capitalGains"
  | "foreignIncome"
  | "other";

interface FormState {
  step: number;
  ageGroup: AgeGroup | null;
  taxRegime: "old" | "new" | null;
  annualIncome: number | null;
  incomeSources: IncomeSource[];
  hasHighValueTxn: boolean | null;
  hasForeignAssets: boolean | null;
  hasCarryForwardLoss: boolean | null;
  wantsTdsRefund: boolean | null;
}

interface ResultFlag {
  triggered: boolean;
  reason: string;
  detail: string;
}

const EXEMPTION_LIMITS: Record<AgeGroup, Record<"old" | "new", number>> = {
  below60: { old: 250000, new: 300000 },
  "60to80": { old: 300000, new: 300000 },
  above80: { old: 500000, new: 300000 },
};

function formatINR(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)} crore`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)} lakh`;
  return `₹${amount.toLocaleString("en-IN")}`;
}

function computeResult(form: FormState): {
  mustFile: boolean;
  flags: ResultFlag[];
} {
  const flags: ResultFlag[] = [];

  if (
    form.ageGroup &&
    form.taxRegime &&
    form.annualIncome !== null
  ) {
    const limit = EXEMPTION_LIMITS[form.ageGroup][form.taxRegime];
    flags.push({
      triggered: form.annualIncome > limit,
      reason: "Income exceeds basic exemption limit",
      detail: `Your income of ${formatINR(form.annualIncome)} exceeds the exemption limit of ${formatINR(limit)} for your age group under the ${form.taxRegime === "old" ? "Old" : "New"} Tax Regime.`,
    });
  }

  if (form.incomeSources.includes("business")) {
    flags.push({
      triggered: true,
      reason: "Business or professional income",
      detail:
        "Any person with business/professional income must file ITR regardless of total income.",
    });
  }

  if (form.incomeSources.includes("foreignIncome")) {
    flags.push({
      triggered: true,
      reason: "Foreign source income",
      detail:
        "Income from foreign sources requires mandatory ITR filing under FEMA regulations.",
    });
  }

  if (form.hasForeignAssets) {
    flags.push({
      triggered: true,
      reason: "Foreign assets or financial interest",
      detail:
        "Resident individuals with foreign assets (bank accounts, investments, property) must file ITR to comply with FEMA and Black Money Act.",
    });
  }

  if (form.hasHighValueTxn) {
    flags.push({
      triggered: true,
      reason: "High-value transactions detected",
      detail:
        "High-value transactions (e.g., cash deposits > ₹1 crore, credit card spend > ₹1 lakh, or purchase of property/shares above threshold) mandate ITR filing.",
    });
  }

  if (form.hasCarryForwardLoss) {
    flags.push({
      triggered: true,
      reason: "Carry-forward of losses",
      detail:
        "To carry forward capital losses, business losses, or house property losses to subsequent years, ITR must be filed on time.",
    });
  }

  if (form.wantsTdsRefund) {
    flags.push({
      triggered: true,
      reason: "TDS/TCS refund claim",
      detail:
        "If TDS or TCS has been deducted from your income and you wish to claim a refund, filing ITR is mandatory.",
    });
  }

  const mustFile = flags.some((f) => f.triggered);
  return { mustFile, flags };
}

const STEPS = [
  { id: 1, label: "Age Group" },
  { id: 2, label: "Tax Regime" },
  { id: 3, label: "Annual Income" },
  { id: 4, label: "Income Sources" },
  { id: 5, label: "Transactions" },
  { id: 6, label: "Results" },
];

const HIGH_VALUE_EXAMPLES = [
  "Cash deposits of ₹1 crore or more in a savings account in a year",
  "Credit card payments of ₹1 lakh or more (cash mode) or ₹10 lakh+ overall",
  "Purchase of immovable property worth ₹30 lakh or more",
  "Sale/purchase of shares or mutual funds worth ₹10 lakh or more",
  "Foreign remittances (under LRS) of ₹7 lakh or more",
];

export default function Index() {
  const [form, setForm] = useState<FormState>({
    step: 1,
    ageGroup: null,
    taxRegime: null,
    annualIncome: null,
    incomeSources: [],
    hasHighValueTxn: null,
    hasForeignAssets: null,
    hasCarryForwardLoss: null,
    wantsTdsRefund: null,
  });
  const [incomeInput, setIncomeInput] = useState("");
  const [showChecker, setShowChecker] = useState(false);
  const [showHighValueInfo, setShowHighValueInfo] = useState(false);

  const goToStep = (step: number) =>
    setForm((prev) => ({ ...prev, step }));

  const toggleIncomeSource = (source: IncomeSource) => {
    setForm((prev) => ({
      ...prev,
      incomeSources: prev.incomeSources.includes(source)
        ? prev.incomeSources.filter((s) => s !== source)
        : [...prev.incomeSources, source],
    }));
  };

  const handleIncomeSubmit = () => {
    const value = parseFloat(incomeInput.replace(/,/g, ""));
    if (!isNaN(value) && value >= 0) {
      setForm((prev) => ({ ...prev, annualIncome: value }));
      goToStep(4);
    }
  };

  const resetChecker = () => {
    setForm({
      step: 1,
      ageGroup: null,
      taxRegime: null,
      annualIncome: null,
      incomeSources: [],
      hasHighValueTxn: null,
      hasForeignAssets: null,
      hasCarryForwardLoss: null,
      wantsTdsRefund: null,
    });
    setIncomeInput("");
  };

  const result =
    form.step === 6 ? computeResult(form) : null;
  const triggeredFlags = result?.flags.filter((f) => f.triggered) ?? [];
  const progress = ((form.step - 1) / (STEPS.length - 1)) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <header className="bg-white border-b border-border shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-lg">
            IT
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground leading-tight">
              ITR Guide India
            </h1>
            <p className="text-xs text-muted-foreground">
              Assessment Year 2026-27
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-10">
        {/* Hero */}
        <section className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 text-sm font-medium px-3 py-1 rounded-full">
            AY 2026-27 Filing Season
          </div>
          <h2 className="text-4xl font-bold text-foreground">
            Do You Need to File ITR?
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Understand when filing an Income Tax Return is mandatory in India.
            Use our interactive checker for a personalised assessment.
          </p>
          {!showChecker && (
            <button
              onClick={() => setShowChecker(true)}
              className="inline-block mt-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
            >
              Check My Eligibility
            </button>
          )}
        </section>

        {/* Interactive Checker */}
        {showChecker && (
          <section className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
            {/* Progress bar */}
            <div className="h-1.5 bg-muted">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Step labels */}
            <div className="flex border-b border-border overflow-x-auto">
              {STEPS.map((s) => (
                <div
                  key={s.id}
                  className={cn(
                    "flex-1 text-center py-3 text-xs font-medium whitespace-nowrap px-2",
                    form.step === s.id
                      ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                      : s.id < form.step
                      ? "text-green-600"
                      : "text-muted-foreground"
                  )}
                >
                  {s.id < form.step ? "✓ " : ""}
                  {s.label}
                </div>
              ))}
            </div>

            <div className="p-6 md:p-8">
              {/* Step 1: Age group */}
              {form.step === 1 && (
                <div className="space-y-5">
                  <h3 className="text-xl font-semibold">
                    What is your age group?
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    Your age determines the basic income exemption limit.
                  </p>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {(
                      [
                        { value: "below60", label: "Below 60 years" },
                        { value: "60to80", label: "60 – 80 years (Senior Citizen)" },
                        { value: "above80", label: "Above 80 years (Super Senior)" },
                      ] as { value: AgeGroup; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            ageGroup: opt.value,
                          }));
                          goToStep(2);
                        }}
                        className={cn(
                          "border rounded-xl p-4 text-left transition-all hover:border-blue-400 hover:bg-blue-50",
                          form.ageGroup === opt.value
                            ? "border-blue-600 bg-blue-50"
                            : "border-border"
                        )}
                      >
                        <span className="font-medium text-sm">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 2: Tax regime */}
              {form.step === 2 && (
                <div className="space-y-5">
                  <h3 className="text-xl font-semibold">
                    Which tax regime do you follow?
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    The New Tax Regime (default from FY 2023-24) has a ₹3 lakh
                    exemption limit for all age groups.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {(
                      [
                        {
                          value: "new",
                          label: "New Tax Regime",
                          desc: "Default regime. Lower rates, fewer deductions.",
                        },
                        {
                          value: "old",
                          label: "Old Tax Regime",
                          desc: "Opt-in required. Higher exemptions for senior citizens.",
                        },
                      ] as { value: "old" | "new"; label: string; desc: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            taxRegime: opt.value,
                          }));
                          goToStep(3);
                        }}
                        className={cn(
                          "border rounded-xl p-4 text-left transition-all hover:border-blue-400 hover:bg-blue-50",
                          form.taxRegime === opt.value
                            ? "border-blue-600 bg-blue-50"
                            : "border-border"
                        )}
                      >
                        <p className="font-semibold">{opt.label}</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {opt.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => goToStep(1)}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    ← Back
                  </button>
                </div>
              )}

              {/* Step 3: Annual income */}
              {form.step === 3 && (
                <div className="space-y-5">
                  <h3 className="text-xl font-semibold">
                    What is your gross annual income?
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    Include all income before any deductions (salary, rent,
                    interest, etc.). Enter in rupees.
                  </p>
                  {form.ageGroup && form.taxRegime && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
                      Basic exemption limit for you:{" "}
                      <strong>
                        {formatINR(
                          EXEMPTION_LIMITS[form.ageGroup][form.taxRegime]
                        )}
                      </strong>
                    </div>
                  )}
                  <div className="flex gap-3">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        value={incomeInput}
                        onChange={(e) => setIncomeInput(e.target.value)}
                        onKeyDown={(e) =>
                          e.key === "Enter" && handleIncomeSubmit()
                        }
                        placeholder="e.g. 800000"
                        className="w-full border border-border rounded-lg pl-8 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <button
                      onClick={handleIncomeSubmit}
                      disabled={!incomeInput}
                      className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold px-5 py-3 rounded-lg transition-colors"
                    >
                      Next
                    </button>
                  </div>
                  <button
                    onClick={() => goToStep(2)}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    ← Back
                  </button>
                </div>
              )}

              {/* Step 4: Income sources */}
              {form.step === 4 && (
                <div className="space-y-5">
                  <h3 className="text-xl font-semibold">
                    What are your income sources?
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    Select all that apply. Certain income sources mandate filing
                    irrespective of total income.
                  </p>
                  <div className="space-y-2">
                    {(
                      [
                        { value: "salary", label: "Salary / Pension" },
                        {
                          value: "business",
                          label: "Business or Professional Income",
                        },
                        { value: "capitalGains", label: "Capital Gains" },
                        {
                          value: "foreignIncome",
                          label: "Foreign Source Income",
                        },
                        {
                          value: "other",
                          label: "House Property / Other Sources",
                        },
                      ] as { value: IncomeSource; label: string }[]
                    ).map((src) => (
                      <label
                        key={src.value}
                        className={cn(
                          "flex items-center gap-3 border rounded-lg p-3 cursor-pointer transition-all hover:border-blue-400",
                          form.incomeSources.includes(src.value)
                            ? "border-blue-600 bg-blue-50"
                            : "border-border"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={form.incomeSources.includes(src.value)}
                          onChange={() => toggleIncomeSource(src.value)}
                          className="w-4 h-4 accent-blue-600"
                        />
                        <span className="font-medium text-sm">{src.label}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => goToStep(3)}
                      className="text-sm text-muted-foreground hover:text-foreground"
                    >
                      ← Back
                    </button>
                    <button
                      onClick={() => goToStep(5)}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2 rounded-lg transition-colors"
                    >
                      Next →
                    </button>
                  </div>
                </div>
              )}

              {/* Step 5: Other criteria */}
              {form.step === 5 && (
                <div className="space-y-6">
                  <h3 className="text-xl font-semibold">
                    A few more questions
                  </h3>

                  {(
                    [
                      {
                        key: "hasHighValueTxn" as const,
                        label: "Did you make any high-value transactions?",
                        hint: (
                          <button
                            className="text-xs text-blue-600 underline"
                            onClick={() =>
                              setShowHighValueInfo((v) => !v)
                            }
                          >
                            {showHighValueInfo ? "Hide examples" : "See examples"}
                          </button>
                        ),
                        extra: showHighValueInfo && (
                          <ul className="mt-2 text-xs text-muted-foreground space-y-1 list-disc list-inside">
                            {HIGH_VALUE_EXAMPLES.map((ex) => (
                              <li key={ex}>{ex}</li>
                            ))}
                          </ul>
                        ),
                      },
                      {
                        key: "hasForeignAssets" as const,
                        label:
                          "Do you hold any foreign assets or have a foreign bank account?",
                        hint: null,
                        extra: null,
                      },
                      {
                        key: "hasCarryForwardLoss" as const,
                        label:
                          "Do you want to carry forward any losses to next year?",
                        hint: null,
                        extra: null,
                      },
                      {
                        key: "wantsTdsRefund" as const,
                        label:
                          "Has TDS/TCS been deducted and you want a refund?",
                        hint: null,
                        extra: null,
                      },
                    ]
                  ).map((q) => (
                    <div key={q.key} className="space-y-2">
                      <p className="font-medium text-sm">
                        {q.label}
                        {q.hint && <span className="ml-2">{q.hint}</span>}
                      </p>
                      {q.extra}
                      <div className="flex gap-3">
                        <button
                          onClick={() =>
                            setForm((prev) => ({ ...prev, [q.key]: true }))
                          }
                          className={cn(
                            "flex-1 border rounded-lg py-2 text-sm font-medium transition-all",
                            form[q.key] === true
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-border hover:border-blue-400"
                          )}
                        >
                          Yes
                        </button>
                        <button
                          onClick={() =>
                            setForm((prev) => ({ ...prev, [q.key]: false }))
                          }
                          className={cn(
                            "flex-1 border rounded-lg py-2 text-sm font-medium transition-all",
                            form[q.key] === false
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-border hover:border-blue-400"
                          )}
                        >
                          No
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => goToStep(4)}
                      className="text-sm text-muted-foreground hover:text-foreground"
                    >
                      ← Back
                    </button>
                    <button
                      onClick={() => goToStep(6)}
                      disabled={
                        form.hasHighValueTxn === null ||
                        form.hasForeignAssets === null ||
                        form.hasCarryForwardLoss === null ||
                        form.wantsTdsRefund === null
                      }
                      className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold px-5 py-2 rounded-lg transition-colors"
                    >
                      View Results
                    </button>
                  </div>
                </div>
              )}

              {/* Step 6: Results */}
              {form.step === 6 && result && (
                <div className="space-y-6">
                  <div
                    className={cn(
                      "rounded-xl p-5 text-center",
                      result.mustFile
                        ? "bg-red-50 border border-red-200"
                        : "bg-green-50 border border-green-200"
                    )}
                  >
                    <div className="text-4xl mb-2">
                      {result.mustFile ? "📋" : "✅"}
                    </div>
                    <h3
                      className={cn(
                        "text-xl font-bold",
                        result.mustFile ? "text-red-700" : "text-green-700"
                      )}
                    >
                      {result.mustFile
                        ? "You are required to file ITR"
                        : "ITR filing may not be mandatory for you"}
                    </h3>
                    <p
                      className={cn(
                        "text-sm mt-1",
                        result.mustFile
                          ? "text-red-600"
                          : "text-green-600"
                      )}
                    >
                      {result.mustFile
                        ? `${triggeredFlags.length} mandatory condition${triggeredFlags.length > 1 ? "s" : ""} triggered`
                        : "No mandatory conditions detected based on your answers. Filing voluntarily is still recommended."}
                    </p>
                  </div>

                  {triggeredFlags.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-semibold text-base">
                        Reasons for mandatory filing:
                      </h4>
                      {triggeredFlags.map((flag, i) => (
                        <div
                          key={i}
                          className="border border-red-200 bg-red-50 rounded-lg p-4"
                        >
                          <p className="font-medium text-sm text-red-800">
                            {flag.reason}
                          </p>
                          <p className="text-xs text-red-600 mt-1">
                            {flag.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
                    <strong>Disclaimer:</strong> This tool provides a general
                    assessment for AY 2026-27 based on commonly applicable rules.
                    Individual circumstances may vary. Consult a qualified CA or
                    tax professional for personalised advice.
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => goToStep(5)}
                      className="text-sm text-muted-foreground hover:text-foreground"
                    >
                      ← Revise Answers
                    </button>
                    <button
                      onClick={resetChecker}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2 rounded-lg transition-colors"
                    >
                      Start Over
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Guidelines section */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-foreground">
            ITR Filing Guidelines for AY 2026-27
          </h2>
          <p className="text-muted-foreground">
            Below is a comprehensive overview of scenarios that make filing an
            Income Tax Return mandatory or strongly advisable.
          </p>

          <div className="grid md:grid-cols-2 gap-4">
            {[
              {
                icon: "💰",
                title: "Income Above Exemption Limit",
                items: [
                  "Below 60 years (Old regime): ₹2.5 lakh",
                  "Below 60 years (New regime): ₹3 lakh",
                  "60–80 years (Old regime): ₹3 lakh",
                  "Above 80 years (Old regime): ₹5 lakh",
                ],
              },
              {
                icon: "🏢",
                title: "Business & Professional Income",
                items: [
                  "Any amount of business/professional income",
                  "Presumptive taxation scheme (Section 44AD/44ADA/44AE)",
                  "Freelancers and self-employed individuals",
                ],
              },
              {
                icon: "🌍",
                title: "Foreign Assets & Income",
                items: [
                  "Foreign bank account or signatory authority",
                  "Investment in foreign companies or mutual funds",
                  "Foreign property (owned or beneficial interest)",
                  "Income from foreign sources (salary, dividend, etc.)",
                ],
              },
              {
                icon: "💳",
                title: "High-Value Transactions",
                items: [
                  "Cash deposits ≥ ₹1 crore in bank accounts",
                  "Credit card payments ≥ ₹1 lakh (cash) or ₹10 lakh+",
                  "Property purchase ≥ ₹30 lakh",
                  "LRS remittances ≥ ₹7 lakh",
                ],
              },
              {
                icon: "📉",
                title: "Loss Carry-Forward",
                items: [
                  "Capital loss (short-term or long-term)",
                  "Business loss or speculative loss",
                  "House property loss",
                  "Filing must be done before due date",
                ],
              },
              {
                icon: "🔄",
                title: "TDS / TCS Refund",
                items: [
                  "TDS deducted on salary, bank interest, etc.",
                  "TCS collected on purchases",
                  "Advance tax paid exceeding tax liability",
                  "File ITR to claim refund from I-T department",
                ],
              },
            ].map((card) => (
              <div
                key={card.title}
                className="bg-white border border-border rounded-xl p-5 space-y-3 shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{card.icon}</span>
                  <h3 className="font-semibold text-base">{card.title}</h3>
                </div>
                <ul className="space-y-1">
                  {card.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-sm text-muted-foreground"
                    >
                      <span className="text-blue-500 mt-0.5 shrink-0">•</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* About the author */}
        <section className="bg-white border border-border rounded-xl p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <img
              src="/photo-nsb.jpg"
              alt="CA Navneet Singh Bagga"
              className="w-24 h-24 rounded-full object-cover object-top border-2 border-blue-100 shrink-0"
            />
            <div className="text-center sm:text-left space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Prepared by
              </p>
              <h3 className="text-xl font-bold text-foreground">
                CA Navneet Singh Bagga
              </h3>
              <p className="text-sm text-muted-foreground">
                Chartered Accountant
              </p>
              <a
                href="https://www.linkedin.com/in/canavneetbagga/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 mt-2 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-4 h-4"
                >
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
                Connect on LinkedIn
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border mt-12 bg-white">
        <div className="max-w-5xl mx-auto px-4 py-6 text-center text-sm text-muted-foreground">
          <p>
            ITR Guide India — for informational purposes only. Not a substitute
            for professional tax advice.
          </p>
          <p className="mt-1">
            Data based on Income Tax Act, 1961 and CBDT notifications as of AY
            2026-27.
          </p>
        </div>
      </footer>
    </div>
  );
}
