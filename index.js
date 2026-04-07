import { mkdir } from 'fs/promises';
import { generateComments } from './src/generator.js';
import { processComments } from './src/processor/index.js';
import { loadJSON, saveJSON } from './src/utils.js';
import config from './src/config.js';

async function main() {
  await mkdir('./data', { recursive: true });

  let comments = loadJSON(config.paths.commentsFile);

  if (!comments) {
    console.log('Generating synthetic product comments...');
    comments = await generateComments();
    saveJSON(config.paths.commentsFile, comments);
    console.log(`Saved ${comments.length} comments\n`);
  } else {
    console.log(`Loaded ${comments.length} existing comments\n`);
  }

  const results = await processComments(comments);
  saveJSON(config.paths.resultsFile, results);

  console.log('\n=== Pipeline Complete ===');
  console.log('Sentiment breakdown:');
  for (const [cat, count] of Object.entries(results.metadata.categories)) {
    console.log(`  ${cat}: ${count}`);
  }
  console.log('\nClusters:');
  for (const [id, name] of Object.entries(results.metadata.clusters.names)) {
    console.log(`  ${id}: ${name}`);
  }
  console.log('\nFeatures/Issues identified:');
  results.features.forEach(f => {
    console.log(`  [${f.priority}] ${f.type}: ${f.name}`);
  });
  console.log(`\nFull results saved to ${config.paths.resultsFile}`);
}

main().catch(console.error);