const FONT_FACES = `
@font-face{font-family:"Source Serif 4";font-style:normal;font-display:swap;font-weight:400 700;src:url(/fonts/source-serif-4-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Source Serif 4";font-style:normal;font-display:swap;font-weight:400 700;src:url(/fonts/source-serif-4-latin-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF}
`;

const TOKENS = `
:root{color-scheme:light dark;
--paper:oklch(0.985 0.002 250);--surface:oklch(1 0 0);--sunken:oklch(0.962 0.004 250);--hover:oklch(0.945 0.006 250);
--rule:oklch(0.24 0.02 262 / 0.11);--rule-strong:oklch(0.24 0.02 262 / 0.22);
--ink:oklch(0.21 0.018 262);--ink-2:oklch(0.39 0.016 262);--ink-3:oklch(0.5 0.014 262);--on-ink:oklch(0.985 0.002 250);
--accent:oklch(0.48 0.17 262);--accent-soft:oklch(0.48 0.17 262 / 0.08);
--good:oklch(0.48 0.11 158);--good-soft:oklch(0.48 0.11 158 / 0.1);
--ring:oklch(0.48 0.17 262);
--serif:"Source Serif 4","Iowan Old Style","Palatino Linotype",Georgia,serif;
--sans:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
--mono:ui-monospace,"SF Mono",SFMono-Regular,Menlo,"Cascadia Mono",Consolas,monospace;
--jp:"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif;
--ease:cubic-bezier(0.2,0.8,0.2,1);
--gutter:32px;--section:80px}
@media (prefers-color-scheme:dark){:root{
--paper:oklch(0.16 0.012 262);--surface:oklch(0.2 0.014 262);--sunken:oklch(0.23 0.014 262);--hover:oklch(0.26 0.016 262);
--rule:oklch(0.96 0.01 262 / 0.1);--rule-strong:oklch(0.96 0.01 262 / 0.2);
--ink:oklch(0.95 0.006 262);--ink-2:oklch(0.8 0.01 262);--ink-3:oklch(0.69 0.012 262);--on-ink:oklch(0.16 0.012 262);
--accent:oklch(0.76 0.11 262);--accent-soft:oklch(0.76 0.11 262 / 0.12);
--good:oklch(0.79 0.11 158);--good-soft:oklch(0.79 0.11 158 / 0.12);
--ring:oklch(0.76 0.11 262)}}
`;

const BASE = `
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none !important}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%;scroll-padding-top:24px}
body{margin:0;background:var(--paper);color:var(--ink);font:400 1rem/1.6 var(--sans);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
::selection{background:var(--accent-soft);color:var(--ink)}
:focus-visible{outline:2px solid var(--ring);outline-offset:2px;border-radius:4px}
a{color:inherit;text-decoration-line:underline;text-decoration-color:var(--rule-strong);text-decoration-thickness:1px;text-underline-offset:3px;transition:color .15s,text-decoration-color .15s}
a:hover{color:var(--accent);text-decoration-color:currentColor}
h1,h2,h3{margin:0;text-wrap:balance}
h1,h2{font-family:var(--serif);font-weight:600;letter-spacing:-0.015em;line-height:1.1}
h3{font-size:1.0625rem;font-weight:600;line-height:1.35}
p{margin:0;text-wrap:pretty}
code,pre,kbd{font-family:var(--mono);font-size:.875em}
:lang(ja){font-family:var(--jp)}
img,svg{display:block}
figure{margin:0}
.icon{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
.wrap{width:100%;max-width:1184px;margin:0 auto;padding:0 var(--gutter)}
.skip{position:absolute;left:12px;top:-48px;padding:8px 12px;background:var(--surface);border:1px solid var(--rule-strong);border-radius:8px;z-index:2}
.skip:focus{top:12px}
.label{font-size:.75rem;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3)}
.muted{color:var(--ink-3)}
.lede{font-size:1.1875rem;line-height:1.55;color:var(--ink-2)}
`;

const CHROME = `
.site-head{border-bottom:1px solid var(--rule)}
.site-head .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;height:64px}
.brand{display:flex;align-items:center;gap:10px;font:600 1.1875rem/1 var(--serif);letter-spacing:-0.01em;text-decoration:none;white-space:nowrap}
.brand img{width:28px;height:28px}
.site-nav{display:flex;gap:4px;margin-right:-12px}
.site-nav a{display:flex;align-items:center;gap:6px;height:40px;padding:0 12px;border-radius:8px;font-size:.9375rem;font-weight:500;color:var(--ink-2);text-decoration:none}
.site-nav a:hover{background:var(--hover);color:var(--ink)}
.site-nav a[aria-current]{color:var(--ink);box-shadow:inset 0 -2px 0 var(--ink);border-radius:0}
.site-foot{margin-top:var(--section);border-top:1px solid var(--rule);background:var(--sunken);font-size:.875rem;color:var(--ink-2)}
.foot-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px var(--gutter);padding-top:48px;padding-bottom:48px}
.foot-grid .about{grid-column:1/5}
.foot-grid nav:nth-of-type(1){grid-column:5/9}
.foot-grid nav:nth-of-type(2){grid-column:9/13}
.site-foot h2{font:600 .75rem/1.4 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);margin-bottom:12px}
.site-foot ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.site-foot .maker{margin-top:16px;color:var(--ink)}
.legal{grid-column:1/-1;border-top:1px solid var(--rule);padding-top:24px;display:grid;gap:4px;color:var(--ink-3)}
.crumbs{display:flex;flex-wrap:wrap;gap:8px;list-style:none;margin:0;padding:32px 0 0;font-size:.875rem;color:var(--ink-3)}
.crumbs li+li::before{content:"/";margin-right:8px;color:var(--rule-strong)}
`;

const COMPONENTS = `
.button{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 18px;border-radius:8px;border:1px solid var(--rule-strong);background:var(--surface);color:var(--ink);font:500 .9375rem/1 var(--sans);text-decoration:none;white-space:nowrap;cursor:pointer;transition:background-color .15s,border-color .15s,transform .1s}
.button:hover{background:var(--hover);color:var(--ink)}
.button:active{transform:translateY(1px)}
.button.primary{background:var(--ink);border-color:var(--ink);color:var(--on-ink)}
.button.primary:hover{background:var(--ink-2);border-color:var(--ink-2);color:var(--on-ink)}
.chip{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px 0 8px;border-radius:6px;font-size:.8125rem;font-weight:500;background:var(--sunken);color:var(--ink-2);white-space:nowrap}
.chip .icon{width:14px;height:14px}
.chip.live{background:var(--good-soft);color:var(--good)}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.plate{background:var(--surface);border:1px solid var(--rule);border-radius:12px}
.tile{border-radius:22%;flex:none}
.logo{width:28px;height:28px;padding:4px;border-radius:7px;background:#fff;box-shadow:inset 0 0 0 1px oklch(0.24 0.02 262 / 0.12);flex:none}
.endpoint{display:flex;align-items:center;gap:8px;padding:4px 4px 4px 16px;border-radius:10px;border:1px solid var(--rule-strong);background:var(--surface)}
.endpoint input{flex:1;min-width:0;border:0;background:none;color:var(--ink);font:500 1rem/1.4 var(--mono);padding:9px 0;outline:none;text-overflow:ellipsis}
.endpoint .button{height:40px}
.copy-state{font-size:.875rem;color:var(--good);min-height:1.5em}
pre{margin:0;padding:16px 20px;border-radius:10px;background:var(--sunken);border:1px solid var(--rule);overflow-x:auto;line-height:1.6;font-size:.84375rem;tab-size:2}
p code,li code,td code,dd code{padding:1px 5px;border-radius:4px;background:var(--sunken);border:1px solid var(--rule);font-size:.84em;overflow-wrap:anywhere}
table{width:100%;border-collapse:collapse;font-size:.9375rem}
th{text-align:left;font:600 .75rem/1.4 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);padding:0 16px 12px 0;border-bottom:1px solid var(--rule-strong)}
td{padding:16px 16px 16px 0;border-bottom:1px solid var(--rule);vertical-align:top}
td code{white-space:nowrap;overflow-wrap:normal}
.table-scroll{overflow-x:auto}
.table-scroll table{min-width:600px}
.faq details{border-bottom:1px solid var(--rule)}
.faq details:first-child>summary{padding-top:0;min-height:44px}
summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:16px;min-height:56px;padding:12px 0;font-weight:600}
summary::-webkit-details-marker{display:none}
summary .icon{transition:transform .2s var(--ease);color:var(--ink-3)}
details[open]>summary .icon{transform:rotate(45deg)}
.faq details>div{padding:0 0 20px;color:var(--ink-2);max-width:62ch}
.facts-list{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:12px 24px;margin:0}
.facts-list dt{color:var(--ink-3)}
.facts-list dd{margin:0;overflow-wrap:anywhere}
.quote{padding:16px 20px;border-radius:10px;background:var(--sunken);font-size:.9375rem;line-height:1.6}
.bullets{margin:0;padding-left:1.2em;display:grid;gap:6px;color:var(--ink-2)}
.bullets li::marker{color:var(--ink-3)}
.pair>*+*{margin-top:12px}
`;

const SECTIONS = `
.section{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gutter);row-gap:24px;padding-top:var(--section);margin-top:var(--section);border-top:1px solid var(--rule)}
.section-head{grid-column:1/5;align-self:start}
.section-head p{margin-top:12px;color:var(--ink-2);max-width:28em}
.section-body{grid-column:5/13;min-width:0;display:grid;gap:24px;align-content:start}
.section h2{font-size:1.875rem}
`;

const HOME = `
.hero{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gutter);align-items:center;padding-top:96px}
.hero-copy{grid-column:1/7}
.hero h1{font-size:clamp(2.5rem,1.5rem + 3.2vw,3.75rem);line-height:1.04;letter-spacing:-0.02em}
.hero .lede{margin-top:24px;max-width:32em}
.actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.hero-note{margin-top:20px;font-size:.875rem;color:var(--ink-3)}
.shelf{grid-column:8/13;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;list-style:none;margin:0;padding:0}
.shelf li{display:grid;gap:12px;align-content:start}
.shelf .face{display:block;aspect-ratio:1;border-radius:22%;text-decoration:none;transition:transform .25s var(--ease)}
.shelf a.face:hover{transform:translateY(-4px)}
.shelf img{width:100%;height:100%}
.shelf .ghost{border:1.5px dashed var(--rule-strong);display:grid;place-items:center;color:var(--ink-3)}
.shelf .ghost:hover{border-color:var(--ink-3);color:var(--ink)}
.shelf .ghost .icon{width:32px;height:32px;stroke-width:1.5}
.shelf p{display:grid;gap:0;font-size:.9375rem;line-height:1.4}
.shelf p b{font-weight:600}
.shelf p span{color:var(--ink-3);font-size:.8125rem}
.dict-list{list-style:none;margin:0;padding:0}
.dict-list>li:first-child,.numbered>li:first-child{padding-top:4px}
.dict-row{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:4px 20px;align-items:center;padding:20px 0;border-bottom:1px solid var(--rule)}
.dict-row .tile,.ghost-tile{width:56px;height:56px;grid-row:1/5;align-self:start}
.ghost-tile{border-radius:22%;border:1.5px dashed var(--rule-strong);display:grid;place-items:center;color:var(--ink-3)}
.dict-row h3{font:600 1.25rem/1.2 var(--serif);letter-spacing:-0.01em;align-self:end}
.dict-row h3 a{text-decoration:none}
.dict-row .meta{grid-column:2;font-size:.875rem;color:var(--ink-3);align-self:start}
.dict-row .meta span{white-space:nowrap}
.dict-row .note{grid-column:2;margin-top:4px;font-size:.8125rem;color:var(--ink-3);max-width:60ch}
.dict-row .url{grid-column:2;justify-self:start;margin-top:2px;padding:0;border:0;background:none;font-size:.8125rem;color:var(--ink-2);overflow-wrap:anywhere}
.dict-row .end{grid-column:3;grid-row:1/5;display:flex;align-items:center;gap:12px}
.numbered{list-style:none;counter-reset:n;margin:0;padding:0}
.numbered>li{counter-increment:n;display:grid;grid-template-columns:48px minmax(0,1fr);gap:4px 0;padding:20px 0;border-bottom:1px solid var(--rule)}
.numbered>li::before{content:counter(n);grid-row:1/3;font:600 1.5rem/1.1 var(--serif);color:var(--accent);font-variant-numeric:tabular-nums}
.numbered p{grid-column:2;color:var(--ink-2)}
.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px var(--gutter)}
.facts>div{display:grid;gap:8px;align-content:start}
.facts .icon{width:22px;height:22px;color:var(--accent);margin-bottom:4px}
.facts p{color:var(--ink-2)}
`;

const DICTIONARY = `
.dict-head{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gutter);padding-top:40px}
.dict-head .title{grid-column:1/-1;display:grid;grid-template-columns:72px minmax(0,1fr);gap:0 24px;align-items:center}
.dict-head .title img{width:72px;height:72px}
.dict-head h1{font-size:clamp(2.25rem,1.7rem + 2vw,3rem)}
.dict-head .chips{grid-column:1/-1;margin-top:24px}
.dict-head .lede{grid-column:1/9;margin-top:24px}
.dict-head .native{grid-column:1/9;margin-top:8px;color:var(--ink-3)}
.setup-step{display:grid;gap:12px}
.setup-step+.setup-step{margin-top:8px}
.step-label{display:flex;align-items:center;gap:10px;font-weight:600}
.step-label b{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--ink);color:var(--on-ink);font-size:.75rem;font-variant-numeric:tabular-nums}
.picker-tabs{display:grid;grid-template-columns:repeat(auto-fit,minmax(124px,1fr));gap:8px}
.picker-tabs button{position:relative;display:flex;align-items:center;gap:8px;height:48px;padding:0 10px 0 8px;border-radius:10px;border:1px solid var(--rule-strong);background:var(--surface);color:var(--ink);font:500 .875rem/1 var(--sans);white-space:nowrap;text-align:left;cursor:pointer;transition:border-color .15s,background-color .15s}
.picker-tabs button:hover{background:var(--hover)}
.picker-tabs .logo{width:28px;height:28px;padding:4px;border-radius:6px}
.picker-tabs .check{position:absolute;top:-8px;right:-8px;width:20px;height:20px;padding:3px;border-radius:50%;background:var(--ink);color:var(--on-ink);stroke-width:3;opacity:0;transform:scale(.6);transition:opacity .15s,transform .2s var(--ease)}
.picker-tabs button[aria-selected="true"]{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.picker-tabs button[aria-selected="true"] .check{opacity:1;transform:none}
.guides{display:grid;gap:16px}
.guide{padding:24px}
.guide-head{display:flex;align-items:center;gap:12px}
.guide-head h2,.guide-head h3{font:600 1.375rem/1.2 var(--serif);letter-spacing:-0.01em}
.guide .plan{margin-top:12px;font-size:.875rem;color:var(--ink-3)}
.is-tabbed .guide-head{display:none}
.is-tabbed .guide .plan{margin-top:0}
.ui-steps{list-style:none;counter-reset:s;margin:16px 0 0;padding:0}
.ui-steps>li{counter-increment:s;display:grid;grid-template-columns:36px minmax(0,1fr);align-items:baseline;padding:6px 0;line-height:1.9;color:var(--ink-2)}
.ui-steps>li::before{content:counter(s);display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;border:1px solid var(--rule-strong);font-size:.75rem;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
.ui-steps b{padding:1px 6px;white-space:nowrap;-webkit-box-decoration-break:clone;box-decoration-break:clone;border-radius:5px;border:1px solid var(--rule-strong);border-bottom-width:2px;background:var(--surface);color:var(--ink);font-weight:500;font-size:.875rem;line-height:1.6}
.snippet{margin-top:12px}
.snippet figcaption{margin-bottom:6px;font:500 .8125rem/1.4 var(--mono);color:var(--ink-3)}
.snippet pre,.prose .snippet pre{margin-top:0}
.other-client{font-size:.875rem;color:var(--ink-3)}
.prompts{list-style:none;margin:0;padding:0}
.prompts li:first-child{padding-top:4px}
.prompts li{padding:14px 0;border-bottom:1px solid var(--rule);font-family:var(--serif);font-size:1.125rem}
.entry{padding:28px}
.entry .ask{font-size:.875rem;color:var(--ink-3);margin-bottom:16px}
.entry .headword{font:600 2.75rem/1 var(--serif);letter-spacing:-0.02em}
.entry .gram{margin-top:10px;color:var(--ink-3);font-size:.9375rem}
.entry .gram i{font-family:var(--serif);font-size:1.05em}
.entry ol{list-style:none;margin:20px 0 0;padding:0;display:grid;gap:16px}
.entry li{display:grid;grid-template-columns:2.6em minmax(0,1fr);font-size:.9375rem;line-height:1.55}
.entry li>b{font-weight:600;font-variant-numeric:tabular-nums}
.entry .ex{color:var(--ink-2);font-family:var(--serif);font-style:italic;font-size:1.05em}
.entry .tr{color:var(--ink-3)}
.entry .tr span{color:var(--ink)}
.entry .src{margin-top:20px;padding-top:16px;border-top:1px solid var(--rule);font-size:.8125rem;color:var(--ink-3)}
.raw{border-top:1px solid var(--rule);border-bottom:1px solid var(--rule)}
.raw summary{font-weight:500;color:var(--ink-2)}
.raw pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:520px;margin-bottom:20px}
`;

const DOCS = `
.docs{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gutter);padding-top:56px}
.docs-nav{grid-column:1/4;position:sticky;top:24px;align-self:start}
.docs-nav .label{font:600 .75rem/1.4 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);margin:0 0 12px}
.docs-nav ul{list-style:none;margin:0;padding:0;display:grid;gap:2px;border-left:1px solid var(--rule)}
.docs-nav a{display:block;padding:6px 0 6px 16px;margin-left:-1px;border-left:2px solid transparent;color:var(--ink-2);text-decoration:none;font-size:.9375rem}
.docs-nav a:hover{color:var(--ink)}
.docs-nav a[aria-current]{border-left-color:var(--ink);color:var(--ink);font-weight:600}
.prose{grid-column:4/12;min-width:0;max-width:72ch}
.prose h1{font-size:2.5rem}
.prose .lede{margin-top:16px}
.prose h2{font-size:1.625rem;margin:56px 0 0;scroll-margin-top:24px}
.prose h3{margin:32px 0 0}
.prose p,.prose ul,.prose ol,.prose pre,.prose .table-scroll,.prose dl,.prose .quote{margin-top:16px}
.prose ul,.prose ol{padding-left:1.2em;display:grid;gap:6px}
.prose li::marker{color:var(--ink-3)}
.prose pre{white-space:pre-wrap;overflow-wrap:anywhere}
.prose .guides{margin-top:32px}
.prose .guide-head h2{margin:0;font-size:1.375rem}
.prose .ui-steps{padding:0}
.prose .updated{margin-top:48px;font-size:.875rem;color:var(--ink-3)}
.next{display:flex;justify-content:space-between;gap:16px;margin-top:64px;padding-top:24px;border-top:1px solid var(--rule)}
.next a{display:grid;gap:2px;text-decoration:none;padding:12px 16px;border-radius:10px;border:1px solid var(--rule)}
.next a:hover{border-color:var(--rule-strong);color:var(--ink)}
.next small{color:var(--ink-3);font-size:.8125rem}
.next a:last-child{text-align:right;margin-left:auto}
.page-top{padding-top:72px}
`;

const RESPONSIVE = `
@media (max-width:960px){
:root{--gutter:24px;--section:64px}
.hero{padding-top:56px;row-gap:48px}
.hero-copy,.shelf{grid-column:1/-1}
.shelf{max-width:560px}
.section-head,.section-body{grid-column:1/-1}
.dict-head .title,.dict-head .lede,.dict-head .native{grid-column:1/-1}
.docs-nav{grid-column:1/-1;position:static;margin-bottom:32px}
.docs-nav ul{display:flex;flex-wrap:wrap;gap:4px 20px;border-left:0}
.docs-nav a{padding:6px 0;border-left:0;margin-left:0}
.docs-nav a[aria-current]{box-shadow:inset 0 -2px 0 var(--ink)}
.prose{grid-column:1/-1}
.foot-grid .about{grid-column:1/-1}
.foot-grid nav:nth-of-type(1){grid-column:1/7}
.foot-grid nav:nth-of-type(2){grid-column:7/13}
}
@media (max-width:600px){
:root{--gutter:20px;--section:56px}
.site-nav .gh-label{display:none}
.site-nav .nav-dicts{display:none}
.shelf{gap:12px}
.facts{grid-template-columns:minmax(0,1fr)}
.dict-row{grid-template-columns:48px minmax(0,1fr);gap:4px 16px}
.dict-row .tile,.ghost-tile{width:48px;height:48px}
.dict-row .end{grid-column:1/-1;grid-row:auto;margin-top:12px;justify-content:space-between}
.dict-head .title{grid-template-columns:56px minmax(0,1fr);gap:0 16px}
.dict-head .title img{width:56px;height:56px}
.guide,.entry{padding:20px}
.picker-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}
.endpoint{flex-wrap:wrap;padding:4px}
.endpoint input{flex-basis:100%;padding:9px 12px}
.endpoint .button{flex:1}
.next{flex-direction:column}
.next a:last-child{text-align:left;margin-left:0}
}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none !important}}
`;

export const STYLES = [
  FONT_FACES,
  TOKENS,
  BASE,
  CHROME,
  COMPONENTS,
  SECTIONS,
  HOME,
  DICTIONARY,
  DOCS,
  RESPONSIVE,
]
  .map((block) => block.trim())
  .join("\n");
