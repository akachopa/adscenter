import type { CanonicalMetrics } from "@adscenter/shared";
import type { ConnectorErrorCode, Platform } from "@adscenter/shared";

export interface ConnectionHealth {
  ok: boolean;
  status: "HEALTHY" | "DEGRADED" | "AUTH_REQUIRED" | "RATE_LIMITED" | "FAILED" | "UNKNOWN";
  checks: Array<{ name: string; ok: boolean; detail?: string }>;
  latencyMs?: number;
}

export interface ExternalAdAccount {
  externalId: string;
  name: string;
  currency?: string;
  timezone?: string;
  status?: string;
  metadata?: Record<string, unknown>;
}

export interface SyncResult {
  received: number;
  inserted: number;
  updated: number;
  errorCode?: ConnectorErrorCode;
  errorMessage?: string;
}

export interface MetricsSyncInput {
  accountId: string;
  from: Date;
  to: Date;
}

export interface AuthRefreshResult {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
}

export interface CanonicalCampaign {
  externalId: string;
  name: string;
  objective?: string;
  status: string;
  buyingType?: string;
  dailyBudget?: number | null;
  lifetimeBudget?: number | null;
  startAt?: Date | null;
  endAt?: Date | null;
  raw?: unknown;
}

export interface CanonicalAdGroup {
  campaignExternalId: string;
  externalId: string;
  name: string;
  status: string;
  optimizationGoal?: string;
  bidStrategy?: string;
  budget?: number | null;
  raw?: unknown;
}

export interface CanonicalAd {
  adGroupExternalId: string;
  externalId: string;
  name: string;
  status: string;
  landingPageUrl?: string;
  creative?: {
    externalId: string;
    type?: string;
    title?: string;
    body?: string;
    cta?: string;
    mediaUrl?: string;
    thumbnailUrl?: string;
    destinationUrl?: string;
  };
  raw?: unknown;
}

export interface CanonicalMetricRow extends CanonicalMetrics {
  entityType: "ACCOUNT" | "CAMPAIGN" | "AD_GROUP" | "AD";
  entityExternalId: string;
  date: string;
  currency?: string;
  sourceTimezone?: string;
  raw?: Record<string, unknown>;
}

export interface AdsConnector {
  platform: Platform;
  validateConnection(): Promise<ConnectionHealth>;
  listAccounts(): Promise<ExternalAdAccount[]>;
  syncCampaigns(accountId: string): Promise<{ items: CanonicalCampaign[]; result: SyncResult }>;
  syncAdGroups(accountId: string): Promise<{ items: CanonicalAdGroup[]; result: SyncResult }>;
  syncAds(accountId: string): Promise<{ items: CanonicalAd[]; result: SyncResult }>;
  syncCreatives(accountId: string): Promise<SyncResult>;
  syncMetrics(input: MetricsSyncInput): Promise<{ items: CanonicalMetricRow[]; result: SyncResult }>;
  refreshAuth?(): Promise<AuthRefreshResult>;
}

export interface SearchAdvertiserInput {
  query: string;
  country?: string;
}

export interface SearchAdsInput {
  advertiserId?: string;
  keyword?: string;
  country?: string;
  from?: string;
  to?: string;
}

export interface PublicAd {
  externalId: string;
  advertiserName?: string;
  title?: string;
  body?: string;
  cta?: string;
  creativeType?: string;
  creativeUrl?: string;
  snapshotUrl?: string;
  startAt?: string;
  endAt?: string;
  country?: string;
  metadata?: Record<string, unknown>;
}

export interface PublicAdsConnector {
  platform: Platform;
  searchAdvertisers(input: SearchAdvertiserInput): Promise<{ name: string; externalId: string }[]>;
  searchAds(input: SearchAdsInput): Promise<PublicAd[]>;
  getAdDetails(id: string): Promise<PublicAd | null>;
}

export class ConnectorError extends Error {
  constructor(
    public code: ConnectorErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ConnectorError";
  }
}

export interface ConnectorContext {
  accessToken?: string;
  refreshToken?: string;
  metadata?: Record<string, unknown>;
  externalBusinessId?: string;
}
