import { fetchJSON, type FetchOptions } from "./http.js";
import type {
  BlockSummary,
  BlockDetail,
  ChainStats,
  AccountView,
  FeeEstimate,
  SearchResult,
  TxSubmitResult,
} from "../types.js";

export class ChainRest {
  constructor(private opts: FetchOptions) {}

  getHeight(): Promise<{ height: number; latestBlock: BlockSummary | null }> {
    return fetchJSON("/api/chain/height", this.opts);
  }

  getStats(): Promise<ChainStats> {
    return fetchJSON("/api/chain/stats", this.opts);
  }

  getBlocks(
    params: { limit?: number; offset?: number } = {}
  ): Promise<{ blocks: BlockSummary[]; total: number; offset: number; limit: number }> {
    const q = new URLSearchParams();
    if (params.limit != null) q.set("limit", String(params.limit));
    if (params.offset != null) q.set("offset", String(params.offset));
    const qs = q.toString() ? `?${q.toString()}` : "";
    return fetchJSON(`/api/chain/blocks${qs}`, this.opts);
  }

  getBlock(index: number): Promise<BlockDetail> {
    return fetchJSON(`/api/chain/block/${index}`, this.opts);
  }

  getTx(hash: string): Promise<unknown> {
    return fetchJSON(`/api/chain/tx/${hash}`, this.opts);
  }

  getAccount(address: string): Promise<AccountView> {
    return fetchJSON(`/api/chain/account/${address}`, this.opts);
  }

  search(query: string): Promise<SearchResult> {
    return fetchJSON(`/api/chain/search/${encodeURIComponent(query)}`, this.opts);
  }

  getFeeEstimate(): Promise<FeeEstimate> {
    return fetchJSON("/api/chain/fee-estimate", this.opts);
  }

  /** Submit a signed transaction. Tx must contain { hash, signature, publicKey } from a builder. */
  submitTx(tx: Record<string, unknown>): Promise<TxSubmitResult> {
    return fetchJSON("/api/chain/tx", this.opts, {
      method: "POST",
      body: JSON.stringify(tx, bigintReplacer),
    });
  }
}

function bigintReplacer(_key: string, value: unknown): unknown {
  if (typeof value === "bigint") return value.toString();
  return value;
}
