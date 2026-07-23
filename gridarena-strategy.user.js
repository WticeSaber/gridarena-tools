// ==UserScript==
// @name         Grid Arena 策略助手
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  自动分析 Grid Arena 网格，实时计算最优投入策略
// @author       爱马仕
// @match        https://app.gridarena.xyz/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // ========== 样式注入 ==========
    const style = document.createElement('style');
    style.textContent = `
        #ga-strategy-panel {
            position: fixed;
            top: 80px;
            right: 20px;
            width: 320px;
            max-height: 80vh;
            overflow-y: auto;
            background: #1a1a2e;
            border: 2px solid #e94560;
            border-radius: 12px;
            padding: 16px;
            z-index: 999999;
            font-family: 'Segoe UI', Arial, sans-serif;
            color: #fff;
            box-shadow: 0 4px 20px rgba(233,69,96,0.3);
        }
        #ga-strategy-panel h3 {
            margin: 0 0 12px 0;
            color: #e94560;
            font-size: 16px;
            border-bottom: 1px solid #333;
            padding-bottom: 8px;
        }
        #ga-strategy-panel .section {
            margin-bottom: 12px;
            padding: 8px;
            background: #16213e;
            border-radius: 8px;
        }
        #ga-strategy-panel .section-title {
            font-size: 12px;
            color: #888;
            margin-bottom: 6px;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        #ga-strategy-panel .cell-row {
            display: flex;
            justify-content: space-between;
            padding: 4px 0;
            font-size: 13px;
            border-bottom: 1px solid #222;
        }
        #ga-strategy-panel .cell-row .price {
            color: #4fc3f7;
            width: 60px;
        }
        #ga-strategy-panel .cell-row .multiplier {
            color: #ffd54f;
            width: 70px;
            text-align: center;
        }
        #ga-strategy-panel .cell-row .pool {
            color: #81c784;
            width: 70px;
            text-align: right;
        }
        #ga-strategy-panel .highlight {
            background: rgba(233,69,96,0.15);
            border-radius: 4px;
        }
        #ga-strategy-panel .rec-amount {
            color: #ffd54f;
            font-weight: bold;
            font-size: 14px;
        }
        #ga-strategy-panel .total-bar {
            background: #0f3460;
            padding: 10px;
            border-radius: 8px;
            text-align: center;
            margin-top: 8px;
        }
        #ga-strategy-panel .total-bar .label {
            font-size: 11px;
            color: #888;
        }
        #ga-strategy-panel .total-bar .value {
            font-size: 18px;
            font-weight: bold;
            color: #4fc3f7;
        }
        #ga-strategy-panel .btn-close {
            float: right;
            cursor: pointer;
            color: #666;
            font-size: 18px;
            line-height: 1;
        }
        #ga-strategy-panel .btn-close:hover {
            color: #e94560;
        }
        #ga-strategy-panel .status {
            font-size: 12px;
            color: #81c784;
            text-align: center;
            padding: 4px;
        }
        #ga-strategy-panel .budget-input {
            width: 100%;
            padding: 6px 8px;
            background: #0f3460;
            border: 1px solid #333;
            border-radius: 6px;
            color: #fff;
            font-size: 14px;
            box-sizing: border-box;
            margin-top: 4px;
        }
        #ga-strategy-panel .budget-input:focus {
            outline: none;
            border-color: #e94560;
        }
        #ga-toggle-btn {
            position: fixed;
            top: 80px;
            right: 20px;
            z-index: 999998;
            background: #e94560;
            color: #fff;
            border: none;
            border-radius: 8px;
            padding: 8px 16px;
            cursor: pointer;
            font-size: 13px;
            font-weight: bold;
            box-shadow: 0 2px 10px rgba(233,69,96,0.4);
        }
        #ga-toggle-btn:hover {
            background: #ff6b81;
        }
        .ga-best {
            color: #4fc3f7 !important;
            font-weight: bold;
        }
        .ga-good {
            color: #81c784 !important;
        }
        .ga-avoid {
            color: #e94560 !important;
        }
    `;
    document.head.appendChild(style);

    // ========== 创建面板 ==========
    const panel = document.createElement('div');
    panel.id = 'ga-strategy-panel';
    panel.innerHTML = `
        <span class="btn-close" id="ga-close">✕</span>
        <h3>🎯 Grid Arena 策略</h3>
        <div class="section">
            <div class="section-title">💰 你的预算</div>
            <input type="number" class="budget-input" id="ga-budget" value="100" min="1" step="1" placeholder="输入总预算 (USDG)">
        </div>
        <div class="section">
            <div class="section-title">📊 网格数据分析</div>
            <div id="ga-cell-list">
                <div class="status">正在读取网格数据...</div>
            </div>
        </div>
        <div class="section">
            <div class="section-title">🏆 推荐策略（选3个最佳格子）</div>
            <div id="ga-recommendation">
                <div class="status">等待数据...</div>
            </div>
        </div>
        <div class="total-bar">
            <div class="label">📈 预估最高回报</div>
            <div class="value" id="ga-potential-win">$0</div>
        </div>
    `;
    document.body.appendChild(panel);

    // ========== 创建开关按钮 ==========
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'ga-toggle-btn';
    toggleBtn.textContent = '🎯 策略';
    toggleBtn.style.display = 'none';
    document.body.appendChild(toggleBtn);

    // ========== 交互逻辑 ==========
    let panelVisible = false;

    document.getElementById('ga-close').onclick = () => {
        panel.style.display = 'none';
        toggleBtn.style.display = 'block';
        panelVisible = false;
    };

    toggleBtn.onclick = () => {
        panel.style.display = 'block';
        toggleBtn.style.display = 'none';
        panelVisible = true;
        analyzeGrid();
    };

    // 预算变化时重新计算
    document.getElementById('ga-budget').addEventListener('input', analyzeGrid);

    // ========== 核心分析函数 ==========
    function analyzeGrid() {
        const budget = parseFloat(document.getElementById('ga-budget').value) || 100;
        
        // 从页面提取所有格子数据
        const cells = extractGridCells();
        
        if (cells.length === 0) {
            document.getElementById('ga-cell-list').innerHTML = 
                '<div class="status">⏳ 页面数据尚未加载，请稍候...</div>';
            document.getElementById('ga-recommendation').innerHTML = 
                '<div class="status">等待数据...</div>';
            return;
        }

        // 排序: 按赔率从高到低
        const sortedByMultiplier = [...cells].sort((a, b) => b.multiplier - a.multiplier);
        
        // 筛选: 排除赔率低于1倍的（没意义）
        const viableCells = sortedByMultiplier.filter(c => c.multiplier > 1 && c.multiplier < 10000);

        // 显示网格数据
        renderCellList(viableCells.slice(0, 20));
        
        // 生成推荐策略
        generateStrategy(viableCells, budget);
    }

    function extractGridCells() {
        // 从页面的文本内容中提取格子数据
        const bodyText = document.body.innerText;
        const cells = [];
        
        // 匹配模式: "数字x $数字" 或 "数字x $数字.数字"
        // 例如: "5.88x $123" 或 "2,044x $0.00"
        const regex = /(\d+[.,]?\d*)x\s+\$(\d+[.,]?\d*)/g;
        let match;
        
        // 同时也获取价格水平
        const priceRegex = /(\d+[.]?\d+)/g;
        const prices = [];
        
        // 从页面中提取价格水平
        const parts = bodyText.split('\n');
        let inPriceArea = false;
        
        parts.forEach(part => {
            const trimmed = part.trim();
            // 看起来像价格水平的数字（209, 209.2, 210等）
            if (trimmed.match(/^\d{3}[.]?\d?$/) && !trimmed.includes('x') && !trimmed.includes('$')) {
                const num = parseFloat(trimmed);
                if (num >= 100 && num <= 500) {  // NVDA 价格范围
                    prices.push(num);
                }
            }
        });

        // 提取所有格子 (multiplier, amount)
        let index = 0;
        while ((match = regex.exec(bodyText)) !== null) {
            const multiplier = parseFloat(match[1].replace(',', ''));
            const amount = parseFloat(match[2].replace(',', ''));
            
            if (multiplier > 0 && multiplier < 50000) {  // 过滤无效数据
                const price = prices[index] || (200 + index * 0.2);
                cells.push({
                    price: price,
                    multiplier: multiplier,
                    pool: amount,
                    index: index
                });
                index++;
            }
        }

        // 去重
        const unique = [];
        const seen = new Set();
        for (const c of cells) {
            const key = `${c.price}-${c.multiplier}-${c.pool}`;
            if (!seen.has(key)) {
                seen.add(key);
                unique.push(c);
            }
        }

        return unique;
    }

    function renderCellList(cells) {
        let html = '';
        cells.forEach(c => {
            const rating = c.multiplier > 100 ? 'ga-best' : c.multiplier > 10 ? 'ga-good' : 'ga-avoid';
            html += `
                <div class="cell-row ${rating}">
                    <span class="price">$${c.price.toFixed(1)}</span>
                    <span class="multiplier">${c.multiplier.toFixed(1)}x</span>
                    <span class="pool">$${c.pool.toFixed(2)}</span>
                </div>
            `;
        });
        document.getElementById('ga-cell-list').innerHTML = html;
    }

    function generateStrategy(cells, budget) {
        if (cells.length < 3) {
            document.getElementById('ga-recommendation').innerHTML = 
                '<div class="status">⚠️ 数据不足，至少需要3个可投格子</div>';
            return;
        }

        // 选赔率最高的3个格子（最有可能高回报）
        const top3 = cells.slice(0, 3);
        
        // 计算最优资金分配：按 "1/已有金额" 比例分配
        // 如果格子没人投（$0），设定为最小单位$0.99
        const weights = top3.map(c => 1 / Math.max(c.pool, 0.99));
        const totalWeight = weights.reduce((a, b) => a + b, 0);
        
        // 分配预算
        const allocations = top3.map((c, i) => {
            const invest = (weights[i] / totalWeight) * budget;
            const share = invest / (c.pool + invest) * 100;
            const potentialWin = c.pool > 0 ? 
                (c.multiplier * (invest / (c.pool + invest)) * (c.pool + invest)) :
                c.multiplier * invest;
            return {
                cell: c,
                invest: invest,
                share: share,
                potentialWin: potentialWin
            };
        });

        // 计算总潜在回报（如果其中一格中奖）
        const totalPotential = Math.max(...allocations.map(a => a.potentialWin));
        const bestCell = allocations.reduce((best, a) => a.potentialWin > best.potentialWin ? a : best);

        let html = `
            <div style="margin-bottom:8px;padding:6px;background:#0f3460;border-radius:6px;text-align:center;font-size:12px;">
                🎯 建议关注 <strong>${
                    top3.map(c => '$' + c.price.toFixed(1)).join(', ')
                }</strong> 区间
            </div>
        `;

        allocations.forEach(a => {
            const pct = a.share > 50 ? '🔥 主导' : a.share > 20 ? '✅ 可观' : '📊 参与';
            html += `
                <div class="cell-row highlight">
                    <span class="price">$${a.cell.price.toFixed(1)}</span>
                    <span class="rec-amount">$${a.invest.toFixed(2)}</span>
                    <span style="color:#81c784;font-size:11px;">${pct} ${a.share.toFixed(0)}%</span>
                </div>
            `;
        });

        html += `
            <div style="margin-top:8px;padding:6px;background:#0f3460;border-radius:6px;font-size:12px;">
                <div>📌 总投入: <strong>$${allocations.reduce((s, a) => s + a.invest, 0).toFixed(2)}</strong></div>
                <div>🏆 最佳预期回报: <strong style="color:#ffd54f;">$${totalPotential.toFixed(2)}</strong></div>
                <div style="color:#888;font-size:11px;margin-top:4px;">
                    策略: 赔率越高投越多，竞争越小投越多
                </div>
            </div>
        `;

        document.getElementById('ga-recommendation').innerHTML = html;
        document.getElementById('ga-potential-win').textContent = '$' + totalPotential.toFixed(2);
    }

    // ========== 定时扫描（每秒刷新） ==========
    function startScanner() {
        // 先等页面加载
        setTimeout(() => {
            // 显示面板
            panel.style.display = 'block';
            panelVisible = true;
            
            // 首次分析
            analyzeGrid();
            
            // 每秒刷新
            setInterval(() => {
                if (panelVisible) {
                    analyzeGrid();
                }
            }, 2000);
        }, 3000);
    }

    // 启动
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startScanner);
    } else {
        startScanner();
    }

    console.log('🎯 Grid Arena 策略助手已加载');
})();
