import { readdir } from 'node:fs/promises';
import mongoose from 'mongoose';
import { env } from '../config/environment.js';

// Add declared indexes without dropping existing indexes or synchronizing the schema.
const modules = new URL('../modules/', import.meta.url);
for (const file of await readdir(modules, { recursive: true })) {
  if (file.endsWith('.model.js')) await import(new URL(file.replaceAll('\\', '/'), modules));
}

try {
  await mongoose.connect(env.MONGODB_URI, { autoIndex: false, serverSelectionTimeoutMS: 10000 });
  for (const model of Object.values(mongoose.models)) {
    if (!model.schema.indexes().length) continue;
    console.info('Creating indexes for', model.collection.name);
    await model.createIndexes();
  }
} finally {
  await mongoose.disconnect();
}
