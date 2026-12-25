# 小智 vs 竹兰 · 宝可梦象棋乐园（AI 交接说明书）

> 当家长换到 Windows 笔记本或其他电脑继续开发时，先读本文件即可 100% 接手全部背景与约定。

## 0. 项目与线上地址
- **GitHub 仓库**：`https://github.com/wangfeilongfelix/pokemon-chess.git`（分支：`main`）
- **iPad 永久线上网址（GitHub Pages）**：`https://wangfeilongfelix.github.io/pokemon-chess/`
- **网络小提示**：在国内网络环境下若 `git push` 直连超时，先读取当前系统代理（如 Clash 的本地 HTTP 代理端口）再执行推送即可秒传。

## 1. 目标用户与设计原则
- **玩家**：5 岁小女孩，刚学会国际象棋规则并刚开始实战，主要在 **iPad 触屏**上玩（不会用鼠标，点击优先 + 拖放辅助，防误触滚动）。
- **家长偏好**：
  - 不使用技术术语，沟通尽量大白话，改完直接验证。
  - **禁止使用 AI/TTS 机械语音旁白，也禁止使用任天堂 Switch 游戏里的老式电子怪叫**；全部使用已试听通过的真·动画原声 MP3（存放在 `sounds/sfx/`）。
  - 棋子画面全部采用官方高清宝可梦图鉴透明 PNG + 官方训练家立绘（存放在 `assets/`），白方配暖白金底座、黑方配深紫暗夜底座，右下角保留经典棋子角标，顶部可一键切回经典棋子。

## 2. 最终确认的 12 位角色与音效映射
| 棋子 | 白方：小智队（`assets/w_*.png`） | 音效（`sounds/sfx/`） | 黑方：竹兰队（`assets/b_*.png`） | 音效（`sounds/sfx/`） |
| :--- | :--- | :--- | :--- | :--- |
| ♔ 国王 | 小智 (`w_k.png`) | `ash_1..3.mp3`（3条随机，含松本梨香原声） | 竹兰 (`b_k.png`) | `cynthia_1..2.mp3`（2条随机） |
| ♕ 王后 | 皮卡丘 (`w_q.png`) | `pika_tap_1..5.mp3`（5条随机）+ 吃子大招 `pika_thunderbolt.mp3`（十万伏特） | 梦幻 (`b_q.png`) | `mew_1..4.mp3`（4条随机） |
| ♖ 战车 | 小火龙 (`w_r.png`) | `charmander_1.mp3` | 烈咬陆鲨 (`b_r.png`) | `garchomp_roar.mp3`（喷火龙龙吼） |
| ♗ 大象 | 妙蛙种子 (`w_b.png`) | `bulbasaur_1.mp3` | 果然翁 (`b_b.png`) | `wobbuffet_1.mp3` |
| ♘ 小马 | 甲贺忍蛙 (`w_n.png`) | `greninja_1.mp3` | 谜拟Q (`b_n.png`) | `mimikyu_1.mp3` |
| ♙ 小兵 | 伊布 (`w_p.png`) | `eevee_1..4.mp3`（4条随机） | 可达鸭 (`b_p.png`) | `psyduck_1.mp3` |

## 3. 核心模块与文件结构
- `index.html` / `styles.css`：纯静态网页（零构建步骤，直接兼容 GitHub Pages、Mac、Windows、iPad Safari）。
- `js/lib/`：本地内置 Three.js r147、`GLTFLoader`、`DRACOLoader`、`SkeletonUtils` 与 Draco WASM 解码器（零外网 CDN 依赖，离线与国内 iPad 秒开）。
- `assets/models/`：10 只现代宝可梦真 3D `.glb` 模型（`w_q` 皮卡丘、`w_r` 小火龙、`w_b` 妙蛙种子、`w_n` 甲贺忍蛙、`w_p` 伊布、`b_q` 梦幻、`b_r` 烈咬陆鲨、`b_b` 果然翁、`b_n` 谜拟Q、`b_p` 可达鸭），搭配程序精细 3D 小智/竹兰训练家国王模型。
- `js/world3d.js`：5 大手绘 3D 立体村庄与自然场景（🌿 草地村庄、❄️ 雪地木屋、🌧️ 雨天庭院、🏖️ 海边海浪、🌾 大草地风车）+ 4 种动态 3D 天气（☀️ 晴朗、💨 流动风带与飞叶、🌧️ 斜飞雨丝与水花涟漪、❄️ 漫天飘雪），含多层透光树叶大树、红瓦炊烟小屋、马车、200+ 株 3D 摇摆草叶及凹凸石砖草地贴图。
- `js/board3d.js`：火纹风 3D 立体战棋棋盘引擎（64 块独立弹性 3D 方块、高透明水晶象棋职业标志、四角光标与走格路径、180° 黑白翻转视角、上一步粉色发光轨迹、12 位角色专属走棋动画如甲贺忍蛙 360° 前空翻/谜拟Q潜入地底暗影潜袭、3 段式吃子技能攻击+镜头微震击飞特效，支持「3D 立体 / 高空 3D / 2D 平面」与「精灵棋子 / 真 3D 经典棋子」一键切换）。
- `js/engine.js`：纯 JS 国际象棋完整规则引擎（含将军、将死、逼和、攻击检测、挂子分析）。
- `js/pieces.js`：12 位官方图鉴棋子徽章、经典棋子 SVG 切换、12 张可收集贴纸配置。
- `js/audio.js`：多条原声不重复随机播放、吃子技能音效与属性合成层、升级/中心回复胜利曲。
- `js/puzzles.js`：42 道分级题库（`capture` 抓落单 12 关、`defend` 护伙伴 12 关、`mate1` 一步杀 18 关）。
- `js/ai.js`：温柔对战 AI（3 种预设棋局，支持执白小智先手与执黑竹兰后手）+ **杀王残局特训**（双车杀王、单后杀王、单车杀王，各 4 套摆法 + 逃跑国王 AI + 智能提示）。
- `js/app.js`：主界面控制器、iPad 触控交互、执白/执黑切换、对手走棋宝可梦语音互动、对战多步只读复盘回看（严禁悔棋）、吃子技能动效、**每日 3 项日常任务 & 连续打卡精灵球印章领奖励**、`localStorage` 存档。
- `test_verify.js`：Node.js 自动化测试脚本（每次改题库或规则后运行 `node test_verify.js` 确保 100% 通过）。
- `点我启动给iPad玩.command`（Mac 本地局域网启动） / `点我启动给iPad玩.bat`（Windows 本地局域网启动，已内置 `.glb` / `.wasm` MIME 支持）。

## 4. 改完代码后的标准检查与发布流程
1. 修改静态资源时记得同步递增 `index.html` 与 `js/pieces.js`、`js/audio.js` 里的 `?v=N` 缓存版本号，防止 iPad Safari 缓存旧文件。
2. 运行 `node test_verify.js` 确认全部 42 关 + 3 种对战 + 12 组残局摆法通过。
3. 提交并推送到 GitHub（`git add . && git commit -m "..." && git push`），GitHub Pages 约 1 分钟自动更新 iPad 线上版。
