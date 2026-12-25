@echo off
chcp 65001 >nul
title 小智 vs 竹兰 · 宝可梦象棋乐园 (Windows / iPad 启动器)
cd /d "%~dp0"

echo ============================================================
echo   ⚡ 小智 vs 竹兰 · 宝可梦象棋乐园 已启动！
echo ============================================================
echo.

for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do (
    for /f "tokens=1" %%b in ("%%a") do set LOCAL_IP=%%b
)

echo 💻 本机电脑访问：  http://localhost:8888
if defined LOCAL_IP (
echo 📱 iPad Safari访问： http://%LOCAL_IP%:8888
)
echo.
echo （保持这个窗口开着不要关，玩完再关就行）
echo ============================================================
echo.

where python >nul 2>nul
if %errorlevel%==0 (
    start "" "http://localhost:8888"
    python -m http.server 8888 --bind 0.0.0.0
    goto :eof
)

where py >nul 2>nul
if %errorlevel%==0 (
    start "" "http://localhost:8888"
    py -m http.server 8888 --bind 0.0.0.0
    goto :eof
)

echo 未检测到 Python，正在使用 Windows 自带 PowerShell 启动轻量服务器...
start "" "http://localhost:8888"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$root = (Get-Location).Path; " ^
  "$listener = New-Object System.Net.HttpListener; " ^
  "$listener.Prefixes.Add('http://+:8888/'); " ^
  "try { $listener.Start() } catch { $listener = New-Object System.Net.HttpListener; $listener.Prefixes.Add('http://localhost:8888/'); $listener.Start(); Write-Host '仅本机可访问（如需给iPad访问请右键以管理员身份运行本脚本）' }; " ^
  "$mime = @{'.html'='text/html; charset=utf-8';'.css'='text/css; charset=utf-8';'.js'='application/javascript; charset=utf-8';'.png'='image/png';'.mp3'='audio/mpeg';'.svg'='image/svg+xml';'.json'='application/json';'.glb'='model/gltf-binary';'.wasm'='application/wasm';'.webp'='image/webp'}; " ^
  "while ($listener.IsListening) { " ^
  "  $ctx = $listener.GetContext(); " ^
  "  $rel = $ctx.Request.Url.AbsolutePath.TrimStart('/'); if ([string]::IsNullOrEmpty($rel)) { $rel = 'index.html' }; " ^
  "  $file = Join-Path $root ($rel -replace '/', '\'); " ^
  "  if (Test-Path $file -PathType Leaf) { " ^
  "    $ext = [System.IO.Path]::GetExtension($file).ToLower(); " ^
  "    $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }; " ^
  "    $bytes = [System.IO.File]::ReadAllBytes($file); " ^
  "    $ctx.Response.ContentLength64 = $bytes.Length; " ^
  "    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length); " ^
  "  } else { $ctx.Response.StatusCode = 404; }; " ^
  "  $ctx.Response.OutputStream.Close(); " ^
  "}"
