import { fetchJSON, type FetchOptions } from "./http.js";
import type { MinerNFT } from "../types.js";

export class MinersRest {
  constructor(private opts: FetchOptions) {}

  list(): Promise<MinerNFT[]> {
    return fetchJSON("/api/miners", this.opts);
  }

  get(nftId: string): Promise<MinerNFT> {
    return fetchJSON(`/api/miners/${nftId}`, this.opts);
  }

  getByAddress(address: string): Promise<MinerNFT> {
    return fetchJSON(`/api/miners/by-address/${address}`, this.opts);
  }
}
