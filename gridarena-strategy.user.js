// ==UserScript==
// @name         Grid Arena 策略助手 v4.1
// @namespace    http://tampermonkey.net/
// @version      4.1
// @description  canvas双拦截(fill+stroke) + 页面文字双重保障
// @author       爱马仕
// @match        https://app.gridarena.xyz/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function() {
    'use strict';

    console.log('🎯 GA v4.1 启动');

    // ====== 在canvas创建前就拦截 ======
    var _gridData = [];
    var _dataReady = false;

    // 拦截 CanvasRenderingContext2D 的所有文本绘制方法
    var proto = CanvasRenderingContext2D.prototype;
    
    var _origFill = proto.fillText;
    proto.fillText = function(t, x, y) {
        if (t && typeof t === 'string' && t.length > 0 && t.length < 25) {
            _gridData.push({ text: t, x: Math.round(x), y: Math.round(y), method: 'fill' });
        }
        return _origFill.apply(this, arguments);
    };

    var _origStroke = proto.strokeText;
    proto.strokeText = function(t, x, y) {
        if (t && typeof t === 'string' && t.length > 0 && t.length < 25) {
            _gridData.push({ text: t, x: Math.round(x), y: Math.round(y), method: 'stroke' });
        }
        return _origStroke.apply(this, arguments);
    };

    console.log('🎯 canvas拦截已安装 (fill+stroke)');

    // ====== 面板 ======
    function buildPanel() {
        if (document.getElementById('gap')) return;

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
        style.textContent += '#gap input{width:100%;padding:5px 8px;background:#0f3460;border:1px solid #333;border-radius:6px;color:#fff;font-size:13px;box-sizing:border-box;margin-top:4px}';
        style.textContent += '#gap .cur{background:rgba(204,255,0,0.08);border-left:3px solid #ccff00;border-radius:3px}';
        style.textContent += '#gap .mr{color:#666;font-size:10px;text-align:center;padding:3px 0;border-bottom:1px dashed #222}';
        style.textContent += '#gap .note{font-size:11px;color:#888;text-align:center;padding:6px}';
        style.textContent += '#gap .err{color:#f87171}';
        style.textContent += '#gap .close{float:right;cursor:pointer;color:#666;font-size:18px;line-height:1}';
        style.textContent += '#gap .close:hover{color:#e94560}';
        document.head.appendChild(style);

        var panel = document.createElement('div'); panel.id = 'gap';
        panel.innerHTML = 
            '<span class="close" id="ga-close">✕</span>' +
            '<h3>🎯 GA 策略 v4.1</h3>' +
            '<div class="s"><div class="st">💰 预算 (USDG)</div><input type="number" id="ga-budget" value="100" min="1"></div>' +
            '<div class="s"><div class="st">📊 网格 <span id="ga-info" style="float:right;font-size:10px;color:#888;"></span></div><div id="ga-cells"><div class="note">⏳ 采集canvas数据...</div></div></div>' +
            '<div class="s"><div class="st">🏆 推荐（3格）</div><div id="ga-rec"><div class="note">等待数据...</div></div></div>' +
            '<div class="bt"><div style="font-size:11px;color:#888;">📈 预期最高回报</div><div class="v" id="ga-win">$0</div></div>';
        document.body.appendChild(panel);

        var tb = document.createElement('button');
        tb.id = 'ga-toggle';
        tb.textContent = '🎯';
        tb.style.cssText = 'position:fixed;top:80px;right:20px;z-index:999998;background:#e94560;color:#fff;border:0;border-radius:8px;padding:8px 16px;cursor:pointer;font-size:13px;font-weight:bold;display:none;box-shadow:0 2px 10px rgba(233,69,96,0.4)';
        document.body.appendChild(tb);

        var vis = true;
        document.getElementById('ga-close').onclick = function() { panel.style.display = 'none'; tb.style.display = 'block'; vis = false; };
        tb.onclick = function() { panel.style.display = 'block'; tb.style.display = 'none'; vis = true; };
        document.getElementById('ga-budget').addEventListener('input', function() { processData(); });
    }

    // ====== 双源数据解析 ======
    function processData() {
        var budget = parseFloat((document.getElementById('ga-budget') || {}).value) || 100;
        var info = document.getElementById('ga-info');
        var cellsEl = document.getElementById('ga-cells');
        var recEl = document.getElementById('ga-rec');
        var winEl = document.getElementById('ga-win');

        if (!cellsEl) return;

        var cells = [];

        // 源1: canvas拦截数据
        if (_gridData.length > 5) {
            var multItems = [];
            var amtItems = [];
            var priceItems = [];

            for (var i = 0; i < _gridData.length; i++) {
                var d = _gridData[i];
                var t = d.text;
                // 乘数: 像 "307x" "14.9x" 
                if (/^[\d,]+\.?\d*x$/.test(t) && parseFloat(t.replace(/[,x]/g,'')) > 0.5) {
                    multItems.push(d);
                }
                // 金额: "$0.00" "$7.99"
                else if (/^\$[\d,]+\.?\d*$/.test(t)) {
                    amtItems.push(d);
                }
                // 价格: "211.5" "212" 
                else if (/^\d{3}\.?\d$/.test(t) || /^\d{3}$/.test(t)) {
                    var v = parseFloat(t);
                    if (v > 100 && v < 500) priceItems.push(d);
                }
            }

            // 按Y坐标排序（从上到下）
            multItems.sort(function(a,b) { return a.y - b.y; });
            amtItems.sort(function(a,b) { return a.y - b.y; });
            priceItems.sort(function(a,b) { return a.x - b.x; });

            // 提取价格值
            var priceVals = [];
            for (var i = 0; i < priceItems.length; i++) {
                priceVals.push(parseFloat(priceItems[i].text));
            }
            priceVals.sort(function(a,b) { return a-b; });

            // 配对
            var count = Math.min(multItems.length, 40);
            for (var i = 0; i < count; i++) {
                var p = (priceVals[i] !== undefined) ? priceVals[i] : (200 + i * 0.5);
                cells.push({
                    price: p,
                    multiplier: parseFloat(multItems[i].text.replace(/[,x]/g,'')),
                    pool: amtItems[i] ? parseFloat(amtItems[i].text.replace('$','')) : 0
                });
            }
            if (info) info.textContent = 'canvas:' + _gridData.length + '条';
        }

        // 源2: 如果canvas数据不够，用页面文字
        if (cells.length < 5) {
            var text = document.body.innerText;
            var mults = [];
            var re = /(\d{1,4}(?:,\d{3})*\.?\d*)x/g;
            var m;
            while ((m = re.exec(text)) !== null) {
                var v = parseFloat(m[1].replace(/,/g,''));
                if (v > 0.1 && v < 50000) mults.push(v);
            }
            var amts = [];
            var re2 = /\$(\d{1,3}(?:,\d{3})*(?:\.\d+)?)/g;
            var a;
            while ((a = re2.exec(text)) !== null) {
                var v = parseFloat(a[1].replace(/,/g,''));
                if (v >= 0 && v < 100000) amts.push(v);
            }

            // 用API获取价格
            fetch('https://api.gridarena.xyz/api/v1/ohlcv/chart?timeframe=5m&limit=1&asset=nvdabusdt')
            .then(function(r) { return r.json(); })
            .then(function(ch) {
                var cp = 0;
                if (ch && ch.success && ch.result && ch.result.candles) cp = ch.result.candles[0].closePrice || 0;
                if (info) info.textContent = '$' + cp.toFixed(2) + ' 文字:' + mults.length + '条';

                var cnt = Math.min(mults.length, 40);
                var base = cp > 0 ? Math.floor(cp) - (cnt/2)*0.5 : 200;
                var cells2 = [];
                for (var i = 0; i < cnt; i++) {
                    cells2.push({ price: +(base + i*0.5).toFixed(1), multiplier: mults[i]||0, pool: amts[i+1]||0 });
                }
                // 去重
                var seen = {};
                cells2 = cells2.filter(function(c) {
                    if (c.multiplier <= 0.5) return false;
                    var k = c.price.toFixed(1);
                    if (seen[k]) return false; seen[k] = true; return true;
                });
                renderAll(cells2, budget, cellsEl, recEl, winEl);
            })
            .catch(function() {
                renderAll(cells, budget, cellsEl, recEl, winEl);
            });
            return;
        }

        // 去重
        var seen = {};
        cells = cells.filter(function(c) {
            var k = c.price.toFixed(1);
            if (seen[k]) return false; seen[k] = true;
            return c.multiplier > 0.5;
        });

        renderAll(cells, budget, cellsEl, recEl, winEl);
    }

    function renderAll(cells, budget, cellsEl, recEl, winEl) {
        if (cells.length < 3) {
            cellsEl.innerHTML = '<div class="note">⏳ 数据不足 (' + cells.length + ')，等canvas渲染...</div>';
            return;
        }

        // 按乘数排序显示
        var byMult = cells.slice().sort(function(a,b) { return b.multiplier - a.multiplier; });
        
        // 找当前价格
        fetch('https://api.gridarena.xyz/api/v1/ohlcv/chart?timeframe=5m&limit=1&asset=nvdabusdt')
        .then(function(r) { return r.json(); })
        .then(function(ch) {
            var cp = 0;
            if (ch && ch.success && ch.result && ch.result.candles) cp = ch.result.candles[0].closePrice || 0;
            
            var byPrice = cells.slice().sort(function(a,b) { return a.price - b.price; });
            var ci = 0, md = 999999;
            for (var i = 0; i < byPrice.length; i++) {
                var d = Math.abs(byPrice[i].price - cp);
                if (d < md) { md = d; ci = i; }
            }

            var start = Math.max(0, ci - 5);
            var end = Math.min(byPrice.length, ci + 6);
            var vis = byPrice.slice(start, end);
            var above = byPrice.slice(0, start);
            var below = byPrice.slice(end);

            var html = '';

            if (above.length > 0) {
                var tp = 0, hm = false;
                for (var i = 0; i < above.length; i++) { tp += above[i].pool; if (above[i].pool > 0) hm = true; }
                html += '<div class="mr">⬇ 下方' + above.length + '格' + (hm ? ': $' + tp.toFixed(2) : ': 空') + '</div>';
            }

            for (var i = 0; i < vis.length; i++) {
                var c = vis[i];
                var isCur = Math.abs(c.price - cp) < 0.5;
                var tag = c.multiplier > 100 ? '🚀' : c.multiplier > 10 ? '⭐' : '';
                html += '<div class="r' + (isCur ? ' cur' : '') + '"><span class="p">$' + c.price.toFixed(1) + '</span><span class="m">' + tag + c.multiplier.toFixed(1) + 'x</span><span class="a">$' + c.pool.toFixed(2) + '</span></div>';
            }

            if (below.length > 0) {
                var tp = 0, hm = false;
                for (var i = 0; i < below.length; i++) { tp += below[i].pool; if (below[i].pool > 0) hm = true; }
                html += '<div class="mr">⬆ 上方' + below.length + '格' + (hm ? ': $' + tp.toFixed(2) : ': 空') + '</div>';
            }

            cellsEl.innerHTML = html;

            // 推荐
            var sorted = cells.filter(function(c) { return c.multiplier >= 1.5; }).sort(function(a,b) { return b.multiplier - a.multiplier; });
            var top3 = sorted.slice(0, 3);
            if (top3.length < 3) { recEl.innerHTML = '<div class="note">⚠️ 高倍格子不足</div>'; return; }

            var ws = [], tw = 0;
            for (var i = 0; i < top3.length; i++) { var w = 1/Math.max(top3[i].pool,0.99); ws.push(w); tw += w; }

            var h2 = '<div style="margin-bottom:4px;padding:4px;background:#0f3460;border-radius:6px;text-align:center;font-size:11px;">🎯 ';
            for (var i = 0; i < top3.length; i++) h2 += (i>0?' · ':'') + '$' + top3[i].price.toFixed(1);
            h2 += '</div>';

            var ti = 0, bw = 0;
            for (var i = 0; i < top3.length; i++) {
                var inv = (ws[i]/tw)*budget; ti += inv;
                var wv = top3[i].multiplier * inv;
                if (wv > bw) bw = wv;
                var share = inv/(top3[i].pool+inv)*100;
                var tg = share>40?'🔥':share>15?'✅':'📊';
                h2 += '<div class="r hl"><span class="p">$' + top3[i].price.toFixed(1) + '</span><span class="rv">$' + inv.toFixed(2) + '</span><span style="color:#81c784;font-size:11px;">' + tg + '</span></div>';
            }
            h2 += '<div style="margin-top:4px;padding:4px;background:#0f3460;border-radius:6px;font-size:11px;"><div>投入 <b>$' + ti.toFixed(2) + '</b> → 预期 <b style="color:#ffd54f;">$' + bw.toFixed(2) + '</b></div></div>';
            recEl.innerHTML = h2;
            winEl.textContent = '$' + bw.toFixed(2);
        })
        .catch(function() {
            cellsEl.innerHTML = '<div class="note err">⚠️ 价格API失败</div>';
        });
    }

    // ====== 定时处理 ======
    setInterval(function() { processData(); }, 3000);

    // ====== 等页面加载完创建面板 ======
    function init() {
        buildPanel();
        processData();
        console.log('🎯 GA v4.1 面板已创建');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
