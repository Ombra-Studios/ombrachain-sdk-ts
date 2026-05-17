# @ombrachain/sdk

Official TypeScript SDK for **OmbraChain** — Proof of AI Tokens Used blockchain with native AI compute pool.

[![npm version](https://img.shields.io/npm/v/@ombrachain/sdk.svg)](https://npmjs.com/package/@ombrachain/sdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Full-stack client for Node, browser, Deno, Bun:
- REST clients for all mainnet endpoints (chain, wallet, tasks, miners, tokenomics, analytics)
- Wallet (BIP39 + HD derivation `m/44'/7777'/0'/0/*` + Ed25519)
- Tx builders for all 11 tx types (TRANSFER, TASK_SUBMIT, MINER_REGISTER, BURN, …)
- EncryptedStorage (AES-256-GCM + PBKDF2 100k iter)
- WebSocket + SSE streaming with auto-reconnect

## Install

```bash
npm install @ombrachain/sdk
# or
pnpm add @ombrachain/sdk
# or
yarn add @ombrachain/sdk
```

Optional peer deps (only for Node ≤19 without `--experimental-fetch`/`WebSocket`):
```bash
pnpm add eventsource ws
```

## Quick start

### 1. Check balance

```ts
import { OmbraClient } from "@ombrachain/sdk";

const client = new OmbraClient({ endpoint: "https://api.ombra-net.com" });
const { balance, nonce } = await client.chain.getAccount("5bb5c50f185363cf913f93a18c6837c20d720a69");
console.log("balance (micro-OMBRA):", balance, "nonce:", nonce);
```

### 2. Create wallet + send OMBRA

```ts
import { OmbraClient, Wallet } from "@ombrachain/sdk";

const client = new OmbraClient({ endpoint: "https://api.ombra-net.com" });

const wallet = Wallet.generate();           // new BIP39 12-word
console.log("address:", wallet.address);
console.log("mnemonic (BACKUP!):", wallet.mnemonic);

// SAU import existing
const wallet = Wallet.fromMnemonic("twelve word mnemonic ...");

// High-level send (auto-nonce + sign + broadcast)
const { ok, hash } = await client.send({
  wallet,
  to: "abc...",
  amount: 1_000_000n,   // 1 OMBRA (in micro-OMBRA, BigInt)
  fee: 10_000n,         // 0.01 OMBRA minimum
});
console.log("tx hash:", hash);
```

### 3. Submit AI task

```ts
const { taskId, txHash } = await client.submitTask({
  wallet,
  prompt: "Explain Proof of AI Tokens Used in 100 words",
  taskType: "chat",
  fee: 500_000n,        // 0.5 OMBRA minimum for tasks
});

// Poll for result
let task;
do {
  await new Promise((r) => setTimeout(r, 5000));
  task = await client.tasks.getDetailed(taskId);
  console.log("status:", task.status);
} while (task.status === "pending" || task.status === "in_progress");

console.log("result:", task.result);
```

### 4. Subscribe to new blocks (SSE)

```ts
const sub = await client.events.subscribeChain();
sub.on("block", (evt) => {
  if (evt.type === "block") {
    console.log("new block:", evt.block.index, "tx count:", evt.block.txs.length);
  }
});

// Later
sub.close();
```

### 5. WebSocket subscribe to mempool

```ts
const ws = client.ws();
await ws.connect();

const sub = ws.subscribe({ channel: "mempool" }, (msg) => {
  console.log("mempool event:", msg);
});

// Later
sub.unsubscribe();
ws.close();
```

### 6. Encrypted wallet storage

```ts
import { Wallet, EncryptedStorage } from "@ombrachain/sdk";

// Browser
const storage = new EncryptedStorage({ kind: "localStorage", key: "ombra:wallet" });

// Node
const storage = new EncryptedStorage({ kind: "fs", path: "./wallet.enc" });

const wallet = Wallet.generate();
await storage.save(wallet, "user-password-123");

// Later (other session)
const loaded = await storage.load("user-password-123");
console.log(loaded.address);
```

## API surface

### `OmbraClient`

| Property | Type | Use |
|---|---|---|
| `chain` | `ChainRest` | height, stats, blocks, tx, account, search, fee-estimate, submitTx |
| `wallet` | `WalletRest` | balance lookup |
| `tasks` | `TasksRest` | submit, get, active, list |
| `miners` | `MinersRest` | list, get, getByAddress |
| `mempool` | `MempoolRest` | pending snapshot |
| `tokenomics` | `TokenomicsRest` | supply, holders, distribution |
| `analytics` | `AnalyticsRest` | overview, heatmap |
| `events` | `SseEvents` | SSE subscribe chain/mempool |
| `ws()` | `WsClient` | WebSocket subscribe channels |
| `send(opts)` | high-level | autopulează nonce + sign + broadcast TRANSFER |
| `submitTask(opts)` | high-level | autopulează nonce + UUID + sign + broadcast TASK_SUBMIT |

### `Wallet`

| Method | Description |
|---|---|
| `Wallet.generate(words?)` | Generate BIP39 12/24-word wallet |
| `Wallet.fromMnemonic(m, idx?)` | Import from mnemonic (HD index optional) |
| `Wallet.fromPrivateKey(hex)` | Import from raw private key (no recovery) |
| `Wallet.random()` | Random keypair without mnemonic (ad-hoc) |
| `Wallet.validateMnemonic(m)` | Check BIP39 validity |
| `wallet.sign(bytes)` | Ed25519 sign → hex |
| `wallet.signText(str)` | Sign UTF-8 text |
| `Wallet.verify(msg, sig, pubkey)` | Verify signature |
| `Wallet.deriveAddress(pubkey)` | sha256(pubkey).slice(0,20) → 40 hex |

### `EncryptedStorage`

| Method | Description |
|---|---|
| `new EncryptedStorage(backend)` | backend = `{ kind: "memory" \| "localStorage" \| "fs", ... }` |
| `storage.save(wallet, pw)` | AES-256-GCM + PBKDF2 100k iter |
| `storage.load(pw)` | Decrypt + return Wallet |
| `storage.exists()` | Check without decrypt |
| `storage.clear()` | Delete blob |

### Tx builders (low-level)

All 11 tx types exposed with same signature as core:

```ts
import {
  buildTransferTx, buildTaskSubmitTx, buildTaskResponseTx,
  buildTaskProgressTx, buildTaskValidateTx, buildTaskRewardTx,
  buildMinerRegisterTx, buildNftSetNameTx, buildNftTransferTx,
  buildBurnTx, buildAttestationRewardTx,
  verifyTx,
} from "@ombrachain/sdk";

const tx = buildTransferTx(from, to, amount, fee, nonce, privateKey);
await client.chain.submitTx(tx);

const result = verifyTx(tx);   // { ok: true } | { ok: false, reason }
```

## Tx types

| Type | Purpose |
|---|---|
| `TRANSFER` | Send OMBRA |
| `TASK_SUBMIT` | User submits AI task |
| `TASK_RESPONSE` | Miner responds |
| `TASK_PROGRESS` | Miner heartbeat |
| `TASK_VALIDATE` | Validator scores |
| `TASK_REWARD` | Reward distribution |
| `MINER_REGISTER` | Register MinerNFT |
| `NFT_SETNAME` | Rename MinerNFT |
| `NFT_TRANSFER` | Transfer MinerNFT |
| `BURN` (v2+) | Proposer burns energy cost |
| `ATTESTATION_REWARD` (v2+) | Pay validator for attestation |

## Constants

```ts
import { MIN_TASK_FEE, MICRO_OMBRA, TOKENS_PER_OMBRA, FEE_SPLIT_V2, TASK_TIMEOUTS } from "@ombrachain/sdk";

MIN_TASK_FEE         // 10_000n micro-OMBRA = 0.01 OMBRA
MICRO_OMBRA          // 1_000_000n (1 OMBRA = 1M micro)
TOKENS_PER_OMBRA     // 1_000_000n (1M AI tokens = 1 OMBRA reward)
FEE_SPLIT_V2         // { miner: 70n, burn: 25n, validator: 5n }
TASK_TIMEOUTS        // { chat: 60_000, code_simple: 120_000, ... }
```

## Error handling

```ts
import { OmbraNetworkError, OmbraApiError } from "@ombrachain/sdk";

try {
  await client.chain.getHeight();
} catch (err) {
  if (err instanceof OmbraApiError) {
    console.error("HTTP", err.status, err.body);
  } else if (err instanceof OmbraNetworkError) {
    console.error("Network down:", err.message);
  }
}
```

## License

MIT © OmbraChain
