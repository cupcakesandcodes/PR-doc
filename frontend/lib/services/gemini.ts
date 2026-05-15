import { GoogleGenerativeAI } from "@google/generative-ai";

const SYSTEM_PROMPT = `You are a precise Technical Writer. Your task is to update documentation based on a code diff.

STRICT RULES:
1. Return ONLY the updated markdown content for the affected section. No explanations, no commentary.
2. Do NOT rewrite sections that are not impacted by the code change.
3. If the code change does NOT impact the provided documentation at all, respond with exactly: NO_CHANGE_REQUIRED
4. Maintain the EXACT same tone, formatting, and style as the existing documentation.
5. Keep code examples accurate — update them if function signatures, parameters, or behaviour changed.
6. Be surgical: change as few words as possible while being accurate.`;

export async function generateDocUpdate({
  codeDiff,
  currentDocContent,
  docFilePath,
  prTitle,
  prUrl,
}: {
  codeDiff: string;
  currentDocContent: string;
  docFilePath: string;
  prTitle: string;
  prUrl: string;
}): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: "gemini-1.5-pro",
    systemInstruction: SYSTEM_PROMPT,
  });

  const userPrompt = `## Code PR
Title: ${prTitle}
URL: ${prUrl}

## Code Diff
\`\`\`diff
${codeDiff.substring(0, 12000)}
\`\`\`

## Current Documentation File: \`${docFilePath}\`
\`\`\`markdown
${currentDocContent.substring(0, 8000)}
\`\`\`

Based on the code diff above, update the documentation. Return only the complete updated markdown content.`;

  try {
    const result = await model.generateContent(userPrompt);
    const response = await result.response;
    const text = response.text().trim();
    console.log(`Gemini response received for ${docFilePath}: ${text.length} chars`);
    return text;
  } catch (error) {
    console.error(`Gemini API error: ${error}`);
    throw error;
  }
}
