import {
    secp256k1,
    sha256,
    ripemd160,
    hash256,
    encodeCashAddress,
    decodeCashAddress,
    hexToBin,
    binToHex,
    utf8ToBin,
} from "@bitauth/libauth";
import { Contract, ElectrumNetworkProvider, SignatureTemplate, TransactionBuilder } from "cashscript";

import artifact from "./contracts/atomic.json" assert { type: "json" };

import type {
    AtomicCashSDKOptions,
    LoginResult,
    Network,
    SerializedUnsignedTxTemplate,
    ExecuteResult,
    SwapQuoteParams,
    SwapQuoteResponse,
    SwapParams,
    SwapResponse,
    CreatePoolParams,
    CreatePoolResponse,
    AddLiquidityParams,
    AddLiquidityResponse,
    RemoveLiquidityParams,
    RemoveLiquidityResponse,
    PoolsResponse,
    PoolPriceResponse,
    TokensOverviewResponse,
    TokenDetailResponse,
    PriceHistoryResponse,
    BalancesResponse,
    PortfolioHistoryResponse,
    BalanceHistoryResponse,
    RecordTransactionParams,
    RecentTradesParams,
    TradesResponse,
    VolumeStatsResponse,
    PrepareSendParams,
    PrepareSendResponse,
    BroadcastResponse,
    RegisterPoolParams,
    UserPoolsResponse,
} from "./types.js";

// ─────────────────────────────────────────────────────────────
//  Internal helpers
// ─────────────────────────────────────────────────────────────

/** BCH CashAddress network prefix */
type CashAddressPrefix = "bitcoincash" | "bchtest";

const MAINNET_PREFIX: CashAddressPrefix = "bitcoincash";
const CHIPNET_PREFIX: CashAddressPrefix = "bchtest";

const DEFAULT_BASE_URL: Record<string, string> = {
    mainnet: "https://atomic.cash",
    chipnet: "https://chipnet.atomic.cash",
};

/** hash160: RIPEMD160(SHA256(data)) */
function hash160(data: Uint8Array): Uint8Array {
    return ripemd160.hash(sha256.hash(data));
}

/** Derive a BCH P2PKH address from a raw 32-byte private key. */
function deriveAddress(privateKeyBytes: Uint8Array, prefix: CashAddressPrefix): string {
    const pubKey = secp256k1.derivePublicKeyCompressed(privateKeyBytes);
    if (typeof pubKey === "string") {
        throw new Error(`Failed to derive public key: ${pubKey}`);
    }
    const pkh = hash160(pubKey);
    const result = encodeCashAddress({ prefix, type: "p2pkh", payload: pkh });
    if (typeof result === "string") {
        throw new Error(`Failed to encode CashAddress: ${result}`);
    }
    return result.address;
}

/** Convert a standard P2PKH CashAddress to its token-aware (p2pkhWithTokens) equivalent. */
function toTokenAddress(address: string): string {
    const decoded = decodeCashAddress(address);
    if (typeof decoded === "string") {
        return address;
    }
    if (decoded.type === "p2pkhWithTokens" || decoded.type === "p2shWithTokens") {
        return address;
    }
    const tokenType = decoded.type === "p2sh" ? "p2shWithTokens" : "p2pkhWithTokens";
    const encoded = encodeCashAddress({
        prefix: decoded.prefix,
        type: tokenType as typeof decoded.type,
        payload: decoded.payload,
    });
    if (typeof encoded === "string") {
        return address;
    }
    return encoded.address;
}

/**
 * Parse the raw private key input.
 *
 * Accepts:
 *  - 64-char hex string (raw 32-byte private key)
 *  - WIF-encoded string (handled via hex fallback – callers should hex-encode the raw key bytes)
 */
function parsePrivateKey(privateKey: string): Uint8Array {
    const trimmed = privateKey.trim();
    if (!/^[0-9a-fA-F]{64}$/.test(trimmed)) {
        throw new Error(
            "privateKey must be a 64-character hex string representing a 32-byte secp256k1 private key.",
        );
    }
    return hexToBin(trimmed);
}

// ─────────────────────────────────────────────────────────────
//  AtomicCashSDK
// ─────────────────────────────────────────────────────────────

export class AtomicCashSDK {
    /** Derived BCH P2PKH address (standard, no token support). */
    readonly address: string;

    /** Derived BCH token-aware address (P2PKH-with-tokens). */
    readonly tokenAddress: string;

    /** Derived compressed public key bytes. */
    readonly publicKey: Uint8Array;

    /** Hex-encoded public key. */
    readonly publicKeyHex: string;

    /** Whether the SDK currently holds a valid auth token. */
    get isAuthenticated(): boolean {
        return this.authToken !== null && Date.now() < this.authExpiresAt;
    }

    private readonly baseUrl: string;
    private readonly privateKeyBytes: Uint8Array;
    private readonly networkName: "mainnet" | "chipnet";

    private authToken: string | null = null;
    private authExpiresAt = 0;

    constructor(options: AtomicCashSDKOptions) {
        const { privateKey, network, baseUrl } = options;

        this.privateKeyBytes = parsePrivateKey(privateKey);

        const networkStr = typeof network === "string" ? network : (network as Network);
        this.networkName = networkStr === "chipnet" ? "chipnet" : "mainnet";
        const prefix: CashAddressPrefix =
            this.networkName === "chipnet" ? CHIPNET_PREFIX : MAINNET_PREFIX;

        this.baseUrl = baseUrl ?? DEFAULT_BASE_URL[this.networkName] ?? DEFAULT_BASE_URL.mainnet;

        const pubKey = secp256k1.derivePublicKeyCompressed(this.privateKeyBytes);
        if (typeof pubKey === "string") {
            throw new Error(`Failed to derive public key: ${pubKey}`);
        }
        this.publicKey = pubKey;
        this.publicKeyHex = binToHex(pubKey);

        this.address = deriveAddress(this.privateKeyBytes, prefix);
        this.tokenAddress = toTokenAddress(this.address);
    }

    // ─────────────────────────────────────────────────────────
    //  Internal fetch helper
    // ─────────────────────────────────────────────────────────

    private async request<T>(
        path: string,
        options?: RequestInit,
    ): Promise<T> {
        if (!this.isAuthenticated) {
            await this.login();
        }

        const url = `${this.baseUrl}${path}`;

        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            ...(options?.headers as Record<string, string> | undefined),
        };

        if (this.authToken) {
            headers["Authorization"] = `Bearer ${this.authToken}`;
        }

        const response = await fetch(url, {
            ...options,
            headers,
        });

        const rawText = await response.text();
        let data: unknown;
        try {
            data = rawText ? JSON.parse(rawText) : {};
        } catch {
            throw new Error(
                `Non-JSON response from ${path} (HTTP ${response.status}): ${rawText.slice(0, 500)}`,
            );
        }

        if (!response.ok) {
            const errorData = data as { error?: string };
            throw new Error(
                errorData.error ?? `HTTP ${response.status} ${path}: ${rawText.slice(0, 500)}`,
            );
        }

        return data as T;
    }

    private get<T>(path: string): Promise<T> {
        return this.request<T>(path, { method: "GET" });
    }

    private post<T>(path: string, body: unknown): Promise<T> {
        return this.request<T>(path, {
            method: "POST",
            body: JSON.stringify(body),
        });
    }

    // ─────────────────────────────────────────────────────────
    //  Authentication
    // ─────────────────────────────────────────────────────────

    /**
     * Authenticate with the Atomic Cash API using the SDK's private key.
     *
     * Flow:
     *  1. POST /api/auth/challenge  → receive a login message
     *  2. Sign the message locally with secp256k1 DER
     *  3. POST /api/auth/verify     → receive a JWT token
     *  4. Store the token; all subsequent requests include `Authorization: Bearer <token>`
     *
     * The token is valid for 7 days. Call `login()` again to refresh.
     */
    async login(): Promise<LoginResult> {
        const rawPost = async <T>(path: string, body: unknown): Promise<T> => {
            const res = await fetch(`${this.baseUrl}${path}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const text = await res.text();
            let data: unknown;
            try {
                data = text ? JSON.parse(text) : {};
            } catch {
                throw new Error(
                    `Non-JSON response from ${path} (HTTP ${res.status}): ${text.slice(0, 500)}`,
                );
            }
            if (!res.ok) {
                const err = data as { error?: string };
                throw new Error(err.error ?? `HTTP ${res.status} ${path}: ${text.slice(0, 500)}`);
            }
            return data as T;
        };

        const challengeRes = await rawPost<{ message: string; expiresAt: number }>(
            "/api/auth/challenge",
            { address: this.tokenAddress },
        );

        const msgBin = utf8ToBin(challengeRes.message);
        const msgHash = hash256(msgBin);
        const sig = secp256k1.signMessageHashDER(this.privateKeyBytes, msgHash);
        if (typeof sig === "string") {
            throw new Error(`Failed to sign challenge: ${sig}`);
        }
        const signatureHex = binToHex(sig);

        const verifyRes = await rawPost<LoginResult>("/api/auth/verify", {
            address: this.tokenAddress,
            message: challengeRes.message,
            signatureHex,
            publicKeyHex: this.publicKeyHex,
        });

        // 4. Store the JWT for future requests
        this.authToken = verifyRes.token;
        this.authExpiresAt = verifyRes.expiresAt;

        return verifyRes;
    }

    /**
     * Clear the stored auth token.
     * Subsequent API calls to protected endpoints will return 401 until `login()` is called again.
     */
    logout(): void {
        this.authToken = null;
        this.authExpiresAt = 0;
    }

    // ─────────────────────────────────────────────────────────
    //  Transaction signing
    // ─────────────────────────────────────────────────────────

    /**
     * Sign a serialized unsigned TX template using the SDK's private key and
     * broadcast the result via the API.
     *
     * Uses CashScript's TransactionBuilder internally, mirroring the server-side
     * `signAndBroadcast` in `dapp/common.ts`. The signed transaction is broadcast
     * through POST /api/tx/broadcast.
     *
     * @returns The transaction ID of the broadcast transaction.
     */
    async signAndBroadcast(template: SerializedUnsignedTxTemplate): Promise<string> {
        const poolOwnerPkh = hexToBin(template.poolOwnerPkhHex);

        // Provider is required by TransactionBuilder constructor; only `send()` uses it
        // for broadcasting — we call `build()` and broadcast via the API instead.
        const provider = new ElectrumNetworkProvider(this.networkName);
        const contract = new Contract(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            artifact as any,
            [poolOwnerPkh],
            { provider },
        );

        const sigTemplate = new SignatureTemplate(this.privateKeyBytes);

        let builder = new TransactionBuilder({ provider });

        for (const input of template.inputs) {
            const utxo = {
                txid: input.txid,
                vout: input.vout,
                satoshis: BigInt(input.satoshis),
                token: input.token
                    ? {
                          category: input.token.category,
                          amount: BigInt(input.token.amount),
                      }
                    : undefined,
            };

            if (input.type === "pool" && input.unlockFunction) {
                switch (input.unlockFunction) {
                    case "swapExactInput":
                        builder = builder.addInput(utxo, contract.unlock.swapExactInput());
                        break;
                    case "swapExactOutput":
                        builder = builder.addInput(utxo, contract.unlock.swapExactOutput());
                        break;
                    case "addLiquidity":
                        builder = builder.addInput(
                            utxo,
                            contract.unlock.addLiquidity(this.publicKey, sigTemplate),
                        );
                        break;
                    case "removeLiquidity":
                        builder = builder.addInput(
                            utxo,
                            contract.unlock.removeLiquidity(this.publicKey, sigTemplate),
                        );
                        break;
                    default:
                        throw new Error(`Unknown unlock function: ${input.unlockFunction}`);
                }
            } else {
                builder = builder.addInput(utxo, sigTemplate.unlockP2PKH());
            }
        }

        for (const output of template.outputs) {
            builder = builder.addOutput({
                to: output.to,
                amount: BigInt(output.amount),
                token: output.token
                    ? {
                          category: output.token.category,
                          amount: BigInt(output.token.amount),
                      }
                    : undefined,
            });
        }

        const txHex = builder.build();
        const result = await this.broadcastTransaction(txHex);
        return result.txid;
    }

    // ─────────────────────────────────────────────────────────
    //  Swap
    // ─────────────────────────────────────────────────────────

    /**
     * GET a price quote for a potential swap without building a transaction.
     *
     * POST /api/swap/quote
     */
    getSwapQuote(params: SwapQuoteParams): Promise<SwapQuoteResponse> {
        return this.post<SwapQuoteResponse>("/api/swap/quote", params);
    }

    /**
     * Build an unsigned swap transaction and return the WalletConnect transaction JSON.
     * The `userTokenAddress` defaults to the SDK's derived `tokenAddress`.
     *
     * POST /api/swap
     */
    swap(params: SwapParams): Promise<SwapResponse> {
        return this.post<SwapResponse>("/api/swap", {
            ...params,
            userTokenAddress: params.userTokenAddress ?? this.tokenAddress,
        });
    }

    /**
     * Build, sign, and broadcast a swap transaction in one step.
     * Requires the SDK to be authenticated (`login()` must be called first).
     *
     * @returns The broadcast transaction ID.
     */
    async executeSwap(params: SwapParams): Promise<ExecuteResult> {
        const response = await this.swap(params);
        const txid = await this.signAndBroadcast(response.unsignedTxTemplate);
        return { txid };
    }

    // ─────────────────────────────────────────────────────────
    //  Pool operations
    // ─────────────────────────────────────────────────────────

    /**
     * Build an unsigned create-pool transaction.
     * The `ownerTokenAddress` defaults to the SDK's derived `tokenAddress`.
     *
     * POST /api/pool/create
     */
    createPool(params: CreatePoolParams): Promise<CreatePoolResponse> {
        return this.post<CreatePoolResponse>("/api/pool/create", {
            ...params,
            ownerTokenAddress: params.ownerTokenAddress ?? this.tokenAddress,
        });
    }

    /**
     * Build, sign, and broadcast a create-pool transaction, then register the pool.
     * Requires the SDK to be authenticated (`login()` must be called first).
     *
     * @returns The broadcast transaction ID.
     */
    async executeCreatePool(params: CreatePoolParams): Promise<ExecuteResult> {
        const response = await this.createPool(params);
        const txid = await this.signAndBroadcast(response.unsignedTxTemplate);
        await this.registerPool({
            pkhHex: response.poolOwnerPkhHex,
            address: this.tokenAddress,
        });
        return { txid };
    }

    /**
     * Build an unsigned add-liquidity transaction.
     * The `ownerTokenAddress` defaults to the SDK's derived `tokenAddress`.
     *
     * POST /api/pool/add-liquidity
     */
    addLiquidity(params: AddLiquidityParams): Promise<AddLiquidityResponse> {
        return this.post<AddLiquidityResponse>("/api/pool/add-liquidity", {
            ...params,
            ownerTokenAddress: params.ownerTokenAddress ?? this.tokenAddress,
        });
    }

    /**
     * Build, sign, and broadcast an add-liquidity transaction in one step.
     * Requires the SDK to be authenticated (`login()` must be called first).
     *
     * @returns The broadcast transaction ID.
     */
    async executeAddLiquidity(params: AddLiquidityParams): Promise<ExecuteResult> {
        const response = await this.addLiquidity(params);
        const txid = await this.signAndBroadcast(response.unsignedTxTemplate);
        return { txid };
    }

    /**
     * Build an unsigned remove-liquidity transaction.
     * The `ownerTokenAddress` defaults to the SDK's derived `tokenAddress`.
     *
     * POST /api/pool/remove-liquidity
     */
    removeLiquidity(params: RemoveLiquidityParams): Promise<RemoveLiquidityResponse> {
        return this.post<RemoveLiquidityResponse>("/api/pool/remove-liquidity", {
            ...params,
            ownerTokenAddress: params.ownerTokenAddress ?? this.tokenAddress,
        });
    }

    /**
     * Build, sign, and broadcast a remove-liquidity transaction in one step.
     * Requires the SDK to be authenticated (`login()` must be called first).
     *
     * @returns The broadcast transaction ID.
     */
    async executeRemoveLiquidity(params: RemoveLiquidityParams): Promise<ExecuteResult> {
        const response = await this.removeLiquidity(params);
        const txid = await this.signAndBroadcast(response.unsignedTxTemplate);
        return { txid };
    }

    // ─────────────────────────────────────────────────────────
    //  Pools (read-only)
    // ─────────────────────────────────────────────────────────

    /**
     * Fetch all registered pools with their on-chain state.
     *
     * GET /api/pools
     */
    getPools(): Promise<PoolsResponse> {
        return this.get<PoolsResponse>("/api/pools");
    }

    /**
     * Fetch market price info for a token (across all its pools).
     *
     * GET /api/pools/price?tokenCategory=...
     */
    getPoolPrice(tokenCategory: string): Promise<PoolPriceResponse> {
        return this.get<PoolPriceResponse>(
            `/api/pools/price?tokenCategory=${encodeURIComponent(tokenCategory)}`,
        );
    }

    // ─────────────────────────────────────────────────────────
    //  Tokens (read-only)
    // ─────────────────────────────────────────────────────────

    /**
     * Fetch an overview of all listed tokens (price, TVL, volume, % changes).
     *
     * GET /api/tokens/overview
     */
    getTokensOverview(): Promise<TokensOverviewResponse> {
        return this.get<TokensOverviewResponse>("/api/tokens/overview");
    }

    /**
     * Fetch detailed stats for a single token.
     *
     * GET /api/tokens/:tokenCategory
     */
    getToken(tokenCategory: string): Promise<TokenDetailResponse> {
        return this.get<TokenDetailResponse>(
            `/api/tokens/${encodeURIComponent(tokenCategory)}`,
        );
    }

    /**
     * Fetch trade price history for a token.
     *
     * @param range - Time range: "24h" | "1d" | "7d" | "1w" | "30d" | "1m" (default: "30d")
     *
     * GET /api/tokens/:tokenCategory/price-history?range=...
     */
    getTokenPriceHistory(tokenCategory: string, range?: string): Promise<PriceHistoryResponse> {
        const qs = range ? `?range=${encodeURIComponent(range)}` : "";
        return this.get<PriceHistoryResponse>(
            `/api/tokens/${encodeURIComponent(tokenCategory)}/price-history${qs}`,
        );
    }

    // ─────────────────────────────────────────────────────────
    //  Portfolio
    // ─────────────────────────────────────────────────────────

    /**
     * Fetch BCH and token balances for an address.
     * Defaults to the SDK's derived address.
     *
     * GET /api/portfolio/balances?address=...
     */
    getBalances(address?: string): Promise<BalancesResponse> {
        const addr = encodeURIComponent(address ?? this.address);
        return this.get<BalancesResponse>(`/api/portfolio/balances?address=${addr}`);
    }

    /**
     * Fetch transaction history (dapp events) for an address.
     * Defaults to the SDK's derived address.
     *
     * GET /api/portfolio/history?address=...&limit=...
     */
    getPortfolioHistory(address?: string, limit?: number): Promise<PortfolioHistoryResponse> {
        const addr = encodeURIComponent(address ?? this.address);
        const qs = limit != null ? `&limit=${limit}` : "";
        return this.get<PortfolioHistoryResponse>(`/api/portfolio/history?address=${addr}${qs}`);
    }

    /**
     * Fetch portfolio BCH value history over time for an address.
     * Defaults to the SDK's derived address.
     *
     * GET /api/portfolio/balance-history?address=...
     */
    getBalanceHistory(address?: string): Promise<BalanceHistoryResponse> {
        const addr = encodeURIComponent(address ?? this.address);
        return this.get<BalanceHistoryResponse>(`/api/portfolio/balance-history?address=${addr}`);
    }

    /**
     * Record a completed dapp transaction (swap, pool creation, liquidity event)
     * into the activity log. The `address` defaults to the SDK's derived address.
     *
     * POST /api/portfolio/transactions
     */
    recordTransaction(params: RecordTransactionParams): Promise<{ ok: boolean }> {
        return this.post<{ ok: boolean }>("/api/portfolio/transactions", {
            ...params,
            address: params.address ?? this.address,
        });
    }

    // ─────────────────────────────────────────────────────────
    //  Trades (read-only)
    // ─────────────────────────────────────────────────────────

    /**
     * Fetch the most recent swap transactions, optionally filtered by token.
     *
     * GET /api/trades/recent?limit=...&tokenCategory=...
     */
    getRecentTrades(params?: RecentTradesParams): Promise<TradesResponse> {
        const qs = new URLSearchParams();
        if (params?.limit != null) qs.set("limit", String(params.limit));
        if (params?.tokenCategory) qs.set("tokenCategory", params.tokenCategory);
        const query = qs.toString() ? `?${qs.toString()}` : "";
        return this.get<TradesResponse>(`/api/trades/recent${query}`);
    }

    // ─────────────────────────────────────────────────────────
    //  Stats (read-only)
    // ─────────────────────────────────────────────────────────

    /**
     * Fetch aggregate swap volume statistics (24h, 30d, and prior periods).
     *
     * GET /api/stats/volume
     */
    getVolumeStats(): Promise<VolumeStatsResponse> {
        return this.get<VolumeStatsResponse>("/api/stats/volume");
    }

    // ─────────────────────────────────────────────────────────
    //  Transactions
    // ─────────────────────────────────────────────────────────

    /**
     * Prepare a BCH or CashToken send transaction.
     * The `fromAddress` defaults to the SDK's derived address.
     * Returns a WalletConnect transaction JSON for signing.
     *
     * POST /api/tx/send
     */
    prepareSend(params: PrepareSendParams): Promise<PrepareSendResponse> {
        return this.post<PrepareSendResponse>("/api/tx/send", {
            ...params,
            fromAddress: params.fromAddress ?? this.address,
        });
    }

    /**
     * Prepare, sign, and broadcast a BCH or CashToken send transaction in one step.
     * Requires the SDK to be authenticated (`login()` must be called first).
     *
     * @returns The broadcast transaction ID.
     */
    async executeSend(params: PrepareSendParams): Promise<ExecuteResult> {
        const response = await this.prepareSend(params);
        const txid = await this.signAndBroadcast(response.unsignedTxTemplate);
        return { txid };
    }

    /**
     * Broadcast a signed raw transaction hex to the network.
     *
     * POST /api/tx/broadcast
     */
    broadcastTransaction(signedTxHex: string): Promise<BroadcastResponse> {
        return this.post<BroadcastResponse>("/api/tx/broadcast", { signedTxHex });
    }

    // ─────────────────────────────────────────────────────────
    //  Registry
    // ─────────────────────────────────────────────────────────

    /**
     * Register a pool owner PKH in the protocol registry.
     * Call this after creating and broadcasting a new pool transaction.
     *
     * POST /api/registry/register
     */
    registerPool(params: RegisterPoolParams): Promise<{ ok: boolean }> {
        return this.post<{ ok: boolean }>("/api/registry/register", params);
    }

    // ─────────────────────────────────────────────────────────
    //  User
    // ─────────────────────────────────────────────────────────

    /**
     * Fetch the pools owned by an address.
     * Defaults to the SDK's derived address.
     *
     * GET /api/user/pools?address=...
     */
    getUserPools(address?: string): Promise<UserPoolsResponse> {
        const addr = encodeURIComponent(address ?? this.address);
        return this.get<UserPoolsResponse>(`/api/user/pools?address=${addr}`);
    }
}
