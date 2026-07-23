// ==UserScript==
// @name         Grid Arena 策略助手 v2
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  自动分析 Grid Arena 网格，实时计算最优投入策略（修复版）
// @author       爱马仕
// @match        https://app.gridarena.xyz/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const STYLE = document.createElement('style');
    STYLE.textContent = `
        #ga-panel {
            position: fixed; top: 80px; right: 20px; width: 340px;
            max-height: 80vh; overflow-y: auto;
            background: #1a1a2e; border: 2px solid #e94560; border-radius: 12px;
            padding: 16px; z-index: 999999; font-family: 'Segoe UI', Arial, sans-serif;
            color: #fff; box-shadow: 0 4px 20px rgba(233,69,96,0.3);
        }
        #ga-panel h3 { margin: 0 0 12px 0; color: #e94560; font-size: 16px; border-bottom: 1px solid #333; padding-bottom: 8px; }
        #ga-panel .sec { margin-bottom: 10px; padding: 8px; background: #16213e; border-radius: 8px; }
        #ga-panel .sec-title { font-size: 11px; color: #888; margin-bottom: 6px; text-transform: uppercase; }
        #ga-panel .row { display: flex; justify-content: space-between; padding: 3px 0; font-size: 12px; border-bottom: 1px solid #222; }
        #ga-panel .row .p { color: #4fc3f7; width: 55px; }
        #ga-panel .row .m { color: #ffd54f; width: 60px; text-align: center; }
        #ga-panel .row .a { color: #81c784; width: 65px; text-align: right; }
        #ga-panel .hl { background: rgba(233,69,96,0.15); border-radius: 4px; }
        #ga-panel .rec { color: #ffd54f; font-weight: bold; font-size: 13px; }
        #ga-panel .bar { background: #0f3460; padding: 10px; border-radius: 8px; text-align: center; margin-top: 6px; }
        #ga-panel .bar .v { font-size: 18px; font-weight: bold; color: #4fc3f7; }
        #ga-close { float: right; cursor: pointer; color: #666; font-size: 18px; }
        #ga-close:hover { color: #e94560; }
        #ga-toggle {
            position: fixed; top: 80px; right: 20px; z-index: 999998;
            background: #e94560; color: #fff; border: none; border-radius: 8px;
            padding: 8px 16px; cursor: pointer; font-size: 13px; font-weight: bold;
            display: none; box-shadow: 0 2px 10px rgba(233,69,96,0.4);
        }
        .ga-best { color: #4fc3f7 !important; font-weight: bold; }
        .ga-ok { color: #81c784 !important; }
        .ga-bad { color: #e94560 !important; }
        #ga-panel input { width: 100%; padding: 6px 8px; background: #0f3460; border: 1px solid #333;
            border-radius: 6px; color: #fff; font-size: 14px; box-sizing: border-box; margin-top: 4px; }
        #ga-panel input:focus { outline: none; border-color: #e94560; }
        .ga-note { font-size: 11px; color: #888; text-align: center; padding: 4px; }
    `;
    document.head.appendChild(STYLE);

    const panel = document.createElement('div');
    panel.id = 'ga-panel';
    panel.innerHTML = `
        <span id="ga-close">✕</span>
        <h3>🎯 Grid Arena 策略 v2</h3>
        <div class="sec">
            <div class="sec-title">💰 预算</div>
            <input type="number" id="ga-budget" value="100" min="1" step="1">
        </div>
        <div class="sec">
            <div class="sec-title">📊 网格 cells</div>
            <div id="ga-cells"><div class="ga-note">读取中...</div></div>
        </div>
        <div class="sec">
            <div class="sec-title">🏆 推荐（选3个最佳）</div>
            <div id="ga-rec"><div class="ga-note">等待数据...</div></div>
        </div>
        <div class="bar">
            <div style="font-size:11px;color:#888;">📈 最高回报</div>
            <div class="v" id="ga-win">$0</div>
        </div>
    `;
    document.body.appendChild(panel);

    const toggle = document.createElement('button');
    toggle.id = 'ga-toggle';
    toggle.textContent = '🎯 策略';
    document.body.appendChild(toggle);

    let visible = true;

    document.getElementById('ga-close').onclick = () => {
        panel.style.display = 'none';
        toggle.style.display = 'block';
        visible = false;
    };
    toggle.onclick = () => {
        panel.style.display = 'block';
        toggle.style.display = 'none';
        visible = true;
        analyze();
    };
    document.getElementById('ga-budget').addEventListener('input', analyze);

    // ====== 核心：从 body.innerText 提取网格数据 ======
    function extractCells() {
        const text = document.body.innerText;
        const lines = text.split('\n').map(l => l.trim()).filter(l => l);

        // 1. 找到价格坐标轴（底部）
        const priceLevels = [];
        lines.forEach(l => {
            const m = l.match(/^(\d{3}(?:\.\d)?)$/);
            if (m) {
                const v = parseFloat(m[1]);
                if (v > 100 && v < 500) priceLevels.push(v);
            }
        });
        // 去重排序
        const uniquePrices = [...new Set(priceLevels)].sort((a,b) => a-b);
        
        // 2. 找到所有 multiplier x $amount 对
        const cellTexts = [];
        const re = /(\d{1,4}(?:,\d{3})*(?:\.\d+)?)x\s+\$(\d{1,3}(?:,\d{3})*(?:\.\d+)?)/g;
        let match;
        while ((match = re.exec(text)) !== null) {
            const mult = parseFloat(match[1].replace(/,/g, ''));
            const amt = parseFloat(match[2].replace(/,/g, ''));
            if (mult > 0.1 && mult < 50000 && amt >= 0) {
                cellTexts.push({ multiplier: mult, amount: amt });
            }
        }

        // 3. 去重
        const unique = [];
        const seen = new Set();
        cellTexts.forEach(c => {
            const key = c.multiplier + '-' + c.amount;
            if (!seen.has(key)) { seen.add(key); unique.push(c); }
        });

        // 4. 如果有价格轴，把 cell 和价格配对
        if (uniquePrices.length > 0) {
            // 每个价格对应一个 cell
            const cells = uniquePrices.map((price, i) => ({
                price: price,
                multiplier: unique[i] ? unique[i].multiplier : 0,
                pool: unique[i] ? unique[i].amount : 0
            }));
            return cells.filter(c => c.multiplier > 0);
        }

        // 5. 没有价格轴时，直接用 cell 数据
        return unique.map((c, i) => ({
            price: 200 + i * 0.5,
            multiplier: c.multiplier,
            pool: c.amount
        }));
    }

    function analyze() {
        const budget = parseFloat(document.getElementById('ga-budget').value) || 100;
        const cells = extractCells();

        if (cells.length < 3) {
            document.getElementById('ga-cells').innerHTML = `<div class="ga-note">⏳ 数据不足 (${cells.length}个cell)，等待页面加载...</div>`;
            return;
        }

        // 按赔率从高到低排序
        const sorted = cells.filter(c => c.multiplier > 0.99 && c.multiplier < 10000)
            .sort((a, b) => b.multiplier - a.multiplier);

        // 显示前20个
        let html = '';
        sorted.slice(0, 20).forEach(c => {
            const cls = c.multiplier > 100 ? 'ga-best' : c.multiplier > 10 ? 'ga-ok' : 'ga-bad';
            html += `<div class="row ${cls}">
                <span class="p">$${c.price.toFixed(1)}</span>
                <span class="m">${c.multiplier.toFixed(1)}x</span>
                <span class="a">$${c.pool.toFixed(2)}</span>
            </div>`;
        });
        document.getElementById('ga-cells').innerHTML = html;

        // 推荐策略：选赔率最高的3个
        const top3 = sorted.slice(0, 3);
        // 资金分配：按 1/已有金额 比例
        const weights = top3.map(c => 1 / Math.max(c.pool, 0.99));
        const totalW = weights.reduce((a, b) => a + b, 0);
        
        const allocs = top3.map((c, i) => {
            const invest = (weights[i] / totalW) * budget;
            const share = invest / (c.pool + invest) * 100;
            const win = c.multiplier * invest;
            return { cell: c, invest, share, win };
        });

        // 忽略低赔率推荐
        const validAllocs = allocs.filter(a => a.cell.multiplier >= 1.5);
        if (validAllocs.length === 0) {
            document.getElementById('ga-rec').innerHTML = `<div class="ga-note">⚠️ 所有格子赔率太低，不建议投</div>`;
            document.getElementById('ga-win').textContent = '$0';
            return;
        }

        let recHtml = `<div style="margin-bottom:6px;padding:4px;background:#0f3460;border-radius:6px;text-align:center;font-size:11px;">
            🎯 关注 ${top3.map(c => '$' + c.price.toFixed(1)).join(', ')}
        </div>`;

        allocs.forEach(a => {
            const tag = a.share > 40 ? '🔥 主导' : a.share > 15 ? '✅ 可观' : '📊 参与';
            recHtml += `<div class="row hl">
                <span class="p">$${a.cell.price.toFixed(1)}</span>
                <span class="rec">$${a.invest.toFixed(2)}</span>
                <span style="color:#81c784;font-size:11px;">${tag}</span>
            </div>`;
        });

        const totalInvest = allocs.reduce((s, a) => s + a.invest, 0);
        const bestWin = Math.max(...allocs.map(a => a.win));
        recHtml += `<div style="margin-top:6px;padding:6px;background:#0f3460;border-radius:6px;font-size:11px;">
            <div>📌 投入: <strong>$${totalInvest.toFixed(2)}</strong> | 🏆 预期: <strong style="color:#ffd54f;">$${bestWin.toFixed(2)}</strong></div>
        </div>`;

        document.getElementById('ga-rec').innerHTML = recHtml;
        document.getElementById('ga-win').textContent = '$' + bestWin.toFixed(2);
    }

    // 启动
    setTimeout(() => {
        panel.style.display = 'block';
        visible = true;
        analyze();
        setInterval(() => { if (visible) analyze(); }, 3000);
    }, 3000);

    console.log('🎯 Grid Arena v2 已加载');
})();
