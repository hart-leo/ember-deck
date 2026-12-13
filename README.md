[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/hart-leo/ember-deck/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/hart-leo/ember-deck/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# 余烬牌组 Ember Deck

一款浏览器里直接玩的 roguelike 卡牌构筑游戏，为 make.fun 的
best-roguelike-deckbuilder 悬赏而作。零网络请求、零外部库，纯静态文件。

## 玩法

- **爬塔选路**：10 层分支地图，每层从相邻节点里选一条路——普通战斗、精英、
  休息点、商店、随机事件，顶层是 Boss「守护者」，倒数第二层必是休息点。
- **回合制战斗**：每回合 3 点能量、抽 5 张牌；敌人头顶显示下一步意图
  （攻击数值/格挡/强化/诅咒），格挡每回合清零，靠读意图决定攻防。
- **构筑牌组**：起始 10 张牌（5 打击、4 防御、1 重击）；每场胜利三选一加牌，
  共 25 种卡（普通/罕见/稀有），含力量、敏捷、易伤、虚弱、中毒、抽牌、
  回能、消耗、群攻、回血、刷金等机制，每张可升级。
- **遗物**：8 种遗物（首回合能量、开局格挡、力量、抽牌、回血、金币加成等），
  精英战、事件、商店可得。
- **商店与休息**：买牌、买遗物、删牌（费用递增）瘦身牌组；
  休息点回 30% 血或升级一张牌。事件有献血换遗物、图书馆、赌博等抉择。
- **敌人**：8 种普通怪（单体与双怪组合）、2 种精英、1 个 Boss，
  血量随层数微涨；胜利回 4 血，种子可复现同一局，最佳分存 localStorage。

## 运行

直接用桌面浏览器打开 `game/index.html` 即可游玩（无需联网、无需服务器）；
或用任意静态服务器托管 `game/` 目录。地址栏加 `?seed=任意字符串` 可复现对局。

打包交付物（复制 `game/` 与 `screenshots/` 并生成 `dossier.json`）：

```sh
MAKEFUN_OUTPUT_DIR=/tmp/ember-out node main.ts
```

跑逻辑测试与贪心机器人 300 局平衡模拟：

```sh
node test.js
```

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
