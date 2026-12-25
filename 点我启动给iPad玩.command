#!/bin/bash
cd "$(dirname "$0")"
IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo "192.168.0.223")
HOST=$(scutil --get LocalHostName 2>/dev/null)
PORT=8888
echo "=========================================================="
echo "  ⚡ 小智 vs 竹兰 · 宝可梦象棋乐园（iPad 专用通道）已启动！"
echo "=========================================================="
echo ""
echo "📱 请在 iPad 上打开 Safari 浏览器，输入下面任意一个网址："
echo ""
echo "   网址 1：  http://${IP}:${PORT}"
if [ -n "$HOST" ]; then
echo "   网址 2：  http://${HOST}.local:${PORT}"
fi
echo ""
echo "⚠️ 注意：如果 Mac 弹窗问「是否允许访问本地网络」，请点【允许】！"
echo "（保持这个黑色小窗口开着，女儿玩完再关就行）"
echo "=========================================================="
python3 -m http.server ${PORT} --bind 0.0.0.0
