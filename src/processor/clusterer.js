import OpenAI from 'openai';
import config from '../config.js';
import { cosineSimilarity } from '../utils.js';

const client = new OpenAI({
  baseURL: config.openai.baseURL,
  apiKey: config.openai.apiKey,
});

async function getEmbedding(text) {
  const response = await client.embeddings.create({
    model: config.openai.embedding.model,
    input: text,
    encoding_format: 'float',
  });
  return response.data[0].embedding;
}

async function generateEmbeddings(comments) {
  const results = [];
  for (let i = 0; i < comments.length; i++) {
    process.stdout.write(`\r  Generating embedding ${i + 1}/${comments.length}...`);
    const embedding = await getEmbedding(comments[i].text);
    results.push({ ...comments[i], embedding });
  }
  console.log('\r  Done!                                          ');
  return results;
}

function performClustering(commentsWithEmbeddings) {
  const { similarityThreshold } = config.processor.clustering;
  const clusters = [];

  for (const comment of commentsWithEmbeddings) {
    let assigned = false;

    for (const cluster of clusters) {
      const similarity = cosineSimilarity(comment.embedding, cluster.centroid);

      if (similarity >= similarityThreshold) {
        // Add to this cluster and update the centroid (running average)
        const n = cluster.comments.length;
        cluster.centroid = cluster.centroid.map(
          (v, i) => (v * n + comment.embedding[i]) / (n + 1)
        );
        cluster.comments.push(comment);
        assigned = true;
        break;
      }
    }

    if (!assigned) {
      // No similar cluster found — start a new one
      clusters.push({
        id: clusters.length + 1,
        centroid: [...comment.embedding],
        comments: [comment],
      });
    }
  }

  return clusters;
}

async function generateClusterName(cluster) {
  const sampleTexts = cluster.comments
    .slice(0, 5)
    .map(c => `- ${c.text}`)
    .join('\n');

  const response = await client.chat.completions.create({
    model: config.openai.model,
    messages: [
      {
        role: 'system',
        content:
          'You identify common themes in product feedback. ' +
          'Respond with only a short theme label (3-5 words). No punctuation.',
      },
      {
        role: 'user',
        content: `What is the common theme in these comments?\n${sampleTexts}`,
      },
    ],
    temperature: 0.3,
    max_tokens: 20,
  });

  return response.choices[0].message.content.trim();
}

export async function clusterComments(comments) {
  console.log('  Generating embeddings...');
  const withEmbeddings = await generateEmbeddings(comments);

  console.log('  Clustering by semantic similarity...');
  const clusters = performClustering(withEmbeddings);

  console.log('  Naming clusters...');
  const clusterNames = {};
  for (const cluster of clusters) {
    clusterNames[cluster.id] = await generateClusterName(cluster);
  }

  // Attach cluster IDs to comments
  const clustered = withEmbeddings.map(comment => {
    const cluster = clusters.find(cl =>
      cl.comments.some(c => c.id === comment.id)
    );
    return { ...comment, clusterId: cluster?.id ?? 0 };
  });

  return { clustered, clusterNames };
}