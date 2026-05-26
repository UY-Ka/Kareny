(function () {
  const entry = document.querySelector(".entry");
  if (!entry || !document.body.textContent.includes("ВОПРОСЫ К ТЕСТУ")) return;

  const pager = entry.querySelector(".lesson-pager");
  const pagerHtml = pager ? pager.outerHTML : "";

  const normalizeText = (value) =>
    value
      .replace(/\u00a0/g, " ")
      .replace(/[–—]/g, "-")
      .replace(/\s+/g, " ")
      .trim();

  const normalizeAnswer = (value) =>
    normalizeText(value)
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(/[.;:,\s]+/g, " ")
      .trim();

  const normalizeCode = (value) =>
    normalizeText(value)
      .toLowerCase()
      .replace(/[→-]/g, "")
      .replace(/[^a-zа-я0-9]/gi, "");

  const cleanAnswerLabel = (line) =>
    normalizeText(line)
      .replace(/^(ответы?|правильный ответ|правильная последовательность)\s*:?\s*/i, "")
      .trim();

  const sourceLines = Array.from(entry.children)
    .filter((node) => !node.classList.contains("lesson-pager"))
    .map((node) => normalizeText(node.textContent || ""))
    .filter(Boolean)
    .filter((line) => !/^ВОПРОСЫ К ТЕСТУ$/i.test(line));

  const questions = [];
  let current = null;
  let expectedNumber = 1;

  sourceLines.forEach((line) => {
    const questionMatch = line.match(/^(\d{1,2})\.\s*(.+)$/);
    if (questionMatch && Number(questionMatch[1]) === expectedNumber) {
      if (current) questions.push(current);
      current = {
        number: expectedNumber,
        title: questionMatch[2],
        lines: [],
      };
      expectedNumber += 1;
      return;
    }

    if (current) current.lines.push(line);
  });

  if (current) questions.push(current);

  const quiz = questions.map((question) => {
    const options = [];
    const body = [];
    let correctText = "";

    question.lines.forEach((line) => {
      const optionMatch = line.match(/^\(\s*([?!])\s*\)\s*(.+)$/);
      const answerLine = /^(ответы?|правильный ответ|правильная последовательность)\s*:?\s*/i.test(line);

      if (optionMatch) {
        options.push({
          text: normalizeText(optionMatch[2]),
          correct: optionMatch[1] === "!",
        });
        return;
      }

      if (answerLine) {
        correctText = cleanAnswerLabel(line);
        return;
      }

      body.push(line);
    });

    if (options.length) {
      const correctOption = options.find((option) => option.correct);
      return {
        ...question,
        type: "choice",
        options,
        correctText: correctOption ? correctOption.text : correctText,
        body,
      };
    }

    const hasLetterOptions = body.some((line) => /^[a-e]\)\s*/i.test(line));
    const hasNumberedPairs = /[1-5]\s*→|[1-5]\s*->/i.test(correctText);
    const hasSequence = /[a-e]\s*→|[a-e]\s*->/i.test(correctText);

    if (hasLetterOptions && hasSequence && !hasNumberedPairs) {
      return { ...question, type: "sequence", correctText, body };
    }

    if (hasNumberedPairs) {
      return { ...question, type: "matching", correctText, body };
    }

    return { ...question, type: "text", correctText, body };
  }).filter((question) => question.type === "choice");

  const typeLabel = {
    choice: "Выберите один ответ",
    text: "Введите ответ",
    matching: "Введите соответствие",
    sequence: "Введите последовательность",
  };

  const inputName = (question) => `question-${question.number}`;

  const renderBody = (question) => {
    if (!question.body.length) return "";
    return `<div class="quiz-context">${question.body.map((line) => `<p>${line}</p>`).join("")}</div>`;
  };

  const renderQuestion = (question) => {
    const name = inputName(question);
    const body = renderBody(question);

    if (question.type === "choice") {
      const options = question.options
        .map(
          (option, index) => `
            <label class="quiz-option">
              <input type="radio" name="${name}" value="${index}">
              <span>${option.text}</span>
            </label>
          `,
        )
        .join("");

      return `
        <section class="quiz-question" data-question="${question.number}" data-type="${question.type}">
          <div class="quiz-question-head">
            <span>${String(question.number).padStart(2, "0")}</span>
            <em>${typeLabel[question.type]}</em>
          </div>
          <h3>${question.title}</h3>
          ${body}
          <div class="quiz-options">${options}</div>
          <p class="quiz-feedback" aria-live="polite"></p>
        </section>
      `;
    }

    const placeholder =
      question.type === "matching"
        ? "Например: 1-e, 2-d, 3-c"
        : question.type === "sequence"
          ? "Например: a b c d"
          : "Ваш ответ";

    return `
      <section class="quiz-question" data-question="${question.number}" data-type="${question.type}">
        <div class="quiz-question-head">
          <span>${String(question.number).padStart(2, "0")}</span>
          <em>${typeLabel[question.type]}</em>
        </div>
        <h3>${question.title}</h3>
        ${body}
        <label class="quiz-text-answer">
          <span>${placeholder}</span>
          <input type="text" name="${name}" autocomplete="off" placeholder="${placeholder}">
        </label>
        <p class="quiz-feedback" aria-live="polite"></p>
      </section>
    `;
  };

  entry.innerHTML = `
    ${pagerHtml}
    <div class="quiz-app">
      <div class="quiz-intro">
        <div>
          <p class="eyebrow">Интерактивный тест</p>
          <h3>Проверьте знания по курсу</h3>
          <p>Ответьте на вопросы и нажмите «Завершить тест». После проверки появится результат, процент выполнения и правильные ответы.</p>
        </div>
        <div class="quiz-stats">
          <strong>${quiz.length}</strong>
          <span>вопросов</span>
        </div>
      </div>
      <form class="quiz-form" novalidate>
        ${quiz.map(renderQuestion).join("")}
        <div class="quiz-actions">
          <button class="nav-button primary" type="submit">Завершить тест</button>
          <button class="nav-button ghost" type="button" data-quiz-reset>Пройти заново</button>
        </div>
      </form>
      <section class="quiz-result" hidden aria-live="polite"></section>
    </div>
  `;

  const form = entry.querySelector(".quiz-form");
  const result = entry.querySelector(".quiz-result");
  const reset = entry.querySelector("[data-quiz-reset]");

  function getAnswer(question) {
    const name = inputName(question);
    if (question.type === "choice") {
      const selected = form.querySelector(`input[name="${name}"]:checked`);
      return selected ? selected.value : "";
    }

    return form.querySelector(`input[name="${name}"]`)?.value || "";
  }

  function checkQuestion(question, answer) {
    if (!answer) return false;

    if (question.type === "choice") {
      return Boolean(question.options[Number(answer)]?.correct);
    }

    if (question.type === "matching" || question.type === "sequence") {
      return normalizeCode(answer) === normalizeCode(question.correctText);
    }

    const typed = normalizeAnswer(answer);
    const correct = normalizeAnswer(question.correctText);
    return typed.length > 2 && (typed === correct || correct.includes(typed) || typed.includes(correct));
  }

  function markQuestion(question, answer, isCorrect) {
    const card = form.querySelector(`[data-question="${question.number}"]`);
    const feedback = card.querySelector(".quiz-feedback");
    card.classList.remove("is-correct", "is-wrong", "is-empty");

    if (!answer) {
      card.classList.add("is-empty");
      feedback.textContent = `Ответ не заполнен. Правильный ответ: ${question.correctText}`;
      return;
    }

    card.classList.add(isCorrect ? "is-correct" : "is-wrong");
    feedback.textContent = isCorrect
      ? "Верно."
      : `Неверно. Правильный ответ: ${question.correctText}`;

    if (question.type === "choice") {
      card.querySelectorAll(".quiz-option").forEach((option, index) => {
        option.classList.toggle("is-right-answer", question.options[index].correct);
        option.classList.toggle("is-user-answer", String(index) === answer);
      });
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    let correct = 0;
    let answered = 0;

    quiz.forEach((question) => {
      const answer = getAnswer(question);
      const isAnswered = Boolean(normalizeText(answer));
      const isCorrect = checkQuestion(question, answer);

      if (isAnswered) answered += 1;
      if (isCorrect) correct += 1;
      markQuestion(question, answer, isCorrect);
    });

    const percent = Math.round((correct / quiz.length) * 100);
    result.hidden = false;
    result.innerHTML = `
      <p class="eyebrow">Результат выполнения</p>
      <h3>${correct} из ${quiz.length}</h3>
      <p>Правильных ответов: ${percent}%. Заполнено вопросов: ${answered} из ${quiz.length}.</p>
    `;
    result.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  reset.addEventListener("click", () => {
    form.reset();
    result.hidden = true;
    form.querySelectorAll(".quiz-question").forEach((card) => {
      card.classList.remove("is-correct", "is-wrong", "is-empty");
      card.querySelector(".quiz-feedback").textContent = "";
      card.querySelectorAll(".quiz-option").forEach((option) => {
        option.classList.remove("is-right-answer", "is-user-answer");
      });
    });
    entry.querySelector(".quiz-app").scrollIntoView({ behavior: "smooth", block: "start" });
  });
})();
