/* ============================================================
   CHESS ARENA
   ARTIFICIAL INTELLIGENCE ENGINE
   FILE: AI.js
   VERSION: 1.0
   RESPONSIBILITY: Computer chess intelligence
   DEPENDENCY: Engine.js
============================================================ */

"use strict";

(() => {

    /* ========================================================
       1. CONFIGURATION
    ======================================================== */

    const CONFIG = {
        VERSION: "1.0.0",

        LEVELS: {
            EASY: 1,
            MEDIUM: 2,
            HARD: 3,
            EXPERT: 4
        },

        PIECE_VALUES: {
            P: 100,
            N: 320,
            B: 335,
            R: 500,
            Q: 900,
            K: 20000
        },

        CENTER_BONUS: 12,
        CHECK_BONUS: 45,
        CHECKMATE_SCORE: 100000
    };

    /* ========================================================
       2. VALIDATION
    ======================================================== */

    function getEngine() {
        if (!window.ChessEngine) {
            throw new Error(
                "[Chess AI] Engine.js is not loaded."
            );
        }

        return window.ChessEngine;
    }

    function validateState(state) {
        return Boolean(
            state &&
            Array.isArray(state.board) &&
            state.board.length === 8 &&
            state.turn &&
            window.ChessEngine
        );
    }

    function randomItem(items) {
        if (!items.length) return null;

        return items[
            Math.floor(Math.random() * items.length)
        ];
    }

    function opposite(color) {
        return color === "white" ? "black" : "white";
    }

    /* ========================================================
       3. PIECE EVALUATION
    ======================================================== */

    function getPieceValue(piece) {
        if (!piece) return 0;

        return CONFIG.PIECE_VALUES[piece[1]] || 0;
    }

    function getMaterialScore(state, color) {
        const enemy = opposite(color);

        const ownMaterial = getEngine().getMaterial(
            state,
            color
        );

        const enemyMaterial = getEngine().getMaterial(
            state,
            enemy
        );

        return (ownMaterial - enemyMaterial) * 100;
    }

    /* ========================================================
       4. POSITION EVALUATION
    ======================================================== */

    function getCenterScore(state, color) {
        let score = 0;

        const board = getEngine().getBoard(state);

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {

                const piece = board[row][col];

                if (!piece) continue;

                const pieceColor =
                    piece[0] === "w" ? "white" : "black";

                if (pieceColor !== color) continue;

                const distance =
                    Math.abs(3.5 - row) +
                    Math.abs(3.5 - col);

                const centrality = 7 - distance;

                if (piece[1] === "N" || piece[1] === "B") {
                    score += centrality * CONFIG.CENTER_BONUS;
                }

                if (piece[1] === "P") {
                    const advancement =
                        color === "white" ? 6 - row : row - 1;

                    score += advancement * 4;
                }
            }
        }

        return score;
    }

    /* ========================================================
       5. CHECK EVALUATION
    ======================================================== */

    function getCheckScore(state, color) {
        const enemy = opposite(color);

        if (getEngine().isInCheck(state, enemy)) {
            return CONFIG.CHECK_BONUS;
        }

        return 0;
    }

    /* ========================================================
       6. COMPLETE POSITION EVALUATION
    ======================================================== */

    function evaluatePosition(state, aiColor) {

        const engine = getEngine();

        const status = engine.getStatus(state);

        if (status.checkmate) {

            return status.winner === aiColor
                ? CONFIG.CHECKMATE_SCORE
                : -CONFIG.CHECKMATE_SCORE;

        }

        if (status.draw) {
            return 0;
        }

        let score = 0;

        score += getMaterialScore(state, aiColor);

        score += getCenterScore(state, aiColor);

        score -= getCenterScore(
            state,
            opposite(aiColor)
        );

        score += getCheckScore(state, aiColor);

        return score;
    }

    /* ========================================================
       7. MOVE ANALYSIS
    ======================================================== */

    function analyzeMove(state, move, aiColor) {

        const engine = getEngine();

        const result = engine.makeMove(state, move);

        if (!result.ok) {
            return null;
        }

        const score = evaluatePosition(
            state,
            aiColor
        );

        const status = result.status;

        engine.undoMove(state);

        return {
            move: { ...move },
            score,
            check: Boolean(status.check),
            checkmate: Boolean(status.checkmate),
            draw: Boolean(status.draw)
        };
    }

    /* ========================================================
       8. ANALYZE ALL LEGAL MOVES
    ======================================================== */

    function analyzeMoves(state) {

        if (!validateState(state)) {
            return [];
        }

        const engine = getEngine();

        const aiColor = engine.getTurn(state);

        const legalMoves = engine.getLegalMoves(state);

        const results = [];

        for (const move of legalMoves) {

            const analysis = analyzeMove(
                state,
                move,
                aiColor
            );

            if (analysis) {
                results.push(analysis);
            }
        }

        return results.sort(
            (a, b) => b.score - a.score
        );
    }

    /* ========================================================
       9. DIFFICULTY SYSTEM
    ======================================================== */

    function normalizeDifficulty(difficulty) {

        if (typeof difficulty === "string") {

            const levels = {
                easy: 1,
                beginner: 1,
                medium: 2,
                hard: 3,
                advanced: 3,
                expert: 4
            };

            return levels[difficulty.toLowerCase()] || 1;
        }

        const level = Number(difficulty) || 1;

        return Math.max(1, Math.min(4, level));
    }

    function selectMove(analyses, difficulty) {

        if (!analyses.length) return null;

        const level = normalizeDifficulty(difficulty);

        // Level 1: Completely random legal move.

        if (level === 1) {

            return randomItem(analyses);

        }

        // Level 2: Random choice among the top 8 moves.

        if (level === 2) {

            return randomItem(
                analyses.slice(0, 8)
            );

        }

        // Level 3: Random choice among the top 4 moves.

        if (level === 3) {

            return randomItem(
                analyses.slice(0, 4)
            );

        }

        // Level 4: Best evaluated move.
        // Randomizes between equally scored moves.

        const bestScore = analyses[0].score;

        const bestMoves = analyses.filter(
            item => item.score === bestScore
        );

        return randomItem(bestMoves);
    }

    /* ========================================================
       10. MAIN AI FUNCTION
    ======================================================== */

    function chooseMove(state, difficulty = 1) {

        if (!validateState(state)) {

            return {
                ok: false,
                error: "حالة المباراة غير صالحة."
            };

        }

        if (state.ended) {

            return {
                ok: false,
                error: "المباراة منتهية."
            };

        }

        const analyses = analyzeMoves(state);

        if (!analyses.length) {

            return {
                ok: false,
                error: "لا توجد حركات متاحة للروبوت."
            };

        }

        const selected = selectMove(
            analyses,
            difficulty
        );

        if (!selected) {

            return {
                ok: false,
                error: "تعذر اختيار حركة."
            };

        }

        return {
            ok: true,

            move: selected.move,

            analysis: {
                score: selected.score,
                check: selected.check,
                checkmate: selected.checkmate,
                draw: selected.draw
            },

            difficulty: normalizeDifficulty(difficulty),

            totalAnalyzed: analyses.length
        };
    }

    /* ========================================================
       11. RANDOM MOVE
    ======================================================== */

    function getRandomMove(state) {

        if (!validateState(state)) return null;

        const moves = getEngine().getLegalMoves(state);

        return randomItem(moves);
    }

    /* ========================================================
       12. BEST MOVE
    ======================================================== */

    function getBestMove(state) {

        const result = chooseMove(state, 4);

        return result.ok ? result.move : null;
    }

    /* ========================================================
       13. AI INFORMATION
    ======================================================== */

    function getInformation() {

        return {
            name: "Chess Arena AI",
            version: CONFIG.VERSION,

            levels: {
                1: "Easy",
                2: "Medium",
                3: "Hard",
                4: "Expert"
            },

            features: [
                "Random legal moves",
                "Material evaluation",
                "Center control",
                "Check detection",
                "Checkmate detection",
                "Promotion awareness",
                "Castling awareness",
                "En passant awareness",
                "Difficulty selection",
                "Move analysis"
            ]
        };
    }

    /* ========================================================
       14. PUBLIC API
    ======================================================== */

    const ChessAI = Object.freeze({

        chooseMove,

        getBestMove,

        getRandomMove,

        analyzeMoves,

        evaluatePosition,

        getInformation,

        getVersion() {
            return CONFIG.VERSION;
        },

        getLevels() {
            return { ...CONFIG.LEVELS };
        }

    });

    /* ========================================================
       15. REGISTER AI
    ======================================================== */

    window.ChessAI = ChessAI;

    console.info(
        "[Chess Arena] AI Engine loaded successfully."
    );

})();