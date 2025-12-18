import { generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import { Metadata } from "./metadataAgent";

const analysisSchema = z.object({
  kpis: z.array(z.object({
    name: z.string().describe("KPI name"),
    description: z.string().describe("What this KPI measures"),
    sqlHint: z.string().describe("Hint on how to calculate this in SQL")
  })),
  theses: z.array(z.object({
    hypothesis: z.string().describe("The analytical hypothesis to test"),
    expectedInsight: z.string().describe("What we expect to learn"),
    approach: z.string().describe("How to validate this hypothesis")
  }))
});

export type AnalysisPlan = z.infer<typeof analysisSchema>;

export async function createAnalysisPlan(metadata: Metadata): Promise<AnalysisPlan> {
  const prompt = `You are a senior business analyst tasked with creating a comprehensive analysis plan.

Based on this dataset metadata:
${JSON.stringify(metadata, null, 2)}

Create a strategic analysis plan:

1. **Define 3-5 Key Performance Indicators (KPIs):**
   - Choose metrics that directly support the business goal
   - Ensure they are measurable from the available data
   - Provide hints on how to calculate each KPI using SQL

2. **Formulate 2-3 Analytical Hypotheses:**
   - Identify interesting patterns or relationships to investigate
   - Focus on actionable insights that could drive business decisions
   - Describe the approach to validate each hypothesis

Consider:
- What are the most important metrics for this business?
- What patterns or trends should we investigate?
- What insights would be most valuable to stakeholders?
- What correlations or relationships might exist in the data?

Be specific and focus on insights that would have real business impact.`;

  const { object } = await generateObject({
    model: openai("gpt-5"),
    schema: analysisSchema,
    prompt,
  });

  return object;
}
