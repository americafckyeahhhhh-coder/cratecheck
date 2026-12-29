# CrateCheck

A teacher returns all six tactile maps. The audio guide says “touch the ridge in seat 1” and a child feels a river delta. **Can a loan desk fix the tray using just one empty pad?**

[Try the offline exercise · English / 中文](https://github.com/americafckyeahhhhh-coder/cratecheck/releases/download/v1.0.0/cratecheck.html) · [Replay the evidence](REPLAY.md) · [Windows and Linux checks](https://github.com/americafckyeahhhhh-coder/cratecheck/actions/workflows/replay.yml)

![The first five tiles are in the wrong seats. Two cycles require four and three lifts.](docs/tray.svg)

Save the HTML file and open it in a modern browser. Step through the moves, then select **Duplicate ID**. The tray still has six readings, but two seats claim CONE and none reports FOLD. The desk stops. Open the rule cards below the tray to see why. The offline exercise uses saved results. To check the live MCP and CLI path, use the commands below.

## Run the check

From this directory with Node.js 24 and npm, install the locked packages once. Verification and planning then run locally with no account, model, or hosted service.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
node scripts/review.mjs examples/mixed.json examples/rescan.json
```

Each invocation of `review.mjs` verifies the pack, reads its rules over MCP and returns JSON with the relevant citations. A proposed move never counts as a new observation.

| File(s) after `node scripts/review.mjs` | Result | Exit |
| --- | --- | --- |
| [examples/mixed.json](examples/mixed.json) | RESEAT · seven lifts | 1 |
| [examples/collision.json](examples/collision.json) | HOLD · re-read seats 5 and 6 | 2 |
| [examples/pad-occupied.json](examples/pad-occupied.json) | HOLD · clear the pad first | 2 |
| [examples/rescan.json](examples/rescan.json) | IN_PLACE · one clean observation | 0 |
| `examples/mixed.json examples/rescan.json` | RECHECKED · distinct follow-up matches | 0 |

## Inside the pack

[Four original cards](cards/) specify the seat key, intake checks, legal moves and rescan. Each has an English explanation, a declarative JSON rule and a Chinese summary. [The planner](src/desk.mjs) consumes the returned records. An [independent breadth-first search](test/desk.test.mjs) checks its lift count for all 720 returns, exploring 5,040 states including occupied pads.

[relief.v5](evidence/relief.v5) · [Pin](evidence/pin.json) · [Receipt bundles and outputs](evidence/) · [How to reuse the pack](REPLAY.md)

```text
sha256     f211dd764155b8ac75005cb8a3dddd4c39307b112d3ef0a31147c6eccede8f03
stateRoot  sha256-5d8815b588e18ba9b00307ca0aa89d9ea949331fa7d3c0bcdbba98cc210852c7
```

Receipts establish retrieval integrity. They cannot establish who scanned the tray, what physically moved, or whether to lend it again. All records and teaching materials are fictional. Built and tested with OpenAI Codex.

[Apache-2.0](LICENSE) · [Notice](NOTICE) · [Knolo](https://github.com/HiveForensics-AI/knolo-core)
