/* ============================================================
   CHESS ARENA
   CHESS RULES & GAME ENGINE
   FILE: Engine.js
   VERSION: 1.1
   RESPONSIBILITY: Chess rules and move validation
   SPECIAL RULE: King can move to attacked squares
============================================================ */

"use strict";

(() => {

    /* ========================================================
       1. CONSTANTS
    ======================================================== */

    const FILES = "abcdefgh";

    const PROMOTIONS = ["q", "r", "b", "n"];

    const KNIGHT_DIRECTIONS = [
        [-2, -1], [-2, 1],
        [-1, -2], [-1, 2],
        [1, -2], [1, 2],
        [2, -1], [2, 1]
    ];

    const KING_DIRECTIONS = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1], [0, 1],
        [1, -1], [1, 0], [1, 1]
    ];

    const ROOK_DIRECTIONS = [
        [-1, 0], [1, 0],
        [0, -1], [0, 1]
    ];

    const BISHOP_DIRECTIONS = [
        [-1, -1], [-1, 1],
        [1, -1], [1, 1]
    ];

    /* ========================================================
       2. BASIC UTILITIES
    ======================================================== */

    function opposite(color) {
        return color === "white" ? "black" : "white";
    }

    function colorCode(color) {
        return color === "white" ? "w" : "b";
    }

    function isInside(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    function squareToCoords(square) {
        if (typeof square !== "string" || !/^[a-h][1-8]$/.test(square)) {
            return null;
        }

        return {
            row: 8 - Number(square[1]),
            col: FILES.indexOf(square[0])
        };
    }

    function coordsToSquare(row, col) {
        if (!isInside(row, col)) return null;
        return FILES[col] + (8 - row);
    }

    function cloneBoard(board) {
        return board.map(row => [...row]);
    }

    function cloneRights(rights) {
        return {
            white: {
                kingSide: rights.white.kingSide,
                queenSide: rights.white.queenSide
            },
            black: {
                kingSide: rights.black.kingSide,
                queenSide: rights.black.queenSide
            }
        };
    }

    function cloneState(state) {
        return {
            board: cloneBoard(state.board),
            turn: state.turn,
            castling: cloneRights(state.castling),
            enPassant: state.enPassant,
            halfmove: state.halfmove,
            fullmove: state.fullmove,
            history: [...state.history],
            repetition: { ...state.repetition },
            ended: state.ended
        };
    }

    function getPieceColor(piece) {
        if (!piece) return null;
        return piece[0] === "w" ? "white" : "black";
    }

    function getPieceType(piece) {
        if (!piece) return null;
        return piece[1];
    }

    function findKing(board, color) {
        const king = colorCode(color) + "K";

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (board[row][col] === king) {
                    return { row, col };
                }
            }
        }

        return null;
    }

    /* ========================================================
       3. INITIAL BOARD
    ======================================================== */

    function createInitialBoard() {
        return [
            ["bR", "bN", "bB", "bQ", "bK", "bB", "bN", "bR"],
            Array(8).fill("bP"),
            Array(8).fill(null),
            Array(8).fill(null),
            Array(8).fill(null),
            Array(8).fill(null),
            Array(8).fill("wP"),
            ["wR", "wN", "wB", "wQ", "wK", "wB", "wN", "wR"]
        ];
    }

    /* ========================================================
       4. GAME CREATION
    ======================================================== */

    function createGame() {
        const state = {
            board: createInitialBoard(),
            turn: "white",

            castling: {
                white: {
                    kingSide: true,
                    queenSide: true
                },
                black: {
                    kingSide: true,
                    queenSide: true
                }
            },

            enPassant: null,
            halfmove: 0,
            fullmove: 1,
            history: [],
            repetition: {},
            ended: false
        };

        state.repetition[getPositionKey(state)] = 1;

        return state;
    }

    /* ========================================================
       5. ATTACK DETECTION
    ======================================================== */

    function isSquareAttacked(board, row, col, byColor) {
        const enemy = colorCode(byColor);

        const pawnDirection = byColor === "white" ? 1 : -1;
        const pawnRow = row + pawnDirection;

        for (const dc of [-1, 1]) {
            const pawnCol = col + dc;

            if (
                isInside(pawnRow, pawnCol) &&
                board[pawnRow][pawnCol] === enemy + "P"
            ) {
                return true;
            }
        }

        for (const [dr, dc] of KNIGHT_DIRECTIONS) {
            const r = row + dr;
            const c = col + dc;

            if (isInside(r, c) && board[r][c] === enemy + "N") {
                return true;
            }
        }

        for (const [dr, dc] of KING_DIRECTIONS) {
            const r = row + dr;
            const c = col + dc;

            if (isInside(r, c) && board[r][c] === enemy + "K") {
                return true;
            }
        }

        const directions = [
            { moves: ROOK_DIRECTIONS, pieces: ["R", "Q"] },
            { moves: BISHOP_DIRECTIONS, pieces: ["B", "Q"] }
        ];

        for (const group of directions) {
            for (const [dr, dc] of group.moves) {
                let r = row + dr;
                let c = col + dc;

                while (isInside(r, c)) {
                    const piece = board[r][c];

                    if (piece) {
                        if (
                            getPieceColor(piece) === byColor &&
                            group.pieces.includes(getPieceType(piece))
                        ) {
                            return true;
                        }

                        break;
                    }

                    r += dr;
                    c += dc;
                }
            }
        }

        return false;
    }

    /* ========================================================
       6. CHECK DETECTION
    ======================================================== */

    function isInCheck(state, color = state.turn) {
        const king = findKing(state.board, color);

        if (!king) return true;

        return isSquareAttacked(
            state.board,
            king.row,
            king.col,
            opposite(color)
        );
    }

    /* ========================================================
       7. PAWN MOVES
    ======================================================== */

    function generatePawnMoves(state, row, col, moves) {
        const board = state.board;
        const piece = board[row][col];
        const color = getPieceColor(piece);

        const direction = color === "white" ? -1 : 1;
        const startRow = color === "white" ? 6 : 1;
        const promotionRow = color === "white" ? 0 : 7;

        const oneStep = row + direction;

        if (isInside(oneStep, col) && !board[oneStep][col]) {
            addPawnMove(moves, row, col, oneStep, col, promotionRow);

            const twoStep = row + direction * 2;

            if (row === startRow && !board[twoStep][col]) {
                moves.push({
                    from: coordsToSquare(row, col),
                    to: coordsToSquare(twoStep, col)
                });
            }
        }

        for (const dc of [-1, 1]) {
            const targetRow = row + direction;
            const targetCol = col + dc;

            if (!isInside(targetRow, targetCol)) continue;

            const target = board[targetRow][targetCol];

            if (
                target &&
                getPieceColor(target) !== color &&
                getPieceType(target) !== "K"
            ) {
                addPawnMove(moves, row, col, targetRow, targetCol, promotionRow);
            }

            if (
                state.enPassant === coordsToSquare(targetRow, targetCol)
            ) {
                moves.push({
                    from: coordsToSquare(row, col),
                    to: coordsToSquare(targetRow, targetCol),
                    enPassant: true
                });
            }
        }
    }

    function addPawnMove(moves, fromRow, fromCol, toRow, toCol, promotionRow) {
        const move = {
            from: coordsToSquare(fromRow, fromCol),
            to: coordsToSquare(toRow, toCol)
        };

        if (toRow === promotionRow) {
            PROMOTIONS.forEach(promotion => {
                moves.push({ ...move, promotion });
            });
        } else {
            moves.push(move);
        }
    }

    /* ========================================================
       8. KNIGHT MOVES
    ======================================================== */

    function generateKnightMoves(state, row, col, moves) {
        for (const [dr, dc] of KNIGHT_DIRECTIONS) {
            const r = row + dr;
            const c = col + dc;

            if (!isInside(r, c)) continue;

            const target = state.board[r][c];

            if (
                !target ||
                (
                    getPieceColor(target) !== state.turn &&
                    getPieceType(target) !== "K"
                )
            ) {
                moves.push({
                    from: coordsToSquare(row, col),
                    to: coordsToSquare(r, c)
                });
            }
        }
    }

    /* ========================================================
       9. SLIDING PIECES
    ======================================================== */

    function generateSlidingMoves(state, row, col, moves, directions) {
        for (const [dr, dc] of directions) {
            let r = row + dr;
            let c = col + dc;

            while (isInside(r, c)) {
                const target = state.board[r][c];

                if (!target) {
                    moves.push({
                        from: coordsToSquare(row, col),
                        to: coordsToSquare(r, c)
                    });
                } else {
                    if (
                        getPieceColor(target) !== state.turn &&
                        getPieceType(target) !== "K"
                    ) {
                        moves.push({
                            from: coordsToSquare(row, col),
                            to: coordsToSquare(r, c)
                        });
                    }

                    break;
                }

                r += dr;
                c += dc;
            }
        }
    }

    /* ========================================================
       10. KING MOVES
    ======================================================== */

    function generateKingMoves(state, row, col, moves) {
        for (const [dr, dc] of KING_DIRECTIONS) {
            const r = row + dr;
            const c = col + dc;

            if (!isInside(r, c)) continue;

            const target = state.board[r][c];

            if (
                !target ||
                (
                    getPieceColor(target) !== state.turn &&
                    getPieceType(target) !== "K"
                )
            ) {
                moves.push({
                    from: coordsToSquare(row, col),
                    to: coordsToSquare(r, c)
                });
            }
        }

        generateCastlingMoves(state, row, col, moves);
    }

    /* ========================================================
       11. CASTLING
    ======================================================== */

    function generateCastlingMoves(state, row, col, moves) {
        const color = state.turn;
        const homeRow = color === "white" ? 7 : 0;

        if (
            row !== homeRow ||
            col !== 4 ||
            isInCheck(state, color)
        ) {
            return;
        }

        const rights = state.castling[color];
        const enemy = opposite(color);

        if (
            rights.kingSide &&
            !state.board[homeRow][5] &&
            !state.board[homeRow][6] &&
            state.board[homeRow][7] === colorCode(color) + "R" &&
            !isSquareAttacked(state.board, homeRow, 5, enemy) &&
            !isSquareAttacked(state.board, homeRow, 6, enemy)
        ) {
            moves.push({
                from: coordsToSquare(homeRow, 4),
                to: coordsToSquare(homeRow, 6),
                castle: "kingSide"
            });
        }

        if (
            rights.queenSide &&
            !state.board[homeRow][1] &&
            !state.board[homeRow][2] &&
            !state.board[homeRow][3] &&
            state.board[homeRow][0] === colorCode(color) + "R" &&
            !isSquareAttacked(state.board, homeRow, 3, enemy) &&
            !isSquareAttacked(state.board, homeRow, 2, enemy)
        ) {
            moves.push({
                from: coordsToSquare(homeRow, 4),
                to: coordsToSquare(homeRow, 2),
                castle: "queenSide"
            });
        }
    }

    /* ========================================================
       12. GENERATE PSEUDO MOVES
    ======================================================== */

    function generatePseudoMoves(state) {
        const moves = [];

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = state.board[row][col];

                if (!piece || getPieceColor(piece) !== state.turn) {
                    continue;
                }

                switch (getPieceType(piece)) {
                    case "P":
                        generatePawnMoves(state, row, col, moves);
                        break;

                    case "N":
                        generateKnightMoves(state, row, col, moves);
                        break;

                    case "B":
                        generateSlidingMoves(state, row, col, moves, BISHOP_DIRECTIONS);
                        break;

                    case "R":
                        generateSlidingMoves(state, row, col, moves, ROOK_DIRECTIONS);
                        break;

                    case "Q":
                        generateSlidingMoves(
                            state,
                            row,
                            col,
                            moves,
                            [...ROOK_DIRECTIONS, ...BISHOP_DIRECTIONS]
                        );
                        break;

                    case "K":
                        generateKingMoves(state, row, col, moves);
                        break;
                }
            }
        }

        return moves;
    }

    /* ========================================================
       13. APPLY MOVE INTERNALLY
    ======================================================== */

    function applyMove(state, move) {
        const from = squareToCoords(move.from);
        const to = squareToCoords(move.to);

        if (!from || !to) return false;

        const piece = state.board[from.row][from.col];

        if (!piece) return false;

        const color = getPieceColor(piece);
        const type = getPieceType(piece);
        const captured = state.board[to.row][to.col];

        const isCapture = Boolean(captured) || Boolean(move.enPassant);

        state.board[from.row][from.col] = null;

        if (move.enPassant) {
            const capturedPawnRow = color === "white" ? to.row + 1 : to.row - 1;
            state.board[capturedPawnRow][to.col] = null;
        }

        if (move.castle) {
            if (move.castle === "kingSide") {
                state.board[to.row][5] = state.board[to.row][7];
                state.board[to.row][7] = null;
            } else {
                state.board[to.row][3] = state.board[to.row][0];
                state.board[to.row][0] = null;
            }
        }

        let finalPiece = piece;

        if (move.promotion) {
            const promotion = move.promotion.toUpperCase();

            if (!PROMOTIONS.some(item => item.toUpperCase() === promotion)) {
                return false;
            }

            finalPiece = colorCode(color) + promotion;
        }

        state.board[to.row][to.col] = finalPiece;

        if (type === "K") {
            state.castling[color].kingSide = false;
            state.castling[color].queenSide = false;
        }

        if (type === "R") {
            updateRookRights(state, color, from.row, from.col);
        }

        if (captured && getPieceType(captured) === "R") {
            updateRookRights(state, getPieceColor(captured), to.row, to.col);
        }

        state.enPassant = null;

        if (type === "P" && Math.abs(to.row - from.row) === 2) {
            state.enPassant = coordsToSquare((from.row + to.row) / 2, from.col);
        }

        state.halfmove = (type === "P" || isCapture) ? 0 : state.halfmove + 1;

        if (color === "black") {
            state.fullmove++;
        }

        state.turn = opposite(color);

        return true;
    }

    function updateRookRights(state, color, row, col) {
        const homeRow = color === "white" ? 7 : 0;

        if (row !== homeRow) return;

        if (col === 0) state.castling[color].queenSide = false;
        if (col === 7) state.castling[color].kingSide = false;
    }

    /* ========================================================
       14. LEGAL MOVE FILTERING
       KING SPECIAL RULE:
       THE KING CAN ENTER ATTACKED SQUARES.
    ======================================================== */

    function getLegalMoves(state) {
        if (!state || state.ended) return [];

        const pseudoMoves = generatePseudoMoves(state);

        return pseudoMoves.filter(move => {
            const from = squareToCoords(move.from);

            if (!from) return false;

            const piece = state.board[from.row][from.col];

            // SPECIAL RULE: Allow king movement into attacked squares.
            if (getPieceType(piece) === "K") {
                return true;
            }

            const testState = cloneState(state);

            if (!applyMove(testState, move)) {
                return false;
            }

            return !isInCheck(testState, opposite(testState.turn));
        });
    }

    /* ========================================================
       15. POSITION IDENTIFICATION
    ======================================================== */

    function getPositionKey(state) {
        const board = state.board
            .map(row => row.map(piece => piece || "-").join(""))
            .join("/");

        const rights = [
            state.castling.white.kingSide ? "K" : "",
            state.castling.white.queenSide ? "Q" : "",
            state.castling.black.kingSide ? "k" : "",
            state.castling.black.queenSide ? "q" : ""
        ].join("") || "-";

        return [
            board,
            state.turn,
            rights,
            state.enPassant || "-"
        ].join(" ");
    }

    /* ========================================================
       16. DRAW DETECTION
    ======================================================== */

    function isInsufficientMaterial(board) {
        const pieces = [];

        for (const row of board) {
            for (const piece of row) {
                if (piece && getPieceType(piece) !== "K") {
                    pieces.push(piece);
                }
            }
        }

        if (pieces.length === 0) return true;

        if (pieces.length === 1) {
            return ["B", "N"].includes(getPieceType(pieces[0]));
        }

        if (pieces.every(piece => getPieceType(piece) === "B")) {
            const bishopSquares = [];

            for (let row = 0; row < 8; row++) {
                for (let col = 0; col < 8; col++) {
                    if (
                        board[row][col] &&
                        getPieceType(board[row][col]) === "B"
                    ) {
                        bishopSquares.push((row + col) % 2);
                    }
                }
            }

            return bishopSquares.every(value => value === bishopSquares[0]);
        }

        return false;
    }

    function getDrawReason(state) {
        if (state.halfmove >= 100) {
            return "التعادل بسبب قاعدة الخمسين نقلة.";
        }

        const key = getPositionKey(state);

        if ((state.repetition[key] || 0) >= 3) {
            return "التعادل بسبب تكرار الوضعية ثلاث مرات.";
        }

        if (isInsufficientMaterial(state.board)) {
            return "التعادل بسبب عدم كفاية القطع.";
        }

        return null;
    }

    /* ========================================================
       17. MOVE NOTATION
    ======================================================== */

    function getMoveNotation(state, move, piece, captured) {
        if (move.castle === "kingSide") return "O-O";
        if (move.castle === "queenSide") return "O-O-O";

        const type = getPieceType(piece);
        const capture = captured || move.enPassant ? "x" : "";

        let notation = "";

        if (type === "P") {
            if (capture) notation += move.from[0];
        } else {
            notation += type;
        }

        notation += capture + move.to;

        if (move.promotion) {
            notation += "=" + move.promotion.toUpperCase();
        }

        return notation;
    }

    /* ========================================================
       18. MAKE MOVE
    ======================================================== */

    function makeMove(state, requestedMove) {
        if (!state || state.ended) {
            return { ok: false, error: "المباراة منتهية." };
        }

        if (!requestedMove) {
            return { ok: false, error: "النقلة غير صالحة." };
        }

        const legalMoves = getLegalMoves(state);

        const move = legalMoves.find(candidate =>
            candidate.from === requestedMove.from &&
            candidate.to === requestedMove.to &&
            (candidate.promotion || "") === (requestedMove.promotion || "")
        );

        if (!move) {
            return { ok: false, error: "هذه النقلة غير قانونية." };
        }

        const before = cloneState(state);
        const from = squareToCoords(move.from);
        const to = squareToCoords(move.to);

        const piece = state.board[from.row][from.col];
        const captured = state.board[to.row][to.col];

        const notation = getMoveNotation(state, move, piece, captured);

        if (!applyMove(state, move)) {
            return { ok: false, error: "تعذر تنفيذ النقلة." };
        }

        const key = getPositionKey(state);
        state.repetition[key] = (state.repetition[key] || 0) + 1;

        const status = getStatus(state);

        let finalNotation = notation;

        if (status.checkmate) {
            finalNotation += "#";
        } else if (isInCheck(state, state.turn)) {
            finalNotation += "+";
        }

        state.history.push({
            from: move.from,
            to: move.to,
            piece,
            captured: captured || null,
            promotion: move.promotion || null,
            castle: move.castle || null,
            enPassant: Boolean(move.enPassant),
            san: finalNotation,
            notation: finalNotation,
            turn: before.turn,
            timestamp: Date.now(),
            before
        });

        state.ended = status.over;

        return {
            ok: true,
            move: {
                ...move,
                san: finalNotation,
                notation: finalNotation
            },
            status
        };
    }

    /* ========================================================
       19. UNDO MOVE
    ======================================================== */

    function undoMove(state) {
        if (!state || !state.history.length) return false;

        const last = state.history.pop();
        const restored = last.before;

        state.board = cloneBoard(restored.board);
        state.turn = restored.turn;
        state.castling = cloneRights(restored.castling);
        state.enPassant = restored.enPassant;
        state.halfmove = restored.halfmove;
        state.fullmove = restored.fullmove;
        state.repetition = { ...restored.repetition };
        state.ended = restored.ended;

        return true;
    }

    /* ========================================================
       20. GAME STATUS
    ======================================================== */

    function getStatus(state) {
        if (!state) {
            return {
                over: true,
                message: "لا توجد مباراة."
            };
        }

        const check = isInCheck(state, state.turn);
        const legalMoves = getLegalMoves(state);

        if (legalMoves.length === 0) {
            if (check) {
                return {
                    over: true,
                    check: true,
                    checkmate: true,
                    draw: false,
                    turn: state.turn,
                    winner: opposite(state.turn),
                    message: state.turn === "white"
                        ? "كش مات! فاز الأسود."
                        : "كش مات! فاز الأبيض."
                };
            }

            return {
                over: true,
                check: false,
                checkmate: false,
                draw: true,
                turn: state.turn,
                winner: null,
                message: "تعادل بسبب الجمود (Stalemate)."
            };
        }

        const drawReason = getDrawReason(state);

        if (drawReason) {
            return {
                over: true,
                check,
                checkmate: false,
                draw: true,
                turn: state.turn,
                winner: null,
                message: drawReason
            };
        }

        return {
            over: false,
            check,
            checkmate: false,
            draw: false,
            turn: state.turn,
            winner: null,
            message: check
                ? "كش! ملك اللاعب مهدد."
                : state.turn === "white"
                    ? "دور الأبيض."
                    : "دور الأسود."
        };
    }

    /* ========================================================
       21. PUBLIC API
    ======================================================== */

    const ChessEngine = Object.freeze({

        createGame,

        getBoard(state) {
            return state ? cloneBoard(state.board) : [];
        },

        getTurn(state) {
            return state ? state.turn : null;
        },

        getLegalMoves(state) {
            return getLegalMoves(state);
        },

        getMovesFrom(state, square) {
            return getLegalMoves(state).filter(move => move.from === square);
        },

        makeMove,

        undoMove,

        getStatus,

        getHistory(state) {
            if (!state) return [];

            return state.history.map(move => ({
                from: move.from,
                to: move.to,
                piece: move.piece,
                captured: move.captured,
                promotion: move.promotion,
                castle: move.castle,
                enPassant: move.enPassant,
                san: move.san,
                notation: move.notation,
                turn: move.turn,
                timestamp: move.timestamp
            }));
        },

        isInCheck,

        isSquareAttacked,

        getPositionKey,

        getPieceAt(state, square) {
            const coords = squareToCoords(square);

            if (!state || !coords) return null;

            return state.board[coords.row][coords.col];
        },

        getMaterial(state, color) {
            const values = {
                P: 1,
                N: 3,
                B: 3,
                R: 5,
                Q: 9,
                K: 0
            };

            let total = 0;

            state.board.forEach(row => {
                row.forEach(piece => {
                    if (piece && getPieceColor(piece) === color) {
                        total += values[getPieceType(piece)];
                    }
                });
            });

            return total;
        },

        getVersion() {
            return "1.1.0";
        }
    });

    /* ========================================================
       22. REGISTER ENGINE
    ======================================================== */

    window.ChessEngine = ChessEngine;

    console.info("[Chess Arena] Chess Engine v1.1 loaded successfully.");

})();