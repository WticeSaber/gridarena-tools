// ==UserScript==
// @name         Grid Arena 策略助手 v3 (API版)
// @namespace    http://tampermonkey.net/
// @version      3.1
// @description  直接调 Grid Arena API 获取实时数据，精准计算最优投入策略
// @author       爱马仕
// @match        https://app.gridarena.xyz/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const S = document.createElement('style');
    S.textContent = `
        #gap{position:fixed;top:80px;right:20px;width:350px;max-height:85vh;overflow-y:auto;
            background:#1a1a2e;border:2px solid #e94560;border-radius:12px;padding:16px;
            z-index:999999;font-family:system-ui,sans-serif;color:#fff;box-shadow:0 4px 20px rgba(233,69,96,0.3)}
        #gap h3{margin:0 0 12px;color:#e94560;font-size:15px;border-bottom:1px solid #333;padding-bottom:8px}
        #gap .s{margin-bottom:8px;padding:8px;background:#16213e;border-radius:8px}
        #gap .st{font-size:10px;color:#888;margin-bottom:4px;text-transform:uppercase;letter-spacing:1px}
        #gap .r{display:flex;justify-content:space-between;padding:3px 0;font-size:12px;border-bottom:1px solid #222}
        #gap .r .p{color:#4fc3f7;width:55px}
        #gap .r .m{color:#ffd54f;width:60px;text-align:center}
        #gap .r .a{color:#81c784;width:60px;text-align:right}
        #gap .hl{background:rgba(233,69,96,0.12);border-radius:4px}
        #gap .rv{color:#ffd54f;font-weight:bold;font-size:13px}
        #gap .bt{background:#0f3460;padding:10px;border-radius:8px;text-align:center;margin-top:6px}
        #gap .bt .v{font-size:20px;font-weight:bold;color:#4fc3f7}
        #gap .close{float:right;cursor:pointer;color:#666;font-size:18px}
        #gap .close:hover{color:#e94560}
        #gap input{width:100%;padding:5px 8px;background:#0f3460;border:1px solid #333;border-radius:6px;color:#fff;font-size:13px;box-sizing:border-box;margin-top:4px}
        #gap input:focus{outline:0;border-color:#e94560}
        #gap .note{font-size:11px;color:#888;text-align:center;padding:6px}
        #gap .err{color:#f87171}
        #gap .cur{background:rgba(204,255,0,0.08);border-left:3px solid #ccff00;border-radius:3px}
        #gap .mr{color:#666;font-size:10px;text-align:center;padding:3px 0;border-bottom:1px dashed #222}
        #gap .mr s{color:#888}
        #ga2{position:fixed;top:80px;right:20px;z-index:999998;background:#e94560;color:#fff;border:0;border-radius:8px;padding:8px 16px;cursor:pointer;font-size:13px;font-weight:bold;display:none;box-shadow:0 2px 10px rgba(233,69,96,0.4)}
    `;
    document.head.appendChild(S);

    const P = document.createElement('div'); P.id = 'gap';
    P.innerHTML = `
        <span class="close" id="gac">✕</span>
        <h3>🎯 GA 策略</h3>
        <div class="s">
            <div class="st">💰 预算 (USDG)</div>
            <input type="number" id="gab" value="100" min="1">
        </div>
        <div class="s">
            <div class="st">📊 网格 <span id="ga-status" style="float:right;font-size:10px;color:#888;"></span></div>
            <div id="gacells"><div class="note">加载中...</div></div>
        </div>
        <div class="s">
            <div class="st">🏆 推荐（3格）</div>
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
    gac.onclick = () => { P.style.display = 'none'; TB.style.display = 'block'; vis = false; };
    TB.onclick = () => { P.style.display = 'block'; TB.style.display = 'none'; vis = true; load(); };
    gab.addEventListener('input', load);

    async function fetchAPI(url) {
        try {
            const r = await fetch(url, { credentials: 'include' });
            return await r.json();
        } catch(e) { return { success: false }; }
    }

    async function load() {
        const budget = parseFloat(gab.value) || 100;

        const sync = await fetchAPI('https://api.gridarena.xyz/api/v1/grid/sync?asset=nvdabusdt');
        const chart = await fetchAPI('https://api.gridarena.xyz/api/v1/ohlcv/chart?timeframe=5m&limit=1&asset=nvdabusdt');
        const history = await fetchAPI('https://api.gridarena.xyz/api/v1/grid/grid-history');
        
        const cfg = sync?.result || {};
        const bucket = cfg.bucketSize || 0.5;
        const curPrice = chart?.result?.candles?.[0]?.closePrice || 0;
        gaStatus.textContent = `$${curPrice.toFixed(2)}`;

        let cells = [];
        if (history?.success && history?.result) {
            const arr = Array.isArray(history.result) ? history.result : (history.result.cells || history.result.rows || []);
            cells = arr.map((r, i) => ({
                price: parseFloat(r.price || r.bucket || (Math.round((Math.floor(curPrice/0.5)*0.5 + (i-arr.length/2)*bucket)*10)/10)),
                multiplier: parseFloat(r.multiplier || r.odds || r.mult || 0),
                pool: parseFloat(r.amount || r.pool || r.value || 0)
            })).filter(c => c.multiplier > 0.1);
        }

        if (cells.length === 0) {
            const text = document.body.innerText;
            const mults = [];
            const re = /(\d{1,4}(?:,\d{3})*\.?\d*)x/g; let m;
            while ((m = re.exec(text)) !== null) { const v = parseFloat(m[1].replace(/,/g,'')); if (v>0.1 && v<50000) mults.push(v); }
            const amts = [];
            const re2 = /\$(\d{1,3}(?:,\d{3})*(?:\.\d+)?)/g; let a;
            while ((a = re2.exec(text)) !== null) { const v = parseFloat(a[1].replace(/,/g,'')); if (v>=0) amts.push(v); }
            const cnt = Math.min(mults.length, 50);
            const base = curPrice > 0 ? Math.floor(curPrice) - (cnt/2)*bucket : 200;
            for (let i = 0; i < cnt; i++) {
                cells.push({ price: +(base + i*bucket).toFixed(1), multiplier: mults[i]||0, pool: amts[i+1]||0 });
            }
            const seen = new Set();
            cells = cells.filter(c => c.multiplier > 0.5 && !seen.has(c.price.toFixed(1)) ? (seen.add(c.price.toFixed(1)), true) : false);
        }

        if (cells.length < 3) { gacells.innerHTML = `<div class="note">⏳ 数据不足，请连接钱包</div>`; return; }
        renderCells(cells, curPrice);
        recommend(cells, budget);
    }

    function renderCells(allCells, curPrice) {
        // 按价格排序
        const sorted = [...allCells].sort((a,b) => a.price - b.price);
        
        // 找到最接近当前价格的格子索引
        let centerIdx = 0;
        let minDiff = Infinity;
        sorted.forEach((c, i) => {
            const diff = Math.abs(c.price - curPrice);
            if (diff < minDiff) { minDiff = diff; centerIdx = i; }
        });

        // 显示范围：当前格 ±5
        const start = Math.max(0, centerIdx - 5);
        const end = Math.min(sorted.length, centerIdx + 6);
        const visible = sorted.slice(start, end);
        
        // 隐藏的格子：上面和下面
        const above = sorted.slice(0, start); // 低于当前价的
        const below = sorted.slice(end);      // 高于当前价的

        let h = '';

        // 合并显示隐藏格子的资金
        if (above.length > 0) {
            const totalPool = above.reduce((s, c) => s + c.pool, 0);
            const avgMult = above.reduce((s, c) => s + c.multiplier, 0) / above.length;
            const hasMoney = above.some(c => c.pool > 0);
            if (hasMoney) {
                h += `<div class="mr">⬇ 下方${above.length}格: <s>$${totalPool.toFixed(2)}</s> | 均倍 ${avgMult.toFixed(1)}x</div>`;
            } else {
                h += `<div class="mr">⬇ 下方${above.length}格: 空</div>`;
            }
        }

        // 显示可见格子
        visible.forEach(c => {
            const isCur = Math.abs(c.price - curPrice) <= 0.3;
            const cls = isCur ? 'cur' : '';
            const tag = c.multiplier > 100 ? '🚀' : c.multiplier > 10 ? '⭐' : '';
            h += `<div class="r ${cls}">
                <span class="p">$${c.price.toFixed(1)}</span>
                <span class="m">${tag}${c.multiplier.toFixed(1)}x</span>
                <span class="a">$${c.pool.toFixed(2)}</span>
            </div>`;
        });

        if (below.length > 0) {
            const totalPool = below.reduce((s, c) => s + c.pool, 0);
            const avgMult = below.reduce((s, c) => s + c.multiplier, 0) / below.length;
            const hasMoney = below.some(c => c.pool > 0);
            if (hasMoney) {
                h += `<div class="mr">⬆ 上方${below.length}格: <s>$${totalPool.toFixed(2)}</s> | 均倍 ${avgMult.toFixed(1)}x</div>`;
            } else {
                h += `<div class="mr">⬆ 上方${below.length}格: 空</div>`;
            }
        }

        gacells.innerHTML = h;
    }

    function recommend(allCells, budget) {
        const sorted = allCells.filter(c => c.multiplier >= 1.5).sort((a,b) => b.multiplier - a.multiplier);
        const top3 = sorted.slice(0, 3);
        if (top3.length < 3) { garec.innerHTML = `<div class="note">⚠️ 高倍格子不足</div>`; return; }

        const w = top3.map(c => 1 / Math.max(c.pool, 0.99));
        const tw = w.reduce((a,b) => a+b, 0);
        const a = top3.map((c, i) => {
            const inv = (w[i]/tw) * budget;
            return { cell: c, invest: inv, share: inv/(c.pool+inv)*100, win: c.multiplier * inv };
        });

        let h = `<div style="margin-bottom:4px;padding:4px;background:#0f3460;border-radius:6px;text-align:center;font-size:11px;">
            🎯 ${top3.map(c => '$' + c.price.toFixed(1)).join(' · ')}
        </div>`;
        a.forEach(x => {
            const t = x.share > 40 ? '🔥' : x.share > 15 ? '✅' : '📊';
            h += `<div class="r hl"><span class="p">$${x.cell.price.toFixed(1)}</span><span class="rv">$${x.invest.toFixed(2)}</span><span style="color:#81c784;font-size:11px;">${t}</span></div>`;
        });
        const total = a.reduce((s,x) => s + x.invest, 0);
        const best = Math.max(...a.map(x => x.win));
        h += `<div style="margin-top:4px;padding:4px;background:#0f3460;border-radius:6px;font-size:11px;">
            <div>投入 <b>$${total.toFixed(2)}</b> → 预期 <b style="color:#ffd54f;">$${best.toFixed(2)}</b></div></div>`;
        garec.innerHTML = h;
        gawin.textContent = '$' + best.toFixed(2);
    }

    setTimeout(() => { P.style.display = 'block'; vis = true; load(); setInterval(() => { if (vis) load(); }, 3000); }, 3000);
})();
