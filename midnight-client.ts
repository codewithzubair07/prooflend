// midnight-client.ts
//
// This module shows how ProofLend's frontend is designed to connect to the real
// Midnight network once local tooling access is available. Right now the demo UI
// (prooflend-demo.jsx) simulates this flow client-side so the privacy story can be
// demonstrated end-to-end; this file documents the intended real integration.

import type { ProofLendPrivateState } from "./witnesses";

// These would point at Midnight's published testnet Node + Indexer endpoints.
// See: Midnight's "Latest Stable Release" page for current RPC URLs.
export const MIDNIGHT_CONFIG = {
  nodeUrl: process.env.MIDNIGHT_NODE_URL ?? "",
  indexerUrl: process.env.MIDNIGHT_INDEXER_URL ?? "",
  proofServerUrl: process.env.MIDNIGHT_PROOF_SERVER_URL ?? "http://localhost:6300",
};

/**
 * Intended real flow (not yet wired up):
 *
 * 1. Deploy `prooflend.compact` once to Midnight testnet, obtaining a contract address.
 * 2. In the browser, construct a Midnight.js `ContractProvider` pointed at
 *    MIDNIGHT_CONFIG.nodeUrl / indexerUrl, and a `ProofProvider` pointed at the local
 *    Docker proof server (MIDNIGHT_CONFIG.proofServerUrl).
 * 3. Call the deployed contract's `checkEligibility(threshold)` circuit, supplying the
 *    `witnesses` object from witnesses.ts so the private `userIncome` witness resolves
 *    from local state.
 * 4. Midnight.js handles ZK proof generation locally (via the proof server) and submits
 *    only the proof + public result to the network — the income value never leaves
 *    the browser/proof-server boundary.
 * 5. The returned transaction result includes the disclosed boolean, which the frontend
 *    reads and displays — exactly as the simulated version does today.
 *
 * export async function runEligibilityCheck(
 *   threshold: bigint,
 *   privateState: ProofLendPrivateState
 * ): Promise<boolean> {
 *   // const contract = await connectProofLendContract(MIDNIGHT_CONFIG, privateState);
 *   // const result = await contract.callTx.checkEligibility(threshold);
 *   // return result.public.isEligible;
 * }
 */
