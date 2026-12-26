import { app } from '../../scripts/app.js'
import { api } from '../../scripts/api.js'
const CSS=":host {\n  --bg:#0c1017; --panel:#151b25; --base:#10151e; --button:#202936;\n  --line:#2a3545; --raised:#384659; --ink:#e8edf5; --sub:#afbdd0; --muted:#91a1b7;\n  --mint:#70e3c6; --dim:#1a3838; --mono:\"Cascadia Mono\",Consolas,monospace;\n  display:block; width:100%; height:100%; min-width:0; min-height:0; box-sizing:border-box;\n  color-scheme:dark; color:var(--ink); font:14px/1.45 \"Segoe UI\",\"Microsoft YaHei UI\",\"PingFang SC\",sans-serif;\n  font-weight:400; font-variant-numeric:tabular-nums; letter-spacing:0; text-align:left;\n  container-type:inline-size; isolation:isolate; user-select:none; -webkit-font-smoothing:antialiased;\n}\n*,*::before,*::after { box-sizing:border-box; scrollbar-width:thin; scrollbar-color:#394657 transparent }\n[hidden] { display:none!important }\nmain {\n  width:100%; height:100%; min-height:0; position:relative; overflow:hidden;\n  display:grid; grid-template-rows:62px minmax(0,1fr) 244px 56px; gap:10px;\n  padding:0 12px; border:1px solid var(--line); border-radius:13px; background:var(--bg);\n}\n.row,header,.tabs,.guards,.key,.toggle,.logo,#modes,.token,.listrow { display:flex; align-items:center; min-width:0; gap:8px }\n.grow { flex:1 1 0%; min-width:0 }\nb,strong,h3 { font-weight:600; margin:0 }\nb,h3 { font-size:15px; color:var(--ink) }\np { margin:6px 0 12px; line-height:1.68; color:var(--sub); font-size:13px; overflow-wrap:anywhere }\nsmall { color:var(--muted); font-size:12px; white-space:nowrap }\nsvg { width:17px; height:17px; stroke:currentColor; stroke-width:1.7; stroke-linejoin:round; stroke-linecap:round; fill:none; flex:none }\nimg,video { display:block; min-width:0; min-height:0 }\nbutton,input,select,textarea {\n  appearance:auto; font:inherit; font-variant-numeric:tabular-nums; color:inherit;\n  padding:0 10px; margin:0; border-radius:7px; border:1px solid var(--line); background:var(--base);\n  min-width:0; max-width:100%; height:33px; outline:0; transition:background .14s,border-color .14s,color .14s;\n}\nbutton {\n  display:inline-flex; align-items:center; justify-content:center; text-align:center; flex:0 0 auto; gap:6px;\n  white-space:nowrap; background:var(--button); color:#c2cee0; font-size:13px; cursor:pointer; line-height:1.1;\n}\nbutton:has(svg:only-child):not(.primary,.soft,.drop) { padding-inline:8px }\nbutton:hover:not(:disabled) { color:#f4f7ff; background:#2b3749; border-color:#485973 }\nbutton:active:not(:disabled) { background:#354458 }\nbutton.primary { color:#062620; background:var(--mint); border-color:var(--mint); font-weight:650 }\nbutton.primary:hover:not(:disabled) { color:#031c15; background:#a2f6de; border-color:#a2f6de }\nbutton.soft,button.on,button.sel { background:var(--dim); border-color:#28534e; color:#8aebd3 }\nbutton.soft:hover:not(:disabled),button.sel:hover { color:#a5f7e1; background:#214944; border-color:#417e70 }\n[data-act^=\"remove\"]:hover:not(:disabled),.danger { background:#462735; border-color:#724154; color:#ffa9b1 }\nbutton:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible { border-color:var(--mint); box-shadow:0 0 0 2px #62e4bc21 }\nbutton:disabled,input:disabled,select:disabled { opacity:.48; cursor:not-allowed }\ninput,textarea { user-select:text; caret-color:var(--mint) }\ninput::placeholder,textarea::placeholder { color:#7f8fa6; opacity:1 }\ninput:focus,textarea:focus,select:focus { background:#0f1620 }\ntextarea { width:100%; min-height:80px; resize:vertical; padding:12px 14px; font-size:14px; line-height:1.7; overscroll-behavior:contain; overflow-wrap:anywhere }\ninput[type=\"checkbox\"],input[type=\"range\"] { accent-color:var(--mint); cursor:pointer }\ninput[type=\"checkbox\"] { width:16px; height:16px; flex:none }\nselect { cursor:pointer; text-overflow:ellipsis; padding:0 7px }\nlabel { display:grid; min-width:0; gap:6px; color:var(--sub); font-size:13px }\nlabel input,label select { color:var(--ink); width:100%; font-size:14px }\n.toggle { position:relative; gap:9px; cursor:pointer; min-height:28px; font-size:14px; color:#d2dce8 }\n.toggle input { position:absolute; opacity:0; left:0; width:32px; height:20px; margin:0 }\n.toggle span { flex:0 0 32px; height:18px; border-radius:20px; background:#3c485c; padding:3px }\n.toggle span::before { content:\"\"; display:block; width:12px; height:12px; border-radius:50%; background:#d4dce7; transition:transform .16s }\n.toggle input:checked+span { background:var(--mint) }\n.toggle input:checked+span::before { transform:translateX(14px); background:#0c2821 }\n.toggle input:focus-visible+span { outline:2px solid white; outline-offset:2px }\n.wide { width:100% }\nheader { position:relative; justify-content:space-between; gap:16px; padding:6px 5px 0 }\n.logo {\n  flex:none; gap:0; color:var(--mint); font-family:\"Microsoft YaHei UI\",\"Microsoft YaHei\",sans-serif;\n  font-weight:700; font-size:19px; letter-spacing:1.5px; line-height:1.25; white-space:nowrap;\n}\n.logo svg { color:inherit; width:42px; height:35px; margin-right:7px; stroke-width:1.65 }\n.logo span { font:inherit; color:inherit; letter-spacing:inherit }\n.logo i { height:16px; width:1px; background:#546674; margin:0 10px 0 8px; flex:none }\n.title { width:clamp(128px,17%,300px); padding-inline:12px; background:transparent; border-color:transparent; font-weight:500; font-size:15px; text-overflow:ellipsis }\n.title:hover,.name:hover { border-color:var(--line); background:var(--panel) }\nheader .row { gap:6px }\nheader .row button { background:transparent; border-color:transparent; height:34px; font-size:14px }\nheader [data-act=\"project\"] { margin-left:8px }\n#modes { margin-right:auto; margin-left:auto; gap:4px; background:#161e29; padding:4px; border-radius:10px; border:1px solid #253243 }\n#modes button { border:0; height:33px; color:var(--sub); font-weight:500; background:transparent; font-size:14px; padding:0 22px }\n#modes button:hover { background:#232e3d }\n#modes button.sel { background:#245049; color:#a2f9e2; font-weight:600 }\n#modes [data-act=\"mode:retake\"].sel { background:#543a34; color:#ffbf9a }\n.desk { display:grid; grid-template-columns:250px minmax(0,1fr) 390px; gap:10px; min-height:0 }\naside,.screen,#editor,.timeline { min-height:0; min-width:0; background:var(--panel); border:1px solid var(--line); border-radius:11px; overflow:hidden }\n#pool,#editor { display:flex; height:100%; flex-direction:column; gap:11px; padding:13px 14px }\n#pool>.row:first-child,#editor>.row:first-child { min-height:33px }\n.pool-tools { gap:5px }\n.pool-tools button { padding:0 7px; gap:3px }\n.pool-tools .clear-pool { font-size:12px; color:#e9b1b4; background:transparent; border-color:#533e4b }\n.pool-tools .clear-pool:hover:not(:disabled) { color:#ffd3d5; background:#462735; border-color:#724154 }\n@container (max-width:1180px) {\n .pool-tools button { padding:0 5px }\n .pool-tools b { font-size:14px }\n}\n.tabs { gap:16px; border-bottom:1px solid var(--line); padding:0 1px }\n.tabs button { flex:1; padding:0 0 8px; height:34px; border-radius:0; background:none; color:var(--muted); border:none; border-bottom:2px solid transparent; font-size:14px }\n.tabs button.sel,.tabs button:hover:not(:disabled) { background:none; color:var(--mint); border-bottom-color:var(--mint) }\n.tabs button:not(.sel):hover { color:var(--ink); border-bottom-color:var(--raised) }\n.assets { flex:1; display:grid; grid-template-columns:minmax(0,1fr); align-content:start; gap:9px; min-height:0; overflow:auto; overscroll-behavior:contain }\n.assets.pics { grid-template-columns:repeat(2,minmax(0,1fr)) }\narticle { min-width:0; padding:4px; border-radius:8px; border:1px solid var(--line); background:#10151d }\narticle.included { border-color:#3c716a }\narticle:hover { border-color:#80cab8 }\n.thumb { position:relative; height:64px; background:#1c2532; display:grid; place-items:center; border-radius:5px; overflow:hidden; cursor:pointer }\n.thumb>svg { width:26px; height:26px; color:#94afcb }\n.pics .thumb { height:auto; aspect-ratio:1.12 }\n.thumb img { width:100%; height:100%; object-fit:cover; object-position:center 25%; position:absolute; inset:0 }\n.thumb span,.corner { position:absolute; left:5px; bottom:5px; background:#091019d9; color:#e3edfa; border-radius:4px; padding:2px 5px; font:11px/1.35 var(--mono); pointer-events:none }\n.thumb .close { position:absolute; top:3px; right:3px; background:#090e17cb; border:0; padding:0!important; width:22px; height:22px; opacity:0 }\narticle:hover .close,.close:focus-visible { opacity:1 }\n.caption { font-size:12px; color:#c7d2e3; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin:6px 2px }\narticle .row { gap:3px }\narticle .row button { padding:0 4px; height:25px; font-size:12px; border-radius:5px; gap:2px }\narticle .row button:first-child { flex:1 1 auto }\narticle .row button svg { width:13px; height:13px }\narticle .row button:last-child { background:transparent; border:0; color:var(--muted) }\n.drop { grid-column:1/-1; flex-direction:column; gap:9px; min-height:87px; height:auto; font-size:13px; color:#adc0d4; border:1px dashed #42546a; border-radius:9px; background:#141e2a; padding:16px }\n.drop:only-child { min-height:170px }\n.drop svg { color:var(--mint); width:24px; height:24px; stroke-width:1.5 }\n.poolbottom { border-top:1px solid var(--line); padding-top:12px }\n.poolbottom p { margin:8px 0 0; color:var(--muted); font-size:12px }\n.screen { display:grid; grid-template-rows:49px minmax(0,1fr) 49px 52px 48px }\n.monitor,.source,.transport { padding:0 13px; gap:7px }\n.monitor b { margin-right:7px }\n#switches { gap:3px }\n#switches button { height:26px; background:transparent; border-color:transparent; padding:0 9px; font-size:13px }\n#switches .sel,#switches button:hover { color:#e2ebf8; background:#293545; border-color:#344257 }\n#format,#length,#clock,.gen,#editbar strong { font-family:var(--mono); font-size:13px; white-space:nowrap }\n#format,#length { color:var(--muted); white-space:pre }\n#player { position:relative; overflow:hidden; isolation:isolate; background:#070b11; border-block:1px solid #283142; display:grid; place-items:center }\n#player video,#player img { position:absolute; inset:0; width:100%; height:100%; object-fit:contain }\n#empty { position:absolute; inset:0; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:9px; color:#96a9bf; font-size:14px; text-align:center; padding:18px; background:radial-gradient(ellipse at 50% 85%,#182c3a60,transparent 80%),#090e16 }\n#empty svg { width:42px; height:42px; stroke-width:1.2; color:#66879c }\n#empty b { font-size:16px; color:#d0ddeb }\n#empty p { margin:0 }\n.corner { left:12px; top:12px; bottom:auto; font-size:12px; padding:4px 8px; border:1px solid #53627854; border-radius:5px; max-width:90%; text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.corner:empty { display:none }\n.transport { gap:5px }\n.transport button { height:30px; padding:0 7px; border-color:transparent; background:transparent }\n.transport button.on { color:var(--mint); background:var(--dim) }\n.transport .primary { width:31px; height:31px; border-radius:50%; padding:0 }\n.transport .primary svg,[data-act=\"run\"] svg { fill:currentColor; width:15px; height:15px }\n.transport button.primary { background:#70e3c6; color:#0c2624 }\n.transport button.sel { background:#234442; color:#a2f6de }\n.chip img { border-radius:3px }\n.chip strong { white-space:nowrap }\n#clock { color:#d2dee9; padding:0 6px; font-size:13px }\n#scrub { flex:1; min-width:45px; margin:0 7px; padding:0; height:4px; background:#2a394b; border:0; box-shadow:none }\n#filmstrip { display:flex; align-items:stretch; gap:6px; overflow:auto hidden; padding:1px 13px 5px; scroll-snap-type:x proximity }\n.chip { position:relative; min-width:92px; display:flex; gap:6px; flex:1 0 auto; height:100%; color:var(--sub); font-size:12px; border:1px solid var(--line); border-radius:6px; background:#19212d; overflow:hidden; scroll-snap-align:start }\n.chip::after { content:\"\"; position:absolute; inset:0 0 auto; height:2px; background:var(--c,var(--mint)); opacity:.62 }\n.chip.sel,.chip.active { color:var(--c,var(--mint)); background:color-mix(in srgb,var(--c,var(--mint)) 10%,#121922); border-color:var(--c,var(--mint)) }\n.chip strong,.chip b { font:600 13px var(--mono); color:var(--c,var(--mint)) }\n.chip img { max-width:46px; height:100%; object-fit:cover }\n.source { border-top:1px solid #263041 }\n.source button { height:29px }\n#src,#status { text-overflow:ellipsis; white-space:nowrap; overflow:hidden; color:var(--sub); font-size:13px }\n.gen { font-size:17px; font-weight:700; letter-spacing:.5px }\n.name { background:transparent; border-color:transparent; font-size:14px }\n#editor .tabs { gap:12px }\n#editor .tabs button { flex:1 1 auto }\n.refs { min-height:30px; display:flex; align-items:center; gap:5px; flex-wrap:wrap; max-height:78px; overflow:auto }\n.token { color:#bbd0e6; height:32px; border-radius:6px; background:#202a39; border:1px solid #354455; padding:2px; gap:4px; cursor:grab }\n.token img { width:25px; height:25px; object-fit:cover; object-position:center 25%; border-radius:4px }\n.token button,.token button:has(svg:only-child) { padding:0 3px; height:25px; font-size:12px; border:none; background:transparent; color:inherit }\n.token button svg { width:13px; height:13px; color:var(--muted) }\n#script { flex:1; height:auto; resize:none; background:#0e141e; border-radius:8px; padding:13px; font-size:14px; line-height:1.76 }\n.actions { gap:5px }\n.actions button { font-size:12px; height:29px; padding:0 7px; gap:3px }\n.actions svg { width:14px; height:14px }\n.box { background:#111822; padding:14px; border-radius:8px; border:1px solid #2a3545; overflow:auto; min-height:0; overscroll-behavior:contain }\n.box h3 { color:#d3deec }\n.box>.wide { margin-top:7px }\n.key { gap:12px; margin-top:14px }\n.key img,.key>svg { width:74px; height:74px; object-fit:cover; border:1px solid var(--line); background:#1f2834; border-radius:6px }\n.key>svg { padding:22px; color:#8396aa }\n.key label { flex:1 }\n.guards { background:#1f2a36; margin:14px 0 5px; color:#b3c6d9; justify-content:space-between; border-radius:7px; overflow:hidden; text-align:center; font-size:12px }\n.guards span { padding:0 9px }\n.guards strong { flex:1; display:block; padding:8px; color:#99eed5; background:#21423f; font-size:14px }\n.timeline { display:grid; grid-template-rows:47px minmax(0,1fr) 51px }\n#tools,#editbar { padding:0 15px; gap:7px }\n#tools button { height:28px; padding-inline:10px }\n#tools b { margin-right:4px }\n#tools [data-act=\"zoomout\"] { margin-left:10px }\n#scroll { margin:0 15px; overflow:auto hidden; overscroll-behavior:contain; background:#0f151e; border:1px solid #2b3543; border-radius:7px }\n#tracks { display:grid; grid-template-rows:31px minmax(0,1fr) 32px; gap:4px; height:100%; position:relative; touch-action:none; overflow:hidden }\n.lane,.ruler,.vtrack { position:relative; min-width:0 }\n.ruler { background:repeating-linear-gradient(to right,#394655 0 1px,transparent 1px 16px) left bottom/100% 5px no-repeat,#111822; cursor:ew-resize; border-bottom:1px solid #223043 }\n.ruler span { position:absolute; top:3px; padding:0 0 0 6px; color:#95a8be; font:12px/20px var(--mono); pointer-events:none }\n.ruler span::before { content:\"\"; position:absolute; height:11px; width:1px; background:#536479; top:17px; left:0 }\n.cut {\n  position:absolute; top:0; bottom:0; overflow:hidden; white-space:nowrap;\n  display:flex; flex-direction:column; align-items:flex-start; justify-content:center; gap:3px;\n  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 36%,#232e3e),inset 3px 0 var(--c);\n  border-radius:6px; background:color-mix(in srgb,var(--c) 13%,#121a25); cursor:pointer;\n}\n.cut strong,.cut>span:not(.over) { position:relative; margin-left:calc(var(--over) + 14px); width:max(0px,100% - var(--over) - 28px); text-overflow:ellipsis; overflow:hidden; pointer-events:none; font-size:13px }\n.cut strong { color:var(--c); font-size:14px; letter-spacing:.45px }\n.cut>span:not(.over) { color:#bdcbdc; font-size:12px }\n.cut.active,.cut.adjust { box-shadow:inset 0 0 0 2px var(--c),inset 3px 0 var(--c); background:color-mix(in srgb,var(--c) 23%,#101722) }\n.cut:hover { outline:1px solid var(--c); outline-offset:-1px }\n.over { position:absolute; inset:0 auto 0 0; width:var(--over); background:repeating-linear-gradient(-55deg,#d5f1ff40 0 2px,transparent 2px 6px); pointer-events:none }\n.cut i { position:absolute; z-index:8; right:0; top:0; height:100%; width:min(14px,34%); cursor:ew-resize; border-radius:0 6px 6px 0 }\n.cut i::before { content:\"\"; position:absolute; top:23%; bottom:23%; width:3px; border-radius:3px; right:34%; background:var(--c); opacity:.95 }\n.cut i:hover,.cut.adjust i { background:color-mix(in srgb,var(--c) 38%,#101722) }\n.vtrack { background:#1b2430; border-top:1px dashed #344155; font-size:12px; color:var(--muted); line-height:31px; text-align:center; overflow:hidden }\n.clip { position:absolute; inset-block:0; padding:0 9px; text-align:left; color:#c4dff7; background:#223f56; border-right:1px solid #89b4ce; cursor:pointer; text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.clip:hover { background:#2c516b }\n.clip svg { margin-right:6px; width:14px; height:14px; vertical-align:middle }\n#head { position:absolute; z-index:6; inset:0 auto 0 0; width:2px; margin-left:-1px; background:#ff7782; pointer-events:none; box-shadow:0 0 4px #04060b80 }\n#head::before { content:\"\"; position:absolute; width:13px; height:14px; left:-5.5px; top:0; background:#ff7782; clip-path:polygon(0 0,100% 0,100% 65%,50% 100%,0 65%) }\n#head::after { content:\"\"; position:absolute; pointer-events:auto; cursor:ew-resize; inset:0 -7px 34px }\n#tracks:is(.scrubbing,.adjusting),#tracks:is(.scrubbing,.adjusting) * { cursor:ew-resize!important }\n#tracks.scrubbing #head { opacity:0 }\n#dropLine,#dropTime { z-index:11; position:absolute; pointer-events:none }\n#dropLine { top:0; bottom:0; width:2px; margin-left:-1px; background:currentColor; box-shadow:0 0 0 1px #050a11ab,0 0 9px #0009 }\n#dropLine::before,#dropLine::after { content:\"\"; position:absolute; left:-5px; height:5px; width:12px; background:currentColor; border-radius:1px }\n#dropLine::after { bottom:0 }\n#dropTime { top:2px; padding:3px 9px; border:1px solid currentColor; border-radius:5px; background:#080f19; white-space:pre; font:600 13px/18px var(--mono),\"Microsoft YaHei UI\",sans-serif; box-shadow:0 2px 6px #030811aa }\n#editbar { gap:22px }\n#editbar strong { font-size:15px }\n#editbar label { display:flex; align-items:center; gap:9px; white-space:nowrap }\n#editbar input,#editbar select { width:93px; height:29px; font-size:13px; padding:0 7px }\n#editbar>span { font:13px var(--mono); color:var(--sub) }\nfooter { padding:0 4px 10px; gap:12px!important }\n#lamp { width:8px; height:8px; flex:none; background:var(--mint); box-shadow:0 0 0 4px #62d5b816; border-radius:50% }\n#lamp.warn { background:#ffad7a; box-shadow:0 0 0 4px #ffad7a18 }\n#lamp.warn+#status { color:#ffbc9e }\nfooter button { height:37px; font-size:14px; padding:0 18px }\nfooter button.primary { min-width:144px; font-size:15px; gap:10px }\n#modal { position:absolute; z-index:100; inset:0; display:grid; grid-template: minmax(0,1fr)/minmax(0,1fr); place-items:center; padding:22px; background:#040912c9 }\n.dialog { display:flex; flex-direction:column; min-width:0; min-height:0; width:min(650px,95%); max-width:96%; max-height:96%; border:1px solid #43546b; border-radius:13px; background:#171f2b; overflow:hidden; box-shadow:0 14px 48px #01050a55 }\n.dialog>.row { padding:13px 19px; border-bottom:1px solid #303c4e; flex:none }\n.dialog>.row b { font-size:17px }\n.dialog .body { padding:18px 21px; overflow:auto; min-height:0; overscroll-behavior:contain }\n.dialog .body>.row { margin-block:9px }\n.dialog .body textarea { min-height:260px; height:410px; max-height:62vh; padding:15px; font-size:15px; line-height:1.8 }\n.dialog:has(.body textarea) { width:min(920px,95%) }\n.dialog img { max-width:100%; max-height:350px; object-fit:contain }\n.dialog audio { width:100% }\n.dialog p { font-size:14px }\n.dialog h3 { margin-block:8px }\n.dialog .body,.dialog .body *:not(button,svg,path) { user-select:text }\n.stack { display:flex; flex-direction:column; min-width:0; gap:12px }\n.form2 { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:11px 15px; min-width:0 }\n.form2>.wide { grid-column:1/-1 }\n.listrow { padding:10px 12px; min-height:43px; border:1px solid #304054; border-radius:7px; background:#131b25; white-space:normal; text-align:left; flex-wrap:wrap; overflow-wrap:anywhere }\n.listrow+.listrow { margin-top:7px }\n.listrow img { width:56px; height:49px; object-fit:cover; border-radius:5px }\nbutton.listrow,.listrow[data-act] { width:100%; cursor:pointer; justify-content:flex-start }\n.listrow[data-act]:hover { border-color:#51796e; background:#20383b }\n.listrow .grow { overflow-wrap:anywhere }\n.listrow small { white-space:normal }\n.warn { color:#f7b38f }\n@container (max-width:1340px) {\n .desk { grid-template-columns:232px minmax(0,1fr) 363px }\n #pool,#editor { padding:11px }\n .screen { grid-template-rows:45px minmax(0,1fr) 45px 48px 46px }\n .transport,.monitor,.source { padding-inline:10px }\n #modes button { padding:0 17px }\n header { gap:8px }\n #format { font-size:12px }\n #editor .tabs { gap:5px }\n .actions button { padding-inline:5px }\n}\n@container (max-width:1130px) {\n .desk { grid-template-columns:205px minmax(0,1fr) 326px }\n #format,#editbar small,.actions small { display:none }\n #pool,#editor { padding:8px }\n #modes button { padding-inline:11px }\n .title { width:140px }\n .assets.pics { grid-template-columns:minmax(0,1fr) }\n .tabs { gap:6px }\n #editbar { gap:10px }\n}\n\n:host(:fullscreen){height:100vh!important;width:100vw!important;background:#10151e}main{min-width:1050px;min-height:830px}#filmstrip{position:relative}.dialog .form2>*{min-width:0} .dialog .body{overflow:auto}.body .listrow{min-height:54px}.token{max-width:100%} #player{cursor:pointer} .desk{min-height:0} #src{white-space:nowrap;text-overflow:ellipsis;overflow:hidden} .listrow small{overflow-wrap:anywhere} .listrow .grow{min-width:100px} .dialog .row{flex-wrap:wrap}"
const monitorCSS=`
header .row button.utility {
  padding:0 15px; gap:7px; border-radius:18px; font-weight:600; color:#f6faff;
  background:linear-gradient(#39495e,#273549); border-color:#596b82;
  box-shadow:inset 0 1px #ffffff18,0 2px 4px #0002; transition:filter .15s,transform .15s;
}
header .row button.utility svg { color:#b7dcff; width:16px; height:16px; stroke-width:1.8 }
header .row button.utility[data-act=settings] { background:linear-gradient(#197ee7,#0961c8); border-color:#4195f5 }
header .row button.utility[data-act=settings] svg { color:white }
header .row button.utility:hover { filter:brightness(1.16) }
header .row button.utility:active { transform:scale(.97); filter:brightness(.93) }
header .row button.utility:focus-visible { outline:2px solid #9dd3ff; outline-offset:2px }
.dialog:has(.settings) { width:min(676px,95%) }
.dialog:has(.settings)>.row,.dialog:has(.settings)>.body { padding-inline:31px }
.settings .form2 { column-gap:18px }
#liveInfo { padding:0 15px; gap:14px; font-size:13px; color:var(--sub); white-space:nowrap }
#liveInfo strong { font-size:13px; color:var(--mint) }
#liveInfo progress { appearance:none; border:0; height:4px; background:#29384a; border-radius:4px; overflow:hidden; accent-color:var(--mint) }
#liveInfo progress::-webkit-progress-bar { background:#29384a }
#liveInfo progress::-webkit-progress-value { background:var(--mint); border-radius:4px }
#switches [data-act="preview:live"].sel { background:#1e413e; color:#98efda; border-color:#32605b }
#player.live { cursor:default }
@container (max-width:1240px) { #format { display:none } }
@container (max-width:1130px) {
  header .row button.utility { padding-inline:10px }
  #switches button { padding-inline:6px }
}
`
const el=(tag)=>document.createElement(tag), copy=o=>JSON.parse(JSON.stringify(o))
const E=x=>String(x??"").replace(/[&<>"']/g,k=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[k]))
const num=(x,min,max,init=min)=>Math.min(max,Math.max(min,Number.isFinite(+x)?+x:init))
const sec=f=>(f/24).toFixed(3), pad=n=>String(n).padStart(2,"0")
const tc=f=>`${pad(Math.floor(f/1440))}:${pad(Math.floor(f/24)%60)}:${pad(f%24)}`
const align=f=>5+17*num(Math.round((f-5)/17),0,211)
const legal=x=>x===0||x===1||(x>=5&&(x-5)%17===0)
const uid=()=>"sc"+Date.now().toString(36)+Math.random().toString(36).slice(2,8)
const label=i=>"GEN "+pad(i+1)
const hues=['#67dec6','#a5a1ff','#ffac81','#7ec7fd','#f698bb','#dfc473']
const hue=i=>hues[i%hues.length]
const pathUrl=file=>{
 const m=String(file).replace(/\\/g,"/").match(/^(?:(input|output):)?(.*)$/)
 const path=m[2].split("/"),filename=path.pop()
 return api.apiURL("/view?"+new URLSearchParams({type:m[1]||"input",subfolder:path.join("/"),filename}))
}
const option=(pairs,v)=>pairs.map(item=>{const [key,text]=Array.isArray(item)?item:[item,item];return `<option value="${E(key)}" ${String(key)===String(v)?"selected":""}>${E(text)}</option>`}).join('')
const icons={
 notes:"M5 3H19V21H5ZM9 8H15M9 12H15M9 16H12",
 play:"M7 4L20 12L7 20Z",pause:"M8 5V19M16 5V19",prev:"M6 5V19M19 5L8 12L19 19Z",next:"M18 5V19M5 5L16 12L5 19Z",
 plus:"M12 5V19M5 12H19",minus:"M5 12H19",x:"M6 6L18 18M6 18L18 6",down:"M5 10L12 17L19 10M12 17V3M4 18V21H20V18",
 upload:"M5 10L12 3L19 10M12 3V17M4 17V21H20V17",undo:"M4 11L9 6M4 11L9 16M4 11H14Q21 11 20 19",
 redo:"M20 11L15 6M20 11L15 16M20 11H10Q3 11 4 19",expand:"M4 10V4H10M14 4H20V10M4 14V20H10M14 20H20V14",
 film:"M3 5H21V19H3ZM7 5V19M17 5V19M3 10H7M17 10H21M3 14H7M17 14H21",lock:"M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17",
 tune:"M3 7H7M11 7H21M3 17H13M17 17H21M7 5H11V9H7ZM13 15H17V19H13Z",
 cut:"M9 8L20 18M9 16L20 5M10 7A3 3 0 1 1 4 7A3 3 0 1 1 10 7M10 17A3 3 0 1 1 4 17A3 3 0 1 1 10 17",
 music:"M9 18V6L20 4V16M3 18a3 2 0 1 0 6 0a3 2 0 1 0 -6 0M14 16a3 2 0 1 0 6 0a3 2 0 1 0 -6 0",
 image:"M3 4H21V20H3ZM3 16L9 10L14 15L17 12L21 16M15 8H16",
 loop:"M4 9V6H20L16 2M20 15V18H4L8 22",layers:"M12 3L22 8L12 13L2 8ZM2 12L12 17L22 12M2 16L12 21L22 16",
 check:"M4 12L10 18L20 6",trash:"M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17"
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>`
const btn=(act,name,symbol='',cl='',tip='')=>`<button type=button data-act="${E(act)}" class="${cl}" title="${E(tip||name)}">${symbol?icon(symbol):''}${E(name)}</button>`
const field=(txt,key,v,type="number",extra="")=>`<label>${txt}<input type="${type}" data-field="${key}" value="${E(v)}" ${extra}></label>`
const select=(txt,k,a,v)=>`<label>${txt}<select data-field="${k}">${option(a,v)}</select></label>`
const toggle=(txt,k,v)=>`<label class="toggle"><input type="checkbox" data-field="${k}" ${v?'checked':''}><span></span>${txt}</label>`
const shot=()=>({images:[],audios:[],prompt:"",startFrame:0,endFrame:124})
const telaBudgets=[['auto','自动'],...[6,8,10,11,12,16,24,32].map(n=>[n+'gb',n+' GB'])]
const imageSizes=[['match','保留原比例 · 按画布面积'],['max','保留原比例 · 最大尺寸'],['crop','居中裁剪 · 铺满画布']]
const videoBudgets=[['canvas','原生 · 跟随画布'],['0.23','0.23 MP · 轻量'],['0.50','0.50 MP · 均衡'],['0.75','0.75 MP · 精细']]
function syncVideoTracks(s){
 for(const c of s.timeline.videoClips){
  if(c.referenceManual===true)continue
  if(c.referenceManual==null&&c.referenceWidth&&c.referenceHeight&&(c.referenceWidth!==s.width||c.referenceHeight!==s.height)){
   c.manualWidth=c.referenceWidth;c.manualHeight=c.referenceHeight
  }
  c.referenceManual=false
  c.referenceWidth=s.width;c.referenceHeight=s.height
 }
}
function defaults(){
 return {version:1,title:'未命名分镜',width:1664,height:928,seed:20261212,randomize:true,mode:'all',target:1,master:'',keepAudio:true,blend:0,guard:5,continuity:true,spark:true,telaVramBudget:'auto',telaReuse:false,refSize:'match',videoRefBudget:'canvas',sound:'auto',timeline:{version:10,fps:24,globalPrompt:"",secondPass:false,secondPassModel:"",secondPassHighSteps:2,selection:{start:0,duration:124/24},videoAudioEnabled:true,videoClips:[],images:[],audios:[],segmentConfig:{count:3,activeIndex:0,mode:"timeline",segments:[0,119,238].map(n=>({...shot(),startFrame:n,endFrame:n+124}))}}}
}
function normalized(s){
 const d=defaults()
 if(!s?.timeline?.segmentConfig?.segments?.length) return d
 const t={...d.timeline,...s.timeline},c=t.segmentConfig
 if(!Array.isArray(c.segments)||c.segments.length>64||c.mode!=="timeline")throw Error("导入的项目没有有效时间轴")
 for(const a of ['videoClips','images','audios'])if(!Array.isArray(t[a]))throw Error("素材库格式不兼容")
 c.count=c.segments.length
 c.segments.forEach((x,i)=>{
   const n=x.endFrame-x.startFrame,p=c.segments[i-1]
   if(!Number.isInteger(x.startFrame)||!Number.isInteger(x.endFrame)||n!==align(n)||(!i&&x.startFrame!==0)||(i&&(!(x.startFrame>p.startFrame&&x.endFrame>p.endFrame)||!legal(p.endFrame-x.startFrame))))throw Error("GEN 帧区间无效")
   x.images??=[];x.audios??=[];x.prompt??=""
 })
 c.activeIndex=num(c.activeIndex,0,c.count-1)
 if(!['all','shot','retake'].includes(s.mode))s.mode='all'
 if(s.mode!=='all')c.activeIndex=num(s.target-1,0,c.count-1)
 if(!telaBudgets.some(([key])=>key===s.telaVramBudget))s.telaVramBudget=d.telaVramBudget
 if(!imageSizes.some(([key])=>key===s.refSize))s.refSize=d.refSize
 s.videoRefBudget??=t.videoRefBudget
 if(!videoBudgets.some(([key])=>key===s.videoRefBudget))s.videoRefBudget=d.videoRefBudget
 s.telaReuse=s.telaReuse===true
 s.telaPreview=s.telaPreview!==false
 s.telaNative520=true
 s.telaReblock=s.telaReblock!==false
 s.telaLoraModes=typeof s.telaLoraModes==='string'?s.telaLoraModes:''
 return {...d,...s,timeline:t}
}
async function request(url,opts){
 let r=await api.fetchApi(url,opts), data=await r.json()
 if(!r.ok||data.error)throw Error(data.error||`HTTP ${r.status}`)
 return data
}
const post=(url,x)=>request(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(x)})
function filePick(accept,multiple,callback){
 const inp=el("input");inp.type="file";inp.accept=accept;inp.multiple=multiple
 inp.onchange=()=>inp.files?.length&&callback(Array.from(inp.files));inp.click()
}
function releaseNotes(markdown){
 const days=new Map()
 let day
 for(const raw of markdown.split(/\r?\n/)){
  const line=raw.trim(),head=line.match(/^## (\d{4}-\d{2}-\d{2})(?:\s*·\s*(.+))?$/)
  if(head){
   const [,date,title]=head
   if(!days.has(date))days.set(date,{date,title,items:new Set(),notes:[]})
   day=days.get(date)
  }else if(line.startsWith('## '))day=null
  else if(day&&line.startsWith('- '))day.items.add(line.slice(2).trim())
  else if(day&&line.startsWith('> '))day.notes.push(line.slice(2).trim())
 }
 return [...days.values()].filter(d=>d.items.size).sort((a,b)=>b.date.localeCompare(a.date))
}
function saveBlob(obj,name){
 const a=el("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:"application/json"}))
 a.download=name+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}
class Starcut {
 constructor(node,widget,host){
  this.node=node;this.widget=widget;this.host=host
  this.root=host.attachShadow({mode:"open"});this.$=q=>this.root.querySelector(q)
  this.root.innerHTML=`<style>${CSS}${monitorCSS}</style><main>
    <header><b class="logo" aria-label="星轨 H3 导演台"><svg aria-hidden="true" viewBox="0 0 48 40"><circle cx="19.7" cy="22.3" r="13" stroke-width="1.95"/><g transform="rotate(-27 19 22)"><path stroke="#0c1017" stroke-width="4.7" d="M0 22 C0 28.5 38 28.5 38 22"/><path stroke-width="1.95" d="M4 18 C.5 18.85-1.6 20.15-1.6 22 C-1.6 28.75 39.6 28.75 39.6 22 C39.6 20.15 37.5 18.85 34 18"/></g><path fill="currentColor" stroke="none" transform="translate(37.9 5.9) scale(0.58)" d="M0-10C1.6-3.3 3.3-1.6 10 0C3.3 1.6 1.6 3.3 0 10C-1.6 3.3-3.3 1.6-10 0C-3.3-1.6-1.6-3.3 0-10Z"/><path fill="currentColor" stroke="none" transform="translate(43.6 14.3) scale(0.36)" d="M0-10C1.6-3.3 3.3-1.6 10 0C3.3 1.6 1.6 3.3 0 10C-1.6 3.3-3.3 1.6-10 0C-3.3-1.6-1.6-3.3 0-10Z"/><path fill="currentColor" stroke="none" transform="translate(37.3 20.8) scale(0.28)" d="M0-10C1.6-3.3 3.3-1.6 10 0C3.3 1.6 1.6 3.3 0 10C-1.6 3.3-3.3 1.6-10 0C-3.3-1.6-1.6-3.3 0-10Z"/><circle cx="43" cy="25" r="1.04" fill="currentColor" stroke="none"/></svg><span>星轨</span><i aria-hidden="true"></i><span>H3 导演台</span></b>
    <input data-field="title" class="title" maxlength=50 aria-label="项目名"><div id="modes"></div>
    <div class="row">${btn('undo','','undo','','撤销')}${btn('redo','','redo','','重做')}${btn('project','项目','layers','utility')}${btn('settings','设置','tune','utility')}${btn('large','','expand','','放大编辑')}</div></header>
    <div class="desk">
     <aside><div id="pool"></div></aside>
     <section class="screen"><div class="row monitor"><b>监看</b><div id="switches" class="row"></div><span class="grow"></span><span id="format"></span></div>
      <div id="player"><video playsinline preload="metadata"></video><img hidden><div id="empty"></div><div class="corner" id="tag"></div></div>
      <div class="row transport">${btn('prev','','prev','','上一帧')}${btn('play','','play','primary','播放 / 暂停')}${btn('next','','next','','下一帧')}<span id="clock"></span><input type=range id="scrub" min=0 step=1 value=0>${btn('loop','','loop','','循环本段')}${btn("aud","原声")}</div>
      <div class="row" id="liveInfo" hidden><strong></strong><progress aria-label="当前阶段采样进度" class="grow" value="0" max="1"></progress><span></span></div>
      <div id="filmstrip"></div><div class="row source"><span id="src" class="grow"></span>${btn("library","选择成片","film")}${btn("master","导入原片","upload")}</div>
     </section>
     <section id="editor"></section>
    </div>
    <section class="timeline"><div class="row" id="tools"></div><div id="scroll"><div id="tracks"></div></div><div id="editbar" class="row"></div></section>
    <footer class="row"><i id="lamp"></i><span id="status" class="grow"></span><span id="length"></span>${btn("review","检查","check")}${btn("run","加入队列","play","primary")}</footer>
    <div id="modal" hidden></div>
   </main>`
  this.video=this.$('video');this.video.muted=true
  this.zoom=1;this.panel='images';this.tab='prompt';this.frame=0;this.loop=false;this.undo=[];this.redo=[];this.library={movies:[],upscalers:[]}
  this.preview="master";this.picture=0;this.clipId=null;this.mediaEpoch=0
  this.bind();this.reload()
 }
 get t(){return this.s.timeline} get cfg(){return this.t.segmentConfig} get clips(){return this.cfg.segments}
 get i(){return this.cfg.activeIndex} get x(){return this.clips[this.i]} get total(){return this.clips.at(-1).endFrame}
 gap(i=this.i){return i>0&&i<this.clips.length?this.clips[i-1].endFrame-this.clips[i].startFrame:0}
 get length(){return this.x.endFrame-this.x.startFrame}
 get chosen(){return this.s.mode==='all'?this.clips:[this.x]}
 get clip(){return this.t.videoClips.find(c=>c.id===this.clipId)||this.t.videoClips[0]}
 edges(){
  return [this.i?Math.max(this.s.guard,this.gap()):0,this.i<this.clips.length-1?Math.max(this.s.guard,this.gap(this.i+1)):0]
 }
 reload(){
  try{this.s=normalized(JSON.parse(this.widget.value||"{}"))}catch(e){this.message(e.message,true);return}
  this.undo=[];this.redo=[];this.frame=this.x.startFrame;this.resetMonitor()
  this.render();this.commit(false);this.message("项目已载入    ·    "+this.clips.length+" 个 GEN    ·    24 fps")
 }
 commit(mark=true){
  syncVideoTracks(this.s)
  this.cfg.count=this.clips.length;this.t.selection={start:this.x.startFrame/24,duration:this.length/24}
  if(this.s.mode!=='all')this.s.target=this.i+1
  delete this.s.queuedSeed;this.widget.value=JSON.stringify(this.s)
  if(mark){this.node.setDirtyCanvas?.(true,true);app.graph?.change?.()}
 }
 history(){
  const b=JSON.stringify(this.s);if(this.undo.at(-1)!==b){this.undo.push(b);if(this.undo.length>40)this.undo.shift()}
  this.redo=[]
 }
 changed(what="已更新"){
  this.commit();this.render();this.message(what)
 }
 message(text,warning=false){
  this.$("#status").textContent=text;this.$("#status").title=text;this.$("#lamp").classList.toggle('warn',warning)
 }
 render(){
  const s=this.s
  this.$(".title").value=s.title
  this.$("#modes").innerHTML=[["all","整片生成"],["shot","单段试拍"],["retake","局部返工"]].map(([v,n])=>btn("mode:"+v,n,'',v===s.mode?"sel":"")).join('')
  this.$("#format").textContent=`${s.width} × ${s.height}   /   24 FPS`
  this.$("#length").textContent=`${this.total} 帧    ·    ${sec(this.total)} s`
  this.$('[data-act=run]').innerHTML=icon('play')+({all:`生成 ${this.clips.length} 段`,retake:`返工 ${label(this.i)}`,shot:`试拍 ${label(this.i)}`})[s.mode]
  this.pool();this.editor();this.timeline();this.monitor()
 }
 pool(){
  const list=this.t[this.panel], img=this.panel==='images',vid=this.panel==='videoClips',kind=img?"图片":vid?"视频":"音频"
  this.$("#pool").innerHTML=`<div class="row pool-tools"><b>素材库</b><span class="grow"></span>${btn('clear','清空素材','','clear-pool','清空图片、视频、音频、原片、分段和全部提示词，可撤销')}${btn('add','导入','plus','soft')}</div>
   <div class="tabs">${[['images','图片'],['videoClips','视频'],['audios','声音']].map(([k,n])=>btn('pool:'+k,n+" "+this.t[k].length,'',this.panel===k?'sel':'')).join('')}</div>
   <div class="assets ${img?'pics':''}">${list.map((a,i)=>{
    const order=vid?i:this.x[this.panel].indexOf(a.id)
    return `<article data-asset="${i}" draggable="true" class="${order>=0?'included':''}"><div class="thumb" data-act="view:${i}">${img?`<img src="${E(pathUrl(a.file))}">`:icon(vid?"film":"music")}<span>${img?'P':vid?'V':'A'}${pad(i+1)}</span>${btn("remove:"+i,'','x','close','移出素材库')}</div>
    <div class="caption" title="${E(a.name)}">${E(a.alias||a.name)}</div><div class="row">${vid?btn("view:"+i,"编辑轨道",'','soft'):btn('use:'+i,order>=0?`本段 ${order+1}`:'加入',order>=0?'check':'plus',order>=0?'soft':'')}${btn("asset:"+i,'•••','','','素材设置')}</div></article>`
   }).join('')}<button class="drop" data-act="add">${icon('upload')}拖放或选择${kind}</button></div>
   <div class="poolbottom">${vid?toggle("使用视频原声","videoAudioEnabled",this.t.videoAudioEnabled):btn("share","同步本段"+kind+"至全部 GEN","layers","wide")}
   <p>${vid?'参考视频沿全局时间轴生效，点击片段可剪切。':'点击加入本段，拖动右侧标签调整引用顺序。'}</p></div>`
 }
 editor(){
  const x=this.x,s=this.s,t=this.t
  const tags=['images','audios'].map(k=>x[k].map((id,i)=>{
   const a=t[k].find(b=>b.id===id),n=k==='images'?'Picture':'Audio',locked=a?.audioMode==='locked'
   const index=k==='images'?i+1:x.audios.slice(0,i+1).filter(v=>t.audios.find(q=>q.id===v)?.audioMode!=='locked').length
   return `<span draggable=true data-kind="${k}" data-order="${i}" class="token" title="${E(a?.name)}">${k==='images'&&a?`<img src="${E(pathUrl(a.file))}">`:icon("music")}<button data-act="${locked?'noop':`token:${n}:${index}`}">${locked?'原声锁定':n+' '+index}</button>${btn('unuse:'+k+':'+i,'','x','','移出本段')}</span>`
  }).join('')).join('')
  const [l,r]=this.edges()
  const ret=s.mode==='retake'
  const opts=[['','不指定'],...t.images.map((a,i)=>[a.id,`P${pad(i+1)}  ${a.alias||a.name}`])]
  this.$('#editor').innerHTML=`<div class="row"><b class="gen" style="color:${hue(this.i)}">${label(this.i)}</b><input class="grow name" maxlength=36 data-field="name" placeholder="分镜名称" value="${E(x.name)}">${btn('lock',x.locked?'已锁定':'锁定','lock',x.locked?'on':'')}</div>
  <div class="tabs">${[['prompt','本段提示词'],['global','公共'],['edge','首尾帧'],['fix','返工']].map(([k,n])=>btn('tab:'+k,n,'',this.tab===k?'sel':'')).join('')}</div>
  ${this.tab==='prompt'||this.tab==='global'?`
  <div class="refs">${tags||'<small>从左侧添加参考图或音频</small>'}</div>
  ${this.tab==='global'?toggle('在每段提示词前添加公共内容','prefix',s.prefix):''}
  <textarea id="script" spellcheck=false data-field="${this.tab==='global'?'globalPrompt':'prompt'}" placeholder="${this.tab==='global'?'未开启前置时，作为空白段落的默认提示词':'描述这一段的画面、动作、声音。输入 @ 选择素材。'}">${E(this.tab==='global'?t.globalPrompt:x.prompt)}</textarea>
  <div class="row actions">${btn('mention','@ 引用')}${btn('promptLarge','展开','expand')}${btn('version','版本')}${btn('clone','沿用上段')}<span class="grow"></span><small id="count">${(this.tab==='global'?t.globalPrompt:x.prompt).length} 字</small></div>`:
  this.tab==='edge'?`<div class="box"><h3>位置引导</h3><p>从图片库选取关键帧，不占用 Picture 编号。返工时与原片相接的一侧优先使用原片。</p>
  ${['head','tail'].map((k,i)=>{const a=t.images.find(b=>b.id===x[k]);return `<div class="key">${a?`<img src="${E(pathUrl(a.file))}">`:icon('image')}${select(i?'尾帧':'首帧',k,opts,x[k]||'')}</div>`}).join("")}</div>`:
  `<div class="box"><h3>${ret?'保留原片两端':'局部返工'}</h3><p>只采样 ${label(this.i)}，其余画面沿用原片。保护长度至少覆盖已有重叠。</p>
  <div class="form2">${select("每侧最少保护","guard",[1,5,22,39,56].map(n=>[n,n+' 帧']),s.guard)}${select("内侧羽化","blend",[0,1,2,3,4,5,8,12].map(n=>[n,n?n+' 帧':'关闭']),s.blend)}</div>
  <div class="guards"><span>左 ${l}</span><strong>${Math.max(0,this.length-l-r)} 帧重绘</strong><span>右 ${r}</span></div>
  <p>仅替换第 ${this.x.startFrame+l+1} 至 ${this.x.endFrame-r} 帧，时间轴长度不变。</p>
  ${toggle("保留成片原声","keepAudio",s.keepAudio)}<p>关闭后替换对应区间声音，边缘做 20 ms 淡化。无音轨时保留原声将输出静音。</p>
  ${btn('master','选择返工原片','upload','wide')}${!ret?btn('mode:retake','转到局部返工','','wide soft'):''}</div>`}`
 }
 timeline(){
  const s=this.s,v=this.clips,x=this.x,total=this.total,t=this.t
  this.cancelTimeline?.()
  this.$('#tools').innerHTML=`<b>分镜时间轴</b><small>${v.length} GEN</small><span class="grow"></span>${btn("thumbs","缩略图","image")}${btn("split","切分","cut")}${btn("append","追加","plus")}${btn("duplicate","复制")}${btn("removeGen","删除")}${btn("distribute","批量分段")}${btn("zoomout","","minus","","缩小时间轴")}${btn("zoomin","","plus","","放大时间轴")}${btn("fit","适应")}`
  const tracks=this.$("#tracks");tracks.style.width=this.zoom*100+"%"
  const bound=Math.max(total,...t.videoClips.map(c=>Math.round((c.start+c.duration)*24)))
  this.bound=bound;const pc=f=>(f/bound*100)+"%"
  const tick=Math.max(1,Math.ceil(bound/(24*12*this.zoom)))
  tracks.innerHTML=`<div class="ruler">${Array.from({length:Math.ceil(bound/24/tick)},(_,j)=>`<span style="left:${pc(j*tick*24)}">${pad(Math.floor(j*tick/60))}:${pad(j*tick%60)}</span>`).join('')}</div>
    <div class="lane">${v.map((g,i)=>`<div data-seg="${i}" style="left:${pc(g.startFrame)};width:${pc(g.endFrame-g.startFrame)};--c:${hue(i)};--over:${100*this.gap(i)/(g.endFrame-g.startFrame)}%" class="cut ${this.i===i?'active':''}" title="点击选择 ${label(i)}，拖动预览"><span class="over"></span><strong>${g.locked?'◆ ':''}${label(i)} ${E(g.name)}</strong><span>${sec(g.endFrame-g.startFrame)} s  ·  ${g.endFrame-g.startFrame} 帧${i?'  /  重叠 '+this.gap(i):''}</span><i data-handle="${i}" title="拖动右边缘调整时长"></i></div>`).join('')}</div>
    <div class="vtrack">${t.videoClips.map((c,i)=>`<div class="clip" data-act="video:${i}" style="left:${pc(c.start*24)};width:${pc(c.duration*24)}">${icon('film')}${E(c.name)} ${sec(c.duration*24)} s</div>`).join('')||'<span>＋ 参考视频轨道　·　从素材库导入视频</span>'}</div><div id="head" title="拖动播放头"></div>
    <div id="dropLine" hidden></div><output id="dropTime" hidden></output>`
  const choices=[0,1,5,22,39,56,...[this.gap()].filter(g=>g>56)]
  this.$("#editbar").innerHTML=`<strong style="color:${hue(this.i)}">${label(this.i)}</strong>${field("起点 / 秒","start",sec(x.startFrame),"number",`step="0.001" min=0 ${this.i?'':'disabled'}`)}${field("时长 / 秒","duration",sec(this.length),"number",'min="0.208" step="0.001"')}
   <label>前段重叠<select data-field="overlap" ${this.i?'':'disabled'}>${option(choices.map(n=>[n,n+" 帧"]),this.gap())}</select></label>
   <span class="grow"></span><span>${x.startFrame} → ${x.endFrame} f</span><small>结束 ${sec(x.endFrame)} s</small>`
  this.updateTime()
 }
 // Convert a viewport X into the frame grid, including the Comfy canvas
 // transform and the current horizontal scroll. Never add scrollLeft twice.
 trackFrame(x){
  const rect=this.$('#tracks').getBoundingClientRect()
  return (x-rect.left)*this.bound/Math.max(1,rect.width)
 }
 revealFrame(f){
  const sc=this.$('#scroll'),x=this.$('#tracks').clientWidth*f/this.bound
  if(x<sc.scrollLeft+3||x>sc.scrollLeft+sc.clientWidth-3)sc.scrollLeft=x-sc.clientWidth/2
 }
 dragMark(frame,detail='',color='#ff8891'){
  const tracks=this.$('#tracks'),sc=this.$('#scroll'),line=this.$('#dropLine'),note=this.$('#dropTime')
  if(frame===null){line.hidden=note.hidden=true;return}
  const min=sc.scrollLeft+2,max=min+sc.clientWidth-4
  const x=num(frame*tracks.clientWidth/this.bound,min,max)
  line.hidden=note.hidden=false
  line.style.left=x+'px';line.style.color=note.style.color=color
  note.textContent=(detail?detail+'   ·   ':'')+sec(frame)+' s   /   '+frame+' f'
  const w=note.offsetWidth
  note.style.left=num(x+10+w>max?x-10-w:x+10,min,max-w)+'px'
 }
 startTimeline(e){
  if(e.button!==0||e.isPrimary===false||this.cancelTimeline)return
  const tracks=this.$('#tracks'),sc=this.$('#scroll')
  const target=e.target.closest('[data-handle],.cut,#head,.ruler')
  if(!target||!tracks.contains(target))return
  const key=target.hasAttribute('data-handle')?'duration':''
  const body=target.classList.contains('cut'),idx=Number(target.dataset.handle??target.dataset.seg)
  const x=this.clips[idx],end=x?.endFrame,start=x?.startFrame,orig=this.frame
  const from=this.trackFrame(e.clientX),scroll0=sc.scrollLeft,ptr=e.pointerId
  if(key&&this.clips.slice(idx).some(g=>g.locked)){
   this.message('当前段或后段已锁定，解锁后才能拖动边缘',true);return
  }
  const minLength=key?Math.max(this.gap(idx),this.gap(idx+1)):0
  const cuts=[...tracks.querySelectorAll('[data-seg]')],original=cuts.map(c=>c.style.cssText)
  const preview=cuts[idx],info=preview?.querySelector('span:not(.over)'),before=info?.textContent
  let clientX=e.clientX,delta=0,raf=0,active=!body,done=false,moved=false
  const pc=f=>100*f/this.bound+'%'
  const paint=()=>{
   if(done||!active)return
   const at=this.trackFrame(clientX)
   if(!key){
    const f=num(Math.round(target.id==='head'?orig+at-from:at),0,this.total-1)
    if(this.frame!==f)this.seek(f)
    this.dragMark(f,tc(f));return
   }
   const len=Math.max(align(end-start+at-from),minLength<5?5:minLength+17)
   delta=len-(end-start)
   const gap=this.gap(idx)
   for(let j=idx+1;j<cuts.length;j++)cuts[j].style.left=pc(this.clips[j].startFrame+delta)
   preview.style.width=pc(len);preview.style.setProperty('--over',(100*gap/len)+'%')
   info.textContent=sec(len)+' s  ·  '+len+' 帧'+(idx?'  /  重叠 '+gap:'')
   this.dragMark(start+len,label(idx)+'  时长 '+len+' 帧  ·  终点',hue(idx))
  }
  const tick=()=>{
   raf=0
   if(done||!active)return
   if(moved&&sc.scrollWidth>sc.clientWidth){
    const rect=sc.getBoundingClientRect(),scale=rect.width/sc.offsetWidth
    const dir=(clientX-rect.left)/scale<18?-1:(rect.right-clientX)/scale<18?1:0
    if(dir){
     const prev=sc.scrollLeft
     sc.scrollLeft+=dir*12
     if(sc.scrollLeft!==prev)raf=requestAnimationFrame(tick)
    }
   }
   paint()
  }
  const scroll=()=>{if(!raf)raf=requestAnimationFrame(tick)}
  const move=f=>{
   if(f.pointerId!==ptr)return
   f.stopPropagation()
   clientX=f.clientX
   if(Math.abs(clientX-e.clientX)>=3)moved=true
   if(body&&!active&&moved){active=true;this.video.pause();tracks.classList.add('scrubbing')}
   if(active)scroll()
  }
  const finish=(cancel,f)=>{
   if(done||(f&&f.pointerId!==ptr))return
   if(f&&!cancel){move(f);paint()}
   done=true;cancelAnimationFrame(raf)
   this.cancelTimeline=null;ctrl.abort()
   if(tracks.hasPointerCapture(ptr))tracks.releasePointerCapture(ptr)
   tracks.classList.remove('scrubbing','adjusting')
   this.dragMark(null)
   if(key){
    preview.classList.remove('adjust')
    for(let j=idx;j<cuts.length;j++)cuts[j].style.cssText=original[j]
    info.textContent=before
   }
   if(cancel){sc.scrollLeft=scroll0;if(!key&&this.frame!==orig)this.seek(orig);return}
   if(body&&!active){this.select(idx);return}
   if(!key||delta===0)return
   if(this.clips[idx]!==x||this.clips.slice(idx).some(g=>g.locked))return
   this.history();this.cfg.activeIndex=idx
   this.resize('duration',(end-start+delta)/24)
   const point=x.endFrame
   this.changed(label(idx)+'  ·  '+this.length+' 帧  ·  重叠 '+this.gap()+' 帧  ·  落点 '+sec(point)+' s')
   this.revealFrame(point)
  }
  const ctrl=new AbortController(),opts={signal:ctrl.signal}
  const cancel=this.cancelTimeline=()=>finish(true)
  tracks.addEventListener('pointermove',move,opts)
  tracks.addEventListener('pointerup',f=>finish(false,f),opts)
  for(const ev of ['pointercancel','lostpointercapture'])tracks.addEventListener(ev,f=>finish(true,f),opts)
  window.addEventListener('blur',cancel,opts)
  window.addEventListener('keydown',f=>{if(f.key==='Escape'){f.preventDefault();f.stopPropagation();cancel()}},{...opts,capture:true})
  sc.addEventListener('scroll',scroll,opts)
  try{tracks.setPointerCapture(ptr)}catch{cancel();return}
  e.preventDefault()
  if(active){
   this.video.pause();tracks.classList.add(key?'adjusting':'scrubbing')
   if(key)preview.classList.add('adjust')
   paint()
  }
 }
 resetMonitor(){
  this.live=null;this.manualView=false
  this.preview=this.s.telaPreview?'live':this.s.master?'master':this.t.videoClips.length?'clip':'picture'
 }
 bindPreviews(){
  this.events=new AbortController()
  const listen=(name,fn)=>api.addEventListener(name,({detail:d})=>{
   if(!d?.prompt_id)return
   const id=this.node.graph?.id
   if(d.workflow_id&&id&&d.workflow_id!==id)return
   fn(d)
  },{signal:this.events.signal})
  listen('execution_start',d=>{
   this.activePrompt=d.prompt_id;this.manualView=false
  })
  listen('starcut.preview',d=>{
   if(!this.s?.telaPreview||String(this.node.id)!==String(d.node))return
   if(this.activePrompt&&this.activePrompt!==d.prompt_id||this.finishedPrompt===d.prompt_id)return
   if(!d.image?.startsWith('data:image/jpeg;base64,')||!(d.steps>0&&d.step>=1&&d.step<=d.steps))return
   const first=this.live?.prompt_id!==d.prompt_id
   this.live=d
   if(first&&!this.manualView&&this.preview!=='live'){
    this.preview='live';this.monitor()
   }else if(this.preview==='live')this.paintLive()
  })
  for(const [name,status] of Object.entries({execution_success:'已完成',execution_error:'生成失败',execution_interrupted:'已中断'})){
   listen(name,d=>{
    if(this.activePrompt===d.prompt_id)this.activePrompt=null
    this.finishedPrompt=d.prompt_id
    if(this.live?.prompt_id!==d.prompt_id)return
    this.live={...this.live,status}
    if(this.preview==='live')this.paintLive()
   })
  }
 }
 paintLive(){
  const d=this.live, pic=this.$('#player img'), empty=this.$('#empty'), bar=this.$('#liveInfo progress')
  pic.hidden=!d;empty.hidden=!!d
  if(d){
   if(pic.getAttribute('src')!==d.image)pic.src=d.image
  }else{
   pic.removeAttribute('src')
   empty.innerHTML=icon('image')+(this.s.telaPreview?'<b>等待 Tela 采样</b><span>每一步显示当前 GEN 的一张中间帧</span>':'<b>轻量预览已关闭</b><span>在右上角「设置」中开启 Tela 轻量预览</span>')
  }
  const phase=({'selflift-low':'SelfLift 初采','selflift-high':'SelfLift 高清',single:'单采'})[d?.stage]
  this.$('#tag').textContent=d?`GEN ${pad(d.gen)}${d.count?' / '+pad(d.count):''}   ·   ${phase||'采样'}`:''
  this.$('#liveInfo strong').textContent=d?.status||(d?'采样中':this.s.telaPreview?'待采样':'已关闭')
  bar.max=d?.steps||1;bar.value=d?.step||0
  this.$('#liveInfo span').textContent=d?`第 ${d.step} / ${d.steps} 步`:'单帧预览'
  this.$('#src').textContent=d?`${d.engine}   ·   预览仅供构图参考`:'Tela 轻量预览'
 }
 monitor(){
  if(!this.s.telaPreview)this.live=null
  this.$('#switches').innerHTML=[['live','生成预览'],['master','成片'],['picture','参考图'],['clip','视频轨']].map(([v,n])=>btn('preview:'+v,n,'',this.preview===v?'sel':'')).join('')
  const live=this.preview==='live'
  this.$('#player').classList.toggle('live',live)
  this.$('#liveInfo').hidden=!live;this.$('.transport').hidden=live
  if(live){
   this.video.hidden=true;this.video.pause();this.paintLive()
  }else this.monitorMedia()
  this.updateFilmstrip()
 }
 monitorMedia(){
  const m=this.preview, c=this.clip, img=this.t.images[this.picture]||this.t.images[0]
  const file=m==="master"?this.s.master:m==="clip"?(c?.proxy||c?.file):img?.file
  const player=this.video, pic=this.$('#player img'), placeholder=this.$('#empty')
  this.$("#tag").textContent=({master:"原片",clip:"参考视频",picture:"造型参考"})[m]+"   /   "+label(this.i)
  const source=file?pathUrl(file):""
  this.$("#src").textContent=m==="picture"&&img?.alias?img.alias:file?String(file).split('/').pop():"未选择素材"
  placeholder.hidden=!!file;placeholder.textContent=m==='master'?'选择原片或查看参考图':m==='clip'?'导入参考视频后在这里监看':'导入图片后在这里预览'
  player.hidden=!file||m==="picture";pic.hidden=!file||m!=="picture"
  if(!pic.hidden)pic.src=source
  else pic.removeAttribute('src')
  if(player.hidden)player.pause()
  else if(player.getAttribute("src")!==source){
   player.pause();player.src=source;player.load()
  }
 }
 updateFilmstrip(){
  this.$('#filmstrip').innerHTML=this.clips.map((g,i)=>`<button class="chip ${i===this.i?'sel':''}" style="--c:${hue(i)};border-left:3px solid ${hue(i)}" data-act="jump:${i}">${this.stills?.[[this.s.master,g.startFrame,g.endFrame]]?`<img src="${this.stills[[this.s.master,g.startFrame,g.endFrame]]}">`:""}<strong>${label(i)}</strong> <small>${g.endFrame-g.startFrame}f</small></button>`).join('')
  const chip=this.$('#filmstrip .sel'); if(chip)this.$('#filmstrip').scrollLeft=chip.offsetLeft-32
  this.$("#scrub").max=this.total-1
  this.seek(this.frame)
 }
 get offset(){return this.preview==="clip"&&this.clip?(this.clip.start-this.clip.trimStart):0}
 updateTime(){
  this.$('#clock').textContent=tc(this.frame)
  this.$('#scrub').value=this.frame
  if(this.$('#head'))this.$('#head').style.left=(100*this.frame/Math.max(1,this.bound))+'%'
 }
 seek(f){
  this.frame=num(Math.round(f),0,this.total-1);this.updateTime()
  if(!this.video.hidden&&this.video.readyState&&Math.abs((this.frame+0.05)/24-this.offset-this.video.currentTime)>.001)this.video.currentTime=num((this.frame+0.05)/24-this.offset,0,Math.max(0,this.video.duration-.01))
 }
 select(i,jump=true){
  this.iBefore=this.i;this.cfg.activeIndex=+i
  if(jump)this.frame=this.x.startFrame
  this.commit();this.render();this.message(`${label(this.i)}    ·    ${this.length} 帧    ·    前段重叠 ${this.gap()} 帧`)
  if(jump)this.revealFrame(this.frame)
 }
 show(title,html){
  const m=this.$('#modal')
  m.hidden=false;m.innerHTML=`<div class="dialog"><div class="row"><b>${E(title)}</b><span class="grow"></span>${btn("close","","x","","关闭")}</div><div class="body">${html}</div></div>`
 }
 close(){this.$('#modal').hidden=true;this.$('#modal').replaceChildren()}
 async thumbnails(){
  if(this.busy)return
  if(!this.s.master)throw Error('选择成片后可生成各段缩略图。')
  const video=el('video'),can=el("canvas"),ctx=can.getContext("2d")
  video.muted=true;video.preload="metadata";this.busy=true
  const wait=k=>new Promise((res,rej)=>{
   const clear=()=>{clearTimeout(timer);video.onerror=null;video['on'+k]=null}
   const timer=setTimeout(()=>{clear();rej(Error("预览读取超时"))},9000)
   video["on"+k]=()=>{clear();res()};video.onerror=()=>{clear();rej(Error("无法读取成片。"))}
  })
  const master=this.s.master,items=this.clips.slice()
  try{
   const p=wait("loadedmetadata");video.src=pathUrl(master);await p
   can.width=140;can.height=78
   this.stills={}
   for(const [i,g] of items.entries()){
    if(master!==this.s.master||!this.host.isConnected)return
    this.message("提取分段缩略图   "+(i+1)+" / "+items.length)
    const done=wait("seeked");video.currentTime=Math.min(video.duration-.03,(g.startFrame+g.endFrame)/48)
    await done
    if(master!==this.s.master||!this.host.isConnected)return
    ctx.drawImage(video,0,0,140,78)
    const thumb=can.toDataURL("image/jpeg",.83)
    this.stills[[master,g.startFrame,g.endFrame]]=thumb
    const target=this.$('[data-act="jump:'+i+'"]')
    if(target){target.querySelector("img")?.remove();const img=el("img");img.src=thumb;target.prepend(img)}
   }
   this.message("缩略图已更新，仅用于本次监看。")
  }finally{video.removeAttribute("src");video.load();this.busy=false}
 }
 async catalog(){
  this.library=await request("/starcut/v1/library")
  return this.library
 }
 async sources(){
  const data=await this.catalog()
  this.show("成片库    /    最近输出",`<div class="stack">${btn("master","导入本地视频","upload","wide soft")}
  <p>选为原片只更换监看与返工来源。恢复项目将载入该视频记录的分段、提示词和素材路径。</p>
  ${data.movies.map((v,i)=>`<div class="row listrow"><div class="grow" style="overflow-wrap:anywhere">${E(v.name)}<br><small>${E(v.path.slice(7))}</small></div>${btn("source:"+i,'选为原片')}${btn("restore:"+i,"恢复项目")}</div>`).join("")||'<p>输出目录中没有 MP4</p>'}</div>`)
 }
 async loadMovie(path,restore=false){
  const epoch=this.mediaEpoch
  const data=await request("/starcut/v1/project?path="+encodeURIComponent(path))
  if(epoch!==this.mediaEpoch)return
  if(restore){
   if(!data.state)throw Error("该视频没有可恢复的 H3 时间线，可以直接选为原片。")
   if(!confirm("载入此片的项目配置？可用撤销恢复当前项目。"))return
   const next=normalized(data.state);this.history();this.s=next;this.frame=this.x.startFrame;this.resetMonitor()
  }else this.history()
  this.s.master=path;this.preview='master';this.close()
  const ok=data.frames===this.total&&data.width===+this.s.width&&data.height===+this.s.height&&Math.abs(data.fps-24)<.0001
  this.changed(`原片  ${data.width} × ${data.height}   ·   ${data.frames} 帧   ·   ${data.fps.toFixed(2)} fps`)
  if(!ok)this.message("原片与当前时间轴不一致，返工前请核对尺寸、24 fps 和总帧数。",true)
 }
 async upload(files,master=false){
  const epoch=this.mediaEpoch
  if(!master)this.history()
  for(const file of files){
   const kind=file.type.startsWith("image")||/\.(png|jpe?g|webp|bmp|gif|tiff?)$/i.test(file.name)?"image":
    file.type.startsWith("audio")||/\.(wav|mp3|ogg|flac|aac|m4a|opus|wma)$/i.test(file.name)?"audio":"video"
   if(master&&!/\.(mp4|mov|mkv|webm)$/i.test(file.name))throw Error("请选择 MP4、MOV、MKV 或 WebM 原片。")
   if(file.size>512*1024**2)throw Error("文件超过 512 MB，请从本机输出库选取。")
   this.message("正在导入 "+file.name)
   const form=new FormData()
   form.append("image",file,uid()+"_"+file.name.replace(/[^\w.()\-\u4e00-\u9fff]/gu,"_"));form.append("type","input");form.append("subfolder","minimax_h3_timeline_director")
   const r=await request("/upload/image",{method:"POST",body:form})
   if(epoch!==this.mediaEpoch)return
   const filename=[r.subfolder,r.name].filter(Boolean).join('/').replace(/\\/g,'/')
   if(master){await this.loadMovie("input:"+filename);return}
   const info=await post("/starcut/v1/media_info",{filename,kind})
   if(epoch!==this.mediaEpoch)return
   const obj={id:uid(),file:info.filename,name:file.name}
   if(kind==="video"){
    if(!info.hasVideo)throw Error("未检测到视频轨")
    const start=Math.max(0,...this.t.videoClips.map(v=>v.start+v.duration))
    this.t.videoClips.push({...obj,referenceMode:"edit",trimStart:0,start,sourceDuration:info.duration,duration:info.duration,hasAudio:!!info.hasAudio,referenceWidth:this.s.width,referenceHeight:this.s.height,peaks:info.peaks||[]})
    this.clipId=obj.id;this.preview="clip";this.panel="videoClips"
   }else{
    this.panel=kind==="image"?"images":"audios"
    if(kind==="image"){Object.assign(obj,{width:info.width,height:info.height});this.picture=this.t.images.length;this.preview="picture"}
    else Object.assign(obj,{duration:info.duration,trimStart:0,audioMode:"reference"})
    this.t[this.panel].push(obj)
    if(!this.x.locked&&this.x[this.panel].length<(kind==='image'?9:3))this.x[this.panel].push(obj.id)
   }
   this.changed("已上传至素材库    ·    "+file.name)
  }
 }
 settings(){
  const s=this.s,t=this.t,ups=this.library.upscalers||[]
  this.show("画布与生成设置",`<div class="stack settings">
  <div class="row">${btn('size:1664:928','1664 × 928')}${btn('size:1280:736','1280 × 736')}${btn('size:864:480','864 × 480')}${btn('flip','横竖互换')}</div>
  <div class="form2">${field("宽 / px","width",s.width,"number","min=32 step=32")}${field("高 / px","height",s.height,"number","min=32 step=32")}
  ${field("随机种子","seed",s.seed)}${toggle("每次随机","randomize",s.randomize)}
  ${select("参考图尺寸","refSize",imageSizes,s.refSize)}${select("参考视频分辨率","videoRefBudget",videoBudgets,s.videoRefBudget)}
  <p class="wide" style="margin:0">原生档随画布调整已有视频轨，编码尺寸受 H3 上限约束。固定 MP 档按每段源视频的比例计算，保留完整画面。锁帧和固定引导仍按画布处理。</p>
  ${select("Tela 显存预算","telaVramBudget",telaBudgets,s.telaVramBudget)}${toggle("请求 Tela Spark","spark",s.spark)}
  ${toggle("跨 GEN 复用 Tela 引擎","telaReuse",s.telaReuse)}${toggle("Tela 轻量预览","telaPreview",s.telaPreview)}
 <div class="row"><b style="color:var(--mint)">Tela 0.5.20</b></div>
 ${toggle("复用 Spark 分块排序","telaReblock",s.telaReblock!==false)}
 <div class="wide">${field("LoRA 应用模式 · 按模型连接顺序","telaLoraModes",s.telaLoraModes??"","text",'placeholder="branch, fold" spellcheck="false"')}</div>
 <p class="wide" style="margin:0">从模型到导演台依次填写，每个已启用的 LoRA 对应一项。默认 branch，INT8 可选 fold，ref 仅用于参考专用 LoRA。多个模式用逗号分隔。</p>
 <p class="wide" style="margin:0">动态续接和二采请使用 Euler。单采、动态续段和 SelfLift 二采均请求 Tela 0.5.20。逐步处理的续段和初采无法跨步复用分块排序。实际引擎和回退原因见运行日志。</p>
  <p class="wide" style="margin:0">同一次整片生成中，相同模型可跨 GEN 复用引擎，段间释放显存。轻量预览每步只显示一张中间帧，支持单采和 SelfLift 二采。</p>
  ${select("音轨策略","sound",[['auto','按素材设置'],['generate','生成新声音'],['mute','静音']],s.sound)}${toggle("延续音频 Latent","continuity",s.continuity)}
  ${toggle("参考视频原声","videoAudioEnabled",t.videoAudioEnabled)}${toggle("SelfLift 二采","secondPass",t.secondPass)}
  ${select("H3 潜空间放大模型","secondPassModel",[['','自动匹配'],...ups],t.secondPassModel)}${field("高清步数","secondPassHighSteps",t.secondPassHighSteps)}
  </div><p>${ups.length?'二采使用原调度中的最后几步，高清步数需小于总步数。':'本机未列出放大模型。单采正常，开启二采前需要兼容 H3 的放大模型。'}</p>
  <p>模型、Euler 和 Sigmas 由左侧工作流节点决定。Tela 是否启用以运行日志为准。使用视频轨并关闭视频原声时，自动模式会静音。返工保留原声优先。</p>
  ${btn("close","完成","check","primary wide")}</div>`)
 }
 project(){
  this.show("项目管理",`<div class="stack"><div class="form2">${btn("new","新建空白项目","plus")}${btn("load","打开项目 / 旧工作流","upload")}${btn("save","导出项目设置","down")}${btn("library","从成片恢复","film")}
  ${btn("preset","读取本地预设","layers")}${btn("changelog","更新日志","notes")}</div><p>项目 JSON 只保存设置和素材相对路径。原图、视频、音频仍保存在本机。请使用 ComfyUI 保存按钮保存包含模型与连线的完整工作流。</p>
  <h3>本次运行报告</h3><div style="overflow-wrap:anywhere">${E(this.report||'暂无报告')}</div>${this.lastSeed!=null?btn('useSeed','使用上次种子'):''}
  <div class="row" style="border-top:1px solid var(--line);padding-top:12px"><b style="color:var(--mint)">Tela 0.5.20</b><span class="grow"></span>${btn('telaLicense','Tela 许可协议','notes')}</div></div>`)
 }
 async telaLicense(){
  this.show('Tela 0.5.20 · 许可协议',`<div class="stack">
   <div class="box" id="telaLicenseBody" lang="en" tabindex="0" style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65;max-height:58vh">正在读取许可协议…</div>
   <div class="row">${btn('project','返回项目')}<span class="grow"></span>${btn('telaLicense','重试','loop')}</div></div>`)
  const body=this.$('#telaLicenseBody'),retry=this.$('#modal [data-act="telaLicense"]')
  retry.hidden=true
  try{
   const res=await fetch(new URL('./TELA-LICENSE.txt',import.meta.url),{cache:'no-store'})
   if(!res.ok)throw Error()
   const text=await res.text()
   if(!text.includes('Business Source License'))throw Error()
   body.textContent=text
  }catch{
   body.lang='zh-CN'
   body.textContent='未能读取许可协议。请重试，或打开星轨节点目录下的 TELA-LICENSE.txt。'
   retry.hidden=false
  }
 }
 async changelog(){
  this.show('星轨 · 导演台更新日志','<div class="stack" id="releases">正在读取更新日志…</div>')
  const panel=this.$('#releases')
  let days
  try{
   const res=await fetch(new URL('./CHANGELOG.md',import.meta.url),{cache:'no-store'})
   if(!res.ok)throw Error()
   days=releaseNotes(await res.text())
   if(!days.length)throw Error()
  }catch{
   panel.innerHTML=`<p>无法读取星轨的 web/CHANGELOG.md，请检查文件是否完整。</p><div class="row">${btn('project','返回项目')}${btn('changelog','重试','loop')}</div>`
   return
  }
  if(!panel.isConnected)return
  panel.innerHTML=`<div class="row">
    <select aria-label="更新日期" class="grow">${option(days.map((d,i)=>[i,d.date+(i?'':'  ·  最新')]),0)}</select>
    <button type="button" data-copy="all">复制全部</button>
    <button type="button" data-copy="day" class="primary">复制本次</button></div>
    <div class="box" id="releaseBody" style="padding:16px 18px;overflow-wrap:anywhere"></div>
    <div class="row">${btn('project','返回项目')}<span class="grow"></span><span role="status" style="color:var(--mint);font-size:13px"></span></div>`
  const date=panel.querySelector('select'),body=panel.querySelector('#releaseBody'),status=panel.querySelector('[role=status]')
  const render=()=>{
   const d=days[date.value]
   body.innerHTML=`<div class="row"><b style="color:var(--mint);font-size:16px">${E(d.title||d.date)}</b><span class="grow"></span><small>${d.items.size} 项更新</small></div>
    <ul style="padding:0 0 0 19px;margin:13px 0 0;line-height:1.65">${[...d.items].map(x=>`<li style="margin-top:7px">${E(x)}</li>`).join('')}</ul>
    ${d.notes.length?`<p style="border-top:1px solid var(--line);padding-top:12px;margin:14px 0 0;font-size:13px">${d.notes.map(E).join('<br>')}</p>`:''}`
   status.textContent=''
  }
  date.onchange=render
  render()
  for(const button of panel.querySelectorAll('[data-copy]'))button.onclick=async()=>{
   const picked=button.dataset.copy==='all'?days:[days[date.value]]
   const years=new Set(days.map(d=>d.date.slice(0,4)))
   const text=picked.map(d=>[(years.size>1?d.date:d.date.slice(5))+'：',...[...d.items].map(x=>'- '+x)].join('\n')).join('\n\n')
   try{
    await navigator.clipboard.writeText(text)
    status.textContent=picked.length===1?'已复制 '+picked[0].date+' 更新':'已复制全部 '+picked.length+' 天的更新'
   }catch{
    if(!panel.isConnected)return
    this.show('请按 Ctrl + C 复制更新日志',`<div class="stack"><textarea readonly aria-label="更新日志文本"></textarea>${btn('changelog','返回日志')}</div>`)
    const area=this.$('#modal textarea')
    area.value=text
    area.focus()
    area.select()
   }
  }
 }
 importJson(data){
  if(data.nodes){
   const node=data.nodes.find(n=>n.type==="StarcutH3Studio")||data.nodes.find(n=>n.type==="MiniMaxH3TimelinePlanner")
   if(!node)throw Error("未找到星轨或 H3 时间线节点")
   const w=node.widgets_values
   data=node.type==="StarcutH3Studio"?JSON.parse(w[0]):{width:w[0],height:w[1],timeline:JSON.parse(w[3])}
  }
  if(data.segmentConfig)data={timeline:data}
  if(!data.timeline?.segmentConfig?.segments?.length)throw Error('没有可用的分段数据')
  const next=normalized(data)
  this.history();this.s=next;this.frame=this.x.startFrame;this.resetMonitor();this.close();this.changed("项目已载入")
 }
 inspect(){
  const s=this.s, errors=[],warnings=[]
  if(s.width%32||s.height%32)errors.push("宽高必须为 32 的倍数")
  for(const g of this.chosen){
   const l=label(this.clips.indexOf(g)),p=(s.prefix?this.t.globalPrompt+'\n':'')+(g.prompt.trim()||this.t.globalPrompt)
   if(!p.trim())errors.push(l+" 缺少提示词")
   if(g.locked)errors.push(l+" 已锁定")
   if(g.images.length>9||g.audios.length>3)errors.push(l+" 素材超限")
   const bad=new Set([...p.matchAll(/<Picture\s+(\d+)>/gi)].map(m=>Number(m[1])).filter(n=>n>g.images.length||n<1))
   if(bad.size)warnings.push(l+" 缺少 Picture "+[...bad].join(", "))
   if(!this.t.videoClips.length&&/<Video \d+>/.test(p))warnings.push(l+" 未分配视频")
  }
  if(s.mode==='retake'){
   if(!s.master)errors.push("请指定成片作为返工原片")
   const [l,r]=this.edges()
   if(l+r>=this.length)errors.push("保护区覆盖整段，请降低保护长度")
   if(s.keepAudio&&s.sound==='mute')errors.push("保留原声与静音冲突")
   if(this.node.inputs?.find(x=>x.name==='import_preset')?.link!=null)warnings.push("连接的预设会覆盖本地时间线，请确认位置一致")
  }
  return {errors,warnings}
 }
 review(){
  const {errors,warnings}=this.inspect()
  const budget=telaBudgets.find(([key])=>key===this.s.telaVramBudget)[1]
  const reuse=this.s.telaReuse&&this.chosen.length>1
  const videoSize=videoBudgets.find(([key])=>key===this.s.videoRefBudget)[1]
  this.show("出片检查",`<div class="stack"><div class="box">${this.s.width} × ${this.s.height}　 /　24 fps　 /　${this.chosen.length} 次分段采样<br>输出 ${sec(this.s.mode==='shot'?this.length:this.total)} 秒　·　${this.t.secondPass?'SelfLift 二采':'单采'}　·　${this.s.spark?'请求 Spark':'未请求 Spark'}<br>Tela 显存预算 ${budget}${reuse?'　·　请求跨 GEN 复用引擎':''}</div>
  <p>参考图　${imageSizes.find(([key])=>key===this.s.refSize)[1]}　 ·　参考视频　${videoSize}</p>
  ${this.clips.map((x,i)=>`<div class="row listrow"><strong style="color:${hue(i)}">${label(i)}</strong><span class="grow">${x.startFrame} → ${x.endFrame}　·　${x.images.length} 图 / ${x.audios.length} 声</span>${this.chosen.includes(x)?'采样':this.s.mode==='shot'?'跳过':'保留原片'}</div>`).join('')}
  ${[...errors,...warnings].map(e=>`<p style="color:#ffb388">${E(e)}</p>`).join("")||'<p>本地检查通过，后端还会校验素材和模型。</p>'}
  ${!errors.length?btn("confirmRun","加入生成队列","play","primary wide"):''}</div>`)
 }
 async queue(force=false){
  const {errors,warnings}=this.inspect()
  if(errors.length||(!force&&warnings.length))return this.review()
  this.close();this.commit();this.message("正在提交当前工作流…")
  await app.queuePrompt(0,1)
 }
 changeLengths(count,frames,gap){
  if(gap>=frames||!legal(gap)||!Number.isInteger(count)||count<1||count>64)throw Error("请核对段数、时长和重叠")
  this.history()
  this.cfg.segments=Array.from({length:count},(_,i)=>({...this.clips[i]||shot(),startFrame:i*(frames-gap),endFrame:i*(frames-gap)+frames}))
  this.cfg.activeIndex=Math.min(this.i,count-1);this.close();this.changed("各段已对齐 H3 帧数")
 }
 resize(key,v){
  const c=this.clips,n=this.i,x=this.x,old=x.endFrame
  if(c.slice(n).some(z=>z.locked))throw Error("后方有锁定片段，请先解锁")
  if(key==="duration"){
   const frames=align(v*24)
   if(frames<=Math.max(this.gap(),this.gap(n+1)))throw Error("时长必须大于重叠")
   x.endFrame=x.startFrame+frames
  }else if(n){
   const prev=c[n-1],m=Math.min(prev.endFrame-prev.startFrame,this.length)
   const wanted=key==='start'?prev.endFrame-Math.round(v*24):v
   if(key==='overlap'&&wanted>=m)throw Error('重叠不得覆盖整段')
   const choices=[0,1,...Array.from({length:211},(_,i)=>5+17*i)].filter(a=>a<m)
   const gap=choices.sort((a,b)=>Math.abs(a-wanted)-Math.abs(b-wanted))[0]
   const len=this.length;x.startFrame=prev.endFrame-gap;x.endFrame=x.startFrame+len
  }
  for(const q of c.slice(n+1)){q.startFrame+=x.endFrame-old;q.endFrame+=x.endFrame-old}
 }
 field(e){
  const k=e.dataset.field,v=e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.value
  if(!k)return
  if(k==='scriptBig'){this.$("#script").value=v;this.field(this.$("#script"));return}
  if(['prompt','globalPrompt','name','title'].includes(k)){
   if(k==='globalPrompt')this.t[k]=v
   else if(k==='title')this.s.title=v
   else this.x[k]=v
   if(k==='name')this.timeline()
   if(k==='prompt'||k==='globalPrompt')this.$('#count').textContent=v.length+" 字"
   this.commit();return
  }
  this.history()
  if(['start','duration','overlap'].includes(k))this.resize(k,+v)
  else if(['head','tail'].includes(k))this.x[k]=v
  else if(['secondPass','secondPassModel','secondPassHighSteps','videoAudioEnabled'].includes(k))this.t[k]=v
  else if(k==='width'||k==='height')this.s[k]=e.value=num(Math.round(v/32)*32,32,16384)
  else if(['seed','blend','guard'].includes(k))this.s[k]=Math.round(num(v,0,Number.MAX_SAFE_INTEGER))
  else this.s[k]=v
  this.changed()
 }
 actSafe(a){Promise.resolve(this.action(a)).catch(err=>{this.message(err.message,true);if(!this.$('#modal').hidden)alert(err.message)})}
 async action(a){
  const [cmd,b,d]=a.split(':'),i=+b,s=this.s,t=this.t,g=this.x,k=this.panel,asset=t[k][i],v=this.video,q=this.$('#script')
  const files=(accept,multi,fn)=>filePick(accept,multi,items=>Promise.resolve(fn(items)).catch(e=>this.message(e.message,true)))
  const form=n=>this.$('#modal [name="'+n+'"]').value
  switch(cmd){
   case "undo":case "redo":{
    let list=this[cmd];if(!list.length)return this.message("没有更多记录")
    this[cmd==='undo'?'redo':'undo'].push(JSON.stringify(s));this.s=normalized(JSON.parse(list.pop()))
    if(s.master!==this.s.master||(!s.timeline.images.length&&!s.timeline.videoClips.length)){
     this.preview=this.s.master?'master':this.t.videoClips.length?'clip':'picture'
     this.frame=this.x.startFrame
    }
    this.close();this.changed(cmd==='undo'?'已撤销':'已重做');return
   }
   case 'close':return this.close()
   case 'thumbs':return this.thumbnails()
   case 'review':return this.review()
   case 'run':case 'confirmRun':return this.queue(cmd==='confirmRun')
   case 'large':
    if(this.root.fullscreenElement||document.fullscreenElement===this.host)return document.exitFullscreen()
    return this.host.requestFullscreen()
   case 'tab':this.tab=b;this.editor();return
   case 'pool':this.panel=b;this.pool();return
   case 'project':return this.project()
   case 'telaLicense':return this.telaLicense()
   case 'changelog':return this.changelog()
   case 'settings':await this.catalog();return this.settings()
   case 'library':return this.sources()
   case 'restore':case 'source':return this.loadMovie(this.library.movies[i].path,cmd==='restore')
   case 'master':return files("video/mp4,video/webm,.mov,.mkv",false,x=>this.upload(x,true))
   case 'add':return files(k==='images'?"image/*":k==="audios"?"audio/*":"video/*",true,x=>this.upload(x))
   case 'load':return files(".json",false,async ([f])=>this.importJson(JSON.parse(await f.text())))
   case 'save':return saveBlob(s,s.title+"-Starcut")
   case 'new':if(confirm("创建空白项目？当前配置可撤销。"))this.importJson(defaults());return
   case 'clear':{
    // One editable, empty row is the timeline's minimum valid state.
    this.history();this.mediaEpoch++
    Object.assign(s,{master:'',mode:'all',target:1})
    Object.assign(t,{images:[],audios:[],videoClips:[],globalPrompt:'',
     segmentConfig:{mode:'timeline',activeIndex:0,count:1,segments:[shot()]}})
    v.pause();v.removeAttribute('src');v.load();this.$('#player img').removeAttribute('src')
    this.picture=0;this.clipId=null;this.stills={};this.frame=0;this.zoom=1
    this.tab='prompt';this.panel='images';this.resetMonitor()
    this.close();this.changed('已清空素材、分段和提示词，可点顶部撤销');return
   }
   case 'preset':{
    const list=(await request('/starcut/v1/presets/list')).presets
    if(!list?.length)throw Error("本地未找到预设")
    return this.show("本地预设",`<div class="stack"><select name="preset">${option(list,list[0])}</select>${btn("presetGo","载入","","primary")}</div>`)
   }
   case 'presetGo':return this.importJson(await post("/starcut/v1/presets/load",{preset_name:form('preset')}))
   case 'useSeed':this.history();s.seed=this.lastSeed;s.randomize=false;this.close();this.changed('已固定种子');return
   case 'size':case 'flip':
    this.history();[s.width,s.height]=cmd==="size"?[i,+d]:[s.height,s.width];this.changed();this.settings();return
   case "mode":this.history();s.mode=b;if(b==='retake')this.tab='fix';else if(this.tab==='fix')this.tab='prompt';this.changed("已切换出片方式");return
   case 'jump':return this.select(i)
   case "preview":this.manualView=true;this.preview=b;this.monitor();return
   case 'view':
    if(k==="images"){this.picture=i;this.preview="picture";this.render();return}
    if(k==='videoClips')return this.action("video:"+i)
    return this.action('asset:'+i)
   case 'play':
    if(v.hidden)throw Error("请先选择成片或参考视频")
    if(!v.paused)return v.pause()
    if(this.loop&&(this.frame<g.startFrame||this.frame>=g.endFrame-1))this.seek(g.startFrame)
    return v.play()
   case 'prev':case 'next':v.pause();this.seek(this.frame+(cmd==='prev'?-1:1));return this.revealFrame(this.frame)
   case 'loop':this.loop=!this.loop;this.$('[data-act=loop]').classList.toggle('sel',this.loop);if(this.loop)this.seek(g.startFrame);return
   case 'aud':v.muted=!v.muted;this.$('[data-act=aud]').textContent=v.muted?'原声':'静音';return
   case 'zoomin':case 'zoomout':case 'fit':this.zoom=cmd==='fit'?1:num(this.zoom*(cmd==='zoomin'?1.5:1/1.5),1,30);this.timeline();this.revealFrame(this.frame);return
   case 'video':{
    const c=t.videoClips[i];this.clipId=c.id;this.preview="clip";this.frame=Math.round(c.start*24);this.render()
    const manual=c.referenceManual===true
    return this.show("参考视频轨道",`<div class="stack"><p>${E(c.name)}　源时长 ${c.sourceDuration.toFixed(3)} s</p>
     <select name="refmode">${option([['edit','可编辑参考'],['guide','固定 Guide'],['boundary','仅固定边界']],c.referenceMode)}</select><div class="form2">
     ${[['begin','放置起点',c.start],['trim','源入点',c.trimStart],['span','时长',c.duration]].map(([name,l,val])=>`<label>${l}<input type=number step=0.001 name="${name}" value="${E(val)}"></label>`).join("")}</div>
     ${s.videoRefBudget==='canvas'?`<label class="toggle"><input type="checkbox" name="manual" ${manual?'checked':''}><span></span>手动指定本段参考宽高</label>
     <div class="form2">${[['rw','参考宽度',c.referenceWidth],['rh','参考高度',c.referenceHeight]].map(([name,l,val])=>`<label>${l}<input type="number" min="32" step="32" name="${name}" value="${E(val)}" ${manual?'':'disabled'}></label>`).join('')}</div>
     <p>关闭手动后，参考宽高会随画布变化。VAE 编码尺寸受 H3 上限约束。</p>`:
     `<p>参考视频 ${E(s.videoRefBudget)} MP · 按源视频比例自动计算，可在「画布与生成设置」中切换档位。</p>`}
     <div class="row">${btn("splitClip:"+i,"按播放头分割","cut")}${btn("dropClip:"+i,"移除","trash")}${btn("proxy:"+i,"轻量预览")}${btn("saveClip:"+i,"应用","check","primary")}</div></div>`)
   }
   case 'proxy':{
    const c=t.videoClips[i];this.close();this.message("准备低清预览…")
    c.proxy=(await post('/starcut/v1/preview_proxy',{filename:c.file})).proxy;this.changed('低清监看已启用，仅影响预览');return
   }
   case 'splitClip':{
    const c=t.videoClips[i],delta=this.frame/24-c.start
    if(Math.min(delta,c.duration-delta)<5/24)throw Error("请将播放头移到视频片段内部，左右至少各 5 帧")
    this.history();t.videoClips.splice(i+1,0,{...c,id:uid(),start:c.start+delta,trimStart:c.trimStart+delta,duration:c.duration-delta});c.duration=delta;this.close();this.changed('参考轨已分割');return
   }
   case 'dropClip':this.history();t.videoClips.splice(i,1);this.close();this.changed();return
   case 'saveClip':{
    const c=t.videoClips[i],trim=Math.max(0,+form('trim')),duration=+form('span')
    if(duration<5/24||trim+duration>c.sourceDuration+.001)throw Error("源入点和时长超出原视频")
    this.history();Object.assign(c,{start:Math.max(0,+form("begin")),trimStart:trim,duration,referenceMode:form("refmode")})
    if(s.videoRefBudget==='canvas'){
     c.referenceManual=this.$('#modal [name="manual"]').checked
     if(c.referenceManual){
      c.referenceWidth=c.manualWidth=32*num(Math.round(+form('rw')/32),1,512)
      c.referenceHeight=c.manualHeight=32*num(Math.round(+form('rh')/32),1,512)
     }
    }
    this.close();this.changed();return
   }
   case "lock":this.history();g.locked=!g.locked;this.changed(g.locked?"已锁定，整片重跑前请解锁":"已解锁");return
   case 'use':case 'unuse':{
    const arr=cmd==='use'?g[k]:g[b]
    if(g.locked)throw Error("请先解锁本段")
    this.history()
    if(cmd==='unuse')arr.splice(+d,1)
    else if(arr.includes(asset.id))arr.splice(arr.indexOf(asset.id),1)
    else if(arr.length<(k==='images'?9:3))arr.push(asset.id)
    else throw Error('本段素材已满')
    this.changed("本段引用已更新");return
   }
   case 'share':
    this.history();for(const z of this.clips)if(!z.locked)z[k]=[...g[k]];this.changed("已同步至未锁定的分段");return
   case 'asset':{
    return this.show('素材设置',`<div class="stack"><p style="overflow-wrap:anywhere">${E(asset.name)}</p><label>显示名称<input name="alias" value="${E(asset.alias)}"></label>
    ${k==='audios'?`<audio controls src="${E(pathUrl(asset.file))}"></audio><select name="atype">${option([['reference','声音参考'],['locked','锁定原音（请分配到所有 GEN）']],asset.audioMode)}</select><label>源入点 / 秒<input name="atrim" type=number min=0 step=.01 value="${E(asset.trimStart)}"></label>`:''}
    ${k==='images'?`<div class="row">${btn("setkey:"+i+":head","设为首帧")}${btn("setkey:"+i+":tail","设为尾帧")}</div>`:""}${btn("alias:"+i,"完成","check","primary")}</div>`)
   }
   case 'alias':this.history();asset.alias=form('alias');if(k==='audios'){asset.audioMode=form('atype');asset.trimStart=num(form('atrim'),0,Math.max(0,asset.duration-.21))}this.close();this.changed();return
   case 'setkey':this.history();g[d]=asset.id;this.tab='edge';this.close();this.changed();return
   case 'remove':
    if(!asset)return
    if(k!=='images'&&!confirm("从项目各段移除这个素材？磁盘原件保留。"))return
    this.history();t[k].splice(i,1)
    if(k==='images'){
     if(i<this.picture)this.picture--
     this.picture=Math.min(this.picture,Math.max(0,t.images.length-1))
    }
    if(k!=='videoClips')for(const z of this.clips){z[k]=z[k].filter(id=>id!==asset.id);for(const key of ['head','tail'])if(z[key]===asset.id)z[key]=''}
    this.changed(k==='images'?"参考图已从项目移除，可点顶部撤销":"素材已移出");return
   case 'version':
    return this.show('提示词版本',`<div class="stack">${btn('snapshot','保存当前内容','plus','primary')}${(g.versions||[]).map((x,j)=>`<div class="row listrow"><span class="grow">${E(x.name)}<br>${E(x.text.slice(0,56))}</span>${btn('versionUse:'+j,"恢复")}</div>`).join('')}</div>`)
   case 'snapshot':this.history();g.versions=[{name:new Date().toLocaleString(),text:q.value,global:this.tab==='global'},...g.versions||[]].slice(0,8);this.close();this.changed("已记录本段版本，最多保存 8 份");return
   case 'versionUse':{const q=g.versions[i];this.history();if(q.global)t.globalPrompt=q.text;else g.prompt=q.text;this.tab=q.global?'global':'prompt';this.close();this.changed();return}
   case 'clone':
    if(!this.i||this.tab==='global')throw Error("请选第二段或以后的本段提示词")
    this.history();g.prompt=this.clips[this.i-1].prompt;this.changed();return
   case 'promptLarge':return this.show("编辑提示词",`<div class="stack"><textarea spellcheck=false data-field="scriptBig" style="height:480px;min-height:300px;flex:auto">${E(q.value)}</textarea>${btn('close','完成','check','primary')}</div>`)
   case 'mention':{
    const tags=this.$('#editor').querySelectorAll('[data-act^="token:"]')
    return this.show("插入引用",`<div class="stack"><div class="row" style="flex-wrap:wrap">${Array.from(tags,n=>btn(n.dataset.act,n.textContent)).join('')}${t.videoClips.filter(c=>c.referenceMode!=='boundary'&&c.start<g.endFrame/24&&c.start+c.duration>g.startFrame/24).map((_,j)=>btn(`token:Video:${j+1}`,'Video '+(j+1))).join('')}</div><p>引用按本段素材顺序编号。首尾引导帧不占用编号。</p></div>`)
   }
   case 'token':{
    this.close();q.focus();const pos=q.selectionStart
    this.history();q.setRangeText(`<${b} ${d}>`,q.value[pos-1]==='@'?pos-1:pos,q.selectionEnd,'end');this.field(q);return
   }
   case 'distribute':
    return this.show("批量分段",`<div class="stack"><p>等长重排时间轴，已有提示词与素材按序保留。改变区间后请核对原片时长。</p><div class="form2"><label>分段数量<input type=number name="num" min=1 max=64 value="${this.clips.length}"></label><label>每段秒数<input type=number min=.21 step=.001 value="${sec(this.length)}" name="dur"></label><label>相邻重叠<select name="gap">${option([0,1,5,22,39,56],this.gap(1)||5)}</select></label></div>${btn('dist','应用分段','check','primary')}</div>`)
   case 'dist':
    if(this.clips.some(x=>x.locked))throw Error('请先解锁所有段落')
    if(+form('num')<this.clips.length&&!confirm('减少分段会移除末尾段落，确认继续？'))return
    return this.changeLengths(+form('num'),align(+form('dur')*24),+form('gap'))
   case 'removeGen':case 'append':case 'duplicate':case 'split':{
    const n=this.i,rows=this.clips
    if(rows.slice(n).some(x=>x.locked))throw Error("当前段或后段已锁定")
    if(rows.length>=64&&cmd!=='removeGen')throw Error("最多 64 段")
    this.history()
    if(cmd==='split'){
     const len=align(this.frame-g.startFrame+2.5),a=g.startFrame+len-5
     if(len<=Math.max(5,this.gap())||g.endFrame-a<=Math.max(5,this.gap(n+1)))throw Error("播放头离接缝太近")
     rows.splice(n+1,0,{...copy(g),startFrame:a,head:""});g.endFrame=a+5;g.tail=""
    }else if(cmd==='removeGen'){
     if(rows.length===1)throw Error('请保留至少一段')
     if(!confirm(`移除 ${label(n)} 并将后续时间前移？`))return
     const next=rows[n+1],prev=rows[n-1]
     const shift=next?next.startFrame-(prev?prev.endFrame-Math.min(this.gap(),this.gap(n+1)):0):0
     rows.splice(n,1);for(const x of rows.slice(n)){x.startFrame-=shift;x.endFrame-=shift}
    }else{
     const shift=this.length-(this.length>5?5:1)
     for(const x of rows.slice(n+1)){x.startFrame+=shift;x.endFrame+=shift}
     rows.splice(n+1,0,{...(cmd==='duplicate'?copy(g):{...shot(),images:[...g.images],audios:[...g.audios]}),startFrame:g.startFrame+shift,endFrame:g.endFrame+shift})
    }
    this.select(Math.min(n+(cmd==='removeGen'?0:1),rows.length-1));return
   }
  }
 }
 bind(){
  this.bindPreviews()
  const root=this.root,v=this.video
  const on=(ev,fn)=>root.addEventListener(ev,e=>{e.stopPropagation();fn?.(e)})
  on('click',e=>{
    const t=e.target, button=t.closest('[data-act]')
    if(button){this.actSafe(button.dataset.act);return}
    if(t===this.$('#modal')){this.close();return}
    if(t===v){this.actSafe("play");return}
    if(t.closest('[data-handle]'))return
    // Pointer gestures already commit on release. A late click after Escape
    // must not seek again or select the segment where the pointer landed.
    if(e.detail&&t.closest('.cut,.ruler'))return
    const seg=t.closest('[data-seg]')
    if(seg){this.select(+seg.dataset.seg);return}
    if(t.closest('.vtrack')){this.panel='videoClips';this.pool();return}
    if(t.closest('.ruler')){v.pause();this.seek(this.trackFrame(e.clientX))}
  })
  on('pointerdown',e=>{
   if(e.target.id==='scrub'){
    if(e.button!==0||e.isPrimary===false||this.cancelTimeline)return
    v.pause()
    const ctrl=new AbortController(),opts={signal:ctrl.signal,capture:true}
    const old=this.frame
    const stop=ev=>{
     if(ev?.pointerId!=null&&ev.pointerId!==e.pointerId)return
     ctrl.abort();this.cancelTimeline=null
     if(ev?.type==='pointercancel')this.seek(old)
     this.dragMark(null)
     this.$('#tracks').classList.remove('scrubbing')
    }
    this.cancelTimeline=stop;this.$('#tracks').classList.add('scrubbing')
    this.dragMark(this.frame,tc(this.frame))
    for(const type of ['pointerup','pointercancel'])window.addEventListener(type,stop,opts)
    window.addEventListener('blur',stop,{signal:ctrl.signal})
   }
   else this.startTimeline(e)
  })
  for(const ev of ['pointerup','wheel','mousedown','dblclick','keyup'])on(ev)
  // Outside the shadow root ComfyUI sees the host div instead of the editor.
  // Keep native text editing intact without invoking the graph clipboard.
  for(const ev of ['copy','cut','paste'])root.addEventListener(ev,e=>{
   if(e.target.matches?.('input,textarea')||e.target.isContentEditable)e.stopPropagation()
  })
  on("keydown",e=>{
   if(e.key==='Escape')this.close()
   if(!e.target.matches("input,textarea,select,button")){
    if(e.code==="Space"){e.preventDefault();this.actSafe('play')}
    if(e.ctrlKey&&e.key.toLowerCase()==="z"){e.preventDefault();this.actSafe(e.shiftKey?'redo':'undo')}
   }
  })
  on('focusin',e=>{if(!e.target.readOnly&&e.target.matches("textarea,input[type=text]"))this.history()})
  on("input",e=>{
   const t=e.target
   if(t.id==='scrub'){
    this.seek(+t.value);this.revealFrame(this.frame)
    if(this.cancelTimeline)this.dragMark(this.frame,tc(this.frame))
    return
   }
   if(t.matches('textarea,input[type=text],.title')&&t.dataset.field){
    this.field(t)
    if(e.data==='@'&&t.id==='script'&&!e.isComposing)this.actSafe('mention')
   }
  })
  on('change',e=>{
   if(!e.target.matches("select,input[type=number],input[type=checkbox]"))return
   if(e.target.name==='manual'){
    const manual=e.target.checked,c=this.clip
    for(const [name,value,canvas] of [['rw',c.manualWidth,this.s.width],['rh',c.manualHeight,this.s.height]]){
     const input=this.$('#modal [name="'+name+'"]')
     input.disabled=!manual;input.value=manual?(value||canvas):canvas
    }
    return
   }
   try{this.field(e.target)}catch(err){this.render();this.message(err.message,true)}
  })
  on('dragstart',e=>{
   const x=e.target.closest("[data-kind],[data-asset]")
   if(x)e.dataTransfer.setData("application/x-starcut",JSON.stringify({...x.dataset}))
  })
  on("dragover",e=>e.preventDefault())
  on("drop",e=>{
   e.preventDefault()
   if(e.dataTransfer.files.length){this.upload([...e.dataTransfer.files]).catch(err=>this.message(err.message,true));return}
   const data=e.dataTransfer.getData("application/x-starcut")
   if(!data||this.x.locked)return
   const x=JSON.parse(data),to=e.target.closest('[data-kind]')
   if(x.asset!=null&&this.panel!=="videoClips"){
    if(!this.x[this.panel].includes(this.t[this.panel][x.asset]?.id))this.actSafe('use:'+x.asset)
   }else if(to&&x.kind===to.dataset.kind){
    const a=this.x[x.kind];this.history();a.splice(+to.dataset.order,0,...a.splice(+x.order,1));this.changed('引用顺序已更改，请检查提示词中的编号')
   }
  })
  v.onloadedmetadata=()=>this.seek(this.frame)
  v.onerror=()=>{if(!v.hidden){this.$('#empty').hidden=false;this.$('#empty').textContent='预览不可用，请检查原片路径或视频编码'}}
  v.onplay=()=>{this.$('[data-act=play]').innerHTML=icon("pause")}
  v.onpause=()=>{this.$('[data-act=play]').innerHTML=icon("play")}
  v.onended=()=>{if(this.loop){this.seek(this.x.startFrame);v.play().catch(()=>{})}}
  v.ontimeupdate=()=>{
   if(v.paused)return
   const f=Math.floor((v.currentTime+this.offset)*24)
   if(this.loop&&f>=this.x.endFrame){this.seek(this.x.startFrame);return}
   this.frame=num(f,0,this.total-1);this.updateTime()
  }
 }
 dispose(){this.events.abort();this.live=null;this.$('#player img').removeAttribute('src');this.cancelTimeline?.();this.video.pause();this.video.removeAttribute("src");this.video.load();this.host.remove()}
}
app.registerExtension({
 name:"starcut.h3.studio",
 beforeRegisterNodeDef(type,data){
  if(data.name!=="StarcutH3Studio")return
  // Some older workflows serialized the default label as a custom title.
  const refreshTitle=node=>{
   if(node.title==="星轨 · H3 个人导演台")node.title="星轨 · H3 导演台"
  }
  const p=type.prototype,created=p.onNodeCreated,configured=p.onConfigure,removed=p.onRemoved,executed=p.onExecuted,resized=p.onResize
  p.onNodeCreated=function(){
   const result=created?.apply(this,arguments)
   refreshTitle(this)
   const w=this.widgets.find(n=>n.name==="state")
   if(!w)return result
   w.type="hidden";w.computeSize=()=>[0,-4]
   w.serializeValue=()=>{
    const raw=JSON.parse(w.value||"{}")
    if(raw.randomize){
     const r=crypto.getRandomValues(new Uint32Array(2))
     raw.seed=(r[0]&1048575)*4294967296+r[1];raw.queuedSeed=raw.seed
    }
    return JSON.stringify(raw)
   }
   const host=el("div")
   // LiteGraph allocates the remaining height after ports and preview rows.
   // Keep the minimum independent of node.size to avoid growth on redraw.
   this.addDOMWidget("starcut_workspace","div",host,{
    serialize:false,hideOnZoom:false,getMinHeight:()=>965 // 945 px editor + two 10 px margins
   })
   host.style.height="100%"
   host.style.overflow="auto"
   const fit=()=>{
    const hidden=w.element||w.inputEl
    for(const h of [hidden,hidden?.closest?.('.dom-widget')])if(h){
     h.style.setProperty("display","none","important");h.style.setProperty('pointer-events','none','important')
     h.style.setProperty("height","0px","important");h.style.setProperty("min-height","0px","important")
    }
   }
   this._starFit=fit
   this._starUI=new Starcut(this,w,host)
   this.setSize?.([1500,1140])
   for(const delay of [0,100,500,1400])setTimeout(fit,delay)
   return result
  }
  p.onConfigure=function(){
   const r=configured?.apply(this,arguments)
   refreshTitle(this)
   // Recover workflows saved while the old preview-height loop was active.
   if(this.size?.[1]>4096)this.setSize?.([this.size[0],1140])
   this._starFit?.();this._starUI?.reload()
   requestAnimationFrame(()=>{this._starFit?.();this._starUI?.reload()});return r
  }
  p.onResize=function(){const r=resized?.apply(this,arguments);this._starFit?.();return r}
  p.onExecuted=function(msg){
   const r=executed?.apply(this,arguments),ui=this._starUI
   if(ui&&msg?.starcut_report?.length){
    ui.report=msg.starcut_report[0];ui.lastSeed=msg.starcut_seed?.[0];ui.message(ui.report)
   }
   return r
  }
  p.onRemoved=function(){this._starUI?.dispose();this._starUI=null;return removed?.apply(this,arguments)}
 }
})
