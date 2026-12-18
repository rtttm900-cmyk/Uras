/* ============================================================
   CHESS ARENA — STATISTICS SYSTEM
   FILE: Stats.js
   VERSION: 1.0.0

   FEATURES:
   - Match statistics
   - Wins / Losses / Draws
   - Win percentage
   - Winning and losing streaks
   - Match history
   - White / Black statistics
   - Performance summaries
   - Automatic local saving

   DEPENDS ON:
   - Storage.js (optional)
   ============================================================ */

"use strict";

(function (global) {

    /* ==================== CONFIG ==================== */

    const VERSION = "1.0.0";
    const STORAGE_KEY = "chessArenaStats";
    const MAX_MATCH_HISTORY = 500;

    /* ==================== DEFAULT DATA ==================== */

    function createDefaultStats() {
        return {
            totalGames: 0,
            wins: 0,
            losses: 0,
            draws: 0,

            currentWinStreak: 0,
            bestWinStreak: 0,
            currentLossStreak: 0,
            bestLossStreak: 0,

            totalMoves: 0,
            totalPlayTime: 0,

            white: {
                games: 0,
                wins: 0,
                losses: 0,
                draws: 0
            },

            black: {
                games: 0,
                wins: 0,
                losses: 0,
                draws: 0
            },

            difficulties: {
                beginner: { games: 0, wins: 0, losses: 0, draws: 0 },
                medium: { games: 0, wins: 0, losses: 0, draws: 0 },
                advanced: { games: 0, wins: 0, losses: 0, draws: 0 },
                expert: { games: 0, wins: 0, losses: 0, draws: 0 }
            },

            history: [],
            createdAt: new Date().toISOString(),
            updatedAt: null
        };
    }

    /* ==================== HELPERS ==================== */

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function isValidNumber(value) {
        return Number.isFinite(Number(value)) && Number(value) >= 0;
    }

    function normalizeResult(result) {
        const value = String(result || "").toLowerCase();

        if (["win", "won", "victory", "فوز", "فائز"].includes(value)) {
            return "win";
        }

        if (["loss", "lose", "lost", "defeat", "خسارة", "خاسر"].includes(value)) {
            return "loss";
        }

        if (["draw", "tie", "تعادل"].includes(value)) {
            return "draw";
        }

        return null;
    }

    function normalizeColor(color) {
        const value = String(color || "").toLowerCase();

        if (["white", "w", "أبيض", "الابيض", "الأبيض"].includes(value)) {
            return "white";
        }

        if (["black", "b", "أسود", "اسود", "الأسود"].includes(value)) {
            return "black";
        }

        return null;
    }

    function normalizeDifficulty(difficulty) {
        const value = String(difficulty || "").toLowerCase();

        const aliases = {
            "1": "beginner",
            "easy": "beginner",
            "beginner": "beginner",
            "مبتدئ": "beginner",

            "2": "medium",
            "متوسط": "medium",
            "medium": "medium",

            "3": "advanced",
            "hard": "advanced",
            "advanced": "advanced",
            "متقدم": "advanced",

            "4": "expert",
            "expert": "expert",
            "خبير": "expert"
        };

        return aliases[value] || null;
    }

    function safeDate(value) {
        const date = value ? new Date(value) : new Date();

        return Number.isNaN(date.getTime())
            ? new Date().toISOString()
            : date.toISOString();
    }

    /* ==================== STORAGE ==================== */

    function loadStats() {

        try {

            const raw = global.localStorage.getItem(STORAGE_KEY);

            if (!raw) return createDefaultStats();

            const saved = JSON.parse(raw);

            if (!saved || typeof saved !== "object") {
                return createDefaultStats();
            }

            const defaults = createDefaultStats();

            return {
                ...defaults,
                ...saved,

                white: {
                    ...defaults.white,
                    ...(saved.white || {})
                },

                black: {
                    ...defaults.black,
                    ...(saved.black || {})
                },

                difficulties: {
                    ...defaults.difficulties,
                    ...(saved.difficulties || {})
                },

                history: Array.isArray(saved.history)
                    ? saved.history.slice(0, MAX_MATCH_HISTORY)
                    : []
            };

        } catch (error) {
            console.warn("Stats loading failed:", error);
            return createDefaultStats();
        }
    }

    let stats = loadStats();

    function saveStats() {

        stats.updatedAt = new Date().toISOString();

        try {

            global.localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(stats)
            );

            return true;

        } catch (error) {
            console.warn("Stats saving failed:", error);
            return false;
        }
    }

    /* ==================== RECORD MATCH ==================== */

    function recordMatch(data = {}) {

        if (!data || typeof data !== "object") {
            return {
                ok: false,
                error: "بيانات المباراة غير صالحة"
            };
        }

        const result = normalizeResult(data.result);
        const color = normalizeColor(data.color);

        if (!result) {
            return {
                ok: false,
                error: "نتيجة المباراة غير صحيحة"
            };
        }

        if (!color) {
            return {
                ok: false,
                error: "لون اللاعب غير صحيح"
            };
        }

        const moves = Number(data.moves || 0);
        const duration = Number(data.duration || 0);

        if (!isValidNumber(moves) || !isValidNumber(duration)) {
            return {
                ok: false,
                error: "عدد النقلات أو مدة المباراة غير صحيحة"
            };
        }

        const difficulty = normalizeDifficulty(data.difficulty);

        const match = {
            id: createMatchId(),
            result,
            color,
            opponent: String(data.opponent || "Computer"),
            difficulty: difficulty || "unknown",
            moves: Math.floor(moves),
            duration: Math.floor(duration),
            termination: String(data.termination || ""),
            date: safeDate(data.date),
            opening: String(data.opening || ""),
            finalPosition: String(data.finalPosition || "")
        };

        /* Overall statistics */

        stats.totalGames++;

        if (result === "win") {
            stats.wins++;
            stats.currentWinStreak++;
            stats.currentLossStreak = 0;

            stats.bestWinStreak = Math.max(
                stats.bestWinStreak,
                stats.currentWinStreak
            );

        } else if (result === "loss") {
            stats.losses++;
            stats.currentLossStreak++;
            stats.currentWinStreak = 0;

            stats.bestLossStreak = Math.max(
                stats.bestLossStreak,
                stats.currentLossStreak
            );

        } else {
            stats.draws++;
            stats.currentWinStreak = 0;
            stats.currentLossStreak = 0;
        }

        stats.totalMoves += match.moves;
        stats.totalPlayTime += match.duration;

        /* Color statistics */

        const colorStats = stats[color];

        colorStats.games++;

        if (result === "win") colorStats.wins++;
        if (result === "loss") colorStats.losses++;
        if (result === "draw") colorStats.draws++;

        /* Difficulty statistics */

        if (difficulty && stats.difficulties[difficulty]) {

            const difficultyStats = stats.difficulties[difficulty];

            difficultyStats.games++;

            if (result === "win") difficultyStats.wins++;
            if (result === "loss") difficultyStats.losses++;
            if (result === "draw") difficultyStats.draws++;
        }

        /* Match history */

        stats.history.unshift(match);

        if (stats.history.length > MAX_MATCH_HISTORY) {
            stats.history.length = MAX_MATCH_HISTORY;
        }

        const saved = saveStats();

        return {
            ok: true,
            saved,
            match: clone(match),
            summary: getSummary()
        };
    }

    function createMatchId() {
        return (
            "match_" +
            Date.now().toString(36) +
            "_" +
            Math.random().toString(36).slice(2, 9)
        );
    }

    /* ==================== SUMMARY ==================== */

    function getWinRate() {

        if (stats.totalGames === 0) return 0;

        return Number(
            (stats.wins / stats.totalGames * 100).toFixed(1)
        );
    }

    function getSummary() {

        return {
            totalGames: stats.totalGames,
            wins: stats.wins,
            losses: stats.losses,
            draws: stats.draws,

            winRate: getWinRate(),

            currentWinStreak: stats.currentWinStreak,
            bestWinStreak: stats.bestWinStreak,

            currentLossStreak: stats.currentLossStreak,
            bestLossStreak: stats.bestLossStreak,

            totalMoves: stats.totalMoves,
            totalPlayTime: stats.totalPlayTime,

            averageMovesPerGame:
                stats.totalGames
                    ? Number(
                        (stats.totalMoves / stats.totalGames).toFixed(1)
                    )
                    : 0,

            averagePlayTime:
                stats.totalGames
                    ? Math.round(stats.totalPlayTime / stats.totalGames)
                    : 0
        };
    }

    /* ==================== COLOR STATISTICS ==================== */

    function getColorStats(color) {

        const normalized = normalizeColor(color);

        if (!normalized) {
            return {
                ok: false,
                error: "اللون غير صحيح"
            };
        }

        const data = stats[normalized];

        return {
            ok: true,
            color: normalized,
            ...clone(data),
            winRate: data.games
                ? Number((data.wins / data.games * 100).toFixed(1))
                : 0
        };
    }

    /* ==================== DIFFICULTY STATISTICS ==================== */

    function getDifficultyStats(difficulty = null) {

        if (difficulty) {

            const normalized = normalizeDifficulty(difficulty);

            if (!normalized || !stats.difficulties[normalized]) {
                return {
                    ok: false,
                    error: "مستوى الصعوبة غير معروف"
                };
            }

            return {
                ok: true,
                difficulty: normalized,
                ...clone(stats.difficulties[normalized])
            };
        }

        return {
            ok: true,
            difficulties: clone(stats.difficulties)
        };
    }

    /* ==================== MATCH HISTORY ==================== */

    function getHistory(options = {}) {

        const limit = Math.max(
            1,
            Math.min(
                MAX_MATCH_HISTORY,
                Math.floor(Number(options.limit) || 50)
            )
        );

        let history = [...stats.history];

        if (options.result) {

            const result = normalizeResult(options.result);

            if (!result) {
                return {
                    ok: false,
                    error: "نوع النتيجة غير صحيح"
                };
            }

            history = history.filter(
                match => match.result === result
            );
        }

        if (options.color) {

            const color = normalizeColor(options.color);

            if (!color) {
                return {
                    ok: false,
                    error: "اللون غير صحيح"
                };
            }

            history = history.filter(
                match => match.color === color
            );
        }

        if (options.difficulty) {

            const difficulty = normalizeDifficulty(options.difficulty);

            history = history.filter(
                match => match.difficulty === difficulty
            );
        }

        return {
            ok: true,
            total: history.length,
            matches: clone(history.slice(0, limit))
        };
    }

    function getMatch(matchId) {

        const match = stats.history.find(
            item => item.id === matchId
        );

        return match ? clone(match) : null;
    }

    function deleteMatch(matchId) {

        const index = stats.history.findIndex(
            item => item.id === matchId
        );

        if (index === -1) {
            return {
                ok: false,
                error: "المباراة غير موجودة"
            };
        }

        /*
         * لا نحذف مباراة من سجل النتائج فقط؛
         * لأن ذلك سيجعل الإحصائيات الإجمالية غير متطابقة.
         * إعادة بناء الإحصائيات تتم عبر rebuildStats().
         */

        stats.history.splice(index, 1);

        rebuildStats();

        saveStats();

        return {
            ok: true,
            message: "تم حذف المباراة وتحديث الإحصائيات"
        };
    }

    /* ==================== REBUILD STATISTICS ==================== */

    function rebuildStats() {

        const history = [...stats.history];

        const rebuilt = createDefaultStats();

        stats = rebuilt;

        /*
         * إعادة بناء جميع الإحصائيات من سجل المباريات.
         * لا نستخدم recordMatch هنا حتى لا تتكرر عمليات الحفظ.
         */

        for (const match of history.reverse()) {

            const result = normalizeResult(match.result);
            const color = normalizeColor(match.color);

            if (!result || !color) continue;

            stats.totalGames++;

            if (result === "win") {
                stats.wins++;
                stats.currentWinStreak++;

                stats.bestWinStreak = Math.max(
                    stats.bestWinStreak,
                    stats.currentWinStreak
                );

                stats.currentLossStreak = 0;

            } else if (result === "loss") {
                stats.losses++;
                stats.currentLossStreak++;

                stats.bestLossStreak = Math.max(
                    stats.bestLossStreak,
                    stats.currentLossStreak
                );

                stats.currentWinStreak = 0;

            } else {
                stats.draws++;
                stats.currentWinStreak = 0;
                stats.currentLossStreak = 0;
            }

            stats.totalMoves += Number(match.moves) || 0;
            stats.totalPlayTime += Number(match.duration) || 0;

            stats[color].games++;
            stats[color][result === "win" ? "wins" :
                result === "loss" ? "losses" : "draws"]++;

            const difficulty = match.difficulty;

            if (stats.difficulties[difficulty]) {
                stats.difficulties[difficulty].games++;
                stats.difficulties[difficulty][
                    result === "win" ? "wins" :
                    result === "loss" ? "losses" : "draws"
                ]++;
            }
        }

        stats.history = history.reverse().slice(0, MAX_MATCH_HISTORY);

        return getSummary();
    }

    /* ==================== EXPORT / RESET ==================== */

    function exportStats() {

        return JSON.stringify({
            version: VERSION,
            exportedAt: new Date().toISOString(),
            statistics: stats
        }, null, 2);
    }

    function importStats(json) {

        try {

            const imported = typeof json === "string"
                ? JSON.parse(json)
                : json;

            if (
                !imported ||
                typeof imported !== "object" ||
                !imported.statistics ||
                !Array.isArray(imported.statistics.history)
            ) {
                return {
                    ok: false,
                    error: "ملف الإحصائيات غير صالح"
                };
            }

            const history = imported.statistics.history;

            if (history.length > MAX_MATCH_HISTORY) {
                return {
                    ok: false,
                    error: "سجل المباريات أكبر من الحد المسموح"
                };
            }

            stats = {
                ...createDefaultStats(),
                ...imported.statistics,
                history: clone(history)
            };

            rebuildStats();
            saveStats();

            return {
                ok: true,
                message: "تم استيراد الإحصائيات بنجاح",
                summary: getSummary()
            };

        } catch (error) {

            return {
                ok: false,
                error: "تعذر قراءة بيانات الإحصائيات"
            };
        }
    }

    function resetStats() {

        stats = createDefaultStats();

        saveStats();

        return {
            ok: true,
            message: "تمت إعادة ضبط الإحصائيات"
        };
    }

    /* ==================== PUBLIC API ==================== */

    const ChessStats = {

        getVersion() {
            return VERSION;
        },

        recordMatch,
        getSummary,
        getWinRate,

        getColorStats,
        getDifficultyStats,

        getHistory,
        getMatch,
        deleteMatch,

        exportStats,
        importStats,

        resetStats,
        rebuildStats,

        getAll() {
            return clone(stats);
        },

        isAvailable() {
            return true;
        }

    };

    global.ChessStats = ChessStats;

})(window);