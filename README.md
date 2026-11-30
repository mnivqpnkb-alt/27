# macOS 27 Simulator

一个惊艳的 macOS 27 Liquid Glass 模拟器，完全在浏览器中运行。

**Live Demo: [macos27.orime.top](https://macos27.orime.top/)**

![macOS 27 Simulator](preview.png)

## 特性

- **20+ macOS 应用模拟** — Finder、Calculator、Notes、Safari、Mail、Music、Maps、Weather、Stocks 等
- **Liquid Glass 设计语言** — 完整的磨砂玻璃效果、动画和交互
- **完整窗口管理** — 拖拽、缩放、最小化、流量灯按钮
- **系统级 UI** — Dock、Spotlight、Control Center、Lock Screen、Notification Center
- **实时 API 集成** — 天气、地图、词典
- **5 套壁纸** — Tahoe Day、Aurora、Big Sur、Glass Light/Dark
- **内置游戏** — Chess、Nebula Drift、Emberfall Tactics 等

## 技术栈

- React 18 + Zustand + Tailwind CSS + Lucide Icons
- Vite 构建
- Open-Meteo 天气 API
- OpenStreetMap 地图

## 本地运行

```bash
pnpm install
pnpm dev
```

打开 http://localhost:3000 即可体验。

## 部署

```bash
pnpm build
# 部署 dist/ 目录到任意静态托管服务
```

## 致谢

基于 [macos27.kimi.page](https://macos27.kimi.page/) 反向工程。
