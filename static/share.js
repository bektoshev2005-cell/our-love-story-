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
  delivery:document.documentElement.dataset.delivery || "backend"
};
const nameInput = $("personName");
const sendButton = $("sendButton");
let youtubePlayer = null;
let youtubeReady = false;
let musicRequested = false;
let musicBlocked = false;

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
    width:"200",
    height:"200",
    videoId:"aLTGgqrSoKk",
    playerVars:{
      autoplay:0,
      controls:0,
      disablekb:1,
      fs:0,
      rel:0,
      playsinline:1,
      loop:1,
      playlist:"aLTGgqrSoKk",
      modestbranding:1,
      iv_load_policy:3
    },
    events:{
      onReady:event => {
        youtubeReady = true;
        event.target.setVolume(13);
        if (musicRequested) startMusic();
      },
      onStateChange:event => {
        if (window.YT && event.data === YT.PlayerState.ENDED && musicRequested) {
          event.target.playVideo();
        }
      },
      onAutoplayBlocked:() => {
        musicBlocked = true;
        $("musicRetry").classList.remove("hidden");
      },
      onError:() => {
        musicBlocked = true;
        $("musicRetry").classList.remove("hidden");
      }
    }
  });
}

function startMusic() {
  musicRequested = true;
  if (!youtubeReady || !youtubePlayer) {
    createYouTubePlayer();
    return;
  }
  try {
    youtubePlayer.setVolume(13);
    youtubePlayer.playVideo();
    musicBlocked = false;
    $("musicRetry").classList.add("hidden");
  } catch (_) {
    musicBlocked = true;
    $("musicRetry").classList.remove("hidden");
  }
}

window.onYouTubeIframeAPIReady = createYouTubePlayer;
createYouTubePlayer();

$("musicRetry").addEventListener("click",startMusic);

$("nameForm").addEventListener("submit",event => {
  event.preventDefault();
  const value = nameInput.value.trim();
  if (value.length < 2) {
    $("nameError").textContent = "Ismingizni kiriting (kamida 2 ta belgi).";
    nameInput.focus();
    return;
  }
  state.name = value;
  $("welcomeTitle").textContent = "Salom, " + value + "! ♡";
  $("nameError").textContent = "";
  showScreen("welcomeScreen");
});

$("beginQuizButton").addEventListener("click",() => {
  startMusic();
  showScreen("quizScreen");
  renderQuestion();
});

function renderQuestion() {
  const question = questions[state.index];
  $("stepLabel").textContent = (state.index + 1) + " / 10";
  $("stepCaption").textContent = question.caption;
  $("progressBar").style.width = ((state.index + 1) / questions.length * 100) + "%";
  $("questionEmoji").textContent = question.emoji;
  $("questionText").textContent = question.text;

  const list = $("answerOptions");
  list.replaceChildren();
  question.options.forEach((option,index) => {
    const label = document.createElement("label");
    label.className = "answer-option";
    if (state.answers[state.index] === option) label.classList.add("selected");

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "question-" + state.index;
    radio.value = option;
    radio.checked = state.answers[state.index] === option;
    radio.addEventListener("change",() => {
      state.answers[state.index] = option;
      $("quizError").textContent = "";
      list.querySelectorAll(".answer-option").forEach(item => item.classList.remove("selected"));
      label.classList.add("selected");
      $("nextButton").disabled = false;
    });

    const marker = document.createElement("span");
    marker.className = "option-marker";
    marker.textContent = String.fromCharCode(65 + index);
    const text = document.createElement("span");
    text.className = "option-text";
    text.textContent = option;
    label.append(radio,marker,text);
    list.append(label);
  });

  $("backButton").disabled = state.index === 0;
  $("nextButton").disabled = !state.answers[state.index];
  $("nextButton").textContent = state.index === questions.length - 1 ? "Taklifim bor… ♡" : "Keyingisi →";
  $("quizError").textContent = "";
}

$("backButton").addEventListener("click",() => {
  if (state.index > 0) {
    state.index -= 1;
    renderQuestion();
  }
});

$("nextButton").addEventListener("click",() => {
  if (!state.answers[state.index]) {
    $("quizError").textContent = "Iltimos, javoblardan birini tanlang.";
    return;
  }
  if (state.index < questions.length - 1) {
    state.index += 1;
    renderQuestion();
  } else {
    showScreen("coffeeScreen");
  }
});

$("coffeeOptions").querySelectorAll("[data-choice]").forEach(button => {
  button.addEventListener("click",() => {
    state.coffeeChoice = button.dataset.choice;
    $("coffeeOptions").querySelectorAll("[data-choice]").forEach(item => item.classList.remove("selected"));
    button.classList.add("selected");
    $("coffeeError").textContent = "";
    sendButton.disabled = false;
  });
});

$("coffeeBackButton").addEventListener("click",() => {
  state.index = questions.length - 1;
  renderQuestion();
  showScreen("quizScreen");
});

function buildMessage() {
  return [
    "💗 OUR LITTLE STORY — javoblar",
    "Ismi: " + state.name,
    "",
    ...questions.flatMap((question,index) => [
      (index + 1) + ". " + question.text,
      "Javob: " + state.answers[index],
      ""
    ]),
    "☕ Kofe uchrashuvi haqidagi javob:",
    state.coffeeChoice
  ].join("\n");
}

function showDone(message,shareUrl) {
  $("doneTitle").textContent = "Rahmat, " + state.name + "! ♡";
  $("doneMessage").textContent = message;
  const link = $("telegramShare");
  if (shareUrl) {
    link.href = shareUrl;
    link.classList.remove("hidden");
  } else {
    link.classList.add("hidden");
  }
  showScreen("doneScreen");
}

sendButton.addEventListener("click",async () => {
  if (!state.coffeeChoice) {
    $("coffeeError").textContent = "O‘zingizga qulay javobni tanlang. ☕";
    return;
  }

  sendButton.disabled = true;
  sendButton.textContent = "Yuborilmoqda…";
  const answers = questions.map((question,index) =>
    question.text + "\nJavob: " + state.answers[index]
  );
  answers.push("Kofe uchrashuvi haqidagi javob: " + state.coffeeChoice);

  if (state.delivery === "share") {
    const url = "https://t.me/share/url?url=" +
      encodeURIComponent(window.location.href) +
      "&text=" + encodeURIComponent(buildMessage());
    showDone(
      "Javoblaringiz tayyor. Telegram oynasida Otabekning chatini tanlab, yuborish tugmasini bosing.",
      url
    );
    sendButton.disabled = false;
    sendButton.textContent = "Javobni yuborish ♥";
    return;
  }

  try {
    const response = await fetch("/api/answers",{
      method:"POST",
      headers:{"Content-Type":"application/json","Accept":"application/json"},
      body:JSON.stringify({name:state.name,answers})
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.detail || "Javoblarni yuborib bo‘lmadi.");
    showDone("Javoblaringiz Otabekka yetib bordi. Kuningiz chiroyli o‘tsin! ❤️");
  } catch (error) {
    $("coffeeError").textContent = error.message;
    sendButton.disabled = false;
    sendButton.textContent = "Qayta yuborish ♥";
  }
});

$("restartButton").addEventListener("click",() => {
  state.index = 0;
  state.answers = Array(questions.length).fill("");
  state.coffeeChoice = "";
  $("coffeeOptions").querySelectorAll("[data-choice]").forEach(item => item.classList.remove("selected"));
  if (youtubeReady && youtubePlayer) youtubePlayer.pauseVideo();
  musicRequested = false;
  musicBlocked = false;
  $("musicRetry").classList.add("hidden");
  sendButton.disabled = true;
  sendButton.textContent = "Javobni yuborish ♥";
  showScreen("nameScreen");
});

})();