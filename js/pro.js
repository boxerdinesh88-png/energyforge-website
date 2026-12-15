/* Sticky-header shadow + scroll-reveal animations (styles in css/ef.css). */
(function () {
    "use strict";

    var header = document.querySelector("header");
    if (header) {
        var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 10); };
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
    }

    // Back-to-top button: the ring around the rig fills as the page is read.
    var topBtn = document.querySelector(".cd-top");
    if (topBtn) {
        var fill = function () {
            var max = document.documentElement.scrollHeight - window.innerHeight;
            topBtn.style.setProperty("--p", max > 0 ? Math.min(100, window.scrollY / max * 100) : 0);
        };
        window.addEventListener("scroll", fill, { passive: true });
        window.addEventListener("resize", fill);
        fill();
    }

    // Highlight the menu item for the current page (the HTML hardcodes Home on every page).
    var page = location.pathname.split("/").pop() || "index.html";
    var menu = document.querySelector("ul.main-menu");
    if (menu) {
        var link = menu.querySelector('a[href="' + page + '"]');
        if (link) {
            Array.prototype.forEach.call(menu.querySelectorAll("li.active"), function (li) { li.classList.remove("active"); });
            // a service page lights up its parent "Services" item
            (link.closest("ul.main-menu > li") || link.parentElement).classList.add("active");
        }
    }

    // Clients marquee: copy the logo set until the row is always full, then slide by exactly
    // one set width, so a logo leaving one edge is already coming back in on the other.
    Array.prototype.forEach.call(document.querySelectorAll(".client-track"), function (track) {
        var originals = Array.prototype.slice.call(track.children);
        var setWidth = track.scrollWidth;
        if (!setWidth) return;
        var needed = Math.max(screen.width, track.parentElement.offsetWidth) + setWidth;
        while (track.scrollWidth < needed) {
            originals.forEach(function (logo) {
                var copy = logo.cloneNode(true);
                copy.setAttribute("aria-hidden", "true");
                copy.querySelector("img").alt = "";
                track.appendChild(copy);
            });
        }
        track.style.setProperty("--set", setWidth + "px");
        track.style.animationDuration = setWidth / 45 + "s"; // ~45px per second
    });

    // Home figures: count up once when the panel scrolls into view.
    var counters = document.querySelectorAll("[data-count]");
    var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (counters.length && "IntersectionObserver" in window && !calm) {
        var runCount = function (el) {
            var end = +el.getAttribute("data-count"), plain = el.hasAttribute("data-plain");
            var start = plain ? end - 13 : 0, t0 = null;
            var fmt = function (n) { return plain ? String(n) : n.toLocaleString("en-US"); };
            var step = function (t) {
                if (!t0) t0 = t;
                var p = Math.min((t - t0) / 1600, 1), eased = 1 - Math.pow(1 - p, 3);
                el.textContent = fmt(Math.round(start + (end - start) * eased));
                if (p < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        };
        var co = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) { if (e.isIntersecting) { runCount(e.target); co.unobserve(e.target); } });
        }, { threshold: 0.6 });
        Array.prototype.forEach.call(counters, function (el) { co.observe(el); });
    }

    // Careers form: show the chosen CV's name in the upload box.
    Array.prototype.forEach.call(document.querySelectorAll(".file-drop input[type=file]"), function (input) {
        var box = input.parentElement, label = box.querySelector(".file-name"), empty = label.textContent;
        input.addEventListener("change", function () {
            var f = input.files && input.files[0];
            label.textContent = f ? f.name + " (" + Math.max(1, Math.round(f.size / 1024)) + " KB)" : empty;
            box.classList.toggle("has-file", !!f);
        });
    });

    // Home page: latest 3 blog posts. Without PHP (e.g. GitHub Pages) or posts, the section stays hidden.
    var homeBlog = document.querySelector(".home-blog");
    if (homeBlog && window.fetch) {
        fetch("php/latest-posts.php", { headers: { Accept: "application/json" } })
            .then(function (r) { return r.ok ? r.json() : []; })
            .then(function (posts) {
                if (!Array.isArray(posts) || !posts.length) return;
                var grid = homeBlog.querySelector(".blog-grid");
                var el = function (tag, cls, text) {
                    var n = document.createElement(tag);
                    if (cls) n.className = cls;
                    if (text) n.textContent = text; // text only: never inject HTML from data
                    return n;
                };
                posts.forEach(function (p) {
                    // same markup as the cards in blog.php
                    var card = el("article", "blog-card");
                    var media = el("a", "blog-media");
                    media.href = p.url;
                    media.tabIndex = -1;
                    media.setAttribute("aria-hidden", "true");
                    var img = el("img");
                    img.alt = "";
                    img.loading = "lazy";
                    if (p.image) { img.src = p.image; media.appendChild(img); }
                    else { img.src = "images/logo.png"; var ph = el("span", "blog-media-empty"); ph.appendChild(img); media.appendChild(ph); }
                    var date = el("span", "blog-date", p.month);
                    date.insertBefore(el("strong", "", p.day), date.firstChild);
                    media.appendChild(date);
                    var text = el("div", "blog-text");
                    var meta = el("div", "blog-meta"), by = el("span", "", " EnergyForge"), read = el("span", "", " " + p.read);
                    by.insertBefore(el("i", "fa fa-user"), by.firstChild);
                    read.insertBefore(el("i", "fa fa-clock-o"), read.firstChild);
                    meta.appendChild(by);
                    meta.appendChild(read);
                    var h3 = el("h3"), link = el("a", "", p.title);
                    link.href = p.url;
                    h3.appendChild(link);
                    text.appendChild(meta);
                    text.appendChild(h3);
                    if (p.excerpt) text.appendChild(el("p", "", p.excerpt));
                    var more = el("span", "blog-more", "Read article ");
                    more.appendChild(el("i", "fa fa-long-arrow-right"));
                    text.appendChild(more);
                    card.appendChild(media);
                    card.appendChild(text);
                    grid.appendChild(card);
                });
                homeBlog.hidden = false;
            })
            .catch(function () { /* no PHP here: keep the section hidden */ });
    }

    // Blog post: "copy link" share button.
    Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), function (btn) {
        btn.addEventListener("click", function () {
            var done = function () {
                btn.classList.add("is-copied");
                btn.title = "Link copied";
                setTimeout(function () { btn.classList.remove("is-copied"); btn.title = "Copy link"; }, 2000);
            };
            if (navigator.clipboard) navigator.clipboard.writeText(btn.getAttribute("data-copy")).then(done);
            else window.prompt("Copy this link:", btn.getAttribute("data-copy"));
        });
    });

    // Thank-you page: greet the visitor by first name (kept by js/contact.js for this tab only, then forgotten).
    var thanksName = document.querySelector("[data-thanks-name]");
    if (thanksName) {
        try {
            var first = sessionStorage.getItem("tw_contact_name");
            if (first) thanksName.textContent = ", " + first; // text only, never HTML
            sessionStorage.removeItem("tw_contact_name");
        } catch (e) { /* storage blocked: plain "Thank you!" */ }
    }

    // Brochure: any link to brochure.php opens a popup with the short form; after it is sent the PDF opens in a new tab.
    var brochureModal = null, brochureTrigger = null;
    function brochureLoad() {
        return fetch("brochure.php?fragment=1", { credentials: "same-origin" })
            .then(function (r) { if (!r.ok) throw new Error("load"); return r.text(); })
            .then(function (html) {
                var body = brochureModal.querySelector(".brochure-modal-body");
                body.innerHTML = html; // our own template from brochure.php, never visitor input
                var first = body.querySelector("input[name=name]") || body.querySelector(".btn");
                if (first) first.focus();
            });
    }
    function brochureClose() {
        if (!brochureModal || brochureModal.hidden) return;
        brochureModal.hidden = true;
        document.body.classList.remove("modal-open");
        if (brochureTrigger) brochureTrigger.focus();
    }
    function brochureOpen(trigger) {
        brochureTrigger = trigger;
        if (!brochureModal) {
            brochureModal = document.createElement("div");
            brochureModal.className = "brochure-modal";
            brochureModal.hidden = true;
            brochureModal.innerHTML = '<div class="brochure-dialog" role="dialog" aria-modal="true" aria-labelledby="brochure-title">'
                + '<button type="button" class="brochure-close" aria-label="Close"><i class="fa fa-times" aria-hidden="true"></i></button>'
                + '<div class="brochure-modal-body"><p class="brochure-loading">Loading...</p></div></div>';
            document.body.appendChild(brochureModal);
            brochureModal.addEventListener("click", function (e) {
                if (e.target === brochureModal || (e.target.closest && e.target.closest(".brochure-close"))) brochureClose();
            });
            document.addEventListener("keydown", function (e) { if (e.key === "Escape") brochureClose(); });
        }
        brochureModal.hidden = false;
        document.body.classList.add("modal-open");
        brochureLoad().catch(function () { window.location.href = "brochure.php"; });
    }
    // Sending the form (popup or full page) saves the lead, then shows the PDF in a new tab. The tab is opened during the
    // click itself, because browsers block a tab opened later, after the server has answered.
    document.addEventListener("submit", function (e) {
        var form = e.target.closest && e.target.closest("form[data-brochure-form]");
        if (!form || !form.getAttribute("action") || !window.fetch) return;
        e.preventDefault();
        var btn = form.querySelector("button[type=submit]"), tab = window.open("", "_blank"), data = new FormData(form);
        data.append("ajax", "1");
        btn.disabled = true;
        fetch(form.action, { method: "POST", body: data, credentials: "same-origin" })
            .then(function (r) { return r.json(); })
            .then(function (j) {
                if (j.ok) {
                    if (tab) tab.location = "brochure.php?file=view";
                    if (brochureModal && !brochureModal.hidden) return brochureLoad();
                    window.location.href = "brochure.php";
                    return;
                }
                if (tab) tab.close();
                var box = form.querySelector(".alert");
                if (!box) {
                    box = document.createElement("div");
                    box.className = "alert alert-danger";
                    box.setAttribute("role", "alert");
                    form.insertBefore(box, form.firstChild);
                }
                box.textContent = j.error || "Please check the form and try again.";
                btn.disabled = false;
            })
            .catch(function () { if (tab) tab.close(); window.location.href = "brochure.php"; });
    });
    document.addEventListener("click", function (e) {
        var a = e.target.closest && e.target.closest('a[href="brochure.php"]');
        if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || !window.fetch) return;
        e.preventDefault();
        brochureOpen(a);
    });

    // No observer (very old browser) = content just stays visible.
    if (!("IntersectionObserver" in window)) return;

    var targets = document.querySelectorAll(
        "main .ef-card, main .hx-tile, main .sw-card, main .hx-shot-card, main .hx-pillars > div, main .ef-steps > li, " +
        "main .hx-logo-item, main .ef-gallery > *, main .hx-photos > *, main .job, main .blog-grid > *, main .ef-split > *, main .hx-two > *, main .ef-contact-grid > *"
    );

    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            var el = e.target;
            el.classList.add("in");
            io.unobserve(el);
            // once revealed, drop the classes so the element's own hover transitions work again
            setTimeout(function () { el.classList.remove("reveal", "in"); ["--d", "--x", "--y"].forEach(function (v) { el.style.removeProperty(v); }); }, 2600);
        });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    // a photo hidden by the curtain (clip-path) never triggers the browser's own lazy loading, so start it here
    var pre = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            pre.unobserve(e.target);
            Array.prototype.forEach.call(e.target.querySelectorAll("img"), function (img) { img.loading = "eager"; });
        });
    }, { rootMargin: "1000px 0px" });

    // slow connection: what the visitor is already reading must not vanish and animate in again
    var late = performance.now() > 1500;
    function seen(el) { return late && el.getBoundingClientRect().top < window.innerHeight; }

    Array.prototype.forEach.call(targets, function (el) {
        // skip elements nested in another reveal target, and the main header row
        if (el.parentElement.closest(".reveal") || el.closest("header") || seen(el)) return;
        // left side of a row slides in from the left, right side from the right, the middle one rises;
        // cards stacked one per row (phones) alternate
        var all = Array.prototype.slice.call(el.parentElement.children);
        var row = all.filter(function (s) { return s.offsetTop < el.offsetTop + el.offsetHeight && s.offsetTop + s.offsetHeight > el.offsetTop; });
        var at = row.indexOf(el), side = row.length > 1 ? Math.sign(at - (row.length - 1) / 2) : (all.indexOf(el) % 2 ? 1 : -1);
        el.style.setProperty("--d", Math.min(at, 6) * 90 + "ms");
        el.style.setProperty("--x", side * 44 + "px");
        el.style.setProperty("--y", side ? "0px" : "32px");
        el.classList.add("reveal");
        io.observe(el);
        pre.observe(el);
    });

    // headings: the letters arrive one after another, then the original markup is put back
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var hio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            var h = e.target;
            hio.unobserve(h);
            h.classList.add("in");
            setTimeout(function () { h.innerHTML = h._html; h.classList.remove("words", "in"); h.removeAttribute("aria-label"); }, 1000 + h.querySelectorAll(".w > span").length * 22);
        });
    }, { threshold: 0.3 });
    Array.prototype.forEach.call(document.querySelectorAll("main h1, main h2"), function (h) {
        if (h.closest(".reveal") || seen(h)) return;
        h._html = h.innerHTML;
        h.setAttribute("aria-label", h.textContent.trim()); // screen readers get the sentence, not single letters
        var walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), nodes = [], n, i = 0;
        while ((n = walk.nextNode())) nodes.push(n);
        nodes.forEach(function (t) {
            var out = document.createDocumentFragment();
            t.data.split(/(\s+)/).forEach(function (word) {
                if (!word.trim()) { out.appendChild(document.createTextNode(word)); return; }
                var w = document.createElement("span");
                w.className = "w";
                word.split("").forEach(function (c) {
                    var letter = document.createElement("span");
                    letter.textContent = c;
                    letter.style.transitionDelay = i++ * 22 + "ms";
                    w.appendChild(letter);
                });
                out.appendChild(w);
            });
            t.parentNode.replaceChild(out, t);
        });
        h.classList.add("words");
        hio.observe(h);
    });
})();
