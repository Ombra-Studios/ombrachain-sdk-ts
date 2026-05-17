import { fetchJSON, type FetchOptions } from "./http.js";
import type { MempoolSnapshot } from "../types.js";

export class MempoolRest {
  constructor(private opts: FetchOptions) {}

  get(): Promise<MempoolSnapshot> {
    return fetchJSON("/api/mempool", this.opts);
  }
}
