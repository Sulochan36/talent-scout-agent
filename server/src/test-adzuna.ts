import "dotenv/config";

import { searchAdzuna } from "./services/adzuna.service.js";

async function testAdzuna() {
    try {
        const jobs = await searchAdzuna({
            query: "software developer",
            location: "India",
            countryCode: "in",
            page: 1,
            daysBack: 30,
        });

        console.log("\n========== TEST RESULT ==========");
        console.log("Total jobs:", jobs.length);
        console.log("First job:", jobs[0] ?? "No jobs found");
    } catch (error) {
        console.error("Adzuna test failed:", error);
    }
}

testAdzuna();