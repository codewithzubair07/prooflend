# ProofLend

**Zero-knowledge income eligibility — verified, not trusted.**

## Inspiration

Every time you check if you qualify for a loan, discount, or benefit online, you're asked to
upload your bank statement, payslip, or ID. You have to trust a server you don't control with
your actual financial life just to get a yes/no answer. That trust requirement is the problem —
not the eligibility check itself.

## What it does

ProofLend is an AI agent you talk to naturally — tell it what you're checking eligibility for,
and it walks you through a quick conversation to collect what's needed. Behind the scenes, your
income figure never leaves your device. Instead, a Midnight smart contract (written in Compact)
runs a zero-knowledge circuit that compares your private income against a public threshold and
returns only a boolean: eligible or not. The proof is verifiable — anyone can confirm the check
was done correctly — but nobody, not even us, ever sees the number itself.

We built a dual-panel demo to make this tangible instead of abstract: the left panel is your
private conversation; the right panel is the actual network log — everything that would leave
your device in a real deployment. Your income appears there only as a literal black redaction
bar. Only the proof call and the final true/false result are visible.

## How we built it

- **Compact smart contract** (`prooflend.compact`): defines a `checkEligibility` circuit that
  takes a public `threshold` and a private `witness` (`userIncome`), and uses `disclose()` to
  reveal only the comparison result — never the income value itself.
- **Witness layer** (`witnesses.ts`): TypeScript implementation that reads the user's income
  from local, in-memory state only.
- **Frontend**: React chat interface with a conversational AI agent (Grok API) that collects
  the threshold and income naturally, then visualizes the ZK proof generation step by step.

## Challenges we ran into

Midnight tooling access was rockier than expected this weekend — the community browser IDE we
initially relied on to compile and test the contract went down mid-hackathon, and a full local
WSL2 + Compact toolchain setup hit an installer failure we couldn't fully resolve within the
time we had left. Rather than lose the weekend to environment debugging, we prioritized building
a complete, working demonstration of the privacy model and eligibility flow end-to-end, with the
contract written and ready to compile once tooling access is available.

## What's next

- Verify and deploy `prooflend.compact` against the live Midnight testnet
- Wire the real Midnight.js SDK into the frontend in place of the simulated proof step
- Extend beyond a single income threshold to multi-factor eligibility (age, region, etc.)
- Add a real "connected data source" mode (bank/payslip integration) with the same zero-exposure
  guarantee

## Built with

React, Midnight / Compact, Grok API, lucide-react, IBM Plex fonts
