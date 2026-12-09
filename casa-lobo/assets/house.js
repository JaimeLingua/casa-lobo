"use strict";
/* Casa Lobo, house layer: the Alarm panel. The bedroom clock (a Tuya sunrise alarm clock) is read here, the TV wakes itself
   after it (lights fade up, the morning video starts quietly), and an evening wind-down dims everything.
   Loaded after games2.js. It edits nothing in the other files: it wraps tgMessage, keysFor, doAction, buildHouse and
   window.onBack, and calls the previous one for everything it does not handle. Owner only: guests never reach any of this.
   SAFETY: the clock's alarms (data point 101) are only ever written when CFG.tuya.write===true (Java checks the same flag),
   only through clockEdit(), and only after an explicit Save on the panel or a tapped confirmation in Telegram. */

/* ================= settings and state ================= */
var HS={on:false, i:0, edit:false, els:[], its:[], loc:{}, cloud:{}, locAt:0, cloudAt:0, reach:null, cloudOk:null, wdOn:false, morn:null, wd:null, fadeT:0, lightT:0, volT:0};
var HDOW=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"], HDAY=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"], HORDER=[1,2,3,4,5,6,0];
var HCOL=["colour","red","orange","yellow","green","cyan","blue","purple"], HCOLN={colour:"White",red:"Red",orange:"Orange",yellow:"Yellow",green:"Green",cyan:"Cyan",blue:"Blue",purple:"Purple"};
var HVID={channel:String((CFG.morning&&CFG.morning.channel)||""), match:String((CFG.morning&&CFG.morning.match)||"")};
function hsDefaults(){ return {
  tv:{on:true, follow:true, off:15, def:450, days:[1,1,1,1,1,1,1], skip:"", once:null, fade:5, stop:45, vol:100},
  wd:{on:false, t:1410, days:[1,1,1,1,1,1,1], len:10},
  clock:{hex:"", at:0}, vids:{at:0, list:[]}, done:{m:0, w:""}, armed:0, log:[] }; }
var H=hsDefaults();
(function(){ try{ var s=JSON.parse(localStorage.getItem("house1")||"null"); if(s && typeof s==="object"){ var d=hsDefaults(), k, j;
      for(k in d){ if(s[k]==null) continue; if(d[k] && typeof d[k]==="object" && !Array.isArray(d[k])){ for(j in s[k]) d[k][j]=s[k][j]; } else d[k]=s[k]; } H=d; } }catch(e){} })();
function hsSave(){ try{ localStorage.setItem("house1", JSON.stringify(H)); }catch(e){} }
function hsLog(s){ H.log.push({t:Date.now(), s:String(s).slice(0,120)}); H.log=H.log.slice(-20); hsSave(); }
function hsWrite(){ return !!(CFG.tuya && CFG.tuya.write===true); }
function hsClamp(v,a,b){ return Math.max(a,Math.min(b,v)); }

/* ================= time in the home timezone ================= */
var hsFmt=null;
function hsParts(ms){ if(!hsFmt) hsFmt=new Intl.DateTimeFormat("en-US",{timeZone:(CFG.home&&CFG.home.tz)||"America/New_York", hourCycle:"h23", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", weekday:"short"});
  var o={}; hsFmt.formatToParts(new Date(ms)).forEach(function(p){ o[p.type]=p.value; });
  return {y:+o.year, m:+o.month, d:+o.day, h:(+o.hour)%24, mi:+o.minute, dow:HDOW.indexOf(o.weekday)}; }
function hsKeyOf(y,m,d){ return y+"-"+(m<10?"0":"")+m+"-"+(d<10?"0":"")+d; }
/* the calendar day n days after the day of `ms` */
function hsDay(ms, n){ var p=hsParts(ms), u=new Date(Date.UTC(p.y,p.m-1,p.d+n)); return {y:u.getUTCFullYear(), m:u.getUTCMonth()+1, d:u.getUTCDate(), dow:u.getUTCDay(), key:hsKeyOf(u.getUTCFullYear(),u.getUTCMonth()+1,u.getUTCDate())}; }
/* epoch of a wall-clock minute of a calendar day at home */
function hsEpoch(y,m,d,minutes){ var want=Date.UTC(y,m-1,d,0,minutes), g=want, i, p; for(i=0;i<3;i++){ p=hsParts(g); g=want-(Date.UTC(p.y,p.m-1,p.d,p.h,p.mi)-g); } return g; }
function hsT(min){ min=((Math.round(min)%1440)+1440)%1440; var h=Math.floor(min/60), m=min%60; return (h<10?"0":"")+h+":"+(m<10?"0":"")+m; }
function hsNowMin(ms){ var p=hsParts(ms); return p.h*60+p.mi; }
function hsAge(at){ if(!at) return "never read"; var s=(Date.now()-at)/1000; if(s<90) return "read just now"; if(s<5400) return "read "+Math.round(s/60)+" min ago"; if(s<129600) return "read "+Math.round(s/3600)+" h ago"; return "read "+Math.round(s/86400)+" days ago"; }

/* ================= the clock's alarm list (data point 101, "clock_set") =================
   12 bytes per alarm, confirmed against the Tuya app on 2026-12-06:
   [0] hour  [1] minute  [2] bit0 = enabled, bit1 Mon ... bit6 Sat, bit7 Sun  [3] sunrise minutes  [4] unknown  [5] unknown
   [6] volume 0 to 30  [7] unknown  [8] brightness percent  [9] snooze minutes  [10] unknown  [11] alarm slot.
   Unknown bytes are kept exactly as read. */
function clkHex(b64){ try{ var s=atob(b64), h="", i, c; for(i=0;i<s.length;i++){ c=s.charCodeAt(i).toString(16); h+=(c.length<2?"0":"")+c; } return h; }catch(e){ return ""; } }
function clkB64(hex){ var s="", i; for(i=0;i<hex.length;i+=2) s+=String.fromCharCode(parseInt(hex.substr(i,2),16)); return btoa(s); }
function clkDecode(hex){ hex=String(hex||"").toLowerCase(); if(!/^([0-9a-f]{24})+$/.test(hex)) return null; var out=[], i, j, b;
  for(i=0;i<hex.length;i+=24){ b=[]; for(j=0;j<12;j++) b.push(parseInt(hex.substr(i+j*2,2),16));
    if(b[0]>23 || b[1]>59) return null;
    var days=[0,0,0,0,0,0,0]; for(j=1;j<=7;j++) days[j===7?0:j]=(b[2]>>j)&1; /* indexed like Date.getDay(): 0 = Sunday */
    out.push({h:b[0], m:b[1], on:!!(b[2]&1), days:days, sunrise:b[3], vol:b[6], bright:b[8], snooze:b[9], slot:b[11], raw:b}); }
  return out; }
function clkEncode(recs){ var hex=""; recs.forEach(function(r){ var b=r.raw.slice(), f=r.on?1:0, j; for(j=1;j<=7;j++) if(r.days[j===7?0:j]) f|=(1<<j);
    b[0]=r.h; b[1]=r.m; b[2]=f; b[3]=r.sunrise; b[6]=r.vol; b[8]=r.bright; b[9]=r.snooze; b[11]=r.slot;
    b.forEach(function(x){ x=hsClamp(x|0,0,255).toString(16); hex+=(x.length<2?"0":"")+x; }); }); return hex; }
function clkRecs(){ return H.clock.hex?clkDecode(H.clock.hex):null; }
function clkDays(r){ var d=r.days, wk=d[1]&&d[2]&&d[3]&&d[4]&&d[5], we=d[6]&&d[0], n=d.reduce(function(a,b){ return a+b; },0);
  if(n===7) return "Every day"; if(n===0) return "Once"; if(wk && n===5) return "Mon to Fri"; if(we && n===2) return "Sat and Sun";
  return HORDER.filter(function(x){ return d[x]; }).map(function(x){ return HDOW[x]; }).join(" "); }
/* the earliest enabled alarm of the clock for a calendar day, in minutes, or null */
function clkFor(day, now){ var recs=clkRecs(), best=null; if(!recs) return null;
  recs.forEach(function(r){ if(!r.on) return; var t=r.h*60+r.m, once=r.days.every(function(x){ return !x; });
    if(once){ var e=hsEpoch(day.y,day.m,day.d,t); if(e<=now || e-now>86400000) return; } else if(!r.days[day.dow]) return;
    if(best===null || t<best) best=t; }); return best; }

/* ================= when does the TV wake next ================= */
function hsNext(now, ignoreSkip){ var T=H.tv, n, day, t, src, base, at; if(!T.on) return null;
  for(n=0;n<8;n++){ day=hsDay(now,n); base=null;
    if(T.once && T.once.key===day.key){ t=T.once.t; src="once"; }
    else { if(!T.days[day.dow]) continue;
      if(T.follow && clkRecs()){ base=clkFor(day, now); if(base===null) continue; t=base+T.off; src="clock"; }
      else { t=T.def; src="own"; } }
    if(!ignoreSkip && T.skip===day.key) continue;
    at=hsEpoch(day.y,day.m,day.d,t); if(at<=now+3000) continue;
    return {at:at, key:day.key, dow:day.dow, t:t, src:src, base:base, n:n}; }
  return null; }
function hsDayName(nx, now){ var a=hsDay(now,0).key, b=hsDay(now,1).key, p=hsParts(nx.at), k=hsKeyOf(p.y,p.m,p.d); return k===a?"Today":k===b?"Tomorrow":HDAY[p.dow]; }
function hsWhen(nx, now){ return hsDayName(nx, now)+" "+hsT(hsNowMin(nx.at)); }
function hsWhenL(nx, now){ return hsWhen(nx, now).replace(/^(Today|Tomorrow)/, function(x){ return x.toLowerCase(); }); }
function hsWhy(nx){ if(nx.src==="once") return "a one time change"; if(nx.src==="clock") return nx.t-nx.base+" minutes after the bedroom clock rings at "+hsT(nx.base); return "the TV's own time"+(H.tv.follow?", the clock's alarms could not be read":""); }
/* keep Android's alarm in step with the settings */
function hsArm(force){ var now=Date.now(), nx=hsNext(now), at=nx?nx.at:0;
  if(H.tv.once && H.tv.once.key<hsDay(now,0).key){ H.tv.once=null; hsSave(); }
  if(H.tv.skip && H.tv.skip<hsDay(now,0).key){ H.tv.skip=""; hsSave(); }
  if(at===H.armed && !force) return nx;
  try{ if(at){ if(B.wakeAt) B.wakeAt(at,"morning"); } else if(B.wakeCancel) B.wakeCancel("morning"); }catch(e){}
  H.armed=at; hsSave(); hsKeySub(); return nx; }
function hsChanged(){ hsSave(); hsArm(); if(HS.on) hsPaint(); }

/* ================= the bedroom clock over the Wi-Fi and through Tuya's cloud ================= */
var TYCB={}, tyN=0;
function tuya(q, cb){ if(!B.tuya || !CFG.tuya) return cb(false, "The clock needs the newer build of Casa Lobo."); var id="ty"+(++tyN); TYCB[id]=cb;
  try{ B.tuya(id, JSON.stringify(q)); }catch(e){ delete TYCB[id]; return cb(false,"failed"); }
  setTimeout(function(){ if(TYCB[id]){ var f=TYCB[id]; delete TYCB[id]; f(false,"no answer"); } }, 20000); }
window.onTuya=function(id, ok, b64){ var f=TYCB[id]; if(!f) return; delete TYCB[id]; var txt="", j=null; try{ txt=decodeURIComponent(escape(atob(b64||""))); }catch(e){}
  if(ok){ try{ j=JSON.parse(txt); }catch(e){} } f(!!(ok&&j), ok&&j?j:txt); };
function hsDp(id){ return HS.loc[id]!==undefined?HS.loc[id]:HS.cloud[id]; }
function clockStatus(cb){ tuya({op:"status"}, function(ok, j){ HS.reach=ok; if(ok && j.dps){ for(var k in j.dps) HS.loc[k]=j.dps[k]; lightSync(); HS.locAt=Date.now(); } if(cb) cb(ok); if(HS.on) hsPaint(); }); }
function clockCloud(cb){ tuya({op:"cloud"}, function(ok, j){ var props=ok && j.result && j.result.properties; HS.cloudOk=!!props;
    if(props){ var hex=""; props.forEach(function(p){ if(p && p.dp_id!=null){ HS.cloud[p.dp_id]=p.value; if(+p.dp_id===101 && typeof p.value==="string") hex=clkHex(p.value); } });
      HS.cloudAt=Date.now(); if(hex && clkDecode(hex)){ if(hex!==H.clock.hex) hsLog("clock alarms read: "+hex); H.clock={hex:hex, at:Date.now()}; hsSave(); hsArm(); } else hex=hex||"?"; }
    if(cb) cb(!!props, props?hex:""); if(HS.on) hsPaint(); }); }
/* the bedside light: on or off (3), colour (2), brightness (6). Nothing else is ever sent from here. */
/* The lamp is lit by the scene setting (DP 13: mode_null = dark, mode_1..8 = white, red, orange, yellow, green, cyan, blue, purple), found Dec 6 from what the Tuya app sends.
   The on switch (DP 3) alone lights nothing. Callers keep saying "3" on/off, "2" colour name, "6" brightness; this turns it into scenes. */
function lightSync(){ var s=HS.loc["13"]; if(s===undefined) return; var i=/^mode_([1-8])$/.exec(String(s)); HS.loc["3"]=!!i; if(i){ HS.loc["2"]=HCOL[+i[1]-1]; HS.scene=s; } }
function lightSet(dps, cb){ var out={}, cur=HS.loc["13"], k; if(dps["3"]===undefined && dps["2"]===undefined && dps["6"]===undefined) return cb&&cb(false);
  if(dps["3"]===false){ out["13"]="mode_null"; out["3"]=false; }
  else { if(dps["2"]!==undefined && HCOL.indexOf(dps["2"])>=0) out["13"]="mode_"+(HCOL.indexOf(dps["2"])+1); else if(!/^mode_[1-8]$/.test(String(cur))) out["13"]=HS.scene||"mode_1"; out["3"]=true; if(dps["6"]!==undefined) out["6"]=dps["6"]; }
  for(k in out) HS.loc[k]=out[k]; lightSync();
  tuya({op:"set", dps:out}, function(ok, j){ HS.reach=ok; if(ok && j.dps){ for(var x in j.dps) HS.loc[x]=j.dps[x]; lightSync(); } if(cb) cb(ok); if(HS.on) hsPaint(); }); }
function lightLater(dps){ for(var k in dps) HS.loc[k]=dps[k]; if(dps["3"]===false) HS.loc["13"]="mode_null"; HS.lightQ=HS.lightQ||{}; for(k in dps) HS.lightQ[k]=dps[k]; clearTimeout(HS.lightT);
  HS.lightT=setTimeout(function(){ var q=HS.lightQ; HS.lightQ=null; lightSet(q, function(ok){ if(!ok) toast("The bedroom clock did not answer"); }); }, 450); }
function lightText(){ var on=hsDp(3), c=hsDp(2), b=hsDp(6); if(on===undefined) return "not read yet"; return on?("on, "+(HCOLN[c]||"white").toLowerCase()+(b!=null?", "+b+"%":"")):"off"; }
/* Changing one alarm on the clock, known fields only. Only with CFG.tuya.write===true (Java checks the same flag), only on an explicit
   Save or a tapped confirmation. Always: read the alarms now, change ONE record, keep every unknown byte and every other record
   exactly, write all records in one go, read back, report. Refused when the read fails or the list is not whole 12 byte records. */
var CLKLIM={h:[0,23], m:[0,59], sunrise:[0,60], bright:[0,100], vol:[0,30], snooze:[0,60]};
function clockEdit(find, change, cb){ if(!hsWrite()) return cb(false,"Changing the clock's alarms from here is not switched on.");
  if(HS.saving) return cb(false,"Still saving the last change."); HS.saving=true; var done=function(ok, why){ HS.saving=false; cb(ok, why); };
  clockCloud(function(ok, fresh){ if(!ok || !fresh) return done(false,"I could not read the clock's alarms first, so nothing was changed.");
    if(fresh!==H.clock.hex || fresh.length%24) return done(false,"The clock's alarm list looks different from what I know, so nothing was changed.");
    var before=fresh, recs=clkDecode(before), old=clkDecode(before); if(!recs || before.length%24 || clkEncode(recs)!==before) return done(false,"The clock's alarm list looks different from what I know, so nothing was changed.");
    var idx=find(recs); if(!(idx>=0) || !recs[idx]) return done(false,"The clock has no such alarm. Add it in its app first.");
    var r=recs[idx], k, i; change(r);
    for(k in CLKLIM){ if(typeof r[k]!=="number" || r[k]!==Math.round(r[k]) || r[k]<CLKLIM[k][0] || r[k]>CLKLIM[k][1]) return done(false,"That value is out of range, so nothing was changed."); }
    r.days=r.days.map(function(x){ return x?1:0; }); r.on=!!r.on; r.slot=old[idx].slot;
    var hex=clkEncode(recs), now=clkDecode(hex); if(!now || hex.length!==before.length || now.length!==old.length) return done(false,"Nothing was changed.");
    for(i=0;i<old.length;i++){ if(i!==idx && hex.substr(i*24,24)!==before.substr(i*24,24)) return done(false,"Nothing was changed."); }
    if([4,5,7,10,11].some(function(b){ return now[idx].raw[b]!==old[idx].raw[b]; })) return done(false,"Nothing was changed.");
    if(hex===before) return done(true,"");
    tuya({op:"set", dps:{"101":clkB64(hex)}}, function(sent, why){ if(!sent){ hsLog("clock write refused or unanswered"); return done(false,"The bedroom clock did not answer on the Wi-Fi. Nothing was changed."); }
      hsLog("clock alarms written: "+before+" > "+hex);
      var check=function(n){ setTimeout(function(){ clockCloud(function(){ if(H.clock.hex===hex) return done(true,""); if(n>0) return check(n-1); done(false,"I sent the change but the clock still shows "+hsClockLine().replace(/^Bedroom clock: /,"")); }); }, 5000); }; check(2); }); }); }
function clockRinging(){ var s=hsDp(19), n=hsDp(103); if(s==="alarm2") return "Ringing now"+(n!=null&&n<6?" · alarm "+(n+1):""); if(s==="alarm1") return "Sunrise light is on, the alarm rings soon"; if(s===undefined) return ""; return "Quiet now"; }

/* ================= the LED strip: a slow fade between two levels of one colour ================= */
function hsFade(rgb, k0, k1, secs, offAtEnd){ clearInterval(HS.fadeT); HS.fadeT=0; if(!B.ledScan || !window.ledUp) return false; var t0=0;
  var step=function(){ var k=Math.min(1,(Date.now()-t0)/(secs*1000)), v=k0+(k1-k0)*k, g=v*v; try{ LED.last=0; LED.ext=Date.now(); ledColor(Math.max(1,rgb[0]*g), rgb[1]*g, rgb[2]*g); }catch(e){}
    if(k>=1){ clearInterval(HS.fadeT); HS.fadeT=0; if(offAtEnd){ try{ ledPower(false); }catch(e){} } } };
  try{ ledUp(function(){ if(HS.fadeT) return; t0=Date.now(); step(); HS.fadeT=setInterval(step, 2000); }); }catch(e){ return false; } return true; }
function hsFadeStop(){ clearInterval(HS.fadeT); HS.fadeT=0; }

/* ================= the morning video: the newest session on Fridays, a different older one every other day ================= */
function hsDur(s){ var m=/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s||""); return m?(+(m[1]||0))*3600+(+(m[2]||0))*60+(+(m[3]||0)):0; }
function hsVidLoad(cb){ if(!CFG.ytKey || !/^UC[\w-]{22}$/.test(HVID.channel)) return cb(false); var key="&key="+encodeURIComponent(CFG.ytKey);
  fetchJSON("https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=UU"+HVID.channel.slice(2)+key, function(j){
    var it=((j&&j.items)||[]).filter(function(x){ return x && x.snippet && x.contentDetails && /^[\w-]{11}$/.test(x.contentDetails.videoId||""); }); if(!it.length) return cb(false);
    fetchJSON("https://www.googleapis.com/youtube/v3/videos?part=contentDetails,status&maxResults=50&id="+it.map(function(x){ return x.contentDetails.videoId; }).join(",")+key, function(v){
      var meta={}; ((v&&v.items)||[]).forEach(function(x){ meta[x.id]={d:hsDur(x.contentDetails&&x.contentDetails.duration), e:!(x.status&&x.status.embeddable===false)}; }); if(!v||!v.items) return cb(false);
      var l=it.map(function(x){ var id=x.contentDetails.videoId; return {id:id, title:strip(x.snippet.title).slice(0,90), at:String(x.contentDetails.videoPublishedAt||x.snippet.publishedAt||""), d:meta[id]?meta[id].d:0, e:meta[id]?meta[id].e:false}; })
        .filter(function(x){ return x.e && hsMatch(x.title) && x.d>=15*60 && x.d<=70*60; })
        .sort(function(a,b){ return a.at<b.at?1:a.at>b.at?-1:0; }).slice(0,30).map(function(x){ return {id:x.id, title:x.title, at:x.at.slice(0,10)}; });
      if(!l.length) return cb(false); H.vids={at:Date.now(), list:l}; hsSave(); cb(true); }, 14000); }, 14000); }
function hsMatch(t){ if(!HVID.match) return true; try{ return new RegExp(HVID.match,"i").test(t); }catch(e){ return true; } }
function hsVidPick(now){ var l=H.vids.list||[], p=hsParts(now); if(!l.length) return null; if(p.dow===5 || l.length===1) return l[0];
  var older=l.slice(1), dayNo=Math.floor(Date.UTC(p.y,p.m-1,p.d)/86400000); return older[dayNo%older.length]; }
function hsVideo(cb){ var fresh=H.vids.list.length && Date.now()-H.vids.at<26*3600000; if(fresh) return cb(hsVidPick(Date.now())); hsVidLoad(function(){ cb(hsVidPick(Date.now())); }); }

/* ================= the morning ================= */
function hsVolRamp(id, from, to, secs){ clearInterval(HS.volT); var t0=0, born=Date.now();
  var set=function(v){ try{ MP.p.setVolume(Math.round(v)); }catch(e){} };
  set(from);
  HS.volT=setInterval(function(){ if(!MP.cur || MP.cur.id!==id || Date.now()-born>600000){ clearInterval(HS.volT); return; } var st=-1; try{ st=MP.p.getPlayerState(); }catch(e){}
    if(!t0){ set(from); if(st===1) t0=Date.now(); return; } var k=Math.min(1,(Date.now()-t0)/(secs*1000)); set(from+(to-from)*k); if(k>=1) clearInterval(HS.volT); }, 400); }
function hsMorning(how){ var now=Date.now(), run={at:now, vid:""};
  if(how!=="try"){ H.done.m=H.armed||now; H.armed=0; hsSave(); hsArm(); }
  hsLog("morning ("+how+")"+(HOME.front?"":" from behind another app"));
  if(PARTY.on){ hsLog("morning skipped: a party is on"); return false; }
  HS.morn=run; try{ B.front&&B.front(); }catch(e){} TG.hold=Date.now(); hsClose(); wdHide(); try{ mpxClose(); }catch(e){}
  hsFade([255,150,50], 0.05, 1, Math.max(1,H.tv.fade)*60, false);
  var play=function(v){ if(HS.morn!==run) return; if(!v){ toast("Good morning. The morning video could not be loaded."); hsLog("morning: no video"); return; }
    run.vid=v.id; YTS.list=[]; YTS.i=0; SLEEP.at=0; SLEEP.min=0; mpPlay({id:v.id, title:v.title, name:"Morning"}); hsVolRamp(v.id, 4, hsClamp(H.tv.vol||100,10,100), 60); mpFull(true); hsLog("morning video: "+v.title);
    /* after standby the network can be slow to return: nudge the player if nothing moves */
    [15000,40000,80000].forEach(function(ms){ setTimeout(function(){ if(HS.morn!==run || !MP.cur || MP.cur.id!==v.id || MP.paused) return; var st=-1; try{ st=MP.p.getPlayerState(); }catch(e){}
      if(st===1||st===3) return; if(!MP.ready){ if(ms>=40000){ MP.loading=false; MP.want=MP.cur; mpInit(); } return; } try{ MP.p.loadVideoById(v.id); MP.p.setVolume(4); }catch(e){} }, ms); }); };
  setTimeout(function(){ hsVideo(play); }, how==="try"?200:3000);
  setTimeout(function(){ if(HS.morn!==run) return; HS.morn=null; hsFadeStop(); if(MP.cur && MP.cur.id===run.vid) mpStop(); try{ if(LED.ready) ledPower(false); }catch(e){} hsLog("morning over"); }, Math.max(10,H.tv.stop)*60000);
  return true; }
window.onWake=function(kind){ var now=Date.now(), row=null; try{ B.wakeTake&&B.wakeTake(kind); }catch(e){}
  try{ var l=JSON.parse(B.wakeInfo()).log||[]; row=l[l.length-1]||null; }catch(e){}
  if(kind==="test"){ var slept=row && row.k==="test" && row.awake===false, line="Wake test: the TV woke itself at "+hm(CFG.home.tz);
    hsLog("wake test fired"+(row?", screen was "+(row.awake?"on":"off"):"")); toast(line); try{ banner(line, "Casa Lobo", 25); }catch(e){}
    if(CFG.tg && CFG.tg.owner) tgSay(CFG.tg.owner, "Wake test fired at "+hm(CFG.home.tz)+"."+(row?" The screen was "+(slept?"off":"on")+" when the alarm arrived"+(row.fired-row.due>5000?", "+Math.round((row.fired-row.due)/1000)+" seconds late":"")+".":"")+" Nothing was played.");
    return; }
  if(kind==="morning"){ var due=H.armed && Math.abs(now-H.armed)<15*60000 && H.done.m!==H.armed; if(!H.tv.on || !due){ hsLog("wake ignored (not due)"); hsArm(true); return; } hsMorning("alarm"); } };

/* ================= the evening wind-down ================= */
function wdShow(){ var d=$("hwd"); if(!d) return; HS.wdOn=true; d.style.display="block"; d.querySelector("b").textContent=hm(CFG.home.tz); }
function wdHide(){ var d=$("hwd"); HS.wdOn=false; if(d) d.style.display="none"; }
function wdRun(how){ var now=Date.now(), len=hsClamp(H.wd.len||10,1,60); if(how!=="now"){ H.done.w=hsDay(now,0).key; hsSave(); }
  HS.wd={at:now, len:len}; hsLog("wind-down ("+how+")");
  var strip=false; try{ strip=!!(B.ledScan && LED.mac) && hsFade([255,120,30], 0.5, 0.06, len*60, true); }catch(e){}
  var music=false; try{ if(MP.cur){ sleepSet(len); music=true; } }catch(e){}
  if(HOME.front && !MP.full && !PARTY.on && !(window.G2&&G2.menu&&G2.menu.on)){ hsClose(); try{ mpxClose(); }catch(e){} wdShow(); }
  else toast("Wind-down: "+len+" minutes");
  setTimeout(function(){ if(HS.wd && HS.wd.at===now) HS.wd=null; }, len*60000+5000);
  return {strip:strip, music:music, len:len}; }
function wdStop(){ HS.wd=null; hsFadeStop(); try{ if(SLEEP.at) sleepSet(0); }catch(e){} wdHide(); }

/* ================= ticking: fallbacks, wind-down time, refreshing what was read ================= */
function hsTick(){ var now=Date.now(), p=hsParts(now), day=hsDay(now,0), m=p.h*60+p.mi;
  /* if Android's alarm did not arrive while the page is alive, the page starts the morning itself */
  if(H.armed && H.tv.on && now>=H.armed+8000 && now<H.armed+10*60000 && H.done.m!==H.armed) hsMorning("timer");
  else hsArm();
  if(H.wd.on && H.wd.days[p.dow] && H.done.w!==day.key && m>=H.wd.t && m<H.wd.t+3) wdRun("time");
  if(HS.wdOn){ var b=$("hwd")&&$("hwd").querySelector("b"); if(b) b.textContent=hm(CFG.home.tz); }
  if(B.tuya && CFG.tuya && now-(HS.cloudTry||0)>30*60000){ HS.cloudTry=now; clockCloud(); }
  if(CFG.ytKey && now-H.vids.at>20*3600000 && now-(HS.vidTry||0)>3600000){ HS.vidTry=now; hsVidLoad(function(){}); }
  hsKeySub(); }

/* ================= the panel ================= */
(function(){ var st=document.createElement("style"), SERIF="Georgia,'Noto Serif','Songti SC','Noto Serif CJK SC',serif", GLOW="0 0 1.6vw rgba(120,200,255,.8)"; st.textContent=
 "#hs{position:fixed;inset:0;z-index:45;display:none;background:radial-gradient(90% 90% at 30% 20%,#141c2e,#06090f 70%);overflow:hidden}body.hs #hs{display:block}"+
 "#hs .hcap{font-size:.78vw;letter-spacing:.32em;text-transform:uppercase;color:var(--gold)}"+
 "#hs .hh{position:absolute;left:5vw;top:6vh;right:5vw}#hs .hh h1{font:400 3.4vw/1.15 "+SERIF+";margin:1vh 0 .6vh}#hs .hh p{font-size:1.05vw;color:var(--dim)}"+
 "#hs .hc{position:absolute;top:27vh}#hs .c1{left:5vw;width:25vw}#hs .c2{left:33.5vw;width:29.5vw}#hs .c3{left:66.5vw;width:28.5vw}"+
 "#hs .ha{margin-top:1.4vh;padding:1.6vh 1.2vw;border-radius:1vw;background:rgba(241,244,248,.06);border:.14vw solid transparent}#hs .ha.off{opacity:.5}#hs .ha.f{opacity:1;border-color:#fff;background:rgba(241,244,248,.16);box-shadow:"+GLOW+"}#hs .ha b{font:400 3vw/1 "+SERIF+";display:block}#hs .ha i{font-style:normal;float:right;font-size:.74vw;letter-spacing:.2em;text-transform:uppercase;color:var(--gold);margin-top:.6vh}"+
 "#hs .ha span{display:block;font-size:.98vw;margin-top:.8vh}#hs .ha small{display:block;font-size:.76vw;line-height:1.45;color:var(--dim);margin-top:.5vh}"+
 "#hs .hn{font-size:.8vw;line-height:1.5;color:var(--faint);margin-top:1.4vh}#hs .hn b{color:var(--dim);font-weight:400}"+
 "#hs .hr{display:flex;justify-content:space-between;align-items:center;margin-top:.8vh;padding:1.05vh 1vw;border-radius:.8vw;border:.14vw solid transparent;background:rgba(241,244,248,.06);font-size:1vw;white-space:nowrap}"+
 "#hs .hr em{font-style:normal;color:var(--sky)}#hs .hr.f{border-color:#fff;background:rgba(241,244,248,.16);box-shadow:"+GLOW+"}#hs .hr.ed{border-color:var(--gold);box-shadow:0 0 1.6vw rgba(232,194,122,.6)}#hs .hr.ed em{color:var(--gold)}"+
 "#hs .hr.dim{opacity:.45}#hs .hd{display:flex;gap:.35vw;margin-top:.8vh}#hs .hd div{flex:1;text-align:center;padding:.9vh 0;border-radius:2vw;font-size:.72vw;letter-spacing:.1em;text-transform:uppercase;color:var(--faint);background:rgba(241,244,248,.06);border:.14vw solid transparent}"+
 "#hs .hd div.sel{color:var(--gold);background:rgba(232,194,122,.18)}#hs .hd div.f{border-color:#fff;color:#fff;box-shadow:"+GLOW+"}"+
 "#hs .hsp{height:2.6vh}#hs .hhint{position:absolute;left:5vw;right:5vw;bottom:3.4vh;font-size:.78vw;letter-spacing:.2em;text-transform:uppercase;color:var(--faint);white-space:nowrap;overflow:hidden}"+
 "#hwd{position:fixed;inset:0;z-index:44;display:none;background:#020305;text-align:center}#hwd small{position:absolute;left:0;right:0;top:30vh;font-size:.82vw;letter-spacing:.5em;text-transform:uppercase;color:rgba(232,194,122,.5)}"+
 "#hwd b{position:absolute;left:0;right:0;top:35vh;font:100 11vw/1.1 'Helvetica Neue','Noto Sans',Roboto,Arial,sans-serif;color:rgba(241,244,248,.42)}#hwd span{position:absolute;left:0;right:0;top:62vh;font:italic 1.3vw "+SERIF+";color:rgba(241,244,248,.3)}";
 document.head.appendChild(st);
 var d=document.createElement("div"); d.id="hs"; document.body.appendChild(d);
 var w=document.createElement("div"); w.id="hwd"; w.innerHTML="<small>Wind-down</small><b></b><span>The lights and the music are fading out. Good night. Any key brings the house back.</span>"; document.body.appendChild(w);
})();
function hsRows(){ var T=H.tv, W=H.wd, now=Date.now(), nx=hsNext(now), any=hsNext(now,true), skipped=!!(any && T.skip===any.key), tv=[], wd=[], li=[];
  var chips=function(days, list){ list.push({chips:HORDER.map(function(dw){ return {lab:HDOW[dw], sel:!!days[dw], ok:function(){ days[dw]=days[dw]?0:1; hsChanged(); }}; })}); };
  tv.push({lab:"Wake the TV", val:T.on?"On":"Off", ok:function(){ T.on=!T.on; hsChanged(); }});
  tv.push({lab:"Time", val:T.follow?"Follows the bedroom clock":"The TV's own time", ok:function(){ T.follow=!T.follow; hsChanged(); }});
  if(T.follow) tv.push({lab:"After the clock rings", val:T.off+" min", adj:function(d,big){ T.off=hsClamp(T.off+d*(big?15:5),0,120); hsChanged(); }});
  tv.push({lab:T.follow?"Own time, if the clock is silent":"Own time", val:hsT(T.def), dim:T.follow&&!!clkRecs(), adj:function(d,big){ T.def=((T.def+d*(big?60:5))%1440+1440)%1440; hsChanged(); }});
  chips(T.days, tv);
  tv.push({lab:"Next wake-up", val:any?hsWhen(any,now)+(skipped?" · skipped":""):"None", adj:any?function(d,big){ hsShift(d*(big?60:15)); }:null});
  tv.push({lab:skipped?"Put the next wake-up back":"Skip the next wake-up", val:skipped?"Skipped":"", ok:function(){ if(skipped) T.skip=""; else if(any) T.skip=any.key; hsChanged(); }});
  tv.push({lab:"Lights fade up over", val:T.fade+" min", adj:function(d){ T.fade=hsClamp(T.fade+d,1,30); hsChanged(); }});
  tv.push({lab:"Try the morning now", val:"▶", ok:function(){ hsMorning("try"); }});
  wd.push({lab:"Wind-down", val:W.on?"On":"Off", ok:function(){ W.on=!W.on; hsChanged(); }});
  wd.push({lab:"Bedtime", val:hsT(W.t), adj:function(d,big){ W.t=((W.t+d*(big?60:5))%1440+1440)%1440; hsChanged(); }});
  chips(W.days, wd);
  wd.push({lab:"Fades over", val:W.len+" min", adj:function(d){ W.len=hsClamp(W.len+d*5,5,60); hsChanged(); }});
  wd.push({lab:HS.wd?"Stop the wind-down":"Start the wind-down now", val:HS.wd?"■":"▶", ok:function(){ if(HS.wd){ wdStop(); hsPaint(); } else wdRun("now"); }});
  var on=hsDp(3), col=hsDp(2), bri=hsDp(6), can=!!(B.tuya&&CFG.tuya);
  li.push({lab:"Bedside light", val:!can?"Needs the newer build":on===undefined?"Not read yet":on?"On":"Off", ok:function(){ if(!can) return toast("The clock needs the newer build"); lightLater({"3":!hsDp(3)}); hsPaint(); }});
  li.push({lab:"Colour", val:HCOLN[col]||"White", adj:can?function(d){ var i=Math.max(0,HCOL.indexOf(hsDp(2))); lightLater({"2":HCOL[(i+d+HCOL.length)%HCOL.length]}); hsPaint(); }:null});
  li.push({lab:"Brightness", val:(bri==null?50:bri)+"%", adj:can?function(d,big){ lightLater({"6":hsClamp((hsDp(6)==null?50:+hsDp(6))+d*(big?25:10),0,100)}); hsPaint(); }:null});
  return {tv:tv, wd:wd, li:li, nx:nx, now:now}; }
function hsShift(by){ var now=Date.now(), nx=hsNext(now,true); if(!nx) return null; H.tv.once={key:nx.key, t:hsClamp(nx.t+by,0,1439)}; if(H.tv.skip===nx.key) H.tv.skip=""; hsChanged(); return hsNext(Date.now()); }
function hsEdOpen(i){ var recs=clkRecs(); if(!hsWrite() || !recs || !recs[i]) return; var r=recs[i]; HS.ed={i:i, slot:r.slot, was:hsT(r.h*60+r.m), d:{h:r.h, m:r.m, on:r.on, days:r.days.slice(), sunrise:r.sunrise, vol:r.vol, bright:r.bright, snooze:r.snooze}}; HS.i=0; HS.edit=false; }
function hsEdRows(){ var E=HS.ed, d=E.d, rows=[];
  rows.push({lab:"Alarm", val:d.on?"On":"Off", ok:function(){ d.on=!d.on; }});
  rows.push({lab:"Time", val:hsT(d.h*60+d.m), adj:function(x,big){ var t=((d.h*60+d.m+x*(big?60:5))%1440+1440)%1440; d.h=Math.floor(t/60); d.m=t%60; }});
  rows.push({chips:HORDER.map(function(dw){ return {lab:HDOW[dw], sel:!!d.days[dw], ok:function(){ d.days[dw]=d.days[dw]?0:1; }}; })});
  rows.push({lab:"Sunrise starts before", val:d.sunrise+" min", adj:function(x){ d.sunrise=hsClamp(d.sunrise+x*5,0,60); }});
  rows.push({lab:"Brightness", val:d.bright+"%", adj:function(x){ d.bright=hsClamp(d.bright+x*10,0,100); }});
  rows.push({lab:"Volume", val:Math.round(d.vol/30*100)+"%", adj:function(x,big){ d.vol=hsClamp(d.vol+x*(big?3:1),0,30); }});
  rows.push({lab:"Snooze", val:d.snooze+" min", adj:function(x){ d.snooze=hsClamp(d.snooze+x,0,60); }});
  rows.push({lab:HS.saving?"Saving to the clock…":"Save to the clock", val:"✓", ok:function(){ if(HS.saving) return; var slot=E.slot, i=E.i;
    clockEdit(function(recs){ return recs[i] && recs[i].slot===slot ? i : -1; }, function(r){ r.h=d.h; r.m=d.m; r.on=d.on; r.days=d.days.slice(); r.sunrise=d.sunrise; r.bright=d.bright; r.vol=d.vol; r.snooze=d.snooze; },
      function(ok, why){ if(ok){ HS.ed=null; HS.i=0; toast("Saved. The bedroom clock: "+hsClockLine().replace(/^Bedroom clock: /,"").replace(/ \(read.*$/,"")); } else toast(why||"The clock was not changed"); hsArm(); if(HS.on) hsPaint(); }); }});
  rows.push({lab:"Cancel", val:"", ok:function(){ HS.ed=null; HS.i=0; }});
  return rows; }
function hsPaintEd(root){ var its=[], h="", E=HS.ed;
  var row=function(r){ if(r.chips) return '<div class="hd">'+r.chips.map(function(c){ its.push(c); return '<div data-i="'+(its.length-1)+'" class="'+(c.sel?"sel":"")+'">'+c.lab+'</div>'; }).join("")+'</div>';
    its.push(r); var i=its.length-1, ed=HS.edit&&HS.i===i; return '<div data-i="'+i+'" class="hr"><span>'+esc(r.lab)+'</span><em>'+(ed?"◀ ":"")+esc(r.val)+(ed?" ▶":"")+'</em></div>'; };
  h+='<div class="hh"><div class="hcap">Casa Lobo · Alarm · Bedroom clock</div><h1>The '+esc(E.was)+' alarm</h1><p>Nothing changes on the clock until you choose Save. Light and sound stay as set in the app.</p></div>';
  h+='<div class="hc c2" style="left:5vw;width:36vw"><div class="hcap">This alarm</div>'+hsEdRows().map(row).join("")+'</div>';
  h+='<div class="hhint">'+(HS.edit?"◀ ▶ change · ▲ ▼ bigger steps · OK or Back done":"Arrows move · OK switches or opens a value · Back leaves without saving")+'</div>';
  root.innerHTML=h; HS.its=its; HS.els=[].slice.call(root.querySelectorAll("[data-i]")); if(HS.i>=its.length) HS.i=its.length-1;
  HS.els.forEach(function(e,i){ e.classList.toggle("f", i===HS.i); e.classList.toggle("ed", HS.edit&&i===HS.i); }); }
function hsPaint(){ var root=$("hs"); if(!root || !HS.on) return; if(HS.ed) return hsPaintEd(root); var R=hsRows(), recs=clkRecs(), its=[], h="", wr=hsWrite();
  var row=function(r){ if(r.chips) return '<div class="hd">'+r.chips.map(function(c){ its.push(c); return '<div data-i="'+(its.length-1)+'" class="'+(c.sel?"sel":"")+'">'+c.lab+'</div>'; }).join("")+'</div>';
    its.push(r); var i=its.length-1, ed=HS.edit&&HS.i===i; return '<div data-i="'+i+'" class="hr'+(r.dim?" dim":"")+'"><span>'+esc(r.lab)+'</span><em>'+(ed?"◀ ":"")+esc(r.val)+(ed?" ▶":"")+'</em></div>'; };
  h+='<div class="hh"><div class="hcap">Casa Lobo · Alarm</div><h1>'+(R.nx?"The TV wakes "+esc(hsWhenL(R.nx,R.now)):(H.tv.on?"No TV wake-up in the next week":"The TV wake-up is off"))+'</h1><p>'+(R.nx?esc(hsWhy(R.nx).replace(/^./,function(c){ return c.toUpperCase(); }))+". Lights fade up, then the morning video starts quietly.":"Switch it on in the middle column.")+'</p></div>';
  h+='<div class="hc c1"><div class="hcap">Bedroom clock</div>';
  if(recs) recs.forEach(function(r,i){ var di=""; if(wr){ its.push({ok:function(){ hsEdOpen(i); }}); di=' data-i="'+(its.length-1)+'"'; } h+='<div'+di+' class="ha'+(r.on?"":" off")+'"><i>'+(r.on?"On":"Off")+'</i><b>'+hsT(r.h*60+r.m)+'</b><span>'+esc(clkDays(r))+'</span><small>Sunrise '+r.sunrise+' min before · brightness '+r.bright+'% · volume '+Math.round(r.vol/30*100)+'% · snooze '+r.snooze+' min<br>Light and sound as set in the app</small></div>'; });
  else h+='<div class="ha off"><b>··:··</b><span>'+(B.tuya&&CFG.tuya?(HS.cloudOk===false?"The alarms could not be read":"Reading the alarms…"):"The clock needs the newer build")+'</span></div>';
  var ring=clockRinging();
  h+='<div class="hn">'+(ring?'<b>'+esc(ring)+'</b> · ':"")+(recs?"alarms "+hsAge(H.clock.at):"")+(HS.reach===false?" · the clock does not answer on the Wi-Fi":"")+'<br>'+(wr?"OK on an alarm opens it. The clock is only changed when you choose Save.":"Changing the clock's alarms from here is switched on once the format is confirmed.")+'</div></div>';
  h+='<div class="hc c2"><div class="hcap">TV wake-up</div>'+R.tv.map(row).join("")+'</div>';
  h+='<div class="hc c3"><div class="hcap">Wind-down</div>'+R.wd.map(row).join("")+'<div class="hsp"></div><div class="hcap">Bedside light</div>'+R.li.map(row).join("")+'</div>';
  h+='<div class="hhint">'+(HS.edit?"◀ ▶ change · ▲ ▼ bigger steps · OK or Back done":"Arrows move · OK switches or opens a value · Back closes · or text the TV: wake me at 7:15")+'</div>';
  root.innerHTML=h; HS.its=its; HS.els=[].slice.call(root.querySelectorAll("[data-i]")); if(HS.i>=its.length) HS.i=its.length-1;
  HS.els.forEach(function(e,i){ e.classList.toggle("f", i===HS.i); e.classList.toggle("ed", HS.edit&&i===HS.i); }); }
function hsOpen(){ if(PARTY.on || SNAKE.on || PG.on) return toast("End the party or the game first");
  try{ mpxClose(); mpFull(false); }catch(e){} wdHide(); HS.on=true; HS.edit=false; HS.ed=null; HS.i=hsWrite()&&clkRecs()?clkRecs().length:0; document.body.classList.add("hs"); hsPaint();
  clockStatus(); if(Date.now()-HS.cloudAt>60000){ HS.cloudTry=Date.now(); clockCloud(); } }
function hsClose(){ if(!HS.on) return; HS.on=false; HS.edit=false; HS.ed=null; document.body.classList.remove("hs"); }
function hsKey(d, k){ var it=HS.its[HS.i], back=(!d && k!=="Enter");
  if(HS.edit){ if(back || k==="Enter" || !it || !it.adj){ HS.edit=false; return hsPaint(); }
    if(d==="left") it.adj(-1,false); else if(d==="right") it.adj(1,false); else if(d==="up") it.adj(1,true); else if(d==="down") it.adj(-1,true); return hsPaint(); }
  if(back){ if(HS.ed){ HS.ed=null; HS.i=0; return hsPaint(); } return hsClose(); }
  if(k==="Enter"){ if(!it) return; if(it.ok) it.ok(); else if(it.adj){ HS.edit=true; } else toast("Nothing to change here"); return hsPaint(); }
  var n=geo(HS.els, HS.i, d); if(n>=0) HS.i=n; hsPaint(); }
/* the panel and the quiet clock take the keys while they are up; the player comes first when it is open or full screen */
document.addEventListener("keydown", function(e){ if(MPX.on || MP.full) return; if(!HS.on && !HS.wdOn) return; var k=e.key, d=DIR[k]; if(!d && k!=="Enter" && k!=="Escape" && k!=="Backspace") return;
  e.preventDefault(); e.stopImmediatePropagation(); if(HS.wdOn){ wdHide(); return; } hsKey(d,k); }, true);
var _onBackH=window.onBack;
window.onBack=function(){ if(!MPX.on && !MP.full){ if(HS.wdOn) return wdHide(); if(HS.on) return hsKey(null,"Escape"); } _onBackH(); };
setInterval(function(){ if(HS.on && HOME.front && !HS.edit && !HS.ed) clockStatus(); }, 6000);
/* the House page key shows the next wake-up */
function hsKeySub(){ try{ var its=itemsByLevel.house||[], i, b; for(i=0;i<its.length;i++){ b=its[i].querySelector("b"); if(b && b.textContent==="Alarm"){ var nx=hsNext(Date.now()); its[i].querySelector("span").textContent=nx?"TV wakes "+hsWhenL(nx,Date.now()):"the TV wake-up is off"; its[i].classList.remove("soon"); } } }catch(e){} }
var _buildHouseH=buildHouse;
buildHouse=function(){ _buildHouseH(); hsKeySub(); };

/* ================= by text, by voice note and by tap (owner only) ================= */
var HMODE={}, HASK={};
function hsKeys(){ var any=hsNext(Date.now(),true), skipped=!!(any && H.tv.skip===any.key);
  return [["🕖 Tomorrow's time","⏩ 15 min later","⏪ 15 min earlier"],[skipped?"✅ Alarm back on":"🚫 Skip tomorrow","🌙 Wind-down","💡 Bedroom light"],["📺 Open the alarm panel","⬅ Back"]]; }
var HWDKEYS=[["🌙 Wind-down on","🌙 Wind-down off"],["▶ Start the wind-down now","⏹ Stop the wind-down"],["⏰ Alarm","⬅ Back"]];
var HLIKEYS=[["💡 Light on","💡 Light off"],["⚪ White","🔴 Red","🟠 Orange","🟡 Yellow"],["🟢 Green","🩵 Cyan","🔵 Blue","🟣 Purple"],["🔅 20%","🔆 50%","☀ 100%"],["⏰ Alarm","⬅ Back"]];
var _keysForH=keysFor;
keysFor=function(chat){ var k=_keysForH(chat); try{ if(!CFG.tg || chat!==CFG.tg.owner || !k.length) return k; var last=k[k.length-1];
    if(!(last.indexOf("🏠 Home")>=0 && k[0][0]==="🎵 Music")) return k; /* a party, a game, karaoke or the music keyboard comes first */
    if(HMODE[chat]==="alarm") return hsKeys(); if(HMODE[chat]==="wd") return HWDKEYS; if(HMODE[chat]==="light") return HLIKEYS;
    return k.slice(0,-1).concat([last.concat(["⏰ Alarm"])]); }catch(e){ return k; } };
var HNUM={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12};
/* "half past seven", "seven thirty", "7 15 pm", "0730", "19 30" (norm() has already turned 7:15 into "7 15") -> minutes, or null */
function hsTime(s, evening){ s=" "+String(s).toLowerCase().replace(/[:.]/g," ").replace(/(\d) ?h ?(?=\d|$)/g,"$1 ").replace(/\s+/g," ").trim()+" ";
  s=s.replace(/ (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?= )/g,function(_,w){ return " "+HNUM[w]; });
  s=s.replace(/ o ?clock /," ").replace(/ (in the morning|a m|am) /," am ").replace(/ (in the evening|at night|tonight|in the afternoon|p m|pm) /," pm ").replace(/(\d)(am|pm) /,"$1 $2 ");
  s=s.replace(/ forty five /," 45 ").replace(/ thirty /," 30 ").replace(/ fifteen /," 15 ").replace(/ twenty /," 20 ").replace(/ fifty /," 50 ").replace(/ forty /," 40 ").replace(/ oh five /," 05 ");
  var m, h, mi, ap;
  if((m=/^ half past (\d{1,2})( am| pm)? $/.exec(s))){ h=+m[1]; mi=30; ap=m[2]; }
  else if((m=/^ (?:a )?quarter past (\d{1,2})( am| pm)? $/.exec(s))){ h=+m[1]; mi=15; ap=m[2]; }
  else if((m=/^ (?:a )?quarter to (\d{1,2})( am| pm)? $/.exec(s))){ h=+m[1]-1; mi=45; ap=m[2]; }
  else if((m=/^ (\d{1,2}) (\d{2})( am| pm)? $/.exec(s))){ h=+m[1]; mi=+m[2]; ap=m[3]; }
  else if((m=/^ (\d{2})(\d{2}) $/.exec(s))){ h=+m[1]; mi=+m[2]; }
  else if((m=/^ (\d{1,2})( am| pm)? $/.exec(s))){ h=+m[1]; mi=0; ap=m[2]; }
  else if(/^ (midnight) $/.test(s)){ h=0; mi=0; } else if(/^ (noon|midday) $/.test(s)){ h=12; mi=0; }
  else return null;
  ap=(ap||"").trim(); if(ap==="pm" && h<12) h+=12; if(ap==="am" && h===12) h=0; if(!ap && evening && h>=6 && h<=11) h+=12;
  if(h<0 || h>23 || mi>59) return null; return h*60+mi; }
function hsDaysWord(w, days){ w=String(w||""); var set=null; if(/weekdays?|work ?days|monday to friday|mon to fri/.test(w)) set=[0,1,1,1,1,1,0]; else if(/weekends?|saturday and sunday/.test(w)) set=[1,0,0,0,0,0,1]; else if(/every ?day|daily|all week|each day/.test(w)) set=[1,1,1,1,1,1,1];
  if(set) for(var i=0;i<7;i++) days[i]=set[i]; return set?(set[1]&&set[0]?"every day":set[1]?"Monday to Friday":"Saturday and Sunday"):""; }
function hsClockLine(){ var r=clkRecs(); if(!r) return "Bedroom clock: I have not been able to read its alarms yet."; return "Bedroom clock: "+r.map(function(x){ return hsT(x.h*60+x.m)+" "+clkDays(x)+(x.on?"":" (off)"); }).join(" · ")+" ("+hsAge(H.clock.at)+")."; }
function hsSummary(){ var now=Date.now(), nx=hsNext(now), any=hsNext(now,true), T=H.tv, l=[];
  if(!T.on) l.push("TV wake-up: off."); else if(!nx) l.push("TV wake-up: nothing in the next week."); else l.push("TV wake-up: "+hsWhenL(nx,now)+", "+hsWhy(nx)+".");
  if(T.on && any && T.skip===any.key) l.push("Skipped: "+hsWhenL(any,now)+".");
  l.push(hsClockLine()); var ring=clockRinging(); if(ring && ring!=="Quiet now") l.push(ring+".");
  l.push("Wind-down: "+(H.wd.on?hsT(H.wd.t)+", "+H.wd.len+" minutes":"off")+"."); return l.join("\n"); }
function hsLightDo(x, say){ var dps={}, m, done;
  if(x==="on") dps["3"]=true; else if(x==="off") dps["3"]=false; else if((m=/^(\d{1,3}) ?%?$/.exec(x))){ dps["6"]=hsClamp(+m[1],0,100); dps["3"]=true; }
  else { var c=x==="white"||x==="daylight"||x==="warm"?"colour":x; if(HCOL.indexOf(c)<0) return say("The bedside light knows: on, off, white, red, orange, yellow, green, cyan, blue, purple, or a brightness like 40%."); dps["2"]=c; dps["3"]=true; }
  done=dps["3"]===false?"The bedside light is off.":"The bedside light is on"+(dps["2"]?", "+HCOLN[dps["2"]].toLowerCase():"")+(dps["6"]!=null?", "+dps["6"]+"%":"")+".";
  lightSet(dps, function(ok){ say(ok?done:"The bedroom clock did not answer on the Wi-Fi. Nothing changed."); }); return true; }
/* One sentence about the alarm, the wind-down or the bedside light. Returns false when the sentence is not about any of them. */
function hsText(n, tapped, chat, say){ n=String(n).replace(/[’']/g,"").replace(/-/g," ").replace(/\s+/g," ").trim(); var m, now=Date.now(), T=H.tv, W=H.wd, mode=HMODE[chat];
  var tm="((?:half past |(?:a )?quarter (?:past|to) )?[a-z0-9 ]{1,24}?)";
  /* diagnostics */
  if((m=/^wake test (\d{1,3})$/.exec(n))){ if(!B.wakeAt) return say("The wake test needs the newer build of Casa Lobo."), true; var mins=hsClamp(+m[1],1,600), at=now+mins*60000, ok=B.wakeAt(at,"test");
    return say(ok?"Wake test set for "+hsT(hsNowMin(at))+", in "+mins+(mins===1?" minute":" minutes")+". It shows one line on the TV and plays nothing. I will write here when it fires. Afterwards: wake log":"I could not set the wake test."), true; }
  if(/^wake test (off|cancel|stop)$/.test(n)){ try{ B.wakeCancel&&B.wakeCancel("test"); }catch(e){} return say("Wake test cancelled."), true; }
  if(/^wake log$/.test(n)){ var inf={}; try{ inf=JSON.parse(B.wakeInfo()); }catch(e){} var pend=Object.keys(inf.pending||{}).map(function(k){ return k+" at "+hsWhenAt(inf.pending[k]); }), fl=(inf.log||[]).slice(-6).map(function(r){ return r.k+": due "+hsWhenAt(r.due)+", fired "+hsWhenAt(r.fired)+", screen "+(r.awake?"on":"off"); });
    return say("Pending: "+(pend.join(" · ")||"none")+"\nFired:\n"+(fl.join("\n")||"nothing yet")+"\nPage:\n"+(H.log.slice(-6).map(function(r){ return hsWhenAt(r.t)+" "+r.s; }).join("\n")||"nothing yet")), true; }
  /* menus */
  if(tapped && n==="back" && mode){ delete HMODE[chat]; return say("Main menu."), true; }
  if(n==="alarm" || n==="alarms"){ HMODE[chat]="alarm"; return say(hsSummary()+"\n\nOr just tell me: wake me at 7:15 · tv alarm 7:30 weekdays · alarm off tomorrow · wind down at 23:30 · bedroom light red"), true; }
  if(/^(tomorrows time|(what|which) time is (my|the) (tv )?alarm( set( for)?)?( tomorrow)?|when is (my|the) (tv )?alarm|when (do|will) (i|you) wake( me)?( up)?( tomorrow)?|whats my alarm|alarm status|(what|which) time (do|will) (i|you) wake( me)?( up)?( tomorrow)?)$/.test(n)){ clockCloud(); return say(hsSummary()), true; }
  if(/^(open |show )?(me )?(the )?alarm (panel|screen|page)$|^open the alarms?$/.test(n)){ try{ B.front&&B.front(); }catch(e){} TG.hold=Date.now(); hsOpen(); return say(HS.on?"The alarm panel is on the TV.":"End the party or the game first."), true; }
  /* tomorrow: later, earlier, skip */
  if((m=/^(?:(?:tv )?alarm )?(\d{1,3}) min(?:ute)?s? (later|earlier)$/.exec(n)) || (m=/^(?:(?:tv )?alarm )?([+]) ?(\d{1,3})$/.exec(n))){ var by=m[1]==="+"?+m[2]:(+m[1])*(m[2]==="earlier"?-1:1); if(!T.on) T.on=true; var nx2=hsShift(hsClamp(by,-600,600));
    return say(nx2?"TV wake-up moved: "+hsWhenL(nx2,Date.now())+", this once.":"There is no TV wake-up to move. Say: tv alarm 7:30"), true; }
  if(/^(skip tomorrow|(tv )?alarm off tomorrow|no (tv )?alarm tomorrow|skip (the )?(next |tv )?(alarm|wake ?up)( tomorrow)?|(dont|do not) wake me( up)?( tomorrow)?|let me sleep( in)?( tomorrow)?)$/.test(n)){ var a2=hsNext(now,true); if(!a2) return say("There is no TV wake-up to skip."), true; T.skip=a2.key; hsChanged();
    return say("Skipped: the TV stays quiet "+hsDayName(a2,now).toLowerCase()+" ("+hsT(a2.t)+"). The bedroom clock is not changed."+(function(){ var z=hsNext(Date.now()); return z?"\nNext TV wake-up: "+hsWhenL(z,Date.now())+".":""; })()), true; }
  if(/^(alarm back on|(tv )?alarm on tomorrow|unskip( tomorrow)?|put (it|the alarm|the wake ?up) back)$/.test(n)){ T.skip=""; T.on=true; hsChanged(); var z2=hsNext(Date.now()); return say(z2?"Back on. TV wake-up: "+hsWhenL(z2,Date.now())+".":"Back on, but there is nothing in the next week."), true; }
  /* the TV's own schedule */
  if(/^tv (alarm|wake ?up) (on|off)$/.test(n)){ T.on=/ on$/.test(n); hsChanged(); return say(T.on?hsSummary():"TV wake-up off. The bedroom clock is not changed."), true; }
  if(/^tv (alarm|wake ?up) (follow|follows|following|with|after|like) (the |my )?(bedroom |bedside )?(clock|alarm clock)$/.test(n)){ T.follow=true; T.on=true; T.once=null; hsChanged(); return say("The TV follows the bedroom clock again, "+T.off+" minutes after it rings.\n"+hsSummary()), true; }
  if((m=/^(?:tv (?:alarm |wake ?up )?)?(\d{1,3}) min(?:ute)?s? after (?:the |my )?(?:bedroom )?clock$/.exec(n))){ T.off=hsClamp(+m[1],0,120); T.follow=true; T.on=true; hsChanged(); return say("The TV wakes "+T.off+" minutes after the bedroom clock rings.\n"+hsSummary()), true; }
  if((m=new RegExp("^tv (?:alarm|wake ?up)(?: at| to| for)? "+tm+"( (?:on )?(?:weekdays?|work ?days|weekends?|every ?day|daily|all week|each day))?$").exec(n))){ var t1=hsTime(m[1]); if(t1===null) return say("I did not get the time. Say it like: tv alarm 7:30 weekdays"), true;
    T.def=t1; T.follow=false; T.on=true; T.once=null; var dw=hsDaysWord(m[2], T.days); hsChanged(); return say("TV wake-up at "+hsT(t1)+(dw?", "+dw:"")+", its own time now (it no longer follows the bedroom clock; say: tv alarm follow the clock).\n"+hsSummary()), true; }
  /* one morning */
  if((m=new RegExp("^(?:please )?(?:wake me(?: up)?|get me up|set (?:an |the |my )?alarm|(?:my |the )?alarm)(?: tomorrow)? (?:at|for|to) "+tm+"( tomorrow)?( please)?$").exec(n))){ var t2=hsTime(m[1]); if(t2===null) return say("I did not get the time. Say it like: wake me at 7:15"), true;
    var d0=hsDay(now,0), day=(hsEpoch(d0.y,d0.m,d0.d,t2)>now+60000)?d0:hsDay(now,1); T.once={key:day.key, t:t2}; T.on=true; if(T.skip===day.key) T.skip=""; hsChanged();
    var cl=clkFor(day, now), rep="TV wake-up: "+(day.key===d0.key?"today":"tomorrow")+" "+hsT(t2)+", this once. Lights fade up and the morning video starts quietly.";
    rep+=cl===null?"\nThe bedroom clock has no alarm that day"+(clkRecs()?".":" that I could read."):"\nThe bedroom clock still rings at "+hsT(cl)+" that day.";
    if(hsWrite() && cl!==null && cl!==t2){ HASK[chat]={t:now, min:t2, dow:day.dow, once:true}; return say(rep+"\nShall the bedroom clock ring at "+hsT(t2)+" too? That changes its "+hsClkName(day.dow)+" alarm until you change it back.", [["⏰ Set the bedroom clock to "+hsT(t2)],["⬅ Back"]]), true; }
    return say(rep+(hsWrite()?"":" Changing the clock's alarms from here is switched on once the format is confirmed.")), true; }
  if(!tapped && (m=new RegExp("^(?:please )?(?:set |change |move )?(?:the |my )?(?:bedroom |bedside )?(?:alarm )?clock(?: alarm)?(?: (weekdays?|weekends?))? (?:at|for|to) "+tm+"( (?:on )?(?:weekdays?|weekends?))?( tomorrow)?$").exec(n))){ var t4=hsTime(m[2]); if(t4===null) return say("I did not get the time. Say it like: set the bedroom clock to 7:15"), true;
    if(!hsWrite()) return say("Changing the clock's alarms from here is switched on once the format is confirmed."), true;
    var wd4=(m[1]||"")+(m[3]||""), e0=hsDay(now,0), dw4=/weekday/.test(wd4)?1:/weekend/.test(wd4)?6:((hsEpoch(e0.y,e0.m,e0.d,t4)>now+60000)?e0:hsDay(now,1)).dow, hit4=(clkRecs()||[]).filter(function(r){ return r.on && r.days[dw4]; })[0];
    if(!hit4) return say("The clock has no alarm switched on for "+HDAY[dw4]+". Change it on the TV's alarm panel or in its app."), true;
    HASK[chat]={t:now, min:t4, dow:dw4}; return say("The bedroom clock's "+clkDays(hit4)+" alarm rings at "+hsT(hit4.h*60+hit4.m)+" now. Change it to "+hsT(t4)+"? It stays that way until you change it back.", [["⏰ Set the bedroom clock to "+hsT(t4)],["⬅ Back"]]), true; }
  if(tapped && /^set the bedroom clock to /.test(n)){ var q=HASK[chat]; delete HASK[chat]; if(!q || now-q.t>300000) return say("That offer has expired. Ask again."), true;
    var name4="";
    clockEdit(function(recs){ for(var i=0;i<recs.length;i++) if(recs[i].on && recs[i].days[q.dow]) return i; return -1; }, function(r){ r.h=Math.floor(q.min/60); r.m=q.min%60; name4=clkDays(r); },
      function(ok, why){ if(ok && q.once && H.tv.once){ H.tv.once=null; } hsChanged(); say(ok?"Done. The bedroom clock's "+name4+" alarm now rings at "+hsT(q.min)+".\n"+hsSummary():"The bedroom clock was not changed. "+(why||"")); }); return true; }
  /* wind-down */
  if((m=new RegExp("^(?:set (?:the )?)?wind ?down(?: time)? (?:at|to|for) "+tm+"( (?:on )?(?:weekdays?|work ?days|weekends?|every ?day|daily|all week|each day))?$").exec(n))){ var t3=hsTime(m[1], true); if(t3===null) return say("I did not get the time. Say it like: wind down at 23:30"), true;
    W.t=t3; W.on=true; var dw2=hsDaysWord(m[2], W.days); hsChanged(); return say("Wind-down at "+hsT(t3)+(dw2?", "+dw2:"")+": the strip dims to warm and goes off, the music fades out over "+W.len+" minutes, and the screen shows a quiet clock. The TV is never switched off."), true; }
  if(/^wind ?down (on|off)$/.test(n)){ W.on=/ on$/.test(n); hsChanged(); HMODE[chat]="wd"; return say(W.on?"Wind-down on, at "+hsT(W.t)+".":"Wind-down off."), true; }
  if(/^(start )?(the )?wind ?down now$|^start (the )?wind ?down$/.test(n)){ var r3=wdRun("now"); return say("Winding down over "+r3.len+" minutes."+(r3.strip?" The strip dims and goes off.":"")+(r3.music?" The music fades out.":"")), true; }
  if(/^(stop|cancel|end) (the )?wind ?down$/.test(n)){ wdStop(); return say("Wind-down stopped."), true; }
  if(/^wind ?down$/.test(n)){ HMODE[chat]="wd"; return say("Wind-down is "+(W.on?"on, at "+hsT(W.t):"off")+". Set it by saying: wind down at 23:30"), true; }
  /* bedside light */
  if(/^(the )?(bedroom|bedside|night|clock) (light|lamp)s?$/.test(n)){ HMODE[chat]="light"; clockStatus(function(){ say("The bedside light is "+lightText()+"."); }); return true; }
  var LW="(on|off|white|daylight|warm|red|orange|yellow|green|cyan|blue|purple|\\d{1,3} ?%?)";
  if((m=new RegExp("^(?:turn |switch |put |set |make )?(?:the |my )?(?:bedroom|bedside|night|clock) ?(?:light|lamp)s? (?:to |on to |at )?"+LW+"$").exec(n)) || (m=new RegExp("^(?:turn|switch) "+LW+" (?:the |my )?(?:bedroom|bedside|night|clock) ?(?:light|lamp)s?$").exec(n))) return hsLightDo(m[1], say), true;
  if(tapped && mode==="light" && (m=new RegExp("^(?:light )?"+LW+"$").exec(n))) return hsLightDo(m[1], say), true;
  if(/^(try the morning( now)?|morning test)$/.test(n)){ var okm=hsMorning("try"); return say(okm?"The morning is starting on the TV: lights fade up and the video begins quietly. Stop the music to end it.":"Not during a party."), true; }
  return false; }
function hsClkName(dow){ var r=(clkRecs()||[]).filter(function(x){ return x.on && x.days[dow]; })[0]; return r?clkDays(r):HDAY[dow]; }
function hsWhenAt(ms){ var p=hsParts(ms); return HDOW[p.dow]+" "+hsT(p.h*60+p.mi); }
var _tgMessageH=tgMessage;
tgMessage=function(m){ if(!m || !m.from || m.from.is_bot || !m.text || !CFG.tg || m.from.id!==CFG.tg.owner) return _tgMessageH(m);
  if(m.date && m.date < TG.born-90) return;
  var raw=String(m.text).slice(0,400), t=raw.replace(EMOJI,"").trim(), chat=m.chat.id, tapped=(t!==raw.trim()), hit=false;
  try{ hit=hsText(norm(t), tapped, chat, function(x,rows){ tgSay(chat,x,rows); }); }catch(e){ hit=false; }
  if(hit===false){ if(HMODE[chat] && !tapped) delete HMODE[chat]; return _tgMessageH(m); }
  TG.last[m.from.id]=Date.now(); if(HS.on) hsPaint(); };
/* the language model can ask for the same sentences; only the owner's messages ever reach it */
var _doActionH=doAction;
doAction=function(u, chat, name, text){
  /* a text that takes the TV somewhere else closes the Alarm panel first, the same list the player uses */
  if(u && {home:1,level:1,kind:1,quote:1,partyon:1,title:1,open:1,amazon:1,settings:1}[u.a]){ try{ hsClose(); }catch(e){} }
  if(!u || u.a!=="alarm") return _doActionH(u, chat, name, text);
  if(!CFG.tg || chat!==CFG.tg.owner) return; var ok=false; try{ ok=hsText(norm(String(u.x||"")), false, chat, function(x,rows){ tgSay(chat,x,rows); }); }catch(e){}
  if(ok===false) tgSay(chat,"I did not get that alarm request. Try: wake me at 7:15 · alarm off tomorrow · wind down at 23:30 · bedroom light red"); else if(HS.on) hsPaint(); };
var _partyOnH=partyOn;
partyOn=function(){ try{ hsClose(); }catch(e){} return _partyOnH(); };
try{ LLMOK.alarm=1;
  LLMSYS+="\nOne more action: alarm (for the morning TV wake-up, the evening wind-down and the light of the bedroom alarm clock. x = ONE short English command in exactly one of these forms, with 24 hour times: 'wake me at 7:15' | 'tv alarm 7:30 weekdays' | 'tv alarm follow the clock' | 'tv alarm off' | 'alarm off tomorrow' | 'alarm on tomorrow' | 'what time is my alarm' | 'alarm 15 minutes later' | 'wind down at 23:30' | 'wind down off' | 'wind down now' | 'bedroom light on' | 'bedroom light off' | 'bedroom light red' | 'bedroom light 40%' | 'open the alarm panel' | 'set the bedroom clock to 7:15'. 'set the bedroom clock to 7:15' changes the alarm clock itself and always asks him to confirm with a button.)"; }catch(e){}

/* ================= start ================= */
var _startH=start;
start=function(){ _startH();
  try{ hsArm(true); }catch(e){}
  setInterval(function(){ try{ hsTick(); }catch(e){} }, 15000);
  setTimeout(function(){ try{ hsTick(); }catch(e){} }, 4000);
  /* a wake-up that fired while the page was not ready yet */
  setTimeout(function(){ try{ var f=JSON.parse(B.wakeInfo()).fired||{}; Object.keys(f).forEach(function(k){ if(Date.now()-f[k]<5*60000) window.onWake(k); else B.wakeTake(k); }); }catch(e){} }, 2500); };
