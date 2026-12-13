import type { JobPosting } from "../schemas/job.schema.js";
import { JobPostingSchema } from "../schemas/job.schema.js";

interface AdzunaJob {
    id: string | number;
    title: string;
    description?: string;
    redirect_url: string;
    created?: string;
    salary_min?: number;
    salary_max?: number;
    company?: {
        display_name?: string;
    };
    location?: {
        display_name?: string;
    };
}

interface AdzunaResponse {
    count: number;
    results: AdzunaJob[];
}

interface SearchJobsInput {
    query: string;
    location: string;
    countryCode: string;
    page?: number;
    daysBack?: number;
}

export async function searchAdzuna(
    input: SearchJobsInput
): Promise<JobPosting[]> {
    const appId = process.env.ADZUNA_APP_ID;
    const appKey = process.env.ADZUNA_APP_KEY;

    if (!appId || !appKey) {
        throw new Error("Adzuna credentials are missing");
    }

    const page = input.page ?? 1;

    const url = new URL(
        `https://api.adzuna.com/v1/api/jobs/${input.countryCode}/search/${page}`
    );

    url.searchParams.set("app_id", appId);
    url.searchParams.set("app_key", appKey);
    url.searchParams.set("results_per_page", "50");
    url.searchParams.set("what", input.query);
    url.searchParams.set("where", input.location);
    url.searchParams.set(
        "max_days_old",
        String(input.daysBack ?? 30)
    );
    url.searchParams.set("content-type", "application/json");

    console.log("\n========== ADZUNA REQUEST ==========");
    console.log({
        query: input.query,
        location: input.location,
        countryCode: input.countryCode,
        page,
        daysBack: input.daysBack ?? 30,
    });

    const startTime = Date.now();

    const response = await fetch(url, {
        signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
        const errorBody = await response.text();

        console.error("Adzuna API failed:", {
            status: response.status,
            body: errorBody.slice(0, 500),
        });

        throw new Error(
            `Adzuna API error: ${response.status}`
        );
    }

    const data = (await response.json()) as AdzunaResponse;

    if (!Array.isArray(data.results)) {
        throw new Error("Adzuna returned an invalid results array");
    }

    console.log("========== ADZUNA RESPONSE ==========");
    console.log({
        status: response.status,
        totalAvailable: data.count,
        returnedInThisPage: data.results.length,
        durationMs: Date.now() - startTime,
    });

    const jobs = data.results.map((job) =>
        JobPostingSchema.parse({
            id: String(job.id),
            title: job.title,
            company: job.company?.display_name ?? "Unknown",
            location:
                job.location?.display_name ?? input.location,
            description: job.description ?? "",
            salaryMin: job.salary_min,
            salaryMax: job.salary_max,
            currency: undefined,
            salaryPeriod: "unknown",
            postedAt: job.created,
            url: job.redirect_url,
            source: "adzuna",
        })
    );

    console.log("Validated jobs:", jobs.length);
    console.log(
        "Sample jobs:",
        jobs.slice(0, 3).map((job) => ({
            title: job.title,
            company: job.company,
            location: job.location,
        }))
    );

    console.log("=====================================\n");

    return jobs;
}