# Restore order with one empty cradle

A lift transfers exactly one identified tile to an empty location. Never stack, exchange two in one lift, use an extra surface or move a correctly seated tile. The separate pad starts and ends empty. Make a plan only for a complete, unambiguous layout.

Rule {"key":"moves","buffer":"PAD","capacity":1,"start":"lowest-misplaced-slot","destination":"vacant-only"}

Choose the lowest misplaced socket. Lift its tile to the pad. Find the exact tile belonging in the vacancy and move it there. Repeat until the tile waiting on the pad belongs in the vacancy. Return it and start again with the lowest misplaced socket.

Each misplaced tile needs one lift. In each nontrivial cycle, the first tile to move cannot go straight home because that socket is still occupied. It needs another lift. A cycle of k tiles therefore needs at least k+1 lifts. This procedure attains the bound with one pad. A move list is a proposal, never an observation.

中文　一次只移动一件，只能放入空位。从编号最小的错位槽开始，把其中的教具放上暂存垫。按空槽所需的编号逐个补位，最后把垫上的教具放回。每个长度为 k 的错位环需要 k+1 次移动。
