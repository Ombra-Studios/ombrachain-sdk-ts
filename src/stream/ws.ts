// WebSocket client cu auto-reconnect exponential backoff + replay subscriptions.

import type { WsChannel, WsMessage, WsSubscribeParams } from "./types.js";

type WebSocketCtor = new (url: string) => WebSocket;

async function getWebSocket(): Promise<WebSocketCtor> {
  if (typeof globalThis.WebSocket !== "undefined") {
    return globalThis.WebSocket as unknown as WebSocketCtor;
  }
  try {
    const mod = await import("ws");
    return (mod.default ?? mod) as unknown as WebSocketCtor;
  } catch {
    throw new Error(
      "WebSocket indisponibil. În Node ≥18 cu --no-experimental-websocket, instalează `ws` ca peer dep: pnpm add ws"
    );
  }
}

export type WsListener = (msg: WsMessage) => void;

export interface WsClientOpts {
  endpoint: string;
  /** Auto-reconnect on disconnect (default: true). */
  autoReconnect?: boolean;
  /** Min reconnect delay ms (default: 1000). */
  minReconnectMs?: number;
  /** Max reconnect delay ms (default: 30000). */
  maxReconnectMs?: number;
}

export class WsClient {
  private ws: WebSocket | null = null;
  private subs: Map<string, WsSubscribeParams> = new Map();
  private listeners: Set<WsListener> = new Set();
  private reconnectAttempt = 0;
  private closed = false;
  private opts: Required<WsClientOpts>;

  constructor(opts: WsClientOpts) {
    this.opts = {
      endpoint: opts.endpoint,
      autoReconnect: opts.autoReconnect ?? true,
      minReconnectMs: opts.minReconnectMs ?? 1_000,
      maxReconnectMs: opts.maxReconnectMs ?? 30_000,
    };
  }

  async connect(): Promise<void> {
    const Ctor = await getWebSocket();
    const url = this.opts.endpoint.replace(/^http/, "ws").replace(/\/$/, "") + "/api/ws";
    this.ws = new Ctor(url);
    this.ws.addEventListener("open", () => {
      this.reconnectAttempt = 0;
      // Replay subscriptions
      for (const params of this.subs.values()) this.sendSubscribe(params);
    });
    this.ws.addEventListener("message", (ev: MessageEvent) => {
      try {
        const msg = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString()) as WsMessage;
        for (const l of this.listeners) l(msg);
      } catch {
        // ignore non-JSON frames
      }
    });
    this.ws.addEventListener("close", () => {
      if (this.closed || !this.opts.autoReconnect) return;
      const delay = Math.min(
        this.opts.maxReconnectMs,
        this.opts.minReconnectMs * Math.pow(2, this.reconnectAttempt)
      );
      this.reconnectAttempt++;
      setTimeout(() => {
        if (!this.closed) void this.connect();
      }, delay);
    });
  }

  /** Subscribe la un channel. Returnează un handle cu unsubscribe(). */
  subscribe(params: WsSubscribeParams, listener?: WsListener): { unsubscribe: () => void } {
    const key = subKey(params);
    this.subs.set(key, params);
    if (listener) this.listeners.add(listener);
    if (this.ws?.readyState === 1 /* OPEN */) this.sendSubscribe(params);
    return {
      unsubscribe: () => {
        this.subs.delete(key);
        if (listener) this.listeners.delete(listener);
        if (this.ws?.readyState === 1) {
          this.ws.send(JSON.stringify({ action: "unsubscribe", ...params }));
        }
      },
    };
  }

  /** Asculta TOATE mesajele primite. */
  onMessage(listener: WsListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  close(): void {
    this.closed = true;
    this.ws?.close();
    this.ws = null;
    this.subs.clear();
    this.listeners.clear();
  }

  private sendSubscribe(params: WsSubscribeParams): void {
    this.ws?.send(JSON.stringify({ action: "subscribe", ...params }));
  }
}

function subKey(p: WsSubscribeParams): string {
  return `${p.channel}:${p.address ?? ""}:${p.minerId ?? ""}`;
}

export type { WsChannel };
