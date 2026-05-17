export type TaskType = "chat" | "code_simple" | "code_agentic" | "image" | "embedding";

export const TASK_TIMEOUTS: Record<TaskType, number> = {
  chat: 60_000,
  code_simple: 120_000,
  code_agentic: 600_000,
  image: 120_000,
  embedding: 30_000,
};

export type TxType =
  | "TRANSFER"
  | "TASK_SUBMIT"
  | "TASK_RESPONSE"
  | "TASK_PROGRESS"
  | "TASK_VALIDATE"
  | "TASK_REWARD"
  | "MINER_REGISTER"
  | "NFT_SETNAME"
  | "NFT_TRANSFER"
  | "BURN"                  // v2 — proposer arde tokens (energy cost)
  | "ATTESTATION_REWARD";   // v2 — proposer plătește validator pentru attestation

export interface BaseTx {
  type: TxType;
  from: string;      // address — trebuie să fie deriveAddress(publicKey)
  publicKey: string; // hex Ed25519 pubkey al semnatarului — necesar pentru verificare
  nonce: number;     // = account.nonce curent (anti-replay)
  timestamp: number;
  signature: string; // hex Ed25519 signature peste hash
  hash: string;      // sha256 al tx fără signature/hash
}

export interface TransferTx extends BaseTx {
  type: "TRANSFER";
  to: string;
  amount: bigint;
  fee: bigint;
}

export interface TaskSubmitTx extends BaseTx {
  type: "TASK_SUBMIT";
  taskId: string;
  taskType: TaskType;
  prompt: string;
  fee: bigint;         // plătit de user în OMBRA
  timeoutMs: number;   // declarat de user, validat de protocol
}

export interface TaskResponseTx extends BaseTx {
  type: "TASK_RESPONSE";
  taskId: string;
  minerId: string;     // NFT id al minerului
  contentHash: string; // sha256(response content)
  content: string;     // răspunsul efectiv on-chain
  thinking?: string;   // extended thinking / chain-of-thought al modelului (dacă disponibil)
  model?: string;      // ex: "claude-opus-4-7", "ollama:llama3.2", "gpt-4o"
  tokensIn?: number;   // input tokens consumate
  tokensOut?: number;  // output tokens (NU include thinking — v2)
  thinkingTokens?: number; // v2 — token-count separat pentru extended thinking
  durationMs?: number; // timp de procesare miner
}

export interface TaskProgressTx extends BaseTx {
  type: "TASK_PROGRESS";
  taskId: string;
  minerId: string;
  message: string;     // heartbeat: "working", "step 2/5", etc.
}

export interface TaskValidateTx extends BaseTx {
  type: "TASK_VALIDATE";
  taskId: string;
  validatorAddress: string;
  scores: Array<{ minerId: string; score: number; reasoning: string }>;
  bestMinerId: string;
  validatorModel?: string;     // modelul folosit ca judecător
  judgeRawOutput?: string;     // output JSON brut al judecătorului (pentru audit)
  validatorThinking?: string;  // extended thinking al judecătorului dacă disponibil
  durationMs?: number;
}

export interface TaskRewardTx extends BaseTx {
  type: "TASK_REWARD";
  taskId: string;
  rewards: Array<{ address: string; amount: bigint; reason: "miner" | "proposer" | "validator" | "treasury" | "burn" }>;
}

export interface MinerRegisterTx extends BaseTx {
  type: "MINER_REGISTER";
  // publicKey-ul vine din BaseTx (semnatarul = minerul care se înregistrează)
  name: string;
  capabilities: TaskType[];
  modelInfo: string;   // ex: "ollama:llama3", "openai:gpt-4o", "anthropic:claude-opus-4"
}

export interface NftSetNameTx extends BaseTx {
  type: "NFT_SETNAME";
  minerId: string;
  newName: string;
}

export interface NftTransferTx extends BaseTx {
  type: "NFT_TRANSFER";
  minerId: string;
  to: string; // noua adresă proprietar
}

// v2 — Proposer arde tokens ca "energy cost" pentru a produce blocul.
// Amount = MAX(MIN_BURN, totalBlockTokens / BURN_DIVISOR), calculat deterministic.
export interface BurnTx extends BaseTx {
  type: "BURN";
  amount: bigint;             // micro-OMBRA arși (din balanța from)
  reason: "block_energy";
  blockIndex: number;          // index blocul pentru care e burn-ul
  tokensConsumed: number;      // total tokens AI în bloc (verificabil)
}

// v2 — Proposer plătește validator-ul pentru attestation
export interface AttestationRewardTx extends BaseTx {
  type: "ATTESTATION_REWARD";
  validatorAddress: string;
  amount: bigint;              // 0.0001 OMBRA fix + share fee (din total)
  blockIndex: number;          // blocul pentru care se atestează
  attestationHash: string;     // ref la attestation efectiv (hash blockHash + validator)
}

export type Transaction =
  | TransferTx
  | TaskSubmitTx
  | TaskResponseTx
  | TaskProgressTx
  | TaskValidateTx
  | TaskRewardTx
  | MinerRegisterTx
  | NftSetNameTx
  | NftTransferTx
  | BurnTx
  | AttestationRewardTx;

// ── v1 (pre-fork) reward split — kept pentru backward compat ──
export const REWARD_SPLIT = {
  miners: 0.70,
  proposer: 0.20,
  validator: 0.05,
  treasury: 0.05,
} as const;

// ── v2 (post-fork) fee split — confirmat de user ──
export const FEE_SPLIT_V2 = {
  miner: 70n,      // 70%
  burn: 25n,       // 25%
  validator: 5n,   // 5%
} as const;

export const MIN_TASK_FEE = 10_000n; // 0.01 OMBRA în micro-OMBRA (1 OMBRA = 1_000_000 micro)
export const MICRO_OMBRA = 1_000_000n;

// ── v2 (post-fork) — tokenomics constants ──
export const TOKENS_PER_OMBRA = 1_000_000n;          // 1M tokens AI = 1 OMBRA
export const MIN_BURN_PER_BLOCK = 10n;                // 0.00001 OMBRA = 10 micro
export const BURN_TOKEN_DIVISOR = 10_000_000n;        // burn = tokens / 10M
export const VALIDATOR_BASE_REWARD = 100n;            // 0.0001 OMBRA per attestation
