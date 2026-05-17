import {
  buildTransferTx,
  buildTaskSubmitTx,
} from "../_core/transactions/builder.js";

/** UUID v4 cross-platform (Node ≥19 + browser). Fallback Math.random pentru runtime-uri vechi. */
function randomUUID(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  // Fallback (NU cryptographic-grade, dar util pentru ID-uri)
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
import type { ChainRest } from "../rest/chain.js";
import type { Wallet } from "../wallet/wallet.js";
import type { TaskType } from "../types.js";
import type { TxSubmitResult } from "../types.js";

export interface SendTransferOpts {
  wallet: Wallet;
  to: string;
  amount: bigint;
  fee: bigint;
  /** Override nonce; dacă lipsește, se cere de la chain. */
  nonce?: number;
}

export interface SubmitTaskOpts {
  wallet: Wallet;
  prompt: string;
  taskType: TaskType;
  fee: bigint;
  /** Optional custom task ID (default = random UUID). */
  taskId?: string;
  /** Override nonce; dacă lipsește, se cere de la chain. */
  nonce?: number;
}

/**
 * High-level transfer:
 *   1. fetch nonce curent al wallet-ului din chain
 *   2. build + sign tx
 *   3. POST /api/chain/tx
 *   4. returnează { ok, hash }
 */
export async function sendTransfer(
  chain: ChainRest,
  opts: SendTransferOpts
): Promise<TxSubmitResult> {
  const nonce = opts.nonce ?? (await fetchNonce(chain, opts.wallet.address));
  const tx = buildTransferTx(
    opts.wallet.address,
    opts.to,
    opts.amount,
    opts.fee,
    nonce,
    opts.wallet.privateKey
  );
  return chain.submitTx(tx as unknown as Record<string, unknown>);
}

/**
 * High-level task submit:
 *   1. fetch nonce + generate taskId UUID
 *   2. build + sign TASK_SUBMIT tx
 *   3. POST /api/chain/tx
 *   4. returnează { taskId, txHash }
 */
export async function submitTask(
  chain: ChainRest,
  opts: SubmitTaskOpts
): Promise<{ taskId: string; txHash: string }> {
  const nonce = opts.nonce ?? (await fetchNonce(chain, opts.wallet.address));
  const taskId = opts.taskId ?? randomUUID();
  const tx = buildTaskSubmitTx(
    opts.wallet.address,
    taskId,
    opts.taskType,
    opts.prompt,
    opts.fee,
    nonce,
    opts.wallet.privateKey
  );
  const res = await chain.submitTx(tx as unknown as Record<string, unknown>);
  return { taskId, txHash: res.hash };
}

/**
 * Raw submit pentru orice tipuri custom (BURN, ATTESTATION_REWARD, NFT_*).
 * tx trebuie să fie deja semnată cu un builder din @ombrachain/sdk/tx.
 */
export async function submitTaskRaw(
  chain: ChainRest,
  signedTx: Record<string, unknown>
): Promise<TxSubmitResult> {
  return chain.submitTx(signedTx);
}

async function fetchNonce(chain: ChainRest, address: string): Promise<number> {
  const acc = await chain.getAccount(address);
  return acc.nonce;
}
