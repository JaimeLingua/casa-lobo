"use strict";
/* Casa Lobo party layer 2: four phone games (Best answer wins, Name that tune, Most likely to / Never have I ever, Bluff trivia),
   Caption contest, Wheel of fate, the random sentence machine, steering any game from the phone, light scenes.
   Loaded after party.js. It edits nothing in party.js or index.html: it wraps their global functions (partyText, partyKey, pgStart,
   pgOff, doAction, askRaw, lights, photoShow, mpPlay, mpNext, partyOn, window.onBack) and calls the previous one for everything
   it does not handle. One tile ("More games") is spliced into party.js's HUB array; everything else lives in its own panel. */
var G2={v:1, players:{}, photos:[], style:{}, sv:{}, buf:{}, deck:{}, loading:{}, fail:{}, games:{}, run:0, guestControl:true, menu:{on:false,i:0},
  WRITE:60, VOTE:45, SHOW:20, ASK:30, ROUNDS:6, TUNE_ROUNDS:8, TUNE_CLIP:20, TUNE_EXTRA:10};
(function(){
var W=window;
function has(n){ return typeof W[n]==="function"; }
function wrap(n, mk){ var p=W[n]; if(typeof p!=="function") return false; W[n]=mk(p); return true; }
function own(o,k){ return Object.prototype.hasOwnProperty.call(o,k); }
function count(o){ return Object.keys(o).length; }
function rnd(a){ return a[Math.floor(Math.random()*a.length)]; }
function mix(a){ a=a.slice(); for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function nn(t){ return norm(t).replace(/['’`´]/g,"").replace(/\s+/g," ").trim(); }
function bot(){ try{ return "@"+((CFG.tg&&CFG.tg.bot)||"YourTvBot"); }catch(e){ return "@YourTvBot"; } }
function say(chat,t){ if(chat==null) return; try{ tgSay(chat,t); }catch(e){} }
function isOwner(name){ try{ return name===CFG.name; }catch(e){ return false; } }
function drinking(){ return !!(W.PARTY&&PARTY.drink); }
function sip(who,why){ if(has("drink")) drink(who,why); }
function llm(){ try{ return !!(CFG.llmKey&&B.claude); }catch(e){ return false; } }
function pop(t){ if(has("popLine")) popLine(t); }
function repaintHub(){ if(has("hubPaint")) hubPaint(); }
function names(){ return Object.keys(G2.players); }
function seen(name, chat){ if(name) G2.players[name]=chat; }
function activeGame(){ return (W.PG&&PG.on) || (W.GAME&&GAME.on?"word":null); }
function lev(a,b){ var m=a.length, n=b.length, i, j, p=[], c; if(!m) return n; if(!n) return m; for(j=0;j<=n;j++) p[j]=j;
  for(i=1;i<=m;i++){ c=[i]; for(j=1;j<=n;j++) c[j]=Math.min(p[j]+1, c[j-1]+1, p[j-1]+(a.charAt(i-1)===b.charAt(j-1)?0:1)); p=c; } return p[n]; }

/* ---------- look ---------- */
(function(){ var st=document.createElement("style"); st.textContent=
 "#g2menu{position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);z-index:29;display:none;width:72vw;padding:3vh 2.4vw;border-radius:2vw;background:rgba(8,12,20,.95);border:.1vw solid var(--line);text-align:center}"+
 "#g2menu .gt{font-size:1vw;letter-spacing:.5em;text-transform:uppercase;color:var(--gold)}#g2menu .hint{margin-top:1.8vh;font-size:.8vw;letter-spacing:.2em;text-transform:uppercase;color:var(--faint)}"+
 "#g2menu .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:.7vw;margin-top:2.2vh;text-align:left}"+
 "#g2menu .grid div{padding:1.3vh 1vw;border-radius:1vw;background:rgba(241,244,248,.07);border:.12vw solid transparent;font-size:1.1vw;color:var(--dim);white-space:nowrap;overflow:hidden}"+
 "#g2menu .grid div b{font-weight:400;margin-right:.6vw}#g2menu .grid div small{display:block;margin-top:.4vh;font-size:.72vw;color:var(--faint);letter-spacing:.06em}"+
 "#g2menu .grid div.sel{color:var(--gold)}#g2menu .grid div.f{border-color:#fff;color:#fff;background:rgba(241,244,248,.14);box-shadow:0 0 1.6vw rgba(120,200,255,.7)}"+
 "#pg .g2chips{margin:1vh 0;min-height:1.6em}#pg .g2chips span{display:inline-block;margin:.25vw;padding:.4vh .9vw;border-radius:2vw;font-size:1vw;color:var(--faint);border:.08vw solid var(--line)}"+
 "#pg .g2chips span.in{color:#0b1220;background:#b8f2a6;border-color:#b8f2a6}"+
 "#pg .opts div small{display:block;font-size:.9vw;color:var(--gold);margin-top:.3vh}"+
 "#pg .g2photo{width:34vw;height:19vw;margin:1.6vh auto 1vh;border-radius:1vw;background:#000 center/contain no-repeat}#pg .g2photo.sm{width:22vw;height:12.4vw}"+
 "#pg .g2cap{font:700 1.7vw/1.2 casual,'Comic Sans MS','Marker Felt',cursive;color:#ffd166;margin:.6vh 0}"+
 "#g2wheel{display:block;margin:1.6vh auto 0}#pg .big.g2land{animation:g2land .9s cubic-bezier(.2,1.5,.3,1) both;color:#ffd166}"+
 "@keyframes g2land{from{transform:scale(.3) rotate(-8deg);opacity:0}}"+
 "body.g2tune #mp{opacity:0;pointer-events:none}body.g2tune #pqueue{visibility:hidden}"+
 "#g2scene{position:fixed;inset:0;z-index:21;display:none;pointer-events:none;transition:background-color 1s linear,box-shadow 1s linear}";
 document.head.appendChild(st);
 ["g2scene","g2menu"].forEach(function(id){ var d=document.createElement("div"); d.id=id; document.body.appendChild(d); });
})();
function head(t){ return '<div class="gt">'+esc(t)+(drinking()?" · drinking mode":"")+'</div>'; }
function scores(){ return has("pgScores")?pgScores():""; }
function hint(t){ return '<div class="hint">'+t+' · Back to the party menu</div>'; }
function chips(list, done){ return '<div class="g2chips">'+list.map(function(n){ return '<span class="'+(own(done,n)?"in":"")+'">'+esc(n)+'</span>'; }).join("")+'</div>'; }
function show(html){ if(has("pgShow")) pgShow(html); }
/* player.js's hook: one message to everyone in the party with the current keyboard; call once when a phase opens */
function ask(t){ try{ if(typeof W.partyAsk==="function") W.partyAsk(String(t).slice(0,300)); }catch(e){} }
function numRows(n){ var rows=[], i, r=[]; for(i=1;i<=Math.min(n,12);i++){ r.push(String(i)); if(r.length===4){ rows.push(r); r=[]; } } if(r.length) rows.push(r); return rows; }
function nameRows(l){ var rows=[], r=[]; l.slice(0,12).forEach(function(x){ r.push(String(x)); if(r.length===4){ rows.push(r); r=[]; } }); if(r.length) rows.push(r); return rows; }

/* ---------- timers: every game runs on these, and pgOff clears them ---------- */
var iv=0, tos=[];
function tick(fn){ clearInterval(iv); iv=setInterval(fn,1000); }
function later(fn, ms){ var run=G2.run, t=setTimeout(function(){ if(run===G2.run) fn(); }, ms); tos.push(t); return t; }
function stopTimers(){ clearInterval(iv); iv=0; tos.forEach(function(t){ clearTimeout(t); }); tos=[]; }
function addScore(n, pts, gs){ if(!pts) return; PG.score[n]=(PG.score[n]||0)+pts; if(gs) gs[n]=(gs[n]||0)+pts; sceneFlash(); }
function lastPlace(part, gs, why){ var p=Object.keys(part); if(p.length<2) return ""; var lo=Infinity, hi=-Infinity; p.forEach(function(n){ var s=gs[n]||0; lo=Math.min(lo,s); hi=Math.max(hi,s); });
  if(lo===hi) return ""; var l=p.filter(function(n){ return (gs[n]||0)===lo; }); l.forEach(function(n){ sip(n, why||"last place"); }); return l.join(", "); }
function allIn(map){ var p=names(); return p.length>=2 && p.every(function(x){ return own(map,x); }); }

/* ---------- built-in decks (the fallback when the model is slow, off or has no key) ---------- */
var DECK={
 best:["The worst thing to say on a first date.","A terrible name for a boat.","The real reason the dinosaurs went extinct.","A rejected flavour of ice cream.","What your pet says about you when you leave the house.",
  "The worst possible slogan for an airline.","A bad thing to hear from your dentist.","The title of our host's autobiography.","A terrible superpower.","What aliens will find most confusing about humans.",
  "The worst gift to bring to a house party.","A new Olympic sport nobody asked for.","The least helpful thing to shout during an emergency.","A good name for a rock band of accountants.","What the Mona Lisa is really smiling about.",
  "The worst thing to find in your suitcase at customs.","A surprising thing to put on a pizza.","The secret ingredient in grandma's recipe.","A job that should not exist but does.","The first rule of this living room.",
  "What a GPS would say if it were honest.","The worst theme for a wedding.","A warning label that should exist.","The next big app nobody needs.","What cats are plotting.","A terrible excuse for being late.",
  "The worst advice for someone learning a new language.","The motto of a very lazy country."],
 likely:["Most likely to become famous by accident.","Most likely to survive a week with no phone.","Most likely to move to another country on a whim.","Most likely to start dancing first tonight.","Most likely to forget their own birthday.",
  "Most likely to talk their way out of a fine.","Most likely to miss a flight while sitting at the gate.","Most likely to win a cooking show.","Most likely to get lost with the map open.","Most likely to adopt five dogs.",
  "Most likely to laugh at the wrong moment.","Most likely to become president of something.","Most likely to send a voice note longer than five minutes.","Most likely to fall asleep at the cinema.","Most likely to befriend a stranger on a train.",
  "Most likely to start a business selling something odd.","Most likely to cry at an advert.","Most likely to know the lyrics to every song tonight.","Most likely to bring a board game to a party.","Most likely to argue with a satnav.",
  "Most likely to go viral for a dance.","Most likely to eat the last slice and deny it.","Most likely to learn a language in a month.","Most likely to arrive two hours early at the airport.","Most likely to write a novel.",
  "Most likely to run a marathon with no training.","Most likely to forget where they parked.","Most likely to become a quiz show champion.","Most likely to still be awake at sunrise.","Most likely to organise the next party."],
 never:["Never have I ever sent a text to the wrong person.","Never have I ever pretended to know a song everyone was singing.","Never have I ever fallen asleep at a party.","Never have I ever missed a flight.","Never have I ever googled myself.",
  "Never have I ever laughed so hard I cried in public.","Never have I ever forgotten someone's name right after hearing it.","Never have I ever waved back at someone who was waving at somebody else.","Never have I ever eaten breakfast for dinner.",
  "Never have I ever got on the wrong train.","Never have I ever pretended to be on the phone to avoid someone.","Never have I ever sung karaoke.","Never have I ever cooked something that set off the smoke alarm.","Never have I ever binge-watched a whole season in one day.",
  "Never have I ever lost my keys and found them in my hand.","Never have I ever told a waiter 'you too' after 'enjoy your meal'.","Never have I ever been locked out of my own home.","Never have I ever slept through an alarm for something important.",
  "Never have I ever danced alone in the kitchen.","Never have I ever used a fake accent with a stranger.","Never have I ever bought something only because it was on sale.","Never have I ever walked into a glass door.","Never have I ever replied 'on my way' while still at home.",
  "Never have I ever kept a plant alive for more than a year.","Never have I ever pulled a push door, twice.","Never have I ever re-gifted a present.","Never have I ever cried at an animated film.","Never have I ever been on television.",
  "Never have I ever eaten a whole pizza alone.","Never have I ever forgotten what I walked into a room for."],
 bluff:[{q:"The national animal of Scotland is the ____.",a:"unicorn"},{q:"A group of flamingos is called a ____.",a:"flamboyance"},{q:"Botanically, bananas are berries but ____ are not.",a:"strawberries"},
  {q:"The shortest war in history, between Britain and Zanzibar in 1896, lasted about ____ minutes.",a:"38"},{q:"An octopus has ____ hearts.",a:"three"},{q:"Wombat droppings are shaped like ____.",a:"cubes"},
  {q:"The dot over a lowercase i or j is called a ____.",a:"tittle"},{q:"The first product ever scanned with a barcode, in 1974, was a pack of ____.",a:"chewing gum"},{q:"A day on Venus is longer than its ____.",a:"year"},
  {q:"On a hot day the Eiffel Tower grows about 15 centimetres ____.",a:"taller"},{q:"Sea otters hold ____ while they sleep so they do not drift apart.",a:"hands"},
  {q:"Cleopatra lived closer in time to the Moon landing than to the building of the ____.",a:"Great Pyramid"},{q:"The Spanish national anthem has no ____.",a:"lyrics"},
  {q:"In 1923 the jockey Frank Hayes won a horse race despite being ____.",a:"dead"},{q:"Researchers in Glasgow counted 421 Scots words for ____.",a:"snow"},{q:"Oxford University is older than the ____ Empire.",a:"Aztec"},
  {q:"Fredric Baur, who designed the Pringles can, had some of his ashes buried in ____.",a:"a Pringles can"},{q:"The longest place name in the world, a hill in New Zealand, has ____ letters.",a:"85"},
  {q:"Honey found in ancient Egyptian tombs was still ____.",a:"edible"},{q:"In Switzerland it is against the rules to keep just one ____, because they get lonely.",a:"guinea pig"},
  {q:"Ed Headrick, the father of the modern frisbee, asked for his ashes to be made into ____.",a:"frisbees"},{q:"A shrimp's heart is in its ____.",a:"head"}]};
var DARES=["Speak only in questions for the next three minutes.","Give a 20-second toast to the person on your left.","Do your best impression of a nature documentary narrator describing this party.","Swap seats with the person furthest from you.",
 "Choose the next song.","Speak in an accent of the group's choice until the next spin.","Tell the story of your most embarrassing haircut.","Dance for 15 seconds with no music.","Compliment everyone in the room, one word each.",
 "Do your best catwalk across the living room.","Say the alphabet backwards as far as you can.","Teach everyone a word in another language.","Sing the chorus of the last song you listened to.","Invent a handshake with the person on your right.",
 "Tell a joke. If nobody laughs, tell another.","Hold a statue pose until the next spin.","Describe your day as a sports commentator.","Name five capital cities in ten seconds.","Send a nice message to someone who is not here.",
 "Refill someone's glass like a very formal waiter."];
var SENT=["Dare: swap seats with someone you have not talked to yet.","A toast: to the people in this room, and to whoever brought the snacks.","Hot take: pineapple belongs on pizza. Discuss.","What is the best meal you have ever had?",
 "Dare: tell the person on your left what you like about them.","A toast: to bad decisions that became good stories.","Hot take: mornings are overrated.","If you could live in any city for one year, where?","Dare: everyone stands up and stretches. Yes, now.",
 "A toast: to friends who feel like family.","Hot take: sequels are sometimes better than the original.","What song would play when you walk into a room?","Dare: say 'cheers' in a language nobody has used tonight.","A toast: to the host's couch, for its service.",
 "Hot take: cereal is a soup.","What is a small thing that made you happy this week?","Dare: show the last photo you took (if it is safe to show).","A toast: to being here and nowhere else.","Hot take: a hot dog is a sandwich.",
 "Which film can you quote from start to finish?","Dare: do your best impression of someone in this room. Kindly.","A toast: to whoever is doing the dishes tomorrow.","Hot take: the book is not always better.","What would your talk-show be called?",
 "Dare: high-five three people in ten seconds.","A toast: to the trip we keep saying we will take.","Hot take: winter is the best season.","What was your first job?","Dare: speak like a pirate until someone laughs.","A toast: to the cook.",
 "Hot take: maps beat instinct, every time.","What is the most useless talent you have?","Dare: pick the next song and defend your choice.","A toast: to new faces and old jokes.","Hot take: breakfast food is good at any hour.",
 "What is on your list for next year?","Dare: tell a 15-second story that is completely false.","A toast: to music played slightly too loud.","Hot take: cats run the internet and the world.","If you had to teach a class tomorrow, on what?",
 "Dare: trade one item of clothing or jewellery with a neighbour for five minutes.","A toast: to everyone who came from far away.","Hot take: board games reveal true character.","What food from home do you miss the most?",
 "Dare: clink glasses with every person in the room.","A toast: to long dinners.","Hot take: the best seat on a plane is the aisle.","What is the best advice you have ever ignored?","Dare: text the bot a message for the wall.",
 "A toast: to the night being young.","Hot take: dancing badly beats not dancing.","What is a word you love in another language?","Dare: find someone born in the same month as you.","A toast: to the ones who could not make it.",
 "Hot take: dessert first is a valid life choice.","Which fictional character would you bring to this party?","Dare: tell someone here something you never told them.","A toast: to curiosity.","Hot take: every party needs one terrible song.",
 "What would you do with a free week starting tomorrow?","Dare: start a round of applause for no reason.","A toast: to this city, and to wherever home is.","Hot take: subtitles on, always.","What is the best concert you have been to?",
 "Dare: invent a nickname for the person on your right.","A toast: to the next reason we get together."];
/* songs: [title, artist, tags] */
var SONGS=[["Billie Jean","Michael Jackson","80s pop american"],["Bohemian Rhapsody","Queen","70s rock british classic"],["Dancing Queen","ABBA","70s pop disco swedish european"],["Like a Prayer","Madonna","80s pop american"],
 ["Smells Like Teen Spirit","Nirvana","90s rock grunge american"],["Wannabe","Spice Girls","90s pop british"],["Wonderwall","Oasis","90s rock british"],["...Baby One More Time","Britney Spears","90s pop american"],
 ["Macarena","Los del Río","90s spanish latin dance"],["Gasolina","Daddy Yankee","2000s reggaeton latin spanish"],["Despacito","Luis Fonsi","2010s reggaeton latin spanish"],["Hips Don't Lie","Shakira","2000s latin pop"],
 ["Volare (Nel blu dipinto di blu)","Domenico Modugno","50s italian classics european"],["Felicità","Al Bano and Romina Power","80s italian classics european"],["L'italiano","Toto Cutugno","80s italian classics european"],
 ["Azzurro","Adriano Celentano","60s italian classics european"],["La Bamba","Ritchie Valens","50s latin rock spanish classic"],["Hey Jude","The Beatles","60s rock british classic"],["I Will Survive","Gloria Gaynor","70s disco american"],
 ["Stayin' Alive","Bee Gees","70s disco"],["Sweet Child O' Mine","Guns N' Roses","80s rock american"],["Take On Me","a-ha","80s pop european"],["Livin' on a Prayer","Bon Jovi","80s rock american"],["Rolling in the Deep","Adele","2010s pop british"],
 ["Shape of You","Ed Sheeran","2010s pop british"],["Uptown Funk","Mark Ronson","2010s funk pop"],["Bad Guy","Billie Eilish","2010s pop american"],["Blinding Lights","The Weeknd","2020s pop"],["Crazy in Love","Beyoncé","2000s pop rnb american"],
 ["Hey Ya!","OutKast","2000s hip hop pop american"],["Lose Yourself","Eminem","2000s hip hop rap american"],["Viva la Vida","Coldplay","2000s rock british pop"],["Mr. Brightside","The Killers","2000s rock american"],
 ["La Vie en rose","Édith Piaf","40s french classics european"],["Bailando","Enrique Iglesias","2010s latin spanish pop"],["Livin' la Vida Loca","Ricky Martin","90s latin pop"],["Waka Waka","Shakira","2010s latin pop"],
 ["Y.M.C.A.","Village People","70s disco american"],["Africa","Toto","80s rock american"],["Don't Stop Believin'","Journey","80s rock american"],["Zombie","The Cranberries","90s rock irish european"],
 ["Malamente","Rosalía","2010s spanish flamenco pop"],["Tití Me Preguntó","Bad Bunny","2020s reggaeton latin spanish"],["Bella ciao","Modena City Ramblers","italian classics folk european"],["Con te partirò","Andrea Bocelli","90s italian classics european"],
 ["99 Luftballons","Nena","80s german european pop"],["Sweet Caroline","Neil Diamond","60s pop american classic"],["Dancing in the Dark","Bruce Springsteen","80s rock american"]];
function songsFor(theme){ var all=SONGS.map(function(s){ return {title:s[0], artist:s[1], tags:s[2]}; }); if(!theme) return all; var ws=nn(theme).split(" ").filter(function(w){ return w.length>2; });
  var hit=all.filter(function(s){ var t=" "+s.tags+" "+nn(s.artist)+" "; return ws.some(function(w){ return t.indexOf(" "+w+" ")>=0 || t.indexOf(" "+w.replace(/s$/,"")+" ")>=0; }); }); return hit.length>=4?hit:all; }

/* ---------- generation through party.js's askRaw; the active game's steering is appended to every system prompt ---------- */
var RULES=" Funny, clever, a little cheeky, never cruel, never sexual, never about anyone's body, religion or politics. The guests are international adults. Write in English.";
function strs(a, min, max){ return Array.isArray(a)?a.filter(function(c){ return typeof c==="string" && c.length>=(min||6) && c.length<=(max||180); }):[]; }
var GEN={
 best:{sys:"You write prompts for a house-party game in the style of Quiplash: each prompt is one short line that invites a funny answer from every player (a fill-in, a 'worst thing to...', an absurd question)."+RULES+" Reply with ONLY a JSON array of 12 short strings.",
   user:"Write 12 fresh prompts.", ok:function(a){ return strs(a,8,160); }},
 likely:{sys:"You write statements for the party game 'Most likely to'. Every statement starts with 'Most likely to' and can be answered by pointing at a friend."+RULES+" Reply with ONLY a JSON array of 14 short strings.",
   user:"Write 14 fresh statements.", ok:function(a){ return strs(a,12,160).filter(function(s){ return /^most likely to/i.test(s); }); }},
 never:{sys:"You write statements for the party game 'Never have I ever'. Every statement starts with 'Never have I ever' and describes something harmless that some guests have done."+RULES+" Reply with ONLY a JSON array of 14 short strings.",
   user:"Write 14 fresh statements.", ok:function(a){ return strs(a,12,160).filter(function(s){ return /^never have i ever/i.test(s); }); }},
 bluff:{sys:"You write items for a bluffing trivia game. Each item is a strange but TRUE and verifiable fact with one word or short phrase removed and written as ____ (four underscores). The missing part must be surprising and hard to guess, and the sentence must not give it away. Only facts you are sure of. Never sexual, cruel, or about religion or politics. Reply with ONLY a JSON array of 8 objects: {\"fact_with_blank\":sentence with exactly one ____,\"answer\":the true missing word or phrase, at most 4 words}.",
   user:"Write 8 fresh items.", ok:function(a){ return Array.isArray(a)?a.filter(function(x){ return x&&typeof x.fact_with_blank==="string"&&/_{2,}/.test(x.fact_with_blank)&&x.fact_with_blank.length<220&&(typeof x.answer==="string"||typeof x.answer==="number")&&String(x.answer).length>0&&String(x.answer).length<=40; })
     .map(function(x){ return {q:x.fact_with_blank.replace(/_{2,}/,"____"), a:String(x.answer)}; }):[]; }},
 tune:{sys:"You pick songs for a 'name that tune' round at an international house party. Songs must fit the theme, be well known enough that some guests can name them, and exist on YouTube as the original recording. No two songs by the same artist. Reply with ONLY a JSON array of 10 objects: {\"title\":song title,\"artist\":main artist}.",
   ok:function(a){ return Array.isArray(a)?a.filter(function(x){ return x&&typeof x.title==="string"&&typeof x.artist==="string"&&x.title.length>0&&x.title.length<80&&x.artist.length>0&&x.artist.length<80; }).map(function(x){ return {title:x.title, artist:x.artist}; }):[]; }},
 sentences:{sys:"You write short lines that pop up on the TV between games at a house party: a mix of safe dares doable in a living room (start with 'Dare:'), toasts (start with 'A toast:'), harmless hot takes (start with 'Hot take:') and conversation starters (a question)."+RULES+" Each line at most 110 characters. Reply with ONLY a JSON array of 16 strings.",
   user:"Write 16 fresh lines, about four of each kind, shuffled.", ok:function(a){ return strs(a,8,150); }}};
function styleText(game){ var l=G2.style[game]; return l&&l.length?l.map(function(s){ return s.txt; }).join("; "):""; }
function gen(game, system, user, cb){ if(!has("askRaw")) return cb(null); G2.genFor=game; try{ askRaw(system, user, cb); } finally { G2.genFor=null; } }
wrap("askRaw", function(prev){ return function(system, user, cb){ var s=""; try{ s=styleText(G2.genFor||activeGame()); }catch(e){}
  if(s) system=String(system)+"\n\nThe host has steered the content from the phone. Apply this to everything you write now, inside the rules above (stay friendly; never sexual or cruel): "+s+".";
  return prev(system, user, cb); }; });
function refill(game){ var g=GEN[game]; if(!g||!g.user||G2.loading[game]||!llm()) return; if(G2.fail[game] && Date.now()-G2.fail[game]<300000) return;
  G2.loading[game]=1; var v=G2.sv[game]||0;
  gen(game, g.sys, g.user, function(a){ G2.loading[game]=0; if((G2.sv[game]||0)!==v) return refill(game); var ok=g.ok(a); if(ok.length){ G2.fail[game]=0; G2.buf[game]=(G2.buf[game]||[]).concat(ok); } else G2.fail[game]=Date.now(); }); }
function nextItem(game){ var b=G2.buf[game]=G2.buf[game]||[]; if(b.length<3) refill(game); b=G2.buf[game]; if(b.length) return b.shift();
  var d=G2.deck[game]; if(!d||!d.length) d=G2.deck[game]=mix(DECK[game]); return d.pop(); }

/* party photos: player.js keeps them in PICS.party; without it, the list kept by our own photoShow wrapper */
function photoList(){ try{ if(W.PICS&&Array.isArray(PICS.party)&&PICS.party.length) return PICS.party; }catch(e){} return G2.photos; }
function photoKeep(p, text, by){ var line=("“"+text+"” · "+by).slice(0,90); p.cap=line; try{ var hit=false; if(W.PICS&&Array.isArray(PICS.shown)) PICS.shown.forEach(function(d){ if(d.rec===p){ hit=true; var sp=d.querySelector("span"); if(sp) sp.textContent=line; } });
    if(!hit&&G2._photoShow){ if(W.PICS) G2._photoShow(p); else G2._photoShow(p.url, line); } }catch(e){} }
/* ---------- 1a, 1d, caption: write in secret, then vote by number ---------- */
var R={};
function cvStart(kind){ R={kind:kind, n:0, total:kind==="caption"?5:G2.ROUNDS, gs:{}, part:{}, used:{}}; cvNext(); }
function cvNext(){ stopTimers(); R.n++; R.ans={}; R.votes={}; R.opts=[]; R.msg=""; R.win=null;
  if(R.kind==="caption"){ var p=null, i, pl=photoList(); for(i=pl.length-1;i>=0;i--) if(!R.used[pl[i].url]){ p=pl[i]; break; }
    if(!p){ if(R.n===1){ R.n=0; R.phase="wait"; return cvPaint(); } return cvEnd(); } if(R.n>R.total) return cvEnd();
    R.used[p.url]=1; R.photo=p; R.prompt="Caption this photo"+(p.who?" from "+p.who:""); }
  else { if(R.n>R.total) return cvEnd(); var it=nextItem(R.kind); if(R.kind==="bluff"){ R.prompt=it.q; R.truth=it.a; } else R.prompt=it; }
  R.phase="write"; R.left=G2.WRITE; cvPaint(); tick(cvTick);
  ask(G2.games[R.kind].n+": "+(R.kind==="caption"?"a photo is on the TV. Text your caption.":R.prompt+"\n"+(R.kind==="bluff"?"Text a convincing fake answer.":"Text your answer."))); }
function cvTick(){ R.left--; if(R.left<=0) cvAdvance(); else cvPaint(); }
function cvAdvance(){ if(R.phase==="write") cvVote(); else if(R.phase==="vote") cvReveal(); else if(R.phase==="reveal") cvNext(); else if(R.phase==="end") cvStart(R.kind); }
function cvVote(){ stopTimers(); var by={}, opts=[]; Object.keys(R.ans).forEach(function(n){ var k=nn(R.ans[n]); if(own(by,k)) by[k].who.push(n); else { by[k]={t:R.ans[n], who:[n], v:[]}; opts.push(by[k]); } });
  if(R.kind==="bluff") opts.push({t:R.truth, who:[], v:[], truth:1});
  R.opts=mix(opts);
  if(opts.length<2){ R.phase="reveal"; R.left=10; R.msg=R.kind==="bluff"?"Nobody bluffed. The truth: "+R.truth+".":"Not enough answers this round."; cvPaint(); return tick(cvTick); }
  R.phase="vote"; R.left=G2.VOTE; cvPaint(); tick(cvTick);
  ask(G2.games[R.kind].n+": "+(R.kind==="bluff"?"which answer on the TV is the true one? Tap its number.":"tap the number of your favourite (not your own).")); }
function cvReveal(){ stopTimers(); var total=0, max=0, knew=[]; Object.keys(R.votes).forEach(function(n){ var o=R.opts[R.votes[n]]; if(o){ o.v.push(n); total++; } });
  if(R.kind==="bluff"){ R.opts.forEach(function(o){ if(o.truth){ o.v.forEach(function(n){ knew.push(n); addScore(n,2,R.gs); }); return; }
      o.v.forEach(function(n){ o.who.forEach(function(a){ addScore(a,1,R.gs); }); sip(n,"fooled by "+o.who.join(" and ")); }); });
    R.msg="The truth: "+R.truth+". "+(knew.length?"Knew it: "+knew.join(", ")+".":total?"Everybody was fooled.":"Nobody voted."); }
  else { R.opts.forEach(function(o){ max=Math.max(max,o.v.length); });
    var winners=[]; R.opts.forEach(function(o){ o.who.forEach(function(a){ addScore(a,o.v.length,R.gs); }); if(total&&!o.v.length) o.who.forEach(function(a){ sip(a,"no votes"); });
      if(max>0&&o.v.length===max){ o.win=1; o.who.forEach(function(a){ winners.push(a); addScore(a,1,R.gs); }); if(!R.win) R.win=o; } });
    R.msg=winners.length?"Winner: "+winners.join(", ")+".":"Nobody voted.";
    if(R.kind==="caption"&&R.win) photoKeep(R.photo, R.win.t, R.win.who.join(", ")); }
  R.phase="reveal"; R.left=G2.SHOW; cvPaint(); tick(cvTick); }
function cvEnd(){ stopTimers(); R.phase="end"; R.last=drinking()?lastPlace(R.part,R.gs):""; cvPaint(); }
function cvOpts(rev){ var bl=R.kind==="bluff"; return '<div class="opts">'+R.opts.map(function(o,i){ var t=bl?String(o.t).toLowerCase().replace(/[.!\s]+$/,""):o.t;
    return '<div class="'+(rev&&(o.truth||o.win)?"ok":"")+'"><b>'+(i+1)+'</b>'+esc(t)+(rev?'<small>'+(o.truth?"the truth":esc(o.who.join(", ")))+" · "+o.v.length+(o.v.length===1?" vote":" votes")+'</small>':'')+'</div>'; }).join("")+'</div>'; }
function cvPaint(){ var k=R.kind, ph=R.phase, title=G2.games[k].n, body="", sub="", hi="", what=k==="bluff"?"fake answer":k==="caption"?"caption":"answer";
  if(ph==="wait"){ show(head(title)+'<div class="big">No party photos yet</div><div class="sub">Send a photo to '+esc(bot())+' and the contest starts.</div>'+scores()+hint("OK checks again")); return; }
  if(ph==="end"){ show(head(title+" · final scores")+'<div class="big">'+(count(PG.score)?"Well played.":"Nobody played!")+'</div><div class="sub">'+(R.last?esc("Last place drinks: "+R.last+"."):"")+'</div>'+scores()+hint("OK plays again")); return; }
  var prompt=k==="caption"?'<div class="g2photo'+(ph==="write"?"":" sm")+'"></div>'+(ph==="reveal"&&R.win?'<div class="g2cap">“'+esc(R.win.t)+'”</div>':'<div class="sub">'+esc(R.prompt)+'</div>')
    :'<div class="big" style="font-size:2.3vw">'+esc(R.prompt)+'</div>';
  if(ph==="write"){ body=chips(names(),R.ans); sub="Text your "+what+" to "+bot()+" · "+R.left+"s · "+count(R.ans)+" in"; hi="OK moves on to the vote"; }
  else if(ph==="vote"){ body=cvOpts(false)+chips(names(),R.votes); sub=(k==="bluff"?"Which one is true? Text its number":"Text the number of your favourite (not your own)")+" · "+R.left+"s · "+count(R.votes)+" voted"; hi="OK shows the result"; }
  else { body=cvOpts(true); sub=R.msg+" Next in "+R.left+"s."; hi="OK next round"; }
  show(head(title+" · round "+R.n+" of "+(k==="caption"?Math.min(R.total,photoList().length):R.total)+(k==="bluff"&&drinking()?" · fooled players sip":""))+prompt+body+'<div class="sub">'+esc(sub)+'</div>'+scores()+hint(hi));
  if(k==="caption"){ var d=document.querySelector("#pg .g2photo"); if(d) d.style.backgroundImage="url('"+R.photo.url+"')"; } }
function tooClose(a,b){ a=nn(a); b=nn(b); if(!a||!b) return false; return a===b || a.replace(/^(a|an|the) /,"")===b.replace(/^(a|an|the) /,"") || (b.length>=5&&lev(a,b)<=1); }
function cvText(name, raw, chat, n){ var m;
  if(R.phase==="write"){ var t=raw.trim().slice(0,120); if(!t||/^\//.test(t)||/^https?:/i.test(t)) return false;
    if(R.kind==="bluff"&&tooClose(t,R.truth)){ say(chat,"That is the real answer, or too close to it. Send a convincing fake instead."); return true; }
    var first=!own(R.ans,name); R.ans[name]=t; R.part[name]=1; say(chat,first?"Got it. Text again to change it.":"Changed."); if(allIn(R.ans)) cvVote(); else cvPaint(); return true; }
  if(R.phase==="vote"){ m=/^#?(\d{1,2})$/.exec(n); if(!m) return false; var i=+m[1]-1, o=R.opts[i]; if(!o){ say(chat,"Text a number from 1 to "+R.opts.length+"."); return true; }
    if(o.who.indexOf(name)>=0){ say(chat,"That one is yours. Pick another."); return true; }
    R.votes[name]=i; R.part[name]=1; say(chat,"Vote in."); if(allIn(R.votes)) cvReveal(); else cvPaint(); return true; }
  return false; }
function cvKey(d,k){ if(k!=="Enter") return; if(R.phase==="wait") cvStart("caption"); else cvAdvance(); }
function cvStatus(){ var t=G2.games[R.kind].n+" is on"; if(R.phase==="write") return t+": text your "+(R.kind==="bluff"?"fake answer":R.kind==="caption"?"caption for the photo":"answer")+" now ("+R.left+"s left).";
  if(R.phase==="vote") return t+": text the number of "+(R.kind==="bluff"?"the answer you think is true.":"your favourite."); if(R.phase==="wait") return t+": send a photo to start."; return t+": the next round starts in a moment."; }
["best","bluff","caption"].forEach(function(k){ G2.games[k]={n:{best:"Best answer wins",bluff:"Bluff trivia",caption:"Caption contest"}[k], start:function(){ cvStart(k); }, text:cvText, key:cvKey, status:cvStatus, free:function(){ return R.phase==="write"; }}; });

/* ---------- 1c: Most likely to / Never have I ever ---------- */
var Q={};
function pollStart(kind){ Q={kind:kind, n:0, total:10, gs:{}, part:{}}; pollNext(); }
function pollList(){ var l=names(); WH.manual.forEach(function(x){ if(l.indexOf(x)<0) l.push(x); }); return l; }
function pollNext(){ stopTimers(); Q.n++; if(Q.n>Q.total){ Q.phase="end"; return pollPaint(); } Q.votes={}; Q.msg=""; Q.top=[]; Q.s=nextItem(Q.kind); Q.list=pollList(); Q.phase="ask"; Q.left=G2.ASK; pollPaint(); tick(pollTick);
  ask(Q.s+"\n"+(Q.kind==="likely"?"Tap a name.":"Tap  I have  or  Never.")); }
function pollTick(){ Q.left--; if(Q.left<=0) pollAdvance(); else pollPaint(); }
function pollAdvance(){ if(Q.phase==="ask") pollReveal(); else if(Q.phase==="reveal") pollNext(); else if(Q.phase==="end") pollStart(Q.kind); }
function pollReveal(){ stopTimers(); var v=Q.votes, ks=Object.keys(v);
  if(Q.kind==="likely"){ var tally={}, max=0; ks.forEach(function(n){ tally[v[n]]=(tally[v[n]]||0)+1; }); Object.keys(tally).forEach(function(t){ max=Math.max(max,tally[t]); });
    Q.tally=tally; Q.top=Object.keys(tally).filter(function(t){ return tally[t]===max; }); Q.top.forEach(function(t){ addScore(t,1,Q.gs); sip(t,"most likely"); });
    Q.msg=Q.top.length?"The room says: "+Q.top.join(" and ")+".":"Nobody voted."; }
  else { var have=ks.filter(function(n){ return v[n]; }), not=ks.filter(function(n){ return !v[n]; }); have.forEach(function(n){ addScore(n,1,Q.gs); sip(n,"has done it"); });
    Q.msg=(have.length?"Have: "+have.join(", ")+". ":"")+(not.length?"Never: "+not.join(", ")+".":"")||"Nobody answered."; }
  Q.phase="reveal"; Q.left=G2.SHOW; pollPaint(); tick(pollTick); }
function pollPaint(){ var lk=Q.kind==="likely", title=lk?"Most likely to":"Never have I ever", ph=Q.phase, body="", sub="";
  if(ph==="end"){ show(head(title+" · that was the last one")+'<div class="big">'+(lk?"The votes are in.":"Now we know.")+'</div>'+scores()+hint("OK plays again · ◀ ▶ "+(lk?"Never have I ever":"Most likely to"))); return; }
  if(lk){ body='<div class="opts">'+Q.list.map(function(p,i){ var c=ph==="reveal"?(Q.tally[p]||0):0; return '<div class="'+(ph==="reveal"&&Q.top.indexOf(p)>=0?"ok":"")+'"><b>'+(i+1)+'</b>'+esc(p)+(ph==="reveal"&&c?'<small>'+c+(c===1?" vote":" votes")+'</small>':'')+'</div>'; }).join("")+'</div>';
    sub=ph==="ask"?(Q.list.length<2?"Say hi to "+bot()+" to get on the list. ":"")+"Text a name or its number to "+bot()+" · "+Q.left+"s · "+count(Q.votes)+" voted":Q.msg+" Next in "+Q.left+"s."; }
  else { body=chips(names(),Q.votes); sub=ph==="ask"?"Text  I have  or  never  to "+bot()+" · "+Q.left+"s · "+count(Q.votes)+" answered":Q.msg+" Next in "+Q.left+"s."; }
  show(head(title+" · "+Q.n+" of "+Q.total+(drinking()?(lk?" · most votes sips":" · if you have, sip"):""))+'<div class="big" style="font-size:2.5vw">'+esc(Q.s)+'</div>'+body+'<div class="sub">'+esc(sub)+'</div>'+scores()+
    hint("OK "+(ph==="ask"?"shows the result":"next one")+" · ◀ ▶ "+(lk?"Never have I ever":"Most likely to"))); }
function pollText(name, raw, chat, n){ if(Q.phase!=="ask") return false; var m;
  if(Q.kind==="never"){ var v=null; if(/^(never|i never|i have not|i havent|i have never|not me|no|nope|nunca|n)( .*)?$/.test(n)) v=false; else if(/^(i have|i did|have|yes|yep|yeah|guilty|me|si|y)( .*)?$/.test(n)) v=true;
    if(v===null||n.split(" ").length>5) return false; Q.votes[name]=v; Q.part[name]=1; say(chat,v?"Noted: you have.":"Noted: never."); if(allIn(Q.votes)) pollReveal(); else pollPaint(); return true; }
  var who=null; if((m=/^#?(\d{1,2})$/.exec(n))) who=Q.list[+m[1]-1]||null;
  else { var ex=Q.list.filter(function(p){ return nn(p)===n; }), pre=Q.list.filter(function(p){ return n.length>=2&&nn(p).indexOf(n)===0; }); who=ex[0]||(pre.length===1?pre[0]:null); if(!who&&/^(me|myself|i)$/.test(n)) who=name; }
  if(!who){ if(n.split(" ").length>2) return false; say(chat,"Text a name from the list on the TV, or its number."); return true; }
  if(Q.list.indexOf(who)<0) Q.list.push(who); Q.votes[name]=who; Q.part[name]=1; say(chat,"Your vote: "+who+"."); if(allIn(Q.votes)) pollReveal(); else pollPaint(); return true; }
function pollKey(d,k){ if(d==="left"||d==="right") return pgStart(Q.kind==="likely"?"never":"likely"); if(k==="Enter") pollAdvance(); }
function pollStatus(){ var lk=Q.kind==="likely"; return (lk?"Most likely to":"Never have I ever")+" is on: "+(Q.phase==="ask"?(lk?"text a name or its number from the TV.":"text  I have  or  never."):"the next one comes in a moment."); }
G2.games.likely={n:"Most likely to", start:function(){ pollStart("likely"); }, text:pollText, key:pollKey, status:pollStatus};
G2.games.never={n:"Never have I ever", start:function(){ pollStart("never"); }, text:pollText, key:pollKey, status:pollStatus};

/* ---------- 1b: Name that tune (the built-in player, title and picture hidden while a clip is live) ---------- */
var T={};
function ytOK(){ try{ return !!CFG.ytKey && (has("ytList")||has("ytSearch")) && has("mpPlay"); }catch(e){ return false; } }
/* one embeddable result for a query; player.js's ytList leaves the "what plays next" list alone, party.js's ytSearch is the fallback */
function ytOne(q, cb){ if(has("ytList")) return ytList(q, function(l){ cb(l&&l.length?l[0]:null); }); ytSearch(q, cb, true); }
function tuneSecret(on){ if(W.MP) MP.secret=!!on; document.body.classList.toggle("g2tune", !!on); if(has("mpPaint")) mpPaint(); }
wrap("mpPaint", function(prev){ return function(){ var r=prev(); try{ if(W.MP&&MP.secret){ var a=document.querySelector("#mpt span"), b=document.querySelector("#mpx .mxn b"); if(a) a.textContent="Name that tune"; if(b) b.textContent="Name that tune"; } }catch(e){} return r; }; });
function tuneNorm(s){ var x=nn(s).replace(/\(.*?\)|\[.*?\]/g," ").replace(/\b(feat|ft|featuring)\b.*$/," ").replace(/&/g," and ").replace(/[^a-z0-9ñ ]/g," ").replace(/\b(the|a|an|el|la|los|las|il|le)\b/g," ").replace(/\s+/g," ").trim(); return x||nn(s); }
function tuneTargets(song){ var t=[tuneNorm(song.title)], m, re=/\(([^)]{3,})\)/g; while((m=re.exec(song.title))) t.push(tuneNorm(m[1]));
  t.push(nn(song.title).replace(/\(.*?\)/g,"").replace(/[^a-z0-9ñ]/g,""));   /* Y.M.C.A. -> ymca */
  t.push(tuneNorm(song.artist)); nn(song.artist).split(/ and | & |,| x | y | e /).forEach(function(a){ a=tuneNorm(a); if(a.length>=3) t.push(a); }); return t.filter(function(x,i,a){ return x&&a.indexOf(x)===i; }); }
function tuneHit(guess, song){ var g=tuneNorm(guess); if(!g) return false; var gs=g.replace(/ /g,""); return tuneTargets(song).some(function(t){ if(g===t || (gs.length>=3 && gs===t.replace(/ /g,""))) return true; if(t.length>=4 && (" "+g+" ").indexOf(" "+t+" ")>=0) return true;
    if(g.length>=5 && t.indexOf(g)>=0 && g.length>=t.length*0.6) return true; return t.length>=5 && lev(g,t)<=Math.floor(t.length/5); }); }
function tuneStart(theme){ if(theme!=null) G2.tuneTheme=theme; T={i:-1, n:0, songs:[], phase:"pick", theme:G2.tuneTheme||"", prev:(W.MP&&MP.cur)||null, yts:W.YTS?{list:YTS.list,i:YTS.i}:null, fails:0, gs:{}, part:{}, clip:null};
  if(!ytOK()){ T.phase="nokey"; return tunePaint(); } tunePaint(); tuneLoad(tuneNext); }
function tuneLoad(cb){ var run=G2.run, th=T.theme, fb=mix(songsFor(th)), done=false; function fin(l,ai){ if(done||run!==G2.run) return; done=true; T.songs=l; T.ai=ai; cb(); }
  if(!llm()) return fin(fb,false);
  later(function(){ fin(fb,false); }, 12000);
  gen("tune", GEN.tune.sys, "Theme: "+(th||"party classics everyone knows, mixed decades and countries")+". Pick 10 songs.", function(a){ var ok=GEN.tune.ok(a); if(ok.length>=4) fin(mix(ok),true); else fin(fb,false); }); }
function tuneNext(){ stopTimers(); T.i++; if(T.n>=G2.TUNE_ROUNDS||T.i>=T.songs.length) return tuneEnd(); T.cur=T.songs[T.i]; T.phase="load"; T.winner=""; tunePaint(); var run=G2.run, i=T.i;
  ytOne(T.cur.title+" "+T.cur.artist, function(r){ if(run!==G2.run||T.i!==i||T.phase!=="load") return;
    if(!r){ T.fails++; if(T.fails>=3){ T.phase="nokey"; return tunePaint(); } return tuneNext(); }
    T.fails=0; T.n++; T.clip={id:r.id, title:"Name that tune", name:"", g2:1}; tuneSecret(true); mpPlay(T.clip); T.phase="play"; T.left=G2.TUNE_CLIP+G2.TUNE_EXTRA; tunePaint(); tick(tuneTick);
    ask("Name that tune, round "+T.n+": a song is playing. Text its title or the artist."); }); }
function tuneClipStop(){ if(W.MP&&T.clip&&MP.cur===T.clip&&has("mpStop")) mpStop(); }
function tuneTick(){ T.left--; if(T.left===G2.TUNE_EXTRA) tuneClipStop(); if(T.left<=0) tuneReveal(""); else tunePaint(); }
function tuneReveal(name){ stopTimers(); T.phase="reveal"; T.winner=name; if(name) addScore(name,3,T.gs); if(T.clip) T.clip.title=T.cur.title+" · "+T.cur.artist; tuneSecret(false);
  T.left=name?10:7; tunePaint(); tick(function(){ T.left--; if(T.left<=0) tuneNext(); else tunePaint(); }); }
function tuneRestore(){ tuneSecret(false); if(W.MP&&T.clip&&MP.cur===T.clip){ if(T.prev&&has("mpPlay")) mpPlay(T.prev, true); else if(has("mpStop")) mpStop(); }
  try{ if(W.MP&&Array.isArray(MP.hist)) MP.hist=MP.hist.filter(function(x){ return !x.g2; }); }catch(e){}
  if(T.yts&&W.YTS){ YTS.list=T.yts.list; YTS.i=T.yts.i; } T.clip=null; T.prev=null; T.yts=null;
  try{ if(W.MP&&!MP.cur&&PARTY.on&&PARTY.queue.length&&has("mpNext")) mpNext(true); }catch(e){} }
function tuneEnd(){ stopTimers(); T.phase="end"; T.last=drinking()?lastPlace(T.part,T.gs):""; tuneRestore(); tunePaint(); }
function tunePaint(){ var ph=T.phase, th=T.theme?" · "+T.theme:"", big="", sub="", hi="OK skips";
  if(ph==="nokey"){ big="Name that tune needs YouTube"; sub=ytOK()?"YouTube did not answer. Try again in a minute.":"The YouTube key is not set on this TV."; hi="OK tries again"; }
  else if(ph==="pick"){ big="Picking the songs…"; sub=T.theme?"Theme: "+T.theme:"Party classics. Text a theme any time: 90s, Italian classics, reggaeton…"; }
  else if(ph==="load"){ big="Round "+(T.n+1)+" · finding the song…"; }
  else if(ph==="play"){ big="♪ ♫ ♪   What song is this?"; sub="First to text the title or the artist to "+bot()+" scores 3 · "+T.left+"s"; hi="OK shows the answer"; }
  else if(ph==="reveal"){ big=T.cur.title+" · "+T.cur.artist; sub=(T.winner?T.winner+" got it first.":"Nobody got it.")+" Next in "+T.left+"s."; hi="OK next song"; }
  else if(ph==="end"){ big=count(T.gs)?"Good ears.":"Nobody scored!"; sub=T.last?"Last place drinks: "+T.last+".":""; hi="OK plays again"; }
  show(head("Name that tune"+th+(ph==="play"||ph==="reveal"?" · round "+T.n+" of "+G2.TUNE_ROUNDS:""))+'<div class="big"'+(ph==="reveal"?' style="color:#ffd166"':'')+'>'+esc(big)+'</div><div class="sub">'+esc(sub)+'</div>'+scores()+hint(hi)); }
function tuneText(name, raw, chat, n){ if(T.phase!=="play") return false; if(n.split(" ").length>8) return false; T.part[name]=1;
  if(tuneHit(raw,T.cur)){ say(chat,"Yes! "+T.cur.title+" by "+T.cur.artist+"."); tuneReveal(name); return true; } say(chat,"Not that. Keep listening."); return true; }
function tuneKey(d,k){ if(k!=="Enter") return; if(T.phase==="play"){ tuneClipStop(); tuneReveal(""); } else if(T.phase==="reveal") tuneNext(); else if(T.phase==="end"||T.phase==="nokey") pgStart("tune"); }
function tuneTheme(th, chat){ G2.tuneTheme=th; if(PG.on!=="tune"||T.phase==="nokey") return; T.theme=th; var keep=T.songs.slice(0,T.i+1), run=G2.run, fb=mix(songsFor(th));
  function put(l){ if(run!==G2.run||T.theme!==th) return; T.songs=keep.concat(l); if(T.phase==="end") return; tunePaint(); }
  if(!llm()) return put(fb); gen("tune", GEN.tune.sys, "Theme: "+(th||"party classics everyone knows")+". Pick 10 songs.", function(a){ var ok=GEN.tune.ok(a); put(ok.length>=4?mix(ok):fb); }); }
G2.games.tune={n:"Name that tune", start:function(arg){ tuneStart(arg); }, text:tuneText, key:tuneKey, off:tuneRestore, free:function(){ return T.phase==="play"; },
  status:function(){ return "Name that tune is on: "+(T.phase==="play"?"text the title or the artist of the song that is playing.":"the next song starts in a moment."); }};
wrap("mpNext", function(prev){ return function(auto){ if(auto && W.PG && PG.on==="tune" && (T.phase==="play"||T.phase==="load"||T.phase==="pick")) return null; return prev(auto); }; });

/* ---------- 2: wheel of fate ---------- */
var WH={mode:"names", manual:[], only:null, items:[], spinning:false, result:"", reason:"", ang:0, ms:5200};
var WCOL=["#ffd166","#ff6b9d","#7bdff2","#b8f2a6","#ffa94d","#c8a2ff","#ffffff"];
G2.wheel=WH;
function wheelItems(){ if(WH.mode==="dares") return DARES.slice(); if(WH.only) return WH.only.slice(); var l=names(); WH.manual.forEach(function(x){ if(l.indexOf(x)<0) l.push(x); }); return l; }
function wheelDraw(a){ var c=$("g2wheel"); if(!c||!c.getContext) return; var x=c.getContext("2d"), s=c.width, r=s/2-10, it=WH.items, n=it.length, seg=n?2*Math.PI/n:0, i; x.clearRect(0,0,s,s);
  x.save(); x.translate(s/2,s/2); if(!n){ x.beginPath(); x.arc(0,0,r,0,2*Math.PI); x.strokeStyle="rgba(241,244,248,.4)"; x.lineWidth=3; x.stroke(); x.restore(); return; } x.rotate(a);
  var fs=Math.max(11, Math.min(s/16, (seg*r*0.62))), dares=WH.mode==="dares";
  for(i=0;i<n;i++){ x.beginPath(); x.moveTo(0,0); x.arc(0,0,r,i*seg,(i+1)*seg); x.closePath(); x.fillStyle=WCOL[(i===n-1&&i%WCOL.length===0&&n>1)?3:i%WCOL.length]; x.fill(); x.strokeStyle="rgba(8,12,20,.9)"; x.lineWidth=2; x.stroke();
    x.save(); x.rotate(i*seg+seg/2); x.textAlign="right"; x.textBaseline="middle"; x.fillStyle="#10141c"; x.font="700 "+fs.toFixed(0)+"px 'Helvetica Neue',Roboto,sans-serif"; var lab=dares?String(i+1):String(it[i]); if(lab.length>14) lab=lab.slice(0,13)+"…"; x.fillText(lab,r-12,0); x.restore(); }
  x.restore(); x.beginPath(); x.arc(s/2,s/2,s*0.045,0,2*Math.PI); x.fillStyle="#10141c"; x.fill();
  x.beginPath(); x.moveTo(s/2-s*0.035,2); x.lineTo(s/2+s*0.035,2); x.lineTo(s/2,s*0.085); x.closePath(); x.fillStyle="#fff"; x.fill(); x.strokeStyle="#10141c"; x.lineWidth=2; x.stroke(); }
function wheelSub(){ if(WH.spinning) return WH.reason?"Spinning for: "+WH.reason:"Spinning…"; if(WH.items.length<2) return "The wheel needs two names. Say hi to "+bot()+", or text:  wheel: Ana, Luca, Mei";
  return (WH.result&&WH.reason?WH.reason+" · ":"")+"Text  spin  to "+bot()+" · "+WH.items.length+(WH.mode==="dares"?" dares":" on the wheel"); }
function wheelPaint(){ WH.items=wheelItems(); var px=Math.round(Math.min(W.innerWidth*0.26, W.innerHeight*0.46))||300;
  show(head("Wheel of fate"+(WH.mode==="dares"?" · dares":WH.only?" · custom":""))+'<canvas id="g2wheel" width="'+px+'" height="'+px+'"></canvas><div class="big" id="g2wres" style="font-size:2.4vw;min-height:1.3em">'+esc(WH.result)+'</div><div class="sub" id="g2wsub">'+esc(wheelSub())+'</div>'+
    hint("OK spins · ◀ ▶ names or dares")); wheelDraw(WH.ang); }
function wheelSpin(reason, chat){ if(PG.on!=="wheel") pgStart("wheel"); if(WH.spinning){ say(chat,"It is already spinning."); return; } WH.items=wheelItems(); wheelDraw(WH.ang);
  if(WH.items.length<2){ say(chat,"The wheel needs at least two names. Text:  wheel: Ana, Luca, Mei"); var s0=$("g2wsub"); if(s0) s0.textContent=wheelSub(); return; }
  var n=WH.items.length, seg=2*Math.PI/n, i=Math.floor(Math.random()*n), a0=WH.ang%(2*Math.PI), a1=-Math.PI/2-(i+0.5)*seg+(Math.random()-0.5)*seg*0.7; while(a1<a0+5*2*Math.PI) a1+=2*Math.PI;
  var t0=Date.now(), ms=WH.ms, run=G2.run; WH.spinning=true; WH.result=""; WH.reason=reason||""; var res=$("g2wres"), sub=$("g2wsub"); if(res){ res.textContent=""; res.className="big"; } if(sub) sub.textContent=wheelSub();
  function frame(){ if(run!==G2.run||!WH.spinning) return; var t=Math.min(1,(Date.now()-t0)/ms), e=1-Math.pow(1-t,4); WH.ang=a0+(a1-a0)*e; wheelDraw(WH.ang); if(t<1&&W.requestAnimationFrame) W.requestAnimationFrame(frame); }
  frame();
  later(function(){ WH.spinning=false; WH.ang=a1; wheelDraw(a1); WH.result=String(WH.items[i]); var r2=$("g2wres"), s2=$("g2wsub"); if(r2){ r2.textContent=WH.result; r2.className="big g2land"; } if(s2) s2.textContent=wheelSub();
    pop("🎯 "+WH.result+(WH.reason?" · "+WH.reason:"")); sceneFlash(); say(chat,"The wheel says: "+WH.result+(WH.reason?" ("+WH.reason+")":"")+"."); }, ms+40); }
function wheelKey(d,k){ if(WH.spinning) return; if(d==="left"||d==="right"){ WH.mode=WH.mode==="dares"?"names":"dares"; WH.result=""; WH.reason=""; wheelPaint(); } else if(k==="Enter") wheelSpin("",null); }
G2.games.wheel={n:"Wheel of fate", start:function(){ WH.result=""; WH.reason=""; WH.spinning=false; wheelPaint(); }, key:wheelKey, off:function(){ WH.spinning=false; },
  status:function(){ return "The wheel of fate is on the TV: text  spin  (or  spin who does the dishes)."; }};
function wheelCmd(raw, n, chat){ var m;
  if((m=/^\s*wheel\s+only\s*[:\-]?\s*(.+)$/i.exec(raw))||(m=/^\s*wheel\s*[:\-]\s*(.+)$/i.exec(raw))){ var only=/^\s*wheel\s+only/i.test(raw), l=m[1].split(/\s*(?:,|;|\n| and | y )\s*/).map(function(x){ return x.trim().replace(/[.!]+$/,"").slice(0,24); }).filter(function(x,i,a){ return x&&a.indexOf(x)===i; }).slice(0,24);
    if(!l.length) return false; WH.mode="names"; if(only){ WH.only=l; } else { WH.only=null; WH.manual=l; } WH.result=""; if(PG.on==="wheel") wheelPaint(); else pgStart("wheel");
    say(chat,"Wheel: "+wheelItems().join(", ")+". Text  spin."); return true; }
  if(/^wheel (of )?dares?$|^dares? wheel$/.test(n)){ WH.mode="dares"; WH.result=""; if(PG.on==="wheel") wheelPaint(); else pgStart("wheel"); say(chat,"The wheel now holds "+DARES.length+" dares. Text  spin."); return true; }
  if(/^wheel (names|players|people|reset|everyone)$/.test(n)){ WH.mode="names"; WH.only=null; if(n==="wheel reset") WH.manual=[]; WH.result=""; if(PG.on==="wheel") wheelPaint(); else pgStart("wheel"); say(chat,"Wheel: "+(wheelItems().join(", ")||"nobody yet")+"."); return true; }
  if(/^(the |open the |show the )?wheel( of fate)?$/.test(n)){ if(PG.on!=="wheel") pgStart("wheel"); say(chat,"The wheel is on the TV. Text  spin, or  spin who picks the next song."); return true; }
  if((m=/^spin(?: the wheel| it| again)?(?:\s+(?:for|to see|to decide|to pick)\b)?\s*(.*)$/.exec(n)) && n.split(" ").length<=12){ var why=m[1].replace(/^(the wheel|please)\s*/,"").trim(); wheelSpin(why?why.charAt(0).toUpperCase()+why.slice(1):"", chat); return true; }
  return false; }

/* ---------- 3: the random sentence machine ---------- */
var SM={on:true, every:120, c:0, deck:[], shown:0};
G2.sentences=SM;
function smIdle(){ try{ return PARTY.on && (!W.HOME||HOME.front) && !(W.MPX&&MPX.on) && !(W.MP&&MP.full) && !PG.on && !SNAKE.on && !GAME.on && !G2.menu.on; }catch(e){ return false; } }
function smNext(){ var b=G2.buf.sentences=G2.buf.sentences||[]; if(b.length<4) refill("sentences"); b=G2.buf.sentences; var themed=!!styleText("sentences");
  if(b.length && (themed||Math.random()<0.5)) return b.shift(); if(!SM.deck.length) SM.deck=mix(SENT); return SM.deck.pop(); }
function smFire(){ SM.c=0; SM.shown++; pop(smNext()); }
setInterval(function(){ if(!SM.on||!smIdle()){ return; } SM.c++; if(SM.c>=SM.every) smFire(); }, 1000);
function smCmd(n, chat){ var m;
  if((m=/^(?:sentences?|lines|the sentence machine|sentence machine|random sentences?)\s+every\s+(\d{1,3})\s*(s|sec|secs|seconds?|m|min|mins|minutes?)?$/.exec(n))){ var s=(+m[1])*(m[2]&&/^m/.test(m[2])?60:1); SM.every=Math.max(10,Math.min(900,s)); SM.on=true; SM.c=0; menuPaint();
    say(chat,"Sentences every "+SM.every+" seconds, between games."); return true; }
  if((m=/^(?:turn |switch )?(?:the )?(?:sentences?|sentence machine|random sentences?)\s+(on|off|start|stop)$/.exec(n))||(m=/^(?:turn |switch )(on|off) (?:the )?(?:sentences?|sentence machine|random sentences?)$/.exec(n))||(m=/^(stop|start|no more) (?:the )?(?:sentences?|sentence machine|random sentences?)$/.exec(n))){
    SM.on=/^(on|start)$/.test(m[1]); SM.c=0; menuPaint(); say(chat,SM.on?"Sentences on: one every "+SM.every+" seconds, between games.":"Sentences off."); return true; }
  if((m=/^(?:please )?(?:make |can you make )?(?:the )?(?:random )?sentences?\s+(?:be |all )?(?:about|on|themed?(?: on| about)?)\s+(.+?)(?: please)?$/.exec(n))){ steerApply("sentences", {tag:"focus", txt:"every line is about: "+m[1], label:"about "+m[1]}, chat); SM.on=true; menuPaint(); return true; }
  if(/^(?:sentences?|sentence machine) (normal|reset|any theme|no theme|back to normal)$/.test(n)){ steerApply("sentences", {reset:1}, chat); return true; }
  if(/^(a |another |one more |give us a |throw (us )?a |next )?(sentence|line)( please)?$/.test(n)){ if(!PARTY.on) return false; smFire(); say(chat,"On screen."); return true; }
  return false; }

/* ---------- 5: light scenes (colours are driven from here, so the LED strip can follow them) ---------- */
var SCENES={
 sunset:{acc:[255,214,102], pal:[[255,94,58],[255,149,0],[255,45,85],[156,39,176],[255,183,77]], step:4000, tr:4000, a:0.30},
 club:{acc:[255,255,255], pal:[[255,0,128],[0,229,255],[124,77,255],[118,255,3],[255,234,0]], step:500, tr:350, a:0.32},
 fireplace:{acc:[255,220,120], pal:[[255,98,0],[255,60,0],[230,81,0],[255,140,20],[210,60,0]], step:350, tr:300, a:0.28, flick:1},
 aurora:{acc:[190,255,230], pal:[[0,230,118],[29,233,182],[0,176,255],[124,77,255],[100,255,218]], step:5000, tr:5000, a:0.28},
 strobe:{acc:[255,255,255], pal:[[255,255,255],[12,12,20]], step:250, tr:120, a:0.26, seq:1},   /* on 250 ms, off 250 ms: 2 flashes a second, under the 3 Hz limit */
 ocean:{acc:[128,222,234], pal:[[0,119,190],[0,150,199],[0,96,160],[72,202,228],[2,62,138]], step:3500, tr:3500, a:0.30}};
var SC={name:"", t:0, i:0, cur:[0,0,0], sent:null, lastN:0, pend:0, lastFlash:0, flashing:false, sum:0, w:0};
var MINSTEP=250;   /* no colour step, and no notification to the LED driver, faster than 4 a second */
G2.scenes=SCENES; G2.scene=SC;
function scFire(){ var c=SC.cur; if(SC.sent&&SC.sent[0]===c[0]&&SC.sent[1]===c[1]&&SC.sent[2]===c[2]) return; SC.sent=c.slice(); SC.lastN=Date.now(); if(typeof W.onSceneColor==="function"){ try{ W.onSceneColor(c[0],c[1],c[2]); }catch(e){} } }
function scNotify(c){ SC.cur=[c[0]|0,c[1]|0,c[2]|0]; var d=Date.now()-SC.lastN; if(d>=MINSTEP) return scFire(); if(!SC.pend) SC.pend=setTimeout(function(){ SC.pend=0; scFire(); }, MINSTEP-d); }
function scSet(c, a, tr){ var e=$("g2scene"); if(!e) return; e.style.transitionDuration=(tr/1000)+"s"; e.style.backgroundColor="rgba("+c[0]+","+c[1]+","+c[2]+","+(a*0.5).toFixed(3)+")";
  e.style.boxShadow="inset 0 0 22vw 4vw rgba("+c[0]+","+c[1]+","+c[2]+","+Math.min(1,a*2.4).toFixed(3)+")"; scNotify(c); }
function scStep(){ var s=SCENES[SC.name]; if(!s||SC.flashing) return; var c, a=s.a;
  if(s.seq){ SC.i=(SC.i+1)%s.pal.length; c=s.pal[SC.i]; if(SC.i) a=0.04; } else { var j; do { j=Math.floor(Math.random()*s.pal.length); } while(s.pal.length>1&&j===SC.i); SC.i=j; c=s.pal[j]; }
  if(s.flick){ var f=0.75+Math.random()*0.25; c=[Math.round(c[0]*f),Math.round(c[1]*f),Math.round(c[2]*f)]; a=a*(0.8+Math.random()*0.2); }
  scSet(c, a, s.tr); }
function sceneStart(name){ var s=SCENES[name]; if(!s) return false; sceneStop(true); if(G2._lights) G2._lights("off"); try{ B.front&&B.front(); }catch(e){}
  SC.name=name; SC.i=0; SC.flashing=false; var e=$("g2scene"); e.style.display="block"; try{ if(typeof LIGHT!=="undefined") LIGHT=name; }catch(e2){}
  scStep(); SC.t=setInterval(scStep, Math.max(MINSTEP, s.step)); SC.sum=scSum(); SC.w=setInterval(function(){ var x=scSum(); if(x>SC.sum) sceneFlash(); SC.sum=x; }, 700); repaintHub(); menuPaint(); return true; }
function sceneStop(quiet){ if(!SC.name) return; clearInterval(SC.t); clearInterval(SC.w); SC.name=""; SC.flashing=false; var e=$("g2scene"); if(e) e.style.display="none"; scNotify([0,0,0]);
  try{ if(typeof LIGHT!=="undefined" && SCENES[LIGHT]) LIGHT="off"; }catch(e2){} if(!quiet){ repaintHub(); menuPaint(); } }
function scSum(){ var t=0, k; try{ for(k in PG.score) if(own(PG.score,k)) t+=PG.score[k]; for(k in GAME.score) if(own(GAME.score,k)) t+=GAME.score[k]; }catch(e){} return t; }
/* a short flash of the scene's accent: at most one every 800 ms, so events can never add up to fast flashing */
function sceneFlash(){ var s=SCENES[SC.name]; if(!s) return; var now=Date.now(); if(now-SC.lastFlash<800) return; SC.lastFlash=now; SC.flashing=true; scSet(s.acc, Math.min(0.42, s.a+0.12), 150);
  setTimeout(function(){ if(!SC.name) return; SC.flashing=false; scStep(); }, 400); }
W.sceneColor=function(){ return SC.cur.slice(); };
G2._lights=null;
wrap("lights", function(prev){ G2._lights=prev; return function(mode){ if(SC.name) sceneStop(true); var r=prev(mode); menuPaint(); return r; }; });
wrap("mpPlay", function(prev){ return function(x){ var r=prev(x); sceneFlash(); return r; }; });
function sceneIn(n){ var m=/\b(sunset|club|fireplace|aurora|strobe|ocean)\b/.exec(n); return m?m[1]:""; }
function sceneCmd(n, chat){ var sc=sceneIn(n); if(!sc||n.split(" ").length>9) return false;
  if(!(/\b(lights?|scene|light show|luces|mode|ambience|ambiance|mood)\b/.test(n)||n===sc)) return false; if(n===sc && activeGame()) return false; if(/\b(off|stop|no more)\b/.test(n)) return false;
  sceneStart(sc); say(chat,"Lights: "+sc+(sc==="strobe"?" (gentle)":"")+". Others: "+Object.keys(SCENES).filter(function(k){ return k!==sc; }).join(", ")+". Say  lights off  to stop."); return true; }

/* ---------- 4: steering a running game from the phone ---------- */
var LABEL={word:"Hangman",cards:"Cards",trivia:"Trivia",charades:"Charades",draw:"Draw and guess",best:"Best answer wins",tune:"Name that tune",likely:"Most likely to",never:"Never have I ever",bluff:"Bluff trivia",caption:"Caption contest",wheel:"Wheel of fate",sentences:"Sentences",snake:"Snake"};
var UNIT={word:"word",cards:"card",trivia:"question",charades:"secret",draw:"secret",best:"prompt",tune:"song",likely:"statement",never:"statement",bluff:"fact",sentences:"batch"};
var ALIAS=[["hangman","word"],["word game","word"],["cards","cards"],["trivia","trivia"],["quiz","trivia"],["charades","charades"],["draw and guess","draw"],["pictionary","draw"],["draw","draw"],["best answer wins","best"],["best answer","best"],
 ["name that tune","tune"],["tune","tune"],["most likely to","likely"],["most likely","likely"],["never have i ever","never"],["bluff trivia","bluff"],["bluff","bluff"]];
function steerIns(r){ var m;
  if(/^(?:please )?(?:spice it up|spice things up|(?:make it |make them |a bit |much |way )?(?:spicier|more spicy|spicy|hotter|cheekier|naughtier|bolder))(?: please)?$/.test(r)) return {tag:"heat", txt:"spicier and cheekier than before, still friendly and never explicit", label:"spicier"};
  if(/^(?:please )?(?:tamer|tame it down|tone it down|keep it clean|(?:make it |make them |a bit |much )?(?:tamer|cleaner|milder|softer|family friendly|calmer))(?: please)?$/.test(r)) return {tag:"heat", txt:"tamer and milder than before, safe for any company", label:"tamer"};
  if(/^(?:please )?(?:too easy|(?:make it |make them |a bit |much |way )?(?:harder|more difficult|tougher|more challenging))(?: please)?$/.test(r)) return {tag:"level", txt:"clearly harder than before", label:"harder"};
  if(/^(?:please )?(?:too hard|too difficult|(?:make it |make them |a bit |much |way )?(?:easier|simpler|less difficult))(?: please)?$/.test(r)) return {tag:"level", txt:"clearly easier than before", label:"easier"};
  if((m=/^(?:please )?(?:make it |make them |a bit |much )?(funnier|sillier|weirder|shorter|smarter|nerdier|more absurd)(?: please)?$/.exec(r))) return {tag:"tone", txt:m[1]+" than before", label:m[1]};
  if(/^(?:back to normal|normal|reset|default|reset (?:the )?style|no theme|any theme|anything)$/.test(r)) return {reset:1};
  if((m=/^(?:please )?(?:focus on|only|just|all about|about|make (?:it|them) (?:all )?about|themed? (?:on|about)?)\s+(.+?)(?: please)?$/.exec(r))){ var x=m[1].replace(/^(?:questions?|words?|cards?|songs?|prompts?|statements?|facts?|ones|things) (?:about|on|from|with) /,""); return {tag:"focus", txt:"only about: "+x, label:"only "+x}; }
  if((m=/^(more|less|fewer|no more|no)\s+(.+?)(?: please)?$/.exec(r)) && m[2].split(" ").length<=5) return {tag:"amt:"+m[2], txt:(m[1]==="no more"||m[1]==="no"?"nothing about ":m[1]+" ")+m[2], label:m[1]+" "+m[2]};
  return null; }
function steerParse(n, cur, strict){ var m, i, game=null, rest=n;
  if((m=/^(?:style|steer|steering)\s+(.+)$/.exec(n))){ if(!cur) return null; return {game:cur, ins:steerIns(m[1])||{tag:"free:"+m[1], txt:m[1], label:m[1]}}; }
  for(i=0;i<ALIAS.length;i++){ var a=ALIAS[i][0]; if(n.indexOf(a+" ")===0){ game=ALIAS[i][1]; rest=n.slice(a.length+1).replace(/^(?:words?|questions?|cards?|prompts?|songs?|statements?|facts?|secrets?)\s+(?=about|on|only|from|harder|easier|spicier|tamer)/,"").replace(/^(?:from|on)\s+/,"about "); break; } }
  if(game){ var ins=steerIns(rest); return ins?{game:game, ins:ins}:null; }
  if(!cur||!UNIT[cur]) return null;
  if(strict){ if(!/^(spice it up|spice things up|make (it|them) (spicier|harder|easier|tamer|funnier|sillier)|(tamer|harder|easier|spicier) please|tone it down|back to normal)$/.test(n)) return null; }
  var ins2=steerIns(n); return ins2?{game:cur, ins:ins2}:null; }
function steerApply(game, ins, chat){ var l=G2.style[game]=G2.style[game]||[], unit=UNIT[game]||"one";
  if(ins.reset){ G2.style[game]=[]; } else { l=l.filter(function(s){ return s.tag!==ins.tag; }); l.push(ins); G2.style[game]=l.slice(-4); }
  G2.sv[game]=(G2.sv[game]||0)+1; G2.fail[game]=0; regen(game);
  var note=llm()?"":" (No language model key on this TV, so the built-in deck stays as it is.)"; if(game==="tune") note="";
  say(chat, LABEL[game]+": "+(ins.reset?"back to normal":ins.label)+" from the next "+unit+"."+note); return true; }
function regen(game){ var v=G2.sv[game], st=styleText(game);
  function still(){ return G2.sv[game]===v; }
  try{
  if(game==="tune"){ var f=(G2.style.tune||[]).filter(function(s){ return s.tag==="focus"; })[0]; return tuneTheme(f?f.txt.replace(/^only about: /,""):"", null); }
  if(GEN[game]&&GEN[game].user){ G2.buf[game]=[]; G2.loading[game]=0; return refill(game); }
  if(!llm()) return;
  if(game==="cards" && W.CARDS && W.DECKS && DECKS[CARDS.k]){ var d=DECKS[CARDS.k];
    return gen("cards","You write cards for a friendly house party game among adult friends."+RULES+" Reply with ONLY a JSON array of 14 short strings.","Game: "+d[1]+". "+(d[0]==="truth"?"Mix: start each card with 'Truth:' or 'Dare:'. Dares are safe and doable in a living room.":"Start each card with the game's phrase."),
      function(a){ var ok=strs(a,8,200); if(ok.length>=3&&still()&&W.CARDS&&CARDS.deck) CARDS.deck[d[0]]=ok; }); }
  if(game==="trivia" && W.TRIV){
    return gen("trivia","You write pub-quiz questions for a house party of international friends. Unambiguous, one clearly correct answer. Reply with ONLY a JSON array of 10 objects: {\"q\":question,\"a\":[four short options],\"c\":index of the correct option 0-3}.","Write 10 fresh questions.",
      function(a){ if(!Array.isArray(a)||!still()||!Array.isArray(TRIV.qs)) return; var ok=a.filter(function(x){ return x&&typeof x.q==="string"&&Array.isArray(x.a)&&x.a.length===4&&x.c>=0&&x.c<4; }); if(ok.length>=3){ TRIV.qs=TRIV.qs.slice(0,Math.max(0,TRIV.i+1)).concat(ok); if(TRIV.phase==="ask"&&has("triviaPaint")) triviaPaint(); } }); }
  if(game==="word" && W.WORDS && W.GAME){
    return gen("word","You pick words for a hangman game at a house party. Reply with ONLY a JSON array of 12 objects: {\"hint\":a category clue of 1 to 3 words,\"word\":ONE English word of 5 to 11 letters, letters A to Z only, no spaces, no hyphens}.","Pick 12 fresh words.",
      function(a){ if(!Array.isArray(a)||!still()) return; var idx=[]; a.forEach(function(x){ var w=x&&String(x.word||"").toUpperCase(); if(x&&typeof x.hint==="string"&&x.hint.length<40&&/^[A-Z]{4,12}$/.test(w)){ idx.push(WORDS.length); WORDS.push([x.hint.toLowerCase(), w]); } });
        if(idx.length>=3){ GAME.order=idx.concat((GAME.order||[]).filter(function(i){ return idx.indexOf(i)<0; })); GAME.n=0; } }); }
  if((game==="charades"||game==="draw") && W.SEC){
    return gen(game,"You pick secrets for "+(game==="draw"?"a draw-and-guess game":"charades")+" at a house party: things, people, films or actions that can be "+(game==="draw"?"drawn":"acted out")+" and guessed in one or two tries. 1 to 4 words each, well known internationally. Reply with ONLY a JSON array of 14 short strings.","Pick 14 fresh secrets.",
      function(a){ var ok=strs(a,2,40); if(ok.length>=3&&still()&&W.SEC) SEC.order=ok.reverse(); }); }
  }catch(e){} }

/* ---------- status, help ---------- */
function statusLine(g){ g=g||activeGame(); if(!g) return "No game is on. Text  games  to see what we can play.";
  try{ if(G2.games[g]&&G2.games[g].status) return G2.games[g].status();
    if(g==="word") return "Hangman is on: text one letter, or the whole word. "+(8-GAME.wrong.length)+" misses left.";
    if(g==="cards") return "Cards are on the TV. The card now: "+(CARDS.cur||"look at the screen");
    if(g==="trivia") return TRIV.phase==="ask"?"Trivia is on, question "+(TRIV.i+1)+" of "+TRIV.qs.length+": text A, B, C or D.":"Trivia is on: the next question comes in a moment.";
    if(g==="charades"||g==="draw") return LABEL[g]+" is on: "+(SEC.actor&&SEC.actor!=="done"?SEC.actor+" is up, text your guess.":"text  me  and the secret lands on your phone.");
  }catch(e){} return (LABEL[g]||"A game")+" is on the TV."; }
G2.status=statusLine;
var GAMEHELP="On the TV tonight (text any of these):\n• best answer · bluff · most likely to · never have I ever\n• name that tune (add a theme: name that tune 90s)\n• caption contest (send photos first)\n• wheel · spin · wheel: Ana, Luca · wheel dares\n• sentences on / off / every 30 seconds · make the sentences about Italy\n• lights sunset, club, fireplace, aurora, strobe, ocean\nWhile a game runs: spice it up · make it harder · tamer please · only about films";
var PRE=/^(?:(?:can we |could we |lets |let us |we want to |i want to |please )*(?:play|start|open|switch to|put on|restart|new game(?: of)?|another game of)\s+)/;
function startCmd(n, free){ var m; if(n.split(" ").length>10) return null; var explicit=PRE.test(n)||/\b(restart|new game)\b/.test(n); if(free&&!explicit) return null;
  if((m=/\b(?:name that tune|guess the song|name the song|song quiz|music quiz)\b\s*(.*)$/.exec(n))) return {g:"tune", arg:m[1].replace(/^(?:with |about |from the |from |of |in |theme |themed |edition |but |only )+/,"").replace(/\s*(?:please|edition|again|restart|new game)$/,"").trim()};
  if(/\bbest answers?( wins?)?\b/.test(n)) return {g:"best"};
  if(/\bmost likely( to)?\b/.test(n)) return {g:"likely"};
  if(/\bnever have i ever\b/.test(n)) return {g:"never"};
  if(/\bbluff( trivia)?\b|\bfibbage\b/.test(n)) return {g:"bluff"};
  if(/\bcaption (contest|game|this|time)\b|^captions?$/.test(n)) return {g:"caption"};
  return null; }
function freeText(g){ try{ if(!g) return false; if(G2.games[g]) return !!(G2.games[g].free&&G2.games[g].free()); if(g==="charades"||g==="draw") return !!(SEC.actor&&SEC.actor!=="done"); }catch(e){} return false; }
var HELLO=/^(hey+|hi+|hello+|yo+|hola|hiya|heya|howdy|sup|whats up|wassup|buenas|ciao|good evening|hey hey)( there| everyone| everybody| all| guys| tv| casa lobo| party| people)?$/;
var SECREQ=/^(me|yo|i go|my turn|me toca|its my turn|my turn please|me please|pick me|i draw|i act|ill (draw|act|go|do it|play)( it| one| next)?|i will (draw|act|go)|i wanna (draw|act|go)|i want to (draw|act|go)|let me (draw|act|go)|can i (draw|act|go)|(give|send|text) me (a |the |my |another )?(secret|word|one)|(a |my |the )?secret( word)?( please)?|give me one)( please)?$/;

/* ---------- every message from the room comes through here first ---------- */
function g2Text(name, raw, chat, n, prev){ var g=activeGame(), mine=g&&G2.games[g], free=freeText(g), ctl=isOwner(name)||G2.guestControl, m, st, cmd;
  if(g && isOwner(name) && (/^(stop|end|quit|exit|close|kill)( the| this)? (game|round|wheel)$|^game (off|over)$/.test(n))){ pgOff(); say(chat,"Game over."); return true; }
  if(/^(scores?|scoreboard|the score|whos winning|who is winning)$/.test(n) && W.PG){ var ks=Object.keys(PG.score).sort(function(a,b){ return PG.score[b]-PG.score[a]; });
    say(chat, ks.length?"Scores: "+ks.map(function(k){ return k+" "+PG.score[k]; }).join(" · "):"No points yet."); return true; }
  if(ctl && wheelCmd(raw, n, chat)) return true;
  if(ctl && smCmd(n, chat)) return true;
  if(ctl && sceneCmd(n, chat)) return true;
  if(/^(games|game list|party games|what can we play|what games( are there| do you have)?|game menu)$/.test(n) && (W.PARTY&&PARTY.on || isOwner(name))){ say(chat,GAMEHELP); return true; }
  if(ctl && (st=steerParse(n, g, free)) && (UNIT[st.game])) return steerApply(st.game, st.ins, chat);
  if(free && (cmd=startCmd(n, false)) && cmd.g===g && !cmd.arg && n.split(" ").length<=5){ say(chat, statusLine(g)); return true; }   /* the running game's own name is never an answer */
  if(ctl && (cmd=startCmd(n, free))){
    if(g===cmd.g && !/\b(restart|new game|start over|another game)\b/.test(n)){
      if(cmd.g==="tune" && cmd.arg && cmd.arg!==T.theme) return steerApply("tune", {tag:"focus", txt:"only about: "+cmd.arg, label:cmd.arg}, chat);
      say(chat, statusLine(g)+" Say  restart  for a new game."); return true; }
    if(cmd.g==="tune" && cmd.arg) G2.style.tune=[{tag:"focus", txt:"only about: "+cmd.arg, label:cmd.arg}];
    G2.arg=cmd.g==="tune"?(cmd.arg||null):null; pgStart(cmd.g); G2.arg=null;
    say(chat, G2.games[cmd.g].n+" is on the TV."+(cmd.g==="tune"&&cmd.arg?" Theme: "+cmd.arg+".":"")+" Everyone plays from their phone: "+(has("partyLink")?partyLink():bot())); return true; }
  if(g && HELLO.test(n)){ say(chat, "Hi "+name+". "+statusLine(g)); return true; }
  if((g==="charades"||g==="draw") && SECREQ.test(n)){
    if(W.SEC){ if(SEC.actor && SEC.actor!=="done"){ if(SEC.actor===name){ say(chat,"Your secret again: "+String(SEC.word).toUpperCase()); return true; } say(chat, SEC.actor+" is up now. Guess instead; your turn comes next round."); return true; }
      if(SEC.actor==="done" && has("secretNew")) secretNew(); }
    return prev(name, "me", chat); }
  if(mine){ if(ctl && /^(next|skip|next round|new round|next one|next song|next question|skip this|skip it)$/.test(n) && mine.key){ mine.key(null,"Enter"); say(chat,"Moving on."); return true; }
    if(mine.text) return mine.text(name, raw, chat, n) ? true : undefined; }
  return undefined; }
wrap("partyText", function(prev){ return function(name, text, chat){ var raw=String(text==null?"":text), n=""; try{ n=nn(raw); }catch(e){}
  seen(name, chat); if(!n) return prev(name, text, chat);
  var r; try{ r=g2Text(name, raw, chat, n, prev); }catch(e){ r=undefined; if(W.console) console.error("games2", e); }
  if(r!==undefined) return r; return prev(name, text, chat); }; });

/* ---------- game plumbing: start, stop, keys, back ---------- */
wrap("pgStart", function(prev){ return function(g){ if(!G2.games[g]) return prev(g); var arg=G2.arg; menuClose(); prev(g);
  if(!W.PG) return; if(PG.on!==g){ if(has("pgOff")) pgOff(); if(W.PARTY&&!PARTY.on&&has("partyOn")) partyOn(); PG.on=g; }
  G2.games[g].start(arg==null?undefined:arg); repaintHub(); }; });
wrap("pgOff", function(prev){ return function(){ var g=W.PG&&PG.on; G2.run++; stopTimers(); if(g&&G2.games[g]&&G2.games[g].off){ try{ G2.games[g].off(); }catch(e){} } if(W.MP&&MP.secret) tuneSecret(false); return prev(); }; });
wrap("partyKey", function(prev){ return function(d, k){ if(G2.menu.on) return menuKey(d,k);
  var g=W.PG&&PG.on; if(g&&G2.games[g]&&!(W.SNAKE&&SNAKE.on)){ if(!d && k!=="Enter"){ pgOff(); return; } return G2.games[g].key(d,k); }
  return prev(d,k); }; });
wrap("partyOn", function(prev){ return function(){ var was=W.PARTY&&PARTY.on; var r=prev(); if(!was && W.PARTY&&PARTY.on){ G2.players={}; G2.photos=[]; SM.c=0; WH.manual=[]; WH.only=null; WH.mode="names"; } return r; }; });
wrap("partyOff", function(prev){ return function(){ menuClose(); sceneStop(true); return prev(); }; });
if(typeof W.onBack==="function"){ var _back=W.onBack; W.onBack=function(){ if(G2.menu.on){ menuClose(); return; } return _back(); }; }
wrap("photoShow", function(prev){ G2._photoShow=prev; return function(url, who){ try{ if(url&&typeof url==="object"){ who=url.who; url=url.url; } if(url && !G2.photos.some(function(p){ return p.url===url; })){ G2.photos.push({url:url, who:who||""}); if(G2.photos.length>40) G2.photos.shift(); } }catch(e){}
  var r=prev.apply(this, arguments); try{ if(W.PG&&PG.on==="caption"&&R.phase==="wait") cvStart("caption"); }catch(e){} return r; }; });
wrap("doAction", function(prev){ return function(u, chat, name, text){ try{ var a=u&&u.a, n=nn(text||"");
    if(a==="game" && u.x && u.x!=="off"){ var cur=activeGame(), ended=(cur==="trivia"&&W.TRIV&&TRIV.phase==="end");
      if(cur===u.x && !ended && !/\b(restart|new game|start over|another game|again)\b/.test(n)) return tgSay(chat, statusLine(cur)+" Say  restart  for a new game."); }
    if(a==="lights" && u.x!=="off"){ var sc=sceneIn(n); if(sc){ sceneStart(sc); return tgSay(chat,"Lights: "+sc+"."); } }
  }catch(e){} return prev(u, chat, name, text); }; });

/* ---------- the on-screen menu: one "More games" tile in the party menu opens this panel ---------- */
var MENU=[];
function mGame(k, ic, tip){ MENU.push({ic:ic, n:G2.games[k].n, tip:tip, sel:function(){ return W.PG&&PG.on===k; }, act:function(){ menuClose(); pgStart(k); }}); }
mGame("best","✍","text: best answer"); mGame("tune","♫","text: name that tune 90s"); mGame("likely","☝","text: most likely to"); mGame("never","✋","text: never have I ever");
mGame("bluff","🃏","text: bluff"); mGame("caption","📷","text: caption contest"); mGame("wheel","🎡","text: spin");
MENU.push({ic:"💬", n:function(){ return "Sentences · "+(SM.on?"on":"off"); }, tip:"text: sentences off", sel:function(){ return SM.on; }, act:function(){ SM.on=!SM.on; SM.c=0; }});
MENU.push({ic:"⏱", n:function(){ return "Every "+SM.every+" s"; }, tip:"text: sentences every 20 seconds", act:function(){ var o=[20,45,120,300], i=o.indexOf(SM.every); SM.every=o[(i+1)%o.length]; SM.c=0; }});
Object.keys(SCENES).forEach(function(k){ MENU.push({ic:"✦", n:"Lights · "+k+(k==="strobe"?" (gentle)":""), tip:"text: lights "+k, sel:function(){ return SC.name===k; }, act:function(){ if(SC.name===k) lights("off"); else sceneStart(k); }}); });
MENU.push({ic:"○", n:"Lights off", tip:"text: lights off", act:function(){ if(has("lights")) lights("off"); }});
G2.menu.items=MENU;
function menuPaint(){ var m=$("g2menu"); if(!m) return; if(!G2.menu.on){ m.style.display="none"; return; } var v=function(x){ return typeof x==="function"?x():x; };
  m.innerHTML='<div class="gt">More games · wheel · sentences · lights</div><div class="grid">'+MENU.map(function(t,i){ return '<div class="'+(i===G2.menu.i?"f ":"")+(t.sel&&t.sel()?"sel":"")+'"><b>'+t.ic+'</b>'+esc(v(t.n))+'<small>'+esc(t.tip)+'</small></div>'; }).join("")+
    '</div><div class="hint">Arrows move · OK chooses · Back closes · everything here also works by text to '+esc(bot())+'</div>'; m.style.display="block"; }
function menuOpen(){ if(W.PG&&PG.on&&has("pgOff")) pgOff(); G2.menu.on=true; menuPaint(); repaintHub(); }
function menuClose(){ if(!G2.menu.on) return; G2.menu.on=false; menuPaint(); repaintHub(); }
function menuKey(d, k){ var i=G2.menu.i, n=MENU.length, c=4;
  if(d==="left") i=(i+n-1)%n; else if(d==="right") i=(i+1)%n; else if(d==="up") i=i-c>=0?i-c:i; else if(d==="down") i=i+c<n?i+c:i;
  else if(k==="Enter"){ MENU[i].act(); if(G2.menu.on) menuPaint(); return; } else { menuClose(); return; }
  G2.menu.i=i; menuPaint(); }
G2.menuOpen=menuOpen; G2.menuClose=menuClose;
if(Array.isArray(W.HUB) && !HUB.some(function(t){ return t&&t.k==="more"; })){ var at=-1; HUB.forEach(function(t,i){ if(t&&t.k==="drink") at=i; });
  var tile={k:"more", ic:"✚", n:"More games", sel:function(){ return G2.menu.on; }, act:menuOpen}; if(at<0) HUB.push(tile); else HUB.splice(at,0,tile); repaintHub(); }

/* the Telegram reply keyboard for the current game and phase (player.js asks; every button is a text g2Text accepts) */
W.gameKeys=function(isOwner){ var g=W.PG&&PG.on, rows=null; if(!g||!G2.games[g]) return null;
  if(g==="best"||g==="bluff"||g==="caption"){ if(R.phase==="vote") rows=numRows(R.opts.length); else if(R.phase==="write"&&isOwner&&g!=="caption") rows=[["spice it up","tamer please"]]; else rows=[]; }
  else if(g==="likely"||g==="never"){ if(Q.phase==="ask") rows=g==="likely"?nameRows(Q.list):[["I have","Never"]]; else rows=[]; }
  else if(g==="tune") rows=[];
  else if(g==="wheel") rows=[["spin"],["wheel dares","wheel names"]];
  else return null;
  rows=rows.slice(0,3); if(rows.length<3 && g!=="wheel") rows.push(isOwner?["next","scores"]:["scores"]); return rows; };
/* handles for tests and for the LED driver */
G2.steer=steerApply; G2.sceneStart=sceneStart; G2.sceneStop=sceneStop; G2.sceneFlash=sceneFlash; G2.spin=wheelSpin; G2.tuneHit=tuneHit; G2.round=function(){ return {R:R, Q:Q, T:T}; }; G2.fire=smFire;
})();
