export const QUEUE_NAMES = [
  "integration.sync.entities",
  "integration.sync.metrics",
  "integration.sync.creatives",
  "integration.refresh_token",
  "integration.health_check",
  "integration.backfill",
  "competitor.sync",
  "analytics.aggregate",
  "ai.generate_insight",
  "alert.evaluate",
  "report.generate",
] as const;

export type QueueName = (typeof QUEUE_NAMES)[number];
