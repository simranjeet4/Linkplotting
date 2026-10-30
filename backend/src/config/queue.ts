import { Queue, QueueEvents, DefaultJobOptions } from 'bullmq';
import { redisConnectionOptions } from './redis.js';
import { config } from './index.js';

export const defaultJobOptions: DefaultJobOptions = {
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 5000,
  },
  removeOnComplete: {
    age: 24 * 3600, // Keep completed jobs for 24 hours
    count: 1000,
  },
  removeOnFail: {
    age: 7 * 24 * 3600, // Keep failed jobs for 7 days
    count: 5000,
  },
};

const queuePrefix = 'linkplotting';

// 1. Discovery Queue: Handles search engine discovery queries, SERP scraping & AI scoring
export const discoveryQueue = new Queue('discovery', {
  connection: redisConnectionOptions,
  prefix: queuePrefix,
  defaultJobOptions,
});

export const discoveryQueueEvents = new QueueEvents('discovery', {
  connection: redisConnectionOptions,
  prefix: queuePrefix,
});

// 2. Monitoring Queue: Verifies live backlinks, checks anchor text, nofollow status, HTTP codes
export const monitoringQueue = new Queue('monitoring', {
  connection: redisConnectionOptions,
  prefix: queuePrefix,
  defaultJobOptions: {
    ...defaultJobOptions,
    attempts: 2,
    backoff: {
      type: 'fixed',
      delay: 10000,
    },
  },
});

export const monitoringQueueEvents = new QueueEvents('monitoring', {
  connection: redisConnectionOptions,
  prefix: queuePrefix,
});

// 3. Report Queue: Generates PDF and CSV reports asynchronously
export const reportQueue = new Queue('report', {
  connection: redisConnectionOptions,
  prefix: queuePrefix,
  defaultJobOptions,
});

export const reportQueueEvents = new QueueEvents('report', {
  connection: redisConnectionOptions,
  prefix: queuePrefix,
});

// 4. Email Queue: Dispatches outreach emails with rate limiting and retry safeguards
export const emailQueue = new Queue('email', {
  connection: redisConnectionOptions,
  prefix: queuePrefix,
  defaultJobOptions: {
    ...defaultJobOptions,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 15000,
    },
  },
});

export const emailQueueEvents = new QueueEvents('email', {
  connection: redisConnectionOptions,
  prefix: queuePrefix,
});

// Helper to gracefully close all queues and events on shutdown
export const closeQueues = async () => {
  await Promise.all([
    discoveryQueue.close(),
    discoveryQueueEvents.close(),
    monitoringQueue.close(),
    monitoringQueueEvents.close(),
    reportQueue.close(),
    reportQueueEvents.close(),
    emailQueue.close(),
    emailQueueEvents.close(),
  ]);
};
