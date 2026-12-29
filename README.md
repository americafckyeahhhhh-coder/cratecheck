# CrateCheck

An offline return desk for a six-piece tactile geography kit. The audio guide calls out socket numbers. The tray in [mixed.json](examples/mixed.json) has all six tiles, yet five descriptions point at the wrong reliefs.

**Can it be put back in order with one staging pad?** Yes. It takes seven lifts. A second sheet with the same number of readings, [collision.json](examples/collision.json), calls for a recount instead. Two sockets both claim CONE, and FOLD has no reading.

## Run locally

Use Node.js 24 and npm, from the root of this checkout. The install fetches locked packages. All checks after installation run locally, with no model or registry calls.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
node scripts/review.mjs examples/mixed.json
```

A plan exits with status 1. Use `node scripts/review.mjs examples/mixed.json examples/rescan.json` to review a separate simulated follow-up. The program never releases a kit.

## What is checked

- [Four original field cards](cards/) encode the seat key, intake rules, movement constraints and independent rescan requirement. Each includes a Chinese summary. Only those four files enter the V5 image.
- [The evidence directory](evidence/) contains the portable image, policy, pin and four exported Knolo receipt bundles with verify and cite output.
- [The verifier](scripts/evidence.mjs) rebuilds the image, mounts the distributed bytes over local MCP, runs fresh searches, reads each returned object and compares it with the source. It verifies the original receipts, compares stable query results and reads the declarative rules from the MCP responses.
- [The planner](src/desk.mjs) consumes those records. [A separate breadth-first search](test/desk.test.mjs) checks the minimum lift count for all 720 permutations using all 5,040 states, including states with a tile on the pad.

A receipt verifies a lookup. It cannot establish that an observer read the right tile or moved anything. All data are fictional. This example was developed, tested and documented with OpenAI Codex.

[Apache-2.0](LICENSE) · [Notice](NOTICE) · [Knolo](https://github.com/HiveForensics-AI/knolo-core)
