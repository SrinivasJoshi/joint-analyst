import { streamText } from "ai";
import { openai } from "@ai-sdk/openai";
import { Client } from "pg";
import { AnalysisPlan } from "./expertAgent";
import { Metadata } from "./metadataAgent";
import { createSQLTool } from "../tools/sqlTool";

export interface ExecutionResult {
  fullText: string;
  toolCalls: Array<{
    query: string;
    result: any;
  }>;
}

export async function executeAnalysis(
  pgClient: Client,
  tableName: string,
  metadata: Metadata,
  plan: AnalysisPlan
): Promise<ExecutionResult> {
  const systemPrompt = `You are an expert SQL analyst and data scientist. Your task is to execute a comprehensive data analysis by writing and running SQL queries.

**Dataset Context:**
${JSON.stringify(metadata, null, 2)}

**Analysis Plan:**
${JSON.stringify(plan, null, 2)}

**Your Approach:**
1. For each KPI, write a SQL query to calculate it
2. For each hypothesis, design queries to test and validate it
3. Look for patterns, trends, and anomalies in the data
4. Calculate summary statistics where relevant
5. Identify actionable insights

**SQL Guidelines:**
- Always wrap column names in double quotes (e.g., "Booking_Status")
- Use appropriate aggregate functions (COUNT, AVG, SUM, etc.)
- Group and filter data strategically
- Query results are limited to 100 rows - use aggregations effectively
- Explain your reasoning before each query
- Interpret the results after each query

**Analysis Flow:**
- Start with understanding the data distribution
- Calculate each KPI with clear explanations
- Test each hypothesis systematically
- Look for correlations and patterns
- Identify outliers or anomalies
- Draw conclusions from the results

Think step-by-step and be thorough in your analysis.`;

  const userPrompt = `Execute the complete analysis plan. For each KPI and hypothesis:
1. Explain what you're investigating
2. Write and execute the SQL query
3. Interpret the results
4. Explain what the findings mean for the business

Be thorough and insightful in your analysis.`;

  let fullText = "";
  const toolCalls: Array<{ query: string; result: any }> = [];

  const result = await streamText({
    model: openai("gpt-5"),
    system: systemPrompt,
    prompt: userPrompt,
    tools: {
      runSQL: createSQLTool(pgClient, tableName, 100),
    },
    maxSteps: 15,
  });

  for await (const delta of result.fullStream) {
    if (delta.type === "text-delta") {
      fullText += delta.textDelta;
    }
    if (delta.type === "tool-call") {
      toolCalls.push({
        query: delta.toolName,
        result: delta.args,
      });
    }
    if (delta.type === "tool-result") {
      toolCalls[toolCalls.length - 1].result = delta.result;
    }
  }

  return { fullText, toolCalls };
}
