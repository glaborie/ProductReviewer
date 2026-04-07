import OpenAI from 'openai';
import config from '../config.js';

const client = new OpenAI({
  baseURL: config.openai.baseURL,
  apiKey: config.openai.apiKey,
});

async function extractFeaturesFromCluster(clusterComments, clusterName) {
  const sampleTexts = clusterComments
    .slice(0, 5)
    .map(c => `- ${c.text}`)
    .join('\n');

  const response = await client.chat.completions.create({
    model: config.openai.model,
    messages: [
      {
        role: 'system',
        content:
          'You are a product manager analyzing user feedback. Extract actionable items from the comments. ' +
          'Return a JSON object with a "features" array. Each item must have: ' +
          'name (string), description (string), ' +
          'type ("Bug" | "Improvement" | "Feature Request"), ' +
          'priority ("High" | "Medium" | "Low").',
      },
      {
        role: 'user',
        content:
          `Theme: "${clusterName}"\n\nComments:\n${sampleTexts}\n\n` +
          'Extract up to 3 actionable features or issues from these comments.',
      },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.5,
  });

  try {
    const parsed = JSON.parse(response.choices[0].message.content);
    return Array.isArray(parsed.features) ? parsed.features : [];
  } catch {
    return [];
  }
}

export async function identifyFeatures(comments, clusterNames) {
  // Group comments by cluster ID
  const clusterMap = new Map();
  for (const comment of comments) {
    if (!clusterMap.has(comment.clusterId)) {
      clusterMap.set(comment.clusterId, []);
    }
    clusterMap.get(comment.clusterId).push(comment);
  }

  const allFeatures = [];
  const seen = new Set();
  const clusterIds = [...clusterMap.keys()];

  for (let i = 0; i < clusterIds.length; i++) {
    const clusterId = clusterIds[i];
    const clusterComments = clusterMap.get(clusterId);
    const clusterName = clusterNames[clusterId] || `Cluster ${clusterId}`;

    console.log(`  [${i + 1}/${clusterIds.length}] Extracting features from "${clusterName}"...`);
    const features = await extractFeaturesFromCluster(clusterComments, clusterName);
    console.log(`    → found ${features.length} feature(s)`);

    for (const feature of features) {
      const key = feature.name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        allFeatures.push({ ...feature, clusters: [clusterId] });
      } else {
        // Feature already exists — note that this cluster also mentions it
        const existing = allFeatures.find(f => f.name.toLowerCase() === key);
        if (existing && !existing.clusters.includes(clusterId)) {
          existing.clusters.push(clusterId);
        }
      }
    }
  }

  return allFeatures;
}