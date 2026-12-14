(() => {
"use strict";

const questions = [
  {emoji:"☕",caption:"Qahvaxona",text:"Kofe ichish uchun qaysi joy sizga ko‘proq yoqadi?",options:["Deraza yonidagi sokin stol","Shinam burchakdagi joy","Ochiq ayvon","Shahar manzarali joy"]},
  {emoji:"🤎",caption:"Sevimli qahva",text:"Qaysi qahva turini tanlardingiz?",options:["Latte","Cappuccino","Americano","Mocha"]},
  {emoji:"🥛",caption:"Kofe ta’mi",text:"Kofeingizni qanday yoqtirasiz?",options:["Sutli va yumshoq","Kuchliroq va achchiqroq","Shirin siropli","Klassik va oddiy"]},
  {emoji:"🍰",caption:"Shirinlik",text:"Kofe yonida qaysi shirinlik sizga ma’qul?",options:["Cheesecake","Kruassan","Shokoladli desert","Yengil pechenye"]},
  {emoji:"🎶",caption:"Musiqa",text:"Qahvaxonada qanday musiqa yangrashi sizga yoqadi?",options:["Mayin pianino","Sokin jazz","Akustik qo‘shiqlar","Musiqasiz, sokin muhit"]},
  {emoji:"💬",caption:"Suhbat",text:"Kofe ustidagi suhbat nimadan boshlanishini yoqtirasiz?",options:["Sevimli qo‘shiqlar haqida","Sayohat va yangi joylar haqida","Orzular va qiziqishlar haqida","O‘z-o‘zidan qiziqarli mavzular"]},
  {emoji:"🌧️",caption:"Manzara",text:"Kofe ichayotganda qaysi manzara sizga yoqimli?",options:["Yomg‘irli deraza orti","Kechki shahar chiroqlari","Yashil daraxtlar va bog‘","Qahvaxonaning shinam ichi"]},
  {emoji:"🍮",caption:"Kofe lahzasi",text:"Kofe ichishning qaysi usuli sizga yoqadi?",options:["Shoshilmay, suhbat bilan","Desertni bo‘lishib yeyish","Kofe olib, sayr qilish","Uzoqroq o‘tirib dam olish"]},
  {emoji:"🌅",caption:"Qulay vaqt",text:"Kofe uchun qaysi vaqt sizga ma’qul?",options:["Tonggi sokin payt","Tushdan keyin","Quyosh botishida","Kechki payt"]},
  {emoji:"💗",caption:"Uchrashuv rejasi",text:"Kofe uchrashuvini qanday kelishib olganimiz ma’qul?",options:["Kunini birga tanlaymiz","Qulay vaqtimni o‘zim aytaman","Avval qahvaxonani tanlaymiz","Shinam joyni siz tavsiya qiling"]},
];

const $ = id => document.getElementById(id);
const screens = ["nameScreen","welcomeScreen","quizScreen","coffeeScreen","doneScreen"];
const state = {
  name:"",
  index:0,
  answers:Array(questions.length).fill(""),
  coffeeChoice:"",
  delivery:document.documentElement.dataset.delivery || "backend",
  visitStartedAt:new Date().toISOString(),
  nameEnteredAt:"",
  quizStartedAt:"",
  pageStartPerf:performance.now(),
  quizStartPerf:null
};
const nameInput = $("personName");
const sendButton = $("sendButton");
let youtubePlayer = null;
let youtubeReady = false;
let musicRequested = false;

$("consentText").textContent = state.delivery === "backend"
  ? "Javoblarim, qurilma/brauzer ma’lumotlari, vaqt ko‘rsatkichlari va IP manzilim yuborilishiga roziman."
  : "Javoblarim, qurilma/brauzer ma’lumotlari va vaqt ko‘rsatkichlari yuborilishiga roziman.";
$("ipDisclosure").textContent = state.delivery === "backend"
  ? "Ushbu versiyada IP manzilingiz server tomonidan ham qayd etiladi. Telefonning aniq modeli faqat brauzer taqdim etsa ko‘rsatiladi."
  : "Bu GitHub Pages statik sahifasi: qurilma va vaqt ma’lumotlari xabarga qo‘shiladi, lekin IP manzil bu sahifada olinmaydi. Telefon modeli brauzer taqdim etsa ko‘rsatiladi.";

function showScreen(id) {
  screens.forEach(key => {
    const element = $(key);
    element.classList.toggle("active", key === id);
    element.classList.toggle("hidden", key !== id);
  });
  window.scrollTo({top:0,behavior:"smooth"});
}

function createYouTubePlayer() {
  if (youtubePlayer || !window.YT || !window.YT.Player) return;
  youtubePlayer = new YT.Player("youtubePlayer", {
    width:"200",height:"200",videoId:"aLTGgqrSoKk",
    playerVars:{autoplay:0,controls:0,disablekb:1,fs:0,rel:0,playsinline:1,loop:1,playlist:"aLTGgqrSoKk",modestbranding:1,iv_load_policy:3},
    events:{
      onReady:event => {youtubeReady=true;event.target.setVolume(13);if(musicRequested)startMusic();},
      onStateChange:event => {if(window.YT&&event.data===YT.PlayerState.ENDED&&musicRequested)event.target.playVideo();},
      onAutoplayBlocked:()=>$("musicRetry").classList.remove("hidden"),
      onError:()=>$("musicRetry").classList.remove("hidden")
    }
  });
}
function startMusic() {
  musicRequested=true;
  if(!youtubeReady||!youtubePlayer){createYouTubePlayer();return;}
  try {youtubePlayer.setVolume(13);youtubePlayer.playVideo();$("musicRetry").classList.add("hidden");}
  catch(_){$("musicRetry").classList.remove("hidden");}
}
window.onYouTubeIframeAPIReady=createYouTubePlayer;
createYouTubePlayer();
$("musicRetry").addEventListener("click",startMusic);

function browserName(ua) {
  const tests=[
    ["Microsoft Edge",/Edg\/([\d.]+)/],["Opera",/OPR\/([\d.]+)/],
    ["Samsung Internet",/SamsungBrowser\/([\d.]+)/],["Chrome",/Chrome\/([\d.]+)/],
    ["Firefox",/Firefox\/([\d.]+)/],["Safari",/Version\/([\d.]+).*Safari/]
  ];
  for(const [name,pattern] of tests){const match=ua.match(pattern);if(match)return name+" "+match[1];}
  return "Brauzer aniqlanmadi";
}
function platformName(ua,hints) {
  if(hints.platform)return hints.platform+(hints.platformVersion?" "+hints.platformVersion:"");
  if(/Windows NT/i.test(ua))return "Windows";
  if(/Android/i.test(ua))return "Android";
  if(/iPhone|iPad|iPod/i.test(ua))return "iOS/iPadOS";
  if(/Mac OS X/i.test(ua))return "macOS";
  if(/Linux/i.test(ua))return "Linux";
  return navigator.platform||"Noma’lum";
}
function deviceDetails(ua,hints) {
  let type="Noma’lum qurilma";
  if(/iPad|Tablet/i.test(ua)||(/Android/i.test(ua)&&!/Mobile/i.test(ua)))type="Planshet";
  else if(/Android|iPhone|iPod|Mobile/i.test(ua))type="Telefon";
  else if(/Windows|Macintosh|Linux/i.test(ua))type="Kompyuter";
  let model=(hints.model||"").trim();
  if(!model&&/Android/i.test(ua)){
    const match=ua.match(/Android[^;)]*;\s*([^;)]+?)(?:\s+Build\/[^;)]+)?[;)]/i);
    if(match)model=match[1].trim();
  }
  if(!model&&/iPhone/i.test(ua))model="iPhone (aniq model brauzerda berilmaydi)";
  if(!model&&/iPad/i.test(ua))model="iPad (aniq model brauzerda berilmaydi)";
  if(!model&&type==="Kompyuter")model="Kompyuter (aniq model brauzerda berilmaydi)";
  if(!model)model="Aniq model brauzer tomonidan berilmadi";
  return {type,model};
}
async function collectMetadata() {
  const ua=navigator.userAgent||"";
  let hints={};
  try {
    if(navigator.userAgentData&&navigator.userAgentData.getHighEntropyValues)
      hints=await navigator.userAgentData.getHighEntropyValues(["model","platformVersion"]);
  } catch(_){}
  const device=deviceDetails(ua,hints);
  const submittedAt=new Date().toISOString();
  const elapsed=value=>Math.max(0,Math.round(value));
  return {
    visit_started_at:state.visitStartedAt,
    name_entered_at:state.nameEnteredAt,
    quiz_started_at:state.quizStartedAt,
    submitted_at:submittedAt,
    total_seconds:elapsed((performance.now()-state.pageStartPerf)/1000),
    quiz_seconds:state.quizStartPerf===null?0:elapsed((performance.now()-state.quizStartPerf)/1000),
    device_type:device.type,device_model:device.model,
    platform:platformName(ua,hints),browser:browserName(ua),
    screen:screen.width+"x"+screen.height+" (DPR "+(window.devicePixelRatio||1)+")",
    timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"Noma’lum",
    user_agent:ua.slice(0,300)
  };
}
function localTime(value) {
  if(!value)return "Noma’lum";
  try{return new Intl.DateTimeFormat("uz-UZ",{dateStyle:"short",timeStyle:"medium"}).format(new Date(value));}
  catch(_){return value;}
}
function durationText(value) {
  let seconds=Math.max(0,Number(value)||0);
  const minutes=Math.floor(seconds/60);seconds%=60;
  return (minutes?minutes+" daqiqa ":"")+seconds+" soniya";
}

$("nameForm").addEventListener("submit",event=>{
  event.preventDefault();
  const value=nameInput.value.trim();
  if(value.length<2){$("nameError").textContent="Ismingizni kiriting (kamida 2 ta belgi).";nameInput.focus();return;}
  if(!$("privacyConsent").checked){$("nameError").textContent="Davom etishdan oldin ma’lumotlar yuborilishiga rozilik belgilang.";return;}
  state.name=value;state.nameEnteredAt=new Date().toISOString();
  $("welcomeTitle").textContent="Salom, "+value+"! ♡";$("nameError").textContent="";
  showScreen("welcomeScreen");
});
$("beginQuizButton").addEventListener("click",()=>{
  state.quizStartedAt=new Date().toISOString();state.quizStartPerf=performance.now();
  startMusic();showScreen("quizScreen");renderQuestion();
});
function renderQuestion() {
  const question=questions[state.index];
  $("stepLabel").textContent=(state.index+1)+" / 10";
  $("stepCaption").textContent=question.caption;
  $("progressBar").style.width=((state.index+1)/questions.length*100)+"%";
  $("questionEmoji").textContent=question.emoji;$("questionText").textContent=question.text;
  const list=$("answerOptions");list.replaceChildren();
  question.options.forEach((option,index)=>{
    const label=document.createElement("label");label.className="answer-option";
    if(state.answers[state.index]===option)label.classList.add("selected");
    const radio=document.createElement("input");radio.type="radio";radio.name="question-"+state.index;
    radio.value=option;radio.checked=state.answers[state.index]===option;
    radio.addEventListener("change",()=>{
      state.answers[state.index]=option;$("quizError").textContent="";
      list.querySelectorAll(".answer-option").forEach(item=>item.classList.remove("selected"));
      label.classList.add("selected");$("nextButton").disabled=false;
    });
    const marker=document.createElement("span");marker.className="option-marker";marker.textContent=String.fromCharCode(65+index);
    const text=document.createElement("span");text.className="option-text";text.textContent=option;
    label.append(radio,marker,text);list.append(label);
  });
  $("backButton").disabled=state.index===0;
  $("nextButton").disabled=!state.answers[state.index];
  $("nextButton").textContent=state.index===questions.length-1?"Taklifim bor… ♡":"Keyingisi →";
  $("quizError").textContent="";
}
$("backButton").addEventListener("click",()=>{if(state.index>0){state.index-=1;renderQuestion();}});
$("nextButton").addEventListener("click",()=>{
  if(!state.answers[state.index]){$("quizError").textContent="Iltimos, javoblardan birini tanlang.";return;}
  if(state.index<questions.length-1){state.index+=1;renderQuestion();}
  else showScreen("coffeeScreen");
});
$("coffeeOptions").querySelectorAll("[data-choice]").forEach(button=>{
  button.addEventListener("click",()=>{
    state.coffeeChoice=button.dataset.choice;
    $("coffeeOptions").querySelectorAll("[data-choice]").forEach(item=>item.classList.remove("selected"));
    button.classList.add("selected");$("coffeeError").textContent="";sendButton.disabled=false;
  });
});
$("coffeeBackButton").addEventListener("click",()=>{
  state.index=questions.length-1;renderQuestion();showScreen("quizScreen");
});
function buildMessage(meta) {
  return [
    "🕵️‍♂️ KOFЕ UCHRASHUVI — ANKETA HISOBOTI","━━━━━━━━━━━━━━━━━━━━",
    "👤 Ism: "+state.name,
    "🕰 Sahifaga kirgan vaqt: "+localTime(meta.visit_started_at),
    "✍️ Ism kiritilgan vaqt: "+localTime(meta.name_entered_at),
    "▶️ Savollar boshlangan: "+localTime(meta.quiz_started_at),
    "📩 Yuborilgan vaqt: "+localTime(meta.submitted_at),
    "⏱ Sahifada jami vaqt: "+durationText(meta.total_seconds),
    "☕ Savollarga sarflangan vaqt: "+durationText(meta.quiz_seconds),
    "","📱 QURILMA VA TEXNIK MA’LUMOTLAR:",
    "📲 Qurilma: "+meta.device_type,"📱 Model: "+meta.device_model,
    "⚙️ Tizim: "+meta.platform,"🌐 Brauzer: "+meta.browser,
    "🖥 Ekran: "+meta.screen,
    "🌍 IP manzil: Statik sahifada olinmaydi",
    "🕓 Timezone: "+meta.timezone,"🧾 User-Agent: "+(meta.user_agent||"Berilmadi"),
    "✅ Texnik ma’lumotlarni yuborishga rozilik: ha","━━━━━━━━━━━━━━━━━━━━",
    ...questions.flatMap((q,i)=>[(i+1)+". "+q.text,"   ↳ "+state.answers[i]]),
    "","💌 TAKLIFGA MUNOSABAT:",state.coffeeChoice,
    "━━━━━━━━━━━━━━━━━━━━","👨‍🏫 Muallif: Bektoshev Otabek (@otabekbektoshev)"
  ].join("\n");
}
function showDone(message,shareUrl) {
  $("doneTitle").textContent="Rahmat, "+state.name+"! ♡";
  $("doneMessage").textContent=message;
  const link=$("telegramShare");
  if(shareUrl){link.href=shareUrl;link.classList.remove("hidden");}
  else link.classList.add("hidden");
  showScreen("doneScreen");
}
sendButton.addEventListener("click",async()=>{
  if(!state.coffeeChoice){$("coffeeError").textContent="O‘zingizga qulay javobni tanlang. ☕";return;}
  sendButton.disabled=true;sendButton.textContent="Yuborilmoqda…";
  try {
    const metadata=await collectMetadata();
    const answers=questions.map((q,i)=>q.text+"\nJavob: "+state.answers[i]);
    answers.push("Kofe uchrashuvi haqidagi javob: "+state.coffeeChoice);
    if(state.delivery==="share"){
      const url="https://t.me/share/url?url="+encodeURIComponent(window.location.href)+"&text="+encodeURIComponent(buildMessage(metadata));
      showDone("Hisobot tayyor. Telegramda Otabekning chatini tanlab, yuborish tugmasini bosing.",url);
      sendButton.disabled=false;sendButton.textContent="Javobni yuborish ♥";return;
    }
    const response=await fetch("/api/answers",{
      method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},
      body:JSON.stringify({name:state.name,answers,consent:$("privacyConsent").checked,metadata})
    });
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(result.detail||"Javoblarni yuborib bo‘lmadi.");
    showDone("Hisobotingiz Otabekka Telegram orqali yuborildi. Rahmat! ❤️");
  } catch(error) {
    $("coffeeError").textContent=error.message;sendButton.disabled=false;sendButton.textContent="Qayta yuborish ♥";
  }
});
$("restartButton").addEventListener("click",()=>{
  state.index=0;state.answers=Array(questions.length).fill("");state.coffeeChoice="";
  state.nameEnteredAt="";state.quizStartedAt="";state.quizStartPerf=null;
  $("coffeeOptions").querySelectorAll("[data-choice]").forEach(item=>item.classList.remove("selected"));
  if(youtubeReady&&youtubePlayer)youtubePlayer.pauseVideo();
  musicRequested=false;$("musicRetry").classList.add("hidden");
  sendButton.disabled=true;sendButton.textContent="Javobni yuborish ♥";showScreen("nameScreen");
});
})();