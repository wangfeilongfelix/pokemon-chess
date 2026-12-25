/**
 * openings.js — Targeted Opening Academy (Italian, Spanish, Four Knights, Scotch,
 * Queen's Gambit, Sicilian, French) + Real-time Opening Recognizer & SAN Formatter.
 * Works in both Browser (window.ChessOpenings) and Node.js (module.exports).
 */
(function (root) {
  'use strict';

  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const OPENINGS = [
    {
      id: 'italian_piano',
      icon: '🇮🇹',
      name: '意大利开局',
      shortName: '意大利·经典',
      tag: '入门首选',
      summary: '最快出动大象和骑士，直接瞄准最弱的 f7 格并尽早王车易位！',
      steps: [
        {
          from: 'e2', to: 'e4', san: 'e4',
          tipW: '第一步【1. e4】：派中心伊布往前走两格，抢占大棋盘正中心，同时给妙蛙种子和皮卡丘开门！',
          tipB: '对手走出了王兵开局 1. e4，准备抢占中心。',
        },
        {
          from: 'e7', to: 'e5', san: 'e5',
          tipW: '对手也用 e5 抢占中心，接下来出动骑士攻击它！',
          tipB: '第一步【1... e5】：派中心可达鸭顶上去，坚决不让白方独占正中心！',
        },
        {
          from: 'g1', to: 'f3', san: 'Nf3',
          tipW: '第二步【2. Nf3】：甲贺忍蛙跳到 f3，既抢占好位置，又直接瞄准吃掉黑方的 e5 小兵！',
          tipB: '白方甲贺忍蛙跳出攻击我们的 e5 小兵，快派伙伴来保护它！',
        },
        {
          from: 'b8', to: 'c6', san: 'Nc6',
          tipW: '对手用骑士保护了 e5 小兵，现在轮到意大利开局的招牌一步啦！',
          tipB: '第二步【2... Nc6】：谜拟Q跳到 c6，稳稳保护住我们的 e5 可达鸭！',
        },
        {
          from: 'f1', to: 'c4', san: 'Bc4',
          tipW: '第三步【3. Bc4】：意大利开局招牌招！妙蛙种子冲到 c4，远远瞄准黑方最薄弱的 f7 格！',
          tipB: '白方走出经典的意大利象 Bc4，我们也派出大象针锋相对！',
        },
        {
          from: 'f8', to: 'c5', san: 'Bc5',
          tipW: '对手走 Bc5 应对，我们接下来准备把小智藏进城堡或架好中心！',
          tipB: '第三步【3... Bc5】：果然翁也飞到 c5，同样瞄准白方薄弱的 f2 格，气势拉满！',
        },
        {
          from: 'c2', to: 'c3', san: 'c3',
          tipW: '第四步【4. c3】：轻轻推一步 c3 伊布，准备下一步冲 d4 占领双中心，也给妙蛙种子留退路！',
          tipB: '白方准备推 d4 抢双中心，我们立刻派另一只骑士反击它的 e4 兵！',
        },
        {
          from: 'g8', to: 'f6', san: 'Nf6',
          tipW: '黑方骑士反击我们的 e4 兵啦，用 d3 稳稳护住它！',
          tipB: '第四步【4... Nf6】：另一只谜拟Q跳到 f6，边出子边攻击白方的 e4 兵，同时准备易位！',
        },
        {
          from: 'd2', to: 'd3', san: 'd3',
          tipW: '第五步【5. d3】：稳稳保护住 e4 伊布，同时打通左边妙蛙种子的出路！',
          tipB: '白方保住了中心，现在快让竹兰王车易位躲进安全城堡！',
        },
        {
          from: 'e8', to: 'g8', san: 'O-O',
          tipW: '对手王车易位成功啦，我们也快让小智和小火龙王车易位！',
          tipB: '第五步【5... O-O】：把竹兰向右走两格完成短易位！国王藏进城堡，烈咬陆鲨也出动啦！',
        },
        {
          from: 'e1', to: 'g1', san: 'O-O',
          tipW: '第六步【6. O-O】：把小智向右走两格完成短易位！小智躲进安全城堡，完美收官！',
          tipB: '白方也完成易位，再推一步 d6 稳固阵地就圆满完成意大利开局！',
        },
        {
          from: 'd7', to: 'd6', san: 'd6',
          tipW: '太棒啦！整套经典意大利开局（安静变例）圆满完成！',
          tipB: '第六步【6... d6】：稳稳加固 e5 中心，并放另一只果然翁出门，完美收官！',
        },
      ],
    },
    {
      id: 'italian_two_knights',
      icon: '🐴',
      name: '意大利·双马防御',
      shortName: '意大利·双马',
      tag: '必学变例',
      summary: '黑方第 3 步先跳双马反击 e4，双方节奏明快、攻守兼备！',
      steps: [
        {
          from: 'e2', to: 'e4', san: 'e4',
          tipW: '第一步【1. e4】：中心伊布进两格，抢占中心！',
          tipB: '白方走 1. e4 抢中心。',
        },
        {
          from: 'e7', to: 'e5', san: 'e5',
          tipW: '对手回应 e5，继续出动骑士！',
          tipB: '第一步【1... e5】：中心可达鸭针锋相对！',
        },
        {
          from: 'g1', to: 'f3', san: 'Nf3',
          tipW: '第二步【2. Nf3】：甲贺忍蛙跳出攻击 e5！',
          tipB: '白方出马攻兵，快出马防守！',
        },
        {
          from: 'b8', to: 'c6', san: 'Nc6',
          tipW: '黑方护住了 e5，接下来亮出意大利象！',
          tipB: '第二步【2... Nc6】：谜拟Q跳到 c6 稳守 e5！',
        },
        {
          from: 'f1', to: 'c4', san: 'Bc4',
          tipW: '第三步【3. Bc4】：妙蛙种子飞到 c4，瞄准黑方 f7 弱点！',
          tipB: '面对意大利象，这次试试积极主动的双马防御！',
        },
        {
          from: 'g8', to: 'f6', san: 'Nf6',
          tipW: '对手走出双马防御 3...Nf6 攻击 e4 啦！用 d3 稳稳护住中心兵！',
          tipB: '第三步【3... Nf6】：双马防御招牌招！直接跳出第二只谜拟Q反击白方 e4！',
        },
        {
          from: 'd2', to: 'd3', san: 'd3',
          tipW: '第四步【4. d3】：不急着乱冲，先稳稳护住 e4 兵并给另一只妙蛙种子让路！',
          tipB: '白方保住了中心，现在把果然翁大象请出来！',
        },
        {
          from: 'f8', to: 'c5', san: 'Bc5',
          tipW: '黑方也出象了，赶紧让小智王车易位躲进城堡！',
          tipB: '第四步【4... Bc5】：果然翁站上 c5 黄金斜线，瞄准 f2 并为易位铺路！',
        },
        {
          from: 'e1', to: 'g1', san: 'O-O',
          tipW: '第五步【5. O-O】：把小智向右走两格完成短易位，安全又稳健！',
          tipB: '白方易位成功，先推 d6 稳固中心兵！',
        },
        {
          from: 'd7', to: 'd6', san: 'd6',
          tipW: '黑方稳固了 e5，我们补一步 c3 给象留退路并支持中心！',
          tipB: '第五步【5... d6】：加固 e5 中心并打开白格大象的出路！',
        },
        {
          from: 'c2', to: 'c3', san: 'c3',
          tipW: '第六步【6. c3】：给妙蛙种子留好 b3 退路，阵型超级扎实！',
          tipB: '最后让竹兰完成王车易位就大功告成啦！',
        },
        {
          from: 'e8', to: 'g8', san: 'O-O',
          tipW: '太棒啦！意大利双马防御整套招法全部通关！',
          tipB: '第六步【6... O-O】：竹兰向右走两格完成短易位，双马防御圆满收官！',
        },
      ],
    },
    {
      id: 'spanish_morphy',
      icon: '🇪🇸',
      name: '西班牙开局',
      shortName: '西班牙·主线',
      tag: '冠军最爱',
      summary: '大象走 Bb5 压制守护 e5 的骑士，世界冠军最常下的经典大开局！',
      steps: [
        {
          from: 'e2', to: 'e4', san: 'e4',
          tipW: '第一步【1. e4】：中心伊布冲两格，抢占正中心！',
          tipB: '对手走 1. e4，准备开启西班牙大战。',
        },
        {
          from: 'e7', to: 'e5', san: 'e5',
          tipW: '对手应 e5，继续跳马攻中心！',
          tipB: '第一步【1... e5】：中心可达鸭正面迎战！',
        },
        {
          from: 'g1', to: 'f3', san: 'Nf3',
          tipW: '第二步【2. Nf3】：甲贺忍蛙跳到 f3，攻击黑方 e5 小兵！',
          tipB: '白方攻我们中心兵，出马护住！',
        },
        {
          from: 'b8', to: 'c6', san: 'Nc6',
          tipW: '黑方用 c6 骑士护住了 e5，接下来亮出西班牙开局的王牌一招！',
          tipB: '第二步【2... Nc6】：谜拟Q跳到 c6 守护 e5 小兵！',
        },
        {
          from: 'f1', to: 'b5', san: 'Bb5',
          tipW: '第三步【3. Bb5】：西班牙开局招牌招！妙蛙种子直逼 b5，威慑保护 e5 的黑骑士！',
          tipB: '白方走出大名鼎鼎的西班牙象 Bb5！用最经典的 a6 赶走它！',
        },
        {
          from: 'a7', to: 'a6', san: 'a6',
          tipW: '黑方走 a6 问候我们的大象啦，妙蛙种子优雅退一格到 a4 保持压力！',
          tipB: '第三步【3... a6】：经典墨菲防御！推一步边兵礼貌地把白方妙蛙种子往回赶！',
        },
        {
          from: 'b5', to: 'a4', san: 'Ba4',
          tipW: '第四步【4. Ba4】：退到 a4，既保住好象，又继续给黑方施压！',
          tipB: '白象退到 a4，现在迅速跳出另一只骑士攻击白方 e4 兵！',
        },
        {
          from: 'g8', to: 'f6', san: 'Nf6',
          tipW: '黑马反击 e4 啦，别怕，白方直接王车易位，等会用车保护 e4！',
          tipB: '第四步【4... Nf6】：出动第二只谜拟Q，瞄准白方 e4 中心兵！',
        },
        {
          from: 'e1', to: 'g1', san: 'O-O',
          tipW: '第五步【5. O-O】：把小智向右走两格完成短易位！国王进城堡，小火龙准备出击！',
          tipB: '白方易位啦，稳健地把果然翁摆到 e7 准备易位！',
        },
        {
          from: 'f8', to: 'e7', san: 'Be7',
          tipW: '黑象走到 e7 准备易位，我们把小火龙开到 e1 稳稳守住中心！',
          tipB: '第五步【5... Be7】：果然翁走到 e7 挡住中心 e 线，下一手就能安心易位！',
        },
        {
          from: 'f1', to: 'e1', san: 'Re1',
          tipW: '第六步【6. Re1】：小火龙站上中心 e1 格，稳稳守住 e4 伊布！',
          tipB: '推 b5 把白方大象再赶远一点！',
        },
        {
          from: 'b7', to: 'b5', san: 'b5',
          tipW: '黑兵继续赶象，妙蛙种子退到最安全的黄金斜线 b3！',
          tipB: '第六步【6... b5】：推 b5 扩大地盘，顺便解除白象对 c6 骑士的牵制！',
        },
        {
          from: 'a4', to: 'b3', san: 'Bb3',
          tipW: '第七步【7. Bb3】：妙蛙种子稳稳退守 b3，西班牙开局大功告成！',
          tipB: '最后补一步 d6 稳固阵型，西班牙墨菲防御满分通关！',
        },
        {
          from: 'd7', to: 'd6', san: 'd6',
          tipW: '太厉害啦！整套世界冠军级【西班牙开局】圆满掌握！',
          tipB: '第七步【7... d6】：稳固 e5 中心并准备易位，完美化解西班牙攻势！',
        },
      ],
    },
    {
      id: 'four_knights',
      icon: '🛡️',
      name: '四马开局',
      shortName: '四马开局',
      tag: '稳健扎实',
      summary: '四只骑士全部第一时间奔赴前线，最不容易出错的对称开局！',
      steps: [
        { from: 'e2', to: 'e4', san: 'e4', tipW: '第一步【1. e4】：伊布占领中心！', tipB: '白方走 1. e4。' },
        { from: 'e7', to: 'e5', san: 'e5', tipW: '黑方应 e5。', tipB: '第一步【1... e5】：可达鸭对占中心！' },
        { from: 'g1', to: 'f3', san: 'Nf3', tipW: '第二步【2. Nf3】：先派右边甲贺忍蛙跳出！', tipB: '白方出马攻兵。' },
        { from: 'b8', to: 'c6', san: 'Nc6', tipW: '黑方护兵，现在派第二只甲贺忍蛙登场！', tipB: '第二步【2... Nc6】：谜拟Q跳出守中心！' },
        { from: 'b1', to: 'c3', san: 'Nc3', tipW: '第三步【3. Nc3】：第二只甲贺忍蛙也跳到 c3 守护 e4！', tipB: '白方双马齐出，我们也跳出第二只谜拟Q！' },
        { from: 'g8', to: 'f6', san: 'Nf6', tipW: '四只骑士齐聚战场！现在出动妙蛙种子到 b5！', tipB: '第三步【3... Nf6】：四马开局成型！双马互相照应！' },
        { from: 'f1', to: 'b5', san: 'Bb5', tipW: '第四步【4. Bb5】：妙蛙种子飞上 b5 牵制黑骑士！', tipB: '白方走 Bb5，我们也对称走出 Bb4！' },
        { from: 'f8', to: 'b4', san: 'Bb4', tipW: '双方完全对称，先让小智王车易位躲进城堡！', tipB: '第四步【4... Bb4】：果然翁也对称冲上 b4 压制白骑士！' },
        { from: 'e1', to: 'g1', san: 'O-O', tipW: '第五步【5. O-O】：把小智向右走两格，安全短易位！', tipB: '白方易位啦，竹兰也立刻王车易位！' },
        { from: 'e8', to: 'g8', san: 'O-O', tipW: '双方都易位啦，补一步 d3 稳固中心，完美收官！', tipB: '第五步【5... O-O】：把竹兰向右走两格完成安全短易位！' },
        { from: 'd2', to: 'd3', san: 'd3', tipW: '第六步【6. d3】：稳稳撑住 e4，打开另一只妙蛙种子的通道！', tipB: '最后黑方也对称走 d6 完成整套四马开局！' },
        { from: 'd7', to: 'd6', san: 'd6', tipW: '超棒！四马开局稳健满分！', tipB: '第六步【6... d6】：稳固 e5 中心，对称四马开局圆满完成！' },
      ],
    },
    {
      id: 'scotch',
      icon: '⚔️',
      name: '苏格兰开局',
      shortName: '苏格兰开局',
      tag: '主动进攻',
      summary: '第 3 步立刻冲 d4 爆破中心，棋局立刻敞亮开阔、充满战术！',
      steps: [
        { from: 'e2', to: 'e4', san: 'e4', tipW: '第一步【1. e4】：伊布抢占中心！', tipB: '白方 1. e4 开局。' },
        { from: 'e7', to: 'e5', san: 'e5', tipW: '黑方应对 e5。', tipB: '第一步【1... e5】：可达鸭稳占中心！' },
        { from: 'g1', to: 'f3', san: 'Nf3', tipW: '第二步【2. Nf3】：甲贺忍蛙跳出攻击 e5！', tipB: '白方出马攻兵。' },
        { from: 'b8', to: 'c6', san: 'Nc6', tipW: '黑方护兵，现在果断发动苏格兰开局！', tipB: '第二步【2... Nc6】：谜拟Q跳出守护 e5！' },
        { from: 'd2', to: 'd4', san: 'd4', tipW: '第三步【3. d4】：苏格兰开局招牌一击！立刻冲中心小兵打开局面！', tipB: '白方冲 d4 挑战中心，必须果断吃掉它！' },
        { from: 'e5', to: 'd4', san: 'exd4', tipW: '黑兵吃掉了 d4，用甲贺忍蛙吃回来占领中心制高点！', tipB: '第三步【3... exd4】：用 e5 可达鸭吃掉白方 d4 兵，消除白方双中心！' },
        { from: 'f3', to: 'd4', san: 'Nxd4', tipW: '第四步【4. Nxd4】：甲贺忍蛙帅气吃回 d4，控制大片中心格！', tipB: '白马占了中心，快派出果然翁反击！' },
        { from: 'f8', to: 'c5', san: 'Bc5', tipW: '黑象瞄准我们的 d4 甲贺忍蛙啦，用妙蛙种子走到 e3 稳稳保护！', tipB: '第四步【4... Bc5】：果然翁冲到 c5，立刻攻击白方中心骑士！' },
        { from: 'c1', to: 'e3', san: 'Be3', tipW: '第五步【5. Be3】：妙蛙种子出动到 e3，稳稳护住中心甲贺忍蛙！', tipB: '现在派梦幻王后出击 f6，再加一层压力！' },
        { from: 'd8', to: 'f6', san: 'Qf6', tipW: '黑方梦幻压过来了，推一步 c3 像水泥一样把 d4 骑士焊牢！', tipB: '第五步【5... Qf6】：梦幻出动到 f6，联手果然翁压制白方 d4 骑士！' },
        { from: 'c2', to: 'c3', san: 'c3', tipW: '第六步【6. c3】：稳稳加固 d4 中心阵地，苏格兰开局满分完成！', tipB: '把另一只骑士跳到 e7 准备王车易位！' },
        { from: 'g8', to: 'e7', san: 'Nge7', tipW: '精彩！苏格兰开局全部招法掌握啦！', tipB: '第六步【6... Nge7】：另一只谜拟Q跳到 e7，下一手就能舒服易位！' },
      ],
    },
    {
      id: 'queens_gambit',
      icon: '👑',
      name: '后翼弃兵',
      shortName: '后翼弃兵',
      tag: '经典 d4',
      summary: '最著名的后兵开局（1.d4 d5 2.c4），从后翼抢占大片中心空间！',
      steps: [
        { from: 'd2', to: 'd4', san: 'd4', tipW: '第一步【1. d4】：后前伊布走两格，开启经典的后兵布局！', tipB: '白方走出稳健的 1. d4。' },
        { from: 'd7', to: 'd5', san: 'd5', tipW: '黑方对称走 d5，现在送出大名鼎鼎的“后翼弃兵”！', tipB: '第一步【1... d5】：稳稳顶住中心，不让白方白占空间！' },
        { from: 'c2', to: 'c4', san: 'c4', tipW: '第二步【2. c4】：后翼弃兵招牌招！用边兵引开黑方的中心 d5 兵！', tipB: '面对后翼弃兵，稳健地走 e6 拒绝吃兵、死守中心！' },
        { from: 'e7', to: 'e6', san: 'e6', tipW: '黑方用 e6 稳守 d5（拒弃兵变例），我们出动骑士继续向中心施压！', tipB: '第二步【2... e6】：后翼拒弃兵！用 e6 稳稳护住 d5 中心，同时给果然翁开门！' },
        { from: 'b1', to: 'c3', san: 'Nc3', tipW: '第三步【3. Nc3】：甲贺忍蛙跳到 c3，给 d5 再加一份压力！', tipB: '我们也跳出骑士保护中心！' },
        { from: 'g8', to: 'f6', san: 'Nf6', tipW: '黑马跳出护中心，派出妙蛙种子到 g5 牵制它！', tipB: '第三步【3... Nf6】：谜拟Q跳到 f6，既守中心又准备王车易位！' },
        { from: 'c1', to: 'g5', san: 'Bg5', tipW: '第四步【4. Bg5】：妙蛙种子直扑 g5，帅气牵制黑方的 f6 骑士！', tipB: '用果然翁走到 e7 解除牵制，准备易位！' },
        { from: 'f8', to: 'e7', san: 'Be7', tipW: '黑方解开了牵制，走一步 e3 稳固中心并释放另一只妙蛙种子！', tipB: '第四步【4... Be7】：果然翁挡住牵制，下一步就能安全易位啦！' },
        { from: 'e2', to: 'e3', san: 'e3', tipW: '第五步【5. e3】：把阵型连成铁板一块，同时打开白格妙蛙种子的出路！', tipB: '赶紧让竹兰王车易位进入安全城堡！' },
        { from: 'e8', to: 'g8', san: 'O-O', tipW: '对手易位啦，我们再跳出右边甲贺忍蛙到 f3！', tipB: '第五步【5... O-O】：把竹兰向右走两格完成安全短易位！' },
        { from: 'g1', to: 'f3', san: 'Nf3', tipW: '第六步【6. Nf3】：双马双象全部就位，后翼弃兵布局完美成型！', tipB: '黑方再把另一只骑士跳到 d7，阵型固若金汤！' },
        { from: 'b8', to: 'd7', san: 'Nbd7', tipW: '太棒了！经典的【后翼弃兵】你已经会下啦！', tipB: '第六步【6... Nbd7】：第二只谜拟Q出动支援中心，满分完成！' },
      ],
    },
    {
      id: 'sicilian',
      icon: '🐉',
      name: '西西里防御',
      shortName: '西西里防御',
      tag: '高手必学',
      summary: '黑方 1...c5 犀利反击白方 1.e4，职业棋手胜率最高的不对称战斗开局！',
      steps: [
        { from: 'e2', to: 'e4', san: 'e4', tipW: '第一步【1. e4】：伊布占领中心！', tipB: '白方走 1. e4，这次用超帅的西西里防御反击！' },
        { from: 'c7', to: 'c5', san: 'c5', tipW: '黑方走出了犀利的西西里防御 1...c5！出动骑士准备冲 d4！', tipB: '第一步【1... c5】：西西里防御招牌招！从侧面抢夺 d4 中心格！' },
        { from: 'g1', to: 'f3', san: 'Nf3', tipW: '第二步【2. Nf3】：甲贺忍蛙先跳 f3，为冲 d4 做好准备！', tipB: '推一步 d6 稳控 e5 格并打开大象通道！' },
        { from: 'd7', to: 'd6', san: 'd6', tipW: '现在果断推 d4 打开西西里开放局面！', tipB: '第二步【2... d6】：稳扎稳打，防止白兵冲 e5，并帮大象开门！' },
        { from: 'd2', to: 'd4', san: 'd4', tipW: '第三步【3. d4】：开放式西西里！主动冲中心争夺空间！', tipB: '用侧翼 c5 兵吃掉白方中心 d4 兵，赚到中心兵多数！' },
        { from: 'c5', to: 'd4', san: 'cxd4', tipW: '用甲贺忍蛙吃回 d4 占领中心！', tipB: '第三步【3... cxd4】：用边兵换中心兵，顺便打开半开放的 c 线！' },
        { from: 'f3', to: 'd4', san: 'Nxd4', tipW: '第四步【4. Nxd4】：甲贺忍蛙稳坐中心！', tipB: '立刻出动骑士攻击白方 e4 兵！' },
        { from: 'g8', to: 'f6', san: 'Nf6', tipW: '黑马攻过来了，用另一只甲贺忍蛙跳 c3 稳稳保护 e4！', tipB: '第四步【4... Nf6】：谜拟Q跳出直指白方 e4 中心兵！' },
        { from: 'b1', to: 'c3', san: 'Nc3', tipW: '第五步【5. Nc3】：稳稳守住 e4，双马都站在黄金格！', tipB: '经典纳道夫变例走 a6，挡住 b5 格！' },
        { from: 'a7', to: 'a6', san: 'a6', tipW: '黑方走 a6，我们把妙蛙种子摆到 e2 准备王车易位！', tipB: '第五步【5... a6】：世界冠军最爱的纳道夫西西里！彻底封死白方 b5 跳点！' },
        { from: 'f1', to: 'e2', san: 'Be2', tipW: '第六步【6. Be2】：稳健出象，下一步就能顺利短易位！', tipB: '最后果断冲出 e5 赶走白马、抢占中心！' },
        { from: 'e7', to: 'e5', san: 'e5', tipW: '太酷了！高难度的【西西里防御】主线全部练成！', tipB: '第六步【6... e5】：犀利反击中心，纳道夫西西里气势十足！' },
      ],
    },
    {
      id: 'french',
      icon: '🏰',
      name: '法兰西防御',
      shortName: '法兰西防御',
      tag: '稳守反击',
      summary: '黑方 1...e6 2...d5 筑起铜墙铁壁，再用 c5 反击白方中心兵链！',
      steps: [
        { from: 'e2', to: 'e4', san: 'e4', tipW: '第一步【1. e4】：伊布抢占中心！', tipB: '面对 1. e4，试试坚固的法兰西防御！' },
        { from: 'e7', to: 'e6', san: 'e6', tipW: '黑方走 e6 准备推 d5，我们立刻走 d4 占据双中心！', tipB: '第一步【1... e6】：法兰西防御第一步！先稳稳铺垫，下一手冲 d5！' },
        { from: 'd2', to: 'd4', san: 'd4', tipW: '第二步【2. d4】：把双中心稳稳攥在手里！', tipB: '果断冲出 d5 挑战白方 e4 兵！' },
        { from: 'd7', to: 'd5', san: 'd5', tipW: '黑方 d5 反击 e4，派骑士跳 c3 保护中心！', tipB: '第二步【2... d5】：直击白方 e4，法兰西核心阵型完成！' },
        { from: 'b1', to: 'c3', san: 'Nc3', tipW: '第三步【3. Nc3】：甲贺忍蛙跳出来守护 e4！', tipB: '出动骑士继续施压白方 e4！' },
        { from: 'g8', to: 'f6', san: 'Nf6', tipW: '黑马施压 e4，果断往前冲 e5 赶走黑马、扩大地盘！', tipB: '第三步【3... Nf6】：谜拟Q跳出加压白方中心！' },
        { from: 'e4', to: 'e5', san: 'e5', tipW: '第四步【4. e5】：兵链向前推进，抢下大片王翼空间！', tipB: '骑士灵巧退回 d7，准备用 c5 爆破白方兵链！' },
        { from: 'f6', to: 'd7', san: 'Nfd7', tipW: '用 f4 稳稳撑住我们的先锋 e5 兵！', tipB: '第四步【4... Nfd7】：灵巧后撤，给 c5 反击让出节奏！' },
        { from: 'f2', to: 'f4', san: 'f4', tipW: '第五步【5. f4】：把中心兵链加固成一条钢铁长龙！', tipB: '果断冲出法兰西灵魂反击一步 c5！' },
        { from: 'c7', to: 'c5', san: 'c5', tipW: '出动甲贺忍蛙到 f3 守住中心根基 d4！', tipB: '第五步【5... c5】：法兰西必杀反击！专攻白方兵链底部 d4！' },
        { from: 'g1', to: 'f3', san: 'Nf3', tipW: '第六步【6. Nf3】：稳稳守住 d4 根基，阵型无懈可击！', tipB: '再跳出骑士 Nc6 加倍猛攻 d4！' },
        { from: 'b8', to: 'c6', san: 'Nc6', tipW: '太赞了！整套【法兰西防御】攻防套路全部掌握！', tipB: '第六步【6... Nc6】：双兵双马齐压 d4，法兰西反击大功告成！' },
      ],
    },
  ];

  // Recognition prefixes (ordered from most specific to general; matched against UCI move history!)
  const RECOGNIZE_PATTERNS = [
    { icon: '🇮🇹', name: '意大利开局 · 经典安静变例', seq: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6'] },
    { icon: '🇮🇹', name: '意大利开局 · 安静变例 (3...Bc5)', seq: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5'] },
    { icon: '🐴', name: '意大利开局 · 双马防御 (3...Nf6)', seq: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'] },
    { icon: '🇮🇹', name: '意大利开局 (3.Bc4)', seq: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4'] },
    { icon: '🇪🇸', name: '西班牙开局 · 墨菲防御主线', seq: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6'] },
    { icon: '🇪🇸', name: '西班牙开局 · 墨菲防御 (3...a6)', seq: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6'] },
    { icon: '🇪🇸', name: '西班牙开局 · 柏林防御 (3...Nf6)', seq: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'g8f6'] },
    { icon: '🇪🇸', name: '西班牙开局 (3.Bb5)', seq: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'] },
    { icon: '🛡️', name: '四马开局 (3.Nc3 Nf6)', seq: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'b1c3', 'g8f6'] },
    { icon: '⚔️', name: '苏格兰开局 (3.d4)', seq: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4'] },
    { icon: '👑', name: '后翼拒弃兵 (1.d4 d5 2.c4 e6)', seq: ['d2d4', 'd7d5', 'c2c4', 'e7e6'] },
    { icon: '👑', name: '斯拉夫防御 (1.d4 d5 2.c4 c6)', seq: ['d2d4', 'd7d5', 'c2c4', 'c7c6'] },
    { icon: '👑', name: '后翼弃兵 (1.d4 d5 2.c4)', seq: ['d2d4', 'd7d5', 'c2c4'] },
    { icon: '🏛️', name: '伦敦体系 (1.d4 d5 2.Bf4)', seq: ['d2d4', 'd7d5', 'c1f4'] },
    { icon: '🐉', name: '西西里防御 · 纳道夫变例', seq: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'a7a6'] },
    { icon: '🐉', name: '开放式西西里防御', seq: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4'] },
    { icon: '🐉', name: '西西里防御 (1.e4 c5)', seq: ['e2e4', 'c7c5'] },
    { icon: '🏰', name: '法兰西防御 (1.e4 e6 2.d4 d5)', seq: ['e2e4', 'e7e6', 'd2d4', 'd7d5'] },
    { icon: '🏰', name: '法兰西防御 (1.e4 e6)', seq: ['e2e4', 'e7e6'] },
    { icon: '🧱', name: '卡罗-康防御 (1.e4 c6)', seq: ['e2e4', 'c7c6'] },
    { icon: '⚔️', name: '王翼骑士开局 (1.e4 e5 2.Nf3)', seq: ['e2e4', 'e7e5', 'g1f3'] },
    { icon: '☀️', name: '王兵对称开局 (1.e4 e5)', seq: ['e2e4', 'e7e5'] },
    { icon: '☀️', name: '后兵对称开局 (1.d4 d5)', seq: ['d2d4', 'd7d5'] },
  ];

  function detectOpening(uciList) {
    if (!uciList || uciList.length === 0) return null;
    for (const pat of RECOGNIZE_PATTERNS) {
      if (uciList.length < pat.seq.length) continue;
      let match = true;
      for (let i = 0; i < pat.seq.length; i++) {
        if (uciList[i] !== pat.seq[i]) {
          match = false;
          break;
        }
      }
      if (match) return pat;
    }
    return null;
  }

  /**
   * Formats a legal move into clean Standard Algebraic Notation (SAN), e.g. Nf3, Bb5, exd4, O-O, e4+.
   */
  function moveToSAN(engine, stateBefore, move) {
    if (move.isCastle) {
      const next = engine.makeMove(stateBefore, move);
      const suffix = engine.isCheckmate(next) ? '#' : engine.isInCheck(next.board, next.turn) ? '+' : '';
      return (move.to.c === 6 ? 'O-O' : 'O-O-O') + suffix;
    }
    const pieceLetter = move.piece.type === 'p' ? '' : move.piece.type.toUpperCase();
    const toSq = engine.rcToSq(move.to.r, move.to.c);
    const fromSq = engine.rcToSq(move.from.r, move.from.c);
    let disambig = '';
    if (move.piece.type !== 'p') {
      const peers = engine.generateLegalMoves(stateBefore, stateBefore.turn).filter(
        (m) =>
          m.piece.type === move.piece.type &&
          m.to.r === move.to.r &&
          m.to.c === move.to.c &&
          (m.from.r !== move.from.r || m.from.c !== move.from.c)
      );
      if (peers.length > 0) {
        const sameFile = peers.some((m) => m.from.c === move.from.c);
        const sameRank = peers.some((m) => m.from.r === move.from.r);
        if (!sameFile) disambig = fromSq[0];
        else if (!sameRank) disambig = fromSq[1];
        else disambig = fromSq;
      }
    } else if (move.captured) {
      disambig = fromSq[0];
    }
    const cap = move.captured ? 'x' : '';
    const promo = move.promotion ? `=${move.promotion.toUpperCase()}` : '';
    const next = engine.makeMove(stateBefore, move);
    const suffix = engine.isCheckmate(next) ? '#' : engine.isInCheck(next.board, next.turn) ? '+' : '';
    return `${pieceLetter}${disambig}${cap}${toSq}${promo}${suffix}`;
  }

  function formatMoveListSAN(sanList) {
    if (!sanList || sanList.length === 0) return '（还没有走棋）';
    const parts = [];
    for (let i = 0; i < sanList.length; i += 2) {
      const moveNum = Math.floor(i / 2) + 1;
      const w = sanList[i];
      const b = sanList[i + 1];
      parts.push(b ? `${moveNum}.${w} ${b}` : `${moveNum}.${w}`);
    }
    return parts.join('  ');
  }

  const api = {
    START_FEN,
    OPENINGS,
    detectOpening,
    moveToSAN,
    formatMoveListSAN,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.ChessOpenings = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
