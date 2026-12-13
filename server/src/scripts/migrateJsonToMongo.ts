import fs from 'fs';
import path from 'path';
import mongoose, { Model } from 'mongoose';
import { connectDB } from '../config/db';
import {
  UserModel,
  JobModel,
  ProposalModel,
  MessageModel,
  ChatContactModel,
  CallHistoryModel,
  PaymentModel,
  ContractModel,
  SubmissionModel,
  NotificationModel,
  InvoiceModel,
  VerificationRequestModel,
  DisputeModel,
  ReviewModel,
  FraudAlertModel,
  WithdrawalRequestModel,
  PlatformSettingsModel,
  AdminStatsModel,
  PortfolioItemModel,
} from '../models/Schemas';

interface MigrationResult {
  collection: string;
  sourceCount: number;
  insertedCount: number;
  skippedCount: number;
  finalMongoCount: number;
}

interface CollectionMapping {
  jsonKey: string;
  model: Model<any>;
  isSingleton?: boolean;
  optional?: boolean;
}

function resolveDatabaseJsonPath(): string {
  const candidates = [
    path.resolve(process.cwd(), 'server/data/database.json'),
    path.resolve(process.cwd(), 'data/database.json'),
    ...(typeof __dirname !== 'undefined'
      ? [
          path.resolve(__dirname, '../../data/database.json'),
          path.resolve(__dirname, '../../../server/data/database.json'),
        ]
      : []),
  ];

  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(
      `Could not locate database.json. Checked: ${candidates.join(', ')}`
    );
  }
  return found;
}

function normalizeRecord(
  jsonKey: string,
  record: Record<string, any>
): Record<string, any> {
  const copy = { ...record };

  if (jsonKey === 'users' && typeof copy.email === 'string') {
    copy.email = copy.email.trim().toLowerCase();
  }

  if ((jsonKey === 'adminStats' || jsonKey === 'platformSettings') && !copy.id) {
    copy.id = 'default';
  }

  return copy;
}

async function migrateCollection(
  mapping: CollectionMapping,
  rawData: Record<string, any>
): Promise<MigrationResult> {
  const { jsonKey, model, isSingleton } = mapping;
  const rawValue = rawData[jsonKey];

  let items: Record<string, any>[] = [];

  if (isSingleton) {
    if (rawValue && typeof rawValue === 'object' && !Array.isArray(rawValue)) {
      items = [rawValue];
    } else if (Array.isArray(rawValue)) {
      items = rawValue;
    }
  } else if (Array.isArray(rawValue)) {
    items = rawValue;
  } else if (rawValue !== undefined && rawValue !== null) {
    throw new Error(
      `Expected array for collection "${jsonKey}" in database.json, received ${typeof rawValue}`
    );
  }

  const sourceCount = items.length;
  let insertedCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < items.length; i++) {
    const rawItem = items[i];
    if (!rawItem || typeof rawItem !== 'object') {
      throw new Error(`Invalid record at "${jsonKey}[${i}]": expected object`);
    }

    const doc = normalizeRecord(jsonKey, rawItem);

    if (!doc.id || typeof doc.id !== 'string') {
      throw new Error(
        `Missing required custom string "id" at "${jsonKey}[${i}]"`
      );
    }

    // Validate against Mongoose schema before upserting
    const instance = new model(doc);
    await instance.validate();

    // Idempotent upsert: only insert when no document with this custom id (or email for users) exists
    const filter =
      jsonKey === 'users' && typeof doc.email === 'string' && doc.email
        ? { $or: [{ id: doc.id }, { email: doc.email }] }
        : { id: doc.id };

    const result = await model.updateOne(
      filter,
      { $setOnInsert: doc },
      { upsert: true }
    );

    if (result.upsertedCount > 0) {
      insertedCount++;
    } else {
      skippedCount++;
    }
  }

  const finalMongoCount = await model.countDocuments();

  return {
    collection: jsonKey,
    sourceCount,
    insertedCount,
    skippedCount,
    finalMongoCount,
  };
}

export async function migrateJsonToMongo(): Promise<MigrationResult[]> {
  const dbJsonPath = resolveDatabaseJsonPath();
  console.log(`Reading JSON database (read-only): ${dbJsonPath}`);

  const rawText = fs.readFileSync(dbJsonPath, 'utf-8');
  const parsedData = JSON.parse(rawText);

  if (!parsedData || typeof parsedData !== 'object' || Array.isArray(parsedData)) {
    throw new Error('database.json root must be a JSON object');
  }

  await connectDB();

  const mappings: CollectionMapping[] = [
    { jsonKey: 'users', model: UserModel },
    { jsonKey: 'jobs', model: JobModel },
    { jsonKey: 'proposals', model: ProposalModel },
    { jsonKey: 'chatMessages', model: MessageModel },
    { jsonKey: 'chatContacts', model: ChatContactModel },
    { jsonKey: 'payments', model: PaymentModel },
    { jsonKey: 'contracts', model: ContractModel },
    { jsonKey: 'submissions', model: SubmissionModel },
    { jsonKey: 'notifications', model: NotificationModel },
    { jsonKey: 'invoices', model: InvoiceModel },
    { jsonKey: 'adminStats', model: AdminStatsModel, isSingleton: true },
    { jsonKey: 'portfolioItems', model: PortfolioItemModel },
    // Optional collections (migrated only if present in database.json)
    { jsonKey: 'callHistory', model: CallHistoryModel, optional: true },
    { jsonKey: 'verificationRequests', model: VerificationRequestModel, optional: true },
    { jsonKey: 'disputes', model: DisputeModel, optional: true },
    { jsonKey: 'reviews', model: ReviewModel, optional: true },
    { jsonKey: 'fraudAlerts', model: FraudAlertModel, optional: true },
    { jsonKey: 'withdrawalRequests', model: WithdrawalRequestModel, optional: true },
    { jsonKey: 'platformSettings', model: PlatformSettingsModel, isSingleton: true, optional: true },
  ];

  const results: MigrationResult[] = [];

  for (const mapping of mappings) {
    if (mapping.optional && parsedData[mapping.jsonKey] === undefined) {
      continue;
    }
    const result = await migrateCollection(mapping, parsedData);
    results.push(result);
  }

  console.log('\n=== SkillSphere JSON -> MongoDB Migration Summary ===');
  for (const r of results) {
    console.log(
      `${r.collection.padEnd(20)} | source: ${String(r.sourceCount).padStart(3)} | inserted: ${String(r.insertedCount).padStart(3)} | skipped/existing: ${String(r.skippedCount).padStart(3)} | mongo total: ${String(r.finalMongoCount).padStart(3)}`
    );
  }
  console.log('=====================================================\n');

  return results;
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  process.argv[1].replace(/\\/g, '/').endsWith('scripts/migrateJsonToMongo.ts');

if (isDirectRun) {
  migrateJsonToMongo()
    .then(async () => {
      await mongoose.disconnect();
      console.log('Migration completed successfully.');
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Migration failed:', err?.message || err);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}
