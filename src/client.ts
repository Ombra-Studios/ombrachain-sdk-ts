import type { OmbraClientOptions, TxSubmitResult } from "./types.js";
import type { FetchOptions } from "./rest/http.js";
import { ChainRest } from "./rest/chain.js";
import { WalletRest } from "./rest/wallet.js";
import { TasksRest } from "./rest/tasks.js";
import { MinersRest } from "./rest/miners.js";
import { MempoolRest } from "./rest/mempool.js";
import { TokenomicsRest } from "./rest/tokenomics.js";
import { AnalyticsRest } from "./rest/analytics.js";
import { SseEvents } from "./stream/sse.js";
import { WsClient } from "./stream/ws.js";
import { sendTransfer, submitTask, type SendTransferOpts, type SubmitTaskOpts } from "./tx/send.js";

/**
 * Client OmbraChain — facade pentru REST + SSE + WebSocket.
 *
 * ```ts
 * import { OmbraClient, Wallet } from "@ombrachain/sdk";
 *
 * const c = new OmbraClient({ endpoint: "https://api.ombra-net.com" });
 * const { height } = await c.chain.getHeight();
 *
 * const w = Wallet.generate();
 * const { txHash } = await c.send({ wallet: w, to: "...", amount: 1_000_000n, fee: 10_000n });
 *
 * const events = await c.events.subscribeChain();
 * events.on("block", (e) => console.log("new block:", e.block.index));
 * ```
 */
export class OmbraClient {
  readonly chain: ChainRest;
  readonly wallet: WalletRest;
  readonly tasks: TasksRest;
  readonly miners: MinersRest;
  readonly mempool: MempoolRest;
  readonly tokenomics: TokenomicsRest;
  readonly analytics: AnalyticsRest;
  readonly events: SseEvents;

  private opts: FetchOptions;
  private wsClient: WsClient | null = null;

  constructor(opts: OmbraClientOptions) {
    if (!opts.endpoint) throw new Error("OmbraClient: endpoint obligatoriu");
    this.opts = {
      endpoint: opts.endpoint,
      ...(opts.apiKey !== undefined ? { apiKey: opts.apiKey } : {}),
      ...(opts.timeoutMs !== undefined ? { timeoutMs: opts.timeoutMs } : {}),
      ...(opts.retries !== undefined ? { retries: opts.retries } : {}),
    };
    this.chain = new ChainRest(this.opts);
    this.wallet = new WalletRest(this.opts);
    this.tasks = new TasksRest(this.opts);
    this.miners = new MinersRest(this.opts);
    this.mempool = new MempoolRest(this.opts);
    this.tokenomics = new TokenomicsRest(this.opts);
    this.analytics = new AnalyticsRest(this.opts);
    this.events = new SseEvents(this.opts.endpoint);
  }

  /** Send OMBRA (high-level: auto-nonce + sign + broadcast). */
  send(opts: SendTransferOpts): Promise<TxSubmitResult> {
    return sendTransfer(this.chain, opts);
  }

  /** Submit AI task (high-level: auto-nonce + UUID + sign + broadcast). */
  submitTask(opts: SubmitTaskOpts): Promise<{ taskId: string; txHash: string }> {
    return submitTask(this.chain, opts);
  }

  /** Lazy WebSocket client (creat la prima utilizare). */
  ws(): WsClient {
    if (!this.wsClient) {
      this.wsClient = new WsClient({ endpoint: this.opts.endpoint });
    }
    return this.wsClient;
  }

  /** Închide toate conexiunile (WS). */
  close(): void {
    this.wsClient?.close();
    this.wsClient = null;
  }
}
