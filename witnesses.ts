import { Ledger } from "./managed/prooflend/contract/index.cjs";
import { WitnessContext } from "@midnight-ntwrk/compact-runtime";

// Private state shape: holds the user's income locally.
// This value NEVER leaves the browser, is NEVER sent to a server,
// and is NEVER written to the public ledger.
export type ProofLendPrivateState = {
  readonly income: bigint;
};

export const createProofLendPrivateState = (income: bigint) => ({
  income,
});

// Witnesses give circuits access to private, off-chain state.
// `userIncome` simply returns the income value held in local state.
export const witnesses = {
  userIncome: ({
    privateState,
  }: WitnessContext<Ledger, ProofLendPrivateState>): [
    ProofLendPrivateState,
    bigint
  ] => [privateState, privateState.income],
};
