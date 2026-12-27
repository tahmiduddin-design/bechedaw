import "dotenv/config";
import { MongoClient } from "mongodb";

let mongoClient = null;
let clientPromise = null;

export function getMongoClient() {
  if (clientPromise) return clientPromise;
  if (!mongoClient) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error(
        "Missing MONGODB_URI. Copy .env.example to .env and fill it in.",
      );
    }
    mongoClient = globalThis.__bechedawMongoClient ?? new MongoClient(uri);
    globalThis.__bechedawMongoClient = mongoClient;
  }
  clientPromise = mongoClient.connect();
  globalThis.__bechedawMongoClientPromise = clientPromise;
  clientPromise.catch(() => {
    clientPromise = null;
    globalThis.__bechedawMongoClientPromise = null;
  });
  return clientPromise;
}

export async function getDb() {
  const client = await getMongoClient();
  return client.db(process.env.MONGODB_DB_NAME || undefined);
}

export async function closeMongoClient() {
  if (clientPromise) {
    try {
      await clientPromise;
    } catch {}
  }
  clientPromise = null;
  globalThis.__bechedawMongoClientPromise = null;
  if (mongoClient) await mongoClient.close();
}
