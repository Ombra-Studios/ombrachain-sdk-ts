import { fetchJSON, type FetchOptions } from "./http.js";

export interface WalletBalance {
  address: string;
  balance: string;
  balanceOmbra: number;
  nonce: number;
}

export class WalletRest {
  constructor(private opts: FetchOptions) {}

  getBalance(address: string): Promise<WalletBalance> {
    return fetchJSON(`/api/wallet/balance/${address}`, this.opts);
  }
}
