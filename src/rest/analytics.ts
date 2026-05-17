import { fetchJSON, type FetchOptions } from "./http.js";

export type AnalyticsRange = "24h" | "7d" | "30d";

export interface AnalyticsOverview {
  blocksPerHour: Array<{ ts: number; count: number }>;
  txVolume: Array<{ ts: number; count: number }>;
  rewardsDistribution: Array<{ category: string; amount: string }>;
}

export interface AnalyticsHeatmap {
  matrix: number[][];
  max: number;
}

export class AnalyticsRest {
  constructor(private opts: FetchOptions) {}

  overview(range: AnalyticsRange = "24h"): Promise<AnalyticsOverview> {
    return fetchJSON(`/api/analytics/overview?range=${range}`, this.opts);
  }

  heatmap(): Promise<AnalyticsHeatmap> {
    return fetchJSON("/api/analytics/heatmap", this.opts);
  }
}
