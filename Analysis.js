/* ============================================================
   CHESS ARENA — ANALYSIS SYSTEM
   FILE: Analysis.js
   VERSION: 1.0.0

   الوظائف:
   1. تحليل وضع الرقعة الحالي.
   2. تقييم القوة المادية لكل لاعب.
   3. معرفة حالة الملك والكش.
   4. حساب النقلات القانونية.
   5. تحليل سجل النقلات.
   6. تصنيف النقلات بشكل مبدئي.
   7. اكتشاف فرص الترقية والأخذ والتبييت.
   8. إنشاء تقرير عن المباراة.

   يعتمد على:
   - Engine.js
   - AI.js (اختياري)
   ============================================================ */

"use strict";

(function (global) {

    /* ==================== CONFIG ==================== */

    const VERSION = "1.0.0";

    const PIECE_VALUES = {
        K: 20000,
        Q: 900,
        R: 500,
        B: 330,
        N: 320,
        P: 100
    };

    const FILES = "abcdefgh";

    /* ==================== HELPERS ==================== */

    function getEngine() {
        return global.ChessEngine || null;
    }

    function isValidState(state) {
        return !!(
            state &&
            Array.isArray(state.board) &&
            state.board.length === 8
        );
    }

    function getPieceType(piece) {
        if (!piece || typeof piece !== "string") return null;
        return piece.length >= 2 ? piece.charAt(1).toUpperCase() : null;
    }

    function getPieceColor(piece) {
        if (!piece || typeof piece !== "string") return null;

        if (piece.startsWith("w")) return "white";
        if (piece.startsWith("b")) return "black";

        return null;
    }

    function getOpponent(color) {
        return color === "white" ? "black" : "white";
    }

    function getSquare(row, col) {
        return FILES[col] + (8 - row);
    }

    function getBoard(state) {
        const engine = getEngine();

        if (engine && typeof engine.getBoard === "function") {
            return engine.getBoard(state);
        }

        return state.board;
    }

    function getTurn(state) {
        const engine = getEngine();

        if (engine && typeof engine.getTurn === "function") {
            return engine.getTurn(state);
        }

        return state.turn;
    }

    function getLegalMoves(state) {
        const engine = getEngine();

        if (!engine || typeof engine.getLegalMoves !== "function") {
            return [];
        }

        return engine.getLegalMoves(state) || [];
    }

    function getStatus(state) {
        const engine = getEngine();

        if (!engine || typeof engine.getStatus !== "function") {
            return null;
        }

        return engine.getStatus(state);
    }

    /* ==================== MATERIAL ==================== */

    function calculateMaterial(state) {
        if (!isValidState(state)) {
            return null;
        }

        const board = getBoard(state);

        let white = 0;
        let black = 0;

        const pieces = {
            white: {},
            black: {}
        };

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {

                const piece = board[row][col];
                if (!piece) continue;

                const color = getPieceColor(piece);
                const type = getPieceType(piece);

                if (!color || !type) continue;

                const value = PIECE_VALUES[type] || 0;

                if (color === "white") {
                    white += value;
                } else {
                    black += value;
                }

                pieces[color][type] =
                    (pieces[color][type] || 0) + 1;
            }
        }

        return {
            white,
            black,
            difference: white - black,
            advantage:
                white > black ? "white" :
                black > white ? "black" :
                "equal",
            pieces
        };
    }

    /* ==================== KING ANALYSIS ==================== */

    function findKing(state, color) {
        if (!isValidState(state)) return null;

        const board = getBoard(state);
        const kingCode = color === "white" ? "wK" : "bK";

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {

                if (board[row][col] === kingCode) {
                    return {
                        row,
                        col,
                        square: getSquare(row, col)
                    };
                }
            }
        }

        return null;
    }

    function analyzeKing(state, color) {
        const engine = getEngine();

        if (!isValidState(state)) return null;

        const king = findKing(state, color);

        let inCheck = false;

        if (
            engine &&
            typeof engine.isInCheck === "function"
        ) {
            inCheck = engine.isInCheck(state, color);
        }

        return {
            color,
            exists: !!king,
            square: king ? king.square : null,
            inCheck: !!inCheck
        };
    }

    /* ==================== POSITION EVALUATION ==================== */

    function evaluatePosition(state) {
        if (!isValidState(state)) {
            return {
                ok: false,
                error: "حالة المباراة غير صالحة"
            };
        }

        const material = calculateMaterial(state);

        if (!material) {
            return {
                ok: false,
                error: "تعذر حساب القطع"
            };
        }

        const whiteKing = analyzeKing(state, "white");
        const blackKing = analyzeKing(state, "black");

        const legalMoves = getLegalMoves(state);
        const status = getStatus(state);

        let score = material.difference;

        if (whiteKing && whiteKing.inCheck) {
            score -= 35;
        }

        if (blackKing && blackKing.inCheck) {
            score += 35;
        }

        const currentTurn = getTurn(state);

        let position = "متوازنة";

        if (score > 300) {
            position = "أفضلية واضحة للأبيض";
        } else if (score > 100) {
            position = "أفضلية بسيطة للأبيض";
        } else if (score < -300) {
            position = "أفضلية واضحة للأسود";
        } else if (score < -100) {
            position = "أفضلية بسيطة للأسود";
        }

        if (status && status.checkmate) {
            position = "كش مات";
        }

        return {
            ok: true,
            score,
            position,
            currentTurn,
            legalMoveCount: legalMoves.length,
            material,
            kings: {
                white: whiteKing,
                black: blackKing
            },
            status
        };
    }

    /* ==================== MOVE CLASSIFICATION ==================== */

    function classifyMove(move) {
        if (!move || typeof move !== "object") {
            return {
                grade: "غير معروف",
                label: "نقلة غير معروفة",
                score: null
            };
        }

        const notation = String(
            move.san || move.notation || ""
        );

        const isMate =
            notation.includes("#") ||
            move.checkmate === true;

        const isCheck =
            notation.includes("+") ||
            move.check === true;

        const isPromotion = !!move.promotion;
        const isCastle = !!move.castle;
        const isCapture = !!move.captured;

        if (isMate) {
            return {
                grade: "ممتازة",
                label: "كش مات",
                score: 100
            };
        }

        if (isPromotion) {
            return {
                grade: "مميزة",
                label: "ترقية بيدق",
                score: 95
            };
        }

        if (isCheck && isCapture) {
            return {
                grade: "قوية",
                label: "أخذ مع كش",
                score: 90
            };
        }

        if (isCheck) {
            return {
                grade: "جيدة",
                label: "كش",
                score: 80
            };
        }

        if (isCapture) {
            return {
                grade: "جيدة",
                label: "أخذ قطعة",
                score: 70
            };
        }

        if (isCastle) {
            return {
                grade: "جيدة",
                label: "تبييت",
                score: 75
            };
        }

        return {
            grade: "عادية",
            label: "نقلة عادية",
            score: 50
        };
    }

    /* ==================== HISTORY ANALYSIS ==================== */

    function analyzeHistory(state) {
        const engine = getEngine();

        if (!isValidState(state)) {
            return {
                ok: false,
                error: "حالة المباراة غير صالحة"
            };
        }

        if (!engine || typeof engine.getHistory !== "function") {
            return {
                ok: false,
                error: "سجل النقلات غير متاح"
            };
        }

        const history = engine.getHistory(state) || [];

        const moves = history.map((move, index) => {

            const classification = classifyMove(move);

            return {
                number: index + 1,
                from: move.from || null,
                to: move.to || null,
                piece: move.piece || null,
                captured: move.captured || null,
                notation: move.san || move.notation || "",
                turn: move.turn || null,
                promotion: move.promotion || null,
                castle: move.castle || null,
                classification
            };
        });

        const summary = {
            totalMoves: moves.length,
            captures: 0,
            checks: 0,
            promotions: 0,
            castles: 0,
            excellentMoves: 0,
            goodMoves: 0,
            normalMoves: 0
        };

        for (const move of moves) {

            if (move.captured) summary.captures++;

            if (
                move.notation.includes("+") ||
                move.notation.includes("#")
            ) {
                summary.checks++;
            }

            if (move.promotion) summary.promotions++;
            if (move.castle) summary.castles++;

            const grade = move.classification.grade;

            if (
                grade === "ممتازة" ||
                grade === "مميزة"
            ) {
                summary.excellentMoves++;
            } else if (
                grade === "جيدة" ||
                grade === "قوية"
            ) {
                summary.goodMoves++;
            } else {
                summary.normalMoves++;
            }
        }

        return {
            ok: true,
            moves,
            summary
        };
    }

    /* ==================== POSITION REPORT ==================== */

    function createReport(state) {
        const position = evaluatePosition(state);

        if (!position.ok) {
            return position;
        }

        const history = analyzeHistory(state);

        const recommendations = [];

        if (position.kings.white.inCheck) {
            recommendations.push(
                "ملك الأبيض في حالة كش ويحتاج إلى التعامل مع التهديد"
            );
        }

        if (position.kings.black.inCheck) {
            recommendations.push(
                "ملك الأسود في حالة كش ويحتاج إلى التعامل مع التهديد"
            );
        }

        if (position.legalMoveCount === 0) {
            recommendations.push(
                "لا توجد نقلات قانونية متاحة للاعب الحالي"
            );
        }

        if (position.material.advantage === "white") {
            recommendations.push(
                "الأبيض يمتلك أفضلية مادية في القطع"
            );
        } else if (position.material.advantage === "black") {
            recommendations.push(
                "الأسود يمتلك أفضلية مادية في القطع"
            );
        } else {
            recommendations.push(
                "القيمة المادية لقطع الطرفين متساوية"
            );
        }

        return {
            ok: true,
            version: VERSION,
            position,
            history: history.ok ? history : null,
            recommendations
        };
    }

    /* ==================== MOVE OPPORTUNITIES ==================== */

    function getMoveOpportunities(state) {
        if (!isValidState(state)) {
            return {
                ok: false,
                error: "حالة المباراة غير صالحة"
            };
        }

        const moves = getLegalMoves(state);

        const opportunities = {
            all: moves,
            captures: [],
            promotions: [],
            castles: [],
            checks: []
        };

        for (const move of moves) {

            if (move.captured) {
                opportunities.captures.push(move);
            }

            if (move.promotion) {
                opportunities.promotions.push(move);
            }

            if (move.castle) {
                opportunities.castles.push(move);
            }

            const notation = String(
                move.san || move.notation || ""
            );

            if (
                notation.includes("+") ||
                notation.includes("#") ||
                move.check === true
            ) {
                opportunities.checks.push(move);
            }
        }

        return {
            ok: true,
            count: moves.length,
            opportunities
        };
    }

    /* ==================== PUBLIC API ==================== */

    const ChessAnalysis = {

        getVersion() {
            return VERSION;
        },

        evaluatePosition,

        calculateMaterial,

        analyzeKing,

        findKing,

        classifyMove,

        analyzeHistory,

        createReport,

        getMoveOpportunities,

        getLegalMoveCount(state) {
            if (!isValidState(state)) return 0;
            return getLegalMoves(state).length;
        },

        getPieceValues() {
            return { ...PIECE_VALUES };
        },

        isAvailable() {
            return !!getEngine();
        }
    };

    global.ChessAnalysis = ChessAnalysis;

})(window);