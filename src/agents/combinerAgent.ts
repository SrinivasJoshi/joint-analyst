import { streamText } from "ai";
import { openai } from "@ai-sdk/openai";
import { Metadata } from "./metadataAgent";
import { AnalysisPlan } from "./expertAgent";
import { ExecutionResult } from "./executionAgent";

export async function generateExecutiveReport(
  metadata: Metadata,
  plan: AnalysisPlan,
  executionResults: ExecutionResult
): Promise<AsyncIterable<string>> {
  const prompt = `You are a senior business consultant preparing an executive report for C-level stakeholders.

**Dataset Overview:**
Business Goal: ${metadata.businessGoal}

**Analysis Conducted:**
KPIs Measured: ${plan.kpis.map(k => k.name).join(", ")}
Hypotheses Tested: ${plan.theses.map(t => t.hypothesis).join("; ")}

**Detailed Analysis Results:**
${executionResults.fullText}

**Your Task:**
Create a concise, actionable executive report with the following sections:

1. **Executive Summary** (2-3 sentences)
   - Most critical findings and their business impact

2. **Key Performance Indicators**
   - Present each KPI with its value and interpretation
   - Highlight whether results are good, concerning, or require action

3. **Critical Insights**
   - Most important findings from the analysis
   - What patterns or trends were discovered
   - What the data reveals about business performance

4. **Actionable Recommendations**
   - Specific, concrete actions based on the data
   - Prioritized by potential impact
   - Include expected outcomes

5. **Areas of Concern** (if any)
   - Issues that need immediate attention
   - Risks identified in the data

**Style Guidelines:**
- Use clear, non-technical language
- Focus on business impact, not technical details
- Be specific with numbers and percentages
- Make recommendations actionable and concrete
- Keep it concise but comprehensive

Generate the report now:`;

  const result = await streamText({
    model: openai("gpt-5"),
    prompt,
  });

  return result.textStream;
}
