// ==UserScript==
// @name         Grid Arena 策略助手 v4
// @namespace    http://tampermonkey.net/
// @version      4.0
// @description  拦截canvas绘制获取精准网格数据
// @author       爱马仕
// @match        https://app.gridarena.xyz/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    console.log('🎯 GA策略 v4 启动');

    // ====== 拦截 Canvas fillText ======
    var gridData = [];
    var canvasIntercept = false;

    var origFillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(text, x, y) {
        // 只捕获数字、x、$ 相关文本（格子数据）
        if (text.length > 0 && text.length < 20 && /[\d.x$]/.test(text)) {
            gridData.push({
                text: text,
                x: Math.round(x),
                y: Math.round(y)
            });
        }
        return origFillText.call(this, text, x, y);
    };

    // 每5秒采集一次canvas数据
    setInterval(function() {
        if (gridData.length > 10) {
            var snapshot = gridData.slice();
            gridData = [];
            processCanvasData(snapshot);
        }
    }, 5000);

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
    style.textContent += '#gap .db{font-size:10px;color:#555;padding:2px 0;text-align:center}';
    document.head.appendChild(style);

    // ====== 面板 ======
    var panel = document.createElement('div'); panel.id = 'gap';
    panel.innerHTML = 
        '<span class="close" id="ga-close">✕</span>' +
        '<h3>🎯 GA 策略 v4</h3>' +
        '<div class="s"><div class="st">💰 预算 (USDG)</div><input type="number" id="ga-budget" value="100" min="1"></div>' +
        '<div class="s"><div class="st">📊 网格 <span id="ga-status" style="float:right;font-size:10px;color:#888;"></span></div><div id="ga-cells"><div class="note">⏳ 采集canvas数据...</div></div></div>' +
        '<div class="s"><div class="st">🏆 推荐（3格）</div><div id="ga-rec"><div class="note">等待数据...</div></div></div>' +
        '<div class="bt"><div style="font-size:11px;color:#888;">📈 预期最高回报</div><div class="v" id="ga-win">$0</div></div>';
    document.body.appendChild(panel);

    var toggleBtn = document.createElement('button');
    toggleBtn.id = 'ga-toggle';
    toggleBtn.textContent = '🎯 GA';
    toggleBtn.style.cssText = 'position:fixed;top:80px;right:20px;z-index:999998;background:#e94560;color:#fff;border:0;border-radius:8px;padding:8px 16px;cursor:pointer;font-size:13px;font-weight:bold;display:none;box-shadow:0 2px 10px rgba(233,69,96,0.4)';
    document.body.appendChild(toggleBtn);

    var visible = true;
    var $ = function(id) { return document.getElementById(id); };
    $('ga-close').onclick = function() { panel.style.display = 'none'; toggleBtn.style.display = 'block'; visible = false; };
    toggleBtn.onclick = function() { panel.style.display = 'block'; toggleBtn.style.display = 'none'; visible = true; };
    $('ga-budget').addEventListener('input', function() { displayResults(lastCells, parseFloat($('ga-budget').value) || 100); });

    // ====== 处理Canvas数据 ======
    var lastCells = [];

    function processCanvasData(data) {
        console.log('🎨 canvas文本数:', data.length);

        // 分类：价格文本、乘数文本、金额文本
        // 价格: 像 "211.5" "212.0" "212.5"
        // 乘数: 像 "307x" "14.9x" "143x"
        // 金额: 像 "$0.00" "$7.99"
        var priceTexts = [];
        var multTexts = [];
        var amtTexts = [];
        var otherTexts = [];

        for (var i = 0; i < data.length; i++) {
            var t = data[i].text;
            if (/^\d{3}\.\d$/.test(t) || /^\d{3}$/.test(t)) {
                var v = parseFloat(t);
                if (v > 100 && v < 500) priceTexts.push(data[i]);
            } else if (/^[\d,]+\.?\d*x$/.test(t)) {
                var mv = parseFloat(t.replace(/[,x]/g, ''));
                if (mv > 0.1 && mv < 50000) multTexts.push(data[i]);
            } else if (/^\$[\d,]+\.?\d*$/.test(t)) {
                var av = parseFloat(t.replace(/[$,]/g, ''));
                if (av >= 0 && av < 100000) amtTexts.push(data[i]);
            } else {
                otherTexts.push(data[i]);
            }
        }

        // 按Y坐标分组（每行格子）
        // canvas的 Y坐标决定行，X坐标决定列
        var rows = groupByY(multTexts, 25);
        var priceRows = groupByY(priceTexts, 25);

        // 尝试匹配：价格轴在底部，乘数在上面
        // 用API获取当前价格
        fetch('https://api.gridarena.xyz/api/v1/ohlcv/chart?timeframe=5m&limit=1&asset=nvdabusdt')
        .then(function(r) { return r.json(); })
        .then(function(chart) {
            var curPrice = 0;
            if (chart && chart.success && chart.result && chart.result.candles) {
                curPrice = chart.result.candles[0].closePrice || 0;
            }
            $('ga-status').textContent = '$' + curPrice.toFixed(2);

            // 按Y排序所有乘数，匹配到价格轴
            var allMults = multTexts.slice().sort(function(a, b) { return a.y - b.y; });
            var allAmts = amtTexts.slice().sort(function(a, b) { return a.y - b.y; });
            
            // 获取价格水平
            var allPrices = priceTexts.slice().sort(function(a, b) { return a.x - b.x; });
            var priceValues = [];
            for (var i = 0; i < allPrices.length; i++) {
                priceValues.push(parseFloat(allPrices[i].text));
            }
            priceValues.sort(function(a,b) { return a-b; });

            // 如果canvas没有价格，用API价格推算
            if (priceValues.length === 0 && curPrice > 0) {
                // 生成一个价格范围
                var base = Math.floor(curPrice) - 5;
                for (var i = 0; i < 30; i++) {
                    priceValues.push(+(base + i * 0.5).toFixed(1));
                }
            } else if (priceValues.length === 0) {
                for (var i = 0; i < 30; i++) {
                    priceValues.push(+(200 + i * 0.5).toFixed(1));
                }
            }
            
            // 构建cells
            var cells = [];
            for (var i = 0; i < Math.min(allMults.length, 40); i++) {
                var priceIdx = Math.min(i, priceValues.length - 1);
                cells.push({
                    price: priceValues[priceIdx] || (200 + i * 0.5),
                    multiplier: parseFloat(allMults[i].text.replace(/x/, '')),
                    pool: allAmts[i] ? parseFloat(allAmts[i].text.replace('$', '')) : 0
                });
            }

            // 去重
            var seen = {};
            cells = cells.filter(function(c) {
                var k = c.price.toFixed(1);
                if (seen[k]) return false;
                seen[k] = true;
                return c.multiplier > 0.5;
            });

            // 按乘数排序（高到低）
            cells.sort(function(a, b) { return b.multiplier - a.multiplier; });

            console.log('📊 canvas解析 cells:', cells.length);
            lastCells = cells;
            displayResults(cells, parseFloat($('ga-budget').value) || 100);
        })
        .catch(function() {
            $('ga-cells').innerHTML = '<div class="note err">⚠️ API错误</div>';
        });
    }

    function groupByY(data, threshold) {
        var groups = [];
        var used = {};
        for (var i = 0; i < data.length; i++) {
            if (used[i]) continue;
            var group = [data[i]];
            used[i] = true;
            for (var j = i + 1; j < data.length; j++) {
                if (!used[j] && Math.abs(data[j].y - data[i].y) < threshold) {
                    group.push(data[j]);
                    used[j] = true;
                }
            }
            if (group.length > 0) groups.push(group);
        }
        return groups;
    }

    // ====== 显示 ======
    function displayResults(allCells, budget) {
        if (!allCells || allCells.length < 3) {
            $('ga-cells').innerHTML = '<div class="note">⏳ 数据不足 (' + (allCells ? allCells.length : 0) + ')，等待canvas渲染...</div>';
            return;
        }

        // 按价格排序
        var byPrice = allCells.slice().sort(function(a,b) { return a.price - b.price; });
        var curPrice = parseFloat(($('ga-status').textContent || '').replace('$','')) || 0;

        // 找到中间价
        var centerIdx = 0;
        var minDiff = 999999;
        for (var i = 0; i < byPrice.length; i++) {
            var d = Math.abs(byPrice[i].price - curPrice);
            if (d < minDiff) { minDiff = d; centerIdx = i; }
        }

        var start = Math.max(0, centerIdx - 5);
        var end = Math.min(byPrice.length, centerIdx + 6);
        var visible = byPrice.slice(start, end);
        var above = byPrice.slice(0, start);
        var below = byPrice.slice(end);

        var html = '';

        if (above.length > 0) {
            var tp = 0, tm = 0, hm = false;
            for (var i = 0; i < above.length; i++) { tp += above[i].pool; tm += above[i].multiplier; if (above[i].pool > 0) hm = true; }
            html += '<div class="mr">⬇ 下方' + above.length + '格' + (hm ? ': $' + tp.toFixed(2) + ' | 均倍 ' + (tm/above.length).toFixed(1) + 'x' : ': 空') + '</div>';
        }

        for (var i = 0; i < visible.length; i++) {
            var c = visible[i];
            var isCur = Math.abs(c.price - curPrice) < 0.5;
            var cls = isCur ? ' cur' : '';
            var tag = c.multiplier > 100 ? '🚀' : c.multiplier > 10 ? '⭐' : '';
            html += '<div class="r' + cls + '"><span class="p">$' + c.price.toFixed(1) + '</span><span class="m">' + tag + c.multiplier.toFixed(1) + 'x</span><span class="a">$' + c.pool.toFixed(2) + '</span></div>';
        }

        if (below.length > 0) {
            var tp = 0, tm = 0, hm = false;
            for (var i = 0; i < below.length; i++) { tp += below[i].pool; tm += below[i].multiplier; if (below[i].pool > 0) hm = true; }
            html += '<div class="mr">⬆ 上方' + below.length + '格' + (hm ? ': $' + tp.toFixed(2) + ' | 均倍 ' + (tm/below.length).toFixed(1) + 'x' : ': 空') + '</div>';
        }

        html += '<div class="db">canvas文本: ' + gridDataCollected + '条 | 解析: ' + allCells.length + '格</div>';
        $('ga-cells').innerHTML = html;

        // 推荐
        var sorted = allCells.filter(function(c) { return c.multiplier >= 1.5; }).sort(function(a,b) { return b.multiplier - a.multiplier; });
        var top3 = sorted.slice(0, 3);
        if (top3.length < 3) { $('ga-rec').innerHTML = '<div class="note">⚠️ 高倍格子不足</div>'; return; }

        var w = [];
        var tw = 0;
        for (var i = 0; i < top3.length; i++) {
            var we = 1 / Math.max(top3[i].pool, 0.99);
            w.push(we); tw += we;
        }

        var h2 = '<div style="margin-bottom:4px;padding:4px;background:#0f3460;border-radius:6px;text-align:center;font-size:11px;">🎯 ';
        for (var i = 0; i < top3.length; i++) {
            h2 += (i > 0 ? ' · ' : '') + '$' + top3[i].price.toFixed(1);
        }
        h2 += '</div>';

        var ti = 0, bw = 0;
        for (var i = 0; i < top3.length; i++) {
            var inv = (w[i]/tw) * budget;
            ti += inv;
            var win = top3[i].multiplier * inv;
            if (win > bw) bw = win;
            var share = inv / (top3[i].pool + inv) * 100;
            var tag = share > 40 ? '🔥' : share > 15 ? '✅' : '📊';
            h2 += '<div class="r hl"><span class="p">$' + top3[i].price.toFixed(1) + '</span><span class="rv">$' + inv.toFixed(2) + '</span><span style="color:#81c784;font-size:11px;">' + tag + '</span></div>';
        }
        h2 += '<div style="margin-top:4px;padding:4px;background:#0f3460;border-radius:6px;font-size:11px;"><div>投入 <b>$' + ti.toFixed(2) + '</b> → 预期 <b style="color:#ffd54f;">$' + bw.toFixed(2) + '</b></div></div>';
        $('ga-rec').innerHTML = h2;
        $('ga-win').textContent = '$' + bw.toFixed(2);
    }

    var gridDataCollected = 0;
    var debounceTimer = null;

    // ====== 覆盖 fillText 采集 ======
    var _fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(t, x, y) {
        // 采集格子数据
        if (t && t.length < 25 && /[\d.x$]/.test(t)) {
            gridData.push({ text: t, x: Math.round(x), y: Math.round(y) });
            gridDataCollected++;
        }
        return _fillText.call(this, t, x, y);
    };

    // 定期处理（节流）
    function flushCanvasData() {
        if (gridData.length > 5) {
            var snap = gridData.slice();
            gridData = [];
            processCanvasData(snap);
        }
    }

    setInterval(flushCanvasData, 3000);

    // ====== 启动 ======
    function start() {
        panel.style.display = 'block';
        visible = true;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }

    console.log('🎯 GA策略 v4 已加载 - 拦截canvas文本');
})();
