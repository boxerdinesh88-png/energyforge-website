// Justified text without rivers: long words may break at the line end, and letter spacing is tuned by
// fractions of a pixel per paragraph. A paragraph that would still show wide gaps keeps its left alignment.
(function () {
    var MAX_GAP = 0.6; // widest space allowed between two words, in em (a normal space is about 0.27)
    var STEPS = [0, .1, -.1, .2, -.2, .3, -.3, .4, -.4];
    var SKIP = '.ef-kicker,.ef-eyebrow,.ef-crumbs,.ef-addr,.ef-copy,.ef-tag,form *';
    // "|" marks where a word may break; a stem also covers its endings (engi|neer -> engineering)
    var STEMS = ('acces|so|ries account|able acqui|si|tion admin|is|tra|tor align|ment appli|ca| approv| arti|cles assem|bly assis|tance asso|ci|ated ' +
        'assur|ance attri|bu|tion author|ity auto|mat|i|cally avail|abil|ity avail|able brown|field busi|ness cal|cu|la| cal|i|bra| can|di|dates capa|bil|i|ties ' +
        'capa|bil|ity capac|ity cer|tif|i|cate cer|ti|fi|ca| check|list clar|i|fi|ca| col|lec|tion com|bined com|mer|cial com|mis|sion|ing com|part|ment com|ple|tion ' +
        'com|po|nent con|cerned con|di|tion con|fig|u|ra| con|fig|ure con|nec|tion con|sid|er|a| con|struct|abil|ity con|tin|u|ous con|trac|tor con|tract con|trolled ' +
        'con|trols con|ver|sion coor|di|na| cor|ro|sion coun|tries cre|den|tials cus|tomer dash|board data|base data|sheet def|i|ni|tion deliv|er|ables deliv|er ' +
        'devel|op|ment dimen|sional docu|men|ta| docu|ment down|load draw|ings elec|tronic encryp|tion end|point engi|neer| enve|lope envi|ron|men|tal ' +
        'equip|ment erec|tion ether|net exe|cu|tion exe|cuted expe|dit|ing expe|ri|ence fab|ri|ca| facil|i|ties fea|tures feed|back fit|tings flush|ing func|tional ' +
        'gath|er|ing grind|ers han|dling haz|ard|ous her|i|tage hydrau|lic hydro|static iden|ti|fi|ca| improve|ment includ|ing incor|po|ra| indus|trial indus|tries ' +
        'indus|try infor|ma| inspec|tion inspect|ed instal|la| instru|men|ta| instru|ment inte|gra| integ|rity inter|ac|tive inter|con|nect|ing inter|face inter|ven|tion ' +
        'inven|tory iso|la| launch|er life|cycle loca|tion logis|tics mag|netic main|tain|abil|ity main|tain|able main|te|nance man|age|ment man|i|fold man|power ' +
        'manu|fac|tur manu|fac|ture mate|rial mea|sure|ment mechan|i|cal metal|lurgy mobi|li|sa| mobi|lised mon|i|tor multi|dis|ci|pline oil|field oper|at|ing ' +
        'oper|a| organ|i|sa| pack|age param|e|ter par|ti|cle part|ner pen|e|trant per|for|mance per|mis|sion per|son|nel plan|ning plat|form pneu|matic posi|tion ' +
        'prac|ti|cal prac|tice preser|va| pres|sure pre|ven|tion proce|dure pro|cure|ment pro|duc|tion prod|uct prog|ress proj|ect pro|moter prop|er|ties pro|tec|tion ' +
        'pur|chase qual|i|fi|ca| radio|graphic read|ings recruit|ment reduc|tion ref|er|ence refur|bish|ment reg|is|tered rein|state|ment rel|e|vant report|ing ' +
        'require|ment reset|table respon|sive reten|tion sched|ule screen|shots selec|tion sep|a|ra| serv|ices short|listed simul|ta|ne|ous soft|ware solu|tion ' +
        'spe|cial|ist spec|i|fi|ca| spec|i|fied state|ment strad|dle struc|tur| struc|ture suit|able super|vi|sor sup|plied sup|port tech|ni|cal tech|ni|cian ' +
        'tech|nol|o|gies tech|nol|ogy tem|per|a|ture togeth|er trace|abil|ity trans|fer trans|par|ent trans|port ultra|sonic up|stream ver|i|fi|ca| well|head work|shop').split(' ')
        .map(function (s) { return [s.replace(/\|/g, '').toLowerCase(), s.split('|').map(function (x) { return x.length; })]; })
        .sort(function (a, b) { return b[0].length - a[0].length; });

    function soften(word) {
        var low = word.toLowerCase();
        for (var i = 0; i < STEMS.length; i++) {
            if (low.indexOf(STEMS[i][0]) !== 0) continue;
            var out = '', at = 0;
            STEMS[i][1].forEach(function (n, k) { if (k && at > 1 && word.length - at > 2) out += '\u00AD'; out += word.substr(at, n); at += n; });
            return out + word.slice(at);
        }
        return word;
    }
    function textNodes(el) {
        var list = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
        while ((n = w.nextNode())) list.push(n);
        return list;
    }
    function widestGap(el, nodes) {
        var r = document.createRange(), prev = null, gap = 0;
        nodes.forEach(function (n) {
            var re = /[^\s]+/g, m;
            while ((m = re.exec(n.data))) {
                r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
                var b = r.getClientRects(), first = b[0];
                if (!first) continue;
                if (prev && Math.abs(first.top - prev.top) < 4) gap = Math.max(gap, first.left - prev.right);
                prev = b[b.length - 1];
            }
        });
        return gap;
    }
    var items = [].filter.call(document.querySelectorAll('main p, main li, .ef-foot p'), function (el) {
        return !el.matches(SKIP) && !el.querySelector('.btn-o,.btn-g,p,li,br,input') && /^(left|start)$/.test(getComputedStyle(el).textAlign);
    }).map(function (el) {
        var nodes = textNodes(el);
        nodes.forEach(function (n) { n.data = n.data.replace(/[A-Za-z]{7,}/g, soften); });
        return { el: el, nodes: nodes };
    });
    function fit() {
        items.forEach(function (it) {
            var s = it.el.style, limit = parseFloat(getComputedStyle(it.el).fontSize) * MAX_GAP, best = Infinity, pick = 0;
            var breaks = 'none';
            s.textAlign = 'justify';
            // whole words first; break them only where whole words leave wide gaps
            ['none', 'manual'].forEach(function (mode) {
                for (var i = 0; i < STEPS.length && best > limit * .75; i++) {
                    s.hyphens = mode; s.letterSpacing = STEPS[i] + 'px';
                    var g = widestGap(it.el, it.nodes);
                    if (g < best) { best = g; pick = STEPS[i]; breaks = mode; }
                }
            });
            var ok = best <= limit;
            s.textAlign = ok ? 'justify' : '';
            s.hyphens = ok ? breaks : 'none';
            s.letterSpacing = ok && pick ? pick + 'px' : '';
        });
    }
    var width = 0, timer;
    function refit() { if (innerWidth !== width) { width = innerWidth; fit(); } }
    refit();
    addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(refit, 150); });
})();
