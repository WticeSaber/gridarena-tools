# Nansen 中文翻译油猴脚本

将 Nansen.ai 界面翻译为简体中文。

## 安装

1. 浏览器安装 [Tampermonkey](https://www.tampermonkey.net/)（Chrome/Firefox/Edge 均可）
2. 打开 [nansen-chinese-translator.user.js](./nansen-chinese-translator.user.js) 的 Raw 链接
3. Tampermonkey 自动弹出安装提示 → 点击安装

## 使用

- 打开 https://nansen.ai 或 https://app.nansen.ai
- 右下角出现「中文」浮窗按钮 → 自动翻译
- 点击浮窗可切换 中文/English
- 切换回 English 时会刷新页面恢复原文

## 添加缺失的翻译

如果发现界面有未翻译的英文词：

**方式一：油猴菜单**
1. 右键油猴图标 → Nansen 中文翻译
2. 选择「➕ 添加翻译词」
3. 输入英文原文 → 输入中文翻译 → 自动生效

**方式二：截图反馈**
未翻译词较多时，截图发给 随风，我会批量更新到字典里。

## 词条探测

油猴菜单 →「🔍 未翻译词探测」自动扫描页面中所有未翻译的英文词。

## 字典

内置字典约 300 条，覆盖：
- 导航栏、按钮、表单
- Nansen 所有产品名（Token Screener / Wallet Profiler / Smart Money 等）
- 市场数据头、资金流向指标
- 链名、时间单位、状态标签
- DeFi/安全/交易术语

字典在脚本顶部 `DICT` 对象中，可直接编辑。
