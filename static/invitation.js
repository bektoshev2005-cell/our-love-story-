(() => {
"use strict";
const API_BASE_URL=""; // Frontend and API are served by the same Render web service.
const SONG_ID="aLTGgqrSoKk", $=id=>document.getElementById(id);
const ids=["pinScreen","welcomeScreen","envelopeScreen","letterScreen","questionScreen","reviewScreen","doneScreen"];
const bars=Array.from($("progress").querySelectorAll("span"));
const state={pin:"",index:0,answers:Array(10).fill(""),meetingDate:"",meetingTime:"",meetingPlace:"",
openedAt:new Date().toISOString(),unlockedAt:"",quizStartedAt:"",submittedAt:"",sessionToken:"",
pageStart:performance.now(),quizStart:null,multi:[]};
const questions=[
{title:"Uchrashsak bo‘ladimi?",hint:"Taklifimga qanday qaraysan?",type:"single",options:["Ha, bo‘ladi 💗","Avval biroz suhbatlashaylik"]},
{title:"Senga nimalar yoqadi?",hint:"Bir nechtasini tanlashing mumkin",type:"multi",options:["☕ Kofe","🎬 Kino","🌳 Sayr","🍽️ Restoran","📚 Kitoblar","🎧 Musiqa","🍦 Muzqaymoq","🎮 O‘yinlar"],custom:true},
{title:"Qachon uchrashamiz?",hint:"Senga qulay kun va vaqtni tanla",type:"dateTime"},
{title:"Qayerda uchrashamiz?",hint:"Joyni o‘zing yozishing mumkin",type:"place"},
{title:"Qanday muhitni yoqtirasan?",hint:"Uchrashuvimiz qanday kayfiyatda o‘tsin?",type:"single",options:["Sokin va shinam joy","Kechki shahar chiroqlari","Tabiat qo‘ynida","Quvnoq va gavjum joy"]},
{title:"Birga nimalar qilamiz?",hint:"Senga qaysi reja yoqadi?",type:"multi",options:["Bemalol suhbatlashamiz","Sayr qilamiz","Kino ko‘ramiz","Kofe ichamiz","Yangi joyni ko‘ramiz"],custom:true},
{title:"Nima buyurtma qilamiz?",hint:"Yoqtirganingni tanla",type:"multi",options:["Latte","Cappuccino","Americano","Choy","Shirinlik","Muzqaymoq","O‘zing tanla"],custom:true},
{title:"Qaysi musiqa yoqadi?",hint:"Uchrashuvimizga mayin fon tanlaymiz",type:"single",options:["Mayin pianino","Sokin jazz","Akustik qo‘shiqlar","Musiqasiz, sokin muhit"]},
{title:"Uchrashuv qancha davom etsin?",hint:"O‘zingga qulayini tanla",type:"single",options:["30 daqiqa","1 soatcha","1–2 soat","Vaqtga qaramaymiz 😊"]},
{title:"Menga yana nima demoqchisan?",hint:"Xohlagan fikringni bemalol yozishing mumkin",type:"textarea"}
];
function show(id,step){ids.forEach(x=>{$(x).classList.toggle("active",x===id);$(x).classList.toggle("hidden",x!==id);});bars.forEach((b,i)=>b.classList.toggle("complete",i<(step||0)));window.scrollTo({top:0,behavior:"smooth"});}
function updatePin(){ $("pinDots").querySelectorAll("span").forEach((d,i)=>d.classList.toggle("filled",i<state.pin.length));}
function resetPin(){state.pin="";updatePin();}
let pinRequestActive=false;
async function unlock(){
 if(state.pin.length!==4||pinRequestActive)return;
 pinRequestActive=true;$("pinError").textContent="Kod tekshirilmoqda…";
 try{
  const response=await fetch(API_BASE_URL+"/api/unlock",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin:state.pin})});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.detail||"Kod tekshirilmadi.");
  state.sessionToken=result.session_token;state.unlockedAt=new Date().toISOString();
  $("pinError").textContent="";startMusic();warmApi();show("welcomeScreen",1);
 }catch(error){
  $("pinError").textContent=error.message;
  $("pinDots").classList.remove("shake");void $("pinDots").offsetWidth;$("pinDots").classList.add("shake");
  window.setTimeout(resetPin,600);
 }finally{pinRequestActive=false;}
}
$("keypad").addEventListener("click",e=>{const b=e.target.closest("[data-digit]");if(!b||state.pin.length>=4)return;state.pin+=b.dataset.digit;updatePin();unlock();});
$("deleteDigit").addEventListener("click",()=>{state.pin=state.pin.slice(0,-1);$("pinError").textContent="";updatePin();});
document.addEventListener("keydown",e=>{if(!$("pinScreen").classList.contains("active"))return;if(/^[0-9]$/.test(e.key)&&state.pin.length<4){state.pin+=e.key;updatePin();unlock();}else if(e.key==="Backspace"){state.pin=state.pin.slice(0,-1);updatePin();}});
let player=null,playerReady=false,musicRequested=false;
function createPlayer(){if(player||!window.YT||!window.YT.Player)return;player=new YT.Player("youtubePlayer",{width:"200",height:"200",videoId:SONG_ID,playerVars:{autoplay:0,controls:0,disablekb:1,fs:0,rel:0,playsinline:1,loop:1,playlist:SONG_ID,modestbranding:1,iv_load_policy:3},events:{onReady:e=>{playerReady=true;e.target.setVolume(12);if(musicRequested)startMusic();},onStateChange:e=>{if(window.YT&&e.data===YT.PlayerState.ENDED&&musicRequested)e.target.playVideo();},onAutoplayBlocked:()=> $("musicRetry").classList.remove("hidden"),onError:()=> $("musicRetry").classList.remove("hidden")}});}
function startMusic(){musicRequested=true;if(!playerReady||!player){createPlayer();return;}try{player.setVolume(12);player.playVideo();$("musicRetry").classList.add("hidden");}catch(_){$("musicRetry").classList.remove("hidden");}}
window.onYouTubeIframeAPIReady=createPlayer;createPlayer();$("musicRetry").addEventListener("click",startMusic);
async function warmApi(){try{await fetch(API_BASE_URL+"/api/health",{cache:"no-store"});}catch(_){}}
warmApi();
$("welcomeNext").addEventListener("click",()=>{startMusic();show("envelopeScreen",2);});
$("openEnvelope").addEventListener("click",()=>{$("openEnvelope").classList.add("opened");warmApi();window.setTimeout(()=>show("letterScreen",3),850);});
$("letterNext").addEventListener("click",()=>{state.quizStartedAt=new Date().toISOString();state.quizStart=performance.now();state.index=0;renderQuestion();});

function renderQuestion(){
 const q=questions[state.index],box=$("questionContent");$("questionNumber").textContent=(state.index+1)+" - SAVOL";$("questionTitle").textContent=q.title;$("questionHint").textContent=q.hint;$("questionError").textContent="";box.replaceChildren();
 const savedMulti=q.type==="multi"?(state.answers[state.index]||""):"";state.multi=savedMulti.split(" | Qo‘shimcha: ")[0].split(", ").filter(Boolean);
 if(q.type==="single"||q.type==="multi"){
  const grid=document.createElement("div");grid.className=q.type==="multi"?"choice-grid":"choice-list";
  q.options.forEach(opt=>{const b=document.createElement("button");b.type="button";b.className="choice-button";b.textContent=opt;
   if(q.type==="multi"&&state.multi.includes(opt))b.classList.add("selected");if(q.type==="single"&&state.answers[state.index]===opt)b.classList.add("selected");
   b.addEventListener("click",()=>{if(q.type==="multi"){state.multi.includes(opt)?state.multi=state.multi.filter(x=>x!==opt):state.multi.push(opt);b.classList.toggle("selected",state.multi.includes(opt));const extra=$("customAnswer")?$("customAnswer").value.trim():"";state.answers[state.index]=state.multi.join(", ")+(extra?" | Qo‘shimcha: "+extra:"");}else{state.answers[state.index]=opt;grid.querySelectorAll("button").forEach(x=>x.classList.toggle("selected",x===b));}$("questionError").textContent="";});
   grid.append(b);});box.append(grid);
  if(q.custom){const custom=document.createElement("input");custom.className="answer-input";custom.id="customAnswer";custom.maxLength=160;custom.placeholder="Yoki o‘zing yoz...";custom.value=(state.answers[state.index].split(" | Qo‘shimcha: ")[1]||"");custom.addEventListener("input",()=>{state.answers[state.index]=state.multi.join(", ")+(custom.value.trim()?" | Qo‘shimcha: "+custom.value.trim():"");});box.append(custom);}
 }else if(q.type==="dateTime"){
  const group=document.createElement("div");group.className="field-stack";
  const d=document.createElement("label");d.className="field-label";d.textContent="Sana";const di=document.createElement("input");di.type="date";di.className="answer-input";di.id="meetingDate";di.value=state.meetingDate;di.addEventListener("change",()=>state.meetingDate=di.value);d.append(di);
  const t=document.createElement("label");t.className="field-label";t.textContent="Vaqt";const ti=document.createElement("input");ti.type="time";ti.className="answer-input";ti.id="meetingTime";ti.value=state.meetingTime;ti.addEventListener("change",()=>state.meetingTime=ti.value);t.append(ti);group.append(d,t);box.append(group);
 }else if(q.type==="place"){
  const input=document.createElement("input");input.type="text";input.className="answer-input";input.id="meetingPlace";input.maxLength=180;input.placeholder="Masalan: Magic City, qahvaxona...";input.value=state.meetingPlace;input.addEventListener("input",()=>state.meetingPlace=input.value.trim());box.append(input);
 }else{
  const ta=document.createElement("textarea");ta.className="answer-input answer-textarea";ta.id="finalMessage";ta.rows=5;ta.maxLength=500;ta.placeholder="Bu yerga yozishing mumkin...";ta.value=state.answers[state.index]||"";ta.addEventListener("input",()=>state.answers[state.index]=ta.value.trim());box.append(ta);
 }
 $("previousQuestion").disabled=state.index===0;$("nextQuestion").textContent=state.index===9?"Javoblarni ko‘rish →":"Keyingisi →";show("questionScreen",3+state.index);
}
function validateQuestion(){
 const q=questions[state.index];
 if(q.type==="dateTime"){state.meetingDate=$("meetingDate").value;state.meetingTime=$("meetingTime").value;if(!state.meetingDate||!state.meetingTime)return "Sana va vaqtni tanla.";state.answers[state.index]=state.meetingDate+" • "+state.meetingTime;}
 if(q.type==="place"){state.meetingPlace=$("meetingPlace").value.trim();if(!state.meetingPlace)return "Uchrashuv joyini yoz.";state.answers[state.index]=state.meetingPlace;}
 if(q.type==="single"&&!state.answers[state.index])return "Iltimos, bir javobni tanla.";
 if(q.type==="multi"&&!state.answers[state.index])return "Kamida bitta variantni tanla.";
 return "";
}
$("nextQuestion").addEventListener("click",()=>{const error=validateQuestion();if(error){$("questionError").textContent=error;return;}if(state.index<9){state.index++;renderQuestion();}else{renderReview();show("reviewScreen",10);}});
$("previousQuestion").addEventListener("click",()=>{if(state.index>0){state.index--;renderQuestion();}});
function renderReview(){const box=$("reviewAnswers");box.replaceChildren();questions.forEach((q,i)=>{const row=document.createElement("div");row.className="review-row";const strong=document.createElement("strong");strong.textContent=(i+1)+". "+q.title;const p=document.createElement("p");p.textContent=state.answers[i]||"Javob kiritilmadi";row.append(strong,p);box.append(row);});}
$("editAnswers").addEventListener("click",()=>{state.index=0;renderQuestion();});

function deviceInfo(ua,hints){
 let type="Noma’lum qurilma";if(/iPad|Tablet/i.test(ua)||(/Android/i.test(ua)&&!/Mobile/i.test(ua)))type="Planshet";else if(/Android|iPhone|iPod|Mobile/i.test(ua))type="Telefon";else if(/Windows|Macintosh|Linux/i.test(ua))type="Kompyuter";
 let model=(hints.model||"").trim();if(!model&&/Android/i.test(ua)){const m=ua.match(/Android[^;)]*;\s*([^;)]+?)(?:\s+Build\/[^;)]+)?[;)]/i);if(m)model=m[1].trim();}
 if(!model&&/iPhone/i.test(ua))model="iPhone (aniq model berilmadi)";if(!model&&/iPad/i.test(ua))model="iPad (aniq model berilmadi)";if(!model)model="Brauzer modelni bermadi";return {type,model};
}
function browserName(ua){const checks=[["Edge",/Edg\/([\d.]+)/],["Opera",/OPR\/([\d.]+)/],["Samsung Internet",/SamsungBrowser\/([\d.]+)/],["Chrome",/Chrome\/([\d.]+)/],["Firefox",/Firefox\/([\d.]+)/],["Safari",/Version\/([\d.]+).*Safari/]];for(const [name,re] of checks){const m=ua.match(re);if(m)return name+" "+m[1];}return "Noma’lum";}
async function metadata(){
 const ua=navigator.userAgent||"";let hints={};try{if(navigator.userAgentData&&navigator.userAgentData.getHighEntropyValues)hints=await navigator.userAgentData.getHighEntropyValues(["model","platformVersion"]);}catch(_){}
 const device=deviceInfo(ua,hints),secs=Math.max(0,Math.round((performance.now()-state.pageStart)/1000)),quizSecs=state.quizStart===null?0:Math.max(0,Math.round((performance.now()-state.quizStart)/1000));
 state.submittedAt=new Date().toISOString();
 return {visit_started_at:state.openedAt,unlocked_at:state.unlockedAt,quiz_started_at:state.quizStartedAt,submitted_at:state.submittedAt,total_seconds:secs,quiz_seconds:quizSecs,device_type:device.type,device_model:device.model,platform:(hints.platform||navigator.platform||"Noma’lum")+(hints.platformVersion?" "+hints.platformVersion:""),browser:browserName(ua),screen:screen.width+"x"+screen.height+" (DPR "+(devicePixelRatio||1)+")",timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"Noma’lum",user_agent:ua.slice(0,280)};
}
function showDone(){const box=$("thankDetails");box.replaceChildren();const date=state.meetingDate?new Intl.DateTimeFormat("uz-UZ",{day:"2-digit",month:"long",year:"numeric"}).format(new Date(state.meetingDate+"T12:00:00")):"";[ "📅 "+date+" • "+state.meetingTime,"📍 "+state.meetingPlace ].forEach(text=>{const p=document.createElement("p");p.textContent=text;box.append(p);});show("doneScreen",10);}
$("submitAnswers").addEventListener("click",async()=>{
 const button=$("submitAnswers");button.disabled=true;button.textContent="Yuborilmoqda…";$("submitError").textContent="";
 try{const meta=await metadata(),payload={answers:state.answers.map(x=>String(x||"Javob kiritilmadi").slice(0,350)),meeting_date:state.meetingDate,meeting_time:state.meetingTime,meeting_place:state.meetingPlace,metadata:meta};
  const response=await fetch(API_BASE_URL+"/api/answers",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify(payload),headers:{"Content-Type":"application/json","Accept":"application/json","Authorization":"Bearer "+state.sessionToken}});
  const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.detail||"Hisobot yuborilmadi.");
  showDone();
 }catch(error){$("submitError").textContent=error.message+" Server birinchi marta uyg‘onayotgan bo‘lishi mumkin.";button.disabled=false;button.textContent="Qayta yuborish 💌";}
});
$("finishButton").addEventListener("click",()=>{if(playerReady&&player)player.pauseVideo();resetPin();show("pinScreen",0);});
})();