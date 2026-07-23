// ==UserScript==
// @name         Grid Arena 策略助手
// @namespace    http://tampermonkey.net/
// @version      5.0
// @description  页面文字+API双源解析，简单可靠
// @author       爱马仕
// @match        https://app.gridarena.xyz/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // ====== 面板 ======
    var style = document.createElement('style');
    style.textContent = '#gap{position:fixed;top:80px;right:20px;width:340px;max-height:85vh;overflow-y:auto;background:#1a1a2e;border:2px solid #e94560;border-radius:12px;padding:16px;z-index:999999;font-family:system-ui,sans-serif;color:#fff;box-shadow:0 4px 20px rgba(233,69,96,0.3)}';
    style.textContent += '#gap h3{margin:0 0 12px;color:#e94560;font-size:15px;border-bottom:1px solid #333;padding-bottom:8px}';
    style.textContent += '#gap .s{margin-bottom:8px;padding:8px;background:#16213e;border-radius:8px}';
    style.textContent += '#gap .st{font-size:10px;color:#888;margin-bottom:4px}';
    style.textContent += '#gap .r{display:flex;justify-content:space-between;padding:3px 0;font-size:12px;border-bottom:1px solid #222}';
    style.textContent += '#gap .r .p{color:#4fc3f7;width:55px}#gap .r .m{color:#ffd54f;width:55px;text-align:center}#gap .r .a{color:#81c784;width:60px;text-align:right}';
    style.textContent += '#gap .hl{background:rgba(233,69,96,0.12);border-radius:4px}';
    style.textContent += '#gap .rv{color:#ffd54f;font-weight:bold;font-size:13px}';
    style.textContent += '#gap .bt{background:#0f3460;padding:10px;border-radius:8px;text-align:center;margin-top:6px}';
    style.textContent += '#gap .bt .v{font-size:20px;font-weight:bold;color:#4fc3f7}';
    style.textContent += '#gap input{width:100%;padding:5px 8px;background:#0f3460;border:1px solid #333;border-radius:6px;color:#fff;font-size:13px;box-sizing:border-box;margin-top:4px}';
    style.textContent += '#gap .cur{border-left:3px solid #ccff00}';
    style.textContent += '#gap .mr{color:#666;font-size:10px;text-align:center;padding:3px 0;border-bottom:1px dashed #222}';
    style.textContent += '#gap .note{font-size:11px;color:#888;text-align:center;padding:6px}';
    style.textContent += '#gap .err{color:#f87171}';
    style.textContent += '#gap .close{float:right;cursor:pointer;color:#666;font-size:18px;line-height:1}';
    style.textContent += '#gap .close:hover{color:#e94560}';
    document.head.appendChild(style);

    var P = document.createElement('div'); P.id = 'gap';
    P.innerHTML = 
        '<span class="close" id="gc">✕</span>' +
        '<h3>🎯 GA 策略</h3>' +
        '<div class="s"><div class="st">💰 预算</div><input type="number" id="gb" value="100" min="1"></div>' +
        '<div class="s"><div class="st">📊 网格 <span id="gi" style="float:right;font-size:10px;color:#888;"></span></div><div id="gcells"><div class="note">等待页面加载...</div></div></div>' +
        '<div class="s"><div class="st">🏆 推荐</div><div id="grec"><div class="note">...</div></div></div>' +
        '<div class="bt"><div style="font-size:11px;color:#888;">📈 预期最高回报</div><div class="v" id="gw">$0</div></div>';
    document.body.appendChild(P);

    var TB = document.createElement('button'); TB.id = 'gtb';
    TB.textContent = '🎯';
    TB.style.cssText = 'position:fixed;top:80px;right:20px;z-index:999998;background:#e94560;color:#fff;border:0;border-radius:8px;padding:8px 16px;cursor:pointer;font-size:13px;font-weight:bold;display:none;box-shadow:0 2px 10px rgba(233,69,96,0.4)';
    document.body.appendChild(TB);

    var vis = true;
    gc.onclick = function(){ P.style.display='none'; TB.style.display='block'; vis=false; };
    TB.onclick = function(){ P.style.display='block'; TB.style.display='none'; vis=true; };
    gb.addEventListener('input', run);

    function $(id){ return document.getElementById(id); }

    // ====== 核心：解析页面文字 ======
    function parsePage() {
        var text = document.body.innerText;
        
        // 提取所有乘数: "307x" "14.9x" "1,815x"
        var mults = [];
        var re = /(\d[\d,]*\.?\d*)x/g;
        var m;
        while ((m = re.exec(text)) !== null) {
            var v = parseFloat(m[1].replace(/,/g,''));
            if (v > 0.3 && v < 50000) mults.push(v);
        }

        // 提取所有金额: "$0.00" "$7.99" "$1,577"
        var amts = [];
        var re2 = /\$(\d[\d,]*\.?\d*)/g;
        var a;
        while ((a = re2.exec(text)) !== null) {
            var v = parseFloat(a[1].replace(/,/g,''));
            if (v >= 0 && v < 100000) amts.push(v);
        }

        // 提取价格轴: "209.4" "210" "211.5"
        var prices = [];
        var re3 = /\b(\d{3}\.?\d?)\b/g;
        var p;
        while ((p = re3.exec(text)) !== null) {
            var v = parseFloat(p[1]);
            if (v > 100 && v < 500 && !text.match(new RegExp('\\$' + v))) {
                prices.push(v);
            }
        }
        // 去重排序
        var seen = {}; 
        prices = prices.filter(function(x) { 
            var k = x.toFixed(1);
            if (seen[k]) return false; 
            seen[k] = true; 
            return x >= 200 && x <= 220;
        }).sort(function(a,b){return a-b;});

        console.log('📊 页面解析:', mults.length+'乘数', amts.length+'金额', prices.length+'价格');

        return {
            mults: mults,
            amts: amts,
            prices: prices,
            raw: text
        };
    }

    // ====== 运行 ======
    var lastCells = [];

    function run() {
        var budget = parseFloat(gb.value) || 100;
        var parsed = parsePage();
        var cells = [];
        
        // 用乘数数量判断是否数据足够
        if (parsed.mults.length > 5) {
            // 如果有价格轴，用实际价格
            if (parsed.prices.length > 5) {
                var cnt = Math.min(parsed.mults.length, parsed.prices.length, 40);
                for (var i = 0; i < cnt; i++) {
                    cells.push({
                        price: parsed.prices[i] || (200 + i*0.5),
                        multiplier: parsed.mults[i] || 0,
                        pool: parsed.amts[i+1] || 0
                    });
                }
            } else {
                // 没价格轴，用API获取当前价推算
                fetch('https://api.gridarena.xyz/api/v1/ohlcv/chart?timeframe=5m&limit=1&asset=nvdabusdt')
                .then(function(r){return r.json()})
                .then(function(ch){
                    var cp = 0;
                    if(ch&&ch.success&&ch.result&&ch.result.candles) cp=ch.result.candles[0].closePrice||0;
                    gi.textContent = '$'+cp.toFixed(2);
                    
                    var cnt = Math.min(parsed.mults.length, 40);
                    var base = cp>0 ? Math.floor(cp)-10 : 200;
                    for(var i=0;i<cnt;i++){
                        cells.push({price:+(base+i*0.5).toFixed(1), multiplier:parsed.mults[i]||0, pool:parsed.amts[i+1]||0});
                    }
                    // 去重
                    var s={};
                    cells=cells.filter(function(c){var k=c.price.toFixed(1);if(s[k])return false;s[k]=true;return c.multiplier>0.5;});
                    lastCells = cells;
                    render(cells, cp, budget);
                });
                return;
            }
        }

        // 去重
        var s={};
        cells=cells.filter(function(c){var k=c.price.toFixed(1);if(s[k])return false;s[k]=true;return c.multiplier>0.5;});
        lastCells = cells;

        // 获取价格显示
        fetch('https://api.gridarena.xyz/api/v1/ohlcv/chart?timeframe=5m&limit=1&asset=nvdabusdt')
        .then(function(r){return r.json()})
        .then(function(ch){
            var cp = 0;
            if(ch&&ch.success&&ch.result&&ch.result.candles) cp=ch.result.candles[0].closePrice||0;
            gi.textContent = '$'+cp.toFixed(2);
            render(cells, cp, budget);
        }).catch(function(){
            render(cells, 0, budget);
        });
    }

    function render(cells, curPrice, budget) {
        if (cells.length < 3) {
            gcells.innerHTML = '<div class="note">⏳ 数据不足('+cells.length+'格)，等待网格加载...</div>'+
                '<div class="note" style="color:#555;font-size:10px;">需要等Grid Arena的网格完全渲染</div>';
            return;
        }

        // 按价格排序
        var byPrice = cells.slice().sort(function(a,b){return a.price-b.price;});

        // 找当前价位置
        var ci=0, md=999;
        for(var i=0;i<byPrice.length;i++){var d=Math.abs(byPrice[i].price-curPrice);if(d<md){md=d;ci=i;}}

        var start=Math.max(0,ci-5), end=Math.min(byPrice.length,ci+6);
        var vis=byPrice.slice(start,end), above=byPrice.slice(0,start), below=byPrice.slice(end);

        var html='';

        if(above.length>0){
            var tp=0,hm=false; for(var i=0;i<above.length;i++){tp+=above[i].pool;if(above[i].pool>0)hm=true;}
            html+='<div class="mr">⬇ 下'+above.length+'格'+(hm?': $'+tp.toFixed(2):': 空')+'</div>';
        }

        for(var i=0;i<vis.length;i++){
            var c=vis[i];
            var isCur=Math.abs(c.price-curPrice)<0.5;
            var tag=c.multiplier>100?'🚀':c.multiplier>10?'⭐':'';
            html+='<div class="r'+(isCur?' cur':'')+'"><span class="p">$'+c.price.toFixed(1)+'</span><span class="m">'+tag+c.multiplier.toFixed(1)+'x</span><span class="a">$'+c.pool.toFixed(2)+'</span></div>';
        }

        if(below.length>0){
            var tp=0,hm=false; for(var i=0;i<below.length;i++){tp+=below[i].pool;if(below[i].pool>0)hm=true;}
            html+='<div class="mr">⬆ 上'+below.length+'格'+(hm?': $'+tp.toFixed(2):': 空')+'</div>';
        }

        gcells.innerHTML = html;

        // 推荐
        var sorted=cells.filter(function(c){return c.multiplier>=1.5;}).sort(function(a,b){return b.multiplier-a.multiplier;});
        var top3=sorted.slice(0,3);
        if(top3.length<3){grec.innerHTML='<div class="note">⚠️ 高倍格子不足</div>'; return;}

        var ws=[],tw=0;
        for(var i=0;i<top3.length;i++){var w=1/Math.max(top3[i].pool,0.99);ws.push(w);tw+=w;}

        var h2='<div style="margin-bottom:4px;padding:4px;background:#0f3460;border-radius:6px;text-align:center;font-size:11px;">🎯 ';
        for(var i=0;i<top3.length;i++) h2+=(i>0?' · ':'')+'$'+top3[i].price.toFixed(1);
        h2+='</div>';

        var ti=0,bw=0;
        for(var i=0;i<top3.length;i++){
            var inv=(ws[i]/tw)*budget; ti+=inv;
            var wv=top3[i].multiplier*inv; if(wv>bw) bw=wv;
            var share=inv/(top3[i].pool+inv)*100;
            var tg=share>40?'🔥':share>15?'✅':'📊';
            h2+='<div class="r hl"><span class="p">$'+top3[i].price.toFixed(1)+'</span><span class="rv">$'+inv.toFixed(2)+'</span><span style="color:#81c784;font-size:11px;">'+tg+'</span></div>';
        }
        h2+='<div style="margin-top:4px;padding:4px;background:#0f3460;border-radius:6px;font-size:11px;"><div>投入 <b>$'+ti.toFixed(2)+'</b> → 预期 <b style="color:#ffd54f;">$'+bw.toFixed(2)+'</b></div></div>';
        grec.innerHTML = h2;
        gw.textContent = '$'+bw.toFixed(2);
    }

    // ====== 启动 ======
    function start(){
        P.style.display='block'; vis=true;
        run();
        setInterval(function(){if(vis)run();}, 3000);
    }

    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start);
    else start();
})();
