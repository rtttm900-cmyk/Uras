/* ============================================================
   CHESS ARENA
   MAIN APPLICATION CONTROLLER
   FILE: Chess.js
   VERSION: 1.0
   RESPONSIBILITY: Application management and module integration
============================================================ */

"use strict";

(() => {

    /* ========================================================
       1. APPLICATION CONFIGURATION
    ======================================================== */

    const CONFIG = Object.freeze({
        name: "Chess Arena",
        version: "1.0.0",
        storageKey: "chessArenaData",
        defaultRating: 1200,
        defaultDifficulty: 1,
        updateInterval: 1000,
        boardSize: 8
    });

    /* ========================================================
       2. APPLICATION MODULES
    ======================================================== */

    const Modules = {
        Engine: () => window.ChessEngine,
        AI: () => window.ChessAI,
        Analysis: () => window.ChessAnalysis,
        Training: () => window.ChessTraining,
        Sound: () => window.ChessSound,
        Stats: () => window.ChessStats,
        Storage: () => window.ChessStorage
    };

    /* ========================================================
       3. APPLICATION STATE
    ======================================================== */

    const State = {
        initialized: false,

        game: null,

        mode: "local",

        selectedSquare: null,

        legalMoves: [],

        playerColor: "white",

        difficulty: CONFIG.defaultDifficulty,

        soundEnabled: true,

        currentPage: "home",

        boardFlipped: false,

        gameStarted: false,

        gameEnded: false,

        startTime: null,

        elapsedSeconds: 0,

        timer: null,

        moveHistory: [],

        lastMove: null,

        aiThinking: false,

        promotionPending: false
    };

    /* ========================================================
       4. DOM ELEMENTS
    ======================================================== */

    const DOM = {};

    function cacheDOM() {

        const ids = [
            "app",
            "mainHeader",
            "mainContent",
            "sidebar",
            "pageContent",
            "chessBoard",
            "gameStatus",
            "gameDuration",
            "moveCount",
            "moveHistory",
            "newGameBtn",
            "undoMoveBtn",
            "flipBoardBtn",
            "hintBtn",
            "resignBtn",
            "soundToggle",
            "themeToggle",
            "aiDifficulty",
            "playerColor",
            "startComputerGame",
            "trainingContent",
            "analysisContent",
            "historyContent",
            "statsContent",
            "settingsContent"
        ];

        ids.forEach(id => {
            DOM[id] = document.getElementById(id);
        });

    }

    function getElement(id) {
        return document.getElementById(id);
    }

    /* ========================================================
       5. MODULE VALIDATION
    ======================================================== */

    function validateModules() {

        const required = [
            "Engine",
            "AI",
            "Analysis",
            "Training",
            "Sound",
            "Stats",
            "Storage"
        ];

        const missing = required.filter(name => !Modules[name]());

        if (missing.length) {
            console.error(
                "[Chess Arena] Missing modules:",
                missing
            );

            return false;
        }

        const engine = Modules.Engine();

        const requiredEngineMethods = [
            "createGame",
            "getBoard",
            "getLegalMoves",
            "makeMove",
            "undoMove",
            "getStatus",
            "getHistory"
        ];

        const invalid = requiredEngineMethods.filter(
            method => typeof engine[method] !== "function"
        );

        if (invalid.length) {
            console.error(
                "[Chess Arena] Invalid Engine API:",
                invalid
            );

            return false;
        }

        return true;
    }

    /* ========================================================
       6. APPLICATION INITIALIZATION
    ======================================================== */

    function initialize() {

        if (State.initialized) return;

        cacheDOM();

        bindNavigation();
        bindHeaderActions();
        bindGameActions();
        bindComputerControls();

        loadSettings();

        if (!validateModules()) {
            showApplicationError(
                "تعذر تشغيل اللعبة. بعض الملفات لم تكتمل برمجتها أو لم يتم ربطها بشكل صحيح."
            );
            return;
        }

        initializeGame();

        restoreSavedData();

        startApplicationTimer();

        State.initialized = true;

        navigateTo("home");

        console.info(
            `[${CONFIG.name}] Version ${CONFIG.version} initialized successfully.`
        );

    }

    /* ========================================================
       7. APPLICATION ERROR HANDLING
    ======================================================== */

    function showApplicationError(message) {

        if (DOM.gameStatus) {
            DOM.gameStatus.textContent = message;
        }

        if (DOM.chessBoard) {
            DOM.chessBoard.innerHTML = `
                <div class="application-error">
                    <h3>تعذر تشغيل الشطرنج</h3>
                    <p>${escapeHTML(message)}</p>
                </div>
            `;
        }

    }

    function escapeHTML(value) {

        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);

    }

    /* ========================================================
       8. NAVIGATION SYSTEM
    ======================================================== */

    function bindNavigation() {

        document.querySelectorAll("[data-page]").forEach(button => {

            button.addEventListener("click", () => {

                const page = button.dataset.page;

                if (page) {
                    navigateTo(page);
                }

            });

        });

    }

    function navigateTo(page) {

        const pageMap = {
            home: "homePage",
            play: "playPage",
            computer: "computerPage",
            training: "trainingPage",
            analysis: "analysisPage",
            history: "historyPage",
            stats: "statsPage",
            settings: "settingsPage"
        };

        if (!pageMap[page]) {
            console.warn("Unknown page:", page);
            return;
        }

        State.currentPage = page;

        Object.values(pageMap).forEach(id => {

            const element = getElement(id);

            if (element) {
                element.hidden = true;
            }

        });

        const target = getElement(pageMap[page]);

        if (target) {
            target.hidden = false;
        }

        document.querySelectorAll("[data-page]").forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.page === page
            );

        });

        renderPage(page);

    }

    function renderPage(page) {

        switch (page) {

            case "play":
            case "computer":
                renderBoard();
                updateGameInterface();
                break;

            case "training":
                renderTraining();
                break;

            case "analysis":
                renderAnalysis();
                break;

            case "history":
                renderHistory();
                break;

            case "stats":
                renderStats();
                break;

            case "settings":
                renderSettings();
                break;

        }

    }

    /* ========================================================
       9. HEADER ACTIONS
    ======================================================== */

    function bindHeaderActions() {

        if (DOM.soundToggle) {

            DOM.soundToggle.addEventListener("click", toggleSound);

        }

        if (DOM.themeToggle) {

            DOM.themeToggle.addEventListener("click", toggleTheme);

        }

    }

    function toggleSound() {

        State.soundEnabled = !State.soundEnabled;

        if (DOM.soundToggle) {
            DOM.soundToggle.textContent =
                State.soundEnabled ? "🔊" : "🔇";
        }

        saveSettings();

    }

    function toggleTheme() {

        document.body.classList.toggle("light-theme");

        const light = document.body.classList.contains("light-theme");

        if (DOM.themeToggle) {
            DOM.themeToggle.textContent = light ? "☀️" : "🌙";
        }

        saveSettings();

    }

    /* ========================================================
       10. GAME INITIALIZATION
    ======================================================== */

    function initializeGame() {

        const engine = Modules.Engine();

        State.game = engine.createGame();

        State.selectedSquare = null;

        State.legalMoves = [];

        State.moveHistory = [];

        State.lastMove = null;

        State.gameStarted = false;

        State.gameEnded = false;

        State.elapsedSeconds = 0;

        State.startTime = null;

        State.promotionPending = false;

        stopGameTimer();

        renderBoard();

        updateGameInterface();

    }

    /* ========================================================
       11. GAME ACTIONS
    ======================================================== */

    function bindGameActions() {

        if (DOM.newGameBtn) {
            DOM.newGameBtn.addEventListener(
                "click",
                startNewGame
            );
        }

        if (DOM.undoMoveBtn) {
            DOM.undoMoveBtn.addEventListener(
                "click",
                undoMove
            );
        }

        if (DOM.flipBoardBtn) {
            DOM.flipBoardBtn.addEventListener(
                "click",
                flipBoard
            );
        }

        if (DOM.hintBtn) {
            DOM.hintBtn.addEventListener(
                "click",
                requestHint
            );
        }

        if (DOM.resignBtn) {
            DOM.resignBtn.addEventListener(
                "click",
                resignGame
            );
        }

    }

    function startNewGame() {

        if (
            State.gameStarted &&
            !State.gameEnded &&
            !window.confirm("هل تريد بدء مباراة جديدة؟")
        ) {
            return;
        }

        stopGameTimer();

        State.mode = "local";

        initializeGame();

        navigateTo("play");

    }

    function undoMove() {

        if (!State.game || State.gameEnded) return;

        const engine = Modules.Engine();

        const success = engine.undoMove(State.game);

        if (!success) return;

        State.selectedSquare = null;

        State.lastMove = null;

        State.legalMoves = [];

        State.gameEnded = false;

        State.moveHistory = engine.getHistory(State.game);

        updateGameInterface();

        renderBoard();

        saveGame();

    }

    function flipBoard() {

        State.boardFlipped = !State.boardFlipped;

        renderBoard();

    }

    function resignGame() {

        if (!State.game || State.gameEnded) return;

        if (!window.confirm("هل تريد إنهاء المباراة؟")) {
            return;
        }

        State.gameEnded = true;

        stopGameTimer();

        updateStatus("تم إنهاء المباراة.");

        recordGameResult("resigned");

    }

    /* ========================================================
       12. COMPUTER CONTROLS
    ======================================================== */

    function bindComputerControls() {

        if (!DOM.startComputerGame) return;

        DOM.startComputerGame.addEventListener(
            "click",
            startComputerGame
        );

    }

    function startComputerGame() {

        const difficulty = DOM.aiDifficulty
            ? Number(DOM.aiDifficulty.value)
            : 1;

        const color = DOM.playerColor
            ? DOM.playerColor.value
            : "white";

        if (![1, 2, 3, 4].includes(difficulty)) {
            updateStatus("مستوى الصعوبة غير صالح.");
            return;
        }

        if (!["white", "black", "random"].includes(color)) {
            updateStatus("لون القطع غير صالح.");
            return;
        }

        stopGameTimer();

        State.mode = "computer";

        State.difficulty = difficulty;

        State.playerColor = color === "random"
            ? Math.random() < 0.5 ? "white" : "black"
            : color;

        initializeGame();

        State.mode = "computer";

        navigateTo("play");

        if (State.playerColor === "black") {
            requestComputerMove();
        }

    }

    /* ========================================================
       13. BOARD RENDERING
    ======================================================== */

    const PIECES = {
        wK: "♔",
        wQ: "♕",
        wR: "♖",
        wB: "♗",
        wN: "♘",
        wP: "♙",

        bK: "♚",
        bQ: "♛",
        bR: "♜",
        bB: "♝",
        bN: "♞",
        bP: "♟"
    };

    function renderBoard() {

        if (!DOM.chessBoard || !State.game) return;

        const engine = Modules.Engine();

        const board = engine.getBoard(State.game);

        if (!Array.isArray(board) || board.length !== 8) {
            showApplicationError("بيانات الرقعة غير صالحة.");
            return;
        }

        DOM.chessBoard.innerHTML = "";

        const rows = [];

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                rows.push({
                    row,
                    col,
                    square: String.fromCharCode(97 + col) + (8 - row)
                });
            }
        }

        if (State.boardFlipped) {
            rows.reverse();
        }

        rows.forEach(item => {

            const { row, col, square } = item;

            const piece = board[row]?.[col] || null;

            const cell = document.createElement("div");

            cell.className =
                "chess-square " +
                ((row + col) % 2 === 0 ? "light" : "dark");

            cell.dataset.square = square;

            cell.setAttribute("role", "gridcell");

            cell.setAttribute(
                "aria-label",
                `مربع ${square}`
            );

            if (State.selectedSquare === square) {
                cell.classList.add("selected");
            }

            if (
                State.lastMove &&
                (
                    State.lastMove.from === square ||
                    State.lastMove.to === square
                )
            ) {
                cell.classList.add("last-move");
            }

            if (piece) {

                const pieceElement = document.createElement("span");

                pieceElement.className = "chess-piece";

                pieceElement.textContent =
                    PIECES[piece] || "";

                pieceElement.dataset.piece = piece;

                cell.appendChild(pieceElement);

            }

            if (State.legalMoves.some(move => move.to === square)) {

                const indicator = document.createElement("span");

                indicator.className =
                    piece ? "capture-indicator" : "move-indicator";

                cell.appendChild(indicator);

            }

            cell.addEventListener("click", () => {
                handleSquareClick(square);
            });

            DOM.chessBoard.appendChild(cell);

        });

    }

    /* ========================================================
       14. BOARD INTERACTION
    ======================================================== */

    function handleSquareClick(square) {

        if (
            !State.game ||
            State.gameEnded ||
            State.aiThinking ||
            State.promotionPending
        ) {
            return;
        }

        if (
            State.mode === "computer" &&
            !isPlayerTurn()
        ) {
            return;
        }

        const engine = Modules.Engine();

        const moves = engine.getLegalMoves(State.game);

        if (State.selectedSquare) {

            const matching = moves.filter(move =>
                move.from === State.selectedSquare &&
                move.to === square
            );

            if (matching.length) {

                if (matching.length > 1) {
                    handlePromotion(matching);
                } else {
                    executeMove(matching[0]);
                }

                return;

            }

        }

        const hasPiece = getPieceAt(square);

        if (hasPiece && isCurrentPlayerPiece(hasPiece)) {

            State.selectedSquare = square;

            State.legalMoves = moves.filter(
                move => move.from === square
            );

            playSound("select");

            renderBoard();

            return;

        }

        State.selectedSquare = null;

        State.legalMoves = [];

        renderBoard();

    }

    function getPieceAt(square) {

        const board = Modules.Engine().getBoard(State.game);

        const file = square.charCodeAt(0) - 97;

        const rank = 8 - Number(square[1]);

        return board[rank]?.[file] || null;

    }

    function isCurrentPlayerPiece(piece) {

        const turn = Modules.Engine().getStatus(State.game).turn;

        return piece.startsWith(turn === "white" ? "w" : "b");

    }

    function isPlayerTurn() {

        const status = Modules.Engine().getStatus(State.game);

        return status.turn === State.playerColor;

    }

    /* ========================================================
       15. PROMOTION
    ======================================================== */

    function handlePromotion(moves) {

        const promotionMoves = moves.filter(
            move => move.promotion
        );

        if (!promotionMoves.length) return;

        State.promotionPending = true;

        const choices = {
            q: "وزير",
            r: "قلعة",
            b: "فيل",
            n: "حصان"
        };

        const wrapper = document.createElement("div");

        wrapper.className = "promotion-dialog";

        const title = document.createElement("h3");

        title.textContent = "اختر قطعة الترقية";

        wrapper.appendChild(title);

        promotionMoves.forEach(move => {

            const button = document.createElement("button");

            button.textContent =
                choices[move.promotion] || move.promotion;

            button.addEventListener("click", () => {

                wrapper.remove();

                State.promotionPending = false;

                executeMove(move);

            });

            wrapper.appendChild(button);

        });

        const cancel = document.createElement("button");

        cancel.textContent = "إلغاء";

        cancel.addEventListener("click", () => {

            wrapper.remove();

            State.promotionPending = false;

        });

        wrapper.appendChild(cancel);

        DOM.pageContent.appendChild(wrapper);

    }

    /* ========================================================
       16. MOVE EXECUTION
    ======================================================== */

    function executeMove(move) {

        if (State.gameEnded || !State.game) return;

        const engine = Modules.Engine();

        const result = engine.makeMove(
            State.game,
            move
        );

        if (!result || result.ok !== true) {

            console.warn("Move rejected:", move);

            return;

        }

        if (!State.gameStarted) {

            State.gameStarted = true;

            State.startTime = Date.now();

            startGameTimer();

        }

        State.lastMove = {
            from: move.from,
            to: move.to
        };

        State.selectedSquare = null;

        State.legalMoves = [];

        State.moveHistory = engine.getHistory(State.game);

        playSound("move");

        updateGameInterface();

        renderBoard();

        saveGame();

        checkGameEnd();

        if (
            !State.gameEnded &&
            State.mode === "computer"
        ) {
            if (!isPlayerTurn()) {
                requestComputerMove();
            }
        }

    }

    /* ========================================================
       17. COMPUTER MOVE
    ======================================================== */

    async function requestComputerMove() {

        if (
            State.gameEnded ||
            State.aiThinking ||
            State.mode !== "computer"
        ) {
            return;
        }

        const ai = Modules.AI();

        if (typeof ai.chooseMove !== "function") {
            updateStatus("محرك الروبوت غير جاهز.");
            return;
        }

        State.aiThinking = true;

        updateStatus("الروبوت يفكر...");

        try {

            await new Promise(resolve =>
                setTimeout(resolve, 350)
            );

            const result = await ai.chooseMove(
                State.game,
                State.difficulty
            );

            if (!result || result.ok !== true || !result.move) {
                console.warn("AI could not select a move:", result && result.error);
                checkGameEnd();
                if (!State.gameEnded) updateStatus("تعذر على الروبوت اختيار نقلة.");
                return;
            }

            executeMove(result.move);

        } catch (error) {

            console.error("AI error:", error);

            updateStatus("حدث خطأ أثناء تفكير الروبوت.");

        } finally {

            State.aiThinking = false;

        }

    }

    /* ========================================================
       18. GAME STATUS
    ======================================================== */

    function checkGameEnd() {

        if (!State.game) return;

        const status = Modules.Engine().getStatus(
            State.game
        );

        if (status.over) {

            State.gameEnded = true;

            stopGameTimer();

            updateStatus(status.message);

            playSound("gameEnd");

            recordGameResult(
                status.checkmate ? "checkmate" : "draw"
            );

            return;

        }

        updateStatus(status.message);

    }

    function updateStatus(message) {

        if (DOM.gameStatus) {
            DOM.gameStatus.textContent = message;
        }

    }

    /* ========================================================
       19. GAME INTERFACE
    ======================================================== */

    function updateGameInterface() {

        if (!State.game) return;

        const engine = Modules.Engine();

        const history = engine.getHistory(State.game);

        State.moveHistory = history;

        if (DOM.moveCount) {
            DOM.moveCount.textContent = history.length;
        }

        if (DOM.moveHistory) {

            DOM.moveHistory.innerHTML = "";

            history.forEach((move, index) => {

                const item = document.createElement("div");

                item.className = "history-entry";

                item.textContent =
                    `${index + 1}. ${move.san || move.notation || move.from + " → " + move.to}`;

                DOM.moveHistory.appendChild(item);

            });

        }

        const status = engine.getStatus(State.game);

        updateStatus(status.message);

        if (DOM.undoMoveBtn) {
            DOM.undoMoveBtn.disabled = history.length === 0;
        }

    }

    /* ========================================================
       20. GAME TIMER
    ======================================================== */

    function startApplicationTimer() {

        stopGameTimer();

    }

    function startGameTimer() {

        if (State.timer) return;

        State.timer = window.setInterval(() => {

            if (
                !State.gameStarted ||
                State.gameEnded
            ) {
                return;
            }

            if (State.startTime) {

                State.elapsedSeconds =
                    Math.floor(
                        (Date.now() - State.startTime) / 1000
                    );

            }

            updateDuration();

        }, CONFIG.updateInterval);

    }

    function stopGameTimer() {

        if (State.timer) {

            clearInterval(State.timer);

            State.timer = null;

        }

    }

    function updateDuration() {

        if (!DOM.gameDuration) return;

        const minutes = Math.floor(
            State.elapsedSeconds / 60
        );

        const seconds = State.elapsedSeconds % 60;

        DOM.gameDuration.textContent =
            String(minutes).padStart(2, "0") +
            ":" +
            String(seconds).padStart(2, "0");

    }

    /* ========================================================
       21. HINT SYSTEM
    ======================================================== */

    async function requestHint() {

        if (!State.game || State.gameEnded) return;

        const analysis = Modules.Analysis();

        if (typeof analysis.getHint !== "function") {

            updateStatus("نظام التلميحات غير جاهز.");

            return;

        }

        try {

            const hint = await analysis.getHint(State.game);

            if (hint) {

                State.selectedSquare = hint.from;

                State.legalMoves =
                    Modules.Engine()
                        .getLegalMoves(State.game)
                        .filter(move => move.from === hint.from);

                renderBoard();

                updateStatus(
                    hint.explanation || "تم تحديد نقلة مقترحة."
                );

            }

        } catch (error) {

            console.error("Hint error:", error);

            updateStatus("تعذر الحصول على تلميح.");

        }

    }

    /* ========================================================
       22. TRAINING MODULE
    ======================================================== */

    function renderTraining() {

        if (!DOM.trainingContent) return;
        const training = Modules.Training();
        const lessons = training.getLessons();
        const progress = training.getProgress();
        const completed = new Set(training.getProgress().completedLessonIds || []);

        DOM.trainingContent.replaceChildren();
        const summary = document.createElement("p");
        summary.className = "card";
        summary.textContent = `إنجاز الدروس: ${progress.lessons.completed} من ${progress.lessons.total} (${progress.lessons.percentage}%)`;
        DOM.trainingContent.appendChild(summary);

        lessons.forEach(lesson => {
            const card = document.createElement("article");
            card.className = "card";
            const heading = document.createElement("h3");
            heading.textContent = lesson.title;
            const description = document.createElement("p");
            description.textContent = lesson.description;
            const content = document.createElement("ul");
            (lesson.content || []).forEach(line => {
                const li = document.createElement("li");
                li.textContent = line;
                content.appendChild(li);
            });
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = completed.has(lesson.id) ? "مكتمل ✓" : "تحديد كمكتمل";
            button.disabled = completed.has(lesson.id);
            button.addEventListener("click", () => {
                const result = training.completeLesson(lesson.id);
                if (result && result.ok) renderTraining();
            });
            card.append(heading, description, content, button);
            DOM.trainingContent.appendChild(card);
        });
    }

    /* ========================================================
       23. ANALYSIS MODULE
    ======================================================== */

    function renderAnalysis() {

        if (!DOM.analysisContent) return;
        DOM.analysisContent.replaceChildren();
        if (!State.game) {
            DOM.analysisContent.textContent = "ابدأ مباراة لعرض تحليل وضعية الرقعة.";
            return;
        }
        const report = Modules.Analysis().createReport(State.game);
        if (!report || !report.ok) {
            DOM.analysisContent.textContent = report && report.error ? report.error : "تعذر تحليل الوضعية.";
            return;
        }
        const position = report.position;
        const items = [
            ["تقييم الوضعية", position.position],
            ["الدور الحالي", position.currentTurn === "white" ? "الأبيض" : "الأسود"],
            ["النقلات القانونية", String(position.legalMoveCount)],
            ["أفضلية القطع", position.material.advantage === "white" ? "الأبيض" : position.material.advantage === "black" ? "الأسود" : "متساوية"],
            ...report.recommendations.map((value, index) => [`توصية ${index + 1}`, value])
        ];
        items.forEach(([label, value]) => {
            const card = document.createElement("div");
            card.className = "card";
            const title = document.createElement("strong");
            title.textContent = label;
            const text = document.createElement("p");
            text.textContent = value;
            card.append(title, text);
            DOM.analysisContent.appendChild(card);
        });
    }

    /* ========================================================
       24. STATISTICS MODULE
    ======================================================== */

    function renderStats() {

        if (!DOM.statsContent) return;
        const summary = Modules.Stats().getSummary();
        DOM.statsContent.replaceChildren();
        const values = [
            ["المباريات", summary.totalGames],
            ["الانتصارات", summary.wins],
            ["الخسائر", summary.losses],
            ["التعادلات", summary.draws],
            ["نسبة الفوز", `${summary.winRate}%`],
            ["أفضل سلسلة انتصارات", summary.bestWinStreak],
            ["إجمالي النقلات", summary.totalMoves]
        ];
        values.forEach(([label, value]) => {
            const card = document.createElement("div");
            card.className = "card";
            const heading = document.createElement("h3");
            heading.textContent = label;
            const number = document.createElement("p");
            number.textContent = String(value ?? 0);
            card.append(heading, number);
            DOM.statsContent.appendChild(card);
        });
    }

    /* ========================================================
       25. HISTORY MODULE
    ======================================================== */

    function renderHistory() {

        if (!DOM.historyContent) return;

        const storage = Modules.Storage();

        if (typeof storage.getHistory !== "function") {
            DOM.historyContent.textContent = "سجل المباريات غير جاهز.";
            return;
        }

        const games = storage.getHistory() || [];

        DOM.historyContent.innerHTML = "";

        if (!games.length) {

            DOM.historyContent.textContent =
                "لا توجد مباريات محفوظة حتى الآن.";

            return;

        }

        games.forEach(game => {

            const item = document.createElement("div");

            item.className = "card";

            item.textContent =
                `${game.result} - ${game.date}`;

            DOM.historyContent.appendChild(item);

        });

    }

    /* ========================================================
       26. SETTINGS MODULE
    ======================================================== */

    function renderSettings() {

        if (!DOM.settingsContent) return;

        DOM.settingsContent.textContent =
            "إعدادات Chess Arena";

    }

    function loadSettings() {

        try {

            const saved = localStorage.getItem(
                CONFIG.storageKey + ":settings"
            );

            if (!saved) return;

            const settings = JSON.parse(saved);

            if (typeof settings.soundEnabled === "boolean") {
                State.soundEnabled = settings.soundEnabled;
            }

            if (settings.theme === "light") {
                document.body.classList.add("light-theme");
            }

            if (DOM.soundToggle) {
                DOM.soundToggle.textContent =
                    State.soundEnabled ? "🔊" : "🔇";
            }

            if (DOM.themeToggle) {
                DOM.themeToggle.textContent =
                    settings.theme === "light" ? "☀️" : "🌙";
            }

        } catch (error) {

            console.error("Settings loading error:", error);

        }

    }

    function saveSettings() {

        try {

            localStorage.setItem(
                CONFIG.storageKey + ":settings",
                JSON.stringify({
                    soundEnabled: State.soundEnabled,
                    theme: document.body.classList.contains(
                        "light-theme"
                    ) ? "light" : "dark"
                })
            );

        } catch (error) {

            console.error("Settings saving error:", error);

        }

    }

    /* ========================================================
       27. GAME STORAGE
    ======================================================== */

    function saveGame() {

        try {

            const storage = Modules.Storage();

            if (typeof storage.saveGame === "function") {

                storage.saveGame({
                    mode: State.mode,
                    history: State.moveHistory,
                    duration: State.elapsedSeconds
                });

            }

        } catch (error) {

            console.error("Game saving error:", error);

        }

    }

    function restoreSavedData() {

        const storage = Modules.Storage();

        if (typeof storage.initialize === "function") {
            storage.initialize();
        }

    }

    /* ========================================================
       28. GAME RESULTS
    ======================================================== */

    function recordGameResult(result) {

        const stats = Modules.Stats();
        const engine = Modules.Engine();
        const status = State.game ? engine.getStatus(State.game) : null;
        let playerResult = "draw";

        if (result === "resigned") {
            playerResult = "loss";
        } else if (status && status.checkmate && status.winner) {
            playerResult = status.winner === State.playerColor ? "win" : "loss";
        } else if (result === "checkmate") {
            playerResult = status && status.winner === State.playerColor ? "win" : "loss";
        }

        if (typeof stats.recordMatch === "function") {
            stats.recordMatch({
                result: playerResult,
                color: State.playerColor,
                opponent: State.mode === "computer" ? "Computer" : "Local",
                difficulty: State.difficulty,
                moves: State.moveHistory.length,
                duration: State.elapsedSeconds,
                termination: result,
                date: new Date().toISOString(),
                finalPosition: State.game ? JSON.stringify(engine.getBoard(State.game)) : ""
            });
        }

        const storage = Modules.Storage();
        if (typeof storage.addHistory === "function") {
            storage.addHistory({
                result: playerResult,
                color: State.playerColor,
                mode: State.mode,
                moves: State.moveHistory.length,
                duration: State.elapsedSeconds,
                date: new Date().toISOString(),
                termination: result
            });
        }
        saveGame();
        if (State.currentPage === "stats") renderStats();
        if (State.currentPage === "history") renderHistory();

    }

    /* ========================================================
       29. SOUND SYSTEM
    ======================================================== */

    function playSound(type) {

        if (!State.soundEnabled) return;

        const sound = Modules.Sound();

        if (typeof sound.play === "function") {

            sound.play(type);

        }

    }

    /* ========================================================
       30. PUBLIC APPLICATION API
    ======================================================== */

    window.ChessApp = Object.freeze({

        initialize,

        navigateTo,

        startNewGame,

        startComputerGame,

        undoMove,

        flipBoard,

        requestHint,

        getState() {

            return {
                mode: State.mode,
                currentPage: State.currentPage,
                gameStarted: State.gameStarted,
                gameEnded: State.gameEnded,
                elapsedSeconds: State.elapsedSeconds,
                moveCount: State.moveHistory.length
            };

        },

        getGame() {
            return State.game;
        },

        refresh() {

            renderBoard();

            updateGameInterface();

        }

    });

    /* ========================================================
       31. START APPLICATION
    ======================================================== */

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initialize,
            { once: true }
        );

    } else {

        initialize();

    }

})();
