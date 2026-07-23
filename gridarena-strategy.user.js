// ==UserScript==
// @name         Grid Arena 策略助手 v3 (API版)
// @namespace    http://tampermonkey.net/
// @version      3.0
// @description  直接调 Grid Arena API 获取实时数据，精准计算最优投入策略
// @author       爱马仕
// @match        https://app.gridarena.xyz/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // 样式
    const S = document.createElement('style');
    S.textContent = `
        #gap { position:fixed;top:80px;right:20px;width:350px;max-height:85vh;overflow-y:auto;
            background:#1a1a2e;border:2px solid #e94560;border-radius:12px;padding:16px;
            z-index:999999;font-family:system-ui,sans-serif;color:#fff;box-shadow:0 4px 20px rgba(233,69,96,0.3); }
        #gap h3 { margin:0 0 12px;color:#e94560;font-size:16px;border-bottom:1px solid #333;padding-bottom:8px; }
        #gap .s { margin-bottom:10px;padding:10px;background:#16213e;border-radius:8px; }
        #gap .st { font-size:11px;color:#888;margin-bottom:6px;text-transform:uppercase;letter-spacing:1px; }
        #gap .r { display:flex;justify-content:space-between;padding:4px 0;font-size:12px;border-bottom:1px solid #222; }
        #gap .r .p { color:#4fc3f7;width:60px; }
        #gap .r .m { color:#ffd54f;width:65px;text-align:center; }
        #gap .r .a { color:#81c784;width:65px;text-align:right; }
        #gap .hl { background:rgba(233,69,96,0.12);border-radius:4px; }
        #gap .rv { color:#ffd54f;font-weight:bold;font-size:14px; }
        #gap .bt { background:#0f3460;padding:12px;border-radius:8px;text-align:center;margin-top:8px; }
        #gap .bt .v { font-size:22px;font-weight:bold;color:#4fc3f7; }
        #gap .close { float:right;cursor:pointer;color:#666;font-size:18px; }
        #gap .close:hover { color:#e94560; }
        #gap input { width:100%;padding:6px 8px;background:#0f3460;border:1px solid #333;border-radius:6px;color:#fff;font-size:14px;box-sizing:border-box;margin-top:4px; }
        #gap input:focus { outline:0;border-color:#e94560; }
        #gap .note { font-size:11px;color:#888;text-align:center;padding:8px; }
        #gap .err { color:#f87171; }
        #gap .tag { display:inline-block;padding:2px 6px;border-radius:4px;font-size:10px;font-weight:bold; }
        #gap .tag-b { background:rgba(79,195,247,0.2);color:#4fc3f7; }
        #gap .tag-g { background:rgba(129,199,132,0.2);color:#81c784; }
        #gap .tag-r { background:rgba(233,69,96,0.2);color:#e94560; }
        #ga2 { position:fixed;top:80px;right:20px;z-index:999998;background:#e94560;color:#fff;border:0;border-radius:8px;padding:8px 16px;cursor:pointer;font-size:13px;font-weight:bold;display:none;box-shadow:0 2px 10px rgba(233,69,96,0.4); }
    `;
    document.head.appendChild(S);

    // 面板
    const P = document.createElement('div'); P.id = 'gap';
    P.innerHTML = `
        <span class="close" id="gac">✕</span>
        <h3>🎯 GA 策略 v3 (API)</h3>
        <div class="s">
            <div class="st">💰 预算 (USDG)</div>
            <input type="number" id="gab" value="100" min="1">
        </div>
        <div class="s">
            <div class="st">📊 实时网格 <span id="ga-status" style="float:right;font-size:10px;color:#888;"></span></div>
            <div id="gacells"><div class="note">加载中...</div></div>
        </div>
        <div class="s">
            <div class="st">🏆 最佳3格推荐</div>
            <div id="garec"><div class="note">等待数据...</div></div>
        </div>
        <div class="bt">
            <div style="font-size:11px;color:#888;">📈 预期最高回报</div>
            <div class="v" id="gawin">$0</div>
        </div>
    `;
    document.body.appendChild(P);

    const TB = document.createElement('button'); TB.id = 'ga2'; TB.textContent = '🎯 GA';
    document.body.appendChild(TB);

    let vis = true;
    document.getElementById('gac').onclick = () => { P.style.display = 'none'; TB.style.display = 'block'; vis = false; };
    TB.onclick = () => { P.style.display = 'block'; TB.style.display = 'none'; vis = true; load(); };
    document.getElementById('gab').addEventListener('input', load);

    // ====== API 调用（利用浏览器已有登录态）======
    async function fetchAPI(url) {
        try {
            const res = await fetch(url, { credentials: 'include' });
            const d = await res.json();
            return d;
        } catch(e) {
            return { success: false, error: e.message };
        }
    }

    async function load() {
        const budget = parseFloat(document.getElementById('gab').value) || 100;

        // 先获取配置
        const sync = await fetchAPI('https://api.gridarena.xyz/api/v1/grid/sync?asset=nvdabusdt');
        if (!sync.success) {
            document.getElementById('gacells').innerHTML = `<div class="note err">⚠️ 无法获取网格配置</div>`;
            return;
        }

        const cfg = sync.result;
        const bucketSize = cfg.bucketSize || 0.5;

        // 尝试获取历史数据（包含格子信息）
        const history = await fetchAPI('https://api.gridarena.xyz/api/v1/grid/grid-history');
        
        // 获取当前K线（获取最新价格）
        const chart = await fetchAPI('https://api.gridarena.xyz/api/v1/ohlcv/chart?timeframe=5m&limit=1&asset=nvdabusdt');
        const currentPrice = chart?.result?.candles?.[0]?.closePrice || 0;

        document.getElementById('ga-status').textContent = `$${currentPrice.toFixed(2)} | ${bucketSize}`;

        // 解析格子数据
        let cells = [];

        // 方案A: 从 grid-history 获取（需要登录）
        if (history.success && history.result) {
            cells = parseHistoryCells(history.result, currentPrice, bucketSize);
        }

        // 方案B: 如果 history 没有数据，从页面文字提取
        if (cells.length === 0) {
            cells = parsePageText(bucketSize, currentPrice);
        }

        if (cells.length < 3) {
            document.getElementById('gacells').innerHTML = `<div class="note">⏳ 数据不足 (${cells.length})，请先连接钱包</div>`;
            return;
        }

        renderCells(cells);
        recommend(cells, budget);
    }

    function parseHistoryCells(data, price, bucket) {
        // 不同 API 返回格式不同，通用处理
        const arr = Array.isArray(data) ? data : (data.rows || data.cells || data.rounds || []);
        if (arr.length === 0) return [];

        return arr.map((r, i) => {
            const mid = price || 210;
            const offset = (i - Math.floor(arr.length / 2)) * bucket;
            return {
                price: Math.round((mid + offset) * 10) / 10,
                multiplier: parseFloat(r.multiplier || r.mult || r.odds || 0),
                pool: parseFloat(r.amount || r.pool || r.value || r.liquidity || 0)
            };
        }).filter(c => c.multiplier > 0);
    }

    function parsePageText(bucketSize, currentPrice) {
        const text = document.body.innerText;
        const lines = text.split('\n').map(l => l.trim()).filter(l => l);

        // 提取所有 "numberx" 模式（赔率）
        const mults = [];
        const re = /(\d{1,4}(?:,\d{3})*\.?\d*)x/g;
        let m;
        while ((m = re.exec(text)) !== null) {
            const v = parseFloat(m[1].replace(/,/g, ''));
            if (v > 0.1 && v < 50000) mults.push(v);
        }

        // 提取所有 $amount
        const amounts = [];
        const re2 = /\$(\d{1,3}(?:,\d{3})*(?:\.\d+)?)/g;
        let a;
        while ((a = re2.exec(text)) !== null) {
            const v = parseFloat(a[1].replace(/,/g, ''));
            if (v >= 0 && v < 100000) amounts.push(v);
        }

        // 配对
        const cells = [];
        const count = Math.min(mults.length, 50);
        const basePrice = currentPrice > 0 ? Math.floor(currentPrice) - (count/2) * bucketSize : 200;

        for (let i = 0; i < count; i++) {
            const price = Math.round((basePrice + i * bucketSize) * 10) / 10;
            cells.push({
                price: price,
                multiplier: mults[i] || 0,
                pool: amounts[i+1] || 0
            });
        }

        // 过滤 + 去重
        const unique = [];
        const seen = new Set();
        cells.filter(c => c.multiplier > 0.5).forEach(c => {
            const k = c.price.toFixed(1);
            if (!seen.has(k)) { seen.add(k); unique.push(c); }
        });

        return unique;
    }

    function renderCells(cells) {
        const sorted = cells.filter(c => c.multiplier >= 1).sort((a,b) => b.multiplier - a.multiplier);
        let h = '';
        sorted.slice(0, 25).forEach(c => {
            const cls = c.multiplier > 100 ? 'tag-b' : c.multiplier > 10 ? 'tag-g' : 'tag-r';
            const tag = c.multiplier > 100 ? '🔥' : c.multiplier > 10 ? '👍' : '👎';
            h += `<div class="r">
                <span class="p">$${c.price.toFixed(1)}</span>
                <span class="m"><span class="tag ${cls}">${tag} ${c.multiplier.toFixed(1)}x</span></span>
                <span class="a">$${c.pool.toFixed(2)}</span>
            </div>`;
        });
        document.getElementById('gacells').innerHTML = h;
    }

    function recommend(cells, budget) {
        const sorted = cells.filter(c => c.multiplier >= 1.5).sort((a,b) => b.multiplier - a.multiplier);
        const top3 = sorted.slice(0, 3);
        if (top3.length < 3) {
            document.getElementById('garec').innerHTML = `<div class="note">⚠️ 高倍率格子不足</div>`;
            return;
        }

        const weights = top3.map(c => 1 / Math.max(c.pool, 0.99));
        const tw = weights.reduce((a,b) => a+b, 0);
        const allocs = top3.map((c, i) => {
            const inv = (weights[i] / tw) * budget;
            const share = inv / (c.pool + inv) * 100;
            const win = c.multiplier * inv;
            return { cell: c, invest: inv, share, win };
        });

        let h = `<div style="margin-bottom:6px;padding:6px;background:#0f3460;border-radius:6px;text-align:center;font-size:11px;">
            🎯 关注 ${top3.map(c => '$' + c.price.toFixed(1)).join(', ')}
        </div>`;

        allocs.forEach(a => {
            const tag = a.share > 40 ? '🔥 主导' : a.share > 15 ? '✅ 可观' : '📊 参与';
            h += `<div class="r hl">
                <span class="p">$${a.cell.price.toFixed(1)}</span>
                <span class="rv">$${a.invest.toFixed(2)}</span>
                <span style="color:#81c784;font-size:11px;">${tag}</span>
            </div>`;
        });

        const total = allocs.reduce((s,a) => s + a.invest, 0);
        const best = Math.max(...allocs.map(a => a.win));
        h += `<div style="margin-top:6px;padding:6px;background:#0f3460;border-radius:6px;font-size:11px;">
            <div>📌 投入: <b>$${total.toFixed(2)}</b> | 🏆 预期: <b style="color:#ffd54f;">$${best.toFixed(2)}</b></div>
            <div style="color:#666;margin-top:4px;">策略: 竞争越小投越多</div>
        </div>`;

        document.getElementById('garec').innerHTML = h;
        document.getElementById('gawin').textContent = '$' + best.toFixed(2);
    }

    // 启动
    setTimeout(() => {
        P.style.display = 'block'; vis = true; load();
        setInterval(() => { if (vis) load(); }, 3000);
    }, 3000);
})();
