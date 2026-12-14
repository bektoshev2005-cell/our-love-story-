(() => {
  "use strict";
  const questions = [
    { emoji: "😊", text: "Bugun kayfiyatingiz qanday?", options: ["Ajoyib", "Yaxshi", "Oddiy", "Biroz charchaganman"] },
    { emoji: "🎁", text: "Qanday sovg‘a sizni ko‘proq xursand qiladi?", options: ["Gul", "Shirinlik", "Kutilmagan syurpriz", "Samimiy maktub"] },
    { emoji: "🌷", text: "Bo‘sh vaqtingizni qanday o‘tkazishni yoqtirasiz?", options: ["Sayr qilish", "Film ko‘rish", "Suhbatlashish", "Kitob o‘qish"] },
    { emoji: "❤️", text: "Yana shunday savollarga javob berishni xohlaysizmi?", options: ["Albatta!", "Ha, qiziqarli ekan", "Keyinroq"] }
  ];
  const captions = ["Kayfiyat", "Kichik syurpriz", "Bo‘sh vaqt", "Yakuniy savol"];
  const state = { index: 0, answers: Array(questions.length).fill("") };
  const $ = (id) => document.getElementById(id);
  const welcome = $("welcomeScreen"), quiz = $("quizScreen"), result = $("resultScreen");
  const name = $("personName"), error = $("errorMessage"), welcomeError = $("welcomeError");

  function render() {
    const q = questions[state.index];
    $("stepLabel").textContent = `${state.index + 1} / ${questions.length}`;
    $("stepCaption").textContent = captions[state.index];
    $("progressBar").style.width = `${(state.index + 1) / questions.length * 100}%`;
    $("questionEmoji").textContent = q.emoji;
    $("questionText").textContent = q.text;
    const list = $("answerOptions");
    list.replaceChildren();
    q.options.forEach((option, i) => {
      const label = document.createElement("label");
      label.className = "option" + (state.answers[state.index] === option ? " selected" : "");
      const input = document.createElement("input");
      input.type = "radio"; input.name = "answer"; input.value = option;
      input.checked = state.answers[state.index] === option;
      input.addEventListener("change", () => {
        state.answers[state.index] = option;
        error.textContent = "";
        list.querySelectorAll(".option").forEach(el => el.classList.remove("selected"));
        label.classList.add("selected");
      });
      const marker = document.createElement("span");
      marker.className = "option-marker"; marker.textContent = String.fromCharCode(65 + i);
      const text = document.createElement("span");
      text.className = "option-text"; text.textContent = option;
      label.append(input, marker, text); list.append(label);
    });
    $("backButton").disabled = state.index === 0;
    $("nextButton").classList.toggle("hidden", state.index === questions.length - 1);
    $("finishButton").classList.toggle("hidden", state.index !== questions.length - 1);
    error.textContent = "";
  }

  function validate() {
    if (name.value.trim().length < 2) {
      error.textContent = "Avval ismingizni yozing.";
      name.focus(); return false;
    }
    if (!state.answers[state.index]) {
      error.textContent = "Javoblardan birini tanlang."; return false;
    }
    error.textContent = ""; return true;
  }

  $("startButton").addEventListener("click", () => {
    if (name.value.trim().length < 2) {
      welcomeError.textContent = "Ismingizni kiriting (kamida 2 ta harf).";
      name.focus(); return;
    }
    welcomeError.textContent = ""; welcome.classList.add("hidden"); quiz.classList.remove("hidden"); render();
  });
  $("nextButton").addEventListener("click", () => {
    if (!validate()) return;
    state.index++; render();
  });
  $("backButton").addEventListener("click", () => {
    if (state.index > 0) { state.index--; render(); }
  });
  $("finishButton").addEventListener("click", () => {
    if (!validate()) return;
    if (state.answers.some(answer => !answer)) {
      error.textContent = "Barcha savollarga javob bering."; return;
    }
    const person = name.value.trim();
    $("resultName").textContent = person;
    const summary = $("answerSummary");
    summary.replaceChildren();
    questions.forEach((q, i) => {
      const item = document.createElement("div"); item.className = "summary-item";
      const question = document.createElement("div"); question.className = "summary-question"; question.textContent = q.text;
      const answer = document.createElement("div"); answer.className = "summary-answer"; answer.textContent = state.answers[i];
      item.append(question, answer); summary.append(item);
    });
    const shareText = ["💗 Our Love Story — javoblar", `Ism: ${person}`, "", ...questions.flatMap((q,i) => [q.text, `Javob: ${state.answers[i]}`, ""])].join("\n");
    const shareUrl = "https://t.me/share/url?url=" + encodeURIComponent("https://bektoshev2005-cell.github.io/our-love-story-/") + "&text=" + encodeURIComponent(shareText);
    $("telegramShare").href = shareUrl;
    $("copyButton").dataset.copyText = shareText;
    quiz.classList.add("hidden"); result.classList.remove("hidden");
  });
  $("copyButton").addEventListener("click", async () => {
    const text = $("copyButton").dataset.copyText || "";
    try {
      await navigator.clipboard.writeText(text);
      $("copyStatus").textContent = "Javoblar nusxalandi. ❤️";
    } catch (_) {
      $("copyStatus").textContent = "Nusxalash imkoni bo‘lmadi. Telegram tugmasidan foydalaning.";
    }
  });
})();
