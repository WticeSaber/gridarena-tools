// ==UserScript==
// @name         Nansen 中文翻译
// @namespace    https://github.com/WticeSaber
// @version      1.5.3
// @description  将 Nansen.ai 界面翻译为简体中文。字典可扩展，缺词可反馈更新。
// @author       随风
// @license      MIT
// @match        https://nansen.ai/*
// @match        https://app.nansen.ai/*
// @match        https://*.nansen.ai/*
// @icon         https://nansen.ai/favicon.ico
// @updateURL    https://raw.githubusercontent.com/WticeSaber/gridarena-tools/main/nansen-translator/nansen-chinese-translator.meta.js
// @downloadURL  https://raw.githubusercontent.com/WticeSaber/gridarena-tools/main/nansen-translator/nansen-chinese-translator.user.js
// @supportURL   https://github.com/WticeSaber/gridarena-tools/issues
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_listValues
// @grant        GM_deleteValue
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';

    // ============================================================
    //  🔧 配置
    // ============================================================
    const CONFIG = {
        enabled: GM_getValue('nansen_cn_enabled', true),
        debug: false
    };

    // ============================================================
    //  📖 翻译字典
    //  【如何加词】在 DICT 对象里加一行 "英文": "中文", 即可
    //  注意逗号！最后一个词条后面不要逗号
    // ============================================================
    const DICT = {

        // ---- 导航 & 通用 ----
        "Home": "首页",
        "Dashboard": "仪表盘",
        "Explore": "探索",
        "Discover": "发现",
        "Trading": "交易",
        "Trade": "交易",
        "Monitor": "监控",
        "Earn": "赚取",
        "Staking": "质押",
        "Points": "积分",
        "API": "API",
        "Settings": "设置",
        "Profile": "个人页",
        "Account": "账户",
        "Notifications": "通知",
        "Search": "搜索",
        "Filter": "筛选",
        "Sort by": "排序",
        "All": "全部",
        "None": "无",
        "More": "更多",
        "Less": "更少",
        "Show": "显示",
        "Hide": "隐藏",
        "Close": "关闭",
        "Back": "返回",
        "Next": "下一步",
        "Previous": "上一步",
        "Save": "保存",
        "Cancel": "取消",
        "Delete": "删除",
        "Edit": "编辑",
        "Create": "创建",
        "Confirm": "确认",
        "Submit": "提交",
        "Reset": "重置",
        "Loading": "加载中",
        "Error": "错误",
        "Success": "成功",
        "Warning": "警告",
        "Info": "信息",
        "Sign In": "登录",
        "Sign Out": "退出",
        "Log In": "登录",
        "Log Out": "退出登录",
        "Sign Up": "注册",
        "Get Started": "开始使用",
        "Start Trading": "开始交易",
        "Learn More": "了解更多",
        "See All": "查看全部",
        "View All": "查看全部",
        "Show More": "展开更多",
        "Show Less": "收起",

        // ---- Nansen 产品名称 ----
        "Token Screener": "代币筛选器",
        "Wallet Profiler": "钱包分析器",
        "Ask Nansen AI": "咨询 Nansen AI",
        "Ask Nansen": "咨询 Nansen",
        "Smart Money": "聪明钱",
        "Smart Money Flow": "聪明钱流向",
        "Smart Money Flows": "聪明钱流向",
        "Smart Money Tracker": "聪明钱追踪",
        "Smart Money Alpha": "聪明钱 Alpha",
        "Smart Money Trend": "聪明钱趋势",
        "Smart Money Netflow": "聪明钱净流入",
        "Smart Money DEX Trades": "聪明钱 DEX 交易",
        "Smart Money Perp Trades": "聪明钱永续交易",
        "Smart Money DCAs": "聪明钱定投",
        "Smart Money Holdings": "聪明钱持仓",
        "Portfolio Tracker": "投资组合追踪",
        "Smart Alerts": "智能提醒",
        "DEX Tracker": "DEX 追踪器",
        "DEX Trades": "DEX 交易",
        "Gas Tracker": "Gas 追踪器",
        "NFT Paradise": "NFT 乐园",
        "Hot Contracts": "热门合约",
        "Token Explorer": "代币浏览器",
        "Wallet Explorer": "钱包浏览器",
        "Token God Mode": "代币上帝模式",
        "God Mode": "上帝模式",
        "Token Research": "代币研究",
        "Token Info": "代币信息",
        "Token Indicators": "代币指标",
        "Token Flows": "代币资金流",
        "Token Transfers": "代币转账",
        "Token Holders": "代币持有者",
        "Token PnL": "代币盈亏",
        "Top Tokens": "热门代币",
        "Who Bought/Sold": "谁买入/卖出",
        "Who Bought Sold": "谁买入卖出",
        "Flow Intelligence": "资金流情报",
        "Holder Analysis": "持有者分析",
        "DeFi Positions": "DeFi 仓位",
        "Perp Screener": "永续合约筛选",
        "Perp Trades": "永续交易",
        "Perp Positions": "永续持仓",
        "Perp Leaderboard": "永续排行榜",
        "Perp PnL Leaderboard": "永续盈亏排行榜",
        "Limit Orders": "限价单",
        "Exit Signals": "退出信号",
        "Fund Tracker": "基金追踪",
        "DCA Tracker": "定投追踪",
        "Wallet Deep Dive": "钱包深度分析",
        "Wallet Clustering": "钱包聚类",
        "Wallet Batch": "批量钱包分析",
        "Wallet Trace": "钱包追踪",
        "Wallet Compare": "钱包对比",
        "Wallet Labels": "钱包标签",
        "Wallet PnL": "钱包盈亏",
        "Wallet PnL Summary": "钱包盈亏摘要",
        "Wallet Counterparties": "钱包交易对手",
        "Wallet Transactions": "钱包交易记录",
        "Wallet Balances": "钱包余额",
        "Related Wallets": "关联钱包",
        "Historical Balances": "历史余额",
        "Token Transfer Analysis": "转账分析",
        "Cross-Chain Flows": "跨链资金流",
        "General Search": "综合搜索",
        "Prediction Markets": "预测市场",
        "Market Screener": "市场筛选",
        "Event Screener": "事件筛选",
        "Orderbook": "订单簿",
        "Top Holders": "持币大户",
        "Trades by Market": "按市场查看交易",
        "Trades by Address": "按地址查看交易",
        "PnL by Market": "按市场盈亏",
        "PnL by Address": "按地址盈亏",
        "Categories": "分类",
        "Address Summary": "地址摘要",
        "Position Detail": "持仓详情",
        "Polymarket": "Polymarket",
        "Polymarket Deep Dive": "Polymarket 深度分析",
        "Web Fetcher": "网页抓取",
        "Web Searcher": "网页搜索",
 
         // ---- 登录后导航 ----
        "Portfolio": "投资组合",
        "Explore": "探索",
        "Analytics": "分析",
        "Research": "研究",
        "Academy 101": "入门教程",
        "Playbook": "操作手册",
        "FAQ": "常见问题",
        "Release Notes": "更新日志",
        "Pricing": "价格",
        "Plans & Pricing": "套餐与价格",
        "Referrals": "邀请返利",
        "Affiliates": "联盟计划",
        "Brand": "品牌资源",
        "Careers": "加入我们",
        "Contact Us": "联系我们",
        "Legal": "法律条款",
        "Blog": "博客",
        "Community": "社区",
        "Download App": "下载 App",
        "Get Mobile App": "获取移动端 App",
        "Watchlists": "监控列表",
        "Watchlist": "监控列表",
        "Default": "默认",
        "Most Viewed": "最多查看",
        "Collapse Menu": "收起菜单",
        "What's New": "更新动态",
        "Feedback": "意见反馈",
        "Help": "帮助",

        // ---- 市场数据 ----
        "Price": "价格",
        "6h chg%": "6h 变化%",
        "1h chg%": "1h 变化%",
        "24h chg%": "24h 变化%",
        "7d chg%": "7d 变化%",
        "chg%": "变化%",
        "Change": "变化",
        "Volume": "成交量",
        "Market Cap": "市值",
        "Fully Diluted Valuation": "完全稀释估值",
        "FDV": "FDV",
        "Total Supply": "总供应量",
        "Circulating Supply": "流通供应量",
        "Max Supply": "最大供应量",
        "Liquidity": "流动性",
        "Supply": "供应量",
        "Holders": "持有者数",
        "Top Holders": "持币大户",
        "Transactions": "交易次数",
        "Txns": "交易数",
        "Age": "年龄",
        "Token Age": "代币年龄",
        "New Token": "新代币",
        "Sectors": "板块",
        "Perps Sectors": "永续合约板块",
        "Recently Created": "最近创建",
        "Recently Active": "最近活跃",
        "Tokenized Stocks": "代币化股票",

        // ---- 聪明钱 & 资金流向 ----
        "Inflow": "流入",
        "Outflow": "流出",
        "Netflow": "净流入",
        "Net Flow": "净流量",
        "Smart Money Inflow": "聪明钱流入",
        "Smart Money Outflow": "聪明钱流出",
        "Inflow / Outflow": "流入/流出",
        "Top Inflow": "流入榜",
        "Top Outflow": "流出榜",
        "24h Net Inflow": "24h 净流入",
        "24h Net Outflow": "24h 净流出",
        "7d Netflow": "7日净流入",
        "30d Netflow": "30日净流入",
        "Smart Money Holdings": "聪明钱持仓",

        // ---- 排行榜 ----
        "Net Position": "净持仓",
        "Net Position change": "净持仓变化",
        "Net Position Change": "净持仓变化",
        "Position": "持仓",
        "SHORT": "做空",
        "LONG": "做多",
        "Trending": "热门",
        "Trending Tokens": "热门代币",
        "Trending Wallets": "热门钱包",
        "Top": "排行榜",
        "Gainers": "涨幅榜",
        "Losers": "跌幅榜",
        "New Pair": "新交易对",
        "Hot": "热门",

        // ---- 链 & 网络 ----
        "Chain": "链",
        "Network": "网络",
        "Ethereum": "以太坊",
        "Solana": "Solana",
        "Base": "Base",
        "Arbitrum": "Arbitrum",
        "Optimism": "Optimism",
        "Polygon": "Polygon",
        "BNB Chain": "BNB 链",
        "BNB": "BNB",
        "Avalanche": "Avalanche",
        "Blast": "Blast",
        "Hyperliquid": "Hyperliquid",
        "zkSync": "zkSync",
        "Linea": "Linea",
        "Scroll": "Scroll",
        "Mantle": "Mantle",

        // ---- 时间 ----
        "Time": "时间",
        "Date": "日期",
        "1H": "1小时",
        "24H": "24小时",
        "7D": "7天",
        "30D": "30天",
        "1M": "1个月",
        "3M": "3个月",
        "1Y": "1年",
        "All Time": "全部时间",
        "Today": "今天",
        "Yesterday": "昨天",
        "This Week": "本周",
        "This Month": "本月",
        "Custom": "自定义",
        "7 min read": "阅读7分钟",
        "9 min read": "阅读9分钟",
        "10 min read": "阅读10分钟",
        "12 min read": "阅读12分钟",
        "min read": "分钟阅读",
        "Updated on": "更新于",

        // ---- 状态 & 类型 ----
        "Status": "状态",
        "Type": "类型",
        "Active": "活跃中",
        "Pending": "待处理",
        "Completed": "已完成",
        "Failed": "失败",
        "Canceled": "已取消",
        "Paused": "已暂停",
        "Running": "运行中",
        "Buy": "买入",
        "Sell": "卖出",
        "Swap": "兑换",
        "Transfer": "转账",
        "Send": "发送",
        "Receive": "接收",
        "Deposit": "存入",
        "Withdraw": "提现",
        "Mint": "铸造",
        "Burn": "销毁",
        "Stake": "质押",
        "Unstake": "解除质押",
        "Claim": "领取",
        "Approve": "授权",
        "Revoke": "撤销授权",
        "Long": "做多",
        "Short": "做空",

        // ---- 钱包 & 地址 ----
        "Wallet": "钱包",
        "Address": "地址",
        "Contract": "合约",
        "Deployer": "部署者",
        "Fresh Wallet": "新钱包",
        "Smart Contract": "智能合约",
        "EOA": "外部账户",
        "Balance": "余额",
        "Assets": "资产",
        "Token Holdings": "代币持仓",
        "Portfolio": "投资组合",

        // ---- 安全 & 风险 ----
        "Security": "安全",
        "Risk Score": "风险评分",
        "Honeypot": "蜜罐",
        "Rug Pull": "跑路风险",
        "Liquidity Lock": "流动性锁定",
        "Verified Contract": "已验证合约",
        "Ownership Renounced": "已放弃所有权",

        // ---- 收益 & DeFi ----
        "APY": "APY",
        "APR": "APR",
        "TVL": "TVL",
        "Yield": "收益",
        "Farming": "挖矿",
        "Airdrop": "空投",
        "Pool": "资金池",
        "Liquidity Pool": "流动性池",

        // ---- 分析 & 报告 ----
        "Overview": "概览",
        "Summary": "摘要",
        "Details": "详情",
        "Export": "导出",
        "Import": "导入",
        "Download": "下载",
        "Upload": "上传",
        "Copy": "复制",
        "Share": "分享",
        "Print": "打印",
        "Refresh": "刷新",
        "Report": "报告",
        "Signals": "信号",
        "Case Studies": "案例研究",
        "Ecosystem": "生态",
        "Markets": "市场",
        "Guides": "指南",
        "Nansen News": "Nansen 新闻",

        // ---- 操作 ----
        "Action": "操作",
        "Manage": "管理",
        "Configure": "配置",
        "Enable": "启用",
        "Disable": "禁用",
        "Pause": "暂停",
        "Resume": "恢复",
        "Stop": "停止",
        "Start": "开始",
        "Update": "更新",
        "Upgrade": "升级",
        "Subscribe": "订阅",
        "Unsubscribe": "取消订阅",
        "Follow": "关注",
        "Unfollow": "取消关注",

        // ---- 菜单/导航子项 ----
        "List": "列表",
        "Create": "创建",
        "Update": "更新",
        "Toggle": "切换",
        "Clear": "清除",
        "Cache": "缓存",
        "Credits": "积分",
        "Plan": "套餐",
        "Remaining": "剩余",
        "Free Tier": "免费版",
        "Pro Tier": "专业版",
        "Premium": "高级版",
        "Subscriptions": "订阅管理",
        "API Key": "API 密钥",
        "Update available": "有更新可用",
        "Changelog": "更新日志",

        "Copy Trading": "复制交易",
        "Copy Trade": "跟单",

        // ---- 盈亏 ----
        "Profit": "利润",
        "Loss": "亏损",
        "Profit / Loss": "盈亏",
        "P&L": "盈亏",
        "PnL": "盈亏",
        "Realized P&L": "已实现盈亏",
        "Unrealized P&L": "未实现盈亏",

        // ---- 轮播词 ----
        "Surface the Signal": "发现信号",
        "Powered by Smart Money": "聪明钱驱动",
        "Trade Everything Onchain With AI": "用 AI 链上交易一切",
        "Find your onchain edge, grow your portfolio.": "找到链上优势，壮大投资组合。",
        "Agentic Trading with Onchain Intelligence": "链上智能的自主交易",
        "Surface the Signal and Create Winners": "发现信号，创造赢家",
        "Spot onchain signal early and trade with confidence.": "尽早发现链上信号，自信交易。",
        "Featured": "精选推荐",
        "Research": "研究报告",
        "Written by": "作者",
        "Posted on": "发布于",
        "Category": "分类",

            // ---- 常见不翻译的词（保留原文）----
        "ETH": "ETH",
        "BTC": "BTC",
        "SOL": "SOL",
        "USDT": "USDT",
        "USDC": "USDC",
        "USDC.e": "USDC.e",
        "WBTC": "WBTC",
        "WETH": "WETH",
        "DAI": "DAI",
        "AAVE": "AAVE",
        "UNI": "UNI",
        "LINK": "LINK",
        "PEPE": "PEPE",
        "DOGE": "DOGE",
        "BONK": "BONK",
        "Nansen": "Nansen",

        // ---- 其他 ----
        "Connected": "已连接",
        "Disconnected": "未连接",
        "Connecting": "连接中",
        "Syncing": "同步中",
        "Synced": "已同步",
        "New": "新",
        "Updated": "已更新",
        "Available": "可用",
        "Unavailable": "不可用",
        "Locked": "已锁定",
        "Unlocked": "已解锁",
        "Free": "免费",
        "Pro": "专业版",
        "Premium": "高级版",
        "Trial": "试用",
        "Alpha": "Alpha",
        "Beta": "Beta",
        "traders": "交易者",
        "Traders": "交易者",
        "Tokens": "代币",
        "Wallets": "钱包",
        "Chains": "链",
        "Networks": "网络",
        "Protocols": "协议",
        "NFTs": "NFT",
        "DeFi": "DeFi",
        "Perps": "永续合约",
        "Spot": "现货",
        "Futures": "期货",
        "Options": "期权",
        "Leverage": "杠杆",
        "Margin": "保证金",
        "Limit": "限价",
        "Market": "市价",
        "Stop Loss": "止损",
        "Take Profit": "止盈",
        "Volume": "成交量",
        "Value": "价值",
        "Amount": "数量",
        "Quantity": "数量",
        "Total": "总计",
        "Average": "平均",
        "Median": "中位数",
        "Max": "最大",
        "Min": "最小",
        "High": "最高",
        "Low": "最低",
        "Open": "开盘",
        "Close": "收盘",

        // ---- 行业/板块 ----
        "AI": "人工智能",
        "Meme": "迷因币",
        "GameFi": "游戏金融",
        "SocialFi": "社交金融",
        "RWA": "真实世界资产",
        "L1": "一层网络",
        "L2": "二层网络",
        "DePIN": "去中心化物理基础设施",
        "Layer 2": "二层网络",
        "Infrastructure": "基础设施",

        // ---- 从app.nansen.ai提取的UI词 ----
        "History": "历史记录",
        "Chart": "图表",
        "Performance": "表现",
        "Liquidation": "清算",
        "Open Interest": "未平仓量",
        "Order Type": "订单类型",
        "Mark Price": "标记价格",
        "Oracle Price": "预言机价格",
        "Entry": "入场价",
        "Funding": "资金费率",
        "Next Funding": "下次结算",
        "Account Value": "账户价值",
        "Available to Trade": "可用资金",
        "Deposit Funds": "存入资金",
        "Auto Close": "自动平仓",
        "Reduce Only": "仅可减仓",
        "Position Value": "仓位价值",
        "Position Changes": "仓位变动",
        "Position Intelligence": "仓位情报",
        "Unrealized PnL": "未实现盈亏",
        "Longs": "多头",
        "Shorts": "空头",
        "Top Traders": "顶级交易者",
        "Trader": "交易者",
        "Trades": "交易记录",
        "Transfers": "转账记录",
        "Size": "数量",
        "Isolated": "逐仓",
        "Cross": "全仓",
        "Whales": "巨鲸",
        "Public Figures": "公众人物",
        "Unchecked": "未勾选",
        "Perps Smart Money": "永续聪明钱",
        "PnL Leaderboard": "盈亏排行榜",
        "Advanced Filters": "高级筛选",
        "Ask AI": "咨询 AI",
        "Current TWAPs": "当前 TWAP",
        "Price tick range": "价格跳动范围",
        "Position percentage": "仓位百分比",
        "Toggle time format": "切换时间格式",
        "Upgrade to use Advanced Filters": "升级使用高级筛选",
        "Remove from history": "从历史移除",
        "Amount currency": "金额币种",
        "Change Token": "切换代币",
        "Official Website": "官网",
        "Open Nansen Agent": "打开 Nansen Agent",
        "Order form mode": "订单模式",
        "Search Token on X": "在 X 搜索代币",
        "Share Token": "分享代币",
        "View on X": "在 X 查看",
        "Hourly funding rate": "每小时资金费率",
        "Size unit": "数量单位",
        "Click price to pre-fill a limit order.": "点击价格预填限价单。",
        "Go to first page": "跳转首页",
        "Go to last page": "跳转末页",
        "Go to next page": "下一页",
        "Go to previous page": "上一页",
        "Balances": "余额",
        "Financial Chart": "金融图表",
        "Label": "标签",
        "Spread": "价差",
        "Vol 24h": "24h 成交量",
        "Winner": "赢家",
        "Profiler": "分析器",
        "pagination navigation": "分页导航",

        // ---- 2026-07-28 新增词条 ----
        "Advanced": "高级",
        "Bought": "买入",
        "Buyers & Sellers": "买方与卖方",
        "Chart": "图表",
        "Copy Address": "复制地址",
        "Copy token address": "复制代币地址",
        "Create Smart Alert": "创建智能提醒",
        "Deposit": "充值",
        "Exchange": "交易所",
        "Expand": "展开",
        "Feedback": "反馈",
        "Fresh Wallets": "新钱包",
        "Get Started": "开始使用",
        "HL Perps Whale": "HL 永续鲸鱼",
        "Liq": "清算价",
        "Name": "名称",
        "Nansen API": "Nansen API",
        "Net Tokens": "净代币",
        "Net USD": "净 USD",
        "Order Book": "订单簿",
        "Perps": "永续合约",
        "Perps trading not available for this token": "该代币不支持永续交易",
        "Pilates": "Pilates",
        "Positions": "持仓",
        "Public Figures": "公众人物",
        "Remaining": "剩余",
        "Remove from history": "从历史中移除",
        "Report an Issue": "反馈问题",
        "Safety": "安全",
        "See what Smart Money is buying": "查看聪明钱买入",
        "Snipers": "狙击者",
        "Sold": "卖出",
        "Stake": "质押",
        "Token": "代币",
        "Token God Mode / BTC": "代币上帝模式 / BTC",
        "Token God Mode / PLTS": "代币上帝模式 / PLTS",
        "Top PnL Traders": "顶级盈亏交易者",
        "Trading is available on Solana and Base.": "交易支持 Solana 和 Base 链。",
        "Unlock": "解锁",
        "Vol": "交易量",
        "Wallet": "钱包",
    };

    // ============================================================
    //  🔧 用户自定义词典（存在 GM_setValue 里）
    //  通过油猴菜单添加
    // ============================================================
    function getUserDict() {
        try {
            return JSON.parse(GM_getValue('nansen_cn_user_dict', '{}'));
        } catch(e) {
            return {};
        }
    }

    function saveUserDict(dict) {
        GM_setValue('nansen_cn_user_dict', JSON.stringify(dict));
    }

    function addUserTerm(en, zh) {
        const dict = getUserDict();
        dict[en] = zh;
        saveUserDict(dict);
    }

    function removeUserTerm(en) {
        const dict = getUserDict();
        delete dict[en];
        saveUserDict(dict);
    }

    // ============================================================
    //  翻译函数
    // ============================================================
    function translateText(text) {
        if (!text || typeof text !== 'string') return text;
        const trimmed = text.trim();
        if (!trimmed || trimmed.length < 2) return text;
        if (!/[a-zA-Z]/.test(trimmed)) return text;

        // 1. 精确匹配（用户自定义优先）
        const userDict = getUserDict();
        if (userDict[trimmed] !== undefined) return userDict[trimmed];

        // 2. 精确匹配（内置字典）
        if (DICT[trimmed] !== undefined) return DICT[trimmed];

        // 3. 忽略大小写
        const lower = trimmed.toLowerCase();
        for (const [en, zh] of Object.entries(userDict)) {
            if (en.toLowerCase() === lower) return zh;
        }
        for (const [en, zh] of Object.entries(DICT)) {
            if (en.toLowerCase() === lower) return zh;
        }

        return text;
    }

    // ============================================================
    //  渲染引擎
    // ============================================================
    let translatedCount = 0;

    function translateNode(node) {
        if (!CONFIG.enabled) return;
        if (!node || !node.parentElement) return;

        try {
            if (node.nodeType === Node.TEXT_NODE) {
                const parent = node.parentElement;
                if (!parent || parent.closest('script,style,svg,code,pre')) return;

                const original = node.textContent;
                const translated = translateText(original);
                if (translated !== original) {
                    node.textContent = translated;
                    translatedCount++;
                }
                return;
            }

            if (node.nodeType === Node.ELEMENT_NODE) {
                if (node.title) {
                    const t = translateText(node.title);
                    if (t !== node.title) node.title = t;
                }
                if (node.placeholder) {
                    const t = translateText(node.placeholder);
                    if (t !== node.placeholder) node.placeholder = t;
                }
                if (node.hasAttribute('aria-label')) {
                    const label = node.getAttribute('aria-label');
                    const t = translateText(label);
                    if (t !== label) node.setAttribute('aria-label', t);
                }
                if (node.alt && node.alt.length > 2 && node.alt.length < 100) {
                    const t = translateText(node.alt);
                    if (t !== node.alt) node.alt = t;
                }
            }
        } catch(e) {}
    }

    function translateAll() {
        if (!CONFIG.enabled) return;
        translatedCount = 0;

        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            {
                acceptNode: function(node) {
                    const text = node.textContent.trim();
                    if (text.length < 2 || text.length > 300) return NodeFilter.FILTER_REJECT;
                    if (!/[a-zA-Z]/.test(text)) return NodeFilter.FILTER_REJECT;
                    if (/^[\d\s,.%$€£¥+\-*/=():;!?@#&]+$/.test(text)) return NodeFilter.FILTER_REJECT;
                    const p = node.parentElement;
                    if (p && p.closest('script,style,svg,code,pre')) return NodeFilter.FILTER_REJECT;
                    return NodeFilter.FILTER_ACCEPT;
                }
            },
            false
        );

        let node;
        while (node = walker.nextNode()) {
            translateNode(node);
        }

        // 也翻译属性
        document.querySelectorAll('[title], [placeholder], [aria-label]').forEach(el => {
            translateNode(el);
        });

        log(`✅ 翻译完成: ${translatedCount} 处`);
    }

    // ============================================================
    //  MutationObserver
    // ============================================================
    let observer = null;

    function startObserver() {
        if (observer) observer.disconnect();

        let batchCount = 0;
        observer = new MutationObserver(mutations => {
            if (!CONFIG.enabled) return;
            let hasNewNodes = false;
            let hasNewData = false;
            for (const m of mutations) {
                if (m.type === 'characterData') {
                    translateNode(m.target);
                    hasNewData = true;
                } else if (m.type === 'childList') {
                    if (m.addedNodes.length > 5) {
                        // 批量新增（React渲染）→ 触发全页重扫
                        hasNewNodes = true;
                        batchCount += m.addedNodes.length;
                    } else {
                        for (const n of m.addedNodes) {
                            if (n.nodeType === Node.TEXT_NODE) {
                                translateNode(n);
                            } else if (n.nodeType === Node.ELEMENT_NODE) {
                                // 少量新增：只翻表层属性
                                translateNode(n);
                            }
                        }
                    }
                }
            }
            // 批量DOM变化 → 防抖后全页重扫
            if (hasNewNodes || batchCount > 20) {
                batchCount = 0;
                clearTimeout(window._ncnTimer);
                window._ncnTimer = setTimeout(translateAll, 500);
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
            characterDataOldValue: false
        });
    }

    // ============================================================
    //  切换按钮
    // ============================================================
    GM_addStyle(`
        #nansen-cn-toggle {
            position: fixed; bottom: 20px; right: 20px; z-index: 99999;
            display: flex; align-items: center; gap: 8px;
            padding: 8px 14px; background: #1a1a2e;
            border: 1px solid #4facfe; border-radius: 24px;
            color: #fff; font-size: 13px;
            font-family: -apple-system, BlinkMacSystemFont, sans-serif;
            cursor: pointer; box-shadow: 0 4px 16px rgba(0,0,0,0.3);
            user-select: none; transition: all 0.2s;
        }
        #nansen-cn-toggle:hover { background: #2a2a4e; }
        #nansen-cn-toggle .dot {
            width: 10px; height: 10px; border-radius: 50%; display: inline-block;
        }
        #nansen-cn-toggle .dot.on { background: #4caf50; box-shadow: 0 0 8px rgba(76,175,80,0.6); }
        #nansen-cn-toggle .dot.off { background: #f44336; box-shadow: 0 0 8px rgba(244,67,54,0.4); }
        #nansen-cn-toggle .badge { font-size: 11px; opacity: 0.6; }
    `);

    function createToggle() {
        const el = document.createElement('div');
        el.id = 'nansen-cn-toggle';
        el.innerHTML = `
            <span class="dot ${CONFIG.enabled ? 'on' : 'off'}"></span>
            <span>${CONFIG.enabled ? '中文' : 'English'}</span>
            <span class="badge">Nansen</span>
        `;
        el.addEventListener('click', () => {
            CONFIG.enabled = !CONFIG.enabled;
            GM_setValue('nansen_cn_enabled', CONFIG.enabled);
            el.querySelector('.dot').className = `dot ${CONFIG.enabled ? 'on' : 'off'}`;
            el.querySelector('span:nth-child(2)').textContent = CONFIG.enabled ? '中文' : 'English';
            if (CONFIG.enabled) translateAll();
            else if (confirm('关闭翻译需要刷新页面恢复英文，是否继续？')) location.reload();
            else {
                CONFIG.enabled = true;
                GM_setValue('nansen_cn_enabled', true);
                el.querySelector('.dot').className = 'dot on';
                el.querySelector('span:nth-child(2)').textContent = '中文';
            }
        });
        document.body.appendChild(el);
    }

    // ============================================================
    //  菜单命令
    // ============================================================
    GM_registerMenuCommand('🔄 重新翻译', () => { translateAll(); alert('翻译已刷新！'); });

    GM_registerMenuCommand('➕ 添加翻译词', () => {
        const en = prompt('输入英文词（原样）：');
        if (!en) return;
        const zh = prompt('输入中文翻译：');
        if (!zh) return;
        addUserTerm(en.trim(), zh.trim());
        translateAll();
        alert(`已添加: "${en}" → "${zh}"`);
    });

    GM_registerMenuCommand('📋 显示自定义词表', () => {
        const dict = getUserDict();
        const entries = Object.entries(dict);
        if (entries.length === 0) {
            alert('暂无自定义翻译词');
            return;
        }
        const text = entries.map(([k,v]) => `${k} → ${v}`).join('\n');
        alert(`自定义翻译词 (${entries.length}个):\n\n${text}`);
    });

    GM_registerMenuCommand('🗑️ 清除自定义词', () => {
        if (confirm('清除所有自定义翻译词？')) {
            GM_deleteValue('nansen_cn_user_dict');
            alert('已清除，刷新页面生效');
        }
    });

    GM_registerMenuCommand('📤 导出全部英文词（黏贴发我）', () => {
        // 收集页面上所有英文文本
        const allText = new Set();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
        let n;
        while (n = walker.nextNode()) {
            const t = n.textContent.trim();
            if (t.length < 2 || t.length > 120) continue;
            if (!/[a-zA-Z]/.test(t)) continue;
            if (/^[\d,.%$€£¥+\-*/=():;!?@#&^\s]+$/.test(t)) continue;
            if (/^[\+\-]?\$?[\d,]\.?\d*[KMBT%]?$/.test(t)) continue;
            if (/^0x[a-fA-F0-9]{6,}$/.test(t)) continue;
            if (/^[\d.]+\s*[a-zA-Z]$/.test(t) && t.length <= 6) continue;
            if (/^[A-Z][A-Z0-9]{1,5}$/.test(t)) continue;
            allText.add(t);
        }

        // 也收集属性里的英文
        document.querySelectorAll('[title], [placeholder], [aria-label], [alt]').forEach(el => {
            ['title','placeholder','aria-label','alt'].forEach(attr => {
                const val = el.getAttribute(attr);
                if (val && val.length > 2 && val.length < 100 && /[a-zA-Z]/.test(val)) {
                    allText.add(val.trim());
                }
            });
        });

        const sorted = [...allText].sort();
        const output = sorted.join('\n');

        // === 弹出一个全屏对话框，保证能复制 ===
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            z-index: 999999; background: rgba(0,0,0,0.8);
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            font-family: monospace; font-size: 13px;
        `;
        modal.innerHTML = `
            <div style="background:#1a1a2e; border:1px solid #4facfe; border-radius:12px;
                        width:90%; max-width:800px; max-height:90vh;
                        display:flex; flex-direction:column; overflow:hidden;">
                <div style="padding:16px 20px; border-bottom:1px solid #333;
                            display:flex; justify-content:space-between; align-items:center;
                            color:#fff; font-family:sans-serif;">
                    <span style="font-size:16px; font-weight:600;">
                        📤 共 ${sorted.length} 条英文词
                    </span>
                    <button id="ncn-close-btn" style="
                        background:#4facfe; border:none; color:#fff;
                        padding:8px 20px; border-radius:6px; cursor:pointer;
                        font-size:14px; font-weight:600;
                    ">关闭</button>
                </div>
                <div style="padding:10px 20px; background:#0d0d1a; color:#aaa; font-size:12px; font-family:sans-serif;">
                    操作：点击下方文本框 → Ctrl+A 全选 → Ctrl+C 复制 → 回到聊天框 Ctrl+V 发给我
                </div>
                <textarea id="ncn-export-text" readonly style="
                    flex:1; padding:16px; margin:10px 20px 20px;
                    background:#0d0d1a; color:#4facfe; border:1px solid #333; border-radius:8px;
                    font-family:monospace; font-size:13px; line-height:1.6;
                    resize:none; outline:none;
                ">${output}</textarea>
            </div>
        `;

        document.body.appendChild(modal);

        // 自动全选文本
        setTimeout(() => {
            const ta = document.getElementById('ncn-export-text');
            if (ta) {
                ta.focus();
                ta.select();
                // 也尝试自动复制
                try { document.execCommand('copy'); } catch(e) {}
            }
        }, 100);

        // 关闭按钮
        document.getElementById('ncn-close-btn').onclick = () => modal.remove();
        // 点击背景关闭
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    });

    GM_registerMenuCommand('🔍 扫描未翻译词', () => {
        const found = new Set();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
        let n;
        while (n = walker.nextNode()) {
            const t = n.textContent.trim();
            if (t.length < 2 || t.length > 100) continue;
            if (!/[a-zA-Z]/.test(t)) continue;
            if (/^[\d,.%$€£¥+\-*/=():;!?@#&^\s]+$/.test(t)) continue;
            if (/^[\+\-]?\$?[\d,]\.?\d*[KMBT%]?$/.test(t)) continue;
            if (/^0x[a-fA-F0-9]{6,}$/.test(t)) continue;
            if (/^[\d.]+\s*[a-zA-Z]$/.test(t) && t.length <= 6) continue;
            if (/^[A-Z][A-Z0-9]{1,5}$/.test(t)) continue;
            if (t === translateText(t)) found.add(t);
        }
        const list = [...found].filter(t => t.split(/\s+/).length <= 5).sort();
        if (list.length === 0) {
            alert('🎉 当前页面可见文本已全部翻译或已过滤！');
        } else {
            const show = list.slice(0, 60);
            alert(`发现 ${list.length} 个未翻译词（显示前60个）:\n\n${show.join('\n')}\n\n${list.length > 60 ? `\n...还有${list.length - 60}个` : ''}\n\n用「➕ 添加翻译词」逐个添加，或用「📤 导出全部英文词」批量发我`);
        }
    });

    // ============================================================
    //  初始化
    // ============================================================
    let _initRetries = 0;
    const MAX_RETRIES = 15;  // 最多重试15次 × 2s = 30秒

    function delayedTranslate() {
        if (!CONFIG.enabled) return;
        // 检查页面是否真的有内容（React渲染完成）
        const bodyText = document.body.innerText || '';
        const hasEnglish = /[A-Z]{3,}/.test(bodyText);  // 至少有3个大写字母组成的词
        const hasContent = document.body.querySelectorAll('nav, main, [data-testid], [role="tabpanel"], [role="tab"]').length > 0;
        
        if ((hasEnglish || hasContent) && _initRetries > 2) {
            // React大概率已经渲染完成，执行翻译
            translateAll();
            log(`初始化翻译成功 (重试${_initRetries}次)`);
            return;
        }
        
        _initRetries++;
        if (_initRetries <= MAX_RETRIES) {
            // 每隔2秒重试一次
            setTimeout(delayedTranslate, 2000);
        } else {
            // 超时了也试一次
            translateAll();
            log('初始化超时，强制执行翻译');
        }
    }

    function init() {
        log('Nansen 中文翻译 v1.5.2 已加载');

        // 延迟重试翻译（解决SPA渲染延迟）
        delayedTranslate();

        // 页面完全加载后再试
        window.addEventListener('load', () => {
            setTimeout(translateAll, 3000);  // load后3秒再翻一次
        });

        // SPA 路由变化
        let lastUrl = location.href;
        new MutationObserver(() => {
            if (location.href !== lastUrl) {
                lastUrl = location.href;
                // 路由变化后延迟重试
                _initRetries = 0;
                delayedTranslate();
            }
        }).observe(document, { subtree: true, childList: true });

        startObserver();
        createToggle();

        log('Nansen 中文翻译初始化完成');
    }

    function log(...args) {
        if (CONFIG.debug) console.log('[NansenCN]', ...args);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
