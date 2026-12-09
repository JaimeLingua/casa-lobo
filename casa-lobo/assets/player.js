"use strict";
/* Casa Lobo, third layer: the full music player, the photo wall, voice notes. Loaded after party.js; it redefines some of its functions on purpose. */
(function(){ var st=document.createElement("style"), SERIF="Georgia,'Noto Serif','Songti SC','Noto Serif CJK SC',serif", GLOW="0 0 1.6vw rgba(120,200,255,.8)"; st.textContent=
 "body:not(.party):not(.L-main) #pics{display:none}"+
 ".pic{width:15vw;transition:left 9s ease-in-out,top 9s ease-in-out,opacity 1.4s}.pic.out{opacity:0}.pic span{position:static;display:block;padding:.4vw .2vw 0;margin-bottom:-1.8vw;line-height:1.15;font-size:.9vw;max-height:2.75em;overflow:hidden}"+
 /* where the video lives: nowhere outside the player (it keeps playing as a clipped speck, never display:none), over the cover tile inside it, the whole screen in full-screen */
 "#mpf{background-color:#0d1320!important;background-size:cover!important;background-position:center!important;background-repeat:no-repeat!important}#mpf iframe{transition:opacity .6s}#mpf.ld iframe{opacity:0}"+
 "body.mphide:not(.mpx):not(.mpv) #mp{left:-150vw;right:auto}"+
 /* this Fire TV paints a video black when its box is clipped to round corners: the video box is square. vt2 = lighter variant, vt0 = cover only (video only in full screen); owner text "video test 0|1|2" switches and remembers */
 "#mp,#mpf{border-radius:0!important}body:not(.vt2) #mp{overflow:visible!important}body:not(.vt2) #mpf{overflow:visible}body.vt0:not(.mpv) #mpf iframe{opacity:0!important}"+
 "#mpt small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"+
 "body.mpa:not(.mpv) #mpf{height:1px;opacity:.01}"+
 "body:not(.party):not(.mpv) #mp,body.mpx:not(.mpv) #mp{left:0;right:auto;top:auto;bottom:0;width:1px;height:1px;opacity:.01;border:0;border-radius:0;box-shadow:none;pointer-events:none}"+
 "body.mpx.mpt:not(.mpv) #mp{left:5vw;top:10vh;bottom:auto;width:40vw;height:22.5vw;opacity:1;z-index:41;border-radius:1vw;background:transparent}body.mpx.mpt:not(.mpv) #mpf{width:40vw;height:22.5vw;opacity:1}"+
 "body.mpx.mpk:not(.mpv) #mp{left:22vw;top:14vh;bottom:auto;width:56vw;height:31.5vw;opacity:1;z-index:41;border-radius:1vw;background:transparent;box-shadow:0 2vw 5vw rgba(0,0,0,.55)}body.mpx.mpk:not(.mpv) #mpf{width:56vw;height:31.5vw;opacity:1}"+
 "body.mpv #mp{left:0;top:0;right:auto;bottom:auto;width:100vw;height:100vh;z-index:60;border:0;border-radius:0;background:#000;opacity:1}body.mpv #mpf{width:100vw;height:100vh;opacity:1}body.mpv #mpt,body.mpx #mpt{display:none}"+
 /* the slim bar on the bottom edge: tiny cover, title, a progress line, nothing else */
 "#mpbar{position:fixed;left:0;right:0;bottom:0;height:2.9vh;z-index:21;display:none;align-items:center;gap:.7vw;padding-right:1.2vw;background:rgba(6,9,15,.74);font-size:.78vw;color:var(--dim);white-space:nowrap}"+
 "body.mp:not(.mpx):not(.mpv):not(.party):not(.mphide) #mpbar{display:flex}"+
 "#mpbar .pg{position:absolute;left:0;right:0;top:0;height:.22vh;margin:0;border-radius:0;background:rgba(241,244,248,.14)}#mpbar .bc{flex:0 0 5.16vh;height:2.9vh;background:#0d1320 center/cover no-repeat}"+
 "#mpbar .bs{color:var(--gold);font-size:.62vw;letter-spacing:.24em;text-transform:uppercase}#mpbar .bt{flex:1;min-width:0;font-weight:400;color:#f1f4f8;overflow:hidden;text-overflow:ellipsis}#mpbar em{font-style:normal;font-size:.7vw;font-variant-numeric:tabular-nums}"+
 /* the full player: record sleeve */
 "#mpx{position:fixed;inset:0;z-index:40;display:none;background:#06090f;overflow:hidden}body.mpx #mpx{display:block}"+
 "#mpx .xbg{position:absolute;left:-6vw;right:-6vw;top:-6vw;bottom:-6vw;background:center/cover no-repeat;filter:blur(2.4vw) saturate(1.3);opacity:.8;will-change:transform}"+
 "#mpx .xveil{position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,9,15,.5),rgba(6,9,15,.72) 52%,rgba(6,9,15,.95))}"+
 "#mpx svg{stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;display:block}#mpx svg .s{fill:currentColor;stroke-width:1.2}"+
 "#mpx .xmain,#mpx .xsearch,#mpx .xbrowse,#mpx .xkar,#mpx .xly{display:none}#mpx.v-main .xmain,#mpx.v-lyrics .xmain,#mpx.v-lyrics .xly,#mpx.v-search .xsearch,#mpx.v-kar .xkar{display:block}#mpx.v-browse .xbrowse{display:block}"+
 "#mpx .xt{position:absolute;left:5vw;top:10vh;width:40vw;height:22.5vw;border-radius:1vw;background:#0d1320 center/cover no-repeat;box-shadow:0 2vw 5vw rgba(0,0,0,.55);overflow:hidden}"+
 "#mpx .xtn{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:var(--dim);font-size:1.15vw;line-height:1.5;padding:0 5vw;background:rgba(13,19,32,.9)}#mpx .xtn b{font-size:5vw;line-height:1.1;color:var(--gold);font-weight:400}#mpx .xtn span{font-size:.95vw;color:var(--faint)}"+
 "#mpx .xtag{position:absolute;left:1vw;bottom:1vw;padding:.6vh 1vw;border-radius:2vw;background:rgba(6,9,15,.72);font-size:.7vw;letter-spacing:.22em;text-transform:uppercase;color:var(--gold)}"+
 "#mpx .xi{position:absolute;left:49vw;top:10vh;width:46vw}"+
 "#mpx .xlab{font-size:.82vw;letter-spacing:.34em;text-transform:uppercase;color:var(--gold);height:1.2vw;white-space:nowrap;overflow:hidden}"+
 "#mpx .mxn{margin-top:1.4vh;height:6.6vw;overflow:hidden}#mpx .mxn b{font:400 2.7vw/1.2 "+SERIF+";display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}"+
 ".pg{height:.4vh;border-radius:1vh;background:rgba(241,244,248,.18);overflow:hidden;margin-top:2vh}.pg i{display:block;height:100%;width:0;background:var(--gold);transition:width .5s linear}"+
 "#mpx .xtime{display:flex;justify-content:space-between;font-size:.82vw;color:var(--dim);margin-top:.8vh;font-variant-numeric:tabular-nums}#mpx .xtime b{font-weight:400;color:var(--sky);letter-spacing:.12em;text-transform:uppercase;font-size:.7vw}"+
 "#mpx .xbig{display:flex;align-items:center;gap:1.6vw;margin-top:2vh}#mpx .xbig div{width:5vw;height:5vw;border-radius:50%;border:.16vw solid transparent;background:rgba(241,244,248,.1);display:flex;align-items:center;justify-content:center;color:#f1f4f8;transition:transform .15s}"+
 "#mpx .xbig div.pp{width:6.4vw;height:6.4vw;background:rgba(241,244,248,.93);color:#0b0f17}#mpx .xbig svg{width:2.3vw;height:2.3vw}#mpx .xbig .pp svg{width:3vw;height:3vw}#mpx .xbig div.f{border-color:#fff;box-shadow:0 0 0 .22vw #fff,"+GLOW+";transform:scale(1.08)}"+
 "#mpx .xsm{display:flex;margin-top:2.4vh}#mpx .xsm div{flex:0 0 4.18vw;width:4.18vw;text-align:center;font-size:.6vw;letter-spacing:.04em;text-transform:uppercase;color:var(--dim);white-space:nowrap}"+
 "#mpx .xsm i{display:flex;width:2.9vw;height:2.9vw;margin:0 auto .6vh;border-radius:50%;border:.14vw solid transparent;background:rgba(241,244,248,.09);align-items:center;justify-content:center;color:#f1f4f8;box-sizing:border-box}#mpx .xsm svg{width:1.35vw;height:1.35vw}"+
 "#mpx .xsm div.sel,#mpx .xsm div.sel i{color:var(--gold)}#mpx .xsm div.f{color:#fff}#mpx .xsm div.f i{border-color:#fff;background:rgba(241,244,248,.2);box-shadow:"+GLOW+"}"+
 "#mpx .cap2{font-size:.78vw;letter-spacing:.32em;text-transform:uppercase;color:var(--gold)}#mpx .cap2 small{font-size:.72vw;letter-spacing:.12em;color:var(--faint);margin-left:1vw;text-transform:none}"+
 "#mpx .xup{position:absolute;left:5vw;right:0;top:58vh}#mpx .xstrip,#mpx .brw{overflow:hidden;padding:1.4vh .6vw;margin-left:-.6vw}#mpx .xrail,#mpx .brl{display:flex;align-items:flex-start;gap:.8vw;transition:transform .25s ease}"+
 "#mpx .qc{flex:0 0 12vw;width:12vw}#mpx .qc i{display:block;height:6.75vw;border-radius:.6vw;background:#0d1320 center/cover no-repeat;border:.16vw solid transparent;box-sizing:border-box}#mpx .qc b{display:block;font-weight:400;font-size:.84vw;line-height:1.25;margin-top:.8vh;max-height:2.5em;overflow:hidden}"+
 "#mpx .qc small{display:block;font-size:.6vw;color:var(--sky);letter-spacing:.14em;text-transform:uppercase;margin-top:.3vh;white-space:nowrap;overflow:hidden}#mpx .qc.dim{opacity:.6}#mpx .qc.f,#mpx .qc.cur{opacity:1}#mpx .qc.cur i{border-color:rgba(255,255,255,.45)}#mpx .qc.f i{border-color:#fff;box-shadow:"+GLOW+"}"+
 "#mpx .qe{display:flex;gap:.4vw;margin-top:.9vh}#mpx .qe span{padding:.5vh .75vw;border-radius:2vw;font-size:.64vw;letter-spacing:.08em;text-transform:uppercase;background:rgba(241,244,248,.1);border:.12vw solid transparent;color:var(--dim);white-space:nowrap}#mpx .qe span.f{border-color:#fff;color:#fff;background:rgba(241,244,248,.2);box-shadow:"+GLOW+"}"+
 "#mpx .none{color:var(--dim);font-size:1vw;line-height:1.5;padding:1.6vh 0}"+
 /* lyrics beside the cover */
 "#mpx.v-lyrics .xbig,#mpx.v-lyrics .xsm,#mpx.v-lyrics .xup{display:none}#mpx.v-lyrics .xi{left:5vw;top:calc(10vh + 22.5vw + 3.4vh);width:40vw}#mpx.v-lyrics .mxn{height:auto;max-height:4.4vw}#mpx.v-lyrics .mxn b{font-size:1.75vw}"+
 "#mpx .xly{position:absolute;left:50vw;top:8vh;width:45vw;height:80vh;overflow:hidden;-webkit-mask-image:linear-gradient(180deg,transparent,#000 16%,#000 78%,transparent)}"+
 "#mpx .ll{transition:transform .6s ease}#mpx .ll p{font:400 1.75vw/1.35 "+SERIF+";color:rgba(241,244,248,.4);margin:0 0 1.8vh;transition:color .3s}#mpx .ll p.past{color:rgba(241,244,248,.24)}#mpx .ll p.on{color:#fff;text-shadow:0 0 1.4vw rgba(232,194,122,.45)}#mpx .ll.plain{transition:transform 1s linear}#mpx .ll.plain p{color:rgba(241,244,248,.82);font-size:1.5vw;margin-bottom:.9vh;min-height:.6em}"+
 "#mpx .lnote{position:absolute;left:0;top:34vh;color:var(--dim);font:italic 1.3vw "+SERIF+"}"+
 /* karaoke */
 "#mpx .xkar{position:absolute;inset:0;text-align:center}#mpx .kh{position:absolute;left:0;right:0;top:4.6vh;font-size:.86vw;letter-spacing:.5em;text-transform:uppercase;color:var(--gold)}#mpx .kh b{display:block;font:400 1.4vw "+SERIF+";letter-spacing:0;text-transform:none;color:var(--dim);margin-top:.8vh;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 12vw}"+
 "#mpx .kl{position:absolute;left:8vw;right:8vw;top:17vh;height:56vh;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden}body.mpk #mpx .kl{display:none}"+
 "#mpx .kl .p0{font:400 1.7vw/1.3 "+SERIF+";color:rgba(241,244,248,.3);min-height:1.3em}#mpx .kl .p1{font:700 4vw/1.18 'Helvetica Neue','Noto Sans','Noto Sans CJK SC',Roboto,Arial,sans-serif;color:#fff;margin:3.4vh 0;text-shadow:0 .3vw 2vw rgba(0,0,0,.65);max-height:3.6em;overflow:hidden}#mpx .kl .p1.gap{color:var(--gold);letter-spacing:.6em;font-weight:400}"+
 "#mpx .kl .p2{font:400 2.3vw/1.25 "+SERIF+";color:rgba(241,244,248,.55);min-height:1.25em;max-height:2.5em;overflow:hidden}#mpx .kl .p3{font:400 1.6vw/1.3 "+SERIF+";color:rgba(241,244,248,.28);margin-top:1.8vh;min-height:1.3em;max-height:1.3em;overflow:hidden}"+
 "#mpx .kl .knote{font:italic 1.7vw/1.5 "+SERIF+";color:var(--dim);max-width:54vw}#mpx .kl .kp{align-self:stretch;height:100%;overflow:hidden;-webkit-mask-image:linear-gradient(180deg,transparent,#000 14%,#000 82%,transparent)}#mpx .kl .ll.plain p{font-size:2.2vw;color:#fff;margin-bottom:1.2vh}"+
 "#mpx .xkar .pg{position:absolute;left:22vw;right:22vw;bottom:19vh;margin:0}"+
 "#mpx .kb{position:absolute;left:0;right:0;bottom:9.5vh;display:flex;justify-content:center;gap:.7vw}#mpx .kb div{padding:1.2vh 1.4vw;border-radius:3vw;font-size:.8vw;letter-spacing:.14em;text-transform:uppercase;color:var(--dim);background:rgba(241,244,248,.1);border:.14vw solid transparent;white-space:nowrap}#mpx .kb div.sel{color:var(--gold)}#mpx .kb div.f{border-color:#fff;color:#fff;background:rgba(241,244,248,.2);box-shadow:"+GLOW+"}"+
 /* search */
 "#mpx .xsl{position:absolute;left:5vw;top:10vh;width:42vw}#mpx .xsr{position:absolute;left:51vw;top:10vh;width:44vw}"+
 "#mpx .inp{padding:1.3vh 1.2vw;border-radius:.9vw;background:rgba(241,244,248,.12);font-size:1.5vw;min-height:1.3em;margin:1.6vh 0 1.6vh}#mpx .inp i{color:var(--sky);font-style:normal}#mpx .inp span{color:var(--faint)}"+
 "#mpx .skb{display:grid;grid-template-columns:repeat(10,1fr);gap:.4vw}#mpx .skb div{padding:1.5vh 0;text-align:center;border-radius:.6vw;background:rgba(241,244,248,.08);border:.14vw solid transparent;font-size:1.2vw}#mpx .skb div.f{border-color:#fff;background:rgba(241,244,248,.22);box-shadow:"+GLOW+"}"+
 "#mpx .sr{display:flex;align-items:center;gap:1vw;padding:.6vh .6vw;border-radius:.8vw;border:.14vw solid transparent;margin-top:.7vh;background:rgba(241,244,248,.06)}#mpx .sr i{flex:0 0 7vw;height:3.94vw;border-radius:.4vw;background:#0d1320 center/cover no-repeat}#mpx .sr b{font-weight:400;font-size:1.02vw;line-height:1.25;max-height:2.5em;overflow:hidden}#mpx .sr.f{border-color:#fff;background:rgba(241,244,248,.16);box-shadow:"+GLOW+"}"+
 /* browse: mood shelves, saved lists, recently played */
 "#mpx .xbrowse{position:absolute;left:5vw;right:0;top:6vh}#mpx .bh{font:400 2.4vw "+SERIF+"}#mpx .bh small{font:400 .8vw sans-serif;letter-spacing:.3em;text-transform:uppercase;color:var(--gold);margin-left:1.2vw}"+
 "#mpx .br{margin-top:2.6vh}#mpx .mt{flex:0 0 13vw;width:13vw;height:7.3vw;border-radius:.9vw;border:.16vw solid transparent;display:flex;align-items:flex-end;padding:.8vw;box-sizing:border-box;font:400 1.4vw/1.12 "+SERIF+";position:relative;text-shadow:0 .1vw .6vw rgba(0,0,0,.5)}"+
 "#mpx .mt small{position:absolute;top:.75vw;left:.85vw;font:400 .6vw sans-serif;letter-spacing:.26em;text-transform:uppercase;opacity:.8}#mpx .mt svg{position:absolute;right:.8vw;top:.8vw;width:1.5vw;height:1.5vw}#mpx .mt.f,#mpx .lt.f{border-color:#fff;box-shadow:"+GLOW+"}"+
 "#mpx .lt{flex:0 0 auto;padding:1.3vh 1.6vw;border-radius:3vw;background:rgba(241,244,248,.1);border:.16vw solid transparent;font-size:1vw;color:#ffd166;white-space:nowrap}#mpx .lt small{color:var(--dim);margin-left:.7vw;font-size:.72vw}"+
 "#mpx .mxhint{position:absolute;left:5vw;right:5vw;bottom:3.4vh;font-size:.78vw;letter-spacing:.2em;text-transform:uppercase;color:var(--faint);white-space:nowrap;overflow:hidden}";
 document.head.appendChild(st);
 var d=document.createElement("div"); d.id="mpx"; document.body.appendChild(d);
 d.innerHTML='<div class="xbg"></div><div class="xveil"></div>'+
  '<div class="xmain"><div class="xt"></div><div class="xi"><div class="xlab"></div><div class="mxn"><b></b></div><div class="pg"><i class="pgf"></i></div><div class="xtime"><span class="pge"></span><b class="xsl2"></b><span class="pgd"></span></div><div class="xbig"></div><div class="xsm"></div></div>'+
  '<div class="xup"><div class="cap2"></div><div class="xstrip"><div class="xrail"></div></div></div></div>'+
  '<div class="xly"></div><div class="xsearch"><div class="xsl"></div><div class="xsr"></div></div><div class="xbrowse"></div>'+
  '<div class="xkar"><div class="kh"></div><div class="kl"></div><div class="pg"><i class="pgf"></i></div><div class="kb"></div></div><div class="mxhint"></div>';
 var b=document.createElement("div"); b.id="mpbar"; document.body.appendChild(b);
 b.innerHTML='<div class="pg"><i class="pgf"></i></div><i class="bc"></i><span class="bs"></span><b class="bt"></b><em><span class="pge"></span><span class="pgd"></span></em>';
})();

/* ---------- is Casa Lobo the app in front? ---------- */
var HOME={front:true};
var _onResumeHome=window.onResumeHome;
window.onResumeHome=function(){ HOME.front=true; if(MPX.on||MP.full){ tick(); } else _onResumeHome();
  if(MP.cur && MP.ducked){ MP.ducked=false; try{ MP.p.playVideo(); }catch(e){} } };
window.onLeaveHome=function(){ HOME.front=false; };

/* ---------- small fetch helpers for bytes and for POST (ids "x:") ---------- */
var XCB={}, xN=0;
function xGet(url, cb, ms){ var id="x:"+(++xN); XCB[id]=cb; B.fetch(id,url); setTimeout(function(){ if(XCB[id]){ var f=XCB[id]; delete XCB[id]; f(0,"",""); } }, ms||20000); }
function xPost(url, hdr, key, body, cb, ms){ if(!B.post) return cb(0,"",""); var id="x:"+(++xN); XCB[id]=cb; B.post(id,url,hdr,key,body); setTimeout(function(){ if(XCB[id]){ var f=XCB[id]; delete XCB[id]; f(0,"",""); } }, ms||50000); }
window.xGot=function(id, code, txt, b64){ var f=XCB[id]; if(!f) return; delete XCB[id]; f(code, txt, b64); };

/* ================= photo wall ================= */
var PICS={pend:[], party:[], shown:[], last:null, cur:0, jokeAt:0};
function picSpot(d){ var side=Math.random()<.5; d.style.left=(PARTY.on ? 3+Math.random()*78 : 2+Math.random()*12).toFixed(1)+"vw"; d.style.top=(8+Math.random()*(PARTY.on?48:44)).toFixed(1)+"vh"; }
photoShow=function(url, who, cap){ var rec=(url&&typeof url==="object")?url:{url:url,who:who,cap:cap||""}; PHOTO.url=rec.url; PICS.last=rec;
  var w=$("pics"), d=el("div","pic",'<i></i><span></span>'); d.querySelector("i").style.backgroundImage="url('"+rec.url+"')";
  d.querySelector("span").textContent=(rec.who||"")+(rec.cap?(rec.who?": ":"")+rec.cap:""); picSpot(d); d.style.transform="rotate("+(Math.random()*20-10).toFixed(1)+"deg)"; d.rec=rec; w.appendChild(d); PICS.shown.push(d);
  if(!PARTY.on) setTimeout(function(){ picDrop(d); }, 30000);
  while(PICS.shown.length>(PARTY.on?7:3)) picDrop(PICS.shown[0]); };
function picDrop(d){ var i=PICS.shown.indexOf(d); if(i<0) return; PICS.shown.splice(i,1); d.classList.add("out"); setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, 1500); }
photoOff=function(){ PHOTO.on=false; PICS.shown=[]; PICS.pend=[]; $("pics").innerHTML=""; };
/* photos wait for the home screen (they never pull him out of another app), and outside a party only show on the wheel */
setInterval(function(){ if(!PICS.pend.length || !HOME.front) return; if(!(PARTY.on || (LEVELS[L]==="main" && !overlay && !MPX.on && !MP.full))) return; photoShow(PICS.pend.shift()); }, 1000);
/* during a party the wall drifts: photos float to new spots, older ones leave, earlier ones come back */
setInterval(function(){ if(!PARTY.on || !HOME.front) return; PICS.shown.forEach(function(d){ if(Math.random()<.7) picSpot(d); });
  var all=PICS.party; if(all.length>PICS.shown.length && !PICS.pend.length){ var tries=0, rec; do { rec=all[PICS.cur++%all.length]; tries++; } while(tries<all.length && PICS.shown.some(function(d){ return d.rec===rec; }));
    if(!PICS.shown.some(function(d){ return d.rec===rec; })){ if(PICS.shown.length>=7) picDrop(PICS.shown[0]); photoShow(rec); } } }, 9000);
tgPhoto=function(m, name, secs, chat){ var ph=m.photo[m.photo.length-1], sm=m.photo[Math.max(0,m.photo.length-2)]; if(!ph||!/^[\w-]+$/.test(ph.file_id)) return;
  fetchJSON("https://api.telegram.org/bot"+CFG.tg.token+"/getFile?file_id="+ph.file_id, function(j){ var fp=j&&j.ok&&j.result&&j.result.file_path;
    if(!fp||!/^[\w\/.-]+$/.test(fp)) return tgSay(chat,"I could not load that photo.");
    var rec={fid:ph.file_id, url:"https://api.telegram.org/file/bot"+CFG.tg.token+"/"+fp, who:name, cap:String(m.caption||"").slice(0,90)}; PICS.pend.push(rec);
    if(PARTY.on){ PICS.party.push(rec); if(PICS.party.length>120) PICS.party.shift(); }
    var vis=HOME.front && (PARTY.on || LEVELS[L]==="main");
    tgSay(chat, vis ? (PARTY.on?"On the party wall.":"Your photo is on the TV for 30 seconds.") : "Got it. It shows up when the TV is back on the home screen.");
    if(PARTY.on && sm && /^[\w-]+$/.test(sm.file_id)) picJoke(sm.file_id, rec); }); };
/* a short friendly line about a party photo, written by the language model that sees a small copy of it */
function picJoke(fid, rec){ if(!CFG.llmKey || Date.now()-PICS.jokeAt<20000) return; PICS.jokeAt=Date.now();
  fetchJSON("https://api.telegram.org/bot"+CFG.tg.token+"/getFile?file_id="+fid, function(j){ var fp=j&&j.ok&&j.result&&j.result.file_path; if(!fp||!/^[\w\/.-]+$/.test(fp)) return;
    xGet("https://api.telegram.org/file/bot"+CFG.tg.token+"/"+fp, function(code, txt, b64){ if(!b64 || b64.length>700000) return;
      askRaw("You are the funny friend at a house party. A guest just sent this photo to the big screen. Write ONE short, warm, witty line about it for the room, 14 words at most. Kind and playful: never about anyone's body, looks, weight, age, or anything that could sting. Reply with ONLY JSON: {\"line\":\"...\"}",
        [{type:"image",source:{type:"base64",media_type:"image/jpeg",data:b64}},{type:"text",text:"Sent by "+rec.who+(rec.cap?", with the caption: "+rec.cap:"")+"."}],
        function(r){ if(r && typeof r.line==="string" && PARTY.on) popLine(r.line.slice(0,120)); }); }); }); }
/* the morning-after album: every photo of the party goes back to the owner in one go when the party ends */
function album(pics){ pics=pics.filter(function(p){ return p.fid; }); if(!pics.length || MOCK || !CFG.tg || !CFG.tg.owner) return; tgSay(CFG.tg.owner, "The party is over. Here are the "+pics.length+" photos of the night.");
  for(var i=0;i<pics.length;i+=10){ (function(part, n){ setTimeout(function(){ if(part.length===1) return B.fetch("tgs","https://api.telegram.org/bot"+CFG.tg.token+"/sendPhoto?chat_id="+CFG.tg.owner+"&photo="+part[0].fid+"&caption="+encodeURIComponent((part[0].who||"")+(part[0].cap?": "+part[0].cap:"")));
      B.fetch("tgs","https://api.telegram.org/bot"+CFG.tg.token+"/sendMediaGroup?chat_id="+CFG.tg.owner+"&media="+encodeURIComponent(JSON.stringify(part.map(function(p){ return {type:"photo", media:p.fid, caption:((p.who||"")+(p.cap?": "+p.cap:"")).slice(0,200)}; })))); }, 1500+n*1800); })(pics.slice(i,i+10), i/10); } }
var _pOn3=partyOn, _pOff3=partyOff;
partyOn=function(){ if(PARTY.on) return; var q=PARTY.queue; _pOn3(); PARTY.queue=q; paintQueue(); photoOff(); PICS.party=[]; };
partyOff=function(){ var pics=PICS.party.slice(); mpxClose(); _pOff3(); PICS.party=[]; album(pics); };

/* ================= the music player ================= */
var MPX={on:false, view:"main", zone:"big", bi:1, si:0, qi:0, ei:0, ki:1, bg:null, s:{text:"", ki:10, res:[], ri:0, zone:"kb", busy:false, from:"main", kar:false}, b:{r:0, c:{mix:0,list:0,rec:0}}};
MP.hist=[]; MP.full=false; MP.hide=false; MP.t=0; MP.d=0;
/* mood shelves: name, what to search, tile colour, an older name that still works by text */
var MIXES=[["Dinner","dinner jazz bossa nova mix",28],["Focus","deep focus instrumental mix",205],["Italian classics","canzoni italiane classiche mix",140,"classici italiani"],["Spanish","pop rock en español clasicos mix",8,"en espanol"],
 ["Mandarin pop","华语流行 经典 歌单",345,"华语流行"],["Party","upbeat dance party mix",290],["Sunday morning","sunday morning acoustic coffee mix",42],["Jazz","classic jazz essentials mix",255],["Hip hop","hip hop rap hits mix",0],
 ["Classical","best of classical music",180],["90s","90s hits mix",320],["Chill","chill lofi beats mix",228]];
function mpSaved(){ try{ return JSON.parse(localStorage.getItem("mplists")||"{}")||{}; }catch(e){ return {}; } }
function mpSave(o){ try{ localStorage.setItem("mplists",JSON.stringify(o)); }catch(e){} }
function mpLists(){ return Object.keys(mpSaved()).concat(MIXES.map(function(m){ return m[0]; })); }
function mpRecent(){ try{ var l=JSON.parse(localStorage.getItem("mprecent")||"[]"); return Array.isArray(l)?l.filter(function(r){ return r&&okId(r.id); }):[]; }catch(e){ return []; } }
function recentAdd(x){ if(!x||x.g2||!okId(x.id)) return; var l=mpRecent().filter(function(r){ return r.id!==x.id; }); l.unshift({id:x.id,title:String(x.title||"").slice(0,90)}); try{ localStorage.setItem("mprecent",JSON.stringify(l.slice(0,30))); }catch(e){} }
function okId(id){ return /^[\w-]{6,20}$/.test(id||""); }
function cov(id, q){ return "https://i.ytimg.com/vi/"+id+"/"+(q||"hqdefault")+".jpg"; }
/* the sharpest cover YouTube has: the big one when it exists (a missing one comes back as a tiny grey placeholder), else the standard one */
var COV={};
function covBest(id, cb){ if(COV[id]) return cb(COV[id]); var im=new Image(), done=false, fin=function(u){ if(done) return; done=true; COV[id]=u; cb(u); };
  im.onload=function(){ fin(im.naturalWidth>=640?cov(id,"maxresdefault"):cov(id)); }; im.onerror=function(){ fin(cov(id)); }; setTimeout(function(){ if(!done){ done=true; cb(cov(id)); } }, 6000); im.src=cov(id,"maxresdefault"); }
function fmt(s){ s=Math.max(0,Math.floor(s||0)); var h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return (h?h+":"+(m<10?"0":""):"")+m+":"+(x<10?"0":"")+x; }
var KAR={on:false, from:"player", orig:null, kar:null, using:"orig", busy:false, sw:false, q:""};
var SLEEP={at:0, min:0};
var _mpPlay3=mpPlay;
mpPlay=function(x, back){ if(MP.cur && MP.cur.id!==x.id && !back){ MP.hist.push(MP.cur); if(MP.hist.length>40) MP.hist.shift(); } MP.ducked=false; MP.t=0; MP.d=0;
  /* never a black box: the cover sits behind the video, and the live picture fades in once it really plays */
  var f=$("mpf"); if(f){ var show=okId(x.id) && !x.g2; f.style.backgroundImage=show?"url('"+cov(x.id)+"')":"none"; f.classList.add("ld"); MP.ldAt=Date.now(); if(show) covBest(x.id, function(u){ if(MP.cur===x) f.style.backgroundImage="url('"+u+"')"; }); }
  recentAdd(x);
  if(KAR.on){ if(KAR.sw) KAR.sw=false; else { KAR.orig=x; KAR.kar=null; KAR.using="orig"; KAR.q=""; } }
  _mpPlay3(x);
  if(MPX.on && (MPX.view==="lyrics"||MPX.view==="kar")) lyrLoad(); };
/* cover whenever the picture is not really moving: loading, buffering at the start, paused (except full screen and karaoke, where the frozen frame with its words is wanted) */
setInterval(function(){ var f=$("mpf"); if(!f || !MP.cur) return; var st=-1, t=0; try{ st=MP.p.getPlayerState(); t=MP.p.getCurrentTime(); }catch(e){} var bd=document.body, big=bd.classList.contains("mpv")||bd.classList.contains("mpk");
  if(f.classList.contains("ld")){ if((st===1 && t>0.8) || (st===2 && big && t>0.8)){ f.classList.remove("ld"); if(LYR.synced && LYR.id===MP.cur.id){ try{ MP.p.unloadModule("captions"); }catch(e){} } } }
  else if(st===2 && !big) f.classList.add("ld"); }, 400);
function vtSet(n){ n=String(n); if(!/^[012]$/.test(n)) n="1"; try{ localStorage.setItem("mpvt", n); }catch(e){} document.body.classList.toggle("vt0", n==="0"); document.body.classList.toggle("vt2", n==="2"); return n; }
(function(){ var n="1"; try{ n=localStorage.getItem("mpvt")||"1"; }catch(e){} vtSet(n); })();
function mpPrev(){ var x=MP.hist.pop(); if(!x) return null; if(MP.cur) PARTY.queue.unshift(MP.cur); mpPlay(x, true); paintQueue(); return x; }
var _mpStop3=mpStop;
mpStop=function(){ mpFull(false); SLEEP.at=0; SLEEP.min=0; _mpStop3(); try{ MP.p&&MP.p.setVolume&&MP.p.setVolume(100); }catch(e){} };
function mpFull(on){ MP.full=!!on && !!MP.cur; document.body.classList.toggle("mpv", MP.full); if(MP.full) document.body.classList.remove("mpa"); mpPaint(); }
function ytList(q, cb){ if(!CFG.ytKey) return cb([]);
  fetchJSON("https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=10&videoEmbeddable=true&videoSyndicated=true&q="+encodeURIComponent(q)+"&key="+encodeURIComponent(CFG.ytKey), function(j){
    cb(((j&&j.items)||[]).filter(function(it){ return it.id&&/^[\w-]{11}$/.test(it.id.videoId||""); }).map(function(it){ return {id:it.id.videoId, title:strip(it.snippet.title).slice(0,90)}; })); }, 14000); }
/* play now (the default), queue, or video (full screen) */
playSong=function(q, name, say, mode){ ytList(q, function(l){ if(!l.length) return say("I found nothing for \""+q+"\"."); var r=l[0], x={id:r.id,title:r.title,name:name};
  if(mode==="queue" && MP.cur){ PARTY.queue.push(x); paintQueue(); mpPaint(); return say("Queued: "+r.title); }
  YTS.list=l; YTS.i=0; mpPlay(x); if(mode==="video"){ B.front&&B.front(); mpFull(true); return say("On the TV, full screen: "+r.title+"\nBack on the remote makes it small again."); }
  say("Playing: "+r.title+"\nSay pause, next, queue <song>, or stop the music."); }); };
function mpPlayList(name, say){ say=say||toast; var n=norm(name), sv=mpSaved(), k=Object.keys(sv).filter(function(x){ return norm(x)===n; })[0] || Object.keys(sv).filter(function(x){ return norm(x).indexOf(n)>=0; })[0];
  if(k && sv[k].length){ var l=sv[k].slice(); PARTY.queue=l.slice(1).map(function(x){ return {id:x.id,title:x.title,name:k}; }); YTS.list=[]; YTS.i=0; mpPlay({id:l[0].id,title:l[0].title,name:k}); paintQueue(); return say("Playing your list "+k+" ("+l.length+" songs)."); }
  var is=function(m){ return norm(m[0])===n || (m[3] && norm(m[3])===n); }, has=function(m){ var a=norm(m[0]), b=m[3]?norm(m[3]):""; return a.indexOf(n)>=0 || n.indexOf(a)>=0 || (b && (b.indexOf(n)>=0 || n.indexOf(b)>=0)); };
  var mx=MIXES.filter(is)[0] || MIXES.filter(has)[0];
  if(mx) return playSong(mx[1], mx[0], say); return playSong(name+" mix", "", say); }
function mpIsFav(){ return !!(MP.cur && (mpSaved().Favourites||[]).some(function(x){ return x.id===MP.cur.id; })); }
function mpFav(quiet){ if(!MP.cur){ if(!quiet) toast("Nothing is playing"); return null; } var sv=mpSaved(), l=sv.Favourites||[], i=l.map(function(x){ return x.id; }).indexOf(MP.cur.id), on=i<0;
  if(!on) l.splice(i,1); else l.push({id:MP.cur.id,title:MP.cur.title}); if(!quiet) toast(on?"Saved to Favourites":"Removed from Favourites"); if(l.length) sv.Favourites=l; else delete sv.Favourites; mpSave(sv); mpxPaint(); return on; }
function mpSaveList(name){ if(!MP.cur) return 0; var l=[MP.cur].concat(PARTY.queue).map(function(x){ return {id:x.id,title:x.title}; }), seen={}; l=l.filter(function(x){ if(seen[x.id]) return false; seen[x.id]=1; return true; }).slice(0,60);
  var sv=mpSaved(); sv[String(name).slice(0,24)]=l; mpSave(sv); mpxPaint(); return l.length; }

/* ---------- sleep timer: the music fades over the last 20 seconds, then stops ---------- */
function sleepSet(min){ min=Math.max(0,Math.min(600,Math.round(+min||0))); SLEEP.min=min; SLEEP.at= min ? Date.now()+min*60000 : 0; try{ MP.p&&MP.p.setVolume&&MP.p.setVolume(100); }catch(e){} mpPaint(); return min; }
function sleepLeft(){ return SLEEP.at?Math.max(1,Math.ceil((SLEEP.at-Date.now())/60000)):0; }
function sleepCycle(){ var o=[0,30,60,90], i=o.indexOf(SLEEP.min||0); return sleepSet(o[(i+1)%o.length]); }
setInterval(function(){ if(!SLEEP.at) return; if(!MP.cur){ SLEEP.at=0; SLEEP.min=0; return; } var left=(SLEEP.at-Date.now())/1000;
  if(left<=0){ mpStop(); toast("Sleep timer: the music is off"); }
  else if(left<=20){ try{ MP.p.setVolume(Math.max(0,Math.round(left/20*100))); }catch(e){} } }, 1000);
setInterval(function(){ if(SLEEP.at && MP.cur) mpPaint(); }, 30000);

/* ---------- lyrics: LRCLIB (free, no key). Time-stamped when it has them, plain text otherwise ---------- */
var LYR={id:"", state:"idle", lines:[], plain:[], synced:false, off:0, i:-2, n:0, wait:0}, LYC={};
var LNOISE=/official|video|audio|lyric|letra|\bhd\b|\bhq\b|\b4k\b|\bmv\b|m\/v|visuali|remaster|\blive\b|en vivo|explicit|version|versión|karaoke|instrumental|\bfeat|\bft\b|\bprod\b|\bcover\b|\bedit\b|\bmix\b|\d{4}|subtitulad|sub español|官方|完整|高清|歌詞|歌词|字幕|動態|动态/i;
/* "Artist - Song (Official Video) [4K]" becomes artist, song and a clean search line */
function lyrClean(t){ var s=String(t||"").replace(/[【《「『〈（［]/g," (").replace(/[】》」』〉）］]/g,") ");
  s=s.replace(/[\(\[\{]([^\(\)\[\]\{\}]*)[\)\]\}]/g, function(m, inner){ return LNOISE.test(inner)?" ":" "+inner+" "; });
  s=s.split(/\s[|｜]\s|\s\/\/\s/)[0];
  s=s.replace(/\s(?:feat\.?|ft\.?|featuring)\s[^-–—]*/i," ");
  s=s.replace(/\b(?:official\s+)?(?:music\s+|lyrics?\s+|lyric\s+)?(?:video|audio|visuali[sz]er)\b|\bofficial\b|\bwith lyrics\b|\blyrics?\b|\bletra\b|\bvideo ?clip\b|\bvideo oficial\b|\boficial\b|\bufficiale\b|\bkaraoke\b|\binstrumental\b|\bremaster(?:ed)?\b|\b(?:hd|hq|4k|mv)\b|\bm\/v\b/gi," ");
  s=s.replace(/官方|完整版|高清|歌詞版?|歌词版?|字幕|動態|动态/g," ").replace(/["“”‘’«»]/g," ").replace(/\s+/g," ").trim();
  var p=s.split(/\s+[-–—:]\s+|\s+[-–—]|[-–—]\s+/), a=(p[0]||"").trim(), so=(p[1]||"").trim(); if(!so){ so=a; a=""; }
  return {a:a, s:so, q:(a+" "+so).trim()}; }
function lyrParse(txt){ var out=[]; String(txt||"").split(/\r?\n/).forEach(function(ln){ var re=/\[(\d+):(\d+(?:[.:]\d+)?)\]/g, m, ts=[], last=0; while((m=re.exec(ln))){ ts.push((+m[1])*60+(+String(m[2]).replace(":","."))); last=re.lastIndex; }
    var s=ln.slice(last).trim(); ts.forEach(function(t){ out.push({t:t, s:s}); }); }); out.sort(function(a,b){ return a.t-b.t; }); return out; }
function lyrFetch(q, cb){ if(!q || q.length<2) return cb([]); fetchJSON("https://lrclib.net/api/search?q="+encodeURIComponent(q.slice(0,120)), function(j){ cb(Array.isArray(j)?j:[]); }, 14000); }
function lyrPick(l, artist){ l=l.filter(function(r){ return r && !r.instrumental && (r.syncedLyrics||r.plainLyrics); });
  if(artist){ var a=norm(artist); l=l.filter(function(r){ var ra=norm(r.artistName||""); return ra && (ra.indexOf(a)>=0 || a.indexOf(ra)>=0 || a.split(" ").some(function(w){ return w.length>2 && (" "+ra+" ").indexOf(" "+w+" ")>=0; })); }); }
  if(!l.length) return null; var d=MP.d||0, diff=function(r){ return d>0&&r.duration?Math.abs(r.duration-d):0; };
  var syn=l.filter(function(r){ return r.syncedLyrics; }).sort(function(x,y){ return diff(x)-diff(y); })[0];
  /* the time stamps only fit when the recording is the same length as what is playing; otherwise show the words without following them */
  if(syn && (d<=0 || diff(syn)<=10)) return {rec:syn, synced:true};
  return {rec:syn||l.slice().sort(function(x,y){ return diff(x)-diff(y); })[0], synced:false}; }
function lyrSong(){ return (KAR.on && KAR.using==="kar" && KAR.orig) ? KAR.orig : MP.cur; }
function lyrSet(id, r){ LYR.id=id; LYR.off=0; LYR.i=-2; LYR.lines=[]; LYR.plain=[]; LYR.synced=false;
  if(!r || !r.rec){ LYR.state="none"; return lyrPaint(true); }
  if(r.synced){ LYR.lines=lyrParse(r.rec.syncedLyrics); LYR.synced=LYR.lines.length>1; }
  if(!LYR.synced){ LYR.plain=String(r.rec.plainLyrics||String(r.rec.syncedLyrics||"").replace(/\[[\d:.]+\]/g,"")).split(/\r?\n/).map(function(s){ return s.trim(); }); if(!LYR.plain.join("").length){ LYR.state="none"; return lyrPaint(true); } }
  LYR.state="ok"; lyrPaint(true); mpxPaint(); }
function lyrLoad(){ if(MPX.view==="kar" && KAR.using==="kar" && MP.cur) return lyrPaint(true); var x=lyrSong(); if(!x || x.g2 || MP.secret || !okId(x.id)){ LYR.id=""; LYR.state="none"; LYR.lines=[]; LYR.plain=[]; LYR.synced=false; return lyrPaint(true); }
  if(LYR.id===x.id && LYR.state!=="idle") return lyrPaint(true);
  LYR.n++; LYR.id=x.id; LYR.lines=[]; LYR.plain=[]; LYR.synced=false; LYR.i=-2; LYR.off=0;
  if(LYC[x.id]) return lyrSet(x.id, LYC[x.id]);
  /* wait a moment for the song's length: it tells the right recording apart */
  LYR.state="wait"; LYR.wait=Date.now(); lyrPaint(true); if(MP.d>0) lyrGo(); }
function lyrGo(){ var x=lyrSong(); if(!x || LYR.id!==x.id) return; var run=LYR.n, id=x.id, c=lyrClean(x.title); LYR.state="load";
  var done=function(r){ if(run!==LYR.n || LYR.id!==id) return; if(r) LYC[id]=r; lyrSet(id, r); };
  lyrFetch(c.q, function(l){ var r=lyrPick(l, null); if(r || !c.a || !c.s) return done(r); lyrFetch(c.s, function(l2){ done(lyrPick(l2, c.a)); }); }); }
function lyrIndex(t){ var L=LYR.lines, i=-1; for(var k=0;k<L.length;k++){ if(L[k].t<=t) i=k; else break; } return i; }
function lyrText(i){ var L=LYR.lines; return (i>=0 && i<L.length) ? L[i].s : ""; }
function lyrPaint(full){ if(!MPX.on) return; var v=MPX.view; if(v!=="lyrics" && v!=="kar") return; var X=$("mpx"), note= !MP.cur ? "" : LYR.state==="none" ? "No words found for this one." : (LYR.state==="ok" ? "" : "Looking for the words…");
  var plainHtml=function(){ return '<div class="ll plain">'+LYR.plain.map(function(s){ return "<p>"+esc(s)+"</p>"; }).join("")+"</div>"; };
  var slide=function(R, H){ var over=Math.max(0, R.scrollHeight-H*0.7), fr= MP.d>40 ? Math.max(0,Math.min(1,(MP.t-10)/(MP.d-35))) : 0; R.style.transform="translateY("+Math.round(H*0.12-over*fr)+"px)"; };
  if(v==="lyrics"){ var P=X.querySelector(".xly");
    if(full || !P.firstChild) P.innerHTML= LYR.state==="ok" ? (LYR.synced ? '<div class="ll">'+LYR.lines.map(function(l){ return "<p>"+(esc(l.s)||"♪")+"</p>"; }).join("")+"</div>" : plainHtml()) : '<div class="lnote">'+note+"</div>";
    var R=P.querySelector(".ll"); if(!R) return; var H=P.clientHeight||1;
    if(LYR.synced){ var ps=R.children, i=LYR.i; for(var k=0;k<ps.length;k++){ var cn= k===i?"on":(k<i?"past":""); if(ps[k].className!==cn) ps[k].className=cn; } var p=ps[Math.max(0,i)]; if(p) R.style.transform="translateY("+Math.round(H*0.4-p.offsetTop-p.offsetHeight/2)+"px)"; }
    else slide(R, H);
    return; }
  var K=X.querySelector(".kl");
  if(KAR.using==="kar" && MP.cur){ if(K.firstChild) K.innerHTML=""; return; }
  if(!MP.cur){ K.innerHTML='<div class="knote">Pick a song to sing.<br>Press OK on Search a song, or text the TV: karaoke Bohemian Rhapsody</div>'; return; }
  if(LYR.state!=="ok"){ K.innerHTML='<div class="knote">'+(LYR.state==="none"?"No words found for this one. Sing it from memory.":note)+"</div>"; return; }
  if(!LYR.synced){ if(full || !K.querySelector(".ll")) K.innerHTML='<div class="kp">'+plainHtml()+"</div>"; var R2=K.querySelector(".ll"); if(R2) slide(R2, K.clientHeight||1); return; }
  var j=Math.max(-1,LYR.i), cur=lyrText(j), nx=j+1; while(nx<LYR.lines.length && !LYR.lines[nx].s) nx++; var gap=!cur;
  K.innerHTML='<div class="p0">'+esc(j>0?lyrText(j-1):"")+'</div><div class="p1'+(gap?" gap":"")+'">'+(gap?"♪ ♪ ♪":esc(cur))+'</div><div class="p2">'+esc(lyrText(nx))+'</div><div class="p3">'+esc(lyrText(nx+1))+"</div>"; }
/* follow the song: four times a second while the words are on screen */
setInterval(function(){ if(!MPX.on || !HOME.front || (MPX.view!=="lyrics" && MPX.view!=="kar")) return;
  if(LYR.state==="wait"){ if(MP.d>0 || Date.now()-LYR.wait>8000) lyrGo(); return; }
  if(LYR.state!=="ok" || !MP.cur) return;
  if(!LYR.synced) return lyrPaint(false);
  var t=MP.t; try{ t=MP.p.getCurrentTime()||0; }catch(e){} var i=lyrIndex(t+LYR.off+0.25); if(i!==LYR.i){ LYR.i=i; lyrPaint(false); } }, 250);

/* ---------- karaoke: big words in the middle of the screen; the backing-track video when YouTube has one ---------- */
var KARRE=/karaoke|カラオケ|卡拉|伴奏|ktv/i;
function karShow(from){ KAR.on=true; KAR.from=from||"player"; MPX.on=true; MPX.view="kar"; MPX.ki=MP.cur?1:0; document.body.classList.add("mpx"); if(MP.cur) lyrLoad(); mpxPaint(); }
function karOpen(from){ if(!(KAR.kar && MP.cur===KAR.kar)){ KAR.orig=MP.cur; KAR.kar=null; KAR.using="orig"; KAR.q=""; } karShow(from); }
function karOff(){ if(!KAR.on) return; KAR.on=false; if(MPX.on && MPX.view==="kar"){ if(KAR.from==="player" && MP.cur){ MPX.view="main"; MPX.zone="small"; mpxPaint(); } else mpxClose(); } }
function karSwitch(say){ say=say||toast; if(KAR.busy) return;
  if(KAR.using==="kar"){
    if(KAR.orig){ KAR.using="orig"; KAR.sw=true; mpPlay(KAR.orig, true); return say("Back to the original: "+KAR.orig.title); }
    if(!KAR.q || !CFG.ytKey) return say("I do not know the original of this one.");
    KAR.busy=true; mpxPaint(); return ytList(KAR.q, function(l){ KAR.busy=false; if(!l.length || !KAR.on){ mpxPaint(); return say("I could not find the original."); }
      KAR.orig={id:l[0].id,title:l[0].title,name:""}; KAR.using="orig"; KAR.sw=true; mpPlay(KAR.orig, true); say("The original: "+l[0].title); }); }
  if(KAR.kar){ KAR.using="kar"; KAR.sw=true; mpPlay(KAR.kar, true); return say("Karaoke version: "+KAR.kar.title); }
  var base=KAR.orig||MP.cur; if(!base) return say("Nothing is playing. Search a song first.");
  if(!CFG.ytKey) return say("I can't search YouTube yet.");
  KAR.busy=true; mpxPaint();
  ytList(lyrClean(base.title).q+" karaoke", function(l){ KAR.busy=false; var k=l.filter(function(r){ return KARRE.test(r.title); })[0];
    if(!k || !KAR.on){ mpxPaint(); return say("I found no karaoke version of this one. Sing over the original."); }
    KAR.orig=base; KAR.kar={id:k.id,title:k.title,name:"Karaoke"}; KAR.using="kar"; KAR.sw=true; mpPlay(KAR.kar, true); say("Karaoke version: "+k.title); }); }
/* "karaoke <song>": the karaoke version when there is one, the original with the words on screen when there is not */
function karSong(q, say, from){ say=say||toast; if(!CFG.ytKey) return say("I can't search YouTube yet.");
  var go=function(x, using){ KAR.on=true; KAR.orig= using==="orig"?x:null; KAR.kar= using==="kar"?x:null; KAR.using=using; KAR.q=q; KAR.sw=true; mpPlay(x); karShow(from||"direct"); };
  ytList(q+" karaoke", function(l){ var k=l.filter(function(r){ return KARRE.test(r.title); })[0];
    if(k){ go({id:k.id,title:k.title,name:"Karaoke"}, "kar"); return say("Karaoke on the TV: "+k.title+"\nSay \"karaoke off\" when you are done."); }
    ytList(q, function(l2){ if(!l2.length) return say("I found nothing for \""+q+"\"."); go({id:l2[0].id,title:l2[0].title,name:""}, "orig"); say("I found no karaoke version, so here is the original with the words on screen: "+l2[0].title); }); }); }
function karBtns(){ var b=[{k:"search",n:"Search a song"}]; if(MP.cur){ b.push({k:"ver",n:KAR.busy?"Looking…":(KAR.using==="kar"?"Original version":"Karaoke version"),sel:KAR.using==="kar"},{k:"pp",n:MP.paused?"Play":"Pause"},{k:"full",n:"Full screen"});
    if(KAR.using!=="kar" && LYR.state==="ok" && LYR.synced) b.push({k:"early",n:"Words earlier"},{k:"late",n:"Words later"}); }
  b.push({k:"exit",n:"Exit karaoke"}); return b; }
function karAct(k){ if(k==="search") searchOpen(true); else if(k==="ver") karSwitch(); else if(k==="pp") mpToggle(); else if(k==="full"){ if(MP.cur) mpFull(true); }
  else if(k==="early"||k==="late"){ LYR.off=Math.max(-15,Math.min(15,LYR.off+(k==="early"?.5:-.5))); LYR.i=-2; toast(LYR.off?"Words "+Math.abs(LYR.off).toFixed(1)+" s "+(LYR.off>0?"earlier":"later"):"Words back in step"); }
  else if(k==="exit") karOff(); }

/* ---------- the screen ---------- */
/* what comes next: the queue, then the rest of the last search */
function mxUp(){ var l=PARTY.queue.map(function(x,i){ return {x:x, src:"q", i:i}; }); for(var i=YTS.i+1;i<YTS.list.length;i++) l.push({x:YTS.list[i], src:"y", i:i}); return l.slice(0,40); }
var IC={prev:'<path d="M6 5v14"/><path class="s" d="M19 5 9 12l10 7z"/>', next:'<path d="M18 5v14"/><path class="s" d="M5 5l10 7-10 7z"/>', play:'<path class="s" d="M8 5l11 7-11 7z"/>', pause:'<path d="M8.5 5v14M15.5 5v14" stroke-width="3.2"/>',
 search:'<circle cx="11" cy="11" r="6"/><path d="M16 16l4.5 4.5"/>', fav:'<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>', favon:'<path class="s" d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>',
 full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', lyrics:'<path d="M5 6h14M5 10h9M5 14h14M5 18h7"/>', kar:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
 sleep:'<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>', mixes:'<rect x="4" y="4" width="7" height="7" rx="1.2"/><rect x="13" y="4" width="7" height="7" rx="1.2"/><rect x="4" y="13" width="7" height="7" rx="1.2"/><rect x="13" y="13" width="7" height="7" rx="1.2"/>',
 pic:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-4 4 3 3-2 6 4"/>', snd:'<path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
 bar:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16.5h18" stroke-width="2.6"/>', yt:'<rect x="3" y="6" width="18" height="12" rx="3.5"/><path class="s" d="M10 9.5l5 2.5-5 2.5z"/>', stop:'<rect class="s" x="6.5" y="6.5" width="11" height="11" rx="1.6"/>'};
function svg(k){ return '<svg viewBox="0 0 24 24">'+IC[k]+"</svg>"; }
var MXBIG=[{k:"prev",ic:"prev",tip:"Previous song"},{k:"pp",ic:function(){ return MP.cur&&!MP.paused?"pause":"play"; },tip:function(){ return MP.cur?(MP.paused?"Play":"Pause"):"Pick something to play"; }},{k:"next",ic:"next",tip:"Next song"}];
var MXB=[{k:"search",ic:"search",n:"Search",tip:"Search YouTube for a song"},
 {k:"fav",ic:function(){ return mpIsFav()?"favon":"fav"; },n:"Favourite",sel:mpIsFav,tip:"Keep this song in your Favourites list"},
 {k:"full",ic:"full",n:"Full",tip:"Video on the whole screen"},{k:"lyrics",ic:"lyrics",n:"Lyrics",tip:"The words of this song"},
 {k:"kar",ic:"kar",n:"Karaoke",tip:"Big words to sing along",sel:function(){ return KAR.on; }},
 {k:"sleep",ic:"sleep",n:function(){ return SLEEP.at?sleepLeft()+" min":"Sleep"; },sel:function(){ return !!SLEEP.at; },tip:"Sleep timer: 30, 60, 90 minutes or off"},
 {k:"mixes",ic:"mixes",n:"Mixes",tip:"Mood mixes, your lists and recently played"},
 {k:"view",ic:function(){ return document.body.classList.contains("mpa")?"snd":"pic"; },n:function(){ return document.body.classList.contains("mpa")?"Sound":"Picture"; },tip:"Switch between video and sound only"},
 {k:"bar",ic:"bar",n:"Mini bar",sel:function(){ return !MP.hide; },tip:"Show or hide the slim bar on the other screens"},
 {k:"yt",ic:"yt",n:"YouTube",tip:"Open this song in the YouTube app"},{k:"stop",ic:"stop",n:"Stop",tip:"Stop the music"}];
function mxAct(k){ var need=function(){ if(MP.cur) return true; toast("Nothing is playing"); return false; };
  if(k==="prev"){ if(!mpPrev()) toast("No earlier song"); } else if(k==="pp"){ if(MP.cur) mpToggle(); else browseOpen(); } else if(k==="next") mpNext(false);
  else if(k==="search") searchOpen(false); else if(k==="fav") mpFav(); else if(k==="full"){ if(need()) mpFull(true); }
  else if(k==="lyrics"){ if(need()){ MPX.view="lyrics"; lyrLoad(); } } else if(k==="kar") karOpen("player");
  else if(k==="sleep"){ if(SLEEP.at || need()){ var m=sleepCycle(); toast(m?"Sleep timer: the music stops in "+m+" minutes":"Sleep timer off"); } }
  else if(k==="mixes") browseOpen(); else if(k==="view") document.body.classList.toggle("mpa");
  else if(k==="bar"){ MP.hide=!MP.hide; document.body.classList.toggle("mphide", MP.hide); toast(MP.hide?"The slim bar is hidden":"The slim bar shows on the other screens"); }
  else if(k==="stop") mpStop(); else if(k==="yt"){ var cur=MP.cur; if(cur && okId(cur.id)){ try{ MP.p.pauseVideo(); }catch(e){} if(!B.view(CFG.youtube.pkg, CFG.youtube.cls, "https://www.youtube.com/watch?v="+cur.id)) B.launch(CFG.youtube.pkg); } else B.launch(CFG.youtube.pkg); } }
function mpxOpen(view){ MPX.on=true; MPX.view= view==="lyrics"&&MP.cur ? "lyrics" : (view==="browse"||!MP.cur ? "browse" : "main"); MPX.zone="big"; MPX.bi=1; MPX.b.r=0; document.body.classList.add("mpx"); if(MPX.view==="lyrics") lyrLoad(); mpxPaint(); }
function mpxClose(){ if(!MPX.on) return; MPX.on=false; KAR.on=false; document.body.classList.remove("mpx","mpt","mpk"); if(window.hubPaint) hubPaint(); }
function browseOpen(){ MPX.view="browse"; MPX.b.r=0; }
function searchOpen(kar){ var S=MPX.s; S.from= MPX.view==="search" ? S.from : MPX.view; S.kar=!!kar; S.zone="kb"; MPX.view="search"; mpxPaint(); }
function browseRows(){ var sv=mpSaved(), rows=[{k:"mix", cap:"Moods and mixes", items:[{search:1}].concat(MIXES.map(function(m){ return {mix:m}; }))}], ks=Object.keys(sv);
  if(ks.length) rows.push({k:"list", cap:"Your lists", items:ks.map(function(n){ return {list:n, n:sv[n].length}; })});
  var rc=mpRecent(); if(rc.length) rows.push({k:"rec", cap:"Recently played", items:rc.map(function(r){ return {rec:r}; })}); return rows; }
/* keep the focused tile in view: the rail slides so it sits near the middle */
function railFit(rail){ if(!rail) return; var f=rail.querySelector(".f")||rail.querySelector(".cur"), w=rail.parentNode.clientWidth, x=0; if(f && w){ x=Math.max(0, Math.min(f.offsetLeft-(w-f.offsetWidth)/2, rail.scrollWidth-w+w*0.06)); } rail.style.transform="translateX("+(-Math.round(x))+"px)"; }
var KB="1234567890QWERTYUIOPASDFGHJKL'ZXCVBNM".split("").concat(["␣","⌫","GO"]);
function mpxPaint(){ if(!MPX.on) return; var val=function(x){ return typeof x==="function"?x():x; }, X=$("mpx"), c=MP.cur, sec=!!MP.secret, v=MPX.view, bd=document.body, mpa=bd.classList.contains("mpa"), hint="";
  if(X.className!=="v-"+v) X.className="v-"+v;
  bd.classList.toggle("mpt", !!c && !mpa && (v==="main"||v==="lyrics")); bd.classList.toggle("mpk", !!c && v==="kar" && KAR.using==="kar");
  var bgid=(c && !sec && !c.g2 && okId(c.id)) ? c.id : "";
  if(MPX.bg!==bgid){ MPX.bg=bgid; X.querySelector(".xbg").style.backgroundImage= bgid ? "url('"+cov(bgid,"mqdefault")+"')" : "none"; var xt=X.querySelector(".xt"); xt.style.backgroundImage= bgid ? "url('"+cov(bgid)+"')" : "none";
    if(bgid) covBest(bgid, function(u){ if(MPX.bg===bgid) xt.style.backgroundImage="url('"+u+"')"; }); }
  var title= c ? (sec ? "Name that tune" : c.title) : "";
  if(v==="main" || v==="lyrics"){
    X.querySelector(".xt").innerHTML= c ? (mpa ? '<div class="xtag">Sound only</div>' : "") : '<div class="xtn"><b>♫</b>Nothing is playing<span>Press OK to pick a mix, or text the TV: play some jazz</span></div>';
    X.querySelector(".xlab").textContent= c ? (MP.paused?"Paused":"Now playing")+(c.name?" · from "+c.name:"") : "The house player";
    X.querySelector(".mxn b").textContent= c ? title : "Music";
    X.querySelector(".xsl2").textContent= SLEEP.at ? "Sleep timer · "+sleepLeft()+" min" : "";
    var big=X.querySelector(".xbig"), sm=X.querySelector(".xsm"); big.innerHTML=""; sm.innerHTML="";
    MXBIG.forEach(function(b,i){ big.appendChild(el("div",(b.k==="pp"?"pp ":"")+(MPX.zone==="big"&&i===MPX.bi?"f":""), svg(val(b.ic)))); });
    MXB.forEach(function(b,i){ sm.appendChild(el("div",(MPX.zone==="small"&&i===MPX.si?"f ":"")+(b.sel&&b.sel()?"sel":""), "<i>"+svg(val(b.ic))+"</i>"+esc(val(b.n)))); });
    var up=mxUp(), rail=X.querySelector(".xrail"); if(MPX.qi>=up.length) MPX.qi=Math.max(0,up.length-1); if((MPX.zone==="strip"||MPX.zone==="edit") && !up.length) MPX.zone="small";
    X.querySelector(".xup .cap2").innerHTML="Up next"+(PARTY.queue.length?"<small>"+PARTY.queue.length+" queued</small>":(up.length?"<small>more from your last search</small>":""));
    rail.innerHTML= up.length ? up.map(function(u,i){ var on=(MPX.zone==="strip"||MPX.zone==="edit") && i===MPX.qi, hide=sec||u.x.g2;
        return '<div class="qc'+(u.src==="y"?" dim":"")+(on&&MPX.zone==="strip"?" f":"")+(on?" cur":"")+'"><i'+(okId(u.x.id)&&!hide?' style="background-image:url(\''+cov(u.x.id,"mqdefault")+'\')"':"")+"></i><b>"+esc(u.x.title)+"</b>"+(u.x.name?"<small>"+esc(u.x.name)+"</small>":"")+
          (on?'<div class="qe"><span class="'+(MPX.zone==="edit"&&MPX.ei===0?"f":"")+'">Play next</span><span class="'+(MPX.zone==="edit"&&MPX.ei===1?"f":"")+'">Remove</span></div>':"")+"</div>"; }).join("")
      : '<div class="none">Nothing queued. Add songs from Search or Mixes, or text the TV: queue Billie Jean</div>';
    railFit(rail);
    if(v==="lyrics") hint="OK pause or play · ◀ ▶ skip 10 seconds"+(LYR.state==="ok"&&LYR.synced?" · ▲ ▼ words earlier or later":"")+" · Back to the player";
    else hint= MPX.zone==="big" ? val(MXBIG[MPX.bi].tip)+" · ▲ mixes · ▼ more · Back closes" : MPX.zone==="small" ? val(MXB[MPX.si].tip)+" · ▼ up next" : MPX.zone==="strip" ? "OK plays it now · ▼ play next or remove · ▲ controls" : "OK chooses · ▲ back to the song";
    if(v==="lyrics") lyrPaint(false); }
  else if(v==="search"){ var S=MPX.s;
    X.querySelector(".xsl").innerHTML='<div class="cap2">'+(S.kar?"Search a song to sing":"Search YouTube")+'</div><div class="inp">'+(S.text?esc(S.text):"")+'<i>▏</i>'+(S.text?"":"<span>type with the arrows</span>")+'</div><div class="skb">'+KB.map(function(k,i){ return '<div class="'+(S.zone==="kb"&&i===S.ki?"f":"")+'">'+k+"</div>"; }).join("")+"</div>";
    X.querySelector(".xsr").innerHTML='<div class="cap2">Results</div>'+(S.busy?'<div class="none">Searching…</div>':(S.res.length?S.res.map(function(x,i){ return '<div class="sr'+(S.zone==="res"&&i===S.ri?" f":"")+'"><i style="background-image:url(\''+cov(x.id,"mqdefault")+'\')"></i><b>'+esc(x.title)+"</b></div>"; }).join(""):'<div class="none">Type a song or an artist, then GO.</div>'));
    hint= S.zone==="kb" ? "Type with the arrows and OK · GO searches · Back closes search" : (S.kar ? "OK sings this one · ▲ ◀ keyboard" : "OK plays it now · ▶ adds it to the queue · ▲ ◀ keyboard"); }
  else if(v==="browse"){ var rows=browseRows(), Bs=MPX.b; if(Bs.r>=rows.length) Bs.r=rows.length-1;
    var H='<div class="bh">Music<small>'+(c?"now playing: "+esc(title.slice(0,60)):"pick something to play")+"</small></div>";
    rows.forEach(function(r, ri){ if(Bs.c[r.k]>=r.items.length) Bs.c[r.k]=r.items.length-1; if(Bs.c[r.k]<0) Bs.c[r.k]=0;
      H+='<div class="br"><div class="cap2">'+r.cap+'</div><div class="brw"><div class="brl" data-k="'+r.k+'">'+r.items.map(function(it, i){ var f=(ri===Bs.r && i===Bs.c[r.k]) ? " f" : "";
        if(it.search) return '<div class="mt'+f+'" style="background:rgba(241,244,248,.1)"><small>YouTube</small>'+svg("search")+"Search</div>";
        if(it.mix) return '<div class="mt'+f+'" style="background:linear-gradient(135deg,hsl('+it.mix[2]+',52%,36%),hsl('+((it.mix[2]+38)%360)+',58%,15%))"><small>Mix</small>'+esc(it.mix[0])+"</div>";
        if(it.list) return '<div class="lt'+f+'">'+esc(it.list)+"<small>"+it.n+(it.n===1?" song":" songs")+"</small></div>";
        return '<div class="qc'+f+'"><i style="background-image:url(\''+cov(it.rec.id,"mqdefault")+'\')"></i><b>'+esc(it.rec.title)+"</b></div>"; }).join("")+"</div></div></div>"; });
    var W=X.querySelector(".xbrowse"), old={}, rl=W.querySelectorAll(".brl"), q; for(q=0;q<rl.length;q++) old[rl[q].getAttribute("data-k")]=rl[q].style.transform;
    W.innerHTML=H; rl=W.querySelectorAll(".brl"); for(q=0;q<rl.length;q++){ rl[q].style.transform=old[rl[q].getAttribute("data-k")]||""; railFit(rl[q]); }
    hint="OK plays it · ◀ ▶ choose · ▲ ▼ rows · Back "+(c?"to the player":"closes")+" · from the phone: save this as dinner"; }
  else if(v==="kar"){ var kb=karBtns(); if(MPX.ki>=kb.length) MPX.ki=kb.length-1;
    X.querySelector(".kh").innerHTML="Karaoke"+(c?"<b>"+esc(title)+"</b>":"");
    X.querySelector(".kb").innerHTML=kb.map(function(b,i){ return '<div class="'+(i===MPX.ki?"f ":"")+(b.sel?"sel":"")+'">'+esc(b.n)+"</div>"; }).join("");
    X.querySelector(".xkar .pg").style.display=c?"":"none";
    hint= KAR.using==="kar"&&c ? "The words are in the video · ◀ ▶ choose · OK · Back leaves karaoke" : "◀ ▶ choose · OK · Back leaves karaoke";
    lyrPaint(false); }
  X.querySelector(".mxhint").textContent=hint; }
/* the slim bar and the remote's own play/pause (through Android) follow every change */
function barPaint(){ var b=$("mpbar"), c=MP.cur; if(!b || !c) return; var hide=MP.secret||c.g2;
  b.querySelector(".bc").style.backgroundImage=(!hide && okId(c.id)) ? "url('"+cov(c.id,"mqdefault")+"')" : "none";
  b.querySelector(".bs").textContent=(MP.paused?"Paused":"Now playing")+(SLEEP.at?" · sleep "+sleepLeft()+" min":""); b.querySelector(".bt").textContent=MP.secret?"Name that tune":c.title; }
function mediaSync(){ if(!B.media) return; var s=MP.cur?(MP.paused?"paused":"playing"):"stopped", t=MP.cur?(MP.secret?"Name that tune":String(MP.cur.title||"")):"", k=s+"|"+t; if(k===MP.msk) return; MP.msk=k; try{ B.media(s, t.slice(0,120)); }catch(e){} }
var _mpPaint3=mpPaint;
mpPaint=function(){ _mpPaint3(); barPaint(); mediaSync(); mpxPaint(); };
var _paintQueue3=paintQueue;
paintQueue=function(){ _paintQueue3(); mpxPaint(); };
/* the progress line and the clock, twice a second */
setInterval(function(){ if(!MP.cur || !MP.p || !MP.p.getCurrentTime) return; var c=0, d=0; try{ c=MP.p.getCurrentTime()||0; d=MP.p.getDuration()||0; }catch(e){} MP.t=c; MP.d=d; if(!HOME.front) return;
  var pct=(d>0?Math.min(100,c/d*100):0).toFixed(2)+"%", q=document.querySelectorAll(".pgf"), i; for(i=0;i<q.length;i++) q[i].style.width=pct;
  q=document.querySelectorAll(".pge"); for(i=0;i<q.length;i++) q[i].textContent=fmt(c); q=document.querySelectorAll(".pgd"); for(i=0;i<q.length;i++) q[i].textContent= d>0 ? (q[i].parentNode.tagName==="EM"?" / ":"")+fmt(d) : ""; }, 500);
function mpSeek(by){ try{ MP.p.seekTo(Math.max(0,MP.p.getCurrentTime()+by),true); }catch(e){} }
function mpxKey(d, k){ var S=MPX.s, back=(!d && k!=="Enter"), v=MPX.view;
  if(MP.full){ if(d==="left"||d==="right") mpSeek(d==="right"?15:-15); else if(k==="Enter") mpToggle(); else if(back) mpFull(false); return; }
  if(v==="search"){
    if(back){ if(S.zone==="res"){ S.zone="kb"; } else { MPX.view= (S.from==="kar"&&KAR.on) ? "kar" : (S.from==="browse"||!MP.cur ? "browse" : "main"); if(MPX.view==="main"){ MPX.zone="small"; MPX.si=0; } } return mpxPaint(); }
    if(S.zone==="kb"){ var col=S.ki%10, row=Math.floor(S.ki/10), rowsN=Math.ceil(KB.length/10);
      if(d==="left") S.ki=row*10+(col+9)%10; else if(d==="right"){ if(col===9 && S.res.length){ S.zone="res"; S.ri=Math.min(S.ri,S.res.length-1); } else S.ki=row*10+(col+1)%10; } else if(d==="up"){ if(row>0) S.ki-=10; } else if(d==="down"){ if(row<rowsN-1) S.ki+=10; else if(S.res.length){ S.zone="res"; S.ri=0; } }
      else if(k==="Enter"){ var key=KB[S.ki]; if(key==="⌫") S.text=S.text.slice(0,-1); else if(key==="␣"){ if(S.text && !/ $/.test(S.text)) S.text+=" "; } else if(key==="GO"){ var qq=S.text.trim(); if(qq.length>1){ if(!CFG.ytKey){ toast("I can't search YouTube yet"); return; } S.busy=true; S.res=[]; ytList(S.kar?qq+" karaoke":qq, function(l){ S.busy=false; S.res=l.slice(0,7); if(l.length){ S.zone="res"; S.ri=0; } else toast("Nothing found"); mpxPaint(); }); } else toast("Type a little more"); } else if(S.text.length<60) S.text+=key.toLowerCase(); }
      if(S.ki>=KB.length) S.ki=KB.length-1; }
    else { if(d==="up"){ if(S.ri>0) S.ri--; else S.zone="kb"; } else if(d==="down"){ if(S.ri+1<S.res.length) S.ri++; } else if(d==="left") S.zone="kb";
      else if(k==="Enter"){ var r=S.res[S.ri]; if(r){ if(S.kar){ var isK=KARRE.test(r.title), x={id:r.id,title:r.title,name:isK?"Karaoke":""}; KAR.on=true; KAR.orig=isK?null:x; KAR.kar=isK?x:null; KAR.using=isK?"kar":"orig"; KAR.q=S.text.trim(); KAR.sw=true; mpPlay(x); karShow(KAR.from); return; }
          YTS.list=S.res.slice(); YTS.i=S.ri; mpPlay({id:r.id,title:r.title,name:""}); toast("Playing: "+r.title); } }
      else if(d==="right" && !S.kar){ var r2=S.res[S.ri]; if(r2){ PARTY.queue.push({id:r2.id,title:r2.title,name:CFG.name}); paintQueue(); toast("Queued: "+r2.title); } } }
    return mpxPaint(); }
  if(v==="browse"){ var rows=browseRows(), Bs=MPX.b, R=rows[Bs.r]||rows[0], n=R.items.length, ci=Bs.c[R.k]||0;
    if(back){ if(MP.cur){ MPX.view="main"; MPX.zone="big"; MPX.bi=1; return mpxPaint(); } return mpxClose(); }
    if(d==="left"){ if(ci>0) Bs.c[R.k]=ci-1; } else if(d==="right"){ if(ci+1<n) Bs.c[R.k]=ci+1; } else if(d==="up"){ if(Bs.r>0) Bs.r--; } else if(d==="down"){ if(Bs.r+1<rows.length) Bs.r++; }
    else if(k==="Enter"){ var it=R.items[ci]; if(!it) return; if(it.search) return searchOpen(false);
      if(it.mix){ toast("Starting "+it.mix[0]+"…"); mpPlayList(it.mix[0]); } else if(it.list) mpPlayList(it.list); else if(it.rec){ mpPlay({id:it.rec.id,title:it.rec.title,name:""}); toast("Playing: "+it.rec.title); }
      MPX.view="main"; MPX.zone="big"; MPX.bi=1; }
    return mpxPaint(); }
  if(v==="lyrics"){ if(back){ MPX.view="main"; MPX.zone="small"; MPX.si=3; } else if(k==="Enter") mpToggle(); else if(d==="left"||d==="right") mpSeek(d==="right"?10:-10);
    else if((d==="up"||d==="down") && LYR.state==="ok" && LYR.synced){ LYR.off=Math.max(-15,Math.min(15,LYR.off+(d==="up"?.5:-.5))); LYR.i=-2; toast(LYR.off?"Words "+Math.abs(LYR.off).toFixed(1)+" s "+(LYR.off>0?"earlier":"later"):"Words back in step"); }
    return mpxPaint(); }
  if(v==="kar"){ var kb=karBtns(); if(back) return karOff(); if(d==="left") MPX.ki=(MPX.ki+kb.length-1)%kb.length; else if(d==="right") MPX.ki=(MPX.ki+1)%kb.length; else if(k==="Enter"){ var b=kb[Math.min(MPX.ki,kb.length-1)]; karAct(b.k); if(!MPX.on || MPX.view!=="kar") return; } return mpxPaint(); }
  if(back){ if(MPX.zone==="edit"){ MPX.zone="strip"; return mpxPaint(); } mpxClose(); return; }
  var up=mxUp();
  if(MPX.zone==="big"){ if(d==="left") MPX.bi=Math.max(0,MPX.bi-1); else if(d==="right") MPX.bi=Math.min(MXBIG.length-1,MPX.bi+1); else if(d==="down") MPX.zone="small"; else if(d==="up") browseOpen(); else if(k==="Enter") mxAct(MXBIG[MPX.bi].k); }
  else if(MPX.zone==="small"){ if(d==="left") MPX.si=Math.max(0,MPX.si-1); else if(d==="right") MPX.si=Math.min(MXB.length-1,MPX.si+1); else if(d==="up") MPX.zone="big"; else if(d==="down"){ if(up.length) MPX.zone="strip"; else toast("Nothing queued yet"); } else if(k==="Enter"){ mxAct(MXB[MPX.si].k); if(!MPX.on) return; } }
  else if(MPX.zone==="strip"){ if(d==="left") MPX.qi=Math.max(0,MPX.qi-1); else if(d==="right") MPX.qi=Math.min(up.length-1,MPX.qi+1); else if(d==="up") MPX.zone="small"; else if(d==="down"){ MPX.zone="edit"; MPX.ei=0; }
    else if(k==="Enter"){ var u=up[MPX.qi]; if(u){ if(u.src==="q") PARTY.queue.splice(u.i,1); else YTS.i=u.i; mpPlay({id:u.x.id,title:u.x.title,name:u.x.name||""}); paintQueue(); } } }
  else if(MPX.zone==="edit"){ if(d==="left") MPX.ei=0; else if(d==="right") MPX.ei=1; else if(d==="up") MPX.zone="strip";
    else if(k==="Enter"){ var e=up[MPX.qi]; if(e){ if(e.src==="q") PARTY.queue.splice(e.i,1); else YTS.list.splice(e.i,1);
        if(MPX.ei===0){ PARTY.queue.unshift(e.src==="q"?e.x:{id:e.x.id,title:e.x.title,name:""}); MPX.qi=0; toast("Plays next: "+e.x.title); } else toast("Removed"); MPX.zone="strip"; paintQueue(); } } }
  mpxPaint(); }
/* the player takes the keys while it is open or full screen; everything else keeps its own handling */
document.addEventListener("keydown", function(e){ if(!MPX.on && !MP.full) return; var k=e.key, d=DIR[k]; if(!d && k!=="Enter" && k!=="Escape" && k!=="Backspace") return; e.preventDefault(); e.stopImmediatePropagation(); mpxKey(d,k); }, true);
var _onBack3=window.onBack;
window.onBack=function(){ if(MP.full||MPX.on) return mpxKey(null,"Escape"); _onBack3(); };
/* remote media keys: play/pause, forward = next, rewind = previous, menu = open the player */
var MKEY={};
var _onRawKey3=window.onRawKey;
window.onRawKey=function(c){ _onRawKey3&&_onRawKey3(c); MKEY[c]=Date.now();
  if(c===85||c===126||c===127){ if(!MP.cur) return; var was=MP.paused; setTimeout(function(){ if(MP.cur && MP.paused===was) mpToggle(); }, 450); }
  else if(c===87||c===90){ if(MP.cur && !MP.full) mpNext(false); } else if(c===88||c===89){ if(MP.cur && !MP.full) mpPrev(); }
  else if(c===82){ if(MPX.on) mpxClose(); else if(HOME.front) mpxOpen(); } };
/* the same keys while another app is in front arrive through Android's media session; a key this page already saw is not acted on twice */
window.onMediaCmd=function(cmd){ var now=Date.now(), seen=function(codes){ return codes.some(function(c){ return now-(MKEY[c]||0)<1200; }); };
  if(HOME.front && cmd!=="stop") return; /* in front, real key presses already arrive as keys; the session only matters behind another app */
  if(cmd==="play"||cmd==="pause"||cmd==="toggle"){ if(!MP.cur || seen([85,126,127])) return; if(cmd==="pause" && !MP.paused) HOME.sessPause=now; if(cmd==="toggle" || (cmd==="pause")!==!!MP.paused) mpToggle(); }
  else if(cmd==="next"){ if(MP.cur && !seen([87,90])) mpNext(false); } else if(cmd==="prev"){ if(MP.cur && !seen([88,89])) mpPrev(); }
  else if(cmd==="stop"){ if(MP.cur) mpStop(); } };
/* when another app takes the sound the browser pauses us; remember it so the music comes back with the home screen */
(function(){ var _ready=window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady=function(){ _ready(); var t=setInterval(function(){ if(!MP.p||!MP.p.addEventListener) return; clearInterval(t);
    MP.p.addEventListener("onStateChange", function(e){ if(e.data===2 && !HOME.front && !MP.userPause) MP.ducked=true; if(e.data===1) MP.ducked=false; }); }, 500); }; })();
var _mpToggle3=mpToggle;
mpToggle=function(){ MP.userPause=!MP.paused; _mpToggle3(); setTimeout(function(){ MP.userPause=false; }, 1500); };
/* the party menu: Music opens the player; a tile for it stays next to the transport */
HUB[0].act=function(){ if(MP.cur) mpToggle(); else mpxOpen(); };
HUB.splice(2,0,{k:"player", ic:"♫", n:"Player", act:function(){ mpxOpen(); }}); hubI++;
/* karaoke joins the "More games" panel once games2.js has built it, and the language model learns the new actions */
var _start8=start;
start=function(){ try{ if(window.G2 && G2.menu && Array.isArray(G2.menu.items) && !G2.menu.items.some(function(t){ return t&&t.k==="kar"; })){ var at=Math.min(7,G2.menu.items.length);
      G2.menu.items.splice(at,0,{k:"kar", ic:"🎤", n:"Karaoke", tip:"text: karaoke bohemian rhapsody", sel:function(){ return KAR.on; }, act:function(){ if(G2.menuClose) G2.menuClose(); karOpen("direct"); }}); } }catch(e){}
  _start8(); };
try{ LLMOK.karaoke=1; LLMOK.sleep=1; LLMOK.lyrics=1;
  LLMSYS+="\nThree more actions: karaoke (x = the name of a song to sing, or on for the song that is playing, or off; shows big words on the TV and uses a karaoke backing track when YouTube has one) | sleep (x = the number of minutes after which the music fades out and stops, or off) | lyrics (x = on or off; shows the words of the song that is playing next to its cover)."; }catch(e){}

/* ================= voice notes: a spoken message becomes a typed one ================= */
function tgVoice(m, chat, name){ var v=m.voice||m.audio; if(!v || !/^[\w-]+$/.test(v.file_id)) return;
  if(!CFG.gemKey || !B.post) return tgSay(chat,"Voice notes are not switched on yet. Text me for now.");
  if((v.duration||0)>90) return tgSay(chat,"That one is long. Keep voice notes under a minute and a half.");
  fetchJSON("https://api.telegram.org/bot"+CFG.tg.token+"/getFile?file_id="+v.file_id, function(j){ var fp=j&&j.ok&&j.result&&j.result.file_path; if(!fp||!/^[\w\/.-]+$/.test(fp)) return tgSay(chat,"I could not load that voice note.");
    xGet("https://api.telegram.org/file/bot"+CFG.tg.token+"/"+fp, function(code, txt, b64){ if(!b64 || b64.length>3000000) return tgSay(chat,"I could not load that voice note.");
      xPost("https://generativelanguage.googleapis.com/v1beta/models/"+(CFG.gemModel||"gemini-2.5-flash")+":generateContent", "x-goog-api-key", CFG.gemKey,
        JSON.stringify({contents:[{parts:[{inline_data:{mime_type:v.mime_type||"audio/ogg",data:b64}},{text:"Transcribe this voice note exactly as spoken, in the language spoken (English, Spanish, Italian or Chinese). Reply with only the transcript, no quotes, no comments. If there is no speech, reply with the single word NONE."}]}],generationConfig:{temperature:0}}),
        function(code2, out){ var t=""; try{ t=JSON.parse(out).candidates[0].content.parts.map(function(p){ return p.text||""; }).join("").trim(); }catch(e){}
          if(!t || t==="NONE") return tgSay(chat,"I could not make out that voice note. Try again a bit closer to the phone.");
          tgSay(chat,"🎙 "+t.slice(0,300)); TG.last[m.from.id]=0; tgMessage({from:m.from, chat:m.chat, date:m.date, text:t.slice(0,400)}); }); }); }); }

/* ================= actions from the phone ================= */
var GNAME={word:"Hangman",cards:"Cards",trivia:"Trivia",charades:"Charades",draw:"Draw and guess",snake:"Snake"};
var KMODE={};
var _doAction3=doAction;
doAction=function(u, chat, name, text){ var a=u.a, say=function(t){ tgSay(chat,t); };
  if(a==="play"||a==="queue"||a==="video"){ if(!CFG.ytKey) return say("I can't search YouTube yet."); return playSong(u.x, name, say, a==="play"?"":a); }
  if(a==="prevsong"){ var x=mpPrev(); return say(x?"Back to: "+x.title:"There is no earlier song."); }
  if(a==="playlist") return mpPlayList(u.x, say);
  if(a==="savelist"){ var n=mpSaveList(u.x); return say(n?"Saved "+n+" songs as \""+String(u.x).slice(0,24)+"\". It is in the player under Mixes, in your lists.":"Nothing is playing to save."); }
  if(a==="player"){ var x2=u.x;
    if(x2==="hide"){ MP.hide=true; document.body.classList.add("mphide"); mpxClose(); mpFull(false); return say(MP.cur?"The music bar is off the screen. The music keeps playing.":"Hidden."); }
    if(x2==="show"){ MP.hide=false; document.body.classList.remove("mphide"); return say("It is back."); }
    if(x2==="full"){ if(!MP.cur) return say("Nothing is playing."); B.front&&B.front(); mpFull(true); return say("Full screen."); }
    if(x2==="audio"){ mpFull(false); document.body.classList.add("mpa"); mpPaint(); return say("Sound only."); }
    if(x2==="video"){ document.body.classList.remove("mpa"); mpPaint(); return say("Picture on."); }
    B.front&&B.front(); mpxOpen(); return say("The player is open on the TV."); }
  if(a==="music"){ KMODE[chat]="music"; if(MP.cur) return say("Now playing: "+MP.cur.title+(PARTY.queue.length?"\nUp next: "+PARTY.queue.slice(0,3).map(function(q){ return q.title; }).join(" · "):"")+(SLEEP.at?"\nSleep timer: "+sleepLeft()+" minutes left.":"")); B.front&&B.front(); mpxOpen(); return say("The player is open on the TV. Pick a mix with the remote or the buttons below, or tell me what to play."); }
  if(a==="karaoke"){ var kx=String(u.x==null?"on":u.x).slice(0,120).trim(), kn=norm(kx);
    if(kn==="off"||kn==="stop"){ if(!KAR.on) return say("Karaoke is not on."); karOff(); return say("Karaoke off."+(MP.cur?" The music keeps playing.":"")); }
    B.front&&B.front();
    if(kn==="on"||kn===""){ karOpen("direct"); return say(MP.cur?"Karaoke is on the TV for: "+MP.cur.title+"\nTap Karaoke version, here or on the TV, for the backing track.":"Karaoke is open on the TV. Tell me the song, like: karaoke Bohemian Rhapsody."); }
    return karSong(kx, say, "direct"); }
  if(a==="sleep"){ var sx=u.x;
    if(sx==="off"||sx===0||sx==="0"){ sleepSet(0); return say("Sleep timer off."); }
    if(!MP.cur) return say("Nothing is playing.");
    if(sx==="cycle"||sx==null||sx===""){ var sm=sleepCycle(); return say(sm?"Sleep timer: the music fades out and stops in "+sm+" minutes. Tap again for "+(sm===90?"off":(sm+30)+" minutes")+".":"Sleep timer off."); }
    var mins=Math.round(+sx); if(!(mins>0)) return say("Tell me the minutes, like: sleep timer 60."); mins=sleepSet(mins); return say("Sleep timer set. The music fades out and stops in "+mins+(mins===1?" minute.":" minutes.")); }
  if(a==="lyrics"){ if(u.x==="off"){ if(MPX.on && MPX.view==="lyrics"){ MPX.view="main"; mpxPaint(); } return say("Lyrics off."); }
    if(!MP.cur) return say("Nothing is playing."); B.front&&B.front(); mpxOpen("lyrics"); return say("The words of \""+MP.cur.title+"\" are on the TV when I can find them."); }
  if(a==="game" && u.x!=="off" && (PG.on===u.x || (u.x==="snake"&&SNAKE.on)) && !/restart|again|new (game|round)|start over/i.test(text||"")) return say((GNAME[u.x]||"That game")+" is already running. Say \"restart\" for a fresh one.");
  if(a==="showphoto"){ if(!PICS.last) return say("Send me a photo first."); PICS.pend.push(PICS.last); return say("On screen."); }
  return _doAction3(u, chat, name, text); };

/* ================= LED strip under the TV (Lotus Lantern family) over Bluetooth ================= */
var LED={mac:"", ready:false, found:{}, on:false, last:0, auto:false, ext:0, log:[], ci:0};
try{ LED.mac=localStorage.getItem("ledmac")||""; LED.auto=!!LED.mac; }catch(e){}
var LEDNAME=/ELK|BLEDOM|MELK|LEDBLE|Triones|LEDnet|QHM|Lotus|DMRRBA|^LED/i;
var LEDC={red:[255,0,0],green:[0,255,0],blue:[0,0,255],white:[255,255,255],warm:[255,150,50],purple:[150,0,255],pink:[255,40,140],orange:[255,90,0],yellow:[255,210,0],cyan:[0,220,255],teal:[0,180,140],gold:[255,170,30]};
window.onLed=function(ev, a, b){ LED.log.push(ev+" "+a+" "+b); LED.log=LED.log.slice(-40);
  if(ev==="found"){ LED.found[b]=a; if(!LED.mac && LEDNAME.test(a)){ LED.mac=b; try{ localStorage.setItem("ledmac",b); }catch(e){} B.ledConnect(b); } }
  else if(ev==="ready"){ LED.ready=true; LED.auto=true; if(LED.want){ var w=LED.want; LED.want=null; setTimeout(w,300); } }
  else if(ev==="lost"||ev==="nochar"||ev==="error"){ LED.ready=false; } };
function ledUp(then){ if(!B.ledScan) return false; if(LED.ready){ then&&then(); return true; } LED.want=then||null; if(LED.mac) B.ledConnect(LED.mac); else B.ledScan(); return true; }
function h2(n){ n=Math.max(0,Math.min(255,Math.round(n))); return (n<16?"0":"")+n.toString(16); }
function ledHex(h){ return LED.ready && B.ledWrite(h); }
function ledPower(on){ LED.on=on; ledHex(on?"7e0404f00001ff00ef":"7e0404000000ff00ef"); }
function ledColor(r,g,b){ if(!LED.ready) return; var now=Date.now(); if(now-LED.last<240) return; LED.last=now; var hex="7e070503"+h2(r)+h2(g)+h2(b)+"10ef"; if(!LED.on){ ledPower(true); setTimeout(function(){ ledHex(hex); },150); } else ledHex(hex); }
function ledCycle(){ var l=["warm","red","purple","blue","cyan","pink","off"], k=l[LED.ci++%l.length]; if(!ledUp(function(){ if(k==="off") ledPower(false); else ledColor.apply(null,LEDC[k]); })) return toast("The strip needs the newer build"); toast(LED.ready?"Strip: "+k:"Looking for the LED strip…"); }
window.onSceneColor=function(r,g,b){ LED.ext=Date.now(); ledColor(r,g,b); };
/* the strip follows the party lights: slow pastels for soft, a colour wheel for party, fast for wild */
var ledT=0, _lights3=lights;
lights=function(mode){ _lights3(mode); clearInterval(ledT); if(!LED.auto || LIGHT==="off") return; if(!LED.ready) ledUp();
  var pal=LIGHT==="soft"?[[255,150,50],[255,90,120],[150,90,255],[60,160,255]]:[[255,0,0],[255,0,160],[130,0,255],[0,80,255],[0,220,255],[0,255,90],[255,210,0],[255,90,0]], i=0;
  ledT=setInterval(function(){ if(Date.now()-LED.ext<3000) return; ledColor.apply(null,pal[i++%pal.length]); }, LIGHT==="soft"?3500:LIGHT==="wild"?330:900); };
setInterval(function(){ if(LED.auto && LED.mac && !LED.ready && B.ledConnect) B.ledConnect(LED.mac); }, 60000);
var _doAction4=doAction;
doAction=function(u, chat, name, text){ if(u.a!=="led") return _doAction4(u, chat, name, text); var say=function(t){ tgSay(chat,t); }, x=norm(String(u.x||"on"));
  if(!B.ledScan) return say("The strip needs the newer build of Casa Lobo.");
  var names=function(){ var n=Object.keys(LED.found).map(function(m){ return LED.found[m]; }); return n.length?" Bluetooth devices I can see: "+n.slice(0,8).join(", ")+".":" I see no Bluetooth devices at all."; };
  if(x==="scan"||x==="status"||x==="find"||!LED.mac||!LED.ready){ if(x==="scan"||x==="find"){ LED.mac=""; LED.ready=false; LED.found={}; try{ localStorage.removeItem("ledmac"); }catch(e){} }
    var c=LEDC[x]; ledUp(c?function(){ ledColor.apply(null,c); }:x==="off"?function(){ ledPower(false); }:function(){ ledColor.apply(null,LEDC.warm); });
    return setTimeout(function(){ say(LED.ready?"The LED strip is connected"+(c?" and set to "+x:"")+". Try: strip red, strip warm, strip off. It also follows the party lights.":"I could not reach the LED strip. It talks to one device at a time, so close the Lotus Lantern app on your phone and say: strip scan."+names()); }, LED.ready?400:12500); }
  if(x==="off"){ ledPower(false); return say("Strip off."); }
  if(x==="on"){ ledPower(true); return say("Strip on."); }
  var m=/^#?([0-9a-f]{6})$/.exec(x), col=LEDC[x]||(m?[parseInt(m[1].slice(0,2),16),parseInt(m[1].slice(2,4),16),parseInt(m[1].slice(4,6),16)]:null);
  if(!col) return say("I know these strip colours: "+Object.keys(LEDC).join(", ")+", or a hex code like #ff8800.");
  LED.last=0; ledColor.apply(null,col); say("Strip: "+x+"."); };

/* ================= Telegram you can tap: every reply carries buttons that fit the moment ================= */
var EMOJI=/^[←-⯿☀-➿️‍\ud83c-🠀-\udfff\s]+/;
var MUSICKEYS=[["⏮ Previous","⏯ Pause / resume","⏭ Next song"],["🎤 Karaoke","📜 Lyrics","😴 Sleep timer"],["🎚 Mixes","🕘 Recently played","♥ Favourite"],["📺 Open the player","⏹ Stop the music","⬅ Back"]];
function keysFor(chat){ var owner=CFG.tg && chat===CFG.tg.owner, g=PG.on||(GAME.on?"word":null), gk=null; try{ gk=window.gameKeys&&window.gameKeys(owner); }catch(e){}
  if(gk && gk.length) return owner?gk.concat([["⏹ Stop the game","🎵 Music"]]):gk;
  if(g==="trivia" && TRIV.phase==="ask") return [["A","B","C","D"]];
  if(g==="charades"||g==="draw") return [[(SEC.actor&&SEC.actor!=="done")?"🤔 I give up":"🙋 Me"]].concat(owner?[["⏹ Stop the game"]]:[]);
  if(g==="cards"&&owner) return [["🌶 Spice it up","😇 Tamer"],["⏹ Stop the game"]];
  if(!owner) return [["🎵 Request a song","💬 Write on the wall"],["🎨 Make a picture","🎲 Surprise the room"],["🎮 What are we playing?","📸 How do I send a photo?"]];
  if(KAR.on) return [[KAR.using==="kar"?"🎵 Original version":"🎶 Karaoke version","⏯ Pause / resume"],["📺 Full screen","🔍 Another song"],["🎤 Karaoke off"]];
  if(KMODE[chat]==="music") return MUSICKEYS;
  if(PARTY.on) return [["🎮 Games","✨ Lights","🍺 Drinking mode"],["🎵 Music","⏭ Next song","🎤 Karaoke"],["🎡 Spin the wheel","🗯 Sentences","🎨 Make a picture"],["🛑 End the party"]];
  return [["🎵 Music","⏯ Pause / resume","⏭ Next song"],["🎤 Karaoke","😴 Sleep timer","🎬 What to watch"],["🖼 Next picture","💬 Quote","💡 Strip"],["🎉 Start the party","🏠 Home"]]; }
tgSay=function(chat, text, rows){ if(MOCK){ (window.SAID=window.SAID||[]).push(text); return; } var k=rows||keysFor(chat);
  B.fetch("tgs","https://api.telegram.org/bot"+CFG.tg.token+"/sendMessage?chat_id="+chat+"&text="+encodeURIComponent(text)+"&reply_markup="+encodeURIComponent(JSON.stringify({keyboard:k,resize_keyboard:true,is_persistent:true}))); };
/* one prompt to everyone in the party, with the buttons of the moment */
function partyAsk(text){ var ids=Object.keys(PARTY.guests||{}).map(Number); if(CFG.tg && CFG.tg.owner && ids.indexOf(CFG.tg.owner)<0) ids.push(CFG.tg.owner); ids.slice(0,40).forEach(function(id, i){ setTimeout(function(){ tgSay(id, text); }, i*60); }); }
window.partyAsk=partyAsk;
var GAMEKEYS=[["☠ Hangman","🂠 Cards","❓ Trivia"],["🎭 Charades","✎ Draw and guess","🐍 Snake"],["🏆 Best answer wins","🎵 Name that tune"],["👉 Most likely to","🙊 Never have I ever","🤥 Bluff trivia"],["🖼 Caption contest","⏹ Stop the game"]];
var SURPRISE=["Whoever is holding a drink right now owes the room a toast.","Plot twist: the next song is chosen by the person on your left.","Everyone point at the best dancer. No hesitation.","Somebody tell the story of their worst haircut.","Group photo in 10 seconds. Send it to the TV.","The floor is lava for the next 5 seconds.","Compliment the person next to you. Make it weird.","Whoever arrived last picks the next game."];
var NUDGES=[["Quick poll from the TV: who is the best dancer here tonight?",[["🕺 Me, obviously","🙈 Definitely not me"],["🎤 Whoever sings next"]]],["The TV wants to know: what song gets you on the floor?",[["🎵 Request a song"]]],["One word for tonight so far?",[["🔥 Legendary","😌 Cozy"],["🤪 Chaotic","🥱 Needs a game"]]],
 ["Seen something funny? The big screen takes photos.",[["📸 How do I send a photo?"]]],["The TV can paint. What should it paint for the room?",[["🎨 Make a picture"]]],["Should we play something?",[["❓ Trivia please","🏆 Best answer wins"],["🎵 Name that tune","😴 Just music"]]]];
setInterval(function(){ if(!PARTY.on || PG.on || GAME.on || SNAKE.on || MOCK) return; var ids=Object.keys(PARTY.guests||{}); if(!ids.length) return; var n=pick(NUDGES); ids.slice(0,40).forEach(function(id,i){ setTimeout(function(){ tgSay(+id, n[0], n[1]); }, i*60); }); }, 20*60000);
var AWAIT={};
var _tgMessage5=tgMessage;
tgMessage=function(m){ if(!m.from || m.from.is_bot || !m.text) return _tgMessage5(m);
  var raw=String(m.text), t=raw.replace(EMOJI,"").trim(), n=norm(t), from=m.from.id, chat=m.chat.id, owner=CFG.tg && from===CFG.tg.owner, tapped=(t!==raw.trim()), name=owner?CFG.name:guestName(m.from);
  var pass=function(txt){ var c={}; for(var k in m) c[k]=m[k]; c.text=txt; return _tgMessage5(c); }, say=function(x,rows){ tgSay(chat,x,rows); };
  if(m.date && m.date < TG.born-90) return;
  if(!owner && !PARTY.on) return _tgMessage5(m);
  if(AWAIT[from] && !tapped && Date.now()-AWAIT[from].t<120000){ var w=AWAIT[from].k; delete AWAIT[from]; if(w==="pic") return imgGen(chat, name, t); if(w==="song") return pass((owner?"play ":"song ")+t); if(w==="wall"){ if(PARTY.on){ partyBubble(name, t.slice(0,140)); return say("On the wall."); } return pass("say "+t); } }
  var gm=/^(?:imagine|paint(?: me)?|picture of|make (?:me )?a (?:picture|image)(?: of)?|generate (?:a |an )?(?:picture|image)(?: of)?)[:,]?\s+(.{3,})$/i.exec(t); if(gm && !tapped) return imgGen(chat, name, gm[1]);
  if(!tapped) return pass(t);
  if(n==="make a picture"){ AWAIT[from]={k:"pic",t:Date.now()}; return say("What should I paint for the big screen? Describe it, the sillier the better."); }
  if(n==="request a song"){ AWAIT[from]={k:"song",t:Date.now()}; return say("Which song? Type the name, with the artist if you know it."); }
  if(n==="write on the wall"){ AWAIT[from]={k:"wall",t:Date.now()}; return say("Go on, type it. It pops up on the big screen with your name."); }
  if(n==="how do i send a photo"){ return say("Tap the paperclip below, pick a photo, add a caption if you like, and send. It floats on the party wall all night."); }
  if(n==="what are we playing"){ var g=PG.on||(GAME.on?"word":""); return say(g?"On the TV now: "+(GNAME[g]||g)+"."+(MP.cur?"\nMusic: "+MP.cur.title:""):(MP.cur?"No game right now. Music: "+MP.cur.title:"No game right now. Ask the host for one, or request a song.")); }
  if(n==="surprise the room"){ if(!PARTY.on) return say("That one is for parties."); popLine(pick(SURPRISE)); return say("Done. Look at the TV."); }
  if(n==="me") return pass("me"); if(n==="i give up") return say("Hang in there.");
  if(/please$/.test(n) && !owner){ if(PARTY.on) partyBubble(name, t); return say("I told the host."); }
  if(!owner){ if(PARTY.on && n.length>1 && !/^[a-d1-9]$/.test(n) && !(PG.on||GAME.on)){ partyBubble(name, t.slice(0,140)); return say("On the wall."); } return pass(t); }
  if(n==="games") return say("Pick a game. Everything here is also on the TV's party menu.", GAMEKEYS);
  if(n==="music"){ TG.last[from]=0; return doAction({a:"music"}, chat, name, t); }
  if(n==="pause / resume"){ if(!MP.cur) return say("Nothing is playing. Tap Music or tell me what to play."); mpToggle(); return say(MP.paused?"Playing again.":"Paused."); }
  if(n==="strip"){ ledCycle(); return setTimeout(function(){ say(LED.ready?"Strip changed. Tap again for the next colour, or say: strip blue.":"Looking for the strip… tap again in a few seconds."); }, 600); }
  if(n==="lights"){ lights(LMODES[(LMODES.indexOf(LIGHT)+1)%LMODES.length]); return say("Lights: "+LIGHT+"."); }
  if(n==="drinking mode"){ PARTY.drink=!PARTY.drink; hubPaint(); return say("Drinking mode "+(PARTY.drink?"on.":"off.")); }
  if(n==="stop the game") return pass("stop the game"); if(n==="end the party") return pass("party off"); if(n==="start the party") return pass("start the party");
  if(n==="spin the wheel") return pass("spin"); if(n==="sentences") return pass("sentences"); if(n==="what to watch") return pass("what should I watch"); if(n==="quote") return pass("give me a quote"); if(n==="home") return pass("go home");
  return pass(t); };
/* going anywhere else closes the player screen (the music itself keeps playing) */
var _doAction6=doAction;
doAction=function(u, chat, name, text){ if({home:1,level:1,kind:1,quote:1,partyon:1,title:1,open:1,amazon:1,settings:1}[u.a]){ mpxClose(); mpFull(false); } return _doAction6(u, chat, name, text); };

/* ================= generated pictures: a guest describes it, the TV paints it onto the photo wall ================= */
var GEN={busy:0, at:{}, n:0, day:""};
function imgGen(chat, name, prompt){ prompt=String(prompt||"").replace(/\s+/g," ").trim().slice(0,240);
  if(!CFG.gemKey || !B.post) return tgSay(chat,"Pictures are not switched on yet.");
  if(prompt.length<3) return tgSay(chat,"Tell me what to paint, like: picture of a wolf DJ at a house party.");
  var now=Date.now(), day=new Date().toDateString(); if(GEN.day!==day){ GEN.day=day; GEN.n=0; }
  if(GEN.busy && now-GEN.busy<70000) return tgSay(chat,"Still painting the last one. Give me a moment.");
  if(GEN.at[chat] && now-GEN.at[chat]<40000) return tgSay(chat,"One picture at a time. Try again in a bit.");
  if(GEN.n>=(CFG.gemMax||30)) return tgSay(chat,"That is enough art for one day. The gallery reopens tomorrow.");
  GEN.busy=now; GEN.at[chat]=now; GEN.n++; tgSay(chat,"Painting \""+prompt+"\". About 15 seconds.");
  xPost("https://generativelanguage.googleapis.com/v1beta/models/"+(CFG.gemImg||"gemini-2.5-flash-image")+":generateContent", "x-goog-api-key", CFG.gemKey,
    JSON.stringify({contents:[{parts:[{text:"A fun, colorful, family-friendly illustration for the big screen at a house party. No text in the image. Nothing sexual, cruel or gory. Subject: "+prompt}]}]}),
    function(code, out){ GEN.busy=0; var d=null, mt="image/png"; try{ JSON.parse(out).candidates[0].content.parts.forEach(function(q){ var i=q.inlineData||q.inline_data; if(i&&i.data){ d=i.data; mt=i.mimeType||i.mime_type||mt; } }); }catch(e){}
      if(!d){ GEN.n--; return tgSay(chat, code===429?"The paint ran out for now. Try again in a minute.":"I could not paint that one. Try describing it differently."); }
      var im=new Image(); im.onload=function(){ var url; try{ var c=document.createElement("canvas"), k=Math.min(1,900/im.width); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); c.getContext("2d").drawImage(im,0,0,c.width,c.height); url=c.toDataURL("image/jpeg",.85); }catch(e){ url=im.src; }
        var rec={url:url, who:name, cap:prompt.slice(0,90), gen:true}; PICS.pend.push(rec);
        if(PARTY.on){ PICS.party.push(rec); var g=PICS.party.filter(function(r){ return r.gen; }); if(g.length>12) PICS.party.splice(PICS.party.indexOf(g[0]),1); }
        var vis=HOME.front && (PARTY.on || LEVELS[L]==="main"); tgSay(chat, vis?(PARTY.on?"Painted. It is on the party wall.":"Painted. It is on the TV for 30 seconds."):"Painted. It shows up when the TV is back on the home screen."); };
      im.onerror=function(){ GEN.n--; tgSay(chat,"I could not paint that one. Try describing it differently."); }; im.src="data:"+mt+";base64,"+d; }, 80000); }
window.imgGen=imgGen;

/* ================= music by tap and by text: karaoke, lyrics, sleep timer, mixes, recently played ================= */
var AWK={};
var _tgMessage8=tgMessage;
tgMessage=function(m){ if(!m.from || m.from.is_bot || !m.text || !CFG.tg || m.from.id!==CFG.tg.owner) return _tgMessage8(m);
  if(m.date && m.date < TG.born-90) return;
  var raw=String(m.text).slice(0,400), t=raw.replace(EMOJI,"").trim(), n=norm(t), from=m.from.id, chat=m.chat.id, tapped=(t!==raw.trim()), mm;
  var say=function(x,rows){ tgSay(chat,x,rows); }, act=function(u){ TG.last[from]=Date.now(); TG.hold=Date.now(); return doAction(u, chat, CFG.name, t); };
  if((mm=/^video test ([012])$/.exec(n))){ var vn=vtSet(mm[1]); return say("Video test "+vn+": "+(vn==="0"?"cover only, the video shows in full screen":vn==="2"?"square video box, clipped":"square video box")+"."); }
  if(AWK[from] && !tapped && Date.now()-AWK[from]<120000){ delete AWK[from]; return act({a:"karaoke", x:t}); }
  delete AWK[from];
  /* typed or tapped */
  if(/^(karaoke( mode)? (off|stop)|(stop|exit|close|end|quit|no more) (the )?karaoke( mode)?)$/.test(n)) return act({a:"karaoke", x:"off"});
  if(/^(the )?(karaoke|original) version$/.test(n)){ var wantK=/karaoke/.test(n); if(!MP.cur) return say("Nothing is playing."); if(!KAR.on){ B.front&&B.front(); TG.hold=Date.now(); karOpen("direct"); } if((KAR.using==="kar")===wantK) return say(wantK?"The karaoke version is already on.":"The original is already on."); return karSwitch(say); }
  if(/^full screen$/.test(n) && MP.cur) return act({a:"player", x:"full"});
  if(/^(sleep timer|sleep)$/.test(n)) return act({a:"sleep", x:"cycle"});
  if(/^(sleep timer|sleep) (off|cancel|stop)$|^(cancel|stop|no|turn off|remove) (the )?sleep timer$/.test(n)) return act({a:"sleep", x:"off"});
  if((mm=/^(?:set (?:a |the )?)?(?:sleep timer|sleep)(?: (?:for|in|to|of|at))? (\d{1,3}) ?(h|hour|hours|m|min|mins|minute|minutes)?$/.exec(n)) || (mm=/^(?:stop|turn off|switch off|pause|kill|end) (?:the )?(?:music|player|song|songs|sound) (?:in|after) (\d{1,3}) ?(h|hour|hours|m|min|mins|minute|minutes)?$/.exec(n))) return act({a:"sleep", x:(+mm[1])*(/^h/.test(mm[2]||"")?60:1)});
  if(/^(hide (the )?(lyrics|words)|(lyrics|words) off|no (lyrics|words))$/.test(n)) return act({a:"lyrics", x:"off"});
  if(/^(recently played|recent songs|recents|what did i (play|listen to)( recently| before)?)$/.test(n)){ var rc=mpRecent().slice(0,6); if(!rc.length) return say("Nothing played yet.");
    KMODE[chat]="music"; return say("Your last songs. Tap one to play it again.\n"+rc.map(function(r,i){ return (i+1)+". "+r.title; }).join("\n"), rc.map(function(r,i){ return ["↺ Replay "+(i+1)+": "+r.title.slice(0,40)]; }).concat([["⬅ Back"]])); }
  if(!tapped){
    if(/^(karaoke( mode)?( on| please)?|(start|open|turn on) (the )?karaoke( mode)?)$/.test(n)){ if(!MP.cur) AWK[from]=Date.now(); return act({a:"karaoke", x:"on"}); }
    if((mm=/^karaoke (?:mode )?(?:for |of |with |version of )?(.{2,})$/i.exec(t)) || (mm=/^(?:i want to sing|let s sing|lets sing|let me sing|sing along to)\s+(.{2,})$/i.exec(t.replace(/'/g," ")))) return act({a:"karaoke", x:mm[1]});
    if(/^(show (me )?)?(the )?(lyrics|words)( on| please)?$/.test(n)) return act({a:"lyrics", x:"on"});
    return _tgMessage8(m); }
  /* buttons */
  if(n==="karaoke"){ if(KAR.on) return act({a:"karaoke", x:"off"}); if(MP.cur) return act({a:"karaoke", x:"on"}); AWK[from]=Date.now(); return say("Which song do you want to sing? Type the name, with the artist if you know it."); }
  if(n==="another song"){ AWK[from]=Date.now(); return say("Which song do you want to sing next? Type the name, with the artist if you know it."); }
  if(n==="lyrics") return act({a:"lyrics", x:(MPX.on && MPX.view==="lyrics")?"off":"on"});
  if(n==="previous") return act({a:"prevsong"});
  if(n==="favourite"){ var on=mpFav(true); return say(on===null?"Nothing is playing.":on?"Saved to your Favourites: "+MP.cur.title:"Removed from your Favourites."); }
  if(n==="open the player") return act({a:"player", x:"open"});
  if(n==="back"){ delete KMODE[chat]; return say("Main menu."); }
  if(n==="music"){ KMODE[chat]="music"; return _tgMessage8(m); }
  if(n==="mixes"){ KMODE[chat]="music"; var b=Object.keys(mpSaved()).map(function(k){ return "▶ List: "+k; }).concat(MIXES.map(function(x){ return "▶ Mix: "+x[0]; })), rows=[]; for(var i=0;i<b.length;i+=3) rows.push(b.slice(i,i+3)); rows.push(["⬅ Back"]);
    return say("Pick a mix or one of your lists.", rows); }
  if((mm=/^(?:mix|list) (.+)$/.exec(n))){ KMODE[chat]="music"; return mpPlayList(mm[1], say); }
  if((mm=/^replay (\d{1,2})\b/.exec(n))){ var r=mpRecent()[+mm[1]-1]; if(!r) return say("That one is gone from the list."); mpPlay({id:r.id,title:r.title,name:""}); return say("Playing again: "+r.title); }
  return _tgMessage8(m); };

/* fixes, Dec 6 late: a pause the system sends while switching back home is undone; Snake hands out a drink; more ways to ask for a picture */
(function(){ var _res=window.onResumeHome; window.onResumeHome=function(){ var undo=MP.cur && MP.paused && Date.now()-(HOME.sessPause||0)<3000; HOME.sessPause=0; _res.apply(this,arguments); if(undo) try{ mpToggle(); }catch(e){} };
  var was=false; setInterval(function(){ var d=!!(SNAKE.on && SNAKE.dead); if(d && !was && PARTY.on && PARTY.drink){ try{ drink(CFG.name||"The snake charmer","the snake crashed at "+(SNAKE.score||0)); }catch(e){} } was=d; }, 300);
  var _tgM9=tgMessage; tgMessage=function(m){ if(m && m.text && m.from && !m.from.is_bot){ var t=String(m.text).replace(EMOJI,"").trim(), g=/^(?:please |can you |could you |no no,? |you )*(?:generate|create|make|paint|draw)(?: me)? (?:a |an |the |that |this )?(?:picture|image|painting|drawing)(?: of| with| about)?[:,]?\s*(.*)$/i.exec(t);
      if(g && !/draw and guess/i.test(t) && ((CFG.tg && m.from.id===CFG.tg.owner) || PARTY.on)){ var chat=m.chat.id, owner=CFG.tg && m.from.id===CFG.tg.owner, name=owner?CFG.name:guestName(m.from), sub=g[1].replace(/^(?:and )?(?:put|show) (?:it|that) (?:on|in) (?:the )?(?:screen|tv|wall).*$/i,"").trim();
        if(sub.length>=3) return imgGen(chat, name, sub); AWAIT[m.from.id]={k:"pic",t:Date.now()}; return tgSay(chat,"What should I paint? Describe it, the sillier the better."); } }
    return _tgM9(m); }; })();
