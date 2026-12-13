import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchAdzuna } from "../services/adzuna.service.js";

export const SearchJobsSchema = z.object({
    query: z.string().describe("Job title to search"),
    location: z.string().describe("Search location"),
    countryCode: z.string().length(2),
    page: z.number().int().min(1).default(1),
    daysBack: z.number().int().min(1).max(365).default(30),
});

export const searchJobsTool = tool(
    async ({
        query,
        location,
        countryCode,
        page,
        daysBack,
    }) => {
        console.log("\n[LANGCHAIN TOOL] search_jobs invoked");

        const jobs = await searchAdzuna({
            query,
            location,
            countryCode,
            page,
            daysBack,
        });

        console.log(
            `[LANGCHAIN TOOL] Returning ${jobs.length} jobs`
        );

        return JSON.stringify(jobs);
    },
    {
        name: "search_jobs",
        description:
            "Search real job postings from Adzuna using a job title and location.",
        schema: SearchJobsSchema,
    }
);