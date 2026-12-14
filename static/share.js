// Four questions and answer choices preserved from the original love_quiz_project.zip.
const questions=[
{text:"Bugun kayfiyatingiz qanday? 😊",options:["Ajoyib","Yaxshi","Oddiy","Biroz charchaganman"]},
{text:"Qanday sovg‘a sizni ko‘proq xursand qiladi? 🎁",options:["Gul","Shirinlik","Kutilmagan syurpriz","Samimiy maktub"]},
{text:"Bo‘sh vaqtingizni qanday o‘tkazishni yoqtirasiz?",options:["Sayr qilish","Film ko‘rish","Suhbatlashish","Kitob o‘qish"]},
{text:"Yana shunday savollarga javob berishni xohlaysizmi? ❤️",options:["Albatta!","Ha, qiziqarli ekan","Keyinroq"]}
];
let current=0;
const selected=Array(questions.length).fill("");
const nameInput=document.getElementById("personName");
const questionText=document.getElementById("questionText");
const answerOptions=document.getElementById("answerOptions");
const stepLabel=document.getElementById("stepLabel");
const progressBar=document.getElementById("progressBar");
const backButton=document.getElementById("backButton");
const nextButton=document.getElementById("nextButton");
const sendButton=document.getElementById("sendButton");
const errorMessage=document.getElementById("errorMessage");
const form=document.getElementById("quizForm");

function renderQuestion(){
 const q=questions[current];
 questionText.textContent=q.text;
 stepLabel.textContent=`${current+1} / ${questions.length}`;
 progressBar.style.width=`${(current+1)/questions.length*100}%`;
 answerOptions.replaceChildren();
 q.options.forEach(option=>{
  const label=document.createElement("label");
  label.className="option";
  const radio=document.createElement("input");
  radio.type="radio";radio.name="answer";radio.value=option;radio.checked=selected[current]===option;
  radio.addEventListener("change",()=>{selected[current]=option;errorMessage.textContent="";});
  const span=document.createElement("span");span.textContent=option;
  label.append(radio,span);answerOptions.append(label);
 });
 backButton.disabled=current===0;
 nextButton.classList.toggle("hidden",current===questions.length-1);
 sendButton.classList.toggle("hidden",current!==questions.length-1);
}

function validateCurrent(){
 errorMessage.textContent="";
 if(!nameInput.value.trim()){
  errorMessage.textContent="Avval ismingizni yozing.";nameInput.focus();return false;
 }
 if(!selected[current]){
  errorMessage.textContent="Javoblardan birini tanlang.";return false;
 }
 return true;
}

nextButton.addEventListener("click",()=>{
 if(!validateCurrent())return;
 current++;renderQuestion();
});
backButton.addEventListener("click",()=>{
 if(current>0){current--;errorMessage.textContent="";renderQuestion();}
});
form.addEventListener("submit",event=>{
 event.preventDefault();
 if(!validateCurrent())return;
 if(selected.some(value=>!value)){
  errorMessage.textContent="Barcha savollarga javob bering.";return;
 }
 const message=[
  "❤️ Love Quiz — yangi javoblar!",
  "Ism: "+nameInput.value.trim(),
  "",
  ...questions.map((q,i)=>q.text+"\nJavob: "+selected[i])
 ].join("\n\n");
 const shareUrl="https://t.me/share/url?url="+encodeURIComponent("https://raw.githack.com/bektoshev2005-cell/our-love-story-/main/index.html")+"&text="+encodeURIComponent(message);
 const area=document.getElementById("questionArea");
 const success=document.createElement("div");success.className="success";
 const symbol=document.createElement("div");symbol.className="symbol";symbol.textContent="💗";
 const heading=document.createElement("h2");heading.textContent="Rahmat!";
 const note=document.createElement("p");note.textContent="Javoblaringiz tayyor. Telegram ochilib, Otabekka yuborish uchun chatni tanlaysiz.";
 const link=document.createElement("a");link.className="primary";link.style.display="inline-block";link.style.textDecoration="none";link.style.marginTop="12px";link.href=shareUrl;link.target="_blank";link.rel="noopener";link.textContent="Telegramda Otabekka yuborish ↗";
 success.append(symbol,heading,note,link);area.replaceChildren(success);
 document.querySelector(".progress-row").classList.add("hidden");
 document.querySelector(".actions").classList.add("hidden");
 document.querySelector(".privacy").textContent="Telegramdagi Otabek chatini tanlab, Send tugmasini bosing. ❤️";
});
renderQuestion();
