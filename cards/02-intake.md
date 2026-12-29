# Check the seat ledger before suggesting any moves

Use one snapshot for the named kit. Read each numbered socket once, with a positive integer slot and the exact tile ID printed on it. Row order is irrelevant. Do not infer, trim or fold case. Record an unreadable or empty seat as null. A repeat row is a repeat observation, not proof of a second tile. The operator must also confirm the pad is empty.

Rule {"key":"intake","pad":"EMPTY","unknown":"HOLD","duplicates":"HOLD","missing":"HOLD","foreign":"HOLD"}

If the sheet is absent, ambiguous, has extra fields, repeats a seat or a tile, contains a foreign ID, lacks a required ID, or the pad is not clear, stop. Identify the affected seats or IDs for a fresh observation. Do not propose a swap, guess a missing ID or silently deduplicate. Proceed only with a complete one-to-one correspondence.

中文　每个槽位仅记一行。空槽或读不清填 null。重号、缺号、未识别的教具、重复行或暂存垫未清空，都先重查，不能靠总数推定归还。
