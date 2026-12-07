#!/bin/bash
# 双击即可在本地零流量启动「圣诞手势魔法工坊」并自动打开浏览器
cd "$(dirname "$0")"
PORT=8825

# 若端口被其他进程占用则自动递增寻找空闲端口
while lsof -i :$PORT >/dev/null 2>&1; do
  PORT=$((PORT + 1))
done

echo "🎄 正在启动圣诞手势魔法工坊（完全本地离线运行，不耗任何流量）..."
echo "🌐 访问地址: http://localhost:$PORT"
echo "💡 关闭此终端窗口即可停止本地服务。"

(sleep 0.8 && open "http://localhost:$PORT") &
python3 -m http.server $PORT --bind 127.0.0.1
