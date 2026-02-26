// ─────────────────────────────────────────────────────────────
//  Core enums (mirror web/src/dapp/types.ts)
// ─────────────────────────────────────────────────────────────

export enum Network {
    MAINNET = "mainnet",
    CHIPNET = "chipnet",
}

export enum SwapDirection {
    BCH_TO_TOKEN = "bch_to_token",
    TOKEN_TO_BCH = "token_to_bch",
}

export enum SwapType {
    EXACT_INPUT = "exact_input",
    EXACT_OUTPUT = "exact_output",
}

export type TransactionType = "swap" | "create_pool" | "add_liquidity" | "remove_liquidity";

// ─────────────────────────────────────────────────────────────
//  SDK constructor options
// ─────────────────────────────────────────────────────────────

export interface AtomicCashSDKOptions {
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

// ─────────────────────────────────────────────────────────────
//  Authentication
// ─────────────────────────────────────────────────────────────

export interface LoginResult {
    ok: true;
    address: string;
    publicKeyHex: string;
    expiresAt: number;
    token: string;
}

// ─────────────────────────────────────────────────────────────
//  Serialized unsigned TX template (BigInts as strings)
// ─────────────────────────────────────────────────────────────

export interface SerializedUtxoInput {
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

export interface SerializedTxOutput {
    to: string;
    amount: string;
    token?: {
        category: string;
        amount: string;
    };
}

export interface SerializedUnsignedTxTemplate {
    inputs: SerializedUtxoInput[];
    outputs: SerializedTxOutput[];
    poolAddress: string;
    poolOwnerPkhHex: string;
    minerFee: string;
    operationType?: string;
    ownerAddress?: string;
}

// ─────────────────────────────────────────────────────────────
//  Swap
// ─────────────────────────────────────────────────────────────

export interface SwapQuoteParams {
    direction: SwapDirection | "bch_to_token" | "token_to_bch";
    swapType?: SwapType | "exact_input" | "exact_output";
    tokenCategory: string;
    amount: number;
    slippageTolerance?: number;
}

export interface SwapQuote {
    inputAmount: number;
    outputAmount: number;
    priceImpact: number;
    effectivePrice: number;
    feeAmount: number;
    minimumReceived?: number;
    maximumSent?: number;
}

export interface SwapQuoteResponse {
    success: true;
    direction: string;
    swapType: string;
    quote: SwapQuote;
}

export interface SwapParams {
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

export interface SwapResponse {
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

// ─────────────────────────────────────────────────────────────
//  Pool operations
// ─────────────────────────────────────────────────────────────

export interface CreatePoolParams {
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

export interface CreatePoolResponse {
    success: true;
    wcTransactionJson: string;
    unsignedTxTemplate: SerializedUnsignedTxTemplate;
    poolAddress: string;
    poolBch: string;
    poolTokens: string;
    initialPrice: number;
    poolOwnerPkhHex: string;
}

export interface AddLiquidityParams {
    tokenCategory: string;
    bchAmount?: number;
    tokenAmount?: number;
    /** Defaults to the SDK's derived tokenAddress. */
    ownerTokenAddress?: string;
}

export interface AddLiquidityResponse {
    success: true;
    wcTransactionJson: string;
    unsignedTxTemplate: SerializedUnsignedTxTemplate;
    poolOwnerPkhHex: string;
    bchAdded: number;
    tokensAdded: number;
}

export interface RemoveLiquidityParams {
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

export interface RemoveLiquidityResponse {
    success: true;
    wcTransactionJson: string;
    unsignedTxTemplate: SerializedUnsignedTxTemplate;
    poolOwnerPkhHex: string;
    bchWithdrawn: number;
    tokensWithdrawn: number;
}

// ─────────────────────────────────────────────────────────────
//  Pools
// ─────────────────────────────────────────────────────────────

export interface Pool {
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

export interface PoolsResponse {
    totalPools: number;
    totalBchLiquidity: number;
    tokenCounts: Record<string, number>;
    pools: Pool[];
}

export interface PoolPriceResponse {
    hasMarketPools: boolean;
    marketPrice?: number;
    totalLiquidity?: number;
    poolCount?: number;
}

// ─────────────────────────────────────────────────────────────
//  Tokens
// ─────────────────────────────────────────────────────────────

export interface TokenOverview {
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

export interface TokensOverviewResponse {
    tokens: TokenOverview[];
    total: number;
}

export interface TokenDetailResponse {
    tokenCategory: string;
    symbol?: string;
    name?: string;
    iconUrl?: string;
    description?: string;
    uris?: { website?: string };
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

export interface PricePoint {
    timestamp: number;
    priceBch: number;
}

export interface PriceHistoryResponse {
    tokenCategory: string;
    range: string;
    points: PricePoint[];
}

// ─────────────────────────────────────────────────────────────
//  Portfolio
// ─────────────────────────────────────────────────────────────

export interface TokenBalance {
    category: string;
    symbol?: string;
    name?: string;
    decimals?: number;
    amount: number;
    amountRaw: string;
    iconUrl?: string;
}

export interface BalancesResponse {
    bch: number;
    bchRaw: string;
    tokens: TokenBalance[];
}

export interface DappTransaction {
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

export interface PortfolioHistoryResponse {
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

export interface BalancePoint {
    timestamp: number;
    valueBch: number;
    bch: number;
}

export interface BalanceHistoryResponse {
    points: BalancePoint[];
    swapsThisWeek: number;
    swappedThisWeekBch: number;
}

export interface RecordTransactionParams {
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

// ─────────────────────────────────────────────────────────────
//  Trades
// ─────────────────────────────────────────────────────────────

export interface RecentTradesParams {
    limit?: number;
    tokenCategory?: string;
}

export interface TradesResponse {
    trades: DappTransaction[];
    total: number;
}

// ─────────────────────────────────────────────────────────────
//  Stats
// ─────────────────────────────────────────────────────────────

export interface VolumeStatsResponse {
    volume24hBch: number;
    prev24hBch: number;
    volume30dBch: number;
    prev30dBch: number;
}

// ─────────────────────────────────────────────────────────────
//  Transactions (send / broadcast)
// ─────────────────────────────────────────────────────────────

export interface PrepareSendParams {
    /** Defaults to the SDK's derived address. */
    fromAddress?: string;
    toAddress: string;
    amount: number;
    /** If provided, sends this CashToken category instead of plain BCH. */
    tokenCategory?: string;
}

export interface PrepareSendResponse {
    success: true;
    wcTransactionJson: string;
    unsignedTxTemplate: SerializedUnsignedTxTemplate;
}

export interface BroadcastResponse {
    ok: true;
    txid: string;
}

// ─────────────────────────────────────────────────────────────
//  Registry
// ─────────────────────────────────────────────────────────────

export interface RegisterPoolParams {
    /** 40-character hex public key hash of the pool owner. */
    pkhHex: string;
    address?: string;
    label?: string;
}

// ─────────────────────────────────────────────────────────────
//  User
// ─────────────────────────────────────────────────────────────

export interface UserPoolsResponse {
    pools: Pool[];
}

// ─────────────────────────────────────────────────────────────
//  Execute (sign + broadcast) result
// ─────────────────────────────────────────────────────────────

export interface ExecuteResult {
    txid: string;
}
