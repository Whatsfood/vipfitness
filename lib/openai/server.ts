import OpenAI from "openai";

import { getOpenAIApiKey } from "@/lib/env";

export const defaultModel = "gpt-5.4-mini";

export function getOpenAIClient() {
  return new OpenAI({
    apiKey: getOpenAIApiKey(),
  });
}
