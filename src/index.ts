// Main entry — exports principal
export { OmbraClient } from "./client.js";
export {
  Wallet,
  EncryptedStorage,
  encryptWalletBlob,
  decryptWalletBlob,
  type WalletData,
  type EncryptedBlob,
  type StorageBackend,
} from "./wallet/index.js";

// Tx builders + types (re-export din core)
export {
  buildTransferTx,
  buildTaskSubmitTx,
  buildTaskResponseTx,
  buildTaskProgressTx,
  buildTaskValidateTx,
  buildTaskRewardTx,
  buildMinerRegisterTx,
  buildNftSetNameTx,
  buildNftTransferTx,
  buildBurnTx,
  buildAttestationRewardTx,
  verifyTx,
  sendTransfer,
  submitTask,
  submitTaskRaw,
} from "./tx/index.js";

// Streaming
export {
  SseEvents,
  SseSubscription,
  WsClient,
  type ChainEvent,
  type MempoolEvent,
  type WsChannel,
  type WsSubscribeParams,
  type WsMessage,
  type WsClientOpts,
  type WsListener,
  type SseEventListener,
} from "./stream/index.js";

// Public types
export type {
  OmbraClientOptions,
  TxSubmitResult,
  BlockSummary,
  BlockDetail,
  ChainStats,
  AccountView,
  MinerNFT,
  TaskView,
  FeeEstimate,
  SupplyInfo,
  Holder,
  HoldersResponse,
  MempoolSnapshot,
  SearchResult,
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
} from "./types.js";

export { TASK_TIMEOUTS, MIN_TASK_FEE, MICRO_OMBRA, TOKENS_PER_OMBRA, FEE_SPLIT_V2 } from "./types.js";

// Errors
export { OmbraNetworkError, OmbraApiError } from "./rest/http.js";
