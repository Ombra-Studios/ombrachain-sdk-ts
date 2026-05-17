import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils";
import { ed25519 } from "@noble/curves/ed25519";
import { sign, verify, deriveAddress } from "../crypto/keys.js";
import type {
  BaseTx,
  Transaction,
  TransferTx,
  TaskSubmitTx,
  TaskResponseTx,
  TaskProgressTx,
  TaskValidateTx,
  TaskRewardTx,
  MinerRegisterTx,
  NftSetNameTx,
  NftTransferTx,
  BurnTx,
  AttestationRewardTx,
  TaskType,
} from "./types.js";
import { TASK_TIMEOUTS, MIN_TASK_FEE } from "./types.js";

function hashTx(fields: Record<string, unknown>): string {
  return bytesToHex(sha256(new TextEncoder().encode(JSON.stringify(fields, txReplacer))));
}

function txReplacer(_key: string, value: unknown): unknown {
  if (typeof value === "bigint") return value.toString();
  return value;
}

function publicKeyFromPrivate(privateKeyHex: string): string {
  return bytesToHex(ed25519.getPublicKey(hexToBytes(privateKeyHex)));
}

function signAndFinalize<T extends Record<string, unknown>>(
  base: T,
  privateKey: string
): T & { hash: string; signature: string; publicKey: string } {
  const publicKey = publicKeyFromPrivate(privateKey);
  const withPub = { ...base, publicKey } as T & { publicKey: string };
  const hash = hashTx(withPub);
  const signature = sign(new TextEncoder().encode(hash), privateKey);
  return { ...withPub, hash, signature };
}

/**
 * Verifică integritatea unei tranzacții semnate:
 *   1. from === deriveAddress(publicKey) — semnatarul e proprietarul adresei
 *   2. hash recomputat == tx.hash — payload nu a fost modificat
 *   3. signature Ed25519 e validă peste hash — provenance dovedită
 *
 * NU verifică nonce-ul sau balanța — astea se verifică la apply în chain.
 */
export function verifyTx(tx: Transaction): { ok: true } | { ok: false; reason: string } {
  if (!tx.publicKey || !tx.signature || !tx.hash || !tx.from) {
    return { ok: false, reason: "Câmp lipsă (publicKey/signature/hash/from)" };
  }
  if (tx.from !== deriveAddress(tx.publicKey)) {
    return { ok: false, reason: "from nu derivă din publicKey (impersonare)" };
  }
  // Re-hash fără signature/hash și verifică match
  const { signature: _sig, hash: _h, ...payload } = tx as Transaction & { signature: string; hash: string };
  const expectedHash = hashTx(payload as Record<string, unknown>);
  if (expectedHash !== tx.hash) {
    return { ok: false, reason: "Hash incorect (payload modificat)" };
  }
  if (!verify(new TextEncoder().encode(tx.hash), tx.signature, tx.publicKey)) {
    return { ok: false, reason: "Semnătură Ed25519 invalidă" };
  }
  return { ok: true };
}

export function buildTransferTx(
  from: string,
  to: string,
  amount: bigint,
  fee: bigint,
  nonce: number,
  privateKey: string
): TransferTx {
  const base = { type: "TRANSFER" as const, from, to, amount, fee, nonce, timestamp: Date.now() };
  return signAndFinalize(base, privateKey) as TransferTx;
}

export function buildTaskSubmitTx(
  from: string,
  taskId: string,
  taskType: TaskType,
  prompt: string,
  fee: bigint,
  nonce: number,
  privateKey: string
): TaskSubmitTx {
  if (fee < MIN_TASK_FEE) throw new Error(`Fee minim: ${MIN_TASK_FEE} micro-OMBRA`);
  const timeoutMs = TASK_TIMEOUTS[taskType];
  const base = { type: "TASK_SUBMIT" as const, from, taskId, taskType, prompt, fee, timeoutMs, nonce, timestamp: Date.now() };
  return signAndFinalize(base, privateKey) as TaskSubmitTx;
}

export function buildTaskResponseTx(
  from: string,
  taskId: string,
  minerId: string,
  content: string,
  nonce: number,
  privateKey: string,
  meta?: {
    thinking?: string;
    model?: string;
    tokensIn?: number;
    tokensOut?: number;
    thinkingTokens?: number;
    durationMs?: number;
  }
): TaskResponseTx {
  const contentHash = bytesToHex(sha256(new TextEncoder().encode(content)));
  const base = {
    type: "TASK_RESPONSE" as const,
    from,
    taskId,
    minerId,
    contentHash,
    content,
    nonce,
    timestamp: Date.now(),
    ...(meta?.thinking ? { thinking: meta.thinking } : {}),
    ...(meta?.model ? { model: meta.model } : {}),
    ...(meta?.tokensIn !== undefined ? { tokensIn: meta.tokensIn } : {}),
    ...(meta?.tokensOut !== undefined ? { tokensOut: meta.tokensOut } : {}),
    ...(meta?.thinkingTokens !== undefined ? { thinkingTokens: meta.thinkingTokens } : {}),
    ...(meta?.durationMs !== undefined ? { durationMs: meta.durationMs } : {}),
  };
  return signAndFinalize(base, privateKey) as TaskResponseTx;
}

export function buildTaskProgressTx(
  from: string,
  taskId: string,
  minerId: string,
  message: string,
  nonce: number,
  privateKey: string
): TaskProgressTx {
  const base = { type: "TASK_PROGRESS" as const, from, taskId, minerId, message, nonce, timestamp: Date.now() };
  return signAndFinalize(base, privateKey) as TaskProgressTx;
}

export function buildMinerRegisterTx(
  from: string,
  _publicKey: string, // ignorat — derivat din privateKey în signAndFinalize. Păstrat în signatură pentru backward compat.
  name: string,
  capabilities: TaskType[],
  modelInfo: string,
  nonce: number,
  privateKey: string
): MinerRegisterTx {
  const base = { type: "MINER_REGISTER" as const, from, name, capabilities, modelInfo, nonce, timestamp: Date.now() };
  return signAndFinalize(base, privateKey) as MinerRegisterTx;
}

export function buildTaskValidateTx(
  from: string,
  taskId: string,
  validatorAddress: string,
  scores: Array<{ minerId: string; score: number; reasoning: string }>,
  bestMinerId: string,
  nonce: number,
  privateKey: string,
  meta?: {
    validatorModel?: string;
    judgeRawOutput?: string;
    validatorThinking?: string;
    durationMs?: number;
  }
): TaskValidateTx {
  const base = {
    type: "TASK_VALIDATE" as const,
    from,
    taskId,
    validatorAddress,
    scores,
    bestMinerId,
    nonce,
    timestamp: Date.now(),
    ...(meta?.validatorModel ? { validatorModel: meta.validatorModel } : {}),
    ...(meta?.judgeRawOutput ? { judgeRawOutput: meta.judgeRawOutput } : {}),
    ...(meta?.validatorThinking ? { validatorThinking: meta.validatorThinking } : {}),
    ...(meta?.durationMs !== undefined ? { durationMs: meta.durationMs } : {}),
  };
  return signAndFinalize(base, privateKey) as TaskValidateTx;
}

export function buildTaskRewardTx(
  from: string,
  taskId: string,
  rewards: Array<{ address: string; amount: bigint; reason: "miner" | "proposer" | "validator" | "treasury" | "burn" }>,
  nonce: number,
  privateKey: string
): TaskRewardTx {
  const base = { type: "TASK_REWARD" as const, from, taskId, rewards, nonce, timestamp: Date.now() };
  return signAndFinalize(base, privateKey) as TaskRewardTx;
}

// ── v2 builders ──

export function buildBurnTx(
  from: string,
  amount: bigint,
  blockIndex: number,
  tokensConsumed: number,
  nonce: number,
  privateKey: string
): BurnTx {
  const base = {
    type: "BURN" as const,
    from,
    amount,
    reason: "block_energy" as const,
    blockIndex,
    tokensConsumed,
    nonce,
    timestamp: Date.now(),
  };
  return signAndFinalize(base, privateKey) as BurnTx;
}

export function buildAttestationRewardTx(
  from: string,
  validatorAddress: string,
  amount: bigint,
  blockIndex: number,
  attestationHash: string,
  nonce: number,
  privateKey: string
): AttestationRewardTx {
  const base = {
    type: "ATTESTATION_REWARD" as const,
    from,
    validatorAddress,
    amount,
    blockIndex,
    attestationHash,
    nonce,
    timestamp: Date.now(),
  };
  return signAndFinalize(base, privateKey) as AttestationRewardTx;
}

export function buildNftSetNameTx(
  from: string,
  minerId: string,
  newName: string,
  nonce: number,
  privateKey: string
): NftSetNameTx {
  const base = { type: "NFT_SETNAME" as const, from, minerId, newName, nonce, timestamp: Date.now() };
  return signAndFinalize(base, privateKey) as NftSetNameTx;
}

export function buildNftTransferTx(
  from: string,
  minerId: string,
  to: string,
  nonce: number,
  privateKey: string
): NftTransferTx {
  const base = { type: "NFT_TRANSFER" as const, from, minerId, to, nonce, timestamp: Date.now() };
  return signAndFinalize(base, privateKey) as NftTransferTx;
}
