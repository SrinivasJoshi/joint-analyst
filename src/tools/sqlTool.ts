import { tool } from "ai";
import { z } from "zod";
import { Client } from "pg";

export const createSQLTool = (pgClient: Client, tableName: string, rowLimit: number = 100) => {
  return tool({
    description: `Execute a SQL query on the "${tableName}" table. Always wrap column names in double quotes. Query results are limited to ${rowLimit} rows.`,
    parameters: z.object({
      query: z.string().describe("The SQL query to execute. Use double quotes for column names.")
    }),
    execute: async ({ query }) => {
      // Add LIMIT clause if not present to prevent overwhelming responses
      let limitedQuery = query.trim();
      if (!limitedQuery.toLowerCase().includes('limit')) {
        limitedQuery = `${limitedQuery} LIMIT ${rowLimit}`;
      }

      const res = await pgClient.query(limitedQuery);
      return {
        rows: res.rows,
        rowCount: res.rowCount,
        limitApplied: rowLimit
      };
    },
  });
};
