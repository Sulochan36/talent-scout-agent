
import { JobPosting } from "../schemas/job.schema.js";

function median(values: number[]): number | null {
    if (values.length === 0) return null;

    const sorted = [...values].sort((a, b) => a - b);

    const middle = Math.floor(sorted.length / 2);

    if (sorted.length % 2 !== 0) {
        return sorted[middle];
    }

    return (
        sorted[middle - 1] + sorted[middle]
    ) / 2;
}

function percentile(values: number[],p: number): number | null {
    if (values.length === 0) return null;

    const sorted = [...values].sort((a, b) => a - b);

    const index = (sorted.length - 1) * p;

    const lower = Math.floor(index);
    const upper = Math.ceil(index);

    if (lower === upper) return sorted[lower];

    return (
        sorted[lower] * (upper - index) +
        sorted[upper] * (index - lower)
    );
}


export function deduplicateJobs(jobs: JobPosting[]): JobPosting[] {
    const unique = new Map<string, JobPosting>();

    for (const job of jobs) {
        const normalizedUrl = job.url
            ? (() => {
                try {
                    const url = new URL(job.url);
                    url.hash = "";

                    // Remove common tracking parameters.
                    for (const key of [...url.searchParams.keys()]) {
                        if (
                            key.startsWith("utm_") ||
                            ["ref", "source", "fbclid"].includes(key)
                        ) {
                            url.searchParams.delete(key);
                        }
                    }

                    return url.toString().replace(/\/$/, "").toLowerCase();
                } catch {
                    return job.url.trim().toLowerCase();
                }
            })()
            : "";

        const key = job.id
            ? `${job.source}:${job.id}`
            : normalizedUrl
                ? normalizedUrl
                : [
                    job.title,
                    job.company,
                    job.location,
                ]
                    .map((value) => value.toLowerCase().trim())
                    .join("|");

        if (!unique.has(key)) {
            unique.set(key, job);
        }
    }

    return [...unique.values()];
}


const SKILL_ALIASES: Record<string, string> = {
    postgres: "PostgreSQL",
    postgresql: "PostgreSQL",
    "react.js": "React",
    reactjs: "React",
    "node.js": "Node.js",
    nodejs: "Node.js",
};

const KNOWN_SKILLS = [
    "React",
    "TypeScript",
    "JavaScript",
    "Next.js",
    "Node.js",
    "Python",
    "Java",
    "AWS",
    "Docker",
    "Kubernetes",
    "PostgreSQL",
    "MongoDB",
    "SQL",
    "GraphQL",
    "Redis",
];

function extractSkills(description: string): Set<string> {
    const text = description.toLowerCase();

    const found = new Set<string>();

    for (const skill of KNOWN_SKILLS) {
        const normalized = skill.toLowerCase();

        const pattern = new RegExp(
            `(^|[^a-z0-9])${normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`,
            "i"
        );

        if (pattern.test(text)) {
            found.add(
                SKILL_ALIASES[normalized] ?? skill
            );
        }
    }

    return found;
}


function getConfidence(count: number): "high" | "medium" | "low" {
    if (count >= 15) return "high";
    if (count >= 5) return "medium";
    return "low";
}

export function analyseMarket(
    jobs: JobPosting[],
    targetPostings = 100
) {
    const totalPostings = jobs.length;

    // Only compare salaries with known currency and annual period.
    const salaryJobs = jobs.filter(
        (job) =>
            job.salaryMin !== undefined &&
            job.salaryMax !== undefined &&
            job.currency !== undefined &&
            job.salaryPeriod === "annual"
    );

    // Avoid combining salaries from different currencies.
    const currencies = [
        ...new Set(salaryJobs.map((job) => job.currency)),
    ];

    const salaryCurrency =
        currencies.length === 1 ? currencies[0] : null;

    const comparableSalaryJobs = salaryCurrency
        ? salaryJobs.filter((job) => job.currency === salaryCurrency)
        : [];

    const salaryValues = comparableSalaryJobs.map(
        (job) => (job.salaryMin! + job.salaryMax!) / 2
    );

    const skillCounts: Record<string, number> = {};
    const employerCounts: Record<string, number> = {};

    for (const job of jobs) {
        for (const skill of extractSkills(job.description)) {
            skillCounts[skill] = (skillCounts[skill] ?? 0) + 1;
        }

        employerCounts[job.company] =
            (employerCounts[job.company] ?? 0) + 1;
    }

    const topSkills = Object.entries(skillCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([skill, count]) => ({
            skill,
            count,
            percentage: totalPostings
                ? Number(((count / totalPostings) * 100).toFixed(1))
                : 0,
            confidence: getConfidence(count),
        }));

    const topEmployers = Object.entries(employerCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([company, count]) => ({ company, count }));

    const salaryDisclosurePercentage = totalPostings
        ? (comparableSalaryJobs.length / totalPostings) * 100
        : 0;

    const recentPostings = jobs.filter((job) => {
        if (!job.postedAt) return false;

        const postedDate = new Date(job.postedAt);

        if (Number.isNaN(postedDate.getTime())) return false;

        const daysAgo =
            (Date.now() - postedDate.getTime()) /
            (1000 * 60 * 60 * 24);

        return daysAgo <= 30 && daysAgo >= 0;
    }).length;

    const titleDistribution = countBy(
        jobs,
        (job) => job.title
    );

    const locationDistribution = countBy(
        jobs,
        (job) => job.location
    );

    return {
        totalPostings,
        targetPostings,
        targetReached: totalPostings >= targetPostings,
        titleDistribution,
        locationDistribution,
        dataCoverage: {
            percentage: targetPostings
                ? Number(
                    ((totalPostings / targetPostings) * 100).toFixed(1)
                )
                : 0,
            shortfall: Math.max(0, targetPostings - totalPostings),
            confidence: getConfidence(totalPostings),
        },

        recentPostings,

        salary: {
            disclosedCount: comparableSalaryJobs.length,
            disclosurePercentage: Number(
                salaryDisclosurePercentage.toFixed(2)
            ),
            currency: salaryCurrency,
            period: "annual",
            median: median(salaryValues),
            percentile25: percentile(salaryValues, 0.25),
            percentile75: percentile(salaryValues, 0.75),
            confidence: getConfidence(comparableSalaryJobs.length),
        },

        topSkills,

        topEmployers,
    };
}

export type MarketAnalysis = ReturnType<typeof analyseMarket>;

function countBy(
    jobs: JobPosting[],
    getValue: (job: JobPosting) => string
) {
    const counts: Record<string, number> = {};

    for (const job of jobs) {
        const value = getValue(job).trim() || "Unknown";
        counts[value] = (counts[value] ?? 0) + 1;
    }

    return Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count }));
}

