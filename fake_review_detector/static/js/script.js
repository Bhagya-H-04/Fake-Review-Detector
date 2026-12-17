document.addEventListener("DOMContentLoaded", function () {
    // 1. Dark Mode Toggle with localStorage persistence
    const htmlEl = document.documentElement;
    const toggleBtn = document.getElementById("darkModeToggle");
    const themeIcon = document.getElementById("themeIcon");

    function applyTheme(theme) {
        htmlEl.setAttribute("data-bs-theme", theme);
        if (themeIcon) {
            themeIcon.className = theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
        }
        localStorage.setItem("verireview_theme", theme);
    }

    const savedTheme = localStorage.getItem("verireview_theme") || "light";
    applyTheme(savedTheme);

    if (toggleBtn) {
        toggleBtn.addEventListener("click", function () {
            const current = htmlEl.getAttribute("data-bs-theme") === "dark" ? "dark" : "light";
            applyTheme(current === "dark" ? "light" : "dark");
        });
    }

    // 2. Hero Typing Effect
    const typingEl = document.getElementById("typingText");
    if (typingEl) {
        const phrases = [
            "TF-IDF Vectorization + Logistic Regression",
            "Real-Time Trust Score & Spam Detection",
            "Suspicious Phrase Highlighting & Sentiment Analysis"
        ];
        let phraseIdx = 0;
        let charIdx = 0;
        let deleting = false;

        function typeLoop() {
            const currentPhrase = phrases[phraseIdx];
            if (!deleting) {
                typingEl.textContent = currentPhrase.slice(0, charIdx + 1);
                charIdx++;
                if (charIdx === currentPhrase.length) {
                    deleting = true;
                    setTimeout(typeLoop, 1800);
                    return;
                }
            } else {
                typingEl.textContent = currentPhrase.slice(0, charIdx - 1);
                charIdx--;
                if (charIdx === 0) {
                    deleting = false;
                    phraseIdx = (phraseIdx + 1) % phrases.length;
                }
            }
            setTimeout(typeLoop, deleting ? 28 : 48);
        }
        typeLoop();
    }

    // 3. Detect Form Validation, Sample Presets & Loading Spinner
    const detectForm = document.getElementById("detectForm");
    const reviewInput = document.getElementById("reviewInput");
    const liveCharCount = document.getElementById("liveCharCount");
    const formError = document.getElementById("formError");
    const btnText = document.getElementById("btnText");
    const btnSpinner = document.getElementById("btnSpinner");
    const analyzeBtn = document.getElementById("analyzeBtn");
    const clearBtn = document.getElementById("clearBtn");

    if (reviewInput && liveCharCount) {
        reviewInput.addEventListener("input", function () {
            liveCharCount.textContent = String(reviewInput.value.length);
            if (formError && reviewInput.value.trim().length >= 5) {
                formError.classList.add("d-none");
            }
        });
    }

    document.querySelectorAll(".sample-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
            if (reviewInput) {
                reviewInput.value = btn.getAttribute("data-sample") || "";
                liveCharCount.textContent = String(reviewInput.value.length);
                if (formError) formError.classList.add("d-none");
            }
        });
    });

    if (clearBtn && reviewInput) {
        clearBtn.addEventListener("click", function () {
            reviewInput.value = "";
            if (liveCharCount) liveCharCount.textContent = "0";
            if (formError) formError.classList.add("d-none");
        });
    }

    if (detectForm && reviewInput) {
        detectForm.addEventListener("submit", function (e) {
            if (reviewInput.value.trim().length < 5) {
                e.preventDefault();
                if (formError) formError.classList.remove("d-none");
                reviewInput.focus();
                return;
            }
            if (btnText && btnSpinner && analyzeBtn) {
                btnText.classList.add("d-none");
                btnSpinner.classList.remove("d-none");
                analyzeBtn.disabled = true;
            }
        });
    }

    // 4. Dashboard Counter Animation
    document.querySelectorAll(".counter-value").forEach(function (el) {
        const target = parseInt(el.getAttribute("data-target") || "0", 10);
        if (isNaN(target) || target === 0) return;
        let current = 0;
        const step = Math.max(1, Math.ceil(target / 24));
        const timer = setInterval(function () {
            current += step;
            if (current >= target) {
                el.textContent = String(target);
                clearInterval(timer);
            } else {
                el.textContent = String(current);
            }
        }, 25);
    });

    // 5. History Table Live Search
    const searchInput = document.getElementById("historySearch");
    const historyTable = document.getElementById("historyTable");
    const visibleCount = document.getElementById("visibleCount");

    if (searchInput && historyTable) {
        searchInput.addEventListener("input", function () {
            const query = searchInput.value.toLowerCase().trim();
            const rows = historyTable.querySelectorAll("tbody tr");
            let count = 0;
            rows.forEach(function (row) {
                const text = row.textContent.toLowerCase();
                const match = text.includes(query);
                row.style.display = match ? "" : "none";
                if (match) count++;
            });
            if (visibleCount) visibleCount.textContent = String(count);
        });
    }
});
