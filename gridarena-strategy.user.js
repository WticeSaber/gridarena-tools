// ==UserScript==
// @name         Grid Arena 策略助手
// @namespace    http://tampermonkey.net/
// @version      3.2
// @description  网格策略计算工具
// @author       爱马仕
// @match        https://app.gridarena.xyz/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    console.log('🎯 GA策略 脚本启动');

    // ====== 样式 ======
    var style = document.createElement('style');
    style.textContent = '#gap{position:fixed;top:80px;right:20px;width:340px;max-height:85vh;overflow-y:auto;background:#1a1a2e;border:2px solid #e94560;border-radius:12px;padding:16px;z-index:999999;font-family:system-ui,sans-serif;color:#fff;box-shadow:0 4px 20px rgba(233,69,96,0.3)}';
    style.textContent += '#gap h3{margin:0 0 12px;color:#e94560;font-size:15px;border-bottom:1px solid #333;padding-bottom:8px}';
    style.textContent += '#gap .s{margin-bottom:8px;padding:8px;background:#16213e;border-radius:8px}';
    style.textContent += '#gap .st{font-size:10px;color:#888;margin-bottom:4px;text-transform:uppercase}';
    style.textContent += '#gap .r{display:flex;justify-content:space-between;padding:3px 0;font-size:12px;border-bottom:1px solid #222}';
    style.textContent += '#gap .r .p{color:#4fc3f7;width:55px}#gap .r .m{color:#ffd54f;width:60px;text-align:center}#gap .r .a{color:#81c784;width:60px;text-align:right}';
    style.textContent += '#gap .hl{background:rgba(233,69,96,0.12);border-radius:4px}';
    style.textContent += '#gap .rv{color:#ffd54f;font-weight:bold;font-size:13px}';
    style.textContent += '#gap .bt{background:#0f3460;padding:10px;border-radius:8px;text-align:center;margin-top:6px}';
    style.textContent += '#gap .bt .v{font-size:20px;font-weight:bold;color:#4fc3f7}';
    style.textContent += '#gap .close{float:right;cursor:pointer;color:#666;font-size:18px;line-height:1}';
    style.textContent += '#gap .close:hover{color:#e94560}';
    style.textContent += '#gap input{width:100%;padding:5px 8px;background:#0f3460;border:1px solid #333;border-radius:6px;color:#fff;font-size:13px;box-sizing:border-box;margin-top:4px}';
    style.textContent += '#gap input:focus{outline:0;border-color:#e94560}';
    style.textContent += '#gap .note{font-size:11px;color:#888;text-align:center;padding:6px}';
    style.textContent += '#gap .err{color:#f87171}';
    style.textContent += '#gap .cur{background:rgba(204,255,0,0.08);border-left:3px solid #ccff00;border-radius:3px}';
    style.textContent += '#gap .mr{color:#666;font-size:10px;text-align:center;padding:3px 0;border-bottom:1px dashed #222}';
    document.head.appendChild(style);

    // ====== 创建面板 ======
    var panel = document.createElement('div'); panel.id = 'gap';
    panel.innerHTML = 
        '<span class="close" id="ga-close">✕</span>' +
        '<h3>🎯 GA 策略</h3>' +
        '<div class="s"><div class="st">💰 预算 (USDG)</div><input type="number" id="ga-budget" value="100" min="1"></div>' +
        '<div class="s"><div class="st">📊 网格 <span id="ga-status" style="float:right;font-size:10px;color:#888;"></span></div><div id="ga-cells"><div class="note">⏳ 加载中...</div></div></div>' +
        '<div class="s"><div class="st">🏆 推荐（3格）</div><div id="ga-rec"><div class="note">等待数据...</div></div></div>' +
        '<div class="bt"><div style="font-size:11px;color:#888;">📈 预期最高回报</div><div class="v" id="ga-win">$0</div></div>';
    document.body.appendChild(panel);

    var toggleBtn = document.createElement('button');
    toggleBtn.id = 'ga-toggle';
    toggleBtn.textContent = '🎯 GA';
    toggleBtn.style.cssText = 'position:fixed;top:80px;right:20px;z-index:999998;background:#e94560;color:#fff;border:0;border-radius:8px;padding:8px 16px;cursor:pointer;font-size:13px;font-weight:bold;display:none;box-shadow:0 2px 10px rgba(233,69,96,0.4)';
    document.body.appendChild(toggleBtn);

    // ====== 变量 ======
    var visible = true;
    var $ = function(id) { return document.getElementById(id); };

    // ====== 事件 ======
    $('ga-close').onclick = function() {
        panel.style.display = 'none';
        toggleBtn.style.display = 'block';
        visible = false;
    };
    toggleBtn.onclick = function() {
        panel.style.display = 'block';
        toggleBtn.style.display = 'none';
        visible = true;
        load();
    };
    $('ga-budget').addEventListener('input', load);

    // ====== API 调用 ======
    function fetchJSON(url) {
        return fetch(url).then(function(r) { return r.json(); }).catch(function() { return null; });
    }

    // ====== 主逻辑 ======
    function load() {
        var budget = parseFloat($('ga-budget').value) || 100;
        console.log('🔄 GA策略 刷新');

        // 同时请求三个API
        Promise.all([
            fetchJSON('https://api.gridarena.xyz/api/v1/grid/sync?asset=nvdabusdt'),
            fetchJSON('https://api.gridarena.xyz/api/v1/ohlcv/chart?timeframe=5m&limit=1&asset=nvdabusdt'),
            fetchJSON('https://api.gridarena.xyz/api/v1/grid/grid-history')
        ]).then(function(results) {
            var sync = results[0];
            var chart = results[1];
            var history = results[2];
            console.log('📡 sync:', sync ? 'OK' : 'FAIL', 'chart:', chart ? 'OK' : 'FAIL', 'history:', history ? (history.success ? 'OK' : 'AUTH') : 'FAIL');

            if (!sync || !sync.success) {
                $('ga-cells').innerHTML = '<div class="note err">❌ 无法连接API</div>';
                return;
            }

            var bucket = sync.result.bucketSize || 0.5;
            var curPrice = 0;
            if (chart && chart.success && chart.result && chart.result.candles && chart.result.candles.length > 0) {
                curPrice = chart.result.candles[0].closePrice || 0;
            }
            $('ga-status').textContent = '$' + curPrice.toFixed(2);

            // 解析格子数据
            var cells = [];

            // 先尝试从 history API 获取（已登录才有数据）
            if (history && history.success && history.result) {
                var arr = Array.isArray(history.result) ? history.result : (history.result.cells || history.result.rows || []);
                if (arr.length > 0) {
                    var mid = curPrice || 210;
                    var half = Math.floor(arr.length / 2);
                    for (var i = 0; i < arr.length; i++) {
                        var r = arr[i];
                        var price = parseFloat(r.price) || +(Math.round((mid + (i - half) * bucket) * 10) / 10);
                        var mult = parseFloat(r.multiplier || r.odds || r.mult || 0);
                        var pool = parseFloat(r.amount || r.pool || r.value || 0);
                        if (mult > 0.1) cells.push({ price: price, multiplier: mult, pool: pool });
                    }
                }
            }

            // 从页面文字解析（备选方案）
            if (cells.length === 0) {
                var text = document.body.innerText;
                var mults = [];
                var re = /(\d{1,4}(?:,\d{3})*\.?\d*)x/g;
                var m;
                while ((m = re.exec(text)) !== null) {
                    var v = parseFloat(m[1].replace(/,/g, ''));
                    if (v > 0.1 && v < 50000) mults.push(v);
                }
                var amounts = [];
                var re2 = /\$(\d{1,3}(?:,\d{3})*(?:\.\d+)?)/g;
                var a;
                while ((a = re2.exec(text)) !== null) {
                    var v = parseFloat(a[1].replace(/,/g, ''));
                    if (v >= 0 && v < 100000) amounts.push(v);
                }
                var cnt = Math.min(mults.length, 50);
                var base = curPrice > 0 ? Math.floor(curPrice) - (cnt/2) * bucket : 200;
                for (var i = 0; i < cnt; i++) {
                    cells.push({ price: +(base + i * bucket).toFixed(1), multiplier: mults[i] || 0, pool: amounts[i+1] || 0 });
                }
                // 去重
                var seen = {};
                cells = cells.filter(function(c) {
                    if (c.multiplier <= 0.5) return false;
                    var k = c.price.toFixed(1);
                    if (seen[k]) return false;
                    seen[k] = true;
                    return true;
                });
            }

            console.log('📊 cells:', cells.length);
            if (cells.length < 3) {
                $('ga-cells').innerHTML = '<div class="note">⏳ 数据不足 (' + cells.length + '个格子)，请先连接钱包</div>';
                return;
            }

            renderCells(cells, curPrice);
            recommend(cells, budget);
        }).catch(function(err) {
            console.error('❌ GA策略错误:', err);
            $('ga-cells').innerHTML = '<div class="note err">❌ 错误: ' + err.message + '</div>';
        });
    }

    // ====== 渲染网格 ======
    function renderCells(allCells, curPrice) {
        var sorted = allCells.slice().sort(function(a,b) { return a.price - b.price; });

        // 找到最接近当前价格的格子
        var centerIdx = 0;
        var minDiff = 999999;
        for (var i = 0; i < sorted.length; i++) {
            var diff = Math.abs(sorted[i].price - curPrice);
            if (diff < minDiff) { minDiff = diff; centerIdx = i; }
        }

        var start = Math.max(0, centerIdx - 5);
        var end = Math.min(sorted.length, centerIdx + 6);
        var visible = sorted.slice(start, end);
        var above = sorted.slice(0, start);
        var below = sorted.slice(end);

        var html = '';

        // 下方隐藏格子
        if (above.length > 0) {
            var totalPool = 0, totalMult = 0, hasMoney = false;
            for (var i = 0; i < above.length; i++) { totalPool += above[i].pool; totalMult += above[i].multiplier; if (above[i].pool > 0) hasMoney = true; }
            html += '<div class="mr">⬇ 下方' + above.length + '格' + (hasMoney ? ': $' + totalPool.toFixed(2) + ' | 均倍 ' + (totalMult/above.length).toFixed(1) + 'x' : ': 空') + '</div>';
        }

        // 可见格子
        for (var i = 0; i < visible.length; i++) {
            var c = visible[i];
            var isCur = Math.abs(c.price - curPrice) <= 0.3 || (i === Math.floor(visible.length/2));
            var cls = isCur ? ' cur' : '';
            var tag = c.multiplier > 100 ? '🚀' : c.multiplier > 10 ? '⭐' : '';
            html += '<div class="r' + cls + '"><span class="p">$' + c.price.toFixed(1) + '</span><span class="m">' + tag + c.multiplier.toFixed(1) + 'x</span><span class="a">$' + c.pool.toFixed(2) + '</span></div>';
        }

        // 上方隐藏格子
        if (below.length > 0) {
            var totalPool = 0, totalMult = 0, hasMoney = false;
            for (var i = 0; i < below.length; i++) { totalPool += below[i].pool; totalMult += below[i].multiplier; if (below[i].pool > 0) hasMoney = true; }
            html += '<div class="mr">⬆ 上方' + below.length + '格' + (hasMoney ? ': $' + totalPool.toFixed(2) + ' | 均倍 ' + (totalMult/below.length).toFixed(1) + 'x' : ': 空') + '</div>';
        }

        $('ga-cells').innerHTML = html;
    }

    // ====== 推荐策略 ======
    function recommend(allCells, budget) {
        var sorted = allCells.filter(function(c) { return c.multiplier >= 1.5; }).sort(function(a,b) { return b.multiplier - a.multiplier; });
        var top3 = sorted.slice(0, 3);
        if (top3.length < 3) {
            $('ga-rec').innerHTML = '<div class="note">⚠️ 高倍格子不足</div>';
            return;
        }

        var weights = [];
        var totalW = 0;
        for (var i = 0; i < top3.length; i++) {
            var w = 1 / Math.max(top3[i].pool, 0.99);
            weights.push(w);
            totalW += w;
        }

        var html2 = '<div style="margin-bottom:4px;padding:4px;background:#0f3460;border-radius:6px;text-align:center;font-size:11px;">🎯 ';
        var allocs = [];
        for (var i = 0; i < top3.length; i++) {
            var inv = (weights[i] / totalW) * budget;
            allocs.push({ cell: top3[i], invest: inv, win: top3[i].multiplier * inv });
            html2 += (i > 0 ? ' · ' : '') + '$' + top3[i].price.toFixed(1);
        }
        html2 += '</div>';

        var totalInvest = 0;
        var bestWin = 0;
        for (var i = 0; i < allocs.length; i++) {
            var a = allocs[i];
            totalInvest += a.invest;
            if (a.win > bestWin) bestWin = a.win;
            var share = a.invest / (a.cell.pool + a.invest) * 100;
            var tag = share > 40 ? '🔥' : share > 15 ? '✅' : '📊';
            html2 += '<div class="r hl"><span class="p">$' + a.cell.price.toFixed(1) + '</span><span class="rv">$' + a.invest.toFixed(2) + '</span><span style="color:#81c784;font-size:11px;">' + tag + '</span></div>';
        }

        html2 += '<div style="margin-top:4px;padding:4px;background:#0f3460;border-radius:6px;font-size:11px;"><div>投入 <b>$' + totalInvest.toFixed(2) + '</b> → 预期 <b style="color:#ffd54f;">$' + bestWin.toFixed(2) + '</b></div></div>';
        $('ga-rec').innerHTML = html2;
        $('ga-win').textContent = '$' + bestWin.toFixed(2);
    }

    // ====== 启动 ======
    function start() {
        console.log('🎯 GA策略 面板已创建');
        panel.style.display = 'block';
        visible = true;
        load();
        setInterval(function() {
            if (visible) load();
        }, 3000);
    }

    // 等页面加载完再启动
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
