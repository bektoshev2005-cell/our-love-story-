(()=>{"use strict";
const API="",SONG="aLTGgqrSoKk",byId=id=>document.getElementById(id);
const screens=["pinScreen","welcomeScreen","letterScreen","questionScreen","reviewScreen","doneScreen"];
const progress=[...byId("progress").children];
const state={pin:"",token:"",step:0,answers:["","","",""],date:"",time:"",place:"",note:"",started:new Date().toISOString()};
const questions=[
 {title:"Taklifimga qanday qaraysan?",hint:"Eng muhimi — o‘zingning xohishing.",kind:"choice",options:["Ha, mamnuniyat bilan 💗","Avval biroz suhbatlashaylik"]},
 {title:"Qanday uchrashuv senga yoqadi?",hint:"Kayfiyatingga mosini tanla.",kind:"choice",options:["☕ Qahva va samimiy suhbat","🌿 Ochiq havoda sayr","🍰 Shirinlik va suhbat","🎬 Kino yoki boshqa reja"]},
 {title:"Qachon va qayerda uchrashamiz?",hint:"Senga qulay kun, vaqt va joyni belgilab qo‘y.",kind:"meeting"},
 {title:"Yana biror gap aytmoqchimisan?",hint:"Xohlasang, istaging yoki taklifingni yoz.",kind:"note"}
];
function show(id,step){screens.forEach(s=>byId(s).classList.toggle("active",s===id));progress.forEach((p,i)=>p.classList.toggle("done",i<step));window.scrollTo({top:0,behavior:"smooth"});}
function pinDots(){[...byId("pinDots").children].forEach((x,i)=>x.classList.toggle("filled",i<state.pin.length));}
let busy=false;
async function unlock(){if(state.pin.length!==4||busy)return;busy=true;byId("pinError").textContent="Tekshirilmoqda…";
try{const r=await fetch(API+"/api/unlock",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin:state.pin})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.detail||"Kod noto‘g‘ri.");state.token=d.session_token;byId("pinError").textContent="";playMusic();show("welcomeScreen",1);}
catch(e){byId("pinError").textContent=e.message;state.pin="";pinDots();}finally{busy=false;}}
byId("keypad").addEventListener("click",e=>{const b=e.target.closest("[data-digit]");if(!b||state.pin.length>=4)return;state.pin+=b.dataset.digit;pinDots();unlock();});
byId("deleteDigit").addEventListener("click",()=>{state.pin=state.pin.slice(0,-1);pinDots();byId("pinError").textContent="";});
document.addEventListener("keydown",e=>{if(!byId("pinScreen").classList.contains("active"))return;if(/^\d$/.test(e.key)&&state.pin.length<4){state.pin+=e.key;pinDots();unlock();}if(e.key==="Backspace"){state.pin=state.pin.slice(0,-1);pinDots();}});
byId("welcomeNext").addEventListener("click",()=>show("letterScreen",1));
byId("letterNext").addEventListener("click",()=>{state.step=0;renderQuestion();});
function renderQuestion(){const q=questions[state.step],box=byId("questionContent");byId("stepCount").textContent=String(state.step+1).padStart(2,"0")+" / 04";byId("questionEyebrow").textContent=["BIRINCHI SAVOL","IKKINCHI SAVOL","UCHRASHUV REJASI","OXIRGI SAVOL"][state.step];byId("questionTitle").textContent=q.title;byId("questionHint").textContent=q.hint;byId("questionError").textContent="";box.replaceChildren();
if(q.kind==="choice"){const list=document.createElement("div");list.className="option-list";q.options.forEach(option=>{const b=document.createElement("button");b.type="button";b.className="option"+(state.answers[state.step]===option?" selected":"");b.textContent=option;b.addEventListener("click",()=>{state.answers[state.step]=option;list.querySelectorAll(".option").forEach(x=>x.classList.toggle("selected",x===b));byId("questionError").textContent="";});list.append(b);});box.append(list);}
if(q.kind==="meeting"){const date=field("Sana","date",state.date,"date");date.addEventListener("change",e=>state.date=e.target.value);const time=field("Vaqt","time",state.time,"time");time.addEventListener("change",e=>state.time=e.target.value);const place=field("Uchrashuv joyi","text",state.place,"text","Masalan, yoqimli bir qahvaxona");place.addEventListener("input",e=>state.place=e.target.value.trim());box.append(date,time,place);}
if(q.kind==="note"){const t=document.createElement("textarea");t.className="field-input";t.maxLength=500;t.rows=4;t.placeholder="Bu yerga yozishing mumkin…";t.value=state.note;t.addEventListener("input",()=>state.note=t.value.trim());box.append(t);}
byId("previousQuestion").disabled=state.step===0;byId("nextQuestion").innerHTML=state.step===3?'Javoblarni ko‘rish <span>→</span>':'Davom etish <span>→</span>';show("questionScreen",2);}
function field(label,type,value,id,placeholder=""){const wrap=document.createElement("label");wrap.className="field";wrap.textContent=label;const input=document.createElement("input");input.type=type;input.id=id;input.value=value;input.placeholder=placeholder;wrap.append(input);return wrap;}
function validate(){const q=questions[state.step];if(q.kind==="choice"&&!state.answers[state.step])return "Iltimos, variantlardan birini tanla.";if(q.kind==="meeting"){state.date=byId("date").value;state.time=byId("time").value;state.place=byId("text").value.trim();if(!state.date||!state.time||!state.place)return "Sana, vaqt va uchrashuv joyini kiriting.";state.answers[2]=state.date+" • "+state.time+" • "+state.place;}if(q.kind==="note")state.answers[3]=state.note||"Qo‘shimcha izoh yo‘q.";return "";}
byId("nextQuestion").addEventListener("click",()=>{const error=validate();if(error){byId("questionError").textContent=error;return;}if(state.step<3){state.step++;renderQuestion();}else{renderReview();show("reviewScreen",4);}});
byId("previousQuestion").addEventListener("click",()=>{if(state.step>0){state.step--;renderQuestion();}});
function renderReview(){const box=byId("reviewAnswers");box.replaceChildren();questions.forEach((q,i)=>{const row=document.createElement("div");row.className="review-row";const b=document.createElement("b");b.textContent=(i+1)+". "+q.title;const p=document.createElement("p");p.textContent=state.answers[i]||"—";row.append(b,p);box.append(row);});}
byId("editAnswers").addEventListener("click",()=>{state.step=0;renderQuestion();});
byId("submitAnswers").addEventListener("click",async()=>{const button=byId("submitAnswers");button.disabled=true;button.textContent="Yuborilmoqda…";byId("submitError").textContent="";
try{const payload={answers:state.answers,meeting_date:state.date,meeting_time:state.time,meeting_place:state.place,submitted_at:new Date().toISOString(),started_at:state.started};const r=await fetch(API+"/api/answers",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+state.token},body:JSON.stringify(payload)});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.detail||"Xabar yuborilmadi.");byId("thankDetails").textContent=state.date+" · "+state.time+" · "+state.place;show("doneScreen",4);}
catch(e){byId("submitError").textContent=e.message+" Iltimos, qayta urinib ko‘r.";button.disabled=false;button.innerHTML='Qayta yuborish <span>↻</span>';}});

let player=null,ready=false,requested=false;
function createPlayer(){if(player||!window.YT||!YT.Player)return;player=new YT.Player("youtubePlayer",{width:"180",height:"180",videoId:SONG,playerVars:{autoplay:0,controls:0,playsinline:1,loop:1,playlist:SONG,rel:0},events:{onReady:e=>{ready=true;e.target.setVolume(10);if(requested)e.target.playVideo();}}});}
function playMusic(){requested=true;if(!ready){createPlayer();return;}try{player.setVolume(10);player.playVideo();}catch(_){}}
window.onYouTubeIframeAPIReady=createPlayer;createPlayer();
})();