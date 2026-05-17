// SSE client cu detectare automată EventSource (browser) vs polyfill Node (`eventsource` peerDep).

import type { ChainEvent, MempoolEvent } from "./types.js";

type EventSourceCtor = new (url: string, init?: object) => EventSource;

async function getEventSource(): Promise<EventSourceCtor> {
  if (typeof globalThis.EventSource !== "undefined") {
    return globalThis.EventSource as unknown as EventSourceCtor;
  }
  // Node: dynamic import peer dep
  try {
    const mod = await import("eventsource");
    return (mod.default ?? mod) as unknown as EventSourceCtor;
  } catch {
    throw new Error(
      "EventSource indisponibil. În Node ≥18, instalează `eventsource` ca peer dep: pnpm add eventsource"
    );
  }
}

export type SseEventListener<T> = (event: T) => void;

export class SseSubscription<T> {
  private es: EventSource | null = null;
  private listeners: Map<string, Set<SseEventListener<T>>> = new Map();
  private closed = false;

  constructor(private url: string) {}

  async start(): Promise<void> {
    const Ctor = await getEventSource();
    this.es = new Ctor(this.url);
    this.es.onmessage = (e: MessageEvent) => this.dispatch("message", e.data);
    this.es.onerror = (e: Event) => this.dispatch("error", e);
    // Custom event types
    for (const evtName of this.listeners.keys()) {
      this.es.addEventListener(evtName, (e: MessageEvent) => this.dispatch(evtName, e.data));
    }
  }

  on(evtName: string, listener: SseEventListener<T>): this {
    if (!this.listeners.has(evtName)) this.listeners.set(evtName, new Set());
    this.listeners.get(evtName)!.add(listener);
    if (this.es && evtName !== "message" && evtName !== "error") {
      this.es.addEventListener(evtName, (e: MessageEvent) => this.dispatch(evtName, e.data));
    }
    return this;
  }

  off(evtName: string, listener: SseEventListener<T>): this {
    this.listeners.get(evtName)?.delete(listener);
    return this;
  }

  close(): void {
    this.closed = true;
    this.es?.close();
    this.es = null;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  private dispatch(evtName: string, raw: unknown): void {
    if (this.closed) return;
    const listeners = this.listeners.get(evtName);
    if (!listeners) return;
    let payload: unknown = raw;
    if (typeof raw === "string") {
      try {
        payload = JSON.parse(raw);
      } catch {
        // raw text
      }
    }
    for (const l of listeners) l(payload as T);
  }
}

export class SseEvents {
  constructor(private endpoint: string) {}

  /** Subscribe la /api/chain/events — hello, block, ping. */
  async subscribeChain(): Promise<SseSubscription<ChainEvent>> {
    const sub = new SseSubscription<ChainEvent>(
      `${this.endpoint.replace(/\/$/, "")}/api/chain/events`
    );
    await sub.start();
    return sub;
  }

  /** Subscribe la /api/mempool/events — hello, snapshot. */
  async subscribeMempool(): Promise<SseSubscription<MempoolEvent>> {
    const sub = new SseSubscription<MempoolEvent>(
      `${this.endpoint.replace(/\/$/, "")}/api/mempool/events`
    );
    await sub.start();
    return sub;
  }
}
