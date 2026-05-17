import type { BlockSummary, BlockDetail } from "../types.js";

/** Event-uri emise pe SSE `/api/chain/events`. */
export type ChainEvent =
  | { type: "hello"; height: number; latestBlock: BlockSummary | null }
  | { type: "block"; block: BlockDetail }
  | { type: "ping"; ts: number };

/** Event-uri emise pe SSE `/api/mempool/events`. */
export type MempoolEvent =
  | { type: "hello"; pending: number }
  | { type: "snapshot"; pending: number; ts: number };

/** Channel-uri WebSocket. */
export type WsChannel = "blocks" | "txs" | "mempool";

export interface WsSubscribeParams {
  channel: WsChannel;
  address?: string;
  minerId?: string;
}

export interface WsMessage {
  type: string;
  [key: string]: unknown;
}
