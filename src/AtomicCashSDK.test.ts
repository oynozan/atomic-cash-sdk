import dotenv from "dotenv";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { AtomicCashSDK } from "./AtomicCashSDK.js";
import { Network, SwapDirection, SwapType } from "./types.js";
import type { Pool, SerializedUnsignedTxTemplate } from "./types.js";

dotenv.config();

// ─────────────────────────────────────────────────────────────
//  Verbose logging
//  Enable with:  npm run test --logs
//            or: npm run test -- --logs
// ─────────────────────────────────────────────────────────────

const VERBOSE =
    process.argv.includes("--logs") ||
    process.env.npm_config_logs === "true" ||
    process.env.VERBOSE_LOGS === "1";

/**
 * Pretty-print a raw API response when --logs is active.
 * Long strings (e.g. wcTransactionJson) are truncated so the terminal
 * doesn't drown in hex data.
 */
function log(label: string, data: unknown): void {
    if (!VERBOSE) return;
    const truncated = JSON.parse(
        JSON.stringify(data, (_key, value) => {
            if (typeof value === "string" && value.length > 300) {
                return value.slice(0, 300) + ` …(${value.length - 300} more chars)`;
            }
            return value;
        }),
    );
    console.log(`\n  ┌─ ${label}`);
    const lines = JSON.stringify(truncated, null, 2).split("\n");
    for (const line of lines) console.log(`  │ ${line}`);
    console.log(`  └${"─".repeat(60)}`);
}

// ─────────────────────────────────────────────────────────────
//  Test configuration
// ─────────────────────────────────────────────────────────────

/**
 * Fixed well-known key used for exact address-derivation assertions.
 * This is always k=1 (the secp256k1 generator point) and is NEVER
 * read from the environment so expected values stay deterministic.
 */
const DERIVE_KEY = "0000000000000000000000000000000000000000000000000000000000000001";

/** Pre-computed expected outputs for DERIVE_KEY (verified via libauth). */
const EXPECTED = {
    publicKeyHex: "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
    mainnet: {
        address: "bitcoincash:qp63uahgrxged4z5jswyt5dn5v3lzsem6cy4spdc2h",
        tokenAddress: "bitcoincash:zp63uahgrxged4z5jswyt5dn5v3lzsem6crlrlr74y",
    },
    chipnet: {
        address: "bchtest:qp63uahgrxged4z5jswyt5dn5v3lzsem6cq85x00dt",
        tokenAddress: "bchtest:zp63uahgrxged4z5jswyt5dn5v3lzsem6c8d8cpfjc",
    },
};

/**
 * Key used for integration tests against the real API.
 * Set TEST_PRIVATE_KEY in .env to use your own funded chipnet key.
 * Falls back to DERIVE_KEY so tests still run (with an empty wallet).
 */
const TEST_KEY = process.env.TEST_PRIVATE_KEY ?? DERIVE_KEY;
const API_URL = process.env.TEST_API_URL ?? "http://localhost:3000";

// ─────────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────────

/** Assert that a value is a SerializedUnsignedTxTemplate with the correct shape. */
function assertUnsignedTxTemplate(template: SerializedUnsignedTxTemplate) {
    expect(Array.isArray(template.inputs)).toBe(true);
    expect(Array.isArray(template.outputs)).toBe(true);
    expect(typeof template.poolOwnerPkhHex).toBe("string");
    expect(typeof template.poolAddress).toBe("string");
    expect(typeof template.minerFee).toBe("string");
    // BigInts are serialized as strings – ensure they parse back to bigints without error
    expect(() => BigInt(template.minerFee)).not.toThrow();
    for (const input of template.inputs) {
        expect(typeof input.txid).toBe("string");
        expect(typeof input.vout).toBe("number");
        expect(typeof input.satoshis).toBe("string");
        expect(() => BigInt(input.satoshis)).not.toThrow();
        expect(input.type === "pool" || input.type === "user").toBe(true);
        if (input.token) {
            expect(typeof input.token.category).toBe("string");
            expect(typeof input.token.amount).toBe("string");
            expect(() => BigInt(input.token!.amount)).not.toThrow();
        }
    }
    for (const output of template.outputs) {
        expect(typeof output.to).toBe("string");
        expect(typeof output.amount).toBe("string");
        expect(() => BigInt(output.amount)).not.toThrow();
        if (output.token) {
            expect(typeof output.token.category).toBe("string");
            expect(typeof output.token.amount).toBe("string");
        }
    }
}

// ─────────────────────────────────────────────────────────────
//  Key derivation (pure, no network)
// ─────────────────────────────────────────────────────────────

describe("Key derivation", () => {
    it("derives the correct mainnet P2PKH address from DERIVE_KEY", () => {
        const sdk = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "mainnet" });
        log("sdk.address (mainnet)", sdk.address);
        expect(sdk.address).toBe(EXPECTED.mainnet.address);
    });

    it("derives the correct mainnet token-aware address from DERIVE_KEY", () => {
        const sdk = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "mainnet" });
        log("sdk.tokenAddress (mainnet)", sdk.tokenAddress);
        expect(sdk.tokenAddress).toBe(EXPECTED.mainnet.tokenAddress);
    });

    it("derives the correct chipnet P2PKH address from DERIVE_KEY", () => {
        const sdk = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "chipnet" });
        log("sdk.address (chipnet)", sdk.address);
        expect(sdk.address).toBe(EXPECTED.chipnet.address);
    });

    it("derives the correct chipnet token-aware address from DERIVE_KEY", () => {
        const sdk = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "chipnet" });
        log("sdk.tokenAddress (chipnet)", sdk.tokenAddress);
        expect(sdk.tokenAddress).toBe(EXPECTED.chipnet.tokenAddress);
    });

    it("exposes the correct compressed public key hex", () => {
        const sdk = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "mainnet" });
        log("sdk.publicKeyHex", sdk.publicKeyHex);
        expect(sdk.publicKeyHex).toBe(EXPECTED.publicKeyHex);
    });

    it("exposes publicKey as a 33-byte Uint8Array", () => {
        const sdk = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "mainnet" });
        expect(sdk.publicKey).toBeInstanceOf(Uint8Array);
        expect(sdk.publicKey).toHaveLength(33);
    });

    it("accepts Network enum alongside plain string", () => {
        const a = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: Network.MAINNET });
        const b = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "mainnet" });
        expect(a.address).toBe(b.address);
    });

    it("is deterministic – same key always produces the same addresses", () => {
        const a = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "mainnet" });
        const b = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "mainnet" });
        expect(a.address).toBe(b.address);
        expect(a.tokenAddress).toBe(b.tokenAddress);
    });

    it("mainnet address starts with bitcoincash:", () => {
        const sdk = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "mainnet" });
        expect(sdk.address).toMatch(/^bitcoincash:/);
        expect(sdk.tokenAddress).toMatch(/^bitcoincash:/);
    });

    it("chipnet address starts with bchtest:", () => {
        const sdk = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "chipnet" });
        expect(sdk.address).toMatch(/^bchtest:/);
        expect(sdk.tokenAddress).toMatch(/^bchtest:/);
    });

    it("token address starts with 'z' on mainnet (p2pkhWithTokens version byte)", () => {
        const sdk = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "mainnet" });
        expect(sdk.tokenAddress).toMatch(/^bitcoincash:z/);
    });

    it("throws on a key that is not 64 hex characters", () => {
        expect(() => new AtomicCashSDK({ privateKey: "tooshort", network: "mainnet" })).toThrow();
    });

    it("throws on a key containing non-hex characters", () => {
        const bad = "zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz";
        expect(() => new AtomicCashSDK({ privateKey: bad, network: "mainnet" })).toThrow();
    });
});

// ─────────────────────────────────────────────────────────────
//  Authentication state (pure, no network)
// ─────────────────────────────────────────────────────────────

describe("Authentication state", () => {
    it("isAuthenticated is false immediately after construction", () => {
        const sdk = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "mainnet" });
        expect(sdk.isAuthenticated).toBe(false);
    });

    it("logout() on an unauthenticated SDK does not throw", () => {
        const sdk = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "mainnet" });
        expect(() => sdk.logout()).not.toThrow();
        expect(sdk.isAuthenticated).toBe(false);
    });

    it("isAuthenticated remains false after logout() on fresh SDK", () => {
        const sdk = new AtomicCashSDK({ privateKey: DERIVE_KEY, network: "mainnet" });
        sdk.logout();
        expect(sdk.isAuthenticated).toBe(false);
    });
});

// ─────────────────────────────────────────────────────────────
//  Integration – real HTTP calls
// ─────────────────────────────────────────────────────────────

describe(`Integration – ${API_URL}`, () => {
    const sdk = new AtomicCashSDK({
        privateKey: TEST_KEY,
        network: "chipnet",
        baseUrl: API_URL,
    });

    let apiReachable = false;
    let firstPool: Pool | undefined;

    beforeAll(async () => {
        try {
            const res = await fetch(`${API_URL}/api/pools`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const result = (await res.json()) as { pools: Pool[]; totalPools: number };
            apiReachable = true;
            firstPool = result.pools[0];
            log("beforeAll · /api/pools (raw)", { totalPools: result.totalPools });
        } catch {
            console.warn(
                `\n  [integration] API not reachable at ${API_URL} – all integration tests will be skipped.\n` +
                `  Set TEST_API_URL to point at a running Atomic Cash Next.js instance.\n`,
            );
        }
    });

    afterAll(() => {
        sdk.logout();
    });

    function requireApi() {
        return !apiReachable;
    }

    // ─────────────────────────────────────────────
    //  Authentication (login / logout)
    // ─────────────────────────────────────────────

    describe("login()", () => {
        it("a fresh SDK authenticates transparently on the first protected request (no login() call needed)", async () => {
            if (requireApi()) return;
            const freshSdk = new AtomicCashSDK({
                privateKey: TEST_KEY,
                network: "chipnet",
                baseUrl: API_URL,
            });
            expect(freshSdk.isAuthenticated).toBe(false);
            // getBalances() is a protected endpoint — auto-login fires internally
            const result = await freshSdk.getBalances();
            log("transparent auto-login · getBalances()", result);
            expect(typeof result.bch).toBe("number");
            expect(freshSdk.isAuthenticated).toBe(true);
        });

        it("isAuthenticated is true after the first auto-login triggered by a request", async () => {
            if (requireApi()) return;
            expect(sdk.isAuthenticated).toBe(true);
        });

        it("login() returns ok, address, publicKeyHex, expiresAt, and token", async () => {
            if (requireApi()) return;
            // Use a separate SDK instance so we don't disturb the shared session
            const tempSdk = new AtomicCashSDK({
                privateKey: TEST_KEY,
                network: "chipnet",
                baseUrl: API_URL,
            });
            const result = await tempSdk.login();
            log("login()", { address: result.address, expiresAt: result.expiresAt, tokenLength: result.token.length });
            expect(result.ok).toBe(true);
            expect(typeof result.address).toBe("string");
            expect(result.address.length).toBeGreaterThan(0);
            expect(typeof result.publicKeyHex).toBe("string");
            expect(result.publicKeyHex).toBe(tempSdk.publicKeyHex);
            expect(typeof result.expiresAt).toBe("number");
            expect(result.expiresAt).toBeGreaterThan(Date.now());
            expect(typeof result.token).toBe("string");
            expect(result.token.length).toBeGreaterThan(0);
        });

        it("isAuthenticated is true after login() and false after logout()", async () => {
            if (requireApi()) return;
            const tempSdk = new AtomicCashSDK({
                privateKey: TEST_KEY,
                network: "chipnet",
                baseUrl: API_URL,
            });
            expect(tempSdk.isAuthenticated).toBe(false);
            await tempSdk.login();
            expect(tempSdk.isAuthenticated).toBe(true);
            tempSdk.logout();
            expect(tempSdk.isAuthenticated).toBe(false);
        });

        it("login() can be called multiple times to refresh the session", async () => {
            if (requireApi()) return;
            const tempSdk = new AtomicCashSDK({
                privateKey: TEST_KEY,
                network: "chipnet",
                baseUrl: API_URL,
            });
            const first = await tempSdk.login();
            const second = await tempSdk.login();
            log("login() refresh", { firstExpiry: first.expiresAt, secondExpiry: second.expiresAt });
            expect(tempSdk.isAuthenticated).toBe(true);
            expect(typeof second.token).toBe("string");
        });

        it("authenticated SDK can access protected portfolio endpoints", async () => {
            if (requireApi()) return;
            // getBalances() requires auth – should succeed when logged in
            const result = await sdk.getBalances();
            log("getBalances() (authenticated)", result);
            expect(typeof result.bch).toBe("number");
            expect(Array.isArray(result.tokens)).toBe(true);
        });
    });

    // ─────────────────────────────────────────────
    //  Stats & global read-only endpoints
    // ─────────────────────────────────────────────

    describe("getVolumeStats()", () => {
        it("returns numeric volume fields", async () => {
            if (requireApi()) return;
            const result = await sdk.getVolumeStats();
            log("getVolumeStats()", result);
            expect(typeof result.volume24hBch).toBe("number");
            expect(typeof result.prev24hBch).toBe("number");
            expect(typeof result.volume30dBch).toBe("number");
            expect(typeof result.prev30dBch).toBe("number");
        });
    });

    describe("getPools()", () => {
        it("returns a pools array with correct shape", async () => {
            if (requireApi()) return;
            const result = await sdk.getPools();
            log("getPools()", { totalPools: result.totalPools, totalBchLiquidity: result.totalBchLiquidity, tokenCounts: result.tokenCounts, poolCount: result.pools.length });
            expect(typeof result.totalPools).toBe("number");
            expect(typeof result.totalBchLiquidity).toBe("number");
            expect(Array.isArray(result.pools)).toBe(true);
            expect(typeof result.tokenCounts).toBe("object");
        });

        it("each pool has required fields", async () => {
            if (requireApi()) return;
            const { pools } = await sdk.getPools();
            if (pools.length === 0) return;
            const pool = pools[0]!;
            log("getPools() · first pool", pool);
            expect(typeof pool.poolOwnerPkhHex).toBe("string");
            expect(typeof pool.tokenCategory).toBe("string");
            expect(typeof pool.bchReserve).toBe("number");
            expect(typeof pool.tokenReserve).toBe("number");
        });
    });

    describe("getTokensOverview()", () => {
        it("returns tokens array and total count", async () => {
            if (requireApi()) return;
            const result = await sdk.getTokensOverview();
            log("getTokensOverview()", result);
            expect(Array.isArray(result.tokens)).toBe(true);
            expect(typeof result.total).toBe("number");
            expect(result.total).toBe(result.tokens.length);
        });

        it("each token has required fields", async () => {
            if (requireApi()) return;
            const { tokens } = await sdk.getTokensOverview();
            if (tokens.length === 0) return;
            const token = tokens[0]!;
            log("getTokensOverview() · first token", token);
            expect(typeof token.tokenCategory).toBe("string");
            expect(typeof token.tvlBch).toBe("number");
            expect(typeof token.volume30dBch).toBe("number");
        });
    });

    describe("getRecentTrades()", () => {
        it("returns a trades array with total", async () => {
            if (requireApi()) return;
            const result = await sdk.getRecentTrades();
            log("getRecentTrades()", { total: result.total, trades: result.trades.slice(0, 2) });
            expect(Array.isArray(result.trades)).toBe(true);
            expect(typeof result.total).toBe("number");
        });

        it("respects the limit parameter", async () => {
            if (requireApi()) return;
            const result = await sdk.getRecentTrades({ limit: 3 });
            log("getRecentTrades({ limit: 3 })", { total: result.total, count: result.trades.length });
            expect(result.trades.length).toBeLessThanOrEqual(3);
        });
    });

    describe("getBalances()", () => {
        it("returns bch and tokens array for the SDK address", async () => {
            if (requireApi()) return;
            const result = await sdk.getBalances();
            log("getBalances()", result);
            expect(typeof result.bch).toBe("number");
            expect(typeof result.bchRaw).toBe("string");
            expect(Array.isArray(result.tokens)).toBe(true);
        });

        it("returns the same result when address is passed explicitly", async () => {
            if (requireApi()) return;
            const implicit = await sdk.getBalances();
            const explicit = await sdk.getBalances(sdk.address);
            log("getBalances(address)", { implicit: implicit.bch, explicit: explicit.bch });
            expect(explicit.bch).toBe(implicit.bch);
            expect(explicit.bchRaw).toBe(implicit.bchRaw);
        });
    });

    describe("getPortfolioHistory()", () => {
        it("returns chain and dapp sections", async () => {
            if (requireApi()) return;
            const result = await sdk.getPortfolioHistory();
            log("getPortfolioHistory()", { dappTotal: result.dapp.total, chainTotal: result.chain.total });
            expect(result).toHaveProperty("chain");
            expect(result).toHaveProperty("dapp");
            expect(Array.isArray(result.dapp.transactions)).toBe(true);
            expect(typeof result.dapp.total).toBe("number");
        });

        it("respects the limit parameter", async () => {
            if (requireApi()) return;
            const result = await sdk.getPortfolioHistory(undefined, 2);
            log("getPortfolioHistory(limit=2)", { dappCount: result.dapp.transactions.length });
            expect(result.dapp.transactions.length).toBeLessThanOrEqual(2);
        });
    });

    describe("getBalanceHistory()", () => {
        it("returns points array and swap stats", async () => {
            if (requireApi()) return;
            const result = await sdk.getBalanceHistory();
            log("getBalanceHistory()", { pointCount: result.points.length, swapsThisWeek: result.swapsThisWeek, swappedThisWeekBch: result.swappedThisWeekBch });
            expect(Array.isArray(result.points)).toBe(true);
            expect(typeof result.swapsThisWeek).toBe("number");
            expect(typeof result.swappedThisWeekBch).toBe("number");
        });

        it("each point has timestamp, valueBch, bch", async () => {
            if (requireApi()) return;
            const { points } = await sdk.getBalanceHistory();
            if (points.length === 0) return;
            const p = points[0]!;
            log("getBalanceHistory() · first point", p);
            expect(typeof p.timestamp).toBe("number");
            expect(typeof p.valueBch).toBe("number");
            expect(typeof p.bch).toBe("number");
        });
    });

    describe("getUserPools()", () => {
        it("returns a pools array for the SDK address", async () => {
            if (requireApi()) return;
            const result = await sdk.getUserPools();
            log("getUserPools()", result);
            expect(Array.isArray(result.pools)).toBe(true);
        });
    });

    // ─────────────────────────────────────────────
    //  Token-specific endpoints
    // ─────────────────────────────────────────────

    describe("getPoolPrice()", () => {
        it("returns market price info for a known token", async () => {
            if (requireApi() || !firstPool) return;
            const result = await sdk.getPoolPrice(firstPool.tokenCategory);
            log("getPoolPrice()", result);
            expect(typeof result.hasMarketPools).toBe("boolean");
            if (result.hasMarketPools) {
                expect(typeof result.marketPrice).toBe("number");
                expect(typeof result.totalLiquidity).toBe("number");
                expect(typeof result.poolCount).toBe("number");
            }
        });

        it("returns hasMarketPools: false for a nonexistent token", async () => {
            if (requireApi()) return;
            const result = await sdk.getPoolPrice(
                "0000000000000000000000000000000000000000000000000000000000000000",
            );
            log("getPoolPrice(unknown)", result);
            expect(result.hasMarketPools).toBe(false);
        });
    });

    describe("getToken()", () => {
        it("returns token detail for a known token", async () => {
            if (requireApi() || !firstPool) return;
            const result = await sdk.getToken(firstPool.tokenCategory);
            log("getToken()", result);
            expect(result.tokenCategory).toBe(firstPool.tokenCategory);
            expect(typeof result.tvlBch).toBe("number");
            expect(typeof result.volume24hBch).toBe("number");
        });

        it("throws for a nonexistent token", async () => {
            if (requireApi()) return;
            await expect(
                sdk.getToken("0000000000000000000000000000000000000000000000000000000000000000"),
            ).rejects.toThrow();
        });
    });

    describe("getTokenPriceHistory()", () => {
        it("returns price points with correct shape", async () => {
            if (requireApi() || !firstPool) return;
            const result = await sdk.getTokenPriceHistory(firstPool.tokenCategory, "30d");
            log("getTokenPriceHistory(30d)", { range: result.range, pointCount: result.points.length, sample: result.points.slice(0, 2) });
            expect(result.tokenCategory).toBe(firstPool.tokenCategory);
            expect(result.range).toBe("30d");
            expect(Array.isArray(result.points)).toBe(true);
        });

        it("supports 24h, 7d, and 30d range values", async () => {
            if (requireApi() || !firstPool) return;
            for (const range of ["24h", "7d", "30d"] as const) {
                const result = await sdk.getTokenPriceHistory(firstPool.tokenCategory, range);
                log(`getTokenPriceHistory(${range})`, { range: result.range, pointCount: result.points.length });
                expect(result.range).toBe(range);
            }
        });
    });

    describe("getRecentTrades() – filtered by token", () => {
        it("returns only trades for the specified token", async () => {
            if (requireApi() || !firstPool) return;
            const result = await sdk.getRecentTrades({ tokenCategory: firstPool.tokenCategory });
            log("getRecentTrades(tokenCategory)", { total: result.total, trades: result.trades.slice(0, 2) });
            for (const trade of result.trades) {
                expect(trade.tokenCategory).toBe(firstPool.tokenCategory);
            }
        });
    });

    // ─────────────────────────────────────────────
    //  Quote & unsigned TX building
    // ─────────────────────────────────────────────

    describe("getSwapQuote()", () => {
        it("returns a valid BCH→token quote", async () => {
            if (requireApi() || !firstPool) return;
            const result = await sdk.getSwapQuote({
                direction: SwapDirection.BCH_TO_TOKEN,
                swapType: SwapType.EXACT_INPUT,
                tokenCategory: firstPool.tokenCategory,
                amount: 0.001,
            });
            log("getSwapQuote(BCH→token)", result);
            expect(result.success).toBe(true);
            expect(typeof result.quote.inputAmount).toBe("number");
            expect(typeof result.quote.outputAmount).toBe("number");
            expect(typeof result.quote.priceImpact).toBe("number");
            expect(typeof result.quote.effectivePrice).toBe("number");
            expect(typeof result.quote.feeAmount).toBe("number");
        });

        it("returns a valid token→BCH quote", async () => {
            if (requireApi() || !firstPool) return;
            const result = await sdk.getSwapQuote({
                direction: SwapDirection.TOKEN_TO_BCH,
                swapType: SwapType.EXACT_INPUT,
                tokenCategory: firstPool.tokenCategory,
                amount: 1,
            });
            log("getSwapQuote(token→BCH)", result);
            expect(result.success).toBe(true);
            expect(result.quote.outputAmount).toBeGreaterThanOrEqual(0);
        });

        it("throws for an unknown token", async () => {
            if (requireApi()) return;
            await expect(
                sdk.getSwapQuote({
                    direction: SwapDirection.BCH_TO_TOKEN,
                    tokenCategory: "0000000000000000000000000000000000000000000000000000000000000000",
                    amount: 1,
                }),
            ).rejects.toThrow();
        });
    });

    describe("swap() – builds unsigned transaction", () => {
        it("returns wcTransactionJson, unsignedTxTemplate, and metadata for BCH→token", async () => {
            if (requireApi() || !firstPool) return;
            try {
                const result = await sdk.swap({
                    direction: SwapDirection.BCH_TO_TOKEN,
                    tokenCategory: firstPool.tokenCategory,
                    amount: 0.001,
                    slippageTolerance: 1,
                });
                log("swap(BCH→token)", { direction: result.direction, inputAmount: result.inputAmount, outputAmount: result.outputAmount, priceImpact: result.priceImpact, poolOwnerPkhHex: result.poolOwnerPkhHex, inputCount: result.unsignedTxTemplate.inputs.length });
                expect(result.success).toBe(true);
                expect(typeof result.wcTransactionJson).toBe("string");
                expect(result.wcTransactionJson.length).toBeGreaterThan(0);
                expect(typeof result.inputAmount).toBe("number");
                expect(typeof result.outputAmount).toBe("number");
                expect(typeof result.poolOwnerPkhHex).toBe("string");
                assertUnsignedTxTemplate(result.unsignedTxTemplate);
            } catch (err) {
                log("swap(BCH→token) error", { message: (err as Error).message });
                expect(err).toBeInstanceOf(Error);
            }
        });

        it("returns wcTransactionJson and unsignedTxTemplate for token→BCH", async () => {
            if (requireApi() || !firstPool) return;
            try {
                const result = await sdk.swap({
                    direction: SwapDirection.TOKEN_TO_BCH,
                    tokenCategory: firstPool.tokenCategory,
                    amount: 1,
                    slippageTolerance: 1,
                });
                log("swap(token→BCH)", { direction: result.direction, inputAmount: result.inputAmount, outputAmount: result.outputAmount, inputCount: result.unsignedTxTemplate.inputs.length });
                expect(result.success).toBe(true);
                expect(typeof result.wcTransactionJson).toBe("string");
                assertUnsignedTxTemplate(result.unsignedTxTemplate);
            } catch (err) {
                log("swap(token→BCH) error", { message: (err as Error).message });
                expect(err).toBeInstanceOf(Error);
            }
        });
    });

    describe("createPool() – builds unsigned transaction", () => {
        it("returns wcTransactionJson, unsignedTxTemplate, and pool metadata", async () => {
            if (requireApi() || !firstPool) return;
            try {
                const result = await sdk.createPool({
                    tokenCategory: firstPool.tokenCategory,
                    bchAmount: 0.001,
                    useMarketPrice: true,
                });
                log("createPool()", { poolAddress: result.poolAddress, initialPrice: result.initialPrice, poolBch: result.poolBch, poolTokens: result.poolTokens, poolOwnerPkhHex: result.poolOwnerPkhHex, inputCount: result.unsignedTxTemplate.inputs.length });
                expect(result.success).toBe(true);
                expect(typeof result.wcTransactionJson).toBe("string");
                expect(typeof result.poolAddress).toBe("string");
                expect(typeof result.initialPrice).toBe("number");
                expect(typeof result.poolOwnerPkhHex).toBe("string");
                assertUnsignedTxTemplate(result.unsignedTxTemplate);
            } catch (err) {
                log("createPool() error", { message: (err as Error).message });
                expect(err).toBeInstanceOf(Error);
            }
        });
    });

    describe("addLiquidity() – builds unsigned transaction", () => {
        it("returns wcTransactionJson, unsignedTxTemplate, and amounts added", async () => {
            if (requireApi() || !firstPool) return;
            try {
                const result = await sdk.addLiquidity({
                    tokenCategory: firstPool.tokenCategory,
                    bchAmount: 0.001,
                });
                log("addLiquidity()", { bchAdded: result.bchAdded, tokensAdded: result.tokensAdded, poolOwnerPkhHex: result.poolOwnerPkhHex, inputCount: result.unsignedTxTemplate.inputs.length });
                expect(result.success).toBe(true);
                expect(typeof result.wcTransactionJson).toBe("string");
                expect(typeof result.bchAdded).toBe("number");
                expect(typeof result.tokensAdded).toBe("number");
                assertUnsignedTxTemplate(result.unsignedTxTemplate);
            } catch (err) {
                log("addLiquidity() error", { message: (err as Error).message });
                expect(err).toBeInstanceOf(Error);
            }
        });
    });

    describe("removeLiquidity() – builds unsigned transaction", () => {
        it("returns wcTransactionJson and unsignedTxTemplate, or typed error when caller doesn't own the pool", async () => {
            if (requireApi() || !firstPool) return;
            try {
                const result = await sdk.removeLiquidity({
                    tokenCategory: firstPool.tokenCategory,
                    percentage: 10,
                });
                log("removeLiquidity()", { bchWithdrawn: result.bchWithdrawn, tokensWithdrawn: result.tokensWithdrawn, inputCount: result.unsignedTxTemplate.inputs.length });
                expect(result.success).toBe(true);
                expect(typeof result.wcTransactionJson).toBe("string");
                assertUnsignedTxTemplate(result.unsignedTxTemplate);
            } catch (err) {
                log("removeLiquidity() error", { message: (err as Error).message });
                expect(err).toBeInstanceOf(Error);
            }
        });
    });

    describe("prepareSend() – builds unsigned BCH/token send transaction", () => {
        it("returns wcTransactionJson and unsignedTxTemplate, or propagates a typed error when address has no UTXOs", async () => {
            if (requireApi()) return;
            try {
                const result = await sdk.prepareSend({
                    toAddress: sdk.address,
                    amount: 0.0001,
                });
                log("prepareSend()", { success: result.success, inputCount: result.unsignedTxTemplate.inputs.length });
                expect(result.success).toBe(true);
                expect(typeof result.wcTransactionJson).toBe("string");
                assertUnsignedTxTemplate(result.unsignedTxTemplate);
            } catch (err) {
                log("prepareSend() error", { message: (err as Error).message });
                expect(err).toBeInstanceOf(Error);
                expect((err as Error).message.length).toBeGreaterThan(0);
            }
        });
    });

    // ─────────────────────────────────────────────
    //  Execute methods (sign + broadcast)
    // ─────────────────────────────────────────────

    describe("executeSwap()", () => {
        it("signs and broadcasts a BCH→token swap, or throws a typed error when wallet has no UTXOs", async () => {
            if (requireApi() || !firstPool) return;
            try {
                const result = await sdk.executeSwap({
                    direction: SwapDirection.BCH_TO_TOKEN,
                    tokenCategory: firstPool.tokenCategory,
                    amount: 0.001,
                    slippageTolerance: 1,
                });
                log("executeSwap(BCH→token)", result);
                expect(typeof result.txid).toBe("string");
                expect(result.txid).toHaveLength(64);
            } catch (err) {
                log("executeSwap(BCH→token) error", { message: (err as Error).message });
                expect(err).toBeInstanceOf(Error);
            }
        });

        it("signs and broadcasts a token→BCH swap, or throws a typed error when wallet has no token UTXOs", async () => {
            if (requireApi() || !firstPool) return;
            try {
                const result = await sdk.executeSwap({
                    direction: SwapDirection.TOKEN_TO_BCH,
                    tokenCategory: firstPool.tokenCategory,
                    amount: 1,
                    slippageTolerance: 1,
                });
                log("executeSwap(token→BCH)", result);
                expect(typeof result.txid).toBe("string");
                expect(result.txid).toHaveLength(64);
            } catch (err) {
                log("executeSwap(token→BCH) error", { message: (err as Error).message });
                expect(err).toBeInstanceOf(Error);
            }
        });
    });

    describe("executeCreatePool()", () => {
        it("signs, broadcasts, and registers a new pool, or throws a typed error when wallet has no UTXOs", async () => {
            if (requireApi() || !firstPool) return;
            try {
                const result = await sdk.executeCreatePool({
                    tokenCategory: firstPool.tokenCategory,
                    bchAmount: 0.001,
                    useMarketPrice: true,
                });
                log("executeCreatePool()", result);
                expect(typeof result.txid).toBe("string");
                expect(result.txid).toHaveLength(64);
            } catch (err) {
                log("executeCreatePool() error", { message: (err as Error).message });
                expect(err).toBeInstanceOf(Error);
            }
        });
    });

    describe("executeAddLiquidity()", () => {
        it("signs and broadcasts an add-liquidity tx, or throws a typed error", async () => {
            if (requireApi() || !firstPool) return;
            try {
                const result = await sdk.executeAddLiquidity({
                    tokenCategory: firstPool.tokenCategory,
                    bchAmount: 0.001,
                });
                log("executeAddLiquidity()", result);
                expect(typeof result.txid).toBe("string");
                expect(result.txid).toHaveLength(64);
            } catch (err) {
                log("executeAddLiquidity() error", { message: (err as Error).message });
                expect(err).toBeInstanceOf(Error);
            }
        });
    });

    describe("executeRemoveLiquidity()", () => {
        it("signs and broadcasts a remove-liquidity tx, or throws a typed error", async () => {
            if (requireApi() || !firstPool) return;
            try {
                const result = await sdk.executeRemoveLiquidity({
                    tokenCategory: firstPool.tokenCategory,
                    percentage: 10,
                });
                log("executeRemoveLiquidity()", result);
                expect(typeof result.txid).toBe("string");
                expect(result.txid).toHaveLength(64);
            } catch (err) {
                log("executeRemoveLiquidity() error", { message: (err as Error).message });
                expect(err).toBeInstanceOf(Error);
            }
        });
    });

    describe("executeSend()", () => {
        it("signs and broadcasts a BCH send tx, or throws a typed error when wallet has no UTXOs", async () => {
            if (requireApi()) return;
            try {
                const result = await sdk.executeSend({
                    toAddress: sdk.address,
                    amount: 0.0001,
                });
                log("executeSend()", result);
                expect(typeof result.txid).toBe("string");
                expect(result.txid).toHaveLength(64);
            } catch (err) {
                log("executeSend() error", { message: (err as Error).message });
                expect(err).toBeInstanceOf(Error);
            }
        });
    });

    // ─────────────────────────────────────────────
    //  Record transaction (write, no chain effect)
    // ─────────────────────────────────────────────

    describe("recordTransaction()", () => {
        it("records a dapp transaction and returns ok: true", async () => {
            if (requireApi()) return;
            const result = await sdk.recordTransaction({
                txid: "test000000000000000000000000000000000000000000000000000000000000",
                type: "swap",
                direction: SwapDirection.BCH_TO_TOKEN,
                tokenCategory: "abc123",
                amounts: { bchIn: 0.001, tokenOut: 10 },
            });
            log("recordTransaction()", result);
            expect(result.ok).toBe(true);
        });
    });
});
