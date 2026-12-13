import os from 'os';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Each test file gets its own in-memory MongoDB, so tests don't need a
// local Mongo and never touch real data.
let mongo: MongoMemoryServer;

export async function connectTestDb() {
  mongo = await MongoMemoryServer.create();
  // The MongoDB driver (v7) loads 'os' with a dynamic import(), which fails
  // inside Jest and breaks the connection handshake. Passing it in avoids that.
  await mongoose.connect(mongo.getUri(), { runtimeAdapters: { os } });
}

export async function clearTestDb() {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

export async function closeTestDb() {
  await mongoose.disconnect();
  await mongo.stop();
}
