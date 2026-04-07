import OpenAI from 'openai';
import config from '../config.js';

const client = new OpenAI({
  baseURL: config.openai.baseURL,
  apiKey: config.openai.apiKey,
});

async function generateResponse(comment, relatedFeatures) {
  const featureContext =
    relatedFeatures.length > 0
      ? '\n\nRelated improvements in progress:\n' +
        relatedFeatures.map(f => `- ${f.name}: ${f.description}`).join('\n')
      : '';

  const response = await client.chat.completions.create({
    model: config.openai.model,
    messages: [
      {
        role: 'system',
        content:
          'You are a thoughtful customer support representative for Jarvis, an AI assistant product. ' +
          'Write empathetic, professional responses to user feedback. ' +
          'Keep responses to 2-3 sentences. Sign off as "The Jarvis Team".',
      },
      {
        role: 'user',
        content:
          `Write a response to this ${comment.category} feedback:\n\n"${comment.text}"` +
          featureContext,
      },
    ],
    temperature: 0.7,
    max_tokens: 200,
  });

  return response.choices[0].message.content.trim();
}

export async function generateResponses(comments, features) {
  const results = [];

  for (let i = 0; i < comments.length; i++) {
    const comment = comments[i];
    console.log(`  [${i + 1}/${comments.length}] Responding to ${comment.category} comment (cluster ${comment.clusterId})...`);

    const relatedFeatures = features.filter(f =>
      f.clusters.includes(comment.clusterId)
    );

    const responseText = await generateResponse(comment, relatedFeatures);
    results.push({ ...comment, response: responseText });
    console.log(`    → done`);
  }

  return results;
}