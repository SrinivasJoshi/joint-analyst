import { generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";

const metadataSchema = z.object({
  columns: z.array(z.object({
    name: z.string().describe("The column name"),
    type: z.string().describe("The inferred data type (e.g., date, numeric, categorical, text)"),
    context: z.string().describe("Business meaning and potential uses of this column")
  })),
  businessGoal: z.string().describe("The primary business objective this data can help achieve"),
  dataQuality: z.object({
    hasNulls: z.boolean(),
    observations: z.string()
  }).optional()
});

export type Metadata = z.infer<typeof metadataSchema>;

export async function analyzeMetadata(sampleRows: any[]): Promise<Metadata> {
  const prompt = `You are a business intelligence analyst examining a dataset to understand its structure and purpose.

Analyze the following data sample and provide comprehensive metadata:

${JSON.stringify(sampleRows, null, 2)}

Your task:
1. Examine each column and determine its data type (date, numeric, categorical, text, etc.)
2. Infer the business meaning and context for each column
3. Identify the primary business goal this dataset serves
4. Note any data quality issues (nulls, inconsistencies, etc.)

Focus on actionable insights that would help a business analyst understand what questions this data can answer.`;

  const { object } = await generateObject({
    model: openai("gpt-5"),
    schema: metadataSchema,
    prompt,
  });

  return object;
}
