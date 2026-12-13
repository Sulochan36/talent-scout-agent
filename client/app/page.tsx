
"use client";

import { useState } from "react";
import { startResearch, resumeResearch } from "@/lib/api";

// -------------------- TYPES --------------------

type DistributionItem = {
  name: string;
  count: number;
};

type SkillItem = {
  skill: string;
  count: number;
  percentage: number;
  confidence: "high" | "medium" | "low";
};

type MarketReport = {
  summary: string;

  insights: {
    finding: string;
    confidence: "high" | "medium" | "low";
    postingsCount: number;
  }[];

  recommendations: {
    suggestedTitle: string;
    salaryBand: {
      min: number | null;
      max: number | null;
      median: number | null;
      currency: string | null;
      period: string;
    };
    topSkills: string[];
  };

  hiringOutlook: "Favourable" | "Competitive" | "Hard to fill";
  hiringOutlookReason: string;

  demand: {
    totalPostings: number;
    targetPostings: number;
    targetReached: boolean;
    recentPostings: number;
    titleDistribution: DistributionItem[];
    locationDistribution: DistributionItem[];
    topEmployers: string[];
  };

  skillsAnalysis: SkillItem[];

  salaryStatistics: {
    median: number | null;
    percentile25: number | null;
    percentile75: number | null;
    currency: string | null;
    period: string;
    disclosedCount: number;
    missingCount: number;
    disclosurePercentage: number;
    confidence: "high" | "medium" | "low";
  };

  runNotes: {
    questionsAsked: string[];
    answersGiven: string[];
    postingsAnalysed: number;
    targetPostings: number;
    assumptions: string[];
    limitations: string[];
  };
};

type ResearchResult = {
  requestId: string;
  status: string;
  questions?: string[];
  report?: MarketReport;
  markdown?: string;
};

type ClarificationAnswers = {
  role: string;
  location: string;
  seniority: string;
  workType: string;
};

const COUNTRIES = [
  { name: "India", code: "in", currency: "INR" },
  { name: "United States", code: "us", currency: "USD" },
  { name: "United Kingdom", code: "gb", currency: "GBP" },
  { name: "Canada", code: "ca", currency: "CAD" },
  { name: "Australia", code: "au", currency: "AUD" },
  { name: "Germany", code: "de", currency: "EUR" },
];

// -------------------- HELPERS --------------------

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatSalary(
  value: number | null,
  currency: string | null
) {
  if (value === null || !currency) return "Unavailable";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function confidenceStyle(confidence: string) {
  switch (confidence) {
    case "high":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    case "medium":
      return "bg-amber-500/10 text-amber-400 border-amber-500/20";
    default:
      return "bg-zinc-500/10 text-zinc-400 border-zinc-500/20";
  }
}

function outlookStyle(outlook: string) {
  switch (outlook) {
    case "Favourable":
      return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    case "Hard to fill":
      return "text-rose-400 bg-rose-500/10 border-rose-500/20";
    default:
      return "text-amber-400 bg-amber-500/10 border-amber-500/20";
  }
}

// -------------------- SMALL COMPONENTS --------------------

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-5">
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-400 mb-2">
          {eyebrow}
        </p>
      )}

      <h2 className="text-lg font-semibold text-white">
        {title}
      </h2>

      {description && (
        <p className="text-sm text-zinc-500 mt-1">
          {description}
        </p>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description?: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5">
      <p className="text-sm text-zinc-500">{label}</p>

      <p className="text-2xl font-semibold text-white mt-3">
        {value}
      </p>

      {description && (
        <p className="text-xs text-zinc-500 mt-2">
          {description}
        </p>
      )}
    </div>
  );
}

function DistributionChart({
  items,
}: {
  items: DistributionItem[];
}) {
  if (!items?.length) {
    return (
      <p className="text-sm text-zinc-500">
        No distribution data available.
      </p>
    );
  }

  const max = Math.max(...items.map((item) => item.count), 1);

  return (
    <div className="space-y-4">
      {items.slice(0, 6).map((item) => (
        <div key={item.name}>
          <div className="flex justify-between gap-4 text-sm mb-2">
            <span className="text-zinc-300 truncate">
              {item.name}
            </span>

            <span className="text-zinc-500 shrink-0">
              {item.count}
            </span>
          </div>

          <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-500"
              style={{
                width: `${(item.count / max) * 100}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// -------------------- REPORT DASHBOARD --------------------

function MarketReportDashboard({
  report,
  markdown,
}: {
  report: MarketReport;
  markdown?: string;
}) {
  const [showRunNotes, setShowRunNotes] = useState(false);

  const demand = report.demand;
  const salary = report.salaryStatistics;

  const coverage = demand.targetPostings
    ? Math.min(
      100,
      (demand.totalPostings / demand.targetPostings) * 100
    )
    : 0;

  return (
    <div className="space-y-8">

      {/* Report header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-indigo-400 font-semibold mb-2">
            Research report
          </p>

          <h2 className="text-2xl sm:text-3xl font-semibold text-white">
            Hiring Market Intelligence
          </h2>

          <p className="text-sm text-zinc-500 mt-2">
            Analysis based on {formatNumber(demand.totalPostings)} job postings.
          </p>
        </div>

        {markdown && (
          <a
            href={`data:text/markdown;charset=utf-8,${encodeURIComponent(markdown)}`}
            download="market-report.md"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 transition"
          >
            ↓ Download report
          </a>
        )}
      </div>

      {/* Executive summary */}
      <section className="rounded-2xl border border-zinc-800 bg-gradient-to-br from-indigo-500/10 via-zinc-900 to-zinc-900 p-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="h-2 w-2 rounded-full bg-indigo-400" />
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
            Executive summary
          </p>
        </div>

        <p className="text-base sm:text-lg leading-8 text-zinc-200">
          {report.summary}
        </p>
      </section>

      {/* Key metrics */}
      <section>
        <SectionHeading
          eyebrow="Market snapshot"
          title="Key indicators"
          description="A quick overview of the researched hiring market."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <StatCard
            label="Postings analysed"
            value={formatNumber(demand.totalPostings)}
            description={`Target: ${formatNumber(demand.targetPostings)}`}
          />

          <StatCard
            label="Recent postings"
            value={formatNumber(demand.recentPostings)}
            description="Posted within the last 30 days"
          />

          <StatCard
            label="Salary disclosure"
            value={`${salary.disclosurePercentage.toFixed(1)}%`}
            description={`${salary.disclosedCount} comparable salary records`}
          />

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5">
            <p className="text-sm text-zinc-500">
              Hiring outlook
            </p>

            <div className="mt-3">
              <span
                className={`inline-flex rounded-lg border px-3 py-1.5 text-sm font-medium ${outlookStyle(
                  report.hiringOutlook
                )}`}
              >
                {report.hiringOutlook}
              </span>
            </div>

            <p className="text-xs text-zinc-500 mt-3">
              Market assessment
            </p>
          </div>
        </div>
      </section>

      {/* Data coverage */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="flex justify-between items-center gap-4 mb-3">
          <div>
            <h3 className="font-medium text-white">
              Research coverage
            </h3>

            <p className="text-xs text-zinc-500 mt-1">
              Collected postings compared with the research target.
            </p>
          </div>

          <span className="text-sm font-semibold text-zinc-300">
            {coverage.toFixed(0)}%
          </span>
        </div>

        <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-indigo-500"
            style={{ width: `${coverage}%` }}
          />
        </div>

        <p className="text-xs text-zinc-500 mt-3">
          {demand.targetReached
            ? "The requested posting target was reached."
            : `The research analysed ${demand.totalPostings} of ${demand.targetPostings} targeted postings.`}
        </p>
      </section>

      {/* Hiring outlook */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
        <SectionHeading
          eyebrow="Assessment"
          title="Hiring outlook"
        />

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="sm:w-44 shrink-0">
            <span
              className={`inline-flex rounded-lg border px-3 py-2 text-sm font-semibold ${outlookStyle(
                report.hiringOutlook
              )}`}
            >
              {report.hiringOutlook}
            </span>
          </div>

          <p className="text-sm leading-7 text-zinc-300">
            {report.hiringOutlookReason}
          </p>
        </div>
      </section>

      {/* Insights */}
      <section>
        <SectionHeading
          eyebrow="Findings"
          title="Market insights"
          description="Evidence-backed observations from the collected job postings."
        />

        <div className="space-y-3">
          {report.insights.map((insight, index) => (
            <div
              key={index}
              className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <span className="text-xs text-zinc-500">
                  INSIGHT {String(index + 1).padStart(2, "0")}
                </span>

                <span
                  className={`rounded-full border px-2.5 py-1 text-xs capitalize ${confidenceStyle(
                    insight.confidence
                  )}`}
                >
                  {insight.confidence} confidence
                </span>
              </div>

              <p className="text-sm leading-7 text-zinc-200">
                {insight.finding}
              </p>

              <p className="text-xs text-zinc-500 mt-3">
                Evidence: {insight.postingsCount} postings
              </p>
            </div>
          ))}

          {!report.insights.length && (
            <p className="text-sm text-zinc-500">
              No insights available.
            </p>
          )}
        </div>
      </section>

      {/* Skills analysis */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
        <SectionHeading
          eyebrow="Skills intelligence"
          title="Most demanded skills"
          description="Frequency of each skill across the analysed postings."
        />

        <div className="space-y-5">
          {(report.skillsAnalysis ?? []).slice(0, 10).map((skill) => (
            <div key={skill.skill}>
              <div className="flex flex-wrap justify-between gap-2 mb-2">
                <span className="text-sm font-medium text-zinc-200">
                  {skill.skill}
                </span>

                <div className="flex items-center gap-3 text-xs">
                  <span className="text-zinc-400">
                    {skill.count} postings
                  </span>

                  <span className="text-zinc-500">
                    {skill.percentage.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-500"
                  style={{
                    width: `${Math.min(100, skill.percentage)}%`,
                  }}
                />
              </div>

              <div className="mt-2">
                <span
                  className={`text-[10px] rounded-full border px-2 py-0.5 capitalize ${confidenceStyle(
                    skill.confidence
                  )}`}
                >
                  {skill.confidence} confidence
                </span>
              </div>
            </div>
          ))}

          {!report.skillsAnalysis.length && (
            <p className="text-sm text-zinc-500">
              No skill data available.
            </p>
          )}
        </div>
      </section>

      {/* Salary analysis */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
        <SectionHeading
          eyebrow="Compensation intelligence"
          title="Salary analysis"
          description="Salary statistics from postings with comparable salary information."
        />

        {salary.median === null ? (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
            <p className="text-sm font-medium text-amber-300">
              Salary data unavailable
            </p>

            <p className="text-sm text-zinc-400 mt-2 leading-6">
              There were no comparable annual salary records available
              to calculate reliable salary statistics.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <StatCard
                label="25th percentile"
                value={formatSalary(
                  salary.percentile25,
                  salary.currency
                )}
              />

              <StatCard
                label="Median salary"
                value={formatSalary(
                  salary.median,
                  salary.currency
                )}
              />

              <StatCard
                label="75th percentile"
                value={formatSalary(
                  salary.percentile75,
                  salary.currency
                )}
              />
            </div>

            <p className="text-xs text-zinc-500 mt-4">
              Salary period: {salary.period}. Based on{" "}
              {salary.disclosedCount} comparable postings.
            </p>
          </>
        )}

        <div className="border-t border-zinc-800 mt-5 pt-4 flex flex-wrap gap-5 text-sm">
          <p className="text-zinc-400">
            Salary records:{" "}
            <span className="text-white">
              {salary.disclosedCount}
            </span>
          </p>

          <p className="text-zinc-400">
            Missing / incomparable:{" "}
            <span className="text-white">
              {salary.missingCount}
            </span>
          </p>

          <p className="text-zinc-400">
            Confidence:{" "}
            <span className="text-white capitalize">
              {salary.confidence}
            </span>
          </p>
        </div>
      </section>

      {/* Demand analysis */}
      <section>
        <SectionHeading
          eyebrow="Demand intelligence"
          title="Where demand is concentrated"
          description="Distribution of job postings by title and location."
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <h3 className="font-medium text-white mb-5">
              Job title distribution
            </h3>

            <DistributionChart items={demand.titleDistribution} />
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <h3 className="font-medium text-white mb-5">
              Location distribution
            </h3>

            <DistributionChart items={demand.locationDistribution} />
          </div>
        </div>
      </section>

      {/* Employers */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
        <SectionHeading
          eyebrow="Employer intelligence"
          title="Top hiring companies"
          description="Companies appearing most frequently in the collected postings."
        />

        {demand.topEmployers.length ? (
          <div className="flex flex-wrap gap-2">
            {demand.topEmployers.map((company, index) => (
              <span
                key={`${company}-${index}`}
                className="rounded-lg border border-zinc-700 bg-zinc-800/70 px-3 py-2 text-sm text-zinc-300"
              >
                {company}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">
            No employer data available.
          </p>
        )}
      </section>

      {/* Recommendations */}
      <section className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-6">
        <SectionHeading
          eyebrow="Recommended action"
          title="Hiring recommendations"
          description="Suggested direction based on the collected market evidence."
        />

        <div>
          <p className="text-sm text-zinc-500 mb-2">
            Suggested job title
          </p>

          <p className="text-lg font-semibold text-white">
            {report.recommendations.suggestedTitle}
          </p>
        </div>

        <div className="border-t border-zinc-800/80 my-5" />

        <div>
          <p className="text-sm text-zinc-500 mb-3">
            Recommended salary range
          </p>

          <p className="text-xl font-semibold text-white">
            {formatSalary(
              report.recommendations.salaryBand.min,
              report.recommendations.salaryBand.currency
            )}
            {" – "}
            {formatSalary(
              report.recommendations.salaryBand.max,
              report.recommendations.salaryBand.currency
            )}
          </p>

          <p className="text-xs text-zinc-500 mt-2">
            {report.recommendations.salaryBand.period}
          </p>
        </div>

        <div className="border-t border-zinc-800/80 my-5" />

        <div>
          <p className="text-sm text-zinc-500 mb-3">
            Priority skills
          </p>

          <div className="flex flex-wrap gap-2">
            {report.recommendations.topSkills.map((skill) => (
              <span
                key={skill}
                className="rounded-lg bg-indigo-500/15 border border-indigo-500/20 px-3 py-1.5 text-sm text-indigo-200"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Run notes */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <button
          onClick={() => setShowRunNotes(!showRunNotes)}
          className="w-full flex items-center justify-between gap-4 p-5 text-left hover:bg-zinc-800/40 transition"
        >
          <div>
            <h3 className="font-medium text-white">
              Research methodology & run notes
            </h3>

            <p className="text-xs text-zinc-500 mt-1">
              Questions, assumptions and research limitations.
            </p>
          </div>

          <span className="text-zinc-400 text-lg">
            {showRunNotes ? "−" : "+"}
          </span>
        </button>

        {showRunNotes && (
          <div className="border-t border-zinc-800 p-5 space-y-5">
            <div>
              <p className="text-sm font-medium text-white mb-2">
                Questions asked
              </p>

              {report.runNotes.questionsAsked.length ? (
                report.runNotes.questionsAsked.map((question, index) => (
                  <p key={index} className="text-sm text-zinc-400 mb-2">
                    • {question}
                  </p>
                ))
              ) : (
                <p className="text-sm text-zinc-500">
                  No clarification questions were required.
                </p>
              )}
            </div>

            <div>
              <p className="text-sm font-medium text-white mb-2">
                Answers given
              </p>

              {report.runNotes.answersGiven.length ? (
                report.runNotes.answersGiven.map((answer, index) => (
                  <p key={index} className="text-sm text-zinc-400 mb-2">
                    • {answer}
                  </p>
                ))
              ) : (
                <p className="text-sm text-zinc-500">
                  No additional answers provided.
                </p>
              )}
            </div>

            <div>
              <p className="text-sm font-medium text-white mb-2">
                Assumptions
              </p>

              {report.runNotes.assumptions.map((item, index) => (
                <p key={index} className="text-sm text-zinc-400 mb-2">
                  • {item}
                </p>
              ))}
            </div>

            <div>
              <p className="text-sm font-medium text-white mb-2">
                Limitations
              </p>

              {report.runNotes.limitations.length ? (
                report.runNotes.limitations.map((item, index) => (
                  <p key={index} className="text-sm text-amber-300/80 mb-2">
                    • {item}
                  </p>
                ))
              ) : (
                <p className="text-sm text-zinc-500">
                  No limitations reported.
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

// -------------------- MAIN PAGE --------------------

export default function Home() {
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [seniority, setSeniority] = useState("");
  const [workType, setWorkType] = useState("any");
  const [countryCode, setCountryCode] = useState("in");

  const [result, setResult] = useState<ResearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [clarificationAnswers, setClarificationAnswers] =
    useState<ClarificationAnswers>({
      role: "",
      location: "",
      seniority: "",
      workType: "any",
    });

  const selectedCountry = COUNTRIES.find(
    (country) => country.code === countryCode
  );

  const requestData = {
    role: role.trim(),
    location: location.trim(),
    ...(seniority.trim() && {
      seniority: seniority.trim(),
    }),
    workType,
    countryCode,
    currency: selectedCountry?.currency,
  };

  async function handleSubmit() {
    try {
      setLoading(true);
      setError("");
      setResult(null);

      const data = await startResearch(requestData);

      setResult(data);

      setClarificationAnswers({
        role: role.trim(),
        location: location.trim(),
        seniority: seniority.trim(),
        workType,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResume() {
    if (!result?.requestId) return;

    try {
      setLoading(true);
      setError("");

      const answers = {
        role: clarificationAnswers.role.trim(),
        location: clarificationAnswers.location.trim(),
        ...(clarificationAnswers.seniority.trim() && {
          seniority: clarificationAnswers.seniority.trim(),
        }),
        workType: clarificationAnswers.workType,
      };

      const data = await resumeResearch(result.requestId, answers);

      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  function resetResearch() {
    setResult(null);
    setError("");
    setRole("");
    setLocation("");
    setSeniority("");
    setWorkType("any");
    setCountryCode("in");
  }

  return (
    <main className="min-h-screen bg-[#09090b] text-white">
      {/* Navigation */}
      <nav className="border-b border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-indigo-500 flex items-center justify-center font-bold text-white">
              T
            </div>

            <span className="font-semibold tracking-tight">
              Talent<span className="text-indigo-400">Scout</span>
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-500">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Recruitment intelligence platform
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-14">

        {/* Intro */}
        <header className="max-w-2xl mb-10">
          <p className="text-xs uppercase tracking-[0.2em] text-indigo-400 font-semibold mb-3">
            Talent intelligence
          </p>

          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Understand the hiring market
            <span className="text-zinc-500"> before you hire.</span>
          </h1>

          <p className="text-zinc-400 mt-4 leading-7">
            Research job demand, salary benchmarks, skill requirements
            and hiring competition using real job postings.
          </p>
        </header>

        {/* Form */}
        {!result && (
          <section className="max-w-3xl rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 sm:p-8">
            <div className="mb-7">
              <p className="text-xs text-indigo-400 uppercase tracking-widest font-semibold">
                New research
              </p>

              <h2 className="text-xl font-semibold mt-2">
                Define your hiring requirements
              </h2>

              <p className="text-sm text-zinc-500 mt-2">
                Tell the agent what role you are researching.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label className="block text-sm text-zinc-300 mb-2">
                  Job role <span className="text-rose-400">*</span>
                </label>

                <input
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
                  placeholder="e.g. Junior React Developer"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm text-zinc-300 mb-2">
                  Country
                </label>

                <select
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                >
                  {COUNTRIES.map((country) => (
                    <option key={country.code} value={country.code}>
                      {country.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-zinc-300 mb-2">
                  Location <span className="text-rose-400">*</span>
                </label>

                <input
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  placeholder="e.g. Bengaluru or India"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm text-zinc-300 mb-2">
                  Seniority
                </label>

                <select
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  value={seniority}
                  onChange={(e) => setSeniority(e.target.value)}
                >
                  <option value="">Any seniority</option>
                  <option value="Entry level">Entry level</option>
                  <option value="Junior">Junior</option>
                  <option value="Mid-level">Mid-level</option>
                  <option value="Senior">Senior</option>
                  <option value="Lead">Lead</option>
                </select>
              </div>

              <div>
                <label className="block text-sm text-zinc-300 mb-2">
                  Work arrangement
                </label>

                <select
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  value={workType}
                  onChange={(e) => setWorkType(e.target.value)}
                >
                  <option value="any">Any arrangement</option>
                  <option value="remote">Remote</option>
                  <option value="onsite">On-site</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
            </div>

            <div className="mt-6 rounded-lg bg-zinc-950/70 border border-zinc-800 p-4">
              <p className="text-xs text-zinc-500">
                Reporting currency
              </p>

              <p className="text-sm text-zinc-300 mt-1">
                {selectedCountry?.currency ?? "Not selected"}
              </p>
            </div>

            {error && (
              <p className="mt-5 text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">
                {error}
              </p>
            )}

            <button
              onClick={handleSubmit}
              disabled={loading || !role.trim() || !location.trim()}
              className="w-full mt-6 rounded-lg bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed px-5 py-3.5 text-sm font-semibold transition"
            >
              {loading ? "Starting research..." : "Start market research →"}
            </button>
          </section>
        )}

        {/* Loading */}
        {loading && (
          <div className="max-w-3xl mt-8 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
            <div className="flex items-center gap-3">
              <div className="h-5 w-5 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />

              <div>
                <p className="text-sm font-medium text-white">
                  Your research is in progress
                </p>

                <p className="text-xs text-zinc-500 mt-1">
                  The agent is processing your hiring request.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error after an API request */}
        {result && error && (
          <p className="mb-6 text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">
            {error}
          </p>
        )}

        {/* Clarification */}
        {result?.status === "waiting_for_input" && (
          <section className="max-w-3xl rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6 sm:p-8">
            <p className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
              More information needed
            </p>

            <h2 className="text-xl font-semibold mt-2">
              Let's clarify your hiring request
            </h2>

            <p className="text-sm text-zinc-400 mt-2 leading-6">
              The research agent needs a little more detail before
              it can search the market accurately.
            </p>

            <div className="mt-6 space-y-3">
              {result.questions?.map((question, index) => (
                <div
                  key={index}
                  className="flex gap-3 rounded-lg border border-amber-500/10 bg-zinc-950/50 p-4"
                >
                  <span className="text-amber-400 font-medium">
                    {index + 1}.
                  </span>

                  <p className="text-sm text-zinc-200">
                    {question}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-7">
              <div className="sm:col-span-2">
                <label className="block text-sm text-zinc-300 mb-2">
                  Job role
                </label>

                <input
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none focus:border-amber-500"
                  value={clarificationAnswers.role}
                  onChange={(e) =>
                    setClarificationAnswers((prev) => ({
                      ...prev,
                      role: e.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <label className="block text-sm text-zinc-300 mb-2">
                  Location
                </label>

                <input
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none focus:border-amber-500"
                  value={clarificationAnswers.location}
                  onChange={(e) =>
                    setClarificationAnswers((prev) => ({
                      ...prev,
                      location: e.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <label className="block text-sm text-zinc-300 mb-2">
                  Seniority
                </label>

                <input
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none focus:border-amber-500"
                  placeholder="e.g. Junior"
                  value={clarificationAnswers.seniority}
                  onChange={(e) =>
                    setClarificationAnswers((prev) => ({
                      ...prev,
                      seniority: e.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <label className="block text-sm text-zinc-300 mb-2">
                  Work arrangement
                </label>

                <select
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none focus:border-amber-500"
                  value={clarificationAnswers.workType}
                  onChange={(e) =>
                    setClarificationAnswers((prev) => ({
                      ...prev,
                      workType: e.target.value,
                    }))
                  }
                >
                  <option value="any">Any arrangement</option>
                  <option value="remote">Remote</option>
                  <option value="onsite">On-site</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
            </div>

            {error && (
              <p className="mt-5 text-sm text-rose-400">{error}</p>
            )}

            <button
              onClick={handleResume}
              disabled={
                loading ||
                !clarificationAnswers.role.trim() ||
                !clarificationAnswers.location.trim()
              }
              className="w-full mt-6 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 px-5 py-3.5 text-sm font-semibold text-zinc-950 transition"
            >
              {loading ? "Resuming research..." : "Submit answers & continue →"}
            </button>
          </section>
        )}

        {/* Completed report */}
        {result?.status === "completed" && result.report && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
              <div className="flex items-center gap-2 text-sm text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Research completed
              </div>

              <button
                onClick={resetResearch}
                className="text-sm text-zinc-400 hover:text-white transition"
              >
                + New research
              </button>
            </div>

            <MarketReportDashboard
              report={result.report}
              markdown={result.markdown}
            />
          </>
        )}

        {/* Footer */}
        <footer className="border-t border-zinc-800 mt-16 pt-6 flex flex-col sm:flex-row justify-between gap-3 text-xs text-zinc-600">
          <p>TalentScout · Recruitment market intelligence</p>
          <p>Powered by AI and real job posting data</p>
        </footer>
      </div>
    </main>
  );
}
