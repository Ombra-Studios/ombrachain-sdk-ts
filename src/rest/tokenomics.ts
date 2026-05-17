import { fetchJSON, type FetchOptions } from "./http.js";
import type { SupplyInfo, HoldersResponse } from "../types.js";

export interface Distribution {
  buckets: Record<string, number>;
  totalAddresses: number;
}

export class TokenomicsRest {
  constructor(private opts: FetchOptions) {}

  getSupply(): Promise<SupplyInfo> {
    return fetchJSON("/api/tokenomics/supply", this.opts);
  }

  getHolders(limit = 100): Promise<HoldersResponse> {
    return fetchJSON(`/api/tokenomics/holders?limit=${limit}`, this.opts);
  }

  getDistribution(): Promise<Distribution> {
    return fetchJSON("/api/tokenomics/distribution", this.opts);
  }
}
