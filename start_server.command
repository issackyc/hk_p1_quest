#!/bin/zsh
cd "$(dirname "$0")"
echo "🌈 正在啟動【小一奇幻學園】伺服器..."
(sleep 1 && open "http://localhost:8080") &
/usr/bin/python3 server.py
