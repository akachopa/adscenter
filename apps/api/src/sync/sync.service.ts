import { Injectable, Logger } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { Platform } from "@prisma/client";
import { PrismaService } from "../prisma.service";
import { ConnectorRegistry } from "../connectors/registry";
import { TokenEncryption } from "../common/encryption";
import { DemoAdsConnector } from "../connectors/demo.connector";
import type { AdsConnector, CanonicalMetricRow } from "../connectors/types";
import { ConnectorError } from "../connectors/types";
import { deriveMetrics } from "@adscenter/shared";

@Injectable()
export class SyncService {
  private log = new Logger(SyncService.name);
  constructor(
    private prisma: PrismaService,
    private registry: ConnectorRegistry,
    private encryption: TokenEncryption,
    @InjectQueue("integration.sync.entities") private entitiesQ: Queue,
  ) {}

  connectorFor(integration: {
    platform: Platform;
    accessTokenEncrypted?: string | null;
    refreshTokenEncrypted?: string | null;
    metadataJson?: unknown;
    externalBusinessId?: string | null;
  }): AdsConnector {
    const meta = (integration.metadataJson || {}) as Record<string, unknown>;
    const ctx = {
      accessToken: integration.accessTokenEncrypted ? this.safeDecrypt(integration.accessTokenEncrypted) : undefined,
      refreshToken: integration.refreshTokenEncrypted ? this.safeDecrypt(integration.refreshTokenEncrypted) : undefined,
      metadata: meta,
      externalBusinessId: integration.externalBusinessId || undefined,
    };
    if (meta.demo || integration.platform === "DEMO" || (!ctx.accessToken && process.env.ENABLE_DEMO_MODE === "true")) {
      return new DemoAdsConnector(ctx);
    }
    return this.registry.createOwned(integration.platform, ctx);
  }

  private safeDecrypt(v: string) {
    try {
      return this.encryption.decrypt(v);
    } catch {
      return undefined;
    }
  }

  async enqueueInitial(integrationId: string) {
    await this.entitiesQ.add("initial", { integrationId }, { removeOnComplete: 100, attempts: 3, backoff: { type: "exponential", delay: 5000 } });
  }

  async runInitial(integrationId: string) {
    const integration = await this.prisma.integration.findUnique({
      where: { id: integrationId },
      include: { adAccounts: true },
    });
    if (!integration) return;
    await this.prisma.integration.update({
      where: { id: integrationId },
      data: { status: "SYNCING", lastSyncAt: new Date() },
    });
    const job = await this.prisma.syncJob.create({
      data: {
        integrationId,
        type: "INITIAL",
        status: "RUNNING",
        startedAt: new Date(),
        requestedFrom: new Date(Date.now() - (((integration.metadataJson as any)?.demo ? 90 : 30) * 86400000)),
        requestedTo: new Date(),
      },
    });
    let received = 0;
    let inserted = 0;
    try {
      const connector = this.connectorFor(integration);
      const selected = integration.adAccounts.filter((a) => a.selected);
      const accounts = selected.length ? selected : await this.discoverAndSave(integration.id, connector);
      const days = (integration.metadataJson as any)?.demo ? 90 : 30;
      for (const account of accounts) {
        const r = await this.syncAccount(integration.workspaceId, integration.platform, account.id, account.externalId, connector, days);
        received += r.received;
        inserted += r.inserted;
      }
      const health = await connector.validateConnection();
      await this.prisma.integration.update({
        where: { id: integrationId },
        data: {
          status: "READY",
          lastSuccessAt: new Date(),
          lastSyncAt: new Date(),
          healthStatus: health.status as any,
          healthScore: health.ok ? 100 : 70,
        },
      });
      await this.prisma.syncJob.update({
        where: { id: job.id },
        data: { status: "SUCCESS", finishedAt: new Date(), recordsReceived: received, recordsInserted: inserted },
      });
    } catch (e) {
      const code = e instanceof ConnectorError ? e.code : "UNKNOWN";
      this.log.warn(`sync failed ${integrationId}: ${e}`);
      await this.prisma.integration.update({
        where: { id: integrationId },
        data: {
          status: "ERROR",
          lastErrorAt: new Date(),
          lastErrorCode: code,
          lastErrorMessage: String(e).slice(0, 500),
          healthStatus: "FAILED",
        },
      });
      await this.prisma.syncJob.update({
        where: { id: job.id },
        data: { status: "FAILED", finishedAt: new Date(), errorCode: code, errorMessage: String(e).slice(0, 500) },
      });
    }
  }

  async discoverAndSave(integrationId: string, connector: AdsConnector) {
    const integration = await this.prisma.integration.findUnique({ where: { id: integrationId } });
    if (!integration) return [];
    const accounts = await connector.listAccounts();
    const saved: Awaited<ReturnType<PrismaService["adAccount"]["upsert"]>>[] = [];
    for (const a of accounts) {
      const row = await this.prisma.adAccount.upsert({
        where: {
          platform_externalId_integrationId: {
            platform: integration.platform,
            externalId: a.externalId,
            integrationId,
          },
        },
        create: {
          integrationId,
          platform: integration.platform,
          externalId: a.externalId,
          name: a.name,
          currency: a.currency || "IDR",
          timezone: a.timezone || "Asia/Jakarta",
          status: a.status || "ACTIVE",
          metadataJson: a.metadata as any,
          selected: true,
        },
        update: { name: a.name, status: a.status || "ACTIVE" },
      });
      saved.push(row);
    }
    return saved;
  }

  async syncAccount(
    workspaceId: string,
    platform: Platform,
    adAccountId: string,
    externalAccountId: string,
    connector: AdsConnector,
    days: number,
  ) {
    let received = 0;
    let inserted = 0;
    const camps = await connector.syncCampaigns(externalAccountId);
    received += camps.result.received;
    const campMap = new Map<string, string>();
    for (const c of camps.items) {
      const row = await this.prisma.campaign.upsert({
        where: { adAccountId_externalId: { adAccountId, externalId: c.externalId } },
        create: {
          adAccountId,
          platform,
          externalId: c.externalId,
          name: c.name,
          objective: c.objective,
          status: c.status,
          buyingType: c.buyingType,
          dailyBudget: c.dailyBudget ?? undefined,
          lifetimeBudget: c.lifetimeBudget ?? undefined,
          startAt: c.startAt ?? undefined,
          endAt: c.endAt ?? undefined,
          rawJson: c.raw as any,
        },
        update: {
          name: c.name,
          status: c.status,
          objective: c.objective,
          dailyBudget: c.dailyBudget ?? undefined,
        },
      });
      campMap.set(c.externalId, row.id);
      inserted++;
    }
    const groups = await connector.syncAdGroups(externalAccountId);
    received += groups.result.received;
    const groupMap = new Map<string, string>();
    for (const g of groups.items) {
      const campaignId = campMap.get(g.campaignExternalId);
      if (!campaignId) continue;
      const row = await this.prisma.adGroup.upsert({
        where: { campaignId_externalId: { campaignId, externalId: g.externalId } },
        create: {
          campaignId,
          externalId: g.externalId,
          name: g.name,
          status: g.status,
          optimizationGoal: g.optimizationGoal,
          bidStrategy: g.bidStrategy,
          budget: g.budget ?? undefined,
          rawJson: g.raw as any,
        },
        update: { name: g.name, status: g.status },
      });
      groupMap.set(g.externalId, row.id);
      inserted++;
    }
    const ads = await connector.syncAds(externalAccountId);
    received += ads.result.received;
    const adMap = new Map<string, string>();
    for (const a of ads.items) {
      const adGroupId = groupMap.get(a.adGroupExternalId);
      if (!adGroupId) continue;
      let creativeId: string | undefined;
      if (a.creative) {
        const cr = await this.prisma.creative.upsert({
          where: { platform_externalId: { platform, externalId: a.creative.externalId } },
          create: {
            platform,
            workspaceId,
            externalId: a.creative.externalId,
            type: a.creative.type,
            title: a.creative.title,
            body: a.creative.body,
            cta: a.creative.cta,
            mediaUrl: a.creative.mediaUrl,
            thumbnailUrl: a.creative.thumbnailUrl,
            destinationUrl: a.creative.destinationUrl,
          },
          update: { title: a.creative.title, body: a.creative.body, thumbnailUrl: a.creative.thumbnailUrl },
        });
        creativeId = cr.id;
      }
      const row = await this.prisma.ad.upsert({
        where: { adGroupId_externalId: { adGroupId, externalId: a.externalId } },
        create: {
          adGroupId,
          creativeId,
          externalId: a.externalId,
          name: a.name,
          status: a.status,
          landingPageUrl: a.landingPageUrl,
          rawJson: a.raw as any,
        },
        update: { name: a.name, status: a.status, creativeId },
      });
      adMap.set(a.externalId, row.id);
      inserted++;
    }
    const to = new Date();
    const from = new Date(Date.now() - days * 86400000);
    const metrics = await connector.syncMetrics({ accountId: externalAccountId, from, to });
    received += metrics.result.received;
    for (const m of metrics.items) {
      await this.upsertMetric(workspaceId, platform, adAccountId, campMap, groupMap, adMap, m);
      inserted++;
    }
    return { received, inserted };
  }

  async upsertMetric(
    workspaceId: string,
    platform: Platform,
    adAccountId: string,
    campMap: Map<string, string>,
    groupMap: Map<string, string>,
    adMap: Map<string, string>,
    m: CanonicalMetricRow,
  ) {
    const derived = deriveMetrics(m);
    let campaignId: string | undefined;
    let adGroupId: string | undefined;
    let adId: string | undefined;
    let entityId = m.entityExternalId;
    if (m.entityType === "CAMPAIGN") {
      campaignId = campMap.get(m.entityExternalId);
      entityId = campaignId || m.entityExternalId;
    } else if (m.entityType === "AD_GROUP") {
      adGroupId = groupMap.get(m.entityExternalId);
      entityId = adGroupId || m.entityExternalId;
    } else if (m.entityType === "AD") {
      adId = adMap.get(m.entityExternalId);
      entityId = adId || m.entityExternalId;
    } else {
      entityId = adAccountId;
    }
    const date = new Date(m.date + "T00:00:00.000Z");
    await this.prisma.metricDaily.upsert({
      where: {
        platform_entityType_entityId_date_breakdownHash: {
          platform,
          entityType: m.entityType,
          entityId,
          date,
          breakdownHash: "none",
        },
      },
      create: {
        workspaceId,
        platform,
        adAccountId,
        campaignId,
        adGroupId,
        adId,
        entityType: m.entityType,
        entityId,
        date,
        currency: m.currency || "IDR",
        originalCurrency: m.currency || "IDR",
        originalSpend: derived.spend ?? undefined,
        spend: derived.spend ?? undefined,
        impressions: derived.impressions ?? undefined,
        reach: derived.reach ?? undefined,
        frequency: derived.frequency ?? undefined,
        clicks: derived.clicks ?? undefined,
        linkClicks: derived.linkClicks ?? undefined,
        ctr: derived.ctr ?? undefined,
        cpc: derived.cpc ?? undefined,
        cpm: derived.cpm ?? undefined,
        conversions: derived.conversions ?? undefined,
        conversionValue: derived.conversionValue ?? undefined,
        cpa: derived.cpa ?? undefined,
        roas: derived.roas ?? undefined,
        leads: derived.leads ?? undefined,
        purchases: derived.purchases ?? undefined,
        videoViews: derived.videoViews ?? undefined,
        platformAttributedConversion: derived.conversions ?? undefined,
        platformAttributedValue: derived.conversionValue ?? undefined,
        rawMetricsJson: m.raw as any,
        sourceDate: m.date,
        sourceTimezone: m.sourceTimezone,
        workspaceTimezone: "Asia/Jakarta",
      },
      update: {
        spend: derived.spend ?? undefined,
        impressions: derived.impressions ?? undefined,
        clicks: derived.clicks ?? undefined,
        conversions: derived.conversions ?? undefined,
        conversionValue: derived.conversionValue ?? undefined,
        ctr: derived.ctr ?? undefined,
        cpc: derived.cpc ?? undefined,
        cpm: derived.cpm ?? undefined,
        cpa: derived.cpa ?? undefined,
        roas: derived.roas ?? undefined,
        reach: derived.reach ?? undefined,
        frequency: derived.frequency ?? undefined,
        leads: derived.leads ?? undefined,
        purchases: derived.purchases ?? undefined,
        videoViews: derived.videoViews ?? undefined,
        updatedAt: new Date(),
      },
    });
  }
}
