import OpenAI from 'openai';
import config from './config.js';

const client = new OpenAI({
  baseURL: config.openai.baseURL,
  apiKey: config.openai.apiKey,
});

export async function generateComments() {
  const comments = [];

  for (let i = 0; i < config.generator.numComments; i++) {
    // Randomly pick a sentiment type and topic for variety
    const type = config.generator.commentTypes[
      Math.floor(Math.random() * config.generator.commentTypes.length)
    ];
    const topic = config.generator.topics[
      Math.floor(Math.random() * config.generator.topics.length)
    ];

    const response = await client.chat.completions.create({
      model: config.openai.model,
      messages: [
        {
          role: 'system',
          content:
            'You generate realistic product reviews for a fictional AI assistant called "Jarvis". ' +
            'Write authentic reviews that real users would post. Be specific and natural.',
        },
        {
          role: 'user',
          content:
            `Write a single ${type} product review about "${topic}" in 1-2 sentences. ` +
            'Write only the review text, nothing else.',
        },
      ],
      temperature: 0.7,
      max_tokens: 150,
    });

    const text = response.choices[0].message.content.trim();
    comments.push({
      id: `comment-${i + 1}`,
      text,
      timestamp: new Date().toISOString(),
      metadata: { generatedType: type, generatedTopic: topic },
    });

    process.stdout.write(`\r  Generating comment ${i + 1}/${config.generator.numComments}...`);
  }

  console.log('\r  Done!                                          ');
  return comments;
}