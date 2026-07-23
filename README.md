# 🎯 Grid Arena 策略助手

实时分析 [Grid Arena](https://app.gridarena.xyz) 网格数据，自动计算最优投入策略的 Tampermonkey 油猴脚本。

## 安装方法

### 方法 1：一键安装（推荐）

1. 浏览器安装 [Tampermonkey](https://www.tampermonkey.net/) 扩展
2. 点击下方链接安装脚本：

👉 **[安装脚本](https://raw.githubusercontent.com/WticeSaber/gridarena-tools/main/gridarena-strategy.user.js)**

### 方法 2：手动安装

1. 打开 Tampermonkey → 仪表盘 → 添加新脚本
2. 复制 [`gridarena-strategy.user.js`](gridarena-strategy.user.js) 全部内容
3. 粘贴保存

## 功能

- 📊 **实时读取** Grid Arena 网格数据（赔率、已有资金）
- 🏆 **智能推荐** 赔率最高的 3 个格子
- 💰 **自动计算** 每格最优投入金额
- 🔄 **每 2 秒刷新**，数据实时更新
- 🎨 颜色标识：🟦 高赔率 → 🟩 中等 → 🟥 低赔率

## 策略逻辑

```
资金分配 = 按 "1/已有金额" 比例分配
- 没人投的格子 → 赔率最高 → 多投
- 很多人投的格子 → 赔率被摊低 → 少投
```

## 使用截图

打开 https://app.gridarena.xyz/arena/nvda 后，右上角自动弹出策略面板：

```
┌─────────────────────────────────┐
│ 🎯 Grid Arena 策略       [✕]   │
├─────────────────────────────────┤
│ 💰 预算: [  100  ]             │
│ 📊 格子列表 + 推荐策略          │
│ 📈 预估最高回报                 │
└─────────────────────────────────┘
```

## 技术说明

- 纯前端油猴脚本，无需后端
- 直接从页面 DOM 读取数据
- 不收集任何用户信息
- 开源免费
