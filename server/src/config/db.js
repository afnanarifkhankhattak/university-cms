import mongoose from 'mongoose';
import { env } from './env.js';

const globalForMongoose = globalThis;

if (!globalForMongoose.__cmsMongooseCache) {
  globalForMongoose.__cmsMongooseCache = { conn: null, promise: null };
}

export const connectDB = async () => {
  const cache = globalForMongoose.__cmsMongooseCache;

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cache.conn) {
    return cache.conn;
  }

  if (!cache.promise) {
    cache.promise = mongoose.connect(env.mongoUri).then((m) => m.connection);
  }

  try {
    cache.conn = await cache.promise;
    console.log(
      `MongoDB Atlas connected: ${cache.conn.host} (DB: ${cache.conn.name})`
    );
    return cache.conn;
  } catch (error) {
    cache.promise = null;
    console.error('MongoDB Atlas connection failed:', error.message);
    if (process.env.VERCEL !== '1') {
      process.exit(1);
    }
    throw error;
  }
};