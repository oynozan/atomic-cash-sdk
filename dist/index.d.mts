declare enum Network {
    MAINNET = "mainnet",
    CHIPNET = "chipnet"
}
declare enum SwapDirection {
    BCH_TO_TOKEN = "bch_to_token",
    TOKEN_TO_BCH = "token_to_bch"
}
declare enum SwapType {
    EXACT_INPUT = "exact_input",
    EXACT_OUTPUT = "exact_output"
}
type TransactionType = "swap" | "create_pool" | "add_liquidity" | "remove_liquidity";
interface AtomicCashSDKOptions {
    /** 32-byte private key as a hex string */
    privateKey: string;
    network: Network | "mainnet" | "chipnet";
    /**
     * Base URL of the Atomic Cash Next.js API.
     * Defaults to https://atomic.cash for mainnet,
     * https://chipnet.atomic.cash for chipnet.
     */
    baseUrl?: string;
}
interface LoginResult {
    ok: true;
    address: string;
    publicKeyHex: string;
    expiresAt: number;
    token: string;
}
interface SerializedUtxoInput {
    txid: string;
    vout: number;
    satoshis: string;
    token?: {
        category: string;
        amount: string;
    };
    type: "pool" | "user";
    unlockFunction?: "swapExactInput" | "swapExactOutput" | "addLiquidity" | "removeLiquidity";
}
interface SerializedTxOutput {
    to: string;
    amount: string;
    token?: {
        category: string;
        amount: string;
    };
}
interface SerializedUnsignedTxTemplate {
    inputs: SerializedUtxoInput[];
    outputs: SerializedTxOutput[];
    poolAddress: string;
    poolOwnerPkhHex: string;
    minerFee: string;
    operationType?: string;
    ownerAddress?: string;
}
interface SwapQuoteParams {
    direction: SwapDirection | "bch_to_token" | "token_to_bch";
    swapType?: SwapType | "exact_input" | "exact_output";
    tokenCategory: string;
    amount: number;
    slippageTolerance?: number;
}
interface SwapQuote {
    inputAmount: number;
    outputAmount: number;
    priceImpact: number;
    effectivePrice: number;
    feeAmount: number;
    minimumReceived?: number;
    maximumSent?: number;
}
interface SwapQuoteResponse {
    success: true;
    direction: string;
    swapType: string;
    quote: SwapQuote;
}
interface SwapParams {
    direction: SwapDirection | "bch_to_token" | "token_to_bch";
    swapType?: SwapType | "exact_input" | "exact_output";
    tokenCategory: string;
    amount: number;
    slippageTolerance?: number;
    /**
     * Token-aware address of the user.
     * Defaults to the SDK's derived tokenAddress.
     */
    userTokenAddress?: string;
}
interface SwapResponse {
    success: true;
    wcTransactionJson: string;
    unsignedTxTemplate: SerializedUnsignedTxTemplate;
    direction: string;
    swapType: string;
    inputAmount: number;
    outputAmount: number;
    priceImpact: number;
    effectivePrice: number;
    quote: SwapQuote;
    poolOwnerPkhHex: string;
}
interface CreatePoolParams {
    tokenCategory: string;
    bchAmount?: number;
    tokenAmount?: number;
    tokenDecimals?: number;
    priceDeviationTolerance?: number;
    useMarketPrice?: boolean;
    /**
     * Token-aware address of the pool owner.
     * Defaults to the SDK's derived tokenAddress.
     */
    ownerTokenAddress?: string;
}
interface CreatePoolResponse {
    success: true;
    wcTransactionJson: string;
    unsignedTxTemplate: SerializedUnsignedTxTemplate;
    poolAddress: string;
    poolBch: string;
    poolTokens: string;
    initialPrice: number;
    poolOwnerPkhHex: string;
}
interface AddLiquidityParams {
    tokenCategory: string;
    bchAmount?: number;
    tokenAmount?: number;
    /** Defaults to the SDK's derived tokenAddress. */
    ownerTokenAddress?: string;
}
interface AddLiquidityResponse {
    success: true;
    wcTransactionJson: string;
    unsignedTxTemplate: SerializedUnsignedTxTemplate;
    poolOwnerPkhHex: string;
    bchAdded: number;
    tokensAdded: number;
}
interface RemoveLiquidityParams {
    tokenCategory: string;
    /** Remove a percentage of liquidity (1–100). */
    percentage?: number;
    /** Remove a specific BCH amount worth of liquidity. */
    bchAmount?: number;
    /** Remove all liquidity. */
    withdrawAll?: boolean;
    /** Defaults to the SDK's derived tokenAddress. */
    ownerTokenAddress?: string;
}
interface RemoveLiquidityResponse {
    success: true;
    wcTransactionJson: string;
    unsignedTxTemplate: SerializedUnsignedTxTemplate;
    poolOwnerPkhHex: string;
    bchWithdrawn: number;
    tokensWithdrawn: number;
}
interface Pool {
    poolOwnerPkhHex: string;
    tokenCategory: string;
    bchReserve: number;
    tokenReserve: number;
    tokenPriceInBch: number;
    tokenSymbol?: string;
    tokenName?: string;
    tokenIconUrl?: string;
    [key: string]: unknown;
}
interface PoolsResponse {
    totalPools: number;
    totalBchLiquidity: number;
    tokenCounts: Record<string, number>;
    pools: Pool[];
}
interface PoolPriceResponse {
    hasMarketPools: boolean;
    marketPrice?: number;
    totalLiquidity?: number;
    poolCount?: number;
}
interface TokenOverview {
    tokenCategory: string;
    symbol?: string;
    name?: string;
    iconUrl?: string;
    priceBch: number | null;
    tvlBch: number;
    volume30dBch: number;
    change1dPercent: number | null;
    change7dPercent: number | null;
}
interface TokensOverviewResponse {
    tokens: TokenOverview[];
    total: number;
}
interface TokenDetailResponse {
    tokenCategory: string;
    symbol?: string;
    name?: string;
    iconUrl?: string;
    description?: string;
    uris?: {
        website?: string;
    };
    priceBch: number | null;
    tvlBch: number;
    tokenReserveTotal: number;
    volume24hBch: number;
    volume30dBch: number;
    prev24hBch: number;
    prev30dBch: number;
    change1dPercent: number | null;
    change7dPercent: number | null;
}
interface PricePoint {
    timestamp: number;
    priceBch: number;
}
interface PriceHistoryResponse {
    tokenCategory: string;
    range: string;
    points: PricePoint[];
}
interface TokenBalance {
    category: string;
    symbol?: string;
    name?: string;
    decimals?: number;
    amount: number;
    amountRaw: string;
    iconUrl?: string;
}
interface BalancesResponse {
    bch: number;
    bchRaw: string;
    tokens: TokenBalance[];
}
interface DappTransaction {
    txid: string;
    address: string;
    type: TransactionType;
    direction?: string;
    tokenCategory?: string;
    amounts?: {
        bchIn?: number;
        bchOut?: number;
        tokenIn?: number;
        tokenOut?: number;
    };
    createdAt: number;
}
interface PortfolioHistoryResponse {
    chain: {
        transactions: unknown[];
        total: number;
        hasMore: boolean;
    };
    dapp: {
        transactions: DappTransaction[];
        total: number;
        hasMore: boolean;
    };
}
interface BalancePoint {
    timestamp: number;
    valueBch: number;
    bch: number;
}
interface BalanceHistoryResponse {
    points: BalancePoint[];
    swapsThisWeek: number;
    swappedThisWeekBch: number;
}
interface RecordTransactionParams {
    txid: string;
    /** Defaults to the SDK's derived address. */
    address?: string;
    type: TransactionType;
    direction?: SwapDirection | "bch_to_token" | "token_to_bch";
    tokenCategory?: string;
    amounts?: {
        bchIn?: number;
        bchOut?: number;
        tokenIn?: number;
        tokenOut?: number;
    };
}
interface RecentTradesParams {
    limit?: number;
    tokenCategory?: string;
}
interface TradesResponse {
    trades: DappTransaction[];
    total: number;
}
interface VolumeStatsResponse {
    volume24hBch: number;
    prev24hBch: number;
    volume30dBch: number;
    prev30dBch: number;
}
interface PrepareSendParams {
    /** Defaults to the SDK's derived address. */
    fromAddress?: string;
    toAddress: string;
    amount: number;
    /** If provided, sends this CashToken category instead of plain BCH. */
    tokenCategory?: string;
}
interface PrepareSendResponse {
    success: true;
    wcTransactionJson: string;
    unsignedTxTemplate: SerializedUnsignedTxTemplate;
}
interface BroadcastResponse {
    ok: true;
    txid: string;
}
interface RegisterPoolParams {
    /** 40-character hex public key hash of the pool owner. */
    pkhHex: string;
    address?: string;
    label?: string;
}
interface UserPoolsResponse {
    pools: Pool[];
}
interface ExecuteResult {
    txid: string;
}

declare class AtomicCashSDK {
    /** Derived BCH P2PKH address (standard, no token support). */
    readonly address: string;
    /** Derived BCH token-aware address (P2PKH-with-tokens). */
    readonly tokenAddress: string;
    /** Derived compressed public key bytes. */
    readonly publicKey: Uint8Array;
    /** Hex-encoded public key. */
    readonly publicKeyHex: string;
    /** Whether the SDK currently holds a valid auth token. */
    get isAuthenticated(): boolean;
    private readonly baseUrl;
    private readonly privateKeyBytes;
    private readonly networkName;
    private authToken;
    private authExpiresAt;
    constructor(options: AtomicCashSDKOptions);
    private request;
    private get;
    private post;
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
    login(): Promise<LoginResult>;
    /**
     * Clear the stored auth token.
     * Subsequent API calls to protected endpoints will return 401 until `login()` is called again.
     */
    logout(): void;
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
    signAndBroadcast(template: SerializedUnsignedTxTemplate): Promise<string>;
    /**
     * GET a price quote for a potential swap without building a transaction.
     *
     * POST /api/swap/quote
     */
    getSwapQuote(params: SwapQuoteParams): Promise<SwapQuoteResponse>;
    /**
     * Build an unsigned swap transaction and return the WalletConnect transaction JSON.
     * The `userTokenAddress` defaults to the SDK's derived `tokenAddress`.
     *
     * POST /api/swap
     */
    swap(params: SwapParams): Promise<SwapResponse>;
    /**
     * Build, sign, and broadcast a swap transaction in one step.
     * Requires the SDK to be authenticated (`login()` must be called first).
     *
     * @returns The broadcast transaction ID.
     */
    executeSwap(params: SwapParams): Promise<ExecuteResult>;
    /**
     * Build an unsigned create-pool transaction.
     * The `ownerTokenAddress` defaults to the SDK's derived `tokenAddress`.
     *
     * POST /api/pool/create
     */
    createPool(params: CreatePoolParams): Promise<CreatePoolResponse>;
    /**
     * Build, sign, and broadcast a create-pool transaction, then register the pool.
     * Requires the SDK to be authenticated (`login()` must be called first).
     *
     * @returns The broadcast transaction ID.
     */
    executeCreatePool(params: CreatePoolParams): Promise<ExecuteResult>;
    /**
     * Build an unsigned add-liquidity transaction.
     * The `ownerTokenAddress` defaults to the SDK's derived `tokenAddress`.
     *
     * POST /api/pool/add-liquidity
     */
    addLiquidity(params: AddLiquidityParams): Promise<AddLiquidityResponse>;
    /**
     * Build, sign, and broadcast an add-liquidity transaction in one step.
     * Requires the SDK to be authenticated (`login()` must be called first).
     *
     * @returns The broadcast transaction ID.
     */
    executeAddLiquidity(params: AddLiquidityParams): Promise<ExecuteResult>;
    /**
     * Build an unsigned remove-liquidity transaction.
     * The `ownerTokenAddress` defaults to the SDK's derived `tokenAddress`.
     *
     * POST /api/pool/remove-liquidity
     */
    removeLiquidity(params: RemoveLiquidityParams): Promise<RemoveLiquidityResponse>;
    /**
     * Build, sign, and broadcast a remove-liquidity transaction in one step.
     * Requires the SDK to be authenticated (`login()` must be called first).
     *
     * @returns The broadcast transaction ID.
     */
    executeRemoveLiquidity(params: RemoveLiquidityParams): Promise<ExecuteResult>;
    /**
     * Fetch all registered pools with their on-chain state.
     *
     * GET /api/pools
     */
    getPools(): Promise<PoolsResponse>;
    /**
     * Fetch market price info for a token (across all its pools).
     *
     * GET /api/pools/price?tokenCategory=...
     */
    getPoolPrice(tokenCategory: string): Promise<PoolPriceResponse>;
    /**
     * Fetch an overview of all listed tokens (price, TVL, volume, % changes).
     *
     * GET /api/tokens/overview
     */
    getTokensOverview(): Promise<TokensOverviewResponse>;
    /**
     * Fetch detailed stats for a single token.
     *
     * GET /api/tokens/:tokenCategory
     */
    getToken(tokenCategory: string): Promise<TokenDetailResponse>;
    /**
     * Fetch trade price history for a token.
     *
     * @param range - Time range: "24h" | "1d" | "7d" | "1w" | "30d" | "1m" (default: "30d")
     *
     * GET /api/tokens/:tokenCategory/price-history?range=...
     */
    getTokenPriceHistory(tokenCategory: string, range?: string): Promise<PriceHistoryResponse>;
    /**
     * Fetch BCH and token balances for an address.
     * Defaults to the SDK's derived address.
     *
     * GET /api/portfolio/balances?address=...
     */
    getBalances(address?: string): Promise<BalancesResponse>;
    /**
     * Fetch transaction history (dapp events) for an address.
     * Defaults to the SDK's derived address.
     *
     * GET /api/portfolio/history?address=...&limit=...
     */
    getPortfolioHistory(address?: string, limit?: number): Promise<PortfolioHistoryResponse>;
    /**
     * Fetch portfolio BCH value history over time for an address.
     * Defaults to the SDK's derived address.
     *
     * GET /api/portfolio/balance-history?address=...
     */
    getBalanceHistory(address?: string): Promise<BalanceHistoryResponse>;
    /**
     * Record a completed dapp transaction (swap, pool creation, liquidity event)
     * into the activity log. The `address` defaults to the SDK's derived address.
     *
     * POST /api/portfolio/transactions
     */
    recordTransaction(params: RecordTransactionParams): Promise<{
        ok: boolean;
    }>;
    /**
     * Fetch the most recent swap transactions, optionally filtered by token.
     *
     * GET /api/trades/recent?limit=...&tokenCategory=...
     */
    getRecentTrades(params?: RecentTradesParams): Promise<TradesResponse>;
    /**
     * Fetch aggregate swap volume statistics (24h, 30d, and prior periods).
     *
     * GET /api/stats/volume
     */
    getVolumeStats(): Promise<VolumeStatsResponse>;
    /**
     * Prepare a BCH or CashToken send transaction.
     * The `fromAddress` defaults to the SDK's derived address.
     * Returns a WalletConnect transaction JSON for signing.
     *
     * POST /api/tx/send
     */
    prepareSend(params: PrepareSendParams): Promise<PrepareSendResponse>;
    /**
     * Prepare, sign, and broadcast a BCH or CashToken send transaction in one step.
     * Requires the SDK to be authenticated (`login()` must be called first).
     *
     * @returns The broadcast transaction ID.
     */
    executeSend(params: PrepareSendParams): Promise<ExecuteResult>;
    /**
     * Broadcast a signed raw transaction hex to the network.
     *
     * POST /api/tx/broadcast
     */
    broadcastTransaction(signedTxHex: string): Promise<BroadcastResponse>;
    /**
     * Register a pool owner PKH in the protocol registry.
     * Call this after creating and broadcasting a new pool transaction.
     *
     * POST /api/registry/register
     */
    registerPool(params: RegisterPoolParams): Promise<{
        ok: boolean;
    }>;
    /**
     * Fetch the pools owned by an address.
     * Defaults to the SDK's derived address.
     *
     * GET /api/user/pools?address=...
     */
    getUserPools(address?: string): Promise<UserPoolsResponse>;
}

export { type AddLiquidityParams, type AddLiquidityResponse, AtomicCashSDK, type AtomicCashSDKOptions, type BalanceHistoryResponse, type BalancePoint, type BalancesResponse, type BroadcastResponse, type CreatePoolParams, type CreatePoolResponse, type DappTransaction, type ExecuteResult, type LoginResult, Network, type Pool, type PoolPriceResponse, type PoolsResponse, type PortfolioHistoryResponse, type PrepareSendParams, type PrepareSendResponse, type PriceHistoryResponse, type PricePoint, type RecentTradesParams, type RecordTransactionParams, type RegisterPoolParams, type RemoveLiquidityParams, type RemoveLiquidityResponse, type SerializedTxOutput, type SerializedUnsignedTxTemplate, type SerializedUtxoInput, SwapDirection, type SwapParams, type SwapQuote, type SwapQuoteParams, type SwapQuoteResponse, type SwapResponse, SwapType, type TokenBalance, type TokenDetailResponse, type TokenOverview, type TokensOverviewResponse, type TradesResponse, type TransactionType, type UserPoolsResponse, type VolumeStatsResponse };
