// OBHASH product film. Every frame is a pure function of time: window.seek(seconds).
const DURATION = 30;
const film = document.getElementById("film");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const lin = (k) => k, out = (k) => 1 - (1 - k) ** 3, io = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const back = (k) => 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2;
const pr = (t, at, d, e = out) => e(clamp((t - at) / d)); // eased progress of a move starting at `at`
const typed = (s, t, at, d) => s.slice(0, Math.round(s.length * clamp((t - at) / d)));
const $ = (id) => document.getElementById(id);
const css = (id, o) => Object.assign($(id).style, o);
const svg = (d, c = "#15803d", s = 28, w = 2.6) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const I = { check: "M5 12.5l4.5 4.5L19 7.5", lock: "M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11", up: "M12 19V5M6 11l6-6 6 6", arrow: "M4 12h16M14 6l6 6-6 6", link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1", bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V15h7v-1.1A6 6 0 0 0 12 3z", shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" };

const NAV = [["Home", ["Chat with your guide", "Progress"]], ["Find the gap", ["My skills", "Target role", "Assessments", "Readiness report"]], ["Learn", ["Learning path", "Coach", "Mock interview"]], ["Prove it", ["Re-assessment", "Uplift report", "Portfolio", "Job matches"]]];
const side = (on) => `<div class="side"><div class="lg"><img src="assets/icon.svg">OBHASH</div>${NAV.map(([h, l]) => `<h6>${h}</h6>${l.map((x) => `<p class="${x === on ? "on" : ""}">${x}</p>`).join("")}`).join("")}</div>`;
const top_ = (a, b) => `<div class="top">${a}<span>/</span><b>${b}</b><span class="av">NR</span></div>`;

// A card that lands on the slab: soft shadow, travelling glow, then the card.
const card = (id, x, y, w, h, html, cls = "") => `<div class="csh" id="${id}-s" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div><div class="cgl" id="${id}-g" style="left:${x}px;top:${y + h - 34}px;width:${w * 0.42}px;height:58px"></div><div class="card ${cls}" id="${id}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">${html}</div>`;
function drop(id, t, at, dy = 0, lift = 0) {
  const k = pr(t, at, 0.55, back), a = pr(t, at, 0.22), g = clamp((t - at) / 1.15), w = $(id).offsetWidth, h = $(id).offsetHeight;
  const rx = lerp(-24, 0, k), ry = lerp(7, 0, k), sin = (d) => Math.abs(Math.sin((d * Math.PI) / 180));
  const z = Math.max(5, lerp(90, 5, k)) + lift + (sin(rx) * h + sin(ry) * w) / 2; // lowest corner always stays above the glow
  css(id, { opacity: a, transform: `translate3d(0,${dy}px,${z}px) rotateX(${rx}deg) rotateY(${ry}deg)` });
  css(id + "-s", { opacity: a * lerp(0.16, 0.3, clamp(k)), transform: `translate3d(${z * 0.22}px,${dy + 8 + z * 0.35}px,1px)` });
  css(id + "-g", { opacity: Math.sin(Math.PI * g) * 0.95, transform: `translate3d(${lerp(0, w * 0.6, io(g))}px,${dy}px,3px)` });
}
const count = (id, v) => ($(id).textContent = v);
const shots = [];
function shot(start, end, o) {
  const el = document.createElement("div");
  el.className = "shot";
  el.innerHTML = o.flat ?? `<div class="cam ${o.nav ? "" : "nonav"}"><div class="world"><div class="floor"></div><div class="fshadow"></div><div class="edge-b"></div><div class="edge-l"></div><div class="edge-r"></div><div class="surface"><div class="light"></div><div class="pg" style="inset:0">${o.page}</div>${o.nav ? side(o.nav) : ""}</div>${o.over ?? ""}</div></div>${o.dof ? `<div class="dof" style="height:${o.dof[0]}px;backdrop-filter:blur(${o.dof[1]}px)"></div>` : ""}`;
  film.appendChild(el);
  shots.push({ start, end, el, ...o });
}

/* 1-2. The request */
const chat = (p) => `${top_("Home", "Chat with your guide")}
 <div class="abs" id="${p}a" style="left:310px;top:120px"><h1 style="font-size:62px">Hi Nadia, what is your goal?</h1><div class="mut" style="font-size:27px;margin-top:14px">Your guide can plan, teach and track. You approve every change.</div></div>
 <div id="${p}b" class="abs" style="left:0;top:0">${[["Target role", "Not chosen"], ["Baseline test", "Not taken"], ["Learning path", "Not started"], ["Uplift report", "No result yet"]].map(([a, b], i) => `<div class="box" style="left:${310 + i * 392}px;top:300px;width:366px;height:170px"><div style="font-size:27px;font-weight:600">${a}</div><div class="mut" style="font-size:21px;margin-top:8px">${b}</div><div class="track" style="height:10px;margin-top:32px"></div></div>`).join("")}</div>
 <div id="${p}c" class="abs" style="left:0;top:0">${["Which roles fit my skills?", "Check my CV", "How is my score worked out?"].map((s, i) => `<div class="box" style="left:${310 + i * 522}px;top:530px;width:498px;height:94px;font-size:24px;padding-top:30px;color:#47534c">${s}</div>`).join("")}</div>`;
shot(0, 1.8, {
  nav: "Chat with your guide", page: chat("h"),
  cam: [{ x: 960, y: 640, s: 0.82, rx: 50, rz: 0 }, { x: 960, y: 625, s: 0.86, rx: 48, rz: 0 }],
  up(t) { ["ha", "hb", "hc"].forEach((id, i) => css(id, { opacity: pr(t, 0.55 + i * 0.13, 0.3), transform: `translateY(${lerp(26, 0, pr(t, 0.55 + i * 0.13, 0.5))}px)` })); css("white", { opacity: 1 - pr(t, 0, 0.6, lin) }); },
});
const PROMPT = "Get me job-ready as a Data Analyst";
const barHtml = (tx, st = "") => `<div class="bar"><div class="in"><div class="tx">${tx}</div><div class="who"><img src="assets/icon.svg">Your guide</div><div class="st">${st}</div><div class="send">${svg(I.up, "#fff", 36)}</div></div></div>`;
const HOLD = `<span style="color:#8d9a92">Tell your guide what you want to do</span>`;
const N = 52, SW = 25;
let strips = "";
for (let i = N - 1; i >= 0; i--) strips = `<div class="strip" id="st${i}" style="left:${i ? SW : 0}px"><div class="f"><div style="position:absolute;left:${-i * SW}px;top:0">${barHtml(HOLD)}</div></div>${strips}</div>`;
shot(1.8, 5.1, {
  nav: "Chat with your guide", page: chat("i"), dof: [430, 6],
  over: `<div class="csh" id="bsh" style="left:420px;top:800px;width:1300px;height:190px"></div><div class="cgl" id="bgl" style="left:440px;top:930px;width:1260px;height:90px"></div><div id="roll" style="left:420px;top:790px;width:1300px;height:190px;transform-style:preserve-3d">${strips}</div><div id="bar" style="left:420px;top:790px">${barHtml(`<span id="ptx"></span>`, `<span id="pst" class="shim">Planning your path</span><span class="dots" id="pdt"><i></i><i></i><i></i></span>`)}</div><div class="wave" id="wave"></div>`,
  cam: [{ x: 1040, y: 830, s: 1.12, rx: 47, rz: 0 }, { x: 1060, y: 815, s: 1.22, rx: 44, rz: 0 }],
  up(t) {
    const f = pr(t, 0.1, 0.95, io) * 1.24 - 0.02, flat = f >= 1.2;
    // No opacity here: it would flatten the 3D curl.
    css("roll", { visibility: flat ? "hidden" : "visible", transform: `translateZ(${lerp(620, 8, pr(t, 0, 0.3))}px)` });
    for (let i = 0; i < N; i++) { const d = i - f * N; const k = clamp(d + 1) * clamp(12 - d); css("st" + i, { transform: `rotateY(${-7.2 * k}deg)` }); }
    const press = Math.sin(Math.PI * clamp((t - 2.4) / 0.28));
    css("bar", { visibility: flat ? "visible" : "hidden", transform: `translateZ(${8 - press * 5}px)` });
    css("bsh", { opacity: 0.3 * pr(t, 0.3, 0.8), transform: `translateZ(2px) scaleX(${clamp(f, 0.02, 1)})`, transformOrigin: "0 0" });
    css("bgl", { opacity: 0.55 * pr(t, 0.3, 0.8), transform: `translateZ(3px) scaleX(${clamp(f, 0.02, 1)})`, transformOrigin: "0 0" });
    const sent = t > 2.6; $("ptx").innerHTML = sent ? HOLD : typed(PROMPT, t, 1.2, 1.05) || HOLD;
    css("pst", { opacity: sent ? 1 : 0 }); css("pdt", { opacity: sent ? 1 : 0 });
    const w = clamp((t - 2.45) / 0.85); css("wave", { opacity: Math.sin(Math.PI * w) * 0.95, top: lerp(800, -420, io(w)) + "px", transform: "translateZ(12px)" });
  },
});

/* 3. Skills from the CV */
const CV = [["Built monthly sales sheets for 4 regions", "Microsoft Excel", 372], ["Course: Business Statistics", "Statistics", 556], ["Cleaned survey data for a class project", "Data cleaning", 740]];
const ln = (y, w) => `<div class="abs" style="left:44px;top:${y}px;width:${w}px;height:13px;border-radius:7px;background:#dfe7e2"></div>`;
shot(5.1, 8.3, {
  nav: "My skills",
  page: `${top_("Find the gap", "My skills")}<div class="box" style="left:300px;top:120px;width:700px;height:960px;background:#fff"><div style="font-size:36px;font-weight:600;margin:14px 0 6px 20px">Nadia R.</div><div class="mut" style="font-size:21px;margin-left:20px">Sample CV.pdf</div>${ln(150, 560)}${ln(180, 480)}${CV.map(([q, , y], i) => `<div class="abs" style="left:44px;top:${y - 130}px;font-size:28px"><span class="hl" id="hl${i}"></span><span style="position:relative">${q}</span></div>${ln(y - 74, 540)}${ln(y - 46, 420)}`).join("")}${ln(790, 560)}${ln(820, 500)}</div>
   <div class="abs" style="left:1060px;top:136px"><h1>Skills found in your CV</h1></div>`,
  over: CV.map(([, s], i) => card("sk" + i, 1060, 250 + i * 168, 760, 134, `<span class="ic">${svg(I.check, "#15803d", 32, 3)}</span><div><div style="font-weight:600;font-size:32px">${s}</div><div class="mut" style="font-size:21px;margin-top:4px">From a line in your CV</div></div><span class="tag right">Confirmed</span>`)).join("") + card("skm", 1060, 770, 760, 100, `<b style="font-weight:600">3 of 5</b><span class="mut">core skills for Junior Data Analyst</span>`),
  cam: [{ x: 1080, y: 560, s: 1.06, rx: 24, rz: -4 }, { x: 1110, y: 545, s: 1.14, rx: 20, rz: -2.5 }],
  up(t) { CV.forEach((_, i) => { css("hl" + i, { transform: `scaleX(${pr(t, 0.15 + i * 0.5, 0.35)})` }); drop("sk" + i, t, 0.4 + i * 0.5); }); drop("skm", t, 1.95); },
});

/* 4. The AI-free baseline (question from data/questions/junior-data-analyst.json) */
const OPT = ["An INNER JOIN from categories to orders", "A LEFT JOIN from categories to orders", "A RIGHT JOIN from categories to orders", "A CROSS JOIN between categories and orders"];
shot(8.3, 11, {
  nav: "Assessments",
  page: `${top_("Assessments", "Baseline test")}<div class="abs" style="left:310px;top:112px;font-size:25px"><b style="font-weight:600">Question 3 of 20</b></div><div class="abs" id="tm" style="left:1690px;top:106px;font-size:32px;font-weight:600;font-variant-numeric:tabular-nums"></div><div class="track abs" style="left:310px;top:162px;width:1500px;height:10px"><i style="width:15%;background:#15803d"></i></div>
   <div class="abs" style="left:310px;top:212px;width:1440px;font-size:37px;line-height:1.38;letter-spacing:-.025em">You need a sales report showing every product category, even those with zero sales. Which join keeps all categories?</div>
   ${OPT.map((o, i) => `<div class="box" id="op${i}" style="left:310px;top:${368 + i * 116}px;width:1130px;height:96px;font-size:28px;display:flex;align-items:center;gap:20px;background:#fff"><span id="or${i}" style="width:32px;height:32px;border-radius:50%;border:2.5px solid #aebbb3;flex:none"></span>${o}</div>`).join("")}`,
  over: card("lk", 1330, 850, 500, 128, `<span class="ic" style="background:#101512">${svg(I.lock, "#4ade80", 30)}</span><div><div style="font-weight:600;font-size:29px">AI help is off</div><div class="mut" style="font-size:21px;margin-top:4px">Until you submit the test</div></div>`),
  cam: [{ x: 1080, y: 590, s: 1.0, rx: 34, rz: 5 }, { x: 1080, y: 575, s: 1.08, rx: 29, rz: 3 }],
  up(t) {
    const s = 1308 - Math.floor(t); count("tm", `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
    const k = pr(t, 1.45, 0.25); css("op1", { borderColor: k > 0.1 ? "#15803d" : "", background: k > 0.1 ? "#ecfdf3" : "#fff", boxShadow: `0 0 0 ${3 * k}px #15803d` }); css("or1", { border: k > 0.1 ? "10px solid #15803d" : "2.5px solid #aebbb3" });
    drop("lk", t, 0.45);
  },
});

/* 5. The starting score: 40% x 60 + 60% x 40 = 48 */
shot(11, 13.7, {
  nav: "Readiness report",
  page: `${top_("Find the gap", "Readiness report")}<div class="abs" style="left:320px;top:130px;font-size:29px;color:#47534c">Junior Data Analyst</div><div class="abs" style="left:306px;top:170px;font-size:430px;font-weight:500;letter-spacing:-.07em;line-height:1;color:#15803d;font-variant-numeric:tabular-nums" id="n1"></div><div class="abs" style="left:320px;top:640px;width:700px"><h1 style="font-size:54px">Your readiness today,<br>out of 100</h1><div class="mut" style="font-size:26px;margin-top:20px">40% CV match + 60% AI-free test</div></div>
   ${[["CV match", 60, "#86efac", "#14532d"], ["AI-free test", 40, "#15803d", "#fff"]].map(([n, v, c, f], i) => `<div class="abs" id="b${i}" style="left:${1180 + i * 310}px;bottom:200px;width:286px;height:${v * 12}px;background:${c};color:${f};transform-origin:50% 100%;border-radius:10px 10px 0 0"></div><div class="abs" id="bl${i}" style="left:${1204 + i * 310}px;bottom:224px;color:${f}"><div style="font-size:25px">${n}</div><div style="font-size:72px;font-weight:500;letter-spacing:-.04em;line-height:1.1">${v}</div></div>`).join("")}<div class="abs" style="left:1160px;top:980px;width:640px;height:3px;background:#101512"></div>`,
  cam: [{ x: 1070, y: 590, s: 1.0, rx: 26, rz: -5 }, { x: 1070, y: 575, s: 1.07, rx: 21, rz: -3 }],
  up(t) { count("n1", Math.round(48 * pr(t, 0.15, 1.2))); [0, 1].forEach((i) => { css("b" + i, { transform: `scaleY(${lerp(0.02, 1, pr(t, 0.35 + i * 0.22, 0.75))})` }); css("bl" + i, { opacity: pr(t, 0.95 + i * 0.22, 0.3) }); }); },
});

/* 6. Gaps sorted, weakest first */
const GAP = [["Microsoft Excel", 52, "Low", "n", 4], ["SQL", 35, "High", "r", 1], ["Statistics", 43, "Medium", "y", 3], ["Power BI", 30, "High", "r", 0], ["Data cleaning", 40, "Medium", "y", 2]];
shot(13.7, 16.7, {
  nav: "Readiness report",
  page: `${top_("Readiness report", "Skill gaps")}<div class="abs" style="left:310px;top:112px"><h1>Your skill gaps</h1></div><div class="abs" id="gt" style="left:1330px;top:120px;font-size:26px;font-weight:600;display:flex;gap:12px;align-items:center;width:480px;justify-content:flex-end"><img src="assets/icon.svg" width="32" height="32" style="border-radius:7px"><span class="shim">Weakest skills first</span></div><div class="abs mut" style="left:338px;top:206px;font-size:21px">Skill</div><div class="abs mut" style="left:910px;top:206px;font-size:21px">Test score</div><div class="abs mut" style="left:1660px;top:206px;font-size:21px">Priority</div>`,
  over: GAP.map(([n, v, p, c], i) => card("gp" + i, 310, 250 + i * 142, 1510, 116, `<span style="font-weight:600;font-size:32px;width:540px">${n}</span><span class="track" style="width:520px;height:20px"><i style="width:${v}%;background:#15803d"></i></span><b style="font-size:32px;font-weight:600">${v}</b><span class="tag ${c} right" style="font-size:23px">${p}</span>`)).join(""),
  cam: [{ x: 1060, y: 590, s: 0.98, rx: 40, rz: -9 }, { x: 1060, y: 560, s: 1.07, rx: 33, rz: -6 }],
  up(t) { GAP.forEach(([, , , , to], i) => { const m = clamp((t - 1.25 - to * 0.07) / 0.7); drop("gp" + i, t, 0.05 + i * 0.11, (to - i) * 142 * io(m), Math.sin(Math.PI * m) * (26 + (4 - to) * 24)); }); css("gt", { opacity: pr(t, 1.95, 0.3) }); },
});

/* 7. The coach asks before it explains */
const ANS = "The left side, so LEFT JOIN";
shot(16.7, 20, {
  nav: "Coach",
  page: `${top_("Coach", "SQL joins")}<div class="abs" style="left:310px;top:110px;display:flex;gap:22px;width:1250px"><span class="av ai" style="width:56px;height:56px;font-size:21px">AI</span><div><div style="font-size:26px;font-weight:600">Coach</div><div style="font-size:33px;line-height:1.4;margin-top:4px;letter-spacing:-.02em">Your query drops customers with no orders.<br>Which join keeps every customer?</div></div></div>
   <div class="abs" id="u1" style="right:110px;top:290px;background:#101512;color:#fff;font-size:31px;border-radius:24px 24px 6px 24px;padding:20px 30px">INNER JOIN?</div>
   <div class="abs" id="th" style="left:388px;top:372px;font-size:30px"><span class="shim">Finding a hint, not the answer</span><span class="dots"><i></i><i></i><i></i></span></div>
   <div class="abs" id="u2" style="right:110px;top:660px;background:#101512;color:#fff;font-size:31px;border-radius:24px 24px 6px 24px;padding:20px 30px;white-space:pre"></div>`,
  over: card("hi", 388, 456, 1130, 164, `<span class="ic" style="background:#fef3c7">${svg(I.bulb, "#92400e", 32, 2.2)}</span><div><div style="font-size:22px;font-weight:600;color:#92400e">Hint 1 of 2</div><div style="font-size:28px;line-height:1.35;margin-top:4px">An inner join keeps only rows that match on both sides.<br>Which side must stay whole?</div></div>`) + card("ok", 388, 770, 760, 108, `<span class="ic">${svg(I.check, "#15803d", 32, 3)}</span><span style="font-size:30px;font-weight:600">Right. Now write it yourself.</span>`),
  cam: [{ x: 1040, y: 470, s: 1.08, rx: 27, rz: 4 }, { x: 1050, y: 530, s: 1.13, rx: 21, rz: 2 }],
  up(t) { css("u1", { opacity: pr(t, 0.25, 0.2), transform: `translateY(${lerp(24, 0, pr(t, 0.25, 0.4))}px)` }); css("th", { opacity: pr(t, 0.55, 0.2) }); drop("hi", t, 0.95); $("u2").textContent = typed(ANS, t, 1.7, 0.55); css("u2", { opacity: t > 1.7 ? 1 : 0 }); drop("ok", t, 2.4); },
});

/* 8. Six weeks of progress */
const LES = [["SQL joins", "Video", "12 min"], ["Clean a messy dataset", "Exercise", "25 min"], ["Power BI: first report", "Course", "2 hr"], ["Project: monthly sales report", "Project", "3 hr"]];
shot(20, 22.4, {
  nav: "Learning path",
  page: `${top_("Learn", "Learning path")}<div class="abs" style="left:310px;top:112px"><h1>Junior Data Analyst</h1></div><div class="abs" id="wk" style="right:100px;top:122px;font-size:30px;color:#47534c"></div><div class="track abs" style="left:310px;top:206px;width:1510px;height:34px;border-radius:17px"><i id="pb" style="border-radius:17px;background:linear-gradient(90deg,#15803d,#4ade80)"></i></div><div class="abs" id="pp" style="left:310px;top:256px;font-size:30px;font-weight:600"></div>
   ${LES.map(([a, b, c], i) => `<div class="box" style="left:310px;top:${330 + i * 122}px;width:1510px;height:102px;background:#fff;display:flex;align-items:center;gap:24px;font-size:30px"><span style="position:relative;width:46px;height:46px;border-radius:50%;border:3px solid #b9c6be;flex:none"><span id="lc${i}" style="position:absolute;inset:-3px;border-radius:50%;background:#15803d;display:flex;align-items:center;justify-content:center">${svg(I.check, "#fff", 28, 3.2)}</span></span><span style="font-weight:600">${a}</span><span class="right mut" style="font-size:25px">${b}, ${c}</span></div>`).join("")}`,
  over: card("un", 1010, 850, 810, 130, `<span class="ic">${svg(I.shield, "#15803d", 32)}</span><div><div style="font-size:31px;font-weight:600">Re-test unlocked</div><div class="mut" style="font-size:22px;margin-top:4px">New questions, AI off again</div></div>`),
  cam: [{ x: 1070, y: 600, s: 0.98, rx: 37, rz: 7 }, { x: 1070, y: 590, s: 1.06, rx: 31, rz: 4 }],
  up(t) { const k = pr(t, 0.1, 1.35, io), v = Math.round(68 * k); css("pb", { width: Math.max(2.3, v) + "%" }); count("pp", v + "% complete"); count("wk", `Week ${1 + Math.min(5, Math.floor(k * 6))} of 6`); LES.forEach((_, i) => css("lc" + i, { transform: `scale(${pr(t, 0.35 + i * 0.3, 0.35, back)})` })); drop("un", t, 1.5); },
});

/* 9. The uplift */
const UP = [["SQL", 35, 68], ["Data cleaning", 40, 72], ["Power BI", 30, 61], ["Statistics", 43, 71], ["Microsoft Excel", 52, 78]];
shot(22.4, 25.5, {
  nav: "Uplift report",
  page: `${top_("Prove it", "Uplift report")}<div class="abs" style="left:320px;top:124px;font-size:29px;color:#47534c">Before and after, in 6 weeks</div>
   <div class="abs" style="left:318px;top:196px;font-size:150px;font-weight:500;letter-spacing:-.06em;line-height:1;color:#84928a">48<span id="sx" style="position:absolute;left:-10px;right:-14px;top:78px;height:9px;border-radius:5px;background:#84928a;transform-origin:0 50%"></span></div>
   <div class="abs" id="n2" style="left:306px;top:350px;font-size:430px;font-weight:500;letter-spacing:-.07em;line-height:1;color:#15803d;font-variant-numeric:tabular-nums"></div><div class="abs" style="left:322px;top:800px"><h1 style="font-size:50px">Readiness score</h1></div>
   ${UP.map(([n, a], i) => `<div class="abs" style="left:1010px;top:${196 + i * 144}px;width:800px"><div style="display:flex;font-size:28px;font-weight:600;margin-bottom:13px">${n}<span class="right" id="uv${i}" style="font-variant-numeric:tabular-nums"></span></div><div class="track" style="height:34px;border-radius:9px"><i id="ub${i}" style="border-radius:9px;background:#22a052"></i><i style="width:${a}%;border-radius:9px 0 0 9px;background:#a7e8bf"></i></div></div>`).join("")}`,
  over: card("pl", 610, 196, 340, 112, `<span class="ic">${svg(I.up, "#15803d", 32, 3)}</span><span style="font-size:38px;font-weight:600;white-space:nowrap">+26 points</span>`),
  cam: [{ x: 1060, y: 560, s: 1.0, rx: 25, rz: -5 }, { x: 1060, y: 550, s: 1.07, rx: 20, rz: -3 }],
  up(t) { css("sx", { transform: `scaleX(${pr(t, 0.3, 0.3)})` }); count("n2", Math.round(lerp(48, 74, pr(t, 0.5, 1.15)))); css("n2", { opacity: pr(t, 0.4, 0.25) }); UP.forEach(([, a, b], i) => { const v = lerp(a, b, pr(t, 0.6 + i * 0.13, 0.75)); css("ub" + i, { width: v + "%" }); count("uv" + i, Math.round(v)); }); drop("pl", t, 1.6); },
});

/* 10. The proof anyone can open */
shot(25.5, 28, {
  page: `<div class="top pub"><img src="assets/icon.svg"><b>OBHASH</b><span class="right">Public verification page</span></div><div class="box" style="left:420px;top:130px;width:1320px;height:830px;background:#fff"></div><div class="abs" style="left:490px;top:290px"><h1 style="font-size:78px">Nadia R.</h1><div class="mut" style="font-size:30px;margin-top:12px">Job-readiness for Junior Data Analyst</div></div>
   <div class="abs" style="left:1260px;top:276px;display:flex;align-items:center;gap:26px;font-size:128px;font-weight:500;letter-spacing:-.06em"><span style="color:#84928a">48</span>${svg(I.arrow, "#84928a", 60, 2)}<span style="color:#15803d">74</span></div>
   ${[["Baseline test", "AI-free"], ["Re-assessment", "AI-free, new questions"], ["Integrity checks", "Passed"]].map(([a, b], i) => `<div class="abs" id="vr${i}" style="left:490px;top:${500 + i * 92}px;width:1180px;height:92px;border-top:2px solid #e3ebe6;display:flex;align-items:center;font-size:30px"><span class="mut">${a}</span><span class="right" style="display:flex;gap:14px;align-items:center;font-weight:600">${svg(I.check, "#15803d", 30, 3)}${b}</span></div>`).join("")}`,
  over: card("vf", 480, 170, 470, 92, `${svg(I.shield, "#fff", 36, 2.4)}<span style="font-size:32px;font-weight:600;color:#fff;white-space:nowrap">Verified by OBHASH</span>`, "vfc") + card("sh", 770, 830, 620, 108, `<span class="ic">${svg(I.link, "#15803d", 30)}</span><span style="font-size:29px;font-weight:600">Public link</span><span class="tag right" style="font-size:22px">${svg(I.check, "#15803d", 22, 3.4)}Shared</span>`),
  cam: [{ x: 1080, y: 540, s: 1.12, rx: 25, rz: 3 }, { x: 1000, y: 580, s: 0.86, rx: 34, rz: 0 }], camEase: (k) => lerp(k * 0.12, 1, io(clamp((k - 0.5) / 0.5)) * 0.98 + 0.02 * k),
  up(t) { drop("vf", t, 0.2); [0, 1, 2].forEach((i) => css("vr" + i, { opacity: pr(t, 0.35 + i * 0.16, 0.3) })); drop("sh", t, 1.0); css("white", { opacity: pr(t, 2.2, 0.3, lin) }); },
});

/* 11. Sign-off */
shot(28, DURATION, {
  flat: `<div class="end"><img class="lgo" id="e0" src="assets/logo.svg"><h2 id="e1">From CV to proven job-readiness</h2><div class="btn" id="e2">Check my readiness, free</div><div class="u" id="e3">obhash.mahmudunnabikajal.com</div></div>`,
  up(t) { ["e0", "e1", "e2", "e3"].forEach((id, i) => css(id, { opacity: pr(t, 0.05 + i * 0.13, 0.3), transform: `translateY(${lerp(34, 0, pr(t, 0.05 + i * 0.13, 0.55))}px)` })); css("white", { opacity: 1 - pr(t, 0, 0.2, lin) }); },
});

film.insertAdjacentHTML("beforeend", `<div class="note" id="note">Example learner and scores</div><div class="white" id="white"></div>`);
document.querySelectorAll(".vfc").forEach((e) => Object.assign(e.style, { background: "#15803d", boxShadow: "0 5px 0 #0f5c2c" }));

window.DURATION = DURATION;
window.seek = (T) => {
  T = clamp(T, 0, DURATION - 1e-4);
  css("white", { opacity: 0 });
  css("note", { opacity: T >= 5.1 && T < 27.7 ? 1 : 0 });
  for (const s of shots) {
    const on = T >= s.start && T < s.end;
    s.el.style.display = on ? "block" : "none";
    if (!on) continue;
    const t = T - s.start;
    if (s.cam) {
      const k = (s.camEase ?? lin)(t / (s.end - s.start)), [a, b] = s.cam, c = (p) => lerp(a[p], b[p], k);
      s.el.querySelector(".world").style.transform = `translate(960px,540px) scale3d(${c("s")},${c("s")},${c("s")}) rotateX(${c("rx")}deg) rotateZ(${c("rz")}deg) translate(${-c("x")}px,${-c("y")}px)`;
      s.el.querySelector(".light").style.transform = `translateX(${lerp(-90, 90, k)}px)`;
    }
    s.el.querySelectorAll(".shim").forEach((e) => (e.style.backgroundPosition = `${100 - ((T * 75) % 100)}% 0`));
    s.el.querySelectorAll(".dots i").forEach((e, i) => (e.style.opacity = 0.25 + 0.75 * Math.max(0, Math.sin(T * 7 - (i % 3) * 0.9))));
    s.up(t);
  }
};
window.seek(0);
// Live preview: open index.html#play in a browser.
if (location.hash === "#play") { const z = performance.now(); (function f() { window.seek(((performance.now() - z) / 1000) % DURATION); requestAnimationFrame(f); })(); }
