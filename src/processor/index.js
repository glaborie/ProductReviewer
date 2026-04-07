import { categorizeComments } from './categorizer.js';
import { clusterComments } from './clusterer.js';
import { identifyFeatures } from './featureId.js';
import { generateResponses } from './responder.js';

export async function processComments(comments) {
  console.log('Step 1: Analyzing sentiment...');
  const categorized = await categorizeComments(comments);

  console.log('Step 2: Clustering with embeddings...');
  const { clustered, clusterNames } = await clusterComments(categorized);

  console.log('Step 3: Extracting features...');
  const features = await identifyFeatures(clustered, clusterNames);
  console.log(`  Identified ${features.length} feature(s)/issue(s)`);

  console.log('Step 4: Generating responses...');
  const withResponses = await generateResponses(clustered, features);

  const categories = withResponses.reduce((acc, c) => {
    acc[c.category] = (acc[c.category] || 0) + 1;
    return acc;
  }, {});

  return {
    metadata: {
      totalComments: comments.length,
      processedAt: new Date().toISOString(),
      categories,
      clusters: {
        count: Object.keys(clusterNames).length,
        names: clusterNames,
      },
    },
    comments: withResponses.map(({ embedding, ...rest }) => rest),
    features,
  };
}