# Talent Market Scout

**An AI-powered hiring market research agent that helps recruiters make data-informed hiring decisions.**

Talent Market Scout analyses job postings for a given role and location to uncover hiring demand, salary trends, in-demand skills, and employer activity. It uses a stateful AI agent workflow to research the market and generate a structured hiring market report.

## What It Does

Recruiters often need to manually research job boards, compare job titles, analyse salary information, and identify the skills companies are looking for. This process can be time-consuming and fragmented.

Talent Market Scout automates much of this research through an AI-powered workflow.

### Features

- **Hiring Request Intake:** Submit a role, location, and other hiring preferences.
- **Intelligent Clarification:** Detects ambiguous requests and asks targeted follow-up questions when necessary.
- **Dynamic Search Planning:** Generates relevant job title variations and search parameters.
- **Job Data Collection:** Fetches job postings using the Adzuna API through a LangChain tool.
- **Duplicate Removal:** Deduplicates collected job postings before analysis.
- **Adaptive Search:** Broadens the search when the initial results are insufficient, subject to a retry limit.
- **Market Analysis:** Analyses posting volume, recent demand, salary statistics, employer activity, and frequently requested skills.
- **Salary Insights:** Calculates median salary and the 25th–75th percentile range when comparable salary data is available.
- **Structured Market Reports:** Generates an AI-assisted report containing insights, confidence levels, recommendations, and hiring outlook.
- **Persistent Storage:** Stores hiring research requests and generated reports in MongoDB.
- **Report Export:** Provides a downloadable Markdown report.

### Research Workflow

1. The recruiter submits a hiring request.
2. The agent checks whether the request needs clarification.
3. If necessary, it pauses and asks follow-up questions.
4. It generates a search plan and fetches job postings from Adzuna.
5. If results are insufficient, it broadens the search within the configured retry limit.
6. It deduplicates and analyses the collected postings.
7. Gemini generates the final structured market report.

### Technology Stack

| Category | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Backend | Node.js, Express.js, TypeScript |
| AI and Agents | LangChain.js, LangGraph.js, Google Gemini |
| Database | MongoDB, Mongoose |
| Validation | Zod |
| Job Data | Adzuna API |
| Deployment | Vercel, Render, MongoDB Atlas |

## Setup

### Prerequisites

- Node.js and npm
- MongoDB database (local or MongoDB Atlas)
- Google Gemini API key
- Adzuna API credentials

### 1. Clone the Repository

```bash
git clone https://github.com/Sulochan36/talent-scout-agent.git
cd talent-scout-agent
```

### 2. Configure the Backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

GOOGLE_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash

ADZUNA_APP_ID=your_adzuna_app_id
ADZUNA_APP_KEY=your_adzuna_app_key

CLIENT_URL=http://localhost:3000
```

Build and start the backend:

```bash
npm run build
npm start
```

For development:

```bash
npm run dev
```

### 3. Configure the Frontend

Open a new terminal from the repository root:

```bash
cd client
npm install
```

Create a `.env.local` file inside the `client` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

The application should now be available at:

**http://localhost:3000**

## Known Limitations

- **Job Data Coverage:** Results depend on Adzuna's API coverage, search relevance, and request limits. Some role and location combinations may return very few postings.
- **Salary Disclosure:** Many job postings do not disclose salary information. Salary insights are calculated only when usable salary data is available.
- **Salary Comparability:** Differences in currencies, salary periods, and incomplete salary ranges can limit the number of postings that can be compared reliably.
- **Small Samples:** A limited number of postings can result in lower-confidence market observations and may not represent the wider hiring market.
- **Skill Extraction:** The current implementation uses predefined skills and aliases, so it may miss unfamiliar skills or context-dependent mentions.
- **AI Interpretation:** Structured output validation ensures the expected report format, but does not guarantee that every generated interpretation is factually correct.
- **Search Relevance:** Generated title variations can sometimes retrieve related but less relevant job postings.

The generated report should be treated as research assistance based on collected job posting data, not as a definitive representation of the entire hiring market.

---

**Built with TypeScript, LangGraph.js, LangChain.js, Google Gemini, and Next.js.**