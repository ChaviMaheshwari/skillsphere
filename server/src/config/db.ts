import dns from 'dns';
import mongoose from 'mongoose';
import { config } from './index';

let listenersAttached = false;

function attachConnectionListeners(): void {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    const { host, name } = mongoose.connection;
    console.log(`MongoDB connected: ${host} (database: ${name})`);
  });

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.');
  });
}

/**
 * On Windows, Node's c-ares DNS resolver can default to 127.0.0.1, causing
 * querySrv ECONNREFUSED errors for mongodb+srv:// URIs. If only loopback DNS
 * servers are configured, configure public DNS resolvers for SRV lookup.
 */
function ensureSrvDnsResolution(uri: string): void {
  if (!uri.startsWith('mongodb+srv://')) return;
  const currentServers = dns.getServers();
  const onlyLoopback =
    currentServers.length === 0 ||
    currentServers.every((s) => s === '127.0.0.1' || s === '::1');
  if (onlyLoopback) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
}

/**
 * Establishes and awaits the centralized MongoDB connection using Mongoose.
 * Guards against duplicate connections if already connected or connecting.
 */
export async function connectDB(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (mongoose.connection.readyState === 2) {
    await mongoose.connection.asPromise();
    return mongoose;
  }

  const uri = config.mongodbUri;
  if (!uri || !uri.trim()) {
    throw new Error('MONGODB_URI is not configured in environment variables.');
  }

  ensureSrvDnsResolution(uri);
  attachConnectionListeners();

  try {
    await mongoose.connect(uri, {
      dbName: 'skillsphere_submission',
    });
    return mongoose;
  } catch (err: any) {
    console.error('Failed to connect to MongoDB:', err?.message || err);
    throw err;
  }
}

export default connectDB;
