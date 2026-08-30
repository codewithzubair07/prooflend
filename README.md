# ProofLend

**Zero-knowledge income eligibility — verified, not trusted.**

Built for the MLH Midnight Hackathon (August 2026), AI Track.

## The problem

Every "check your eligibility" flow online works the same way: upload your payslip or bank
statement to a server, and trust them to handle it responsibly. ProofLend skips that trust
requirement entirely — your income never leaves your device, and only a cryptographic proof
of the eligibility result is ever shared.

## How it works

1. You chat naturally with an AI agent about what you're checking eligibility for (e.g. a loan
   with a ₹50,000 income threshold).
2. The agent collects the threshold and your income conversationally.
3. Instead of comparing the numbers itself, it calls a **Midnight smart contract** written in
   **Compact**. Your income is passed in as a **private witness** — never as a public input.
4. The contract's `checkEligibility` circuit compares your income to the threshold and uses
   `disclose()` to reveal **only the boolean result** — eligible or not. The income value itself
   never becomes part of the public/on-chain output.
5. The demo UI visualizes this with two panels: your private chat on the left, and the actual
   "network log" on the right — showing exactly what would leave your device in a real
   deployment. Your income shows up there only as a black redaction bar.

## Repo contents

| File | What it is |
|---|---|
| `prooflend.compact` | The Compact smart contract — defines the private witness (`userIncome`) and the `checkEligibility` circuit that discloses only a boolean. |
| `witnesses.ts` | The TypeScript witness implementation — reads the user's income from local, in-memory state only, matching the Midnight bulletin-board example pattern. |
| `prooflend-demo.jsx` | The React frontend — conversational AI agent (Grok API) + dual-panel privacy visualization + simulated proof-generation flow. |

## Status & honesty note

The Compact contract is written against Midnight's documented syntax (witness functions, ledger
state, `disclose()`), but has **not yet been verified against a live compiler** — the community
browser IDE we were using went down mid-hackathon, and a local WSL2 + Compact toolchain install
hit an installer failure we couldn't resolve in the time remaining. The frontend's proof step is
currently **simulated** to demonstrate the intended flow and privacy guarantees; it is not yet
wired to the real Midnight.js SDK.

## Next steps

- Compile and deploy `prooflend.compact` on Midnight testnet once tooling access is stable
- Replace the simulated proof step with real Midnight.js SDK calls
- Extend to multi-factor eligibility (age, region, etc.)
- Add a real connected-data-source mode with the same zero-exposure guarantee

## Built with

React · Midnight · Compact · Grok API · lucide-react · IBM Plex fonts
