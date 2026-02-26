"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  AtomicCashSDK: () => AtomicCashSDK,
  Network: () => Network,
  SwapDirection: () => SwapDirection,
  SwapType: () => SwapType
});
module.exports = __toCommonJS(index_exports);

// src/AtomicCashSDK.ts
var import_libauth = require("@bitauth/libauth");
var import_cashscript = require("cashscript");

// src/contracts/atomic.json
var atomic_default = {
  contractName: "Atomic",
  constructorInputs: [
    {
      name: "poolOwnerPkh",
      type: "bytes20"
    }
  ],
  abi: [
    {
      name: "swapExactInput",
      inputs: []
    },
    {
      name: "swapExactOutput",
      inputs: []
    },
    {
      name: "addLiquidity",
      inputs: [
        {
          name: "poolOwnerPk",
          type: "pubkey"
        },
        {
          name: "poolOwnerSig",
          type: "sig"
        }
      ]
    },
    {
      name: "removeLiquidity",
      inputs: [
        {
          name: "poolOwnerPk",
          type: "pubkey"
        },
        {
          name: "poolOwnerSig",
          type: "sig"
        }
      ]
    }
  ],
  bytecode: "OP_OVER OP_0 OP_NUMEQUAL OP_IF OP_INPUTINDEX OP_UTXOTOKENCATEGORY OP_INPUTINDEX OP_OUTPUTTOKENCATEGORY OP_EQUALVERIFY OP_TXVERSION OP_2 OP_NUMEQUALVERIFY OP_INPUTINDEX OP_UTXOBYTECODE OP_INPUTINDEX OP_OUTPUTBYTECODE OP_EQUALVERIFY OP_INPUTINDEX OP_UTXOVALUE OP_INPUTINDEX OP_UTXOTOKENAMOUNT OP_MUL OP_INPUTINDEX OP_UTXOVALUE OP_INPUTINDEX OP_OUTPUTVALUE OP_SUB OP_ABS OP_3 OP_MUL e803 OP_DIV OP_INPUTINDEX OP_OUTPUTVALUE OP_SWAP OP_SUB OP_INPUTINDEX OP_OUTPUTTOKENAMOUNT OP_MUL OP_LESSTHANOREQUAL OP_NIP OP_NIP OP_ELSE OP_OVER OP_1 OP_NUMEQUAL OP_IF OP_INPUTINDEX OP_UTXOTOKENCATEGORY OP_INPUTINDEX OP_OUTPUTTOKENCATEGORY OP_EQUALVERIFY OP_TXVERSION OP_2 OP_NUMEQUALVERIFY OP_INPUTINDEX OP_UTXOBYTECODE OP_INPUTINDEX OP_OUTPUTBYTECODE OP_EQUALVERIFY OP_INPUTINDEX OP_UTXOVALUE OP_INPUTINDEX OP_UTXOTOKENAMOUNT OP_MUL OP_INPUTINDEX OP_UTXOVALUE OP_INPUTINDEX OP_OUTPUTVALUE OP_SUB OP_ABS OP_3 OP_MUL e803 OP_DIV OP_INPUTINDEX OP_OUTPUTVALUE OP_SWAP OP_SUB OP_INPUTINDEX OP_OUTPUTTOKENAMOUNT OP_MUL OP_LESSTHANOREQUAL OP_NIP OP_NIP OP_ELSE OP_OVER OP_2 OP_NUMEQUAL OP_IF OP_2 OP_PICK OP_HASH160 OP_EQUALVERIFY OP_ROT OP_ROT OP_CHECKSIGVERIFY OP_INPUTINDEX OP_UTXOTOKENCATEGORY OP_INPUTINDEX OP_OUTPUTTOKENCATEGORY OP_EQUALVERIFY OP_INPUTINDEX OP_UTXOBYTECODE OP_INPUTINDEX OP_OUTPUTBYTECODE OP_EQUAL OP_NIP OP_ELSE OP_SWAP OP_3 OP_NUMEQUALVERIFY OP_OVER OP_HASH160 OP_EQUALVERIFY OP_CHECKSIGVERIFY OP_INPUTINDEX OP_UTXOTOKENCATEGORY OP_INPUTINDEX OP_OUTPUTTOKENAMOUNT OP_0 OP_GREATERTHAN OP_IF OP_INPUTINDEX OP_OUTPUTTOKENCATEGORY OP_2DUP OP_EQUALVERIFY OP_INPUTINDEX OP_UTXOBYTECODE OP_INPUTINDEX OP_OUTPUTBYTECODE OP_2DUP OP_EQUALVERIFY OP_2DROP OP_DROP OP_ENDIF OP_DROP OP_1 OP_ENDIF OP_ENDIF OP_ENDIF",
  source: "pragma cashscript ^0.12.0;\n\ncontract Atomic(bytes20 poolOwnerPkh) {\n    function swapExactInput() {\n        bytes inputToken = tx.inputs[this.activeInputIndex].tokenCategory;\n        bytes outputToken = tx.outputs[this.activeInputIndex].tokenCategory;\n        require(inputToken == outputToken);\n        \n        require(tx.version == 2);\n        \n        bytes inputBytecode = tx.inputs[this.activeInputIndex].lockingBytecode;\n        bytes outputBytecode = tx.outputs[this.activeInputIndex].lockingBytecode;\n        require(inputBytecode == outputBytecode);\n        \n        int targetK = tx.inputs[this.activeInputIndex].value \n                    * tx.inputs[this.activeInputIndex].tokenAmount;\n        \n        int tradeValue = abs(\n            tx.inputs[this.activeInputIndex].value \n            - tx.outputs[this.activeInputIndex].value\n        );\n        int fee = (tradeValue * 3) / 1000;\n        \n        int effectiveOutputK = (tx.outputs[this.activeInputIndex].value - fee) \n                             * tx.outputs[this.activeInputIndex].tokenAmount;\n\n        require(effectiveOutputK >= targetK);\n    }\n\n    function swapExactOutput() {\n        bytes inputToken = tx.inputs[this.activeInputIndex].tokenCategory;\n        bytes outputToken = tx.outputs[this.activeInputIndex].tokenCategory;\n        require(inputToken == outputToken);\n        require(tx.version == 2);\n        \n        bytes inputBytecode = tx.inputs[this.activeInputIndex].lockingBytecode;\n        bytes outputBytecode = tx.outputs[this.activeInputIndex].lockingBytecode;\n        require(inputBytecode == outputBytecode);\n        \n        int targetK = tx.inputs[this.activeInputIndex].value \n                    * tx.inputs[this.activeInputIndex].tokenAmount;\n        \n        int tradeValue = abs(\n            tx.inputs[this.activeInputIndex].value \n            - tx.outputs[this.activeInputIndex].value\n        );\n        int fee = (tradeValue * 3) / 1000;\n        \n        int effectiveOutputK = (tx.outputs[this.activeInputIndex].value - fee) \n                             * tx.outputs[this.activeInputIndex].tokenAmount;\n        \n        require(effectiveOutputK >= targetK);\n    }\n\n    function addLiquidity(pubkey poolOwnerPk, sig poolOwnerSig) {\n        \n        require(hash160(poolOwnerPk) == poolOwnerPkh);\n        require(checkSig(poolOwnerSig, poolOwnerPk));\n        \n        bytes inputToken = tx.inputs[this.activeInputIndex].tokenCategory;\n        bytes outputToken = tx.outputs[this.activeInputIndex].tokenCategory;\n        require(inputToken == outputToken);\n        \n        bytes inputBytecode = tx.inputs[this.activeInputIndex].lockingBytecode;\n        bytes outputBytecode = tx.outputs[this.activeInputIndex].lockingBytecode;\n        require(inputBytecode == outputBytecode);\n    }\n\n    function removeLiquidity(pubkey poolOwnerPk, sig poolOwnerSig) {\n        \n        require(hash160(poolOwnerPk) == poolOwnerPkh);\n        require(checkSig(poolOwnerSig, poolOwnerPk));\n        \n        bytes inputToken = tx.inputs[this.activeInputIndex].tokenCategory;\n        if (tx.outputs[this.activeInputIndex].tokenAmount > 0) {\n            bytes outputToken = tx.outputs[this.activeInputIndex].tokenCategory;\n            require(inputToken == outputToken);\n            \n            bytes inputBytecode = tx.inputs[this.activeInputIndex].lockingBytecode;\n            bytes outputBytecode = tx.outputs[this.activeInputIndex].lockingBytecode;\n            require(inputBytecode == outputBytecode);\n        }\n    }\n}\n",
  debug: {
    bytecode: "78009c63c0cec0d188c2529dc0c7c0cd88c0c6c0d095c0c6c0cc9490539502e80396c0cc7c94c0d395a177776778519c63c0cec0d188c2529dc0c7c0cd88c0c6c0d095c0c6c0cc9490539502e80396c0cc7c94c0d395a177776778529c635279a9887b7badc0cec0d188c0c7c0cd8777677c539d78a988adc0cec0d300a063c0d16e88c0c7c0cd6e886d75687551686868",
    sourceMap: "4:4:28:5;;;;5:37:5:58;:27::73:1;6:39:6:60:0;:28::75:1;7:8:7:43;9:16:9:26:0;:30::31;:8::33:1;11:40:11:61:0;:30::78:1;12:42:12:63:0;:31::80:1;13:8:13:49;15:32:15:53:0;:22::60:1;16:32:16:53:0;:22::66:1;15;19::19:43:0;:12::50:1;20:25:20:46:0;:14::53:1;19:12;18:25:21:9;22:32:22:33:0;:19:::1;:37::41:0;:18:::1;24:43:24:64:0;:32::71:1;:74::77:0;:32:::1;25:42:25:63:0;:31::76:1;24;27:8:27:45;4:4:28:5;;;30::53::0;;;;31:37:31:58;:27::73:1;32:39:32:60:0;:28::75:1;33:8:33:43;34:16:34:26:0;:30::31;:8::33:1;36:40:36:61:0;:30::78:1;37:42:37:63:0;:31::80:1;38:8:38:49;40:32:40:53:0;:22::60:1;41:32:41:53:0;:22::66:1;40;44::44:43:0;:12::50:1;45:25:45:46:0;:14::53:1;44:12;43:25:46:9;47:32:47:33:0;:19:::1;:37::41:0;:18:::1;49:43:49:64:0;:32::71:1;:74::77:0;:32:::1;50:42:50:63:0;:31::76:1;49;52:8:52:45;30:4:53:5;;;55::67::0;;;;57:24:57:35;;:16::36:1;:8::54;58:25:58:37:0;:39::50;:8::53:1;60:37:60:58:0;:27::73:1;61:39:61:60:0;:28::75:1;62:8:62:43;64:40:64:61:0;:30::78:1;65:42:65:63:0;:31::80:1;66:8:66:49;55:4:67:5;;69::83::0;;;71:24:71:35;:16::36:1;:8::54;72::72:53;74:37:74:58:0;:27::73:1;75:23:75:44:0;:12::57:1;:60::61:0;:12:::1;:63:82:9:0;76:43:76:64;:32::79:1;77:20:77:45:0;:12::47:1;79:44:79:65:0;:34::82:1;80:46:80:67:0;:35::84:1;81:20:81:51:0;:12::53:1;75:63:82:9;;;69:4:83:5;;3:0:84:1;;",
    logs: [],
    requires: [
      {
        ip: 9,
        line: 7
      },
      {
        ip: 12,
        line: 9
      },
      {
        ip: 17,
        line: 13
      },
      {
        ip: 41,
        line: 27
      },
      {
        ip: 52,
        line: 33
      },
      {
        ip: 55,
        line: 34
      },
      {
        ip: 60,
        line: 38
      },
      {
        ip: 84,
        line: 52
      },
      {
        ip: 94,
        line: 57
      },
      {
        ip: 97,
        line: 58
      },
      {
        ip: 102,
        line: 62
      },
      {
        ip: 108,
        line: 66
      },
      {
        ip: 115,
        line: 71
      },
      {
        ip: 116,
        line: 72
      },
      {
        ip: 127,
        line: 77
      },
      {
        ip: 133,
        line: 81
      }
    ]
  },
  compiler: {
    name: "cashc",
    version: "0.12.1"
  },
  updatedAt: "2026-02-24T17:40:44.294Z"
};

// src/AtomicCashSDK.ts
var MAINNET_PREFIX = "bitcoincash";
var CHIPNET_PREFIX = "bchtest";
var DEFAULT_BASE_URL = {
  mainnet: "https://atomic.cash",
  chipnet: "https://chipnet.atomic.cash"
};
function hash160(data) {
  return import_libauth.ripemd160.hash(import_libauth.sha256.hash(data));
}
function deriveAddress(privateKeyBytes, prefix) {
  const pubKey = import_libauth.secp256k1.derivePublicKeyCompressed(privateKeyBytes);
  if (typeof pubKey === "string") {
    throw new Error(`Failed to derive public key: ${pubKey}`);
  }
  const pkh = hash160(pubKey);
  const result = (0, import_libauth.encodeCashAddress)({ prefix, type: "p2pkh", payload: pkh });
  if (typeof result === "string") {
    throw new Error(`Failed to encode CashAddress: ${result}`);
  }
  return result.address;
}
function toTokenAddress(address) {
  const decoded = (0, import_libauth.decodeCashAddress)(address);
  if (typeof decoded === "string") {
    return address;
  }
  if (decoded.type === "p2pkhWithTokens" || decoded.type === "p2shWithTokens") {
    return address;
  }
  const tokenType = decoded.type === "p2sh" ? "p2shWithTokens" : "p2pkhWithTokens";
  const encoded = (0, import_libauth.encodeCashAddress)({
    prefix: decoded.prefix,
    type: tokenType,
    payload: decoded.payload
  });
  if (typeof encoded === "string") {
    return address;
  }
  return encoded.address;
}
function parsePrivateKey(privateKey) {
  const trimmed = privateKey.trim();
  if (!/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    throw new Error(
      "privateKey must be a 64-character hex string representing a 32-byte secp256k1 private key."
    );
  }
  return (0, import_libauth.hexToBin)(trimmed);
}
var AtomicCashSDK = class {
  constructor(options) {
    this.authToken = null;
    this.authExpiresAt = 0;
    const { privateKey, network, baseUrl } = options;
    this.privateKeyBytes = parsePrivateKey(privateKey);
    const networkStr = typeof network === "string" ? network : network;
    this.networkName = networkStr === "chipnet" ? "chipnet" : "mainnet";
    const prefix = this.networkName === "chipnet" ? CHIPNET_PREFIX : MAINNET_PREFIX;
    this.baseUrl = baseUrl ?? DEFAULT_BASE_URL[this.networkName] ?? DEFAULT_BASE_URL.mainnet;
    const pubKey = import_libauth.secp256k1.derivePublicKeyCompressed(this.privateKeyBytes);
    if (typeof pubKey === "string") {
      throw new Error(`Failed to derive public key: ${pubKey}`);
    }
    this.publicKey = pubKey;
    this.publicKeyHex = (0, import_libauth.binToHex)(pubKey);
    this.address = deriveAddress(this.privateKeyBytes, prefix);
    this.tokenAddress = toTokenAddress(this.address);
  }
  /** Whether the SDK currently holds a valid auth token. */
  get isAuthenticated() {
    return this.authToken !== null && Date.now() < this.authExpiresAt;
  }
  // ─────────────────────────────────────────────────────────
  //  Internal fetch helper
  // ─────────────────────────────────────────────────────────
  async request(path, options) {
    if (!this.isAuthenticated) {
      await this.login();
    }
    const url = `${this.baseUrl}${path}`;
    const headers = {
      "Content-Type": "application/json",
      ...options?.headers
    };
    if (this.authToken) {
      headers["Authorization"] = `Bearer ${this.authToken}`;
    }
    const response = await fetch(url, {
      ...options,
      headers
    });
    const rawText = await response.text();
    let data;
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      throw new Error(
        `Non-JSON response from ${path} (HTTP ${response.status}): ${rawText.slice(0, 500)}`
      );
    }
    if (!response.ok) {
      const errorData = data;
      throw new Error(
        errorData.error ?? `HTTP ${response.status} ${path}: ${rawText.slice(0, 500)}`
      );
    }
    return data;
  }
  get(path) {
    return this.request(path, { method: "GET" });
  }
  post(path, body) {
    return this.request(path, {
      method: "POST",
      body: JSON.stringify(body)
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
  async login() {
    const rawPost = async (path, body) => {
      const res = await fetch(`${this.baseUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const text = await res.text();
      let data;
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(
          `Non-JSON response from ${path} (HTTP ${res.status}): ${text.slice(0, 500)}`
        );
      }
      if (!res.ok) {
        const err = data;
        throw new Error(err.error ?? `HTTP ${res.status} ${path}: ${text.slice(0, 500)}`);
      }
      return data;
    };
    const challengeRes = await rawPost(
      "/api/auth/challenge",
      { address: this.tokenAddress }
    );
    const msgBin = (0, import_libauth.utf8ToBin)(challengeRes.message);
    const msgHash = (0, import_libauth.hash256)(msgBin);
    const sig = import_libauth.secp256k1.signMessageHashDER(this.privateKeyBytes, msgHash);
    if (typeof sig === "string") {
      throw new Error(`Failed to sign challenge: ${sig}`);
    }
    const signatureHex = (0, import_libauth.binToHex)(sig);
    const verifyRes = await rawPost("/api/auth/verify", {
      address: this.tokenAddress,
      message: challengeRes.message,
      signatureHex,
      publicKeyHex: this.publicKeyHex
    });
    this.authToken = verifyRes.token;
    this.authExpiresAt = verifyRes.expiresAt;
    return verifyRes;
  }
  /**
   * Clear the stored auth token.
   * Subsequent API calls to protected endpoints will return 401 until `login()` is called again.
   */
  logout() {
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
  async signAndBroadcast(template) {
    const poolOwnerPkh = (0, import_libauth.hexToBin)(template.poolOwnerPkhHex);
    const provider = new import_cashscript.ElectrumNetworkProvider(this.networkName);
    const contract = new import_cashscript.Contract(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      atomic_default,
      [poolOwnerPkh],
      { provider }
    );
    const sigTemplate = new import_cashscript.SignatureTemplate(this.privateKeyBytes);
    let builder = new import_cashscript.TransactionBuilder({ provider });
    for (const input of template.inputs) {
      const utxo = {
        txid: input.txid,
        vout: input.vout,
        satoshis: BigInt(input.satoshis),
        token: input.token ? {
          category: input.token.category,
          amount: BigInt(input.token.amount)
        } : void 0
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
              contract.unlock.addLiquidity(this.publicKey, sigTemplate)
            );
            break;
          case "removeLiquidity":
            builder = builder.addInput(
              utxo,
              contract.unlock.removeLiquidity(this.publicKey, sigTemplate)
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
        token: output.token ? {
          category: output.token.category,
          amount: BigInt(output.token.amount)
        } : void 0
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
  getSwapQuote(params) {
    return this.post("/api/swap/quote", params);
  }
  /**
   * Build an unsigned swap transaction and return the WalletConnect transaction JSON.
   * The `userTokenAddress` defaults to the SDK's derived `tokenAddress`.
   *
   * POST /api/swap
   */
  swap(params) {
    return this.post("/api/swap", {
      ...params,
      userTokenAddress: params.userTokenAddress ?? this.tokenAddress
    });
  }
  /**
   * Build, sign, and broadcast a swap transaction in one step.
   * Requires the SDK to be authenticated (`login()` must be called first).
   *
   * @returns The broadcast transaction ID.
   */
  async executeSwap(params) {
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
  createPool(params) {
    return this.post("/api/pool/create", {
      ...params,
      ownerTokenAddress: params.ownerTokenAddress ?? this.tokenAddress
    });
  }
  /**
   * Build, sign, and broadcast a create-pool transaction, then register the pool.
   * Requires the SDK to be authenticated (`login()` must be called first).
   *
   * @returns The broadcast transaction ID.
   */
  async executeCreatePool(params) {
    const response = await this.createPool(params);
    const txid = await this.signAndBroadcast(response.unsignedTxTemplate);
    await this.registerPool({
      pkhHex: response.poolOwnerPkhHex,
      address: this.tokenAddress
    });
    return { txid };
  }
  /**
   * Build an unsigned add-liquidity transaction.
   * The `ownerTokenAddress` defaults to the SDK's derived `tokenAddress`.
   *
   * POST /api/pool/add-liquidity
   */
  addLiquidity(params) {
    return this.post("/api/pool/add-liquidity", {
      ...params,
      ownerTokenAddress: params.ownerTokenAddress ?? this.tokenAddress
    });
  }
  /**
   * Build, sign, and broadcast an add-liquidity transaction in one step.
   * Requires the SDK to be authenticated (`login()` must be called first).
   *
   * @returns The broadcast transaction ID.
   */
  async executeAddLiquidity(params) {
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
  removeLiquidity(params) {
    return this.post("/api/pool/remove-liquidity", {
      ...params,
      ownerTokenAddress: params.ownerTokenAddress ?? this.tokenAddress
    });
  }
  /**
   * Build, sign, and broadcast a remove-liquidity transaction in one step.
   * Requires the SDK to be authenticated (`login()` must be called first).
   *
   * @returns The broadcast transaction ID.
   */
  async executeRemoveLiquidity(params) {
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
  getPools() {
    return this.get("/api/pools");
  }
  /**
   * Fetch market price info for a token (across all its pools).
   *
   * GET /api/pools/price?tokenCategory=...
   */
  getPoolPrice(tokenCategory) {
    return this.get(
      `/api/pools/price?tokenCategory=${encodeURIComponent(tokenCategory)}`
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
  getTokensOverview() {
    return this.get("/api/tokens/overview");
  }
  /**
   * Fetch detailed stats for a single token.
   *
   * GET /api/tokens/:tokenCategory
   */
  getToken(tokenCategory) {
    return this.get(
      `/api/tokens/${encodeURIComponent(tokenCategory)}`
    );
  }
  /**
   * Fetch trade price history for a token.
   *
   * @param range - Time range: "24h" | "1d" | "7d" | "1w" | "30d" | "1m" (default: "30d")
   *
   * GET /api/tokens/:tokenCategory/price-history?range=...
   */
  getTokenPriceHistory(tokenCategory, range) {
    const qs = range ? `?range=${encodeURIComponent(range)}` : "";
    return this.get(
      `/api/tokens/${encodeURIComponent(tokenCategory)}/price-history${qs}`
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
  getBalances(address) {
    const addr = encodeURIComponent(address ?? this.address);
    return this.get(`/api/portfolio/balances?address=${addr}`);
  }
  /**
   * Fetch transaction history (dapp events) for an address.
   * Defaults to the SDK's derived address.
   *
   * GET /api/portfolio/history?address=...&limit=...
   */
  getPortfolioHistory(address, limit) {
    const addr = encodeURIComponent(address ?? this.address);
    const qs = limit != null ? `&limit=${limit}` : "";
    return this.get(`/api/portfolio/history?address=${addr}${qs}`);
  }
  /**
   * Fetch portfolio BCH value history over time for an address.
   * Defaults to the SDK's derived address.
   *
   * GET /api/portfolio/balance-history?address=...
   */
  getBalanceHistory(address) {
    const addr = encodeURIComponent(address ?? this.address);
    return this.get(`/api/portfolio/balance-history?address=${addr}`);
  }
  /**
   * Record a completed dapp transaction (swap, pool creation, liquidity event)
   * into the activity log. The `address` defaults to the SDK's derived address.
   *
   * POST /api/portfolio/transactions
   */
  recordTransaction(params) {
    return this.post("/api/portfolio/transactions", {
      ...params,
      address: params.address ?? this.address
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
  getRecentTrades(params) {
    const qs = new URLSearchParams();
    if (params?.limit != null) qs.set("limit", String(params.limit));
    if (params?.tokenCategory) qs.set("tokenCategory", params.tokenCategory);
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return this.get(`/api/trades/recent${query}`);
  }
  // ─────────────────────────────────────────────────────────
  //  Stats (read-only)
  // ─────────────────────────────────────────────────────────
  /**
   * Fetch aggregate swap volume statistics (24h, 30d, and prior periods).
   *
   * GET /api/stats/volume
   */
  getVolumeStats() {
    return this.get("/api/stats/volume");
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
  prepareSend(params) {
    return this.post("/api/tx/send", {
      ...params,
      fromAddress: params.fromAddress ?? this.address
    });
  }
  /**
   * Prepare, sign, and broadcast a BCH or CashToken send transaction in one step.
   * Requires the SDK to be authenticated (`login()` must be called first).
   *
   * @returns The broadcast transaction ID.
   */
  async executeSend(params) {
    const response = await this.prepareSend(params);
    const txid = await this.signAndBroadcast(response.unsignedTxTemplate);
    return { txid };
  }
  /**
   * Broadcast a signed raw transaction hex to the network.
   *
   * POST /api/tx/broadcast
   */
  broadcastTransaction(signedTxHex) {
    return this.post("/api/tx/broadcast", { signedTxHex });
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
  registerPool(params) {
    return this.post("/api/registry/register", params);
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
  getUserPools(address) {
    const addr = encodeURIComponent(address ?? this.address);
    return this.get(`/api/user/pools?address=${addr}`);
  }
};

// src/types.ts
var Network = /* @__PURE__ */ ((Network2) => {
  Network2["MAINNET"] = "mainnet";
  Network2["CHIPNET"] = "chipnet";
  return Network2;
})(Network || {});
var SwapDirection = /* @__PURE__ */ ((SwapDirection2) => {
  SwapDirection2["BCH_TO_TOKEN"] = "bch_to_token";
  SwapDirection2["TOKEN_TO_BCH"] = "token_to_bch";
  return SwapDirection2;
})(SwapDirection || {});
var SwapType = /* @__PURE__ */ ((SwapType2) => {
  SwapType2["EXACT_INPUT"] = "exact_input";
  SwapType2["EXACT_OUTPUT"] = "exact_output";
  return SwapType2;
})(SwapType || {});
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AtomicCashSDK,
  Network,
  SwapDirection,
  SwapType
});
