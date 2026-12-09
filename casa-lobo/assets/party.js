"use strict";
/* Casa Lobo party layer: on-screen party menu, built-in music player, photo wall, light modes, rolling lines, games, drinking mode.
   Loaded after the main script and before start(); it redefines a few of the main script's functions on purpose. */
(function(){ var st=document.createElement("style"); st.textContent=
 "#phub{position:absolute;left:50%;bottom:3vh;transform:translateX(-50%);display:flex;gap:.5vw;padding:.6vw;border-radius:1.6vw;background:rgba(8,12,20,.78);border:.07vw solid var(--line);z-index:27}"+
 "#phub div{padding:1vh .8vw;border-radius:1.1vw;font-size:.82vw;letter-spacing:.12em;text-transform:uppercase;color:var(--dim);border:.12vw solid transparent;white-space:nowrap;text-align:center}"+
 "#phub div b{display:block;font-size:1.5vw;font-weight:400;letter-spacing:0;margin-bottom:.3vh}"+
 "#phub div.sel{color:var(--gold)}#phub div.f{border-color:#fff;color:#fff;background:rgba(241,244,248,.14);box-shadow:0 0 1.6vw rgba(120,200,255,.7)}"+
 "body.party #pjoin{bottom:17vh}body.party #pwall{bottom:17vh;height:31vh;overflow:hidden;justify-content:flex-end;-webkit-mask-image:linear-gradient(transparent,#000 5vh);mask-image:linear-gradient(transparent,#000 5vh)}body.mp.party #pwall{right:21vw}#phint{display:none}"+
 "#pics{position:fixed;inset:0;z-index:22;pointer-events:none}"+
 ".pic{position:absolute;width:21vw;padding:.7vw .7vw 2.4vw;background:#f6f3ea;box-shadow:0 1.2vw 3vw rgba(0,0,0,.55);border-radius:.3vw;animation:picin .7s cubic-bezier(.2,1.3,.3,1) both}"+
 ".pic i{display:block;width:100%;padding-top:100%;background:#222 center/cover}.pic span{position:absolute;left:0;right:0;bottom:.5vw;text-align:center;color:#333;font:1vw casual,'Comic Sans MS',cursive}"+
 "@keyframes picin{from{opacity:0;transform:translateY(8vh) rotate(0) scale(.6)}}"+
 ".pop{position:fixed;z-index:31;max-width:44vw;font:700 2.6vw/1.2 casual,'Comic Sans MS','Marker Felt',cursive;text-shadow:0 .2vw 0 rgba(0,0,0,.55),0 0 2vw rgba(0,0,0,.6);animation:popin 7s ease both;pointer-events:none}"+
 "@keyframes popin{0%{opacity:0;transform:scale(.4) rotate(var(--r))}8%{opacity:1;transform:scale(1.08) rotate(var(--r))}14%{transform:scale(1) rotate(var(--r))}86%{opacity:1}100%{opacity:0;transform:scale(1.05) rotate(var(--r))}}"+
 "#mp{position:fixed;right:3vw;bottom:17vh;z-index:28;width:17vw;display:none;border-radius:.9vw;overflow:hidden;background:rgba(8,12,20,.88);border:.07vw solid var(--line);box-shadow:0 1vw 2.4vw rgba(0,0,0,.5)}"+
 "body.mp #mp{display:block}body:not(.party) #mp{bottom:8vh}#mpf{width:17vw;height:9.56vw;background:#000}#mpf iframe{width:100%;height:100%;border:0;display:block}"+
 "#mpt{padding:.6vw .8vw;font-size:.82vw;line-height:1.3;max-height:3.4em;overflow:hidden}#mpt span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mpt small{display:block;color:var(--gold);font-size:.64vw;letter-spacing:.2em;text-transform:uppercase}"+
 "#pg{position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);z-index:24;display:none;text-align:center;width:66vw;padding:4vh 4vw;border-radius:2vw;background:rgba(8,12,20,.92);border:.1vw solid var(--line)}"+
 "#pg .gt{font-size:1vw;letter-spacing:.5em;text-transform:uppercase;color:var(--gold)}#pg .big{font:400 3vw/1.25 Georgia,'Noto Serif',serif;margin:2.4vh 0}"+
 "#pg .opts{display:grid;grid-template-columns:1fr 1fr;gap:1vw;text-align:left;margin:1vh 0}#pg .opts div{padding:1.2vh 1.2vw;border-radius:1vw;background:rgba(241,244,248,.08);font-size:1.5vw}#pg .opts div b{color:var(--sky);margin-right:.8vw}#pg .opts div.ok{background:rgba(60,200,120,.4)}"+
 "#pg .sub{font-size:1.15vw;color:var(--dim);min-height:1.5em}#pg .sc{margin-top:1.2vh;font-size:1vw;color:var(--sky)}#pg .hint{margin-top:1.8vh;font-size:.8vw;letter-spacing:.2em;text-transform:uppercase;color:var(--faint)}"+
 "#game svg{width:11vw;height:11vw;stroke:#f1f4f8;stroke-width:3;fill:none;stroke-linecap:round;position:absolute;left:2vw;top:3vh}#game{padding-left:14vw}";
 document.head.appendChild(st);
 ["pics","mp","pg","phub"].forEach(function(id){ var d=document.createElement("div"); d.id=id; (id==="phub"?document.getElementById("party"):document.body).appendChild(d); });
 document.getElementById("mp").innerHTML='<div id="mpf"><div id="mpfi"></div></div><div id="mpt"><small>Now playing</small><span></span></div>';
})();
function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
var POPC=["#ffd166","#ff6b9d","#7bdff2","#b8f2a6","#ffffff","#ffa94d","#c8a2ff"];

/* ---------- lights: off, soft, party, wild ---------- */
var LMODES=["off","soft","party","wild"], LIGHT="off";
function lights(mode){ if(mode===true) mode="party"; if(!mode||LMODES.indexOf(mode)<0) mode="off"; LIGHT=mode; document.body.classList.toggle("lights", mode!=="off");
  var f= mode==="soft"?4.5 : mode==="wild"?.22 : 1, base=[2.3,1.9,2.9,1.6], L0=document.getElementById("lights"); L0.style.opacity= mode==="soft"?.55:1;
  for(var i=0;i<L0.children.length;i++) L0.children[i].style.animationDuration=(base[i]*f).toFixed(2)+"s"; if(window.hubPaint) hubPaint(); }

/* ---------- photo wall: photos land as polaroids in random spots ---------- */
function photoShow(url, who){ PHOTO.url=url; var w=$("pics"), d=el("div","pic",'<i></i><span></span>'); d.querySelector("i").style.backgroundImage="url('"+url+"')"; d.querySelector("span").textContent=who||"";
  d.style.left=(4+Math.random()*68).toFixed(1)+"vw"; d.style.top=(7+Math.random()*38).toFixed(1)+"vh"; d.style.transform="rotate("+(Math.random()*22-11).toFixed(1)+"deg)"; w.appendChild(d);
  while(w.children.length>8) w.removeChild(w.firstChild);
  if(!PARTY.on) setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, 120000); }
function photoOff(){ PHOTO.on=false; $("pics").innerHTML=""; }

/* ---------- rolling lines: pop up anywhere, in colour ---------- */
function popLine(text, secs){ var d=el("div","pop"); d.textContent=String(text).slice(0,160); d.style.color=pick(POPC); d.style.left=(4+Math.random()*50).toFixed(1)+"vw"; d.style.top=(10+Math.random()*58).toFixed(1)+"vh";
  d.style.setProperty("--r",(Math.random()*14-7).toFixed(1)+"deg"); document.body.appendChild(d); setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, 7000); }
function showLines(arr){ clearInterval(linesT); var i=0; arr=arr.slice(0,12); if(!arr.length) return; function one(){ if(i>=arr.length){ clearInterval(linesT); return; } popLine(arr[i++]); } one(); linesT=setInterval(one, 4200); }
function clearScreen(){ photoOff(); clearInterval(linesT); $("banner").style.display="none"; lights("off"); var ps=document.querySelectorAll(".pop"); for(var i=0;i<ps.length;i++) ps[i].parentNode.removeChild(ps[i]); }

/* ---------- drinking mode ---------- */
function drink(who, why){ if(!PARTY.drink) return; popLine("🍺 "+who+" drinks"+(why?" · "+why:"")); }

/* ---------- music player: YouTube inside Casa Lobo, with a queue ---------- */
var MP={p:null, ready:false, cur:null, want:null, paused:false, fails:0};
function mpInit(){ if(MP.loading) return; MP.loading=true; var s=document.createElement("script"); s.src="https://www.youtube.com/iframe_api"; document.head.appendChild(s); }
window.onYouTubeIframeAPIReady=function(){ MP.p=new YT.Player("mpfi",{width:"100%",height:"100%",playerVars:{autoplay:1,controls:0,playsinline:1,rel:0,modestbranding:1,iv_load_policy:3},
  events:{onReady:function(){ MP.ready=true; if(MP.want){ var w=MP.want; MP.want=null; mpPlay(w); } },
    onStateChange:function(e){ if(e.data===0) mpNext(true); if(e.data===1){ MP.paused=false; MP.fails=0; } if(e.data===2) MP.paused=true; mpPaint(); },
    onError:function(){ MP.fails++; if(MP.fails>4){ toast("YouTube will not play here right now"); return mpStop(); } mpNext(true); }}}); };
function mpPlay(x){ MP.cur=x; document.body.classList.add("mp"); mpPaint(); if(!MP.ready){ MP.want=x; mpInit(); return; } try{ MP.p.loadVideoById(x.id); MP.p.setVolume(100); }catch(e){} }
function mpPaint(){ var t=$("mpt"); t.querySelector("small").textContent=(MP.paused?"Paused":"Now playing")+(MP.cur&&MP.cur.name?" · from "+MP.cur.name:""); t.querySelector("span").textContent=MP.cur?MP.cur.title:""; if(window.hubPaint) hubPaint(); }
/* next: the party queue first, then the other results of the last search, so music never just stops */
function mpNext(auto){ var x=PARTY.queue.shift(); paintQueue();
  if(!x && YTS.list.length && YTS.i+1<YTS.list.length){ var r=YTS.list[++YTS.i]; x={id:r.id,title:r.title,name:""}; }
  if(!x){ if(!auto) toast("Nothing else in the queue"); else mpStop(); return null; } mpPlay(x); return x; }
function mpStop(){ MP.cur=null; MP.want=null; document.body.classList.remove("mp"); try{ MP.p&&MP.p.stopVideo(); }catch(e){} mpPaint(); }
function mpToggle(){ if(!MP.cur||!MP.ready) return; try{ if(MP.paused) MP.p.playVideo(); else MP.p.pauseVideo(); }catch(e){} }
function playSong(q, name, say){ ytSearch(q, function(r){ if(!r) return say("I found nothing for \""+q+"\".");
  var x={id:r.id,title:r.title,name:name}; if(MP.cur && PARTY.on){ PARTY.queue.push(x); paintQueue(); return say("Queued: "+r.title); }
  mpPlay(x); say("Playing here: "+r.title+"\nSay pause, next, or stop the music."); }, true); }
var _paintQueue=paintQueue;
paintQueue=function(){ _paintQueue(); if(PARTY.on && !MP.cur && PARTY.queue.length) mpNext(true); };
partyPlayNext=function(){ mpNext(false); };

/* ---------- the language model, for card decks and quizzes ---------- */
var RAWCB={}, rawN=0;
function askRaw(system, user, cb){ if(!CFG.llmKey||!B.claude) return cb(null); var id="raw:"+(++rawN); RAWCB[id]=cb;
  B.claude(id, CFG.llmKey, JSON.stringify({model:CFG.llmModel, max_tokens:1500, system:system, messages:[{role:"user",content:user}]}));
  setTimeout(function(){ if(RAWCB[id]){ var f=RAWCB[id]; delete RAWCB[id]; f(null); } }, 25000); }
function rawGot(id, code, txt){ var f=RAWCB[id]; if(!f) return; delete RAWCB[id]; try{ var j=JSON.parse(txt), out=(j.content||[]).map(function(b){ return b.text||""; }).join(""), m=/[\[{][\s\S]*[\]}]/.exec(out); f(JSON.parse(m[0])); }catch(e){ f(null); } }

/* ---------- party games ---------- */
var PG={on:null, score:{}};
function pgShow(html){ var p=$("pg"); p.innerHTML=html; p.style.display="block"; }
function pgScores(){ var k=Object.keys(PG.score).sort(function(a,b){ return PG.score[b]-PG.score[a]; }).slice(0,7); return k.length?'<div class="sc">'+k.map(function(n){ return esc(n)+" "+PG.score[n]; }).join("   ·   ")+'</div>':''; }
function pgOff(){ PG.on=null; clearInterval(PG.t); $("pg").style.display="none"; gameOff(); snakeOff(); if(window.hubPaint) hubPaint(); }
function pgStart(g){ pgOff(); B.front&&B.front(); if(g==="snake") return snakeOn(); if(!PARTY.on) partyOn(); PG.on=g;
  if(g==="word") gameOn(); else if(g==="cards") cardsNew(); else if(g==="trivia") triviaStart(); else if(g==="charades"||g==="draw") secretNew(); hubPaint(); }
var BOT=function(){ return "@"+((CFG.tg&&CFG.tg.bot)||"YourTvBot"); };

/* hangman: the word game with a drawing */
var HANG=['<path d="M10 95h60"/>','<path d="M25 95V8"/>','<path d="M25 8h40v12"/>','<circle cx="65" cy="29" r="9"/>','<path d="M65 38v26"/>','<path d="M65 46l-13 10M65 46l13 10"/>','<path d="M65 64l-11 16"/>','<path d="M65 64l11 16"/>'];
var _gamePaint=gamePaint;
gamePaint=function(msg){ _gamePaint(msg); var g=$("game"), s=g.querySelector("svg"); if(!s){ g.insertAdjacentHTML("afterbegin",'<svg viewBox="0 0 100 100"></svg>'); s=g.querySelector("svg"); }
  s.innerHTML=HANG.slice(0,GAME.wrong.length).join(""); g.querySelector(".gt").textContent="Hangman"+(PARTY.drink?" · miss a letter, take a sip":""); };
var _gameGuess=gameGuess;

/* prompt cards */
var DECKS=[["never","Never have I ever"],["likely","Most likely to"],["truth","Truth or dare"],["rather","Would you rather"]];
var DECK0={never:["Never have I ever sent a text to the wrong person.","Never have I ever pretended to know a song everyone was singing.","Never have I ever fallen asleep at a party.","Never have I ever missed a flight.","Never have I ever googled myself.","Never have I ever laughed so hard I cried in public."],
 likely:["Most likely to become famous by accident.","Most likely to survive a week with no phone.","Most likely to move to another country on a whim.","Most likely to start dancing first tonight.","Most likely to forget their own birthday.","Most likely to talk their way out of a fine."],
 truth:["Truth: what is the most embarrassing song on your phone?","Dare: speak in an accent until your next turn.","Truth: what was your worst date?","Dare: do your best impression of someone in the room.","Truth: what is a small lie you tell often?","Dare: let the group pick your next song."],
 rather:["Would you rather always sing instead of speak, or always dance instead of walk?","Would you rather live one year without music or one year without films?","Would you rather know every language or play every instrument?","Would you rather be 10 minutes late always or 20 minutes early always?","Would you rather have no internet for a month or no coffee for a year?","Would you rather relive one day forever or never repeat a day?"]};
var CARDS={k:0, deck:{}, loading:{}};
function cardsNew(){ var d=DECKS[CARDS.k], pile=CARDS.deck[d[0]]=CARDS.deck[d[0]]||shuffle(DECK0[d[0]].slice());
  if(pile.length<3 && !CARDS.loading[d[0]]){ CARDS.loading[d[0]]=1;
    askRaw("You write cards for a friendly house party game among adult friends. Cards are funny, clever, a little cheeky, never cruel, never sexual, never about anyone's body, religion or politics. Reply with ONLY a JSON array of 14 short strings.",
      "Game: "+d[1]+". "+(d[0]==="truth"?"Mix: start each card with 'Truth:' or 'Dare:'. Dares are safe and doable in a living room.":"Start each card with the game's phrase.")+" Guests speak English, Spanish, Italian and Chinese; write in English."+(PARTY.drink?" Drinking mode is on: end each card with a short sip rule in brackets.":""),
      function(a){ CARDS.loading[d[0]]=0; if(Array.isArray(a)) a.forEach(function(c){ if(typeof c==="string"&&c.length<200) pile.push(c); }); }); }
  var c=pile.shift()||pick(DECK0[d[0]]); CARDS.cur=c;
  pgShow('<div class="gt">'+esc(d[1])+(PARTY.drink?" · drinking mode":"")+'</div><div class="big">'+esc(c)+'</div>'+
    (PARTY.drink&&!/\[/.test(c)?'<div class="sub">'+(d[0]==="never"?"If you have, take a sip.":d[0]==="likely"?"Everyone points. Most votes takes a sip.":d[0]==="truth"?"Refuse and take two sips.":"The smaller side takes a sip.")+'</div>':'')+
    '<div class="hint">OK next card · ◀ ▶ change deck · Back to the party menu</div>'); }

/* trivia: A to D from the phone, faster is better */
var TRIV0=[{q:"Which city is known as the Windy City?",a:["Boston","Chicago","Seattle","Denver"],c:1},{q:"Which planet has the most moons?",a:["Jupiter","Mars","Saturn","Neptune"],c:2},{q:"In which country was paella born?",a:["Mexico","Italy","Portugal","Spain"],c:3},
 {q:"How many strings does a standard violin have?",a:["4","5","6","7"],c:0},{q:"Which language has the most native speakers?",a:["English","Hindi","Mandarin Chinese","Spanish"],c:2},{q:"Who painted the ceiling of the Sistine Chapel?",a:["Raphael","Michelangelo","Leonardo","Caravaggio"],c:1}];
var TRIV={qs:[], i:0, ans:{}, phase:"", t0:0, left:0};
function triviaStart(){ TRIV.qs=shuffle(TRIV0.slice()); TRIV.i=-1; pgShow('<div class="gt">Trivia</div><div class="big">Getting the questions ready…</div>');
  askRaw("You write pub-quiz questions for a house party of international friends. Varied topics: world geography, food, music, films, science, history, languages, sport. Medium difficulty, unambiguous, one clearly correct answer. Reply with ONLY a JSON array of 10 objects: {\"q\":question,\"a\":[four short options],\"c\":index of the correct option 0-3}.","Write 10 fresh questions.",
    function(a){ if(Array.isArray(a)){ var ok=a.filter(function(x){ return x&&x.q&&Array.isArray(x.a)&&x.a.length===4&&x.c>=0&&x.c<4; }); if(ok.length>=4) TRIV.qs=ok; } if(PG.on==="trivia") triviaNext(); }); }
function triviaNext(){ TRIV.i++; if(TRIV.i>=TRIV.qs.length){ clearInterval(PG.t); TRIV.phase="end"; return pgShow('<div class="gt">Trivia · final scores</div><div class="big">'+(Object.keys(PG.score).length?"Well played.":"Nobody answered!")+'</div>'+pgScores()+'<div class="hint">OK plays again · Back to the party menu</div>'); }
  TRIV.ans={}; TRIV.phase="ask"; TRIV.t0=Date.now(); TRIV.left=20; triviaPaint(); clearInterval(PG.t); PG.t=setInterval(function(){ TRIV.left--; if(TRIV.left<=0) triviaReveal(); else triviaPaint(); },1000); }
function triviaPaint(){ var q=TRIV.qs[TRIV.i], rev=TRIV.phase==="reveal";
  pgShow('<div class="gt">Trivia · '+(TRIV.i+1)+" of "+TRIV.qs.length+(PARTY.drink?" · wrong answers sip":"")+'</div><div class="big" style="font-size:2.3vw">'+esc(q.q)+'</div><div class="opts">'+q.a.map(function(o,i){ return '<div class="'+(rev&&i===q.c?"ok":"")+'"><b>'+"ABCD"[i]+'</b>'+esc(o)+'</div>'; }).join("")+'</div>'+
    '<div class="sub">'+(rev?esc(TRIV.msg||""):"Text A, B, C or D to "+BOT()+" · "+TRIV.left+"s · "+Object.keys(TRIV.ans).length+" answered")+'</div>'+pgScores()+'<div class="hint">OK '+(rev?"next question":"shows the answer")+' · Back to the party menu</div>'); }
function triviaReveal(){ clearInterval(PG.t); var q=TRIV.qs[TRIV.i], right=[], wrong=[]; Object.keys(TRIV.ans).forEach(function(n){ var a=TRIV.ans[n]; if(a.a===q.c){ right.push(n); PG.score[n]=(PG.score[n]||0)+Math.max(1,Math.round(10-a.t/2500)); } else wrong.push(n); });
  TRIV.phase="reveal"; TRIV.msg=(right.length?"Right: "+right.join(", ")+".":"Nobody got it.")+(wrong.length&&PARTY.drink?" Sip: "+wrong.join(", ")+".":""); triviaPaint(); wrong.forEach(function(n){ drink(n); }); }

/* charades and draw-and-guess: the TV texts a secret word to whoever says "me" */
var SECRETS=["Titanic","brushing your teeth","a penguin","The Lion King","making paella","a selfie","Spider-Man","riding a horse","a DJ","the Eiffel Tower","Harry Potter","a traffic jam","surfing","a snowman","Star Wars","karaoke","a vampire","playing the violin","a kangaroo","the Mona Lisa",
 "a bullfighter","Jurassic Park","changing a light bulb","a mosquito at night","Frozen","airport security","a barista","The Matrix","walking a dog","a fireworks show","Mission Impossible","a yoga class","a pirate","doing taxes","Kung Fu Panda","a first date","the Great Wall","a magician","Rocky","a flamenco dancer"];
var SEC={word:"", actor:"", left:0, order:[]};
function secretNew(){ clearInterval(PG.t); if(!SEC.order.length) SEC.order=shuffle(SECRETS.slice()); SEC.word=SEC.order.pop(); SEC.actor=""; secretPaint(); }
function secretPaint(msg){ var draw=PG.on==="draw";
  pgShow('<div class="gt">'+(draw?"Draw and guess":"Charades")+(PARTY.drink?" · drinking mode":"")+'</div><div class="big">'+(msg?esc(msg): SEC.actor? esc(SEC.actor)+(draw?" is drawing":" is acting")+' · '+SEC.left+'s' : "Who goes next?")+'</div>'+
    '<div class="sub">'+(SEC.actor&&!msg?"Everyone else: text your guess to "+BOT():msg?"":"Text  me  to "+BOT()+" and the secret lands on your phone."+(draw?" Draw it on paper or in the air.":" No words, no sounds."))+'</div>'+pgScores()+'<div class="hint">OK new round · Back to the party menu</div>'); }
function secretWord(n){ return norm(n).replace(/^(the|a|an) /,""); }

/* a message from anyone in the room; true when a game took it */
function partyText(name, text, chat){ var n=norm(text), g=PG.on; if(!g && GAME.on) g="word"; if(!g) return false;
  if(g==="word"){ var before=GAME.wrong.length, r=_gameGuess(name, text, chat); if(r && GAME.wrong.length>before) drink(name); return r; }
  if(g==="trivia"){ var m=/^([abcd1-4])$/.exec(n); if(!m||TRIV.phase!=="ask") return false; if(TRIV.ans[name]){ tgSay(chat,"You already answered this one."); return true; }
    TRIV.ans[name]={a:"abcd1234".indexOf(m[1])%4, t:Date.now()-TRIV.t0}; tgSay(chat,"Locked in."); triviaPaint(); return true; }
  if(g==="charades"||g==="draw"){
    if(/^(me|yo|i go|my turn|me toca)$/.test(n)){ if(SEC.actor){ tgSay(chat,SEC.actor+" is up now. Guess instead."); return true; }
      SEC.actor=name; SEC.left=75; tgSay(chat,"Your secret: "+SEC.word.toUpperCase()+"\n"+(g==="draw"?"Draw it. No letters or numbers.":"Act it out. No words, no sounds.")+" You have 75 seconds."); secretPaint();
      clearInterval(PG.t); PG.t=setInterval(function(){ SEC.left--; if(SEC.left<=0){ clearInterval(PG.t); secretPaint("Time! It was "+SEC.word+"."); drink(SEC.actor,"time ran out"); SEC.actor="done"; } else secretPaint(); },1000); return true; }
    if(SEC.actor && SEC.actor!=="done" && name!==SEC.actor && n.length>2){ if(secretWord(text)===secretWord(SEC.word)){ clearInterval(PG.t); PG.score[name]=(PG.score[name]||0)+2; PG.score[SEC.actor]=(PG.score[SEC.actor]||0)+1;
        secretPaint(name+" got it: "+SEC.word+"!"); partyGreet(name); tgSay(chat,"Yes! It was "+SEC.word+"."); SEC.actor="done"; return true; }
      if(name!==CFG.name || n.split(" ").length<=3){ tgSay(chat,"Not that. Keep guessing."); return true; } }
    return false; }
  return false; }

/* ---------- the party menu on screen ---------- */
var HUB=[
 {k:"play", ic:function(){ return MP.cur&&!MP.paused?"⏸":"▶"; }, n:function(){ return MP.cur?(MP.paused?"Resume":"Pause"):"Music"; }, act:function(){ if(MP.cur) mpToggle(); else toast("Text a song or an artist to "+BOT()); }},
 {k:"next", ic:"⏭", n:"Next song", act:function(){ mpNext(false); }},
 {k:"lights", ic:"✦", n:function(){ return "Lights · "+LIGHT; }, sel:function(){ return LIGHT!=="off"; }, act:function(){ lights(LMODES[(LMODES.indexOf(LIGHT)+1)%LMODES.length]); }},
 {k:"word", ic:"☠", n:"Hangman", game:1}, {k:"cards", ic:"🂠", n:"Cards", game:1}, {k:"trivia", ic:"?", n:"Trivia", game:1}, {k:"charades", ic:"🎭", n:"Charades", game:1}, {k:"draw", ic:"✎", n:"Draw", game:1}, {k:"snake", ic:"🐍", n:"Snake", game:1},
 {k:"drink", ic:"🍺", n:function(){ return "Drinking · "+(PARTY.drink?"on":"off"); }, sel:function(){ return !!PARTY.drink; }, act:function(){ PARTY.drink=!PARTY.drink; if(PG.on==="cards"){ CARDS.deck={}; } }},
 {k:"end", ic:"✕", n:"End party", act:function(){ partyOff(); }}];
var hubI=3;
function hubPaint(){ var h=$("phub"); if(!h) return; h.innerHTML=""; HUB.forEach(function(t,i){ var v=function(x){ return typeof x==="function"?x():x; };
  var d=el("div",(i===hubI&&!PG.on&&!SNAKE.on&&!(window.G2&&G2.menu&&G2.menu.on)?"f ":"")+((t.sel&&t.sel())||(t.game&&PG.on===t.k)?"sel":""),"<b>"+v(t.ic)+"</b>"+esc(v(t.n))); h.appendChild(d); }); }
function partyKey(d, k){
  if(SNAKE.on){ var was=SNAKE.dead; snakeKey(d,k); if(!was&&SNAKE.dead) drink("The snake charmer","crashed"); return; }
  if(PG.on){ if(!d && k!=="Enter"){ pgOff(); return; }
    if(PG.on==="cards"){ if(d==="left"||d==="right"){ CARDS.k=(CARDS.k+(d==="right"?1:DECKS.length-1))%DECKS.length; cardsNew(); } else if(k==="Enter") cardsNew(); }
    else if(PG.on==="trivia"){ if(k==="Enter"){ if(TRIV.phase==="ask") triviaReveal(); else if(TRIV.phase==="end"){ PG.score={}; triviaStart(); } else triviaNext(); } }
    else if(PG.on==="charades"||PG.on==="draw"){ if(k==="Enter") secretNew(); }
    return; }
  if(d==="left") hubI=(hubI+HUB.length-1)%HUB.length; else if(d==="right") hubI=(hubI+1)%HUB.length;
  else if(k==="Enter"){ var t=HUB[hubI]; if(t.game) pgStart(t.k); else t.act(); }
  else if(!d){ partyOff(); return; }
  hubPaint(); }
var _partyOn=partyOn, _partyOff=partyOff;
partyOn=function(){ if(PARTY.on) return; _partyOn(); hubPaint(); };
partyOff=function(){ pgOff(); _partyOff(); photoOff(); lights("off"); };
var _snakeStep=snakeStep;

/* ---------- actions the phone can ask for (on top of the main script's) ---------- */
var _doAction=doAction;
doAction=function(u, chat, name, text){ var a=u.a, say=function(t){ tgSay(chat,t); };
  if(a==="play"){ if(!CFG.ytKey) return say("I can't search YouTube yet."); B.front&&B.front(); return playSong(u.x, name, say); }
  if(a==="video"){ if(!CFG.ytKey) return say("I can't search YouTube yet."); say("Looking for \""+u.x+"\"…"); return ytSearch(u.x, function(r){ if(!r) return say("I found nothing for \""+u.x+"\"."); mpStop(); playYT(r.id); say("Playing in YouTube: "+r.title); }); }
  if(a==="pause"||a==="resume"){ if(!MP.cur) return say("Nothing is playing here."); if((a==="pause")!==MP.paused) mpToggle(); return say(a==="pause"?"Paused.":"Playing again."); }
  if(a==="nextsong"||a==="ytnext"){ var x=mpNext(false); if(x) return say("Playing: "+x.title); if(a==="ytnext") return _doAction(u, chat, name, text); return say("Nothing else in the queue. Tell me what to play."); }
  if(a==="stopmusic"){ mpStop(); return say("Music off."); }
  if(a==="lights"){ B.front&&B.front(); var m=u.x==="on"?"party":u.x; lights(m); return say(LIGHT==="off"?"Lights off.":"Lights: "+LIGHT+". Say soft, party, wild or off."); }
  if(a==="game"){ if(u.x==="off"){ pgOff(); return say("Game over."); } pgStart(u.x);
    return say(u.x==="snake"?"Snake is on the TV. Steer with the remote.":({word:"Hangman",cards:"Cards",trivia:"Trivia",charades:"Charades",draw:"Draw and guess"})[u.x]+" is on the TV. Guests join here: "+partyLink()); }
  if(a==="drink"){ PARTY.drink=(u.x!=="off"); hubPaint(); return say("Drinking mode "+(PARTY.drink?"on.":"off.")); }
  if(a==="lines"){ B.front&&B.front(); showLines(u.x); return; }
  if(a==="say" && PARTY.on){ B.front&&B.front(); popLine(u.x); return say("On screen."); }
  if(a==="music" && MP.cur){ return say("Now playing: "+MP.cur.title); }
  return _doAction(u, chat, name, text); };
