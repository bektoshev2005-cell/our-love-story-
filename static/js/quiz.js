(() => {
  "use strict";

  const form = document.getElementById("quizForm");
  const nameInput = document.getElementById("personName");
  const questionArea = document.getElementById("questionArea");
  const stepLabel = document.getElementById("stepLabel");
  const progressCaption = document.getElementById("progressCaption");
  const progressBar = document.getElementById("progressBar");
  const progressTrack = document.getElementById("progressTrack");
  const backButton = document.getElementById("backButton");
  const nextButton = document.getElementById("nextButton");
  const sendButton = document.getElementById("sendButton");
  const actions = document.getElementById("actions");
  const errorMessage = document.getElementById("errorMessage");
  const websiteInput = document.getElementById("website");

  const state = {
    questions: [],
    currentIndex: 0,
    answers: new Map(),
    submitting: false,
  };

  const captions = ["Tanishuv", "Yoqimli tanlov", "Tasavvur qiling", "Musiqa kayfiyati", "Muhim fazilat", "Yakuniy savol"];

  function showError(message = "") {
    errorMessage.textContent = message;
  }

  function renderQuestion() {
    const question = state.questions[state.currentIndex];
    if (!question) return;

    stepLabel.textContent = `${state.currentIndex + 1} / ${state.questions.length}`;
    progressCaption.textContent = captions[state.currentIndex] || "Davom etamiz";
    progressBar.style.width = `${((state.currentIndex + 1) / state.questions.length) * 100}%`;
    progressTrack.setAttribute("aria-valuemax", String(state.questions.length));
    progressTrack.setAttribute("aria-valuenow", String(state.currentIndex + 1));
    questionArea.replaceChildren();

    const heading = document.createElement("h2");
    heading.className = "question-title";
    heading.textContent = question.text;

    const emoji = document.createElement("span");
    emoji.className = "question-emoji";
    emoji.textContent = question.emoji || "💗";
    emoji.setAttribute("aria-hidden", "true");

    const options = document.createElement("div");
    options.className = "options-list";
    options.setAttribute("role", "radiogroup");
    options.setAttribute("aria-label", question.text);

    question.options.forEach((option, optionIndex) => {
      const label = document.createElement("label");
      label.className = "option-card";

      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `answer-${question.id}`;
      radio.value = option;
      radio.checked = state.answers.get(question.id) === option;
      radio.addEventListener("change", () => {
        state.answers.set(question.id, option);
        showError();
        nextButton.disabled = !nameInput.value.trim();
        sendButton.disabled = !nameInput.value.trim() || state.submitting;
        options.querySelectorAll(".option-card").forEach((item) => {
          item.classList.toggle("is-selected", item === label);
        });
      });

      const marker = document.createElement("span");
      marker.className = "option-marker";
      marker.textContent = String.fromCharCode(65 + optionIndex);

      const text = document.createElement("span");
      text.className = "option-text";
      text.textContent = option;

      label.classList.toggle("is-selected", radio.checked);
      label.append(radio, marker, text);
      options.append(label);
    });

    const prompt = document.createElement("p");
    prompt.className = "question-hint";
    prompt.textContent = "O‘zingizga eng yaqin javobni tanlang.";

    questionArea.append(emoji, heading, options, prompt);
    backButton.disabled = state.currentIndex === 0 || state.submitting;
    nextButton.classList.toggle("is-hidden", state.currentIndex === state.questions.length - 1);
    sendButton.classList.toggle("is-hidden", state.currentIndex !== state.questions.length - 1);
    nextButton.disabled = !nameInput.value.trim() || !state.answers.has(question.id);
    sendButton.disabled = !nameInput.value.trim() || !state.answers.has(question.id) || state.submitting;
  }

  function validateCurrentStep() {
    if (nameInput.value.trim().length < 2) {
      showError("Davom etish uchun ismingizni kiriting.");
      nameInput.focus();
      return false;
    }
    const question = state.questions[state.currentIndex];
    if (!state.answers.has(question.id)) {
      showError("Iltimos, javoblardan birini tanlang.");
      return false;
    }
    showError();
    return true;
  }

  function showSuccess() {
    const success = document.createElement("div");
    success.className = "success-panel";

    const icon = document.createElement("div");
    icon.className = "success-icon";
    icon.textContent = "💗";

    const heading = document.createElement("h2");
    heading.textContent = "Rahmat!";

    const message = document.createElement("p");
    message.textContent = "Javoblaringiz muvaffaqiyatli yuborildi. Kuningiz yanada chiroyli o‘tsin!";

    success.append(icon, heading, message);
    questionArea.replaceChildren(success);
    document.querySelector(".progress-meta")?.classList.add("is-hidden");
    progressTrack.classList.add("is-hidden");
    actions.classList.add("is-hidden");
    document.querySelector(".privacy-note").textContent = "Javoblaringiz qabul qilindi. Eʼtiboringiz uchun rahmat! ❤️";
  }

  async function loadQuestions() {
    try {
      const response = await fetch("/api/questions", { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Savollarni yuklab bo‘lmadi.");
      const data = await response.json();
      if (!Array.isArray(data.questions) || data.questions.length === 0) throw new Error("Savollar topilmadi.");
      state.questions = data.questions;
      renderQuestion();
    } catch (error) {
      questionArea.textContent = error.message || "Sahifani yangilab ko‘ring.";
      showError("Savollarni yuklashda xatolik yuz berdi.");
    }
  }

  nameInput.addEventListener("input", () => {
    showError();
    const question = state.questions[state.currentIndex];
    const hasAnswer = question && state.answers.has(question.id);
    nextButton.disabled = nameInput.value.trim().length < 2 || !hasAnswer;
    sendButton.disabled = nameInput.value.trim().length < 2 || !hasAnswer || state.submitting;
  });

  nextButton.addEventListener("click", () => {
    if (!validateCurrentStep()) return;
    state.currentIndex += 1;
    renderQuestion();
  });

  backButton.addEventListener("click", () => {
    if (state.currentIndex <= 0 || state.submitting) return;
    state.currentIndex -= 1;
    showError();
    renderQuestion();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (state.submitting || !validateCurrentStep()) return;

    const consent = document.getElementById("privacyConsent");
    if (!consent || !consent.checked) {
      showError("Javoblaringiz Telegram orqali yuborilishiga rozilik belgilang.");
      consent?.focus();
      return;
    }
    if (state.answers.size !== state.questions.length) {
      showError("Barcha savollarga javob berilmagan.");
      return;
    }

    state.submitting = true;
    sendButton.disabled = true;
    sendButton.innerHTML = '<span class="button-spinner"></span> Yuborilmoqda...';
    backButton.disabled = true;

    const payload = {
      name: nameInput.value.trim(),
      answers: state.questions.map((question) => ({
        question_id: question.id,
        answer: state.answers.get(question.id),
      })),
      consent: consent.checked,
      website: websiteInput.value,
    };

    try {
      const response = await fetch("/api/answers", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.detail || "Yuborishda xatolik yuz berdi.");
      showSuccess();
    } catch (error) {
      showError(error.message || "Internet aloqasini tekshirib, qayta urinib ko‘ring.");
      state.submitting = false;
      sendButton.disabled = false;
      sendButton.textContent = "Javoblarni yuborish ♥";
      backButton.disabled = false;
    }
  });

  loadQuestions();
})();
