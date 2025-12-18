import express from "express";
import multer from "multer";
import { Client } from "pg";
import { from as copyFrom } from "pg-copy-streams";
import { pipeline } from "node:stream/promises";
import fs from "node:fs";
import "dotenv/config";
import { analyzeMetadata } from "./agents/metadataAgent";
import { createAnalysisPlan } from "./agents/expertAgent";
import { executeAnalysis } from "./agents/executionAgent";
import { generateExecutiveReport } from "./agents/combinerAgent";

const app = express();
const upload = multer({ dest: "uploads/" });

const pgClient = new Client({
  connectionString: process.env.DATABASE_URL,
});

pgClient.connect()
  .then(() => console.log("Connected to Postgres"))
  .catch((err) => {
    console.error("Failed to connect to Postgres. Ensure the database exists.");
    console.error(err);
    process.exit(1);
  });

const TABLE_NAME = "analysis_data";

app.post("/analyze", upload.single("csv"), async (req, res) => {
  if (!req.file) return res.status(400).send("No file uploaded.");

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.write("--- PHASE 1: DATA INGESTION ---\n");

  try {
    await pgClient.query(`DROP TABLE IF EXISTS ${TABLE_NAME}`);

    const fileContent = fs.readFileSync(req.file.path, 'utf8');
    const firstLine = fileContent.split('\n')[0];
    const rawHeaders = firstLine.split(',');

    const columns = rawHeaders
      .map((h, index) => {
        const cleaned = h.trim().replace(/"/g, '');
        // Use a default name for empty headers to ensure column count matches CSV data
        const columnName = cleaned !== '' ? cleaned : `unnamed_column_${index + 1}`;
        return `"${columnName}" TEXT`;
      })
      .join(', ');

    await pgClient.query(`CREATE TABLE ${TABLE_NAME} (${columns})`);
    res.write(`Table created with columns: ${columns}\n`);

    const ingestStream = pgClient.query(copyFrom(`COPY ${TABLE_NAME} FROM STDIN WITH CSV HEADER`));
    await pipeline(fs.createReadStream(req.file.path), ingestStream);

    res.write("Data ingested successfully.\n\n");

    // PHASE 2: Metadata Analysis
    res.write("--- PHASE 2: METADATA AGENT ---\n");
    const sample = await pgClient.query(`SELECT * FROM ${TABLE_NAME} LIMIT 5`);
    const metadata = await analyzeMetadata(sample.rows);
    res.write(`Business Goal: ${metadata.businessGoal}\n`);
    res.write(`Columns Analyzed: ${metadata.columns.length}\n\n`);

    // PHASE 3: Analysis Planning
    res.write("--- PHASE 3: EXPERT AGENT ---\n");
    const plan = await createAnalysisPlan(metadata);
    res.write(`KPIs Defined:\n`);
    plan.kpis.forEach((kpi, i) => {
      res.write(`  ${i + 1}. ${kpi.name}: ${kpi.description}\n`);
    });
    res.write(`\nHypotheses to Test:\n`);
    plan.theses.forEach((thesis, i) => {
      res.write(`  ${i + 1}. ${thesis.hypothesis}\n`);
    });
    res.write("\n");

    // PHASE 4: Execute Analysis
    res.write("--- PHASE 4: EXECUTION SUBAGENT (REASONING) ---\n");
    const executionResults = await executeAnalysis(pgClient, TABLE_NAME, metadata, plan);

    // Stream the execution results to the response
    res.write(executionResults.fullText);
    res.write("\n\n");

    // PHASE 5: Generate Executive Report
    res.write("--- PHASE 5: EXECUTIVE REPORT ---\n");
    const reportStream = await generateExecutiveReport(metadata, plan, executionResults);

    for await (const textPart of reportStream) {
      res.write(textPart);
    }

    res.end();
  } catch (error) {
    res.write(`\nError: ${error instanceof Error ? error.message : String(error)}`);
    res.end();
  } finally {
    if (req.file) fs.unlinkSync(req.file.path);
  }
});

app.listen(3000, () => console.log("System ready at http://localhost:3000"));