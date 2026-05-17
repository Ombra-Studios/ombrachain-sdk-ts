// Re-export tx types din core
export type {
  TaskType,
  TxType,
  BaseTx,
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
  Transaction,
} from "./_core/transactions/types.js";

export {
  TASK_TIMEOUTS,
  MIN_TASK_FEE,
  MICRO_OMBRA,
  TOKENS_PER_OMBRA,
  FEE_SPLIT_V2,
} from "./_core/transactions/types.js";

// ── API response shapes ──

export interface BlockSummary {
  index: number;
  hash: string;
  prevHash: string;
  timestamp: number;
  proposer: string;
  txCount: number;
}

export interface BlockDetail extends BlockSummary {
  txRoot: string;
  stateRoot: string;
  txs: unknown[];
  tokensBurned?: string;
  tokensConsumed?: string;
  attestations?: Array<{
    validatorAddress: string;
    signature: string;
    publicKey: string;
  }>;
}

export interface ChainStats {
  height: number;
  latestBlockHash: string;
  totalMiners: number;
  recentTxCount: number;
  recentRewards: string;
  activeProposers: number;
  p2pPeers: number;
}

export interface AccountView {
  address: string;
  balance: string;
  balanceOmbra?: number;
  nonce: number;
  isMiner?: boolean;
  miner?: MinerNFT;
  recentTxs?: unknown[];
}

export interface MinerNFT {
  nftId: string;
  owner: string;
  publicKey: string;
  name: string;
  capabilities: string[];
  modelInfo: string;
  reputationScore: number;
  tasksCompleted: number;
  registeredAt: number;
}

export interface TaskView {
  taskId: string;
  taskType: string;
  status: "pending" | "in_progress" | "completed" | "failed" | "timeout";
  prompt?: string;
  fee?: string;
  submitter?: string;
  responseCount?: number;
  result?: string;
  responses?: unknown[];
  validate?: unknown;
  reward?: unknown;
  timeline?: Array<{ timestamp: number; event: string }>;
  createdAt?: number;
}

export interface FeeEstimate {
  low: string;
  medium: string;
  high: string;
  sample: number;
}

export interface SupplyInfo {
  totalEmitted: string;
  circulating: string;
  blocksProduced: number;
  rewardPerBlock: string;
}

export interface Holder {
  address: string;
  balance: string;
  percentage: number;
}

export interface HoldersResponse {
  holders: Holder[];
  totalHolders: number;
  totalSupply: string;
}

export interface MempoolSnapshot {
  pending: unknown[];
  total: number;
}

export interface SearchResult {
  type: "block" | "address" | "tx";
  data: unknown;
}

export interface TxSubmitResult {
  ok: boolean;
  hash: string;
}

// ── SDK config ──

export interface OmbraClientOptions {
  endpoint: string;
  apiKey?: string;
  timeoutMs?: number;
  retries?: number;
}
