const KEY="mr-zealous-v1";let db=JSON.parse(localStorage.getItem(KEY)||'{"groups":[],"matches":[]}');let page="home";let currentMatch=null;let deferredInstall=null;
const save=()=>localStorage.setItem(KEY,JSON.stringify(db)); const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(s){let x=document.querySelector("#toast");x.textContent=s;x.style.display="block";setTimeout(()=>x.style.display="none",1800)}
function nav(p){page=p;render()} document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>nav(b.dataset.page));
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;installBtn.hidden=false});installBtn.onclick=async()=>{if(deferredInstall){deferredInstall.prompt();deferredInstall=null}};
if("serviceWorker"in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});

function render(){document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("active",b.dataset.page===page));let a=document.querySelector("#app"); if(page==="home")home(a);if(page==="groups")groups(a);if(page==="stats")stats(a);if(page==="settings")settings(a);if(page==="match")match(a)}
function home(a){let m=db.matches.filter(x=>x.status==="completed").length; a.innerHTML=`<section class="page"><div class="card hero"><h1>🏏 Mr Zealous</h1><p class="muted">Complete offline cricket tournament manager.</p><div class="grid"><div class="stat"><strong>${db.groups.length}</strong>Groups</div><div class="stat"><strong>${db.groups.reduce((n,g)=>n+g.teams.length,0)}</strong>Teams</div><div class="stat"><strong>${m}</strong>Completed</div></div></div><div class="card"><h2>Quick Start</h2><button class="primary" onclick="newGroup()">＋ Create Group</button><button class="ghost" onclick="nav('groups')">Manage Groups</button></div><div class="card"><h3>Rules</h3><p>3 overs / 18 balls per innings • Wicket = −5 runs • Wickets do not end innings • Target chase continues until all 18 balls are complete.</p></div></section>`}
function groups(a){a.innerHTML=`<section class="page"><div class="row between"><h1>Groups</h1><button class="primary" onclick="newGroup()">＋ Group</button></div>${db.groups.length?db.groups.map(g=>`<div class="card"><div class="row between"><h2>${esc(g.name)}</h2><button class="danger" onclick="delGroup('${g.id}')">Delete</button></div>${g.teams.map(t=>`<div class="team"><div><b>${esc(t.name)}</b><div class="muted">${esc(t.batsmen.join(" • "))} | Bowlers: ${esc(t.bowlers.join(" • "))}</div></div><button onclick="renameTeam('${g.id}','${t.id}')">Rename</button></div>`).join("")}<div class="row"><button onclick="addTeam('${g.id}')">＋ Team</button><button class="primary" onclick="setupMatch('${g.id}')">🏏 New Match</button></div></div>`).join(""):`<div class="card empty">No groups yet. Create your first tournament group.</div>`}</section>`}
function newGroup(){let n=prompt("Group name?","eg A");if(!n)return;db.groups.push({id:id(),name:n,teams:[]});save();render()}
function addTeam(gid){let n=prompt("Team name?");if(!n)return;let b1=prompt("Batsman 1 name?","batsman 1"),b2=prompt("Batsman 2 name?","batsman 2"),w1=prompt("Bowler 1 name?","Bowler 1"),w2=prompt("Bowler 2 name?","Bowler 2");let g=db.groups.find(x=>x.id===gid);g.teams.push({id:id(),name:n,batsmen:[b1||"Batsman 1",b2||"Batsman 2"],bowlers:[w1||"Bowler 1",w2||"Bowler 2"]});save();render()}
function renameTeam(gid,tid){let t=db.groups.find(g=>g.id===gid).teams.find(t=>t.id===tid);let n=prompt("New team name",t.name);if(n){t.name=n;save();render()}}
function delGroup(gid){if(!confirm("Delete this group and its teams?"))return;db.groups=db.groups.filter(g=>g.id!==gid);save();render()}
function setupMatch(gid){let g=db.groups.find(x=>x.id===gid);if(g.teams.length<2)return alert("Add at least 2 teams first.");let html=`<section class="page"><div class="card"><h1>New Match</h1><label>Team 1<select id="t1">${g.teams.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join("")}</select></label><label>Team 2<select id="t2">${g.teams.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join("")}</select></label><button class="primary" onclick="startMatch('${gid}')">Start Match</button></div></section>`;document.querySelector("#app").innerHTML=html}
function startMatch(gid){
  let a=t1.value,b=t2.value;
  if(a===b)return alert("Choose two different teams.");
  let g=db.groups.find(x=>x.id===gid),x=g.teams.find(t=>t.id===a),y=g.teams.find(t=>t.id===b);
  currentMatch={id:id(),groupId:gid,teams:[x,y],innings:[newInnings(x),newInnings(y)],current:0,status:"live",history:[]};
  db.matches.push(currentMatch);
  save();
  chooseBowler(true);
  page="match";
  render();
}
function newInnings(t){
  return {
    teamId:t.id,runs:0,wickets:0,balls:0,
    batters:t.batsmen.map(n=>({name:n,runs:0,balls:0})),
    bowlers:t.bowlers.map(n=>({name:n,balls:0,wickets:0})),
    events:[],overBowlers:[],currentBowler:null
  }
}
function chooseBowler(first=false){
  let m=currentMatch;if(!m)return;
  let inn=m.innings[m.current], team=m.teams[1-m.current];
  let names=team.bowlers.map(x=>x).filter(Boolean);
  let over=Math.floor(inn.balls/6)+1;
  let defaultName=names[0]||"Bowler 1";
  let msg=`Innings ${m.current+1} — Over ${over}/3\nBowler name enter karein:`;
  let name=prompt(msg,inn.currentBowler||defaultName);
  if(name===null){
    if(!inn.currentBowler) name=defaultName; else return false;
  }
  name=name.trim()||defaultName;
  if(!inn.bowlers.some(x=>x.name===name))inn.bowlers.push({name,balls:0,wickets:0});
  inn.currentBowler=name;
  inn.overBowlers[Math.floor(inn.balls/6)]=name;
  save();
  return true;
}
function match(a){
  let m=currentMatch;
  if(!m){nav("groups");return}
  let inn=m.innings[m.current],other=m.innings[1-m.current],target=m.current===1?other.runs+1:null;
  let runs=inn.runs,w=inn.wickets,b=inn.balls,rem=18-b,over=Math.floor(b/6)+1,ballInOver=(b%6)+1;
  let bowler=inn.currentBowler||"Not selected";
  a.innerHTML=`<section class="page">
  <div class="card">
    <div class="row between"><div><h2>${esc(m.teams[m.current].name)} Batting</h2><span class="pill">Innings ${m.current+1}</span></div><button onclick="undo()">↩ Undo</button></div>
    <div class="score">${runs}/${w}</div>
    <div>${m.current===1?`🎯 Target <b>${target}</b> • Remaining <b>${rem}</b> balls`:`⏱️ ${rem} balls remaining`}</div>
    <div class="notice">🏏 Over ${over}/3 • Ball ${ballInOver}/6 • Bowler: <b>${esc(bowler)}</b></div>
    <div class="card"><h3>Score this ball</h3><div class="row">${[0,1,2,3,4,6].map(n=>`<button onclick="ball(${n})">${n}</button>`).join("")}<button class="danger" onclick="ball(-5)">Wicket −5</button></div></div>
    <div class="muted">Exactly 18 balls per innings. Target reached hone ke baad bhi innings 18 balls tak complete hogi.</div>
  </div>
  <div class="card"><h3>Batting</h3><table><tr><th>Batsman</th><th>Runs</th><th>Balls</th></tr>${inn.batters.map(x=>`<tr><td>${esc(x.name)}</td><td>${x.runs}</td><td>${x.balls}</td></tr>`).join("")}</table></div>
  <div class="card"><h3>Bowling</h3><table><tr><th>Bowler</th><th>Balls</th><th>Wkts</th></tr>${inn.bowlers.map(x=>`<tr><td>${esc(x.name)}</td><td>${x.balls}</td><td>${x.wickets}</td></tr>`).join("")}</table></div>
  <div class="actionbar row"><button class="primary" onclick="nextInnings()">Complete Innings</button><button onclick="finishMatch()">Finish Match</button><button class="ghost" onclick="shareMatch()">📤 Share</button></div>
  </section>`
}
function snapshot(m){return JSON.parse(JSON.stringify(m))}
function ball(v){
  let m=currentMatch,inn=m.innings[m.current];
  if(!m||!inn||inn.balls>=18)return;
  if(!inn.currentBowler && !chooseBowler())return;
  m.history.push(snapshot(m));
  let bowler=inn.bowlers.find(x=>x.name===inn.currentBowler);
  if(!bowler){bowler={name:inn.currentBowler,balls:0,wickets:0};inn.bowlers.push(bowler)}
  inn.balls++;
  inn.events.push({runs:v,bowler:inn.currentBowler});
  let batter=inn.batters[0];
  batter.balls++;
  if(v>=0){inn.runs+=v;batter.runs+=v}
  else{inn.runs-=5;inn.wickets++;bowler.wickets++}
  bowler.balls++;
  save();

  if(inn.balls===18){
    if(m.current===0){
      m.current=1;
      save();
      chooseBowler(true);
      render();
      toast("1st innings complete — 2nd innings started");
    }else{
      finishMatch();
    }
    return;
  }

  if(inn.balls%6===0){
    save();
    if(!chooseBowler(true))return;
  }
  save();
  render();
}
function undo(){
  let m=currentMatch,s=m.history.pop();
  if(!s)return toast("Nothing to undo");
  let i=m.id;
  currentMatch=s;
  let ix=db.matches.findIndex(x=>x.id===i);
  db.matches[ix]=s;
  save();
  render();
}
function nextInnings(){
  let m=currentMatch,inn=m.innings[m.current];
  if(inn.balls<18)return toast(`Innings abhi complete nahi hui — ${18-inn.balls} balls remaining`);
  if(m.current===0){
    m.current=1;
    chooseBowler(true);
    save();
    render();
  }else finishMatch();
}
function finishMatch(){
  let m=currentMatch;
  if(m.innings.some(i=>i.balls<18))if(!confirm("Some balls are remaining. Finish anyway?"))return;
  m.status="completed";m.completedAt=Date.now();save();
  alert("Match saved. Tournament stats updated.");nav("stats");
}
function shareMatch(){
  let m=currentMatch,txt=`🏏 Mr Zealous Match\n${m.teams[0].name}: ${m.innings[0].runs}/${m.innings[0].wickets}\n${m.teams[1].name}: ${m.innings[1].runs}/${m.innings[1].wickets}`;
  if(navigator.share)navigator.share({title:"Mr Zealous",text:txt});else navigator.clipboard?.writeText(txt).then(()=>toast("Summary copied"))
}

function calcStats(){let team={},bat={},bowl={};db.groups.forEach(g=>g.teams.forEach(t=>team[t.id]={name:t.name,wins:0,losses:0,played:0,forRuns:0,againstRuns:0,forBalls:0,againstBalls:0,points:0}));db.matches.filter(m=>m.status==="completed").forEach(m=>{let a=m.innings[0],b=m.innings[1],A=team[a.teamId],B=team[b.teamId];if(!A||!B)return;A.played++;B.played++;A.forRuns+=a.runs;A.againstRuns+=b.runs;B.forRuns+=b.runs;B.againstRuns+=a.runs;A.forBalls+=a.balls;B.forBalls+=b.balls;A.againstBalls+=b.balls;B.againstBalls+=a.balls;let win=a.runs>b.runs?a.teamId:b.runs>a.runs?b.teamId:null;if(win){team[win].wins++;team[win].points+=2;team[win===a.teamId?b.teamId:a.teamId].losses++}else{A.points++;B.points++}m.innings.forEach(i=>{i.batters.forEach(x=>{bat[x.name]=(bat[x.name]||0)+x.runs});i.bowlers.forEach(x=>{bowl[x.name]=(bowl[x.name]||0)+x.wickets})})});return{team:Object.values(team).map(x=>({...x,nrr:x.forBalls?x.forRuns/x.forBalls-x.againstRuns/(x.againstBalls||1):0})).sort((a,b)=>b.points-a.points||b.nrr-a.nrr),bat:Object.entries(bat).sort((a,b)=>b[1]-a[1]),bowl:Object.entries(bowl).sort((a,b)=>b[1]-a[1])}}
function stats(a){let s=calcStats();a.innerHTML=`<section class="page"><h1>📊 Tournament Stats</h1><div class="card"><h2>Points Table</h2>${s.team.length?`<table><tr><th>#</th><th>Team</th><th>P</th><th>W</th><th>L</th><th>Pts</th><th>NRR</th></tr>${s.team.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.name)}</td><td>${x.played}</td><td>${x.wins}</td><td>${x.losses}</td><td><b>${x.points}</b></td><td>${x.nrr.toFixed(3)}</td></tr>`).join("")}</table>`:`<div class="empty">Complete matches to populate the table.</div>`}</div><div class="grid"><div class="card"><h2>🏏 Most Runs</h2>${s.bat.map((x,i)=>`<p>${i+1}. ${esc(x[0])} — <b>${x[1]}</b></p>`).join("")||"No data"}</div><div class="card"><h2>🎯 Most Wickets</h2>${s.bowl.map((x,i)=>`<p>${i+1}. ${esc(x[0])} — <b>${x[1]}</b></p>`).join("")||"No data"}</div></div><div class="card"><h2>Completed Matches</h2>${db.matches.filter(m=>m.status==="completed").map(m=>`<div class="team"><span>${esc(m.teams[0].name)} ${m.innings[0].runs} — ${m.innings[1].runs} ${esc(m.teams[1].name)}</span><button class="danger" onclick="delMatch('${m.id}')">Delete</button></div>`).join("")||"No completed matches"}</div></section>`}
function delMatch(mid){if(!confirm("Delete this match?"))return;db.matches=db.matches.filter(m=>m.id!==mid);save();render()}
function settings(a){a.innerHTML=`<section class="page"><div class="card"><h1>⚙️ Settings</h1><p>All tournament data is stored locally on this device and works offline.</p><button class="danger" onclick="clearAll()">Delete ALL tournament data</button></div><div class="card"><h3>PWA</h3><p class="muted">Deploy this folder to GitHub Pages or another HTTPS host. The manifest + service worker provide installation and offline caching.</p></div></section>`}
function clearAll(){if(confirm("This permanently deletes all local data. Continue?")){db={groups:[],matches:[]};save();render()}}
function restore(){if(currentMatch&&currentMatch.status==="live"){let x=db.matches.find(m=>m.id===currentMatch.id);if(x)currentMatch=x}} restore();render();
