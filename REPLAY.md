# Check the evidence or use the pack

The [image](evidence/relief.v5) holds just the four cards. Return sheets stay outside the image, so a new sheet needs no rebuild. The [policy](evidence/policy.json), [pin](evidence/pin.json), [index](evidence/index.json) and bundles travel with the image.

| Question | MCP search | Portable receipt | CLI output |
| --- | --- | --- | --- |
| [Which tile belongs in each numbered seat?](cards/01-key.md) | `audio key` | [qr_e49c5eb3539c4f5e8a866dc5](evidence/layout.receipt.json) | [verify](evidence/layout.verify.json) · [cite](evidence/layout.cite.json) |
| [Is a plan possible from these readings?](cards/02-intake.md) | `seat ledger` | [qr_b350c84215004b009f04a3bd](evidence/intake.receipt.json) | [verify](evidence/intake.verify.json) · [cite](evidence/intake.cite.json) |
| [How can one empty pad suffice?](cards/03-moves.md) | `empty cradle` | [qr_51ffe07ba35d4349abd85008](evidence/moves.receipt.json) | [verify](evidence/moves.verify.json) · [cite](evidence/moves.cite.json) |
| [What does a fresh observation need?](cards/04-rescan.md) | `independent rescan` | [qr_f8d88cb94ad64c3f942b472c](evidence/rescan.receipt.json) | [verify](evidence/rescan.verify.json) · [cite](evidence/rescan.cite.json) |

## Reproduce one lookup

Run `npm ci --ignore-scripts --no-audit --no-fund` in the repository root with Node.js 24. The local packages are `@knolo/box` 0.1.2, `@knolo/mcp` 0.2.4 and `@knolo/cli` 6.2.11.

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify evidence/moves.receipt.json --pack evidence/relief.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite evidence/moves.receipt.json --pack evidence/relief.v5
```

Compare the two outputs with the **empty cradle** row above. Expected values include `ok: true`, `record-and-replay`, `allow` and the following bundle digest.

```text
sha256-54bbdb770765de706ae270f40efc16cad938e0993e9a3455e7f479852ebb6aa5
```

For all four lookups, run `npm test`. The [verifier](scripts/evidence.mjs) takes these steps.

1. Stage four named, regular files in an empty working directory. Build with Knolo Box and compare the image bytes, pin and policy. No home directory, chat, memory or return sheet enters the pack.
2. Mount the distributed image and policy at the pinned SHA-256 and state root. Start the published MCP server over local stdio with principal `box:reader`. Call `knolo_verify`.
3. Run `knolo_search` with each phrase. Require exactly one hit. Use `knolo_get` at its state root and compare the complete card to source. Parse the single `Rule` line as data.
4. Run `receipt verify` and `receipt cite` on every stored bundle and compare the JSON outputs. Match fresh plan and result roots, object IDs and byte ranges to the original retrievals.

To exercise **export** as well, run `npm run rebuild`. It repeats the build and searches, exports each new receipt by ID, verifies it and writes a separate `.scratch/local-*/new-evidence/` directory. Fresh receipts have new times and IDs. Expect the same image pin for unchanged source. Keep local mount files and audit logs out of version control.

## Use it from a host

A host can use [the stdio client](scripts/knolo.mjs) as a small example, or call `node scripts/review.mjs RETURN.json [FOLLOW_UP.json]` as a subprocess. Use the latter for a complete report.

- Start with [one sheet](examples/mixed.json). Keep exactly `kit`, `passId`, `pad` and `readings`. Use `RELIEF-06` and a pass ID of 1–48 characters beginning with a letter or digit. Subsequent characters may also include underscores, dots and hyphens.
- Only `EMPTY` confirms the pad is clear. Record one object per seat with integer `slot` (1 through 6) and exact uppercase `tile` from the key. Use JSON `null` for unreadable or empty seats. Order of rows is immaterial. Use UTF-8 JSON up to 64 KiB per file.
- Read JSON on stdout. Verification messages go to stderr. Exit 1 means a plan is available. Exit 2 asks for a recount. Exit 3 indicates usage, file, JSON or verification failure and yields no report. An exit of 0 still leaves `release` false.
- In [the mixed sheet](examples/mixed.json), the first move takes DELTA from seat 1 to PAD. RIDGE goes from seat 3 to seat 1, DUNE from 2 to 3, then DELTA from PAD to 2. That frees the pad for the remaining pair. A second observation needs a different pass ID. Test the failure paths with `node --test test/cli.test.mjs`.

To build the standalone exercise, run `npm run viewer` and open `review/cratecheck.html`. It embeds the same planner and a snapshot of the checked cards. It makes no live MCP calls. Its projected moves cannot create a follow-up pass.

For another kit, keep your own four source cards in a separate checkout, adapt the example sheets and tests, and use `npm run rebuild` to generate a new, separately reviewed image and receipt set. The planner supports unique uppercase IDs and a single pad. The illustrated viewer and exhaustive tests are specific to the six reliefs. Never reuse this release's pin or receipts for changed content.

## Upstream references

This example follows Knolo's [pack and mount guide](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md), [portable bundle workflow](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md) and [verified answer guide](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/verified-answer.md). The four cards, examples, code, images and recorded demo outputs are offered under [Apache-2.0](LICENSE). Installed dependencies retain their respective licenses.
