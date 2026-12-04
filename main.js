(function () {
  /* VELORA+ — main.js (IIFE, no modules). Content lives in the HTML; this file only enriches it.
     All demos run locally: no network calls, no payments, no real data. */
  "use strict";
  var B = window.__BRAND__ || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var eur = function (n, d) { return (d ? n.toFixed(2).replace(".", ",") : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")) + " €"; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  function safe(fn, name) { try { fn(); } catch (e) { if (window.console) console.warn("[VELORA+] " + name + " failed:", e); } }

  /* ---------- session / demo store ---------- */
  var KEY = "veloraDemo.v1";
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function sget(k, d) { try { var v = sessionStorage.getItem("velora." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function sset(k, v) { try { sessionStorage.setItem("velora." + k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- bike model + price helpers (CITY / FOLDER) ---------- */
  function M(id) { var ms = B.models || {}; return ms[id] || ms.city || {}; }
  function getModel() {
    var q = new URLSearchParams(location.search).get("model");
    if (q && B.models && B.models[q]) { sset("model", q); return q; }
    var m = sget("model", "city"); return (B.models && B.models[m]) ? m : "city";
  }
  function setModel(m) { if (B.models && B.models[m]) sset("model", m); }
  function planPrice(m, lvl, dur) { var x = M(m)[lvl] || {}; return dur === "monthly" ? x.monthly : x.annual; }
  function minTotal(m, lvl, dur) { return dur === "monthly" ? planPrice(m, lvl, "monthly") : planPrice(m, lvl, "annual") * 12; }
  function flexGap(m, lvl) { var x = M(m)[lvl || "ess"] || {}; return x.monthly - x.annual; }
  function yearSaving(m, lvl) { return flexGap(m, lvl) * 12; }
  function plusGap(m) { return M(m).plus.annual - M(m).ess.annual; }

  function icon(name) { var t = document.getElementById("i-" + name); return t ? '<svg class="ico" aria-hidden="true"><use href="#i-' + name + '"/></svg>' : ""; }

  var toastTimer;
  function toast(msg, kind) {
    var t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); document.body.appendChild(t); }
    t.className = "toast " + (kind || ""); t.textContent = msg;
    requestAnimationFrame(function () { t.classList.add("is-on"); });
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("is-on"); }, 3200);
  }
  function busy(btn, ms, done) { if (!btn) { done(); return; } btn.classList.add("is-loading"); btn.setAttribute("aria-busy", "true"); setTimeout(function () { btn.classList.remove("is-loading"); btn.removeAttribute("aria-busy"); done(); }, ms || 700); }

  /* ---------- splash ---------- */
  function initSplash() {
    var sp = $("[data-splash]"); if (!sp) return;
    var hide = function () { sp.classList.add("is-out"); };
    if (sget("splashSeen", false)) { hide(); return; }
    sset("splashSeen", true);
    if (document.readyState === "complete") setTimeout(hide, 700); else window.addEventListener("load", function () { setTimeout(hide, 500); });
    setTimeout(hide, 2600);
  }

  /* ---------- navigation ---------- */
  function initNav() {
    var nav = $(".nav"); if (!nav) return;
    var onScroll = function () { nav.classList.toggle("is-solid", window.scrollY > 40); };
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
    $$(".nav__drop").forEach(function (d) {
      var b = $("button", d);
      var close = function () { d.removeAttribute("data-open"); b.setAttribute("aria-expanded", "false"); };
      b.addEventListener("click", function (e) { e.stopPropagation(); var o = d.hasAttribute("data-open"); $$(".nav__drop").forEach(function (x) { x.removeAttribute("data-open"); }); if (!o) { d.setAttribute("data-open", ""); b.setAttribute("aria-expanded", "true"); } else close(); });
      d.addEventListener("keydown", function (e) { if (e.key === "Escape") { close(); b.focus(); } });
      document.addEventListener("click", function (e) { if (!d.contains(e.target)) close(); });
    });
    var m = $(".mnav"), burger = $(".nav__burger"), closeBtn = $(".mnav__close");
    if (m && burger) {
      var open = function () { m.classList.add("is-open"); burger.setAttribute("aria-expanded", "true"); document.body.style.overflow = "hidden"; setTimeout(function () { closeBtn && closeBtn.focus(); }, 50); };
      var shut = function () { m.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); document.body.style.overflow = ""; burger.focus(); };
      burger.addEventListener("click", open); closeBtn && closeBtn.addEventListener("click", shut);
      m.addEventListener("keydown", function (e) { if (e.key === "Escape") shut(); });
    }
  }

  /* ---------- reveal on scroll ---------- */
  function initReveal() {
    var els = $$("[data-reveal]"); if (!els.length) return;
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("is-revealed"); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-revealed"); io.unobserve(e.target); } }); }, { threshold: 0.01, rootMargin: "0px 0px -4% 0px" });
    els.forEach(function (e) { io.observe(e); });
    setTimeout(function () { $$("[data-reveal]:not(.is-revealed)").forEach(function (e) { if (e.getBoundingClientRect().top < innerHeight) e.classList.add("is-revealed"); }); }, 6000);
  }

  /* ---------- split headline (keeps <br>, <span>) ---------- */
  function initSplit() {
    $$("[data-split]").forEach(function (el) {
      if (el.dataset.splitDone) return; el.dataset.splitDone = "1";
      var i = 0;
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            var frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(function (part) {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              var w = document.createElement("span"); w.className = "w";
              var s = document.createElement("span"); s.style.setProperty("--i", i++); s.textContent = part; w.appendChild(s); frag.appendChild(w);
            });
            n.parentNode.replaceChild(frag, n);
          } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
        });
      })(el);
      el.classList.add("split");
    });
  }

  /* ---------- count-up ---------- */
  function initCount() {
    var els = $$("[data-count]"); if (!els.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1400;
        (function tick(t) { var p = Math.min(1, (t - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - p, 3))); el.textContent = v.toLocaleString("es-ES"); if (p < 1) requestAnimationFrame(tick); })(t0);
      });
    }, { threshold: 0.01 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- segmented controls ---------- */
  function setSeg(seg, val) {
    var btns = $$("button", seg), thumb = $(".seg__thumb", seg), on;
    btns.forEach(function (b) { var a = b.dataset.val === val; b.setAttribute("aria-pressed", a); if (a) on = b; });
    if (thumb && on) { thumb.style.width = on.offsetWidth + "px"; thumb.style.transform = "translateX(" + (on.offsetLeft - 4) + "px)"; }
  }
  function initSeg() {
    $$("[data-seg]").forEach(function (seg) {
      var name = seg.dataset.seg, start = name === "duration" ? sget("duration", seg.dataset.default || "annual") : name === "model" ? getModel() : (seg.dataset.default || $("button", seg).dataset.val);
      setSeg(seg, start);
      $$("button", seg).forEach(function (b) { b.addEventListener("click", function () { setSeg(seg, b.dataset.val); if (name === "duration") sset("duration", b.dataset.val); if (name === "model") setModel(b.dataset.val); seg.dispatchEvent(new CustomEvent("segchange", { bubbles: true, detail: { name: name, val: b.dataset.val } })); }); });
      window.addEventListener("resize", function () { var a = $("button[aria-pressed=true]", seg); if (a) setSeg(seg, a.dataset.val); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { var a = $("button[aria-pressed=true]", seg); if (a) setSeg(seg, a.dataset.val); });
    });
  }

  /* ---------- plan pricing (home + plans page) ---------- */
  function initPlans() {
    var scope = $("[data-plans]"); if (!scope || !B.models) return;
    var cur = { model: getModel(), dur: sget("duration", "annual") };
    var render = function () {
      var m = cur.model, dur = cur.dur, md = M(m);
      ["ess", "plus"].forEach(function (k) {
        var price = planPrice(m, k, dur);
        $$('[data-price="' + k + '"]', scope).forEach(function (el) { el.classList.add("is-swap"); setTimeout(function () { el.textContent = price + " €"; el.classList.remove("is-swap"); }, 160); });
        $$('[data-meta="' + k + '"]', scope).forEach(function (el) {
          el.textContent = dur === "annual" ? md.name + " · 12-month commitment · billed monthly · minimum total " + eur(minTotal(m, k, "annual")) : md.name + " · monthly flexible · cancel with 15 days' notice · minimum total " + eur(minTotal(m, k, "monthly"));
        });
        $$('[data-saving="' + k + '"]', scope).forEach(function (el) { el.hidden = dur !== "annual"; var t = $("span", el); if (t) t.textContent = "You save " + eur(yearSaving(m, k)) + " over 12 months vs monthly"; });
        $$('[data-cta="' + k + '"]', scope).forEach(function (a) { a.href = "checkout.html?mode=sub&model=" + m + "&level=" + k + "&dur=" + dur; });
      });
      $$("[data-save-label]", scope).forEach(function (el) { el.textContent = "−" + flexGap(m, "ess") + " €/mo"; });
      $$("[data-model-name]", scope).forEach(function (el) { el.textContent = md.name; });
      $$("[data-dur-label]", scope).forEach(function (el) { el.textContent = dur === "annual" ? "with 12-month commitment" : "monthly flexible"; });
    };
    render();
    scope.addEventListener("segchange", function (e) { if (e.detail.name === "duration") cur.dur = e.detail.val; if (e.detail.name === "model") cur.model = e.detail.val; render(); });
  }

  /* ---------- product hotspots + spec tabs ---------- */
  function initSpecs() {
    var root = $("[data-specs]"); if (!root || !B.specs) return;
    var det = $("[data-spec-detail]", root);
    var show = function (key, focusTab) {
      var s = B.specs[key]; if (!s) return;
      $$(".hotspot", root).forEach(function (h) { h.setAttribute("aria-expanded", h.dataset.spec === key); });
      $$(".spec-tab", root).forEach(function (t) { var a = t.dataset.spec === key; t.setAttribute("aria-selected", a); t.tabIndex = a ? 0 : -1; if (a && focusTab) t.focus(); });
      if (det) { det.style.opacity = 0; setTimeout(function () { det.innerHTML = '<div><p class="tagline">' + esc(s.tag) + '</p><h3>' + esc(s.h) + '</h3></div><p>' + esc(s.p) + '</p>'; det.style.opacity = 1; }, 140); }
    };
    $$(".hotspot", root).forEach(function (h) { h.addEventListener("click", function () { show(h.dataset.spec); }); });
    var tabs = $$(".spec-tab", root);
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { show(t.dataset.spec); });
      t.addEventListener("keydown", function (e) { var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); show(tabs[(i + d + tabs.length) % tabs.length].dataset.spec, true); } });
    });
    if (det) det.style.transition = "opacity .25s";
    show(root.dataset.specs || "battery");
  }

  /* ---------- RESCUE 08:42 story ---------- */
  var STORY = {
    ess: [
      ["08:42", "Laura pulls over safely", "A puncture on the Castellana. She moves the bike out of the bike lane."],
      ["08:44", "She reports it in the app", "The app confirms Essential covers the repair, but not roadside assistance."],
      ["08:47", "Support books a workshop slot", "By chat, the nearest CITY POINT has a slot this afternoon. Nobody is sent out."],
      ["08:50", "She deals with the bike herself", "She walks it to the workshop, or books a paid pickup (39 €, proposed)."],
      ["08:55", "She continues on her own", "Metro or taxi, at her own cost. No transport credit, no replacement bike."],
      ["Later", "Repair included", "A puncture counts as wear and tear, so the repair costs nothing. She rides again once it is fixed."]
    ],
    plus: [
      ["08:42", "Laura pulls over safely", "A puncture on the Castellana. She moves the bike out of the bike lane."],
      ["08:43", "She taps RESCUE", "She shares her location — only because she chooses to."],
      ["≤ 09:12", "A solution is agreed", "Within 30 minutes RESCUE confirms the plan: a technician from the nearest CITY POINT is on the way."],
      ["08:50", "She keeps going", "A transport credit of up to 15 € (one of four a year) takes her to AZCA. She leaves CITY locked with Smart Lock."],
      ["≤ 10:12", "The technician arrives", "Target: within 90 minutes in the core zone. The puncture is fixed on the spot, or the bike is collected."],
      ["≤ 24 h", "Back on a bike", "If CITY needs the workshop, a replacement bike is targeted within 24 hours, subject to availability."]
    ]
  };
  function initStory() {
    var root = $("[data-story]"); if (!root) return;
    var list = $(".timeline", root), verdict = $(".verdict", root);
    var render = function (k) {
      list.classList.toggle("is-essential", k === "ess");
      list.innerHTML = STORY[k].map(function (r, i) { return '<li style="--i:' + i + '"><time>' + r[0] + '</time><div class="tl-body"><strong>' + r[1] + '</strong><p>' + r[2] + "</p></div></li>"; }).join("");
      if (verdict) {
        verdict.classList.toggle("is-essential", k === "ess");
        verdict.innerHTML = k === "ess"
          ? icon("info") + "<div><strong>Repaired, but the morning is hers to solve.</strong><p>Essential keeps the bike maintained. Getting to work and moving the bike are up to Laura.</p></div>"
          : icon("shield") + "<div><strong>0 € and she still makes her 09:30.</strong><p>Plus exists for this morning: someone else handles the bike while Laura gets on with her day.</p></div>";
      }
    };
    root.addEventListener("segchange", function (e) { if (e.detail.name === "story") render(e.detail.val); });
    render(($("[data-seg=story] button[aria-pressed=true]", root) || {}).dataset ? $("[data-seg=story] button[aria-pressed=true]", root).dataset.val : "plus");
  }

  /* ---------- RESCUE simulator ---------- */
  function initRescueSim() {
    var root = $("[data-rescue-sim]"); if (!root) return;
    var st = { plan: "plus", inc: "puncture", loc: "core", time: "day", credits: 4 };
    var out = $(".sim__out", root), cr = $("#sim-credits", root), crv = $("#sim-credits-val", root);
    function compute() {
      var p = st.plan, r = [], status, tone, cost = [];
      var covered = p === "plus" || p === "work";
      var basic = p === "buyer";
      if (st.inc === "injury") return { status: "Call 112 first", tone: "err", steps: ["If anyone is hurt or in danger, call 112 (emergency services). RESCUE is not an emergency service.", "Once everyone is safe, open a RESCUE case for the bike from the app."], cost: [] };
      if (p === "ess") {
        status = "Not included in Essential"; tone = "warn";
        r.push("Report the incident in the app and book a CITY POINT slot.");
        r.push("Move the bike yourself, or request a paid pickup (" + B.rescue.pickupFee + " €, proposed).");
        r.push("Continue your journey on your own: no transport credit, no replacement bike.");
        if (st.inc === "puncture" || st.inc === "fault") cost.push("Wear-and-tear repair: included in Essential.");
        if (st.inc === "accident") cost.push("Accident damage: charged at the published rate, unless a third party is liable.");
        if (st.inc === "misuse") cost.push("Damage from misuse: charged to the rider.");
        return { status: status, tone: tone, steps: r, cost: cost };
      }
      if (basic) {
        var inZoneB = st.loc === "core" && st.time === "day";
        status = inZoneB ? "RESCUE Basic: assistance and pickup" : "RESCUE Basic: next-working-day pickup"; tone = inZoneB ? "blue" : "warn";
        r.push(inZoneB ? "Assistance and pickup in the core zone, during service hours." : "Outside the core zone or hours: pickup on the next working day.");
        r.push("RESCUE Basic (first 12 months after purchase) has no transport credit and no replacement bike.");
        if (st.inc === "misuse") cost.push("Damage from misuse: charged to the owner.");
        if (st.inc === "accident") cost.push("Accident repairs: paid by the owner unless a third party is liable.");
        return { status: status, tone: tone, steps: r, cost: cost };
      }
      if (st.loc !== "core" || st.time !== "day") {
        return { status: "Outside zone or hours", tone: "warn", steps: ["RESCUE agrees the next step with you by app or phone.", "Your bike is collected on the next working day.", "No transport credit outside the core zone or service hours."], cost: st.inc === "misuse" ? ["Damage from misuse: repair and call-out charged."] : [] };
      }
      status = "Covered by RESCUE"; tone = "ok";
      r.push("A solution is agreed within " + B.rescue.agree + " minutes: on-site repair, pickup or a credit to continue.");
      r.push("Technician arrival target: " + B.rescue.arrive + " minutes in at least " + B.rescue.arrivePct + "% of core-zone incidents (a target, not a guarantee in every case).");
      if (st.inc === "puncture" || st.inc === "fault") r.push("If it can be fixed on the spot, it is; otherwise the bike is collected and taken to a CITY POINT.");
      if (st.inc === "accident") r.push("The bike is collected. Plus includes one accident repair a year with a 50 € excess (proposed).");
      if (st.inc === "misuse") r.push("RESCUE still helps, but the repair and the call-out are charged.");
      if (p === "plus" || p === "work") {
        if (st.credits > 0 && st.inc !== "misuse") r.push("Transport credit: up to " + B.rescue.credit + " € for this incident (" + (st.credits - 1) + " of " + B.rescue.credits + " left this year afterwards).");
        else if (st.inc !== "misuse") { r.push("You have used your four transport credits this year: you continue at your own cost."); tone = "blue"; }
        r.push("Replacement bike: target " + B.rescue.swapHours + " h, subject to availability.");
      }
      if (st.inc === "puncture" || st.inc === "fault") cost.push("Wear-and-tear repair: 0 €.");
      if (st.inc === "accident") cost.push("Accident repair: 50 € excess (once a year, proposed).");
      if (st.inc === "misuse") cost.push("Misuse: repair and call-out charged at published rates.");
      return { status: status, tone: tone, steps: r, cost: cost };
    }
    function render() {
      var res = compute();
      out.innerHTML = '<p class="eyebrow">' + icon("lifebuoy") + 'Simulated response</p><p class="sim__status mt-6"><span class="dot dot--' + res.tone + '"></span>' + esc(res.status) + '</p><ol class="sim__steps">' +
        res.steps.map(function (s, i) { return '<li><span class="k">' + (i + 1) + "</span><span>" + esc(s) + "</span></li>"; }).join("") + "</ol>" +
        (res.cost.length ? '<div class="callout mt-6">' + icon("euro") + "<div>" + res.cost.map(esc).join("<br>") + "</div></div>" : "") +
        '<p class="note mt-6">Simulation based on the proposed RESCUE conditions. No real dispatch, no location sharing.</p>';
    }
    root.addEventListener("click", function (e) { var c = e.target.closest(".chip[data-k]"); if (!c) return; $$('.chip[data-k="' + c.dataset.k + '"]', root).forEach(function (x) { x.setAttribute("aria-pressed", x === c); }); st[c.dataset.k] = c.dataset.v; if (cr) cr.closest(".field").style.display = (st.plan === "plus" || st.plan === "work") ? "" : "none"; render(); });
    if (cr) cr.addEventListener("input", function () { st.credits = +cr.value; crv.textContent = cr.value; render(); });
    render();
  }

  /* ---------- postcode check ---------- */
  function zoneOf(cp) {
    var P = B.postcodes || {};
    if (!/^\d{5}$/.test(cp)) return { k: "bad", t: "Enter a five-digit postcode." };
    if ((P.corridor || []).indexOf(cp) > -1) return { k: "corridor", t: "Launch corridor (Chamberí – Castellana – AZCA). Planned RESCUE core zone. Orientative: confirm the exact address before signing." };
    if ((P.core || []).indexOf(cp) > -1) return { k: "core", t: "Mostly inside the M-30: planned RESCUE core zone. Commercial availability follows the pilot phases. Orientative check." };
    if ((P.partial || []).indexOf(cp) > -1) return { k: "partial", t: "This postcode crosses the M-30: part of it may be outside the core zone. We will check your exact address." };
    if (cp.indexOf("28") === 0) return { k: "out", t: "Outside the RESCUE core zone. With Plus, pickup is on the next working day and there is no transport credit." };
    return { k: "none", t: "VELORA+ starts in Madrid. Register your interest and we will let you know when we reach your city." };
  }
  function initZone() {
    $$("[data-zone]").forEach(function (box) {
      var inp = $("input", box), btn = $("button", box), msg = $("[data-zone-msg]", box);
      var run = function () {
        var z = zoneOf((inp.value || "").trim()), f = inp.closest(".field");
        if (f) f.classList.toggle("is-error", z.k === "bad");
        var tone = { corridor: "ok", core: "ok", partial: "warn", out: "warn", none: "err", bad: "err" }[z.k];
        msg.innerHTML = '<span class="pill pill--' + tone + '">' + ({ corridor: "Launch corridor", core: "Core zone", partial: "Check address", out: "Outside core zone", none: "Not yet", bad: "Invalid" }[z.k]) + "</span> " + esc(z.t);
        sset("postcode", inp.value.trim());
        box.dispatchEvent(new CustomEvent("zonechange", { bubbles: true, detail: z }));
      };
      btn && btn.addEventListener("click", run); inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); run(); } });
      var pre = sget("postcode", ""); if (pre && !inp.value) inp.value = pre;
    });
  }

  /* ---------- generic wizard engine ---------- */
  function Wizard(root, opts) {
    var panels = $$(".wz-panel", root), steps = $$(".wz-steps li", root), bar = $(".progress > i", root), count = $("[data-wz-count]", root);
    var back = $("[data-wz-back]", root), next = $("[data-wz-next]", root), i = 0;
    function go(n) {
      i = Math.max(0, Math.min(panels.length - 1, n));
      panels.forEach(function (p, k) { p.classList.toggle("is-active", k === i); });
      steps.forEach(function (s, k) { s.classList.toggle("is-done", k < i); s.classList.toggle("is-current", k === i); });
      if (bar) bar.style.width = ((i + 1) / panels.length * 100) + "%";
      if (count) count.textContent = "Step " + (i + 1) + " of " + panels.length;
      if (back) back.disabled = i === 0;
      if (opts.onShow) opts.onShow(i, panels[i]);
      if (next) { var last = i === panels.length - 1; next.style.display = last && opts.hideNextOnLast ? "none" : ""; next.querySelector("span").textContent = last ? (opts.finishLabel || "Finish") : "Continue"; }
      var top = root.getBoundingClientRect().top + scrollY - 100; if (scrollY > top) scrollTo({ top: top, behavior: "smooth" });
      var h = $("h2", panels[i]); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    }
    if (back) back.addEventListener("click", function () { go(i - 1); });
    if (next) next.addEventListener("click", function () {
      var ok = opts.validate ? opts.validate(i, panels[i]) : true;
      if (!ok) { toast(typeof ok === "string" ? ok : "Please complete this step.", "warn"); return; }
      if (i === panels.length - 1) { opts.onFinish && opts.onFinish(next); return; }
      go(i + 1);
    });
    this.go = go; this.index = function () { return i; };
    go(opts.start || 0);
  }
  function optionGroups(root, state, onChange) {
    $$("[data-q]", root).forEach(function (g) {
      var q = g.dataset.q;
      $$(".opt", g).forEach(function (o) {
        o.setAttribute("aria-pressed", state[q] === o.dataset.v);
        o.addEventListener("click", function () { state[q] = o.dataset.v; $$(".opt", g).forEach(function (x) { x.setAttribute("aria-pressed", x === o); }); onChange && onChange(q, o.dataset.v); });
      });
    });
  }

  /* ---------- Find Your Ride ---------- */
  function initFYR() {
    var root = $("[data-fyr]"); if (!root) return;
    var st = sget("fyr", {}) || {};
    var save_ = function () { sset("fyr", st); };
    optionGroups(root, st, save_);
    var cp = $("#fyr-cp", root); if (cp && st.cp) cp.value = st.cp;
    function decide() {
      var z = zoneOf((st.cp || "").trim()), res = { reasons: [], conds: [] };
      var model = (st.mode === "multi" || st.mode === "small") ? "folder" : "city", md = M(model);
      res.model = model;
      if (st.work === "yes") {
        res.kind = "work"; res.title = "VELORA+ Work"; res.sub = "Planned for " + B.plans.work.launch + ", " + B.plans.work.condition;
        res.price = M("city").work + " € (CITY) or " + M("folder").work + " € (FOLDER) per bike/month";
        res.reasons.push("Work is a proposal for companies: full Plus cover, one monthly invoice, a minimum of 10 bikes and a 12-month framework contract.");
        res.reasons.push("For your commute, " + md.name + " fits best. Until Work launches, you can subscribe on your own.");
        res.conds.push("The company would fund at least half (" + eur(md.work / 2, true) + " per " + md.name + "); ask HR to register the company's interest.");
        return res;
      }
      if (st.mode === "cargo") {
        res.kind = "interest"; res.title = "Tell us what you need to carry"; res.sub = "CITY and FOLDER are commuter bikes";
        res.reasons.push("CITY has a rear rack for a bag, but neither CITY nor FOLDER is designed to carry children or heavy loads.");
        res.reasons.push("Leave your details and we will contact you if we develop a solution for your type of journey.");
        res.price = "Register your interest"; return res;
      }
      var whyModel = model === "folder"
        ? (st.mode === "multi" ? "You combine the bike with the train or Metro: FOLDER folds, travels as hand luggage on the Metro (free on Cercanías) and fits under your desk." : "Space is tight at home: FOLDER folds small enough to keep indoors.")
        : "CITY suits a " + ({ short: "under 5 km", mid: "5–10 km", long: "10–15 km", vlong: "over 15 km" }[st.dist] || "door-to-door") + " commute" + (st.dist === "vlong" ? " — though over 15 km is beyond its intended 4–15 km range, so try your route first." : ", ridden door to door.");
      if (st.horizon === "own") {
        res.kind = "buy"; res.title = "Buy " + md.name; res.sub = "Yours from day one"; res.price = eur(md.price) + " or 12 interest-free instalments of ≈" + md.perInstalment + " €";
        res.reasons.push(whyModel);
        res.reasons.push("You plan to ride for several years and prefer to own the bike. Includes the first service, the Safety Kit and 12 months of RESCUE Basic.");
        res.conds.push("RESCUE Basic: assistance and pickup in the core zone, without transport credit or replacement bike. After 12 months, maintenance and assistance are paid services. Financing partner pending confirmation.");
        return res;
      }
      var lvl = st.fail === "workshop" ? "ess" : "plus";
      if (st.fail === "unsure") lvl = (st.days === "4-5" || st.days === "3") ? "plus" : "ess";
      if (z.k === "out" && st.fail !== "continue") lvl = "ess";
      var dur = st.horizon === "year" ? "annual" : "monthly";
      var p = B.plans[lvl], price = planPrice(model, lvl, dur);
      res.kind = "sub"; res.level = lvl; res.dur = dur;
      res.title = md.name + " with " + p.name + (dur === "annual" ? " · 12 months" : " · monthly");
      res.sub = p.slogan; res.price = price + " €/month · 0 € sign-up";
      res.reasons.push(whyModel);
      if (lvl === "plus") res.reasons.push(st.fail === "continue" ? "If your bike stops, you need to keep going: Plus agrees a solution in 30 minutes and gives you up to 15 € to continue." : "You ride " + (st.days === "4-5" ? "4–5" : "3") + " days a week, so a breakdown would cost you a working morning. Plus covers that.");
      else res.reasons.push(st.fail === "workshop" ? "You can take the bike to a CITY POINT yourself, so you do not need to pay for roadside assistance." : "Your postcode is outside the RESCUE core zone, so Plus would add less there. Essential keeps your bike maintained.");
      res.reasons.push(dur === "annual" ? "You expect to ride all year: the 12-month plan costs " + flexGap(model, lvl) + " € less every month (" + eur(yearSaving(model, lvl)) + " over 12 months)." : "You are not sure about the next 12 months, so start monthly. Switch to 12 months later without signing up again.");
      if (z.k === "out") res.conds.push("Outside the core zone: RESCUE collects the bike on the next working day, with no transport credit.");
      if (z.k === "partial") res.conds.push("Your postcode crosses the M-30: we will confirm your exact address for RESCUE.");
      if (z.k === "corridor") res.conds.push("You are in the launch corridor (Chamberí – Castellana – AZCA).");
      if (lvl === "ess" && dur === "monthly") res.conds.push("For the same " + price + " € a month, Plus with 12 months also includes RESCUE.");
      res.conds.push(dur === "annual" ? "Billed monthly; minimum total " + eur(minTotal(model, lvl, "annual")) + ". Leaving early re-prices the months used at the monthly rate, capped at what was left to pay." : "Cancel with 15 days' notice before renewal; the charge ends with the month already paid.");
      return res;
    }
    function showResult() {
      var r = decide(), box = $("[data-fyr-result]", root), md = M(r.model);
      sset("fyrResult", r); setModel(r.model);
      var tr = '<a class="btn btn--secondary" href="test-ride.html?model=' + r.model + '">Book a ' + md.name + ' test ride</a>';
      var ctas = r.kind === "interest"
        ? '<button class="btn" type="button" data-open-modal="interest">Register interest ' + icon("arrow") + "</button>"
        : r.kind === "work"
          ? '<a class="btn" href="work.html#proposal"><span>Register your company’s interest</span>' + icon("arrow") + "</a>" + tr
          : '<a class="btn" href="checkout.html?mode=' + (r.kind === "buy" ? "buy" : "sub") + "&model=" + r.model + (r.level ? "&level=" + r.level + "&dur=" + r.dur : "") + '"><span>Continue to sign-up (demo)</span>' + icon("arrow") + "</a>" + tr;
      box.innerHTML = '<div class="result" data-reveal class="is-revealed"><div class="result__body"><p class="eyebrow">' + icon("plus") + 'Your recommendation</p><h2 class="t-h2 mt-6">' + esc(r.title) + '</h2><p class="lead">' + esc(r.sub || "") + '</p><p class="t-h4 mt-6" style="color:#fff">' + esc(r.price) + '</p><ul class="reasons">' + r.reasons.map(function (x) { return "<li>" + icon("check") + "<span>" + esc(x) + "</span></li>"; }).join("") + "</ul>" +
        (r.conds.length ? '<p class="micro" style="color:#8FA0B8;text-transform:uppercase;letter-spacing:.12em;font-weight:700">Good to know</p><ul class="reasons">' + r.conds.map(function (x) { return "<li>" + icon("info") + "<span>" + esc(x) + "</span></li>"; }).join("") + "</ul>" : "") +
        '<div class="row mt-6">' + ctas + '</div><button class="link-arrow mt-6" type="button" data-fyr-restart style="background:none;border:0;cursor:pointer;padding:0"><span>Start again</span>' + icon("rotate") + '</button></div><div class="result__media"><img src="' + md.img + '.webp" alt="' + esc(md.full) + ' e-bike, side view" width="' + md.imgW + '" height="' + md.imgH + '" loading="lazy" style="object-fit:contain"></div></div>';
      $(".result", box).classList.add("is-revealed");
      bindModals(box);
      $("[data-fyr-restart]", box).addEventListener("click", function () { st = {}; sset("fyr", {}); $$(".opt", root).forEach(function (o) { o.setAttribute("aria-pressed", "false"); }); if (cp) cp.value = ""; box.innerHTML = ""; $("[data-fyr-wizard]", root).hidden = false; wz.go(0); optionGroups(root, st, save_); });
      $("[data-fyr-wizard]", root).hidden = true;
      box.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    var need = ["dist", "days", "mode", "fail", "horizon"];
    var wz = new Wizard(root, {
      finishLabel: "See my recommendation",
      validate: function (i) {
        if (i < 5) { var q = need[i]; if (!st[q]) return "Choose one option to continue."; return true; }
        st.cp = cp ? cp.value.trim() : ""; save_();
        if (!st.work) return "Tell us whether your company offers VELORA+ Work.";
        if (st.cp && !/^\d{5}$/.test(st.cp)) return "Enter a five-digit postcode, or leave it empty.";
        return true;
      },
      onFinish: function (btn) { busy(btn, 650, showResult); }
    });
    var prev = sget("fyrResult", null); if (prev && st.horizon && st.work) { /* resume */ }
  }

  /* ---------- modal ---------- */
  function bindModals(scope) {
    $$("[data-open-modal]", scope || document).forEach(function (b) {
      if (b.dataset.boundModal) return; b.dataset.boundModal = "1";
      b.addEventListener("click", function () { var d = document.getElementById("modal-" + b.dataset.openModal); if (d && d.showModal) d.showModal(); else if (d) d.setAttribute("open", ""); });
    });
  }
  function initModals() {
    bindModals();
    $$("dialog.modal").forEach(function (d) {
      $$("[data-close]", d).forEach(function (c) { c.addEventListener("click", function () { d.close ? d.close() : d.removeAttribute("open"); }); });
      d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    });
  }

  /* ---------- demo forms (validate, loading, local-only) ---------- */
  function validateForm(form) {
    var ok = true;
    $$("[required]", form).forEach(function (el) {
      var f = el.closest(".field"), v = (el.value || "").trim(), bad = !v;
      if (!bad && el.type === "email") bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      if (!bad && el.type === "number") bad = (el.min && +v < +el.min);
      if (f) f.classList.toggle("is-error", bad); if (bad) ok = false;
    });
    return ok;
  }
  function initForms() {
    $$("form[data-demo-form]").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!validateForm(form)) { toast("Please check the highlighted fields.", "err"); var f = $(".is-error input, .is-error select, .is-error textarea", form); if (f) f.focus(); return; }
        var btn = $("button[type=submit]", form);
        busy(btn, 900, function () {
          var done = $("[data-form-done]", form.parentNode);
          if (done) { form.hidden = true; done.hidden = false; done.focus && done.focus(); }
          toast("Demo only: nothing was sent or stored.", "ok");
        });
      });
      $$("input, select, textarea", form).forEach(function (el) { el.addEventListener("input", function () { var f = el.closest(".field"); if (f) f.classList.remove("is-error"); }); });
    });
  }

  /* ---------- Work calculator ---------- */
  function initWork() {
    var root = $("[data-work-calc]"); if (!root) return;
    var n = $("#wk-bikes", root), c = $("#wk-cofund", root), model = "city";
    var out = function (k, v) { var el = $('[data-wk="' + k + '"]', root); if (el) el.textContent = v; };
    function calc() {
      var per = M(model).work;
      var bikes = Math.max(10, Math.round(+n.value || 10)); var cf = Math.max(50, Math.min(100, +c.value)) / 100;
      $("#wk-bikes-val", root).textContent = bikes; $("#wk-cofund-val", root).textContent = Math.round(cf * 100) + " %";
      out("per", per + " € per " + M(model).name + "/month"); out("month", eur(per * bikes)); out("year", eur(per * bikes * 12)); out("company", eur(per * bikes * cf, true));
      out("employee", eur(per * (1 - cf), true)); out("people", bikes);
      var f = n.closest(".field"); if (f) f.classList.toggle("is-error", +n.value < 10);
    }
    $$("[data-wk-model]", root).forEach(function (b) { b.addEventListener("click", function () { model = b.dataset.wkModel; $$("[data-wk-model]", root).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); calc(); }); });
    n.addEventListener("input", calc); c.addEventListener("input", calc); calc();
  }

  /* ---------- Map ---------- */
  function initMap() {
    var root = $("[data-map]"); if (!root || !B.points) return;
    var svg = $("svg", root), g = $("#pins", svg), card = $("[data-point-card]"), filter = "all";
    B.points.forEach(function (p) {
      var el = document.createElementNS("http://www.w3.org/2000/svg", "g");
      el.setAttribute("class", "pin pin--" + p.tier.toLowerCase()); el.setAttribute("tabindex", "0"); el.setAttribute("role", "button");
      el.setAttribute("aria-label", p.name + ", " + p.area + " (illustrative)"); el.dataset.id = p.id; el.dataset.tier = p.tier;
      el.innerHTML = '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (p.tier === "A" ? 9 : 7) + '"/>';
      g.appendChild(el);
      var pick = function () { $$(".pin", svg).forEach(function (x) { x.classList.toggle("is-active", x === el); }); showPoint(p); };
      el.addEventListener("click", pick); el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    });
    function showPoint(p) {
      if (!card) return;
      card.innerHTML = '<p class="eyebrow">' + (p.tier === "A" ? "Service point · Tier A" : "CITY CLUB partner · Tier B") + '</p><h3 class="t-h3 mt-6">' + esc(p.name) + '</h3><p class="muted">' + esc(p.area) + ' · <span class="pill pill--warn">Illustrative location</span></p>' +
        '<ul class="checklist">' + p.services.map(function (s) { return "<li>" + icon("check") + "<span>" + esc(s) + "</span></li>"; }).join("") + "</ul>" +
        '<p class="small muted">' + icon("clock").replace('class="ico"', 'class="ico" style="width:16px;height:16px;display:inline;vertical-align:-3px"') + " " + esc(p.hours) + " (illustrative)</p>" +
        '<p class="small mt-6">' + (p.corridor ? '<span class="pill pill--ok">Launch corridor · March 2027</span>' : '<span class="pill">Planned expansion inside the M-30</span>') + "</p>" +
        (p.tier === "A" ? '<div class="row mt-6"><a class="btn btn--sm" href="test-ride.html?point=' + p.id + '">Book a test ride</a><a class="btn btn--sm btn--secondary" href="passport.html#book">Book maintenance</a></div>' : '<p class="note mt-6">Tier B partners offer rewards and secure parking only — no repairs.</p>');
    }
    $$("[data-map-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        filter = b.dataset.mapFilter; $$("[data-map-filter]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
        $$(".pin", svg).forEach(function (x) { x.classList.toggle("is-hidden", filter !== "all" && x.dataset.tier !== filter); });
      });
    });
    showPoint(B.points[0]); $(".pin", svg).classList.add("is-active");
  }

  /* ---------- CITY CLUB demo ---------- */
  function clubState() {
    var s = load();
    if (!s.club) {
      var d = new Date(2027, 4, 15);
      s.club = { bal: 160, month: 36, monthLabel: "May 2027", lots: [{ m: -1, amt: 64, label: "Dec 2026 (Founders bonus)" }, { m: 3, amt: 60, label: "Mar 2027" }, { m: 4, amt: 36, label: "May 2027" }], now: 4,
        codes: {}, pool: Object.keys(B.qr || {}).filter(function (k) { return k !== "PASSPORT"; }),
        ledger: [{ t: "Founders 500 welcome bonus (demo)", a: 64, d: "Dec 2026" }, { t: "Commutes in March (60 km)", a: 60, d: "Mar 2027" }, { t: "Commutes this month (26 km)", a: 26, d: "May 2027" }, { t: "Lock & Earn check-in · café partner", a: 10, d: "May 2027" }] };
      save(s);
    }
    return s;
  }
  function initClub() {
    var root = $("[data-club-demo]"); if (!root) return;
    var s = clubState(), C = B.club;
    var el = function (k) { return $('[data-cl="' + k + '"]', root); };
    function persist() { save(s); render(); }
    function add(t, a) { s.club.ledger.unshift({ t: t, a: a, d: s.club.monthLabel }); }
    function render() {
      var c = s.club;
      var usedNow = c.redeemedAt === c.now;
      el("bal").textContent = c.bal; el("month").textContent = c.month + " miles";
      $(".bar > i", el("bar")).style.width = Math.min(100, c.bal / C.redeem * 100) + "%";
      el("next").textContent = usedNow ? "Redeemed this month. Your next 4 € benefit can be redeemed next month; you keep earning miles meanwhile."
        : c.bal >= C.redeem ? "Ready: 100 miles = a 4 € benefit (one redemption this month)" : (C.redeem - c.bal) + " miles to your next 4 € benefit";
      var expiring = c.lots.filter(function (l) { return l.amt > 0 && c.now - l.m >= C.expiryMonths - 1; }).reduce(function (a, l) { return a + l.amt; }, 0);
      el("exp").innerHTML = expiring ? '<span class="pill pill--warn">' + expiring + " miles expire at the end of the month</span>" : '<span class="pill">No miles expiring this month</span>';
      el("monthlabel").textContent = c.monthLabel;
      el("ledger").innerHTML = c.ledger.slice(0, 14).map(function (l) { return "<li><span>" + esc(l.t) + '</span><span class="amt ' + (l.a > 0 ? "pos" : l.a < 0 ? "neg" : "") + '">' + (l.a > 0 ? "+" : "") + l.a + "</span><small>" + esc(l.d) + "</small></li>"; }).join("");
      var codes = Object.keys(c.codes);
      el("codes").innerHTML = codes.length ? codes.slice().reverse().map(function (k) {
        var cd = c.codes[k], st = { active: '<span class="pill pill--blue">Active · single use</span>', online: '<span class="pill pill--ok">Redeemed online</span>', store: '<span class="pill pill--ok">Redeemed in store</span>', cancelled: '<span class="pill">Cancelled · miles returned</span>', refunded: '<span class="pill">Order cancelled · miles returned</span>' }[cd.s];
        return '<div class="code-card mt-6">' + (B.qr[k] || "") + '<div><p class="micro muted">Demo code · fictitious partner</p><p class="code">' + k + "</p><p class=\"mt-6\">" + st + '</p><div class="row mt-6">' +
          (cd.s === "active" ? '<button class="btn btn--sm" data-use="online" data-code="' + k + '">Redeem online</button><button class="btn btn--sm btn--secondary" data-use="store" data-code="' + k + '">Scan in store</button><button class="link-arrow" style="background:none;border:0;cursor:pointer" data-use="cancel" data-code="' + k + '"><span>Cancel</span></button>' :
            (cd.s === "online" || cd.s === "store") ? '<button class="btn btn--sm btn--secondary" data-use="again" data-code="' + k + '">Try to use it again</button><button class="link-arrow" style="background:none;border:0;cursor:pointer" data-use="refund" data-code="' + k + '"><span>Cancel the order</span></button>' : "") + "</div></div></div>";
      }).join("") : '<p class="muted small">No codes yet. Redeem 100 miles to generate one.</p>';
      el("redeem").disabled = c.bal < C.redeem || usedNow;
    }
    function earn(n, label) {
      var got = Math.max(0, Math.round(n));
      s.club.month += got; s.club.bal += got; var cur = s.club.lots[s.club.lots.length - 1]; if (cur.m === s.club.now) cur.amt += got; else s.club.lots.push({ m: s.club.now, amt: got, label: s.club.monthLabel });
      add(label, got); persist(); toast("+" + got + " CITY MILES", "ok");
    }
    function spend(n) { s.club.bal -= n; var left = n; s.club.lots.forEach(function (l) { var t = Math.min(l.amt, left); l.amt -= t; left -= t; }); }
    el("ride").addEventListener("click", function () { var km = Math.max(1, Math.min(40, +($("#cl-km", root).value || 10))); earn(Math.round(km), "Commute recorded (" + Math.round(km) + " km)"); });
    el("park").addEventListener("click", function () { earn(C.lockEarn, "Lock & Earn check-in at a secure point"); });
    el("redeem").addEventListener("click", function () {
      var btn = this; if (s.club.bal < C.redeem) return;
      if (s.club.redeemedAt === s.club.now) { toast("One redemption per month: you have already redeemed in " + s.club.monthLabel + ".", "warn"); return; }
      busy(btn, 600, function () {
        var k = s.club.pool.shift(); if (!k) { toast("Demo code pool used up — reset the demo.", "warn"); return; }
        spend(C.redeem); s.club.redeemedAt = s.club.now; s.club.codes[k] = { s: "active", at: s.club.now }; add("Redeemed 100 miles → code " + k, -C.redeem); persist(); toast("Code " + k + " generated.", "ok");
      });
    });
    el("codes").addEventListener("click", function (e) {
      var b = e.target.closest("[data-use]"); if (!b) return; var k = b.dataset.code, cd = s.club.codes[k], u = b.dataset.use;
      if (u === "online" || u === "store") { if (cd.s !== "active") { toast("This code has already been used. No second charge.", "err"); return; } cd.s = u; add("Code " + k + " used " + (u === "online" ? "online" : "in store") + " · 8 € basket − 4 €", 0); persist(); toast("Redeemed: 4 € off an 8 € basket.", "ok"); }
      if (u === "again") { toast("Rejected: code " + k + " was already used. One shared register, no second use.", "err"); }
      if (u === "cancel" && cd.s === "active") { cd.s = "cancelled"; if (cd.at === s.club.redeemedAt) s.club.redeemedAt = null; s.club.bal += C.redeem; s.club.lots[s.club.lots.length - 1].amt += C.redeem; add("Code " + k + " cancelled — miles returned", C.redeem); persist(); toast("Cancelled. 100 miles returned.", "ok"); }
      if (u === "refund" && (cd.s === "online" || cd.s === "store")) { cd.s = "refunded"; s.club.bal += C.redeem; s.club.lots[s.club.lots.length - 1].amt += C.redeem; add("Order cancelled at partner — miles returned", C.redeem); persist(); toast("Order cancelled. 100 miles returned.", "ok"); }
    });
    el("advance").addEventListener("click", function () {
      var c = s.club; c.now += 1; c.month = 0;
      var months = ["May 2027", "Jun 2027", "Jul 2027", "Aug 2027", "Sep 2027", "Oct 2027", "Nov 2027", "Dec 2027"]; c.monthLabel = months[Math.min(months.length - 1, c.now - 4)] || c.monthLabel;
      var exp = 0; c.lots.forEach(function (l) { if (l.amt > 0 && c.now - l.m >= C.expiryMonths) { exp += l.amt; l.amt = 0; } });
      if (exp) { c.bal -= exp; add(exp + " miles expired (older than 6 months)", -exp); }
      add("New month: one redemption available", 0); persist(); toast(exp ? exp + " miles expired." : "New month: you can redeem again.", exp ? "warn" : "ok");
    });
    el("reset").addEventListener("click", function () { var all = load(); delete all.club; save(all); s = clubState(); render(); toast("Demo reset.", "ok"); });
    render();
  }

  /* ---------- test ride booking ---------- */
  function initTestRide() {
    var root = $("[data-testride]"); if (!root) return;
    var st = { model: getModel(), point: new URLSearchParams(location.search).get("point") || "", type: "", date: "", slot: "" };
    var pts = (B.points || []).filter(function (p) { return p.tier === "A" && p.services.indexOf("Test rides") > -1; });
    var list = $("[data-q=point]", root);
    list.innerHTML = pts.map(function (p) { return '<button type="button" class="opt" data-v="' + p.id + '">' + icon("pin") + "<div><strong>" + esc(p.name) + "</strong><span>" + esc(p.area) + " · illustrative</span></div><span class=\"tick\"><svg viewBox=\"0 0 12 12\"><path d=\"M2 6l3 3 5-6\" fill=\"none\"/></svg></span></button>"; }).join("");
    if (st.point && !pts.some(function (p) { return p.id === st.point; })) st.point = "";
    var dateSel = $("#tr-date", root), days = [], d0 = new Date(2027, 2, 15);
    for (var k = 0; k < 10; k++) { var d = new Date(d0); d.setDate(d0.getDate() + k); if (d.getDay() === 0) continue; days.push(d); }
    dateSel.innerHTML = '<option value="">Choose a date</option>' + days.map(function (d) { var v = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); return '<option value="' + v + '">' + d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" }) + "</option>"; }).join("");
    optionGroups(root, st, function (q, v) { if (q === "model") setModel(v); });
    dateSel.addEventListener("change", function () { st.date = dateSel.value; });
    var summary = $("[data-tr-summary]", root);
    new Wizard(root, {
      finishLabel: "Confirm booking (demo)",
      validate: function (i, p) {
        if (i === 0 && !st.model) return "Choose CITY or FOLDER.";
        if (i === 1 && !st.point) return "Choose a CITY POINT.";
        if (i === 2 && !st.type) return "Choose the type of test ride.";
        if (i === 3 && (!st.date || !st.slot)) return "Choose a date and a time slot.";
        if (i === 4) return validateForm($("form", p)) || "Please complete the demo details.";
        return true;
      },
      onShow: function (i) {
        if (i === 5) {
          var p = pts.filter(function (x) { return x.id === st.point; })[0] || {};
          var tl = { route: "On your own commute route", point: "Short ride from the CITY POINT", company: "Company trial (VELORA+ Work)" }[st.type];
          summary.innerHTML = '<dl class="kv"><dt>Bike</dt><dd>' + esc(M(st.model).full) + '</dd><dt>Location</dt><dd>' + esc(p.name || "") + " · " + esc(p.area || "") + "</dd><dt>Type</dt><dd>" + esc(tl || "") + "</dd><dt>Date</dt><dd>" + esc(st.date) + "</dd><dt>Time</dt><dd>" + esc(st.slot) + "</dd><dt>Name (demo)</dt><dd>" + esc($("#tr-name", root).value) + "</dd><dt>Price</dt><dd>Free test ride</dd></dl>";
        }
      },
      onFinish: function (btn) { busy(btn, 900, function () { $("[data-tr-wizard]", root).hidden = true; var ok = $("[data-tr-done]", root); ok.hidden = false; ok.focus(); }); }
    });
    if (st.point) { var b = $('[data-q=point] .opt[data-v="' + st.point + '"]', root); if (b) b.setAttribute("aria-pressed", "true"); }
    $$('[data-q=model] .opt', root).forEach(function (o) { o.setAttribute("aria-pressed", o.dataset.v === st.model); });
  }

  /* ---------- simulated checkout ---------- */
  function initCheckout() {
    var root = $("[data-checkout]"); if (!root) return;
    var q = new URLSearchParams(location.search);
    var st = { bike: getModel(), mode: q.get("mode") || "", level: q.get("level") || "", dur: q.get("dur") || "", point: "", zone: null };
    var ptsEl = $("[data-q=point]", root), pts = (B.points || []).filter(function (p) { return p.tier === "A"; });
    ptsEl.innerHTML = pts.map(function (p) { return '<button type="button" class="opt" data-v="' + p.id + '">' + icon("pin") + "<div><strong>" + esc(p.name) + "</strong><span>" + esc(p.area) + " · illustrative</span></div><span class=\"tick\"><svg viewBox=\"0 0 12 12\"><path d=\"M2 6l3 3 5-6\" fill=\"none\"/></svg></span></button>"; }).join("");
    optionGroups(root, st, function (k, v) { if (k === "bike") setModel(v); summary(); });
    root.addEventListener("zonechange", function (e) { st.zone = e.detail; summary(); });
    var box = $("[data-co-summary]");
    function line() {
      var md = M(st.bike);
      if (st.mode === "buy") return { name: md.full + " · purchase", price: eur(md.price), sub: "or 12 × ≈" + md.perInstalment + " € interest-free (financing partner pending)", min: eur(md.price) + " (VAT incl.)", incl: ["First service", "Safety Kit", "Digital Bike Passport", "12 months of RESCUE Basic: assistance and pickup in the core zone, without transport credit or replacement bike", "3-year legal guarantee · 5-year frame warranty with registration (proposed)"] };
      if (st.mode === "sub" && st.level) {
        var p = B.plans[st.level], an = st.dur !== "monthly", price = planPrice(st.bike, st.level, an ? "annual" : "monthly");
        var incl = [md.name + " for your exclusive use", "Safety Kit, Smart Lock, app, Digital Bike Passport", "Service every 6 months + wear-and-tear repairs at a CITY POINT", st.level === "plus" ? "Theft cover: 150 € excess (0 € with Lock & Earn)" : "Theft cover: 300 € excess"];
        if (st.level === "plus") incl.push("RESCUE: a solution agreed within 30 minutes (inside the M-30, working days 07:00–21:00), up to 15 € transport credit (4 a year), replacement bike target 24 h, subject to availability");
        return { name: md.name + " · " + p.name + " · " + (st.dur ? (an ? "12 months" : "monthly flexible") : "choose duration"), price: price + " €/month", sub: "VAT included · 0 € sign-up" + (st.dur && an ? " · billed monthly" : ""), min: st.dur ? eur(minTotal(st.bike, st.level, an ? "annual" : "monthly")) + (an ? " over 12 months" : " (first month)") : "—", incl: incl };
      }
      return { name: md.full, price: "from " + planPrice(st.bike, "ess", "annual") + " €/month", sub: "or " + eur(md.price) + " to buy · VAT included", min: "—", incl: [md.line] };
    }
    function summary() {
      var l = line();
      if (!box) return;
      box.innerHTML = l ? '<p class="eyebrow">Order summary · demo</p><p class="t-h4 mt-6">' + esc(l.name) + '</p><p class="total mt-6">' + esc(l.price) + '</p><p class="note">' + esc(l.sub) + '</p><div class="divider" style="margin:20px 0"></div><dl class="kv"><dt>Minimum total</dt><dd>' + esc(l.min) + "</dd>" + (st.point ? "<dt>Pickup</dt><dd>" + esc((pts.filter(function (p) { return p.id === st.point; })[0] || {}).name || "") + "</dd>" : "") + '</dl><ul class="checklist small">' + l.incl.map(function (x) { return "<li>" + icon("check") + "<span>" + esc(x) + "</span></li>"; }).join("") + '</ul><p class="demo-flag">' + icon("alert") + "Simulation · no payment, no contract</p>"
        : '<p class="eyebrow">Order summary · demo</p><p class="muted mt-6">Your choices will appear here.</p>';
    }
    var panels = $$(".wz-panel", root);
    var wz = new Wizard(root, {
      finishLabel: "Confirm (demo)",
      validate: function (i, p) {
        var id = p.dataset.step;
        if (id === "mode" && !st.mode) return "Choose purchase or subscription.";
        if (id === "level" && st.mode === "sub" && !st.level) return "Choose Essential or Plus.";
        if (id === "dur" && st.mode === "sub" && !st.dur) return "Choose a duration.";
        if (id === "zone" && !st.zone) return "Check your postcode first.";
        if (id === "zone" && st.zone && (st.zone.k === "bad")) return "Enter a valid postcode.";
        if (id === "point" && !st.point) return "Choose a CITY POINT for pickup.";
        if (id === "data") return validateForm($("form", p)) || "Please complete the demo details.";
        if (id === "review" && !$("#co-accept", root).checked) return "Tick the box to confirm this is a simulation.";
        return true;
      },
      onShow: function (i, p) {
        if (st.mode === "buy" && (p.dataset.step === "level" || p.dataset.step === "dur")) { var dir = i > (wz ? wz._last || 0 : 0) ? 1 : -1; if (wz) { wz._last = i; setTimeout(function () { wz.go(i + dir); }, 0); } return; }
        if (wz) wz._last = i;
        if (p.dataset.step === "review") { var l = line(); $("[data-co-review]", root).innerHTML = box.innerHTML; }
        summary();
      },
      onFinish: function (btn) { busy(btn, 1100, function () { $("[data-co-wizard]", root).hidden = true; var d = $("[data-co-done]", root); d.hidden = false; $("[data-co-ref]", d).textContent = "DEMO-" + Math.random().toString(36).slice(2, 8).toUpperCase(); d.focus(); var s = load(); s.model = st.bike; if (st.mode === "sub") { s.plan = st.level; s.dur = st.dur; } save(s); }); }
    });
    $$('[data-q=bike] .opt').forEach(function (o) { o.setAttribute("aria-pressed", o.dataset.v === st.bike); });
    if (st.mode) { $$('[data-q=mode] .opt').forEach(function (o) { o.setAttribute("aria-pressed", o.dataset.v === st.mode); }); }
    if (st.level) { $$('[data-q=level] .opt').forEach(function (o) { o.setAttribute("aria-pressed", o.dataset.v === st.level); }); }
    if (st.dur) { $$('[data-q=dur] .opt').forEach(function (o) { o.setAttribute("aria-pressed", o.dataset.v === st.dur); }); }
    summary();
  }

  /* ---------- Mi VELORA+ (account demo) ---------- */
  function initAccount() {
    var root = $("[data-account]"); if (!root) return;
    var s = load(); if (!s.plan) { s.plan = "plus"; s.dur = "annual"; save(s); }
    var gate = $("[data-acc-gate]"), dash = $("[data-acc-dash]");
    $("[data-acc-enter]").addEventListener("click", function () { var b = this; busy(b, 700, function () { gate.hidden = true; dash.hidden = false; sset("accIn", true); render(); window.scrollTo({ top: 0 }); }); });
    if (sget("accIn", false)) { gate.hidden = true; dash.hidden = false; }
    $$("[data-acc-plan]").forEach(function (b) { b.addEventListener("click", function () { s.plan = b.dataset.accPlan; save(s); render(); toast("Demo account now on " + B.plans[s.plan].name + ".", "ok"); }); });
    $$("[data-acc-dur]").forEach(function (b) { b.addEventListener("click", function () { s.dur = b.dataset.accDur; save(s); render(); }); });
    var lockState = s.lock || "locked";
    $$("[data-lock]").forEach(function (b) { b.addEventListener("click", function () { lockState = b.dataset.lock; s.lock = lockState; save(s); renderLock(); }); });
    function renderLock() {
      var l = $("[data-lock-ui]"); if (!l) return;
      l.classList.toggle("is-locked", lockState === "locked");
      $("[data-lock-title]").textContent = lockState === "locked" ? "Parked · motor assist disabled" : "Unlocked · ready to ride";
      $("[data-lock-text]").textContent = lockState === "locked" ? "Smart Lock has switched off the motor assistance. Only you can re-activate it." : "Motor assistance available. Smart Lock re-arms when you park.";
      $$("[data-lock]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.lock === lockState); });
    }
    function render() {
      var mdl = s.model || "city", p = B.plans[s.plan], an = s.dur !== "monthly", price = planPrice(mdl, s.plan, an ? "annual" : "monthly");
      $$("[data-acc-plan]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.accPlan === s.plan); });
      $$("[data-acc-dur]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.accDur === (an ? "annual" : "monthly")); });
      $("[data-acc='plan']").textContent = M(mdl).name + " · " + p.name + " · " + (an ? "12 months" : "monthly");
      var bk = $("[data-acc='bike']"); if (bk) bk.textContent = M(mdl).name + (mdl === "folder" ? " · VLR-F27-000072" : " · VLR-C27-000184");
      $("[data-acc='price']").textContent = price + " €";
      $("[data-acc='renew']").textContent = an ? "Commitment until 14 Mar 2028 · renews for 12 months unless you choose otherwise" : "Renews monthly · cancel with 15 days' notice";
      var club = clubState().club; $("[data-acc='miles']").textContent = club.bal; $("[data-acc='mmonth']").textContent = club.month + " miles earned this month · " + (club.redeemedAt === club.now ? "already redeemed this month" : "1 redemption available this month");
      $(".bar > i", $("[data-acc='mbar']")).style.width = Math.min(100, club.bal / (B.club.redeem || 100) * 100) + "%";
      var r = $("[data-acc='rescue']");
      r.innerHTML = s.plan === "plus"
        ? '<p class="pill pill--ok">' + icon("shield") + " RESCUE included</p><p class=\"mt-6\">Inside the M-30, working days 07:00–21:00. Transport credits left this year: <b>3 of 4</b>.</p><div class=\"row mt-6\"><a class=\"btn btn--sm\" href=\"rescue.html#simulator\">" + icon("lifebuoy") + "<span>Request RESCUE (demo)</span></a></div>"
        : '<p class="pill pill--warn">' + icon("info") + " Not included in Essential</p><p class=\"mt-6\">Report a fault and book a CITY POINT slot. Paid pickup available (39 €, proposed). No transport credit or replacement bike.</p><div class=\"row mt-6\"><a class=\"btn btn--sm btn--secondary\" href=\"passport.html#book\">Book a repair</a><button class=\"btn btn--sm\" data-acc-plan=\"plus\" type=\"button\">Upgrade to Plus (+" + plusGap(mdl) + " €)</button></div>";
      $$("[data-acc-plan]", r).forEach(function (b) { b.addEventListener("click", function () { s.plan = "plus"; save(s); render(); toast("Upgraded to Plus from the next bill (demo).", "ok"); }); });
      $("[data-acc='incidents']").innerHTML = s.plan === "plus"
        ? '<li><time>11 Apr 2027</time><span>Puncture · Castellana — repaired on site, 9 € transport credit</span><span class="pill pill--ok">Closed</span></li>'
        : '<li><time>11 Apr 2027</time><span>Puncture · reported in app — repaired at CITY POINT A·01</span><span class="pill pill--ok">Closed</span></li>';
      renderLock();
    }
    $$("[data-privacy]").forEach(function (t) { t.checked = !!(s.privacy || {})[t.dataset.privacy]; t.addEventListener("change", function () { s.privacy = s.privacy || {}; s.privacy[t.dataset.privacy] = t.checked; save(s); toast(t.checked ? "Consent recorded (demo)." : "Consent withdrawn (demo).", "ok"); }); });
    $("[data-acc-reset]") && $("[data-acc-reset]").addEventListener("click", function () { localStorage.removeItem(KEY); sset("accIn", false); location.reload(); });
    $("[data-acc-out]") && $("[data-acc-out]").addEventListener("click", function () { sset("accIn", false); location.reload(); });
    render();
  }

  /* ---------- Welcome Kit ---------- */
  function initKit() {
    var root = $("[data-kit]"); if (!root) return;
    var s = load(); s.kit = s.kit || {};
    var items = $$(".kit-item", root), bar = $(".progress > i", root.parentNode), cnt = $("[data-kit-count]");
    function render() { var done = items.filter(function (it) { return s.kit[it.dataset.id]; }).length; items.forEach(function (it) { it.classList.toggle("is-done", !!s.kit[it.dataset.id]); var b = $("[data-kit-done]", it); if (b) b.textContent = s.kit[it.dataset.id] ? "Done ✓ — undo" : "Mark as done"; }); if (bar) bar.style.width = (done / items.length * 100) + "%"; if (cnt) cnt.textContent = done + " of " + items.length + " completed"; }
    items.forEach(function (it) { var b = $("[data-kit-done]", it); b && b.addEventListener("click", function () { s.kit[it.dataset.id] = !s.kit[it.dataset.id]; save(s); render(); if (items.every(function (x) { return s.kit[x.dataset.id]; })) toast("Welcome Kit complete. Enjoy the ride.", "ok"); }); });
    var plan = s.plan || "plus"; $$("[data-kit-plan]").forEach(function (e) { e.hidden = e.dataset.kitPlan !== plan; });
    render();
  }

  /* ---------- Passport ---------- */
  function initPassport() {
    var qr = $("[data-passport-qr]"); if (qr && B.qr && B.qr.PASSPORT) qr.innerHTML = B.qr.PASSPORT;
    var s = load(), cov = $("[data-pass-cov]");
    if (cov) cov.textContent = s.plan === "ess" ? "Essential · service every 6 months, wear-and-tear repairs at a CITY POINT, theft cover with 300 € excess" : "Plus · Essential cover + RESCUE, transport credits and replacement bike; theft cover with 150 € excess (0 € with Lock & Earn)";
  }

  /* ---------- interest + year ---------- */
  function initYear() { $$("[data-year]").forEach(function (e) { e.textContent = "2027"; }); }
  function initAnchorsFix() { if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(function () { t.scrollIntoView(); }, 50); } }

  document.documentElement.classList.remove("no-js");
  function boot() {
    safe(initSplash, "splash"); safe(initNav, "nav"); safe(initSplit, "split"); safe(initReveal, "reveal"); safe(initCount, "count");
    safe(initSeg, "seg"); safe(initPlans, "plans"); safe(initSpecs, "specs"); safe(initStory, "story"); safe(initRescueSim, "rescueSim");
    safe(initZone, "zone"); safe(initModals, "modals"); safe(initFYR, "fyr"); safe(initForms, "forms"); safe(initWork, "work");
    safe(initMap, "map"); safe(initClub, "club"); safe(initTestRide, "testride"); safe(initCheckout, "checkout");
    safe(initAccount, "account"); safe(initKit, "kit"); safe(initPassport, "passport"); safe(initYear, "year"); safe(initAnchorsFix, "anchors");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
