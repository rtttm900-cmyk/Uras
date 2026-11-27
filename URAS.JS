"use strict";

/* =====================================================
   URAS CHESS ARENA
   VERSION 1.0.0
   NO SUPABASE
   ===================================================== */

/* ================= CONFIGURATION ================= */

const CONFIG = Object.freeze({
    STORAGE_KEY: "urasChessData",
    DEFAULT_TIME: 5 * 60,

    PIECES: {
        w: {
            k: "♔", q: "♕", r: "♖",
            b: "♗", n: "♘", p: "♙"
        },
        b: {
            k: "♚", q: "♛", r: "♜",
            b: "♝", n: "♞", p: "♟"
        }
    },

    AI_LEVELS: {
        easy: {
            name: "مبتدئ",
            depth: 1,
            random: true,
            randomChance: 0.85
        },
        medium: {
            name: "متوسط",
            depth: 2,
            random: false,
            randomChance: 0
        },
        hard: {
            name: "متقدم",
            depth: 3,
            random: false,
            randomChance: 0
        },
        expert: {
            name: "خبير",
            depth: 4,
            random: false,
            randomChance: 0
        }
    }
});

/* ================= STATE ================= */

let chess = null;

let gameMode = "ai";
let playerColor = "w";
let aiColor = "b";
let boardFlipped = false;

let selectedSquare = null;
let possibleMoves = [];
let lastMove = null;

let gameStarted = false;
let gameFinished = false;
let aiThinking = false;
let matchSaved = false;

let aiDifficulty = "medium";

let timerInterval = null;
let aiTimeout = null;

let elapsedSeconds = 0;
let initialTime = CONFIG.DEFAULT_TIME;

let whiteTime = CONFIG.DEFAULT_TIME;
let blackTime = CONFIG.DEFAULT_TIME;

let soundEnabled = true;
let audioContext = null;

/* ================= HELPERS ================= */

const $ = id => document.getElementById(id);

function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
}

function formatTime(seconds) {
    seconds = Math.max(0, Number(seconds) || 0);

    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return String(minutes).padStart(2, "0") +
        ":" + String(remaining).padStart(2, "0");
}

function showToast(message, type = "success") {
    const container = $("toastContainer");

    if (!container) {
        console.log(message);
        return;
    }

    const toast = document.createElement("div");

    toast.className = "toast" +
        (type === "error" ? " error" : "");

    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => toast.remove(), 3000);
}

/* ================= INITIALIZATION ================= */

function initializeURAS() {
    if (typeof Chess === "undefined") {
        alert("تعذر تحميل مكتبة الشطرنج. تحقق من اتصال الإنترنت.");
        return;
    }

    chess = new Chess();

    bindEvents();
    loadStatistics();

    updateStatistics();
    renderBoard();
    updateInterface();
    updateHistory();

    console.log("URAS Chess Arena initialized successfully.");
}

/* ================= BOARD ================= */

function renderBoard() {
    if (!chess) return;

    const boardElement = $("chessBoard");
    if (!boardElement) return;

    boardElement.innerHTML = "";

    const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

    const ranks = boardFlipped
        ? [1, 2, 3, 4, 5, 6, 7, 8]
        : [8, 7, 6, 5, 4, 3, 2, 1];

    const orderedFiles = boardFlipped
        ? [...files].reverse()
        : files;

    const checkedKing = chess.in_check()
        ? chess.turn()
        : null;

    ranks.forEach(rank => {
        orderedFiles.forEach(file => {
            const squareName = file + rank;
            const piece = chess.get(squareName);

            const fileIndex = files.indexOf(file);
            const light = (fileIndex + rank) % 2 === 0;

            const square = document.createElement("div");

            square.className = "square " +
                (light ? "light" : "dark");

            square.dataset.square = squareName;

            if (selectedSquare === squareName) {
                square.classList.add("selected");
            }

            if (
                lastMove &&
                (lastMove.from === squareName ||
                 lastMove.to === squareName)
            ) {
                square.classList.add("last-move");
            }

            if (
                possibleMoves.some(move => move.to === squareName)
            ) {
                square.classList.add("legal");

                if (piece) {
                    square.classList.add("has-piece");
                }
            }

            if (
                piece &&
                piece.type === "k" &&
                piece.color === checkedKing
            ) {
                square.classList.add("check");
            }

            if (piece) {
                const pieceElement = document.createElement("span");

                pieceElement.className = "piece " +
                    (piece.color === "w"
                        ? "white-piece"
                        : "black-piece");

                pieceElement.textContent =
                    CONFIG.PIECES[piece.color][piece.type];

                square.appendChild(pieceElement);
            }

            square.addEventListener("click", () => {
                handleSquareClick(squareName);
            });

            boardElement.appendChild(square);
        });
    });

    updateInterface();
}

/* ================= PLAYER CONTROL ================= */

function canPlayerMove() {
    if (!gameStarted || gameFinished || aiThinking) {
        return false;
    }

    if (gameMode === "local") {
        return true;
    }

    return chess.turn() === playerColor;
}

function handleSquareClick(squareName) {
    if (!canPlayerMove()) return;

    const piece = chess.get(squareName);

    if (selectedSquare) {
        const move = possibleMoves.find(
            item => item.to === squareName
        );

        if (move) {
            makePlayerMove(selectedSquare, squareName);
            return;
        }
    }

    if (piece && piece.color === chess.turn()) {
        selectedSquare = squareName;

        possibleMoves = chess.moves({
            square: squareName,
            verbose: true
        });

        renderBoard();
        return;
    }

    selectedSquare = null;
    possibleMoves = [];

    renderBoard();
}

/* ================= MOVE SYSTEM ================= */

function makePlayerMove(from, to) {
    if (!canPlayerMove()) return;

    let move;

    try {
        move = chess.move({
            from,
            to,
            promotion: "q"
        });
    } catch (error) {
        console.error(error);
        return;
    }

    if (!move) {
        showToast("هذه الحركة غير قانونية.", "error");
        return;
    }

    processMove(move);
}

function processMove(move) {
    lastMove = move;

    selectedSquare = null;
    possibleMoves = [];

    playMoveSound();

    updateHistory();
    checkGameStatus();
    updateInterface();
    renderBoard();

    if (gameFinished) return;

    if (
        gameMode === "ai" &&
        chess.turn() === aiColor
    ) {
        scheduleComputerMove();
    }
}

/* ================= PROMOTION ================= */

/*
   ترقية الجندي إلى وزير تلقائياً.
   مكتبة chess.js تتحقق من قانونية الترقية.
*/

function promoteMove(from, to) {
    return chess.move({
        from,
        to,
        promotion: "q"
    });
}

/* ================= AI ENGINE ================= */

const PIECE_VALUES = {
    p: 100,
    n: 320,
    b: 335,
    r: 500,
    q: 950,
    k: 20000
};

function evaluatePosition(color) {
    if (chess.in_checkmate()) {
        return chess.turn() === color
            ? -1000000
            : 1000000;
    }

    if (chess.in_draw()) return 0;

    const board = chess.board();

    let score = 0;

    let whiteBishops = 0;
    let blackBishops = 0;

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = board[row][col];

            if (!piece) continue;

            const sign = piece.color === color ? 1 : -1;

            const value = PIECE_VALUES[piece.type];

            score += value * sign;

            const centerDistance =
                Math.abs(3.5 - col) +
                Math.abs(3.5 - row);

            const centerBonus = (7 - centerDistance) * 3;

            if (piece.type === "n" || piece.type === "b") {
                score += centerBonus * sign;
            }

            if (piece.type === "p") {
                const advancement = piece.color === "w"
                    ? 6 - row
                    : row - 1;

                score += advancement * 7 * sign;

                if (col >= 2 && col <= 5) {
                    score += 5 * sign;
                }
            }

            if (piece.type === "k") {
                const homeRank = piece.color === "w" ? 7 : 0;

                if (row === homeRank && (col === 6 || col === 2)) {
                    score += 35 * sign;
                }
            }

            if (piece.type === "b") {
                if (piece.color === "w") whiteBishops++;
                else blackBishops++;
            }
        }
    }

    if (whiteBishops >= 2) {
        score += color === "w" ? 30 : -30;
    }

    if (blackBishops >= 2) {
        score += color === "b" ? 30 : -30;
    }

    if (chess.in_check()) {
        score += chess.turn() === color ? -35 : 35;
    }

    return score;
}

/* ================= MOVE ORDERING ================= */

function orderMoves(moves) {
    return moves.sort((a, b) => {
        let scoreA = 0;
        let scoreB = 0;

        if (a.captured) {
            scoreA +=
                PIECE_VALUES[a.captured] * 10 -
                PIECE_VALUES[a.piece];
        }

        if (b.captured) {
            scoreB +=
                PIECE_VALUES[b.captured] * 10 -
                PIECE_VALUES[b.piece];
        }

        if (a.promotion) scoreA += 800;
        if (b.promotion) scoreB += 800;

        if (a.san.includes("+")) scoreA += 40;
        if (b.san.includes("+")) scoreB += 40;

        if (a.san.includes("#")) scoreA += 100000;
        if (b.san.includes("#")) scoreB += 100000;

        return scoreB - scoreA;
    });
}

/* ================= MINIMAX + ALPHA BETA ================= */

function minimax(depth, alpha, beta, maximizing, color) {
    if (depth === 0 || chess.game_over()) {
        return evaluatePosition(color);
    }

    const moves = orderMoves(
        chess.moves({ verbose: true })
    );

    if (maximizing) {
        let bestScore = -Infinity;

        for (const move of moves) {
            chess.move({
                from: move.from,
                to: move.to,
                promotion: move.promotion || "q"
            });

            const score = minimax(
                depth - 1,
                alpha,
                beta,
                false,
                color
            );

            chess.undo();

            bestScore = Math.max(bestScore, score);
            alpha = Math.max(alpha, bestScore);

            if (beta <= alpha) break;
        }

        return bestScore;
    }

    let bestScore = Infinity;

    for (const move of moves) {
        chess.move({
            from: move.from,
            to: move.to,
            promotion: move.promotion || "q"
        });

        const score = minimax(
            depth - 1,
            alpha,
            beta,
            true,
            color
        );

        chess.undo();

        bestScore = Math.min(bestScore, score);
        beta = Math.min(beta, bestScore);

        if (beta <= alpha) break;
    }

    return bestScore;
}

/* ================= AI DECISION ================= */

function chooseComputerMove() {
    const level = CONFIG.AI_LEVELS[aiDifficulty];

    const moves = chess.moves({ verbose: true });

    if (!moves.length) return null;

    if (level.random) {
        return moves[
            Math.floor(Math.random() * moves.length)
        ];
    }

    let candidates = orderMoves(moves);

    let bestMove = null;
    let bestScore = -Infinity;

    const color = aiColor;

    for (const move of candidates) {
        chess.move({
            from: move.from,
            to: move.to,
            promotion: move.promotion || "q"
        });

        const score = minimax(
            level.depth - 1,
            -Infinity,
            Infinity,
            false,
            color
        );

        chess.undo();

        if (score > bestScore) {
            bestScore = score;
            bestMove = move;
        }
    }

    return bestMove;
}

function scheduleComputerMove() {
    if (gameFinished || gameMode !== "ai") return;

    if (aiTimeout) {
        clearTimeout(aiTimeout);
    }

    aiThinking = true;
    updateInterface();

    aiTimeout = setTimeout(() => {
        makeComputerMove();
    }, 300);
}

function makeComputerMove() {
    if (
        gameFinished ||
        !gameStarted ||
        gameMode !== "ai" ||
        chess.turn() !== aiColor
    ) {
        aiThinking = false;
        return;
    }

    let move;

    try {
        move = chooseComputerMove();
    } catch (error) {
        console.error("AI error:", error);
        aiThinking = false;
        showToast("حدث خطأ في حساب الكمبيوتر.", "error");
        return;
    }

    if (move) {
        const result = chess.move({
            from: move.from,
            to: move.to,
            promotion: move.promotion || "q"
        });

        if (result) {
            aiThinking = false;
            aiTimeout = null;
            processMove(result);
            return;
        }
    }

    aiThinking = false;
    aiTimeout = null;

    checkGameStatus();
    updateInterface();
}

/* ================= GAME STATUS ================= */

function checkGameStatus() {
    if (!chess) return;

    if (chess.in_checkmate()) {
        const winner = chess.turn() === "w" ? "b" : "w";

        finishGame(
            "checkmate",
            winner
        );

        return;
    }

    if (chess.in_stalemate()) {
        finishGame("stalemate");
        return;
    }

    if (chess.in_threefold_repetition()) {
        finishGame("draw");
        return;
    }

    if (chess.insufficient_material()) {
        finishGame("draw");
        return;
    }

    if (chess.in_draw()) {
        finishGame("draw");
        return;
    }

    if (chess.in_check()) {
        setText("gameStatus", "كش!");
    } else {
        setText(
            "gameStatus",
            "المباراة مستمرة"
        );
    }

    setText(
        "kingStatus",
        chess.in_check() ? "الملك في كش!" : "آمن"
    );
}

/* ================= TIMER ================= */

function startTimer() {
    stopTimer();

    if (!gameStarted || gameFinished) return;

    timerInterval = setInterval(() => {
        if (!gameStarted || gameFinished) return;

        elapsedSeconds++;

        if (chess.turn() === "w") {
            whiteTime--;
        } else {
            blackTime--;
        }

        updateTimer();

        if (whiteTime <= 0) {
            whiteTime = 0;

            finishGame(
                "timeout",
                "b"
            );
        } else if (blackTime <= 0) {
            blackTime = 0;

            finishGame(
                "timeout",
                "w"
            );
        }
    }, 1000);
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function updateTimer() {
    setText("whiteClock", formatTime(whiteTime));
    setText("blackClock", formatTime(blackTime));

    setText(
        "gameDuration",
        formatTime(elapsedSeconds)
    );

    const whiteClock = $("whiteClock");
    const blackClock = $("blackClock");

    whiteClock?.classList.toggle(
        "active",
        gameStarted && !gameFinished && chess.turn() === "w"
    );

    blackClock?.classList.toggle(
        "active",
        gameStarted && !gameFinished && chess.turn() === "b"
    );
}

/* ================= MOVE HISTORY ================= */

function updateHistory() {
    if (!chess) return;

    const container = $("moveHistory");
    if (!container) return;

    const history = chess.history();

    container.innerHTML = "";

    if (!history.length) {
        const empty = document.createElement("div");

        empty.className = "empty-state";
        empty.textContent = "لم تبدأ أي نقلة بعد";

        container.appendChild(empty);
    } else {
        for (let i = 0; i < history.length; i += 2) {
            const row = document.createElement("div");
            row.className = "move-row";

            const number = document.createElement("span");
            number.className = "move-number";
            number.textContent = Math.floor(i / 2) + 1 + ".";

            const white = document.createElement("span");
            white.textContent = history[i] || "";

            const black = document.createElement("span");
            black.textContent = history[i + 1] || "";

            row.append(number, white, black);
            container.appendChild(row);
        }
    }

    container.scrollTop = container.scrollHeight;

    setText("historyCount", history.length);
    setText("moveCounter", history.length);

    const verbose = chess.history({ verbose: true });

    if (verbose.length) {
        const last = verbose[verbose.length - 1];

        setText(
            "lastMove",
            last.from + " → " + last.to
        );
    } else {
        setText("lastMove", "—");
    }
}

/* ================= INTERFACE ================= */

function updateInterface() {
    if (!chess) return;

    setText(
        "currentTurn",
        chess.turn() === "w" ? "الأبيض" : "الأسود"
    );

    setText(
        "moveCounter",
        chess.history().length
    );

    setText(
        "gameDuration",
        formatTime(elapsedSeconds)
    );

    updateTimer();
}

/* ================= START NEW GAME ================= */

function startNewGame() {
    if (!chess) return;

    stopTimer();

    if (aiTimeout) {
        clearTimeout(aiTimeout);
        aiTimeout = null;
    }

    gameMode = $("gameMode").value;
    aiDifficulty = $("difficulty").value;

    const selectedColor = $("playerColor").value;

    if (selectedColor === "random") {
        playerColor = Math.random() < 0.5 ? "w" : "b";
    } else {
        playerColor = selectedColor;
    }

    aiColor = playerColor === "w" ? "b" : "w";

    const minutes = Number($("timeControl").value) || 5;

    initialTime = minutes * 60;

    whiteTime = initialTime;
    blackTime = initialTime;

    elapsedSeconds = 0;

    chess = new Chess();

    selectedSquare = null;
    possibleMoves = [];
    lastMove = null;

    gameStarted = true;
    gameFinished = false;
    aiThinking = false;
    matchSaved = false;

    boardFlipped =
        gameMode === "ai" && playerColor === "b";

    setText(
        "gameModeLabel",
        gameMode === "ai" ? "ضد الكمبيوتر" : "لاعب ضد لاعب"
    );

    if (gameMode === "ai") {
        const level = CONFIG.AI_LEVELS[aiDifficulty];

        setText("blackPlayerName",
            aiColor === "b" ? "الكمبيوتر" : "أنت"
        );

        setText("whitePlayerName",
            aiColor === "w" ? "الكمبيوتر" : "أنت"
        );

        setText("blackPlayerLevel",
            aiColor === "b" ? level.name : "الأسود"
        );

        setText("whitePlayerLevel",
            aiColor === "w" ? level.name : "الأبيض"
        );

    } else {
        setText("whitePlayerName", "اللاعب الأول");
        setText("blackPlayerName", "اللاعب الثاني");

        setText("whitePlayerLevel", "الأبيض");
        setText("blackPlayerLevel", "الأسود");
    }

    setText("gameStatus", "المباراة بدأت");

    renderBoard();
    updateHistory();
    updateInterface();

    startTimer();

    if (gameMode === "ai" && playerColor === "b") {
        scheduleComputerMove();
    }

    showToast("بدأت المباراة بنجاح!");
}

/* ================= UNDO ================= */

function undoMove() {
    if (!gameStarted || gameFinished || aiThinking) {
        return;
    }

    if (!chess.history().length) {
        showToast("لا توجد نقلات للتراجع.", "error");
        return;
    }

    if (gameMode === "ai") {
        if (chess.turn() === aiColor) {
            chess.undo();
        }

        if (chess.history().length) {
            chess.undo();
        }
    } else {
        chess.undo();
    }

    selectedSquare = null;
    possibleMoves = [];

    const history = chess.history({ verbose: true });

    lastMove = history.length
        ? history[history.length - 1]
        : null;

    gameFinished = false;
    matchSaved = false;

    closeResult();

    renderBoard();
    updateHistory();
    updateInterface();

    checkGameStatus();

    showToast("تم التراجع عن النقلة.");
}

/* ================= BOARD FLIP ================= */

function flipBoard() {
    boardFlipped = !boardFlipped;
    renderBoard();
}

/* ================= RESTART ================= */

function restartGame() {
    if (!confirm("هل تريد إعادة المباراة الحالية؟")) {
        return;
    }

    startNewGame();
}

/* ================= RESIGN ================= */

function resignGame() {
    if (!gameStarted || gameFinished) return;

    if (!confirm("هل تريد الاستسلام؟")) return;

    const winner = chess.turn() === "w" ? "b" : "w";

    finishGame("resign", winner);
}

/* ================= FINISH GAME ================= */

function finishGame(reason, winner = null) {
    if (gameFinished) return;

    gameFinished = true;
    aiThinking = false;

    stopTimer();

    if (aiTimeout) {
        clearTimeout(aiTimeout);
        aiTimeout = null;
    }

    let title = "انتهت المباراة";
    let description = "";

    if (reason === "checkmate") {
        title = "كش ملك!";

        description =
            winner === playerColor
                ? "مبروك! لقد فزت بالمباراة."
                : "انتهت المباراة بفوز الخصم.";
    }

    else if (reason === "timeout") {
        title = "انتهى الوقت";

        description =
            winner === playerColor
                ? "فزت بسبب انتهاء وقت الخصم."
                : "انتهى وقتك وخسرت المباراة.";
    }

    else if (reason === "resign") {
        title = "استسلام";
        description =
            winner === playerColor
                ? "فزت بعد استسلام الخصم."
                : "استسلمت في هذه المباراة.";
    }

    else if (reason === "stalemate") {
        title = "تعادل";
        description = "تعادل بسبب الجمود.";
    }

    else {
        title = "تعادل";
        description = "انتهت المباراة بالتعادل.";
    }

    setText("resultTitle", title);
    setText("resultDescription", description);
    setText("resultMoves", chess.history().length);
    setText("resultDuration", formatTime(elapsedSeconds));

    setText(
        "resultIcon",
        reason === "draw" || reason === "stalemate" ? "＝" : "♔"
    );

    saveMatch(reason, winner);

    $("resultModal")?.classList.remove("hidden");

    renderBoard();
}

/* ================= RESULT MODAL ================= */

function closeResult() {
    $("resultModal")?.classList.add("hidden");
}

/* ================= STATISTICS ================= */

function getStatistics() {
    const defaults = {
        games: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        totalMoves: 0,
        history: []
    };

    try {
        const saved = JSON.parse(
            localStorage.getItem(CONFIG.STORAGE_KEY)
        );

        return {
            ...defaults,
            ...(saved || {}),
            history: saved?.history || []
        };
    } catch (error) {
        return defaults;
    }
}

function saveStatistics(stats) {
    try {
        localStorage.setItem(
            CONFIG.STORAGE_KEY,
            JSON.stringify(stats)
        );
    } catch (error) {
        console.error(error);
    }
}

function loadStatistics() {
    updateStatistics();
}

function updateStatistics() {
    const stats = getStatistics();

    setText("statGames", stats.games);
    setText("statWins", stats.wins);
    setText("statLosses", stats.losses);
    setText("statDraws", stats.draws);
}

function saveMatch(reason, winner) {
    if (matchSaved) return;

    matchSaved = true;

    const stats = getStatistics();

    stats.games++;
    stats.totalMoves += chess.history().length;

    let result = "draw";

    if (reason === "draw" || reason === "stalemate") {
        stats.draws++;
    } else {
        let userWon;

        if (gameMode === "local") {
            userWon = winner === "w";
        } else {
            userWon = winner === playerColor;
        }

        if (userWon) {
            stats.wins++;
            result = "win";
        } else {
            stats.losses++;
            result = "loss";
        }
    }

    stats.history.unshift({
        date: new Date().toLocaleString("ar-SA"),
        mode: gameMode,
        difficulty: aiDifficulty,
        result,
        moves: chess.history().length,
        duration: elapsedSeconds
    });

    stats.history = stats.history.slice(0, 50);

    saveStatistics(stats);
    updateStatistics();
}

/* ================= SOUND ================= */

function playMoveSound() {
    if (!soundEnabled) return;

    try {
        const AudioClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioClass) return;

        if (!audioContext) {
            audioContext = new AudioClass();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = 420;

        gain.gain.setValueAtTime(
            0.04,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + 0.09
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.09);

    } catch (error) {
        console.warn("Sound unavailable:", error);
    }
}

function toggleSound() {
    soundEnabled = !soundEnabled;

    setText(
        "soundButton",
        soundEnabled ? "مفعل" : "متوقف"
    );
}

/* ================= EVENTS ================= */

function bindEvents() {

    $("startButton")?.addEventListener(
        "click",
        startNewGame
    );

    $("undoButton")?.addEventListener(
        "click",
        undoMove
    );

    $("flipButton")?.addEventListener(
        "click",
        flipBoard
    );

    $("restartButton")?.addEventListener(
        "click",
        restartGame
    );

    $("resignButton")?.addEventListener(
        "click",
        resignGame
    );

    $("soundButton")?.addEventListener(
        "click",
        toggleSound
    );

    $("modalRestartButton")?.addEventListener(
        "click",
        () => {
            closeResult();
            startNewGame();
        }
    );

    $("modalCloseButton")?.addEventListener(
        "click",
        closeResult
    );

    $("gameMode")?.addEventListener("change", () => {
        const aiSettings = [
            $("difficulty"),
            $("playerColor")
        ];

        aiSettings.forEach(element => {
            if (element) {
                element.disabled =
                    $("gameMode").value !== "ai";
            }
        });
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            selectedSquare = null;
            possibleMoves = [];
            renderBoard();
            closeResult();
        }

        if (
            event.ctrlKey &&
            event.key.toLowerCase() === "z"
        ) {
            event.preventDefault();
            undoMove();
        }
    });
}

/* ================= START APPLICATION ================= */

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeURAS
    );
} else {
    initializeURAS();
}