# Talent Market Scout

**An AI-powered hiring market research agent that helps recruiters make data-informed hiring decisions.**

Talent Market Scout analyses job postings for a given role and location to uncover hiring demand, salary trends, in-demand skills, and employer activity. It uses an AI agent workflow to research the market and generate a structured hiring market report.

## The Problem

Recruiters often need to manually research job boards, compare job titles, analyse salary information, and identify the skills companies are looking for.

This process can be time-consuming and fragmented.

Talent Market Scout automates much of this research through an AI-powered workflow, turning job posting data into actionable market insights.

## Features

- **Hiring Request Intake:** Submit a role, location, and other hiring preferences.
- **Intelligent Clarification:** Detects ambiguous requests and asks targeted follow-up questions when necessary.
- **Dynamic Search Planning:** Generates relevant job title variations and search parameters.
- **Job Data Collection:** Fetches job postings using the Adzuna API through a LangChain tool.
- **Duplicate Removal:** Deduplicates collected job postings before analysis.
- **Market Analysis:** Analyses posting volume, recent demand, salary statistics, employer activity, and frequently requested skills.
- **Salary Insights:** Calculates median salary and the 25th–75th percentile range when comparable salary data is available.
- **Structured Market Reports:** Generates an AI-assisted report containing insights, confidence levels, recommendations, and hiring outlook.
- **Persistent Storage:** Stores hiring research requests and generated reports in MongoDB.
- **Report Export:** Provides a downloadable Markdown report.

## How It Works

The application uses a LangGraph workflow to coordinate the research process.

1. **Intake:** Receives and validates the recruiter's hiring request.
2. **Clarification:** Evaluates whether the request is clear. If clarification is needed, the graph pauses using LangGraph's `interrupt()`.
3. **Search Planning:** Generates job title variations, location parameters, and the target number of postings.
4. **Fetch Jobs:** Uses a LangChain tool to retrieve job postings from Adzuna.
5. **Deduplication:** Removes duplicate postings.
6. **Market Analysis:** Computes hiring demand, salary statistics, skill frequency, and employer distribution.
7. **Report Generation:** Uses Gemini structured output to generate the final market research brief.

The workflow supports conditional routing and clarification resumption using the same conversation thread.

## Architecture

```mermaid
flowchart TD
    A[Hiring Request] --> B[Intake Node]
    B --> C[Clarification Check]
    C -->|Needs clarification| D[Interrupt and Ask Questions]
    D -->|Resume with Answers| E[Search Planning]
    C -->|Request is clear| E
    E --> F[Fetch Jobs]
    F --> G[Deduplicate Postings]
    G --> H[Analyse Market]
    H --> I[Generate Market Brief]
    I --> J[Structured Report]
    J --> K[MongoDB Persistence]
```

## Tech Stack

### Frontend
- Next.js
- React
- TypeScript

### Backend
- Node.js
- Express.js
- TypeScript

### AI and Agent Framework
- LangChain.js
- LangGraph.js
- Google Gemini

### Data and Validation
- MongoDB
- Mongoose
- Zod
- Adzuna API

### Deployment
- Vercel (Frontend)
- Render (Backend)
- MongoDB Atlas (Database)

## Project Structure

```text
talent-market-scout/
├── client/
│   └── ...
│
├── server/
│   └── src/
│       ├── agent/
│       │   ├── nodes/
│       │   ├── graph.ts
│       │   ├── state.ts
│       │   └── edges.ts
│       │
│       ├── config/
│       ├── models/
│       ├── routes/
│       ├── schemas/
│       ├── services/
│       ├── tools/
│       ├── app.ts
│       └── server.ts
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB database
- Google Gemini API key
- Adzuna API credentials

### 1. Clone the repository

```bash
git clone https://github.com/Sulochan36/talent-scout-agent
cd talent-market-scout
```

### 2. Configure the backend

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
GEMINI_MODEL=gemini-3.5-flash-lite

ADZUNA_APP_ID=your_adzuna_app_id
ADZUNA_APP_KEY=your_adzuna_app_key
SCOUT_SINGLE_PASS=false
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

### 3. Configure the frontend

Open a new terminal:

```bash
cd client
npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

The application should now be available at:

```text
http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend status |
| POST | `/api/scout` | Start hiring market research |
| POST | `/api/scout/:requestId/resume` | Resume research after clarification |
| GET | `/api/scout/:requestId/report` | Retrieve a generated report |

## Key Engineering Concepts

Some of the important engineering concepts explored in this project:

- **Stateful AI Workflows:** Managing agent execution using LangGraph's `StateGraph` and typed state.
- **Human-in-the-Loop:** Pausing execution with `interrupt()` and resuming it with `Command({ resume })`.
- **Tool Calling:** Exposing the job search service as a LangChain tool.
- **Structured Output:** Using Gemini with Zod schemas to generate validated report data.
- **Data Processing:** Implementing deduplication, skill normalization, frequency analysis, and salary calculations.
- **Persistence:** Storing research requests and reports using MongoDB and Mongoose.

## Limitations

- Job posting coverage depends on the availability and limits of the Adzuna API.
- Salary insights depend on salary information disclosed in job postings.
- Small posting samples can result in lower-confidence market observations.
- The generated report is based on collected job posting data and should be treated as research assistance, not a definitive representation of the entire hiring market.

## Future Improvements

- Support additional job data providers.
- Add historical market trend comparisons.
- Improve skill extraction beyond predefined skill aliases.
- Introduce parallel analysis for large job posting datasets.
- Add persistent recruiter research history and comparisons.

---

**Built with TypeScript, LangGraph, LangChain, Gemini, and Next.js.**