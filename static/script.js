// Original four Love Quiz questions and answer choices — retained from the supplied ZIP.
const questions = [
  { text: "Bugun kayfiyatingiz qanday? 😊", options: ["Ajoyib", "Yaxshi", "Oddiy", "Biroz charchaganman"] },
  { text: "Qanday sovg‘a sizni ko‘proq xursand qiladi? 🎁", options: ["Gul", "Shirinlik", "Kutilmagan syurpriz", "Samimiy maktub"] },
  { text: "Bo‘sh vaqtingizni qanday o‘tkazishni yoqtirasiz?", options: ["Sayr qilish", "Film ko‘rish", "Suhbatlashish", "Kitob o‘qish"] },
  { text: "Yana shunday savollarga javob berishni xohlaysizmi? ❤️", options: ["Albatta!", "Ha, qiziqarli ekan", "Keyinroq"] }
];

let current = 0;
const selected = Array(questions.length).fill("");
const nameInput = document.getElementById("personName");
const questionText = document.getElementById("questionText");
const answerOptions = document.getElementById("answerOptions");
const stepLabel = document.getElementById("stepLabel");
const progressBar = document.getElementById("progressBar");
const backButton = document.getElementById("backButton");
const nextButton = document.getElementById("nextButton");
const sendButton = document.getElementById("sendButton");
const errorMessage = document.getElementById("errorMessage");
const form = document.getElementById("quizForm");

function renderQuestion() {
  const q = questions[current];
  questionText.textContent = q.text;
  stepLabel.textContent = `${current + 1} / ${questions.length}`;
  progressBar.style.width = `${(current + 1) / questions.length * 100}%`;
  answerOptions.replaceChildren();

  q.options.forEach(option => {
    const label = document.createElement("label");
    label.className = "option";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "answer";
    radio.value = option;
    radio.checked = selected[current] === option;
    radio.addEventListener("change", () => {
      selected[current] = option;
      errorMessage.textContent = "";
    });
    const span = document.createElement("span");
    span.textContent = option;
    label.append(radio, span);
    answerOptions.append(label);
  });

  backButton.disabled = current === 0;
  nextButton.classList.toggle("hidden", current === questions.length - 1);
  sendButton.classList.toggle("hidden", current !== questions.length - 1);
  sendButton.disabled = false;
}

function validateCurrent() {
  errorMessage.textContent = "";
  if (!nameInput.value.trim()) {
    errorMessage.textContent = "Avval ismingizni yozing.";
    nameInput.focus();
    return false;
  }
  if (!selected[current]) {
    errorMessage.textContent = "Javoblardan birini tanlang.";
    return false;
  }
  return true;
}

nextButton.addEventListener("click", () => {
  if (!validateCurrent()) return;
  current += 1;
  renderQuestion();
});

backButton.addEventListener("click", () => {
  if (current > 0) {
    current -= 1;
    errorMessage.textContent = "";
    renderQuestion();
  }
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!validateCurrent()) return;
  if (selected.some(answer => !answer)) {
    errorMessage.textContent = "Barcha savollarga javob bering.";
    return;
  }

  sendButton.disabled = true;
  sendButton.textContent = "Yuborilmoqda...";

  const payload = {
    name: nameInput.value.trim(),
    answers: questions.map((question, index) =>
      `${question.text}\nJavob: ${selected[index]}`
    )
  };

  try {
    const response = await fetch("/api/answers", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.detail || "Yuborishda xatolik yuz berdi.");
    }

    const success = document.createElement("div");
    success.className = "success";
    const symbol = document.createElement("div");
    symbol.className = "symbol";
    symbol.textContent = "💗";
    const heading = document.createElement("h2");
    heading.textContent = "Rahmat!";
    const message = document.createElement("p");
    message.textContent = "Javoblaringiz muvaffaqiyatli yuborildi.";
    success.append(symbol, heading, message);
    document.getElementById("questionArea").replaceChildren(success);
    document.querySelector(".progress-row").classList.add("hidden");
    document.querySelector(".actions").classList.add("hidden");
    document.querySelector(".privacy").textContent = "Javoblaringiz yuborildi. ❤️";
  } catch (error) {
    errorMessage.textContent = error.message;
    sendButton.disabled = false;
    sendButton.textContent = "Javoblarni yubor ❤️";
  }
});

renderQuestion();
