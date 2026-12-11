const { MongoClient } = require('mongodb');
const { MONGO_URI, MONGO_DB } = require('../config/env');

let client;
let db;

async function connectMongo() {
  if (db) return db;
  client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  db = client.db(MONGO_DB);
  return db;
}

function getDb() {
  if (!db) throw new Error('MongoDB not connected');
  return db;
}

function col(name) { return getDb().collection(name); }

async function ping() {
  const d = await connectMongo();
  await d.command({ ping: 1 });
}

async function closeMongo() {
  if (client) await client.close();
  client = undefined; db = undefined;
}

module.exports = { connectMongo, getDb, col, ping, closeMongo };
