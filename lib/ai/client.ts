import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  baseURL: process.env.ANTHROPIC_BASE_URL,
});

export const AI_MODEL = process.env.ANTHROPIC_MODEL || 'MiniMax-M2.7';

export async function createAIClient() {
  return anthropic;
}

export const defaultClient = anthropic;
