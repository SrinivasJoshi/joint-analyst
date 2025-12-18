# Joint Analyst

AI-powered CSV data analysis system using a multi-agent workflow to automatically generate insights, KPIs, and executive reports.

## Features

- Upload CSV files for automated analysis
- Multi-phase AI agent pipeline:
  - **Metadata Agent**: Understands data structure and business context
  - **Expert Agent**: Defines KPIs and testable hypotheses
  - **Execution Agent**: Runs SQL queries and validates findings
  - **Combiner Agent**: Generates executive summary reports
- PostgreSQL-backed data ingestion
- Streaming analysis results

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables (copy `.env.example` to `.env`):
```
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
OPENAI_API_KEY=your_key
```

3. Start the development server:
```bash
npm run dev
```

## Usage

Upload a CSV file for analysis:
```bash
curl -X POST http://localhost:3000/analyze -F "csv=@yourfile.csv"
```

The system will stream results through each analysis phase and conclude with an executive report.