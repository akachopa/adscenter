export type PlanId = "STARTER" | "GROWTH" | "AGENCY";

export interface PlanLimits {
  id: PlanId;
  name: string;
  priceMonthlyIdr: number;
  companies: number;
  adAccounts: number;
  historyDays: number;
  syncIntervalMinutes: number;
  aiInsights: boolean;
  alerts: boolean;
  competitorWatch: boolean;
  clientViewer: boolean;
  scheduledReports: boolean;
}

export const PLANS: Record<PlanId, PlanLimits> = {
  STARTER: {
    id: "STARTER",
    name: "Starter",
    priceMonthlyIdr: 0,
    companies: 1,
    adAccounts: 3,
    historyDays: 30,
    syncIntervalMinutes: 1440,
    aiInsights: false,
    alerts: false,
    competitorWatch: false,
    clientViewer: false,
    scheduledReports: false,
  },
  GROWTH: {
    id: "GROWTH",
    name: "Growth",
    priceMonthlyIdr: 499000,
    companies: 5,
    adAccounts: 15,
    historyDays: 365,
    syncIntervalMinutes: 60,
    aiInsights: true,
    alerts: true,
    competitorWatch: true,
    clientViewer: false,
    scheduledReports: true,
  },
  AGENCY: {
    id: "AGENCY",
    name: "Agency",
    priceMonthlyIdr: 1999000,
    companies: 100,
    adAccounts: 200,
    historyDays: 730,
    syncIntervalMinutes: 30,
    aiInsights: true,
    alerts: true,
    competitorWatch: true,
    clientViewer: true,
    scheduledReports: true,
  },
};
