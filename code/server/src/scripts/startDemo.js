import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const database = await MongoMemoryReplSet.create({
  binary: { version: process.env.MONGOMS_VERSION || '8.2.6' },
  replSet: { count: 1 }
});

// Always seed the isolated replica set created by this process.
process.env.MONGODB_URI = database.getUri('techone_demo');
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.PORT = process.env.PORT || '5000';

try {
  const { seedDatabase } = await import('./seed.js');
  await seedDatabase({ disconnect: false });
  await mongoose.disconnect();
  console.log('[Demo] Đã khởi tạo đầy đủ dữ liệu mẫu 6 tầng (bao gồm Shipper, Delivery, Promotions, Loyalty, SAFE->BANK).');
  process.once('SIGINT', async () => {
    await mongoose.disconnect();
    await database.stop();
    process.exit(0);
  });
  await import('../server.js');
} catch (error) {
  await mongoose.disconnect();
  await database.stop();
  throw error;
}
