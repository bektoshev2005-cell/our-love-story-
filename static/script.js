(() => {
"use strict";
const questions=[
{emoji:"😊",caption:"Kayfiyat",text:"Bugun kayfiyatingiz qanday? 😊",options:["Ajoyib","Yaxshi","Oddiy","Biroz charchaganman"]},
{emoji:"🎁",caption:"Kichik syurpriz",text:"Qanday sovg‘a sizni ko‘proq xursand qiladi? 🎁",options:["Gul","Shirinlik","Kutilmagan syurpriz","Samimiy maktub"]},
{emoji:"🌷",caption:"Bo‘sh vaqt",text:"Bo‘sh vaqtingizni qanday o‘tkazishni yoqtirasiz?",options:["Sayr qilish","Film ko‘rish","Suhbatlashish","Kitob o‘qish"]},
{emoji:"❤️",caption:"Davom etamizmi?",text:"Yana shunday savollarga javob berishni xohlaysizmi? ❤️",options:["Albatta!","Ha, qiziqarli ekan","Keyinroq"]},
{emoji:"🌆",caption:"Ideal kun",text:"Siz uchun ideal dam olish kuni qanday o‘tadi?",options:["Shinam qahvaxonada suhbat","Tabiat qo‘ynida sayr","Yaxshi film va issiq ichimlik","Shahar chiroqlari ostida sayr"]},
{emoji:"☕",caption:"Kofe va kayfiyat",text:"Kofeni qanday ichishni yoqtirasiz?",options:["Latte","Cappuccino","Americano","Hali sevimli turim yo‘q"]},
{emoji:"🕯️",caption:"Yoqimli muhit",text:"Yoqimli suhbat uchun qaysi muhitni tanlaysiz?",options:["Sokin va shinam joy","Ochiq havodagi ayvon","Deraza yonidagi stol","Joyidan ko‘ra suhbat muhim"]},
{emoji:"🌸",caption:"Kichik e’tibor",text:"Sizni eng tez tabassum qildiradigan e’tibor qaysi?",options:["Kutilmagan samimiy xabar","Sevimli gullar","Kichik, o‘ylangan sovg‘a","Shunchaki eslab qo‘yish"]},
{emoji:"✨",caption:"Birga vaqt",text:"Birga vaqt o‘tkazganda nimani ko‘proq yoqtirasiz?",options:["Ko‘p suhbatlashish","Birga kulish","Yangi joylarni kashf qilish","Sokin muhit"]},
{emoji:"🌙",caption:"Uchrashuv vaqti",text:"Kichik uchrashuv uchun qaysi vaqt sizga yoqadi?",options:["Tonggi kofe","Tushdan keyin","Quyosh botish payti","Kechki sayr"]}
];
const $=id=>document.getElementById(id);
const screens=["nameScreen","welcomeScreen","quizScreen","coffeeScreen","doneScreen"];
const state={name:"",index:0,answers:Array(questions.length).fill(""),coffeeChoice:"",delivery:document.documentElement.dataset.delivery||"backend"};
const nameInput=$("personName"),sendButton=$("sendButton");
let youtubePlayer=null,youtubeReady=false;
function showScreen(id){screens.forEach(key=>{const el=$(key);el.classList.toggle("active",key===id);el.classList.toggle("hidden",key!==id)});window.scrollTo({top:0,behavior:"smooth"})}
function createYouTubePlayer(){
 if(youtubePlayer||!window.YT||!window.YT.Player)return;
 youtubePlayer=new YT.Player("youtubePlayer",{width:"320",height:"200",videoId:"TcXY8k3-ikI",playerVars:{autoplay:0,controls:1,rel:0,playsinline:1,loop:1,playlist:"TcXY8k3-ikI",modestbranding:1,iv_load_policy:3},events:{
 onReady:event=>{youtubeReady=true;event.target.setVolume(22);$("musicStatus").textContent="Ovoz mayin darajada sozlangan"},
 onStateChange:event=>{if(!window.YT)return;if(event.data===YT.PlayerState.PLAYING){$("musicStatus").textContent="Qo‘shiq mayin yangramoqda ♡";$("musicButton").textContent="♫ Musiqani to‘xtatish"}else if(event.data===YT.PlayerState.PAUSED||event.data===YT.PlayerState.ENDED){$("musicStatus").textContent="Musiqani davom ettirish mumkin";$("musicButton").textContent="♫ Musiqani yoqish"}}
 }});
}
window.onYouTubeIframeAPIReady=()=>createYouTubePlayer();
$("musicButton").addEventListener("click",()=>{
 if(!youtubeReady||!youtubePlayer){$("musicStatus").textContent="Musiqa yuklanmoqda. Birozdan keyin yana bosing.";return}
 if(youtubePlayer.getPlayerState()===YT.PlayerState.PLAYING)youtubePlayer.pauseVideo();
 else{youtubePlayer.setVolume(22);youtubePlayer.playVideo()}
});
$("nameForm").addEventListener("submit",event=>{
 event.preventDefault();const value=nameInput.value.trim();
 if(value.length<2){$("nameError").textContent="Ismingizni kiriting (kamida 2 ta belgi).";nameInput.focus();return}
 state.name=value;$("welcomeTitle").textContent=`Salom, ${value}! ♡`;$("nameError").textContent="";
 showScreen("welcomeScreen");
 createYouTubePlayer();
});
$("beginQuizButton").addEventListener("click",()=>{const card=document.querySelector(".main-card");card.insertBefore($("musicWidget"),$("nameScreen"));showScreen("quizScreen");renderQuestion()});
function renderQuestion(){
 const q=questions[state.index];$("stepLabel").textContent=`${state.index+1} / 10`;$("stepCaption").textContent=q.caption;
 $("progressBar").style.width=`${(state.index+1)/questions.length*100}%`;$("questionEmoji").textContent=q.emoji;$("questionText").textContent=q.text;
 const list=$("answerOptions");list.replaceChildren();
 q.options.forEach((option,i)=>{
  const label=document.createElement("label");label.className="answer-option";if(state.answers[state.index]===option)label.classList.add("selected");
  const radio=document.createElement("input");radio.type="radio";radio.name=`question-${state.index}`;radio.value=option;radio.checked=state.answers[state.index]===option;
  radio.addEventListener("change",()=>{state.answers[state.index]=option;$("quizError").textContent="";list.querySelectorAll(".answer-option").forEach(item=>item.classList.remove("selected"));label.classList.add("selected");$("nextButton").disabled=false});
  const marker=document.createElement("span");marker.className="option-marker";marker.textContent=String.fromCharCode(65+i);
  const text=document.createElement("span");text.className="option-text";text.textContent=option;label.append(radio,marker,text);list.append(label);
 });
 $("backButton").disabled=state.index===0;$("nextButton").disabled=!state.answers[state.index];$("nextButton").textContent=state.index===questions.length-1?"Taklifim bor… ♡":"Keyingisi →";$("quizError").textContent="";
}
$("backButton").addEventListener("click",()=>{if(state.index>0){state.index--;renderQuestion()}});
$("nextButton").addEventListener("click",()=>{
 if(!state.answers[state.index]){$("quizError").textContent="Iltimos, javoblardan birini tanlang.";return}
 if(state.index<questions.length-1){state.index++;renderQuestion()}else showScreen("coffeeScreen");
});
$("coffeeOptions").querySelectorAll("[data-choice]").forEach(button=>button.addEventListener("click",()=>{
 state.coffeeChoice=button.dataset.choice;$("coffeeOptions").querySelectorAll("[data-choice]").forEach(item=>item.classList.remove("selected"));button.classList.add("selected");$("coffeeError").textContent="";sendButton.disabled=false;
}));
$("coffeeBackButton").addEventListener("click",()=>{state.index=questions.length-1;renderQuestion();showScreen("quizScreen")});
function buildMessage(){return ["💗 OUR LITTLE STORY — javoblar",`Ismi: ${state.name}`,"",...questions.flatMap((q,i)=>[`${i+1}. ${q.text}`,`Javob: ${state.answers[i]}`,""]),"☕ Kofega taklifimga javob:",state.coffeeChoice].join("\n")}
function showDone(message,shareUrl=""){
 $("doneTitle").textContent=`Rahmat, ${state.name}! ♡`;$("doneMessage").textContent=message;
 const link=$("telegramShare");if(shareUrl){link.href=shareUrl;link.classList.remove("hidden")}else link.classList.add("hidden");showScreen("doneScreen");
}
sendButton.addEventListener("click",async()=>{
 if(!state.coffeeChoice){$("coffeeError").textContent="Taklifga javobingizni tanlang. ☕";return}
 sendButton.disabled=true;sendButton.textContent="Yuborilmoqda…";
 const answers=questions.map((q,i)=>`${q.text}\nJavob: ${state.answers[i]}`);answers.push(`Kofe taklifiga javob: ${state.coffeeChoice}`);
 if(state.delivery==="share"){
  const url="https://t.me/share/url?url="+encodeURIComponent(window.location.href)+"&text="+encodeURIComponent(buildMessage());
  showDone("Javoblaringiz tayyor! Telegram oynasida Otabekning chatini tanlab, yuborish tugmasini bosing.",url);
  sendButton.disabled=false;sendButton.textContent="Javobni yuborish ♥";return;
 }
 try{
  const response=await fetch("/api/answers",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({name:state.name,answers})});
  const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.detail||"Javoblarni yuborib bo‘lmadi.");
  showDone("Javoblaringiz Otabekka yetib bordi. Kuningiz chiroyli o‘tsin! ❤️");
 }catch(error){$("coffeeError").textContent=error.message;sendButton.disabled=false;sendButton.textContent="Qayta yuborish ♥"}
});
$("restartButton").addEventListener("click",()=>{state.index=0;state.answers=Array(questions.length).fill("");state.coffeeChoice="";$("coffeeOptions").querySelectorAll("[data-choice]").forEach(item=>item.classList.remove("selected"));$("welcomeScreen").insertBefore($("musicWidget"),$("beginQuizButton"));$("musicWidget").classList.add("hidden");sendButton.disabled=true;sendButton.textContent="Javobni yuborish ♥";showScreen("nameScreen")});
})();
