import OpenAI from 'openai';
import config from '../config.js';

const client = new OpenAI({
  baseURL: config.openai.baseURL,
  apiKey: config.openai.apiKey,
});

const VALID_CATEGORIES = ['positive', 'negative', 'neutral'];

async function categorizeComment(comment) {
  const response = await client.chat.completions.create({
    model: config.openai.model,
    messages: [
      {
        role: 'system',
        content:
          'You are a sentiment analysis system. Classify the sentiment of product reviews. ' +
          'Respond with exactly one word: positive, negative, or neutral.',
      },
      {
        role: 'user',
        content: comment.text,
      },
    ],
    temperature: 0.1,
    max_tokens: 10,
  });

  const result = response.choices[0].message.content.trim().toLowerCase();
  // Fall back to 'neutral' if the model returns something unexpected
  return VALID_CATEGORIES.includes(result) ? result : 'neutral';
}

export async function categorizeComments(comments) {
  const results = [];

  for (let i = 0; i < comments.length; i++) {
    process.stdout.write(`\r  Categorizing comment ${i + 1}/${comments.length}...`);
    const category = await categorizeComment(comments[i]);
    results.push({ ...comments[i], category });
  }

  console.log('\r  Done!                                          ');
  return results;
}