const state = {
    all: [],
    filtered: [],
    topic: "All Topics",
    topics: ["All Topics"],
    index: 0,
    flipped: false
};

const el = {
    card: document.getElementById("card"),
    questionText: document.getElementById("questionText"),
    answerText: document.getElementById("answerText"),
    questionTopic: document.getElementById("questionTopic"),
    answerTopic: document.getElementById("answerTopic"),
    status: document.getElementById("status"),
    prevBtn: document.getElementById("prevBtn"),
    nextBtn: document.getElementById("nextBtn"),
    flipBtn: document.getElementById("flipBtn"),
    topicSelect: document.getElementById("topicSelect"),
    errorBox: document.getElementById("errorBox")
};

function showError(msg) {
    el.errorBox.style.display = "block";
    el.errorBox.textContent = msg;
}

function hideError() {
    el.errorBox.style.display = "none";
    el.errorBox.textContent = "";
}

function normalizeQuestions(raw) {
    const out = [];

    if (!Array.isArray(raw)) return out;

    let topicOrder = 0;

    for (const group of raw) {
        const topic = group?.topic || group?.category || "General";
        const questions = Array.isArray(group?.questions) ? group.questions : [];
        let questionOrder = 0;

        for (const item of questions) {
            const question = item?.question ?? item?.q ?? "";
            const answer = item?.answer ?? item?.a ?? "";

            if (question && answer) {
                out.push({
                    question,
                    answer,
                    topic,
                    topicOrder,
                    questionOrder
                });
                questionOrder++;
            }
        }

        topicOrder++;
    }

    return out;
}

function setQuestions(cards) {
    if (!cards.length) throw new Error("No valid question/answer pairs found.");

    // Keep cards grouped by topic, then by question order within that topic.
    cards.sort((a, b) => {
        if (a.topicOrder !== b.topicOrder) return a.topicOrder - b.topicOrder;
        return a.questionOrder - b.questionOrder;
    });

    state.all = cards;
    state.topics = ["All Topics", ...new Set(cards.map(c => c.topic || "General"))];
    state.topic = "All Topics";
    state.index = 0;
    state.flipped = false;
    buildTopicSelect();
    applyFilter("All Topics");
}

function buildTopicSelect() {
    el.topicSelect.innerHTML = "";
    for (const t of state.topics) {
        const opt = document.createElement("option");
        opt.value = t;
        opt.textContent = t;
        el.topicSelect.appendChild(opt);
    }
    el.topicSelect.value = state.topic;
}

function applyFilter(topic) {
    state.topic = topic;
    state.filtered = topic === "All Topics"
        ? [...state.all]
        : state.all.filter(c => c.topic === topic);
    state.index = 0;
    state.flipped = false;
    render();
    el.card.focus();
}

function render() {
    const total = state.filtered.length;

    if (!total) {
        el.questionText.textContent = "No cards found.";
        el.answerText.textContent = "Try another topic.";
        el.questionTopic.textContent = "";
        el.answerTopic.textContent = "";
        el.status.textContent = "0 / 0";
        el.card.classList.remove("flipped");
        return;
    }

    const c = state.filtered[state.index];
    el.questionText.textContent = c.question;
    el.answerText.textContent = c.answer;
    el.questionTopic.textContent = `Topic: ${c.topic}`;
    el.answerTopic.textContent = `Topic: ${c.topic}`;
    el.status.textContent = `${state.index + 1} / ${total} (${state.topic})`;
    el.card.classList.toggle("flipped", state.flipped);
}

function nextCard() {
    if (!state.filtered.length) return;
    state.index = (state.index + 1) % state.filtered.length;
    state.flipped = false;
    render();
}

function prevCard() {
    if (!state.filtered.length) return;
    state.index = (state.index - 1 + state.filtered.length) % state.filtered.length;
    state.flipped = false;
    render();
}

function flipCard() {
    if (!state.filtered.length) return;
    state.flipped = !state.flipped;
    render();
}

async function loadQuestions() {
    hideError();
    try {
        const url = new URL("./questions.json", window.location.href);
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const raw = await res.json();
        setQuestions(normalizeQuestions(raw));
    } catch (err) {
        state.all = [];
        state.filtered = [];
        render();

        showError(
            "Failed to load questions.json.\n" +
            "This page must be opened through a local server, not file://.\n" +
            `Details: ${err.message}`
        );
    }
}

el.card.addEventListener("click", flipCard);
el.flipBtn.addEventListener("click", flipCard);
el.nextBtn.addEventListener("click", nextCard);
el.prevBtn.addEventListener("click", prevCard);
el.topicSelect.addEventListener("change", () => applyFilter(el.topicSelect.value));

document.addEventListener("keydown", (e) => {
    const tag = e.target?.tagName?.toLowerCase();

    if (tag === "select" || tag === "input" || tag === "textarea" || e.target?.isContentEditable) {
        return;
    }

    if (e.code === "Space") {
        e.preventDefault();
        flipCard();
    } else if (e.code === "ArrowRight") {
        nextCard();
    } else if (e.code === "ArrowLeft") {
        prevCard();
    }
});

render();
loadQuestions();