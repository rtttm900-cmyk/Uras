/* ============================================================
   CHESS ARENA — STORAGE SYSTEM
   VERSION: 1.0.0
   FILE: Storage.js

   مسؤول عن:
   - حفظ بيانات اللاعب
   - حفظ إعدادات اللعبة
   - حفظ الإحصائيات
   - حفظ سجل المباريات
   - حفظ التقدم التدريبي
   - استرجاع البيانات
   - النسخ الاحتياطي
   - حماية البيانات من التلف
============================================================ */

(function (global) {
    "use strict";

    const CONFIG = {
        STORAGE_KEY: "chessArenaData",
        BACKUP_KEY: "chessArenaBackup",
        VERSION: 1,
        MAX_HISTORY: 500,
        MAX_SIZE: 4 * 1024 * 1024
    };

    const DEFAULT_DATA = {
        version: CONFIG.VERSION,

        player: {
            name: "Player",
            rating: 1200,
            experience: 0
        },

        settings: {
            theme: "dark",
            boardTheme: "brown",
            pieceTheme: "classic",
            sound: true,
            animations: true,
            coordinates: true,
            legalMoves: true,
            lastMove: true,
            autoQueen: false,
            language: "ar"
        },

        statistics: {
            gamesPlayed: 0,
            wins: 0,
            losses: 0,
            draws: 0,
            totalMoves: 0,
            bestWinStreak: 0,
            currentWinStreak: 0,
            totalPlayTime: 0
        },

        history: [],

        training: {
            completedLessons: [],
            completedExercises: [],
            progress: 0
        },

        game: {
            fen: null,
            pgn: null,
            moves: [],
            moveCount: 0,
            mode: "local",
            savedAt: null
        },

        preferences: {
            difficulty: "medium",
            playerColor: "white",
            gameTime: 5
        },

        metadata: {
            createdAt: Date.now(),
            updatedAt: Date.now()
        }
    };

    let cache = null;

    /* ========================================================
       UTILITIES
    ======================================================== */

    function clone(data) {
        return JSON.parse(JSON.stringify(data));
    }

    function isObject(value) {
        return value !== null &&
            typeof value === "object" &&
            !Array.isArray(value);
    }

    function mergeDefaults(defaults, saved) {
        if (!isObject(defaults) || !isObject(saved)) {
            return saved === undefined ? clone(defaults) : saved;
        }

        const result = clone(defaults);

        Object.keys(saved).forEach(key => {
            if (
                isObject(result[key]) &&
                isObject(saved[key])
            ) {
                result[key] = mergeDefaults(
                    result[key],
                    saved[key]
                );
            } else {
                result[key] = saved[key];
            }
        });

        return result;
    }

    function storageAvailable() {
        try {
            const test = "__chess_storage_test__";
            localStorage.setItem(test, "1");
            localStorage.removeItem(test);
            return true;
        } catch (error) {
            return false;
        }
    }

    function notify(type, message) {
        if (typeof global.dispatchEvent === "function") {
            global.dispatchEvent(
                new CustomEvent("chessStorage:" + type, {
                    detail: { message }
                })
            );
        }
    }

    /* ========================================================
       LOAD DATA
    ======================================================== */

    function load() {
        if (cache) {
            return clone(cache);
        }

        if (!storageAvailable()) {
            cache = clone(DEFAULT_DATA);
            return clone(cache);
        }

        try {
            const raw = localStorage.getItem(
                CONFIG.STORAGE_KEY
            );

            if (!raw) {
                cache = clone(DEFAULT_DATA);
                save(cache);
                return clone(cache);
            }

            const parsed = JSON.parse(raw);

            if (!isObject(parsed)) {
                throw new Error("Invalid saved data");
            }

            cache = mergeDefaults(
                DEFAULT_DATA,
                parsed
            );

            cache.version = CONFIG.VERSION;

            return clone(cache);

        } catch (error) {
            console.error(
                "[ChessStorage] Load error:",
                error
            );

            try {
                const backup = localStorage.getItem(
                    CONFIG.BACKUP_KEY
                );

                if (backup) {
                    cache = mergeDefaults(
                        DEFAULT_DATA,
                        JSON.parse(backup)
                    );

                    return clone(cache);
                }
            } catch (backupError) {
                console.error(
                    "[ChessStorage] Backup recovery failed:",
                    backupError
                );
            }

            cache = clone(DEFAULT_DATA);

            notify("error", "تعذر استرجاع البيانات");

            return clone(cache);
        }
    }

    /* ========================================================
       SAVE DATA
    ======================================================== */

    function save(data) {
        if (!isObject(data)) {
            return false;
        }

        try {
            const updated = mergeDefaults(
                DEFAULT_DATA,
                data
            );

            updated.version = CONFIG.VERSION;
            updated.metadata.updatedAt = Date.now();

            const serialized = JSON.stringify(updated);

            if (serialized.length > CONFIG.MAX_SIZE) {
                console.warn(
                    "[ChessStorage] Storage limit reached"
                );
                return false;
            }

            if (!storageAvailable()) {
                cache = updated;
                return false;
            }

            const previous = localStorage.getItem(
                CONFIG.STORAGE_KEY
            );

            if (previous) {
                localStorage.setItem(
                    CONFIG.BACKUP_KEY,
                    previous
                );
            }

            localStorage.setItem(
                CONFIG.STORAGE_KEY,
                serialized
            );

            cache = updated;

            notify("saved", "تم حفظ البيانات بنجاح");

            return true;

        } catch (error) {
            console.error(
                "[ChessStorage] Save error:",
                error
            );

            notify("error", "فشل حفظ البيانات");

            return false;
        }
    }

    /* ========================================================
       GET / SET
    ======================================================== */

    function get(path, fallback = null) {
        const data = load();

        if (!path) {
            return data;
        }

        const keys = path.split(".");
        let current = data;

        for (const key of keys) {
            if (
                current === null ||
                current === undefined ||
                !Object.prototype.hasOwnProperty.call(
                    current,
                    key
                )
            ) {
                return fallback;
            }

            current = current[key];
        }

        return clone(current);
    }

    function set(path, value) {
        if (!path || typeof path !== "string") {
            return false;
        }

        const data = load();
        const keys = path.split(".");
        let current = data;

        for (let i = 0; i < keys.length - 1; i++) {
            const key = keys[i];

            if (!isObject(current[key])) {
                current[key] = {};
            }

            current = current[key];
        }

        current[keys[keys.length - 1]] = clone(value);

        return save(data);
    }

    function remove(path) {
        const data = load();
        const keys = path.split(".");
        let current = data;

        for (let i = 0; i < keys.length - 1; i++) {
            current = current?.[keys[i]];

            if (!current) return false;
        }

        delete current[keys[keys.length - 1]];

        return save(data);
    }

    /* ========================================================
       SETTINGS
    ======================================================== */

    function getSettings() {
        return get("settings", clone(DEFAULT_DATA.settings));
    }

    function saveSettings(settings) {
        if (!isObject(settings)) return false;

        const data = load();

        data.settings = mergeDefaults(
            data.settings,
            settings
        );

        return save(data);
    }

    /* ========================================================
       PLAYER
    ======================================================== */

    function getPlayer() {
        return get("player");
    }

    function savePlayer(player) {
        if (!isObject(player)) return false;

        const data = load();

        data.player = mergeDefaults(
            data.player,
            player
        );

        return save(data);
    }

    /* ========================================================
       STATISTICS
    ======================================================== */

    function getStatistics() {
        return get("statistics");
    }

    function saveStatistics(statistics) {
        if (!isObject(statistics)) return false;

        const data = load();

        data.statistics = mergeDefaults(
            data.statistics,
            statistics
        );

        return save(data);
    }

    function addGameResult(result) {
        const data = load();

        if (!["win", "loss", "draw"].includes(result)) {
            return false;
        }

        data.statistics.gamesPlayed++;

        if (result === "win") {
            data.statistics.wins++;
            data.statistics.currentWinStreak++;

            data.statistics.bestWinStreak = Math.max(
                data.statistics.bestWinStreak,
                data.statistics.currentWinStreak
            );

        } else if (result === "loss") {
            data.statistics.losses++;
            data.statistics.currentWinStreak = 0;

        } else {
            data.statistics.draws++;
            data.statistics.currentWinStreak = 0;
        }

        return save(data);
    }

    /* ========================================================
       GAME HISTORY
    ======================================================== */

    function getHistory() {
        return get("history", []);
    }

    function addHistory(game) {
        if (!isObject(game)) return false;

        const data = load();

        data.history.unshift({
            ...clone(game),
            id: game.id || (
                Date.now() + "-" + Math.random()
            ),
            savedAt: Date.now()
        });

        data.history = data.history.slice(
            0,
            CONFIG.MAX_HISTORY
        );

        return save(data);
    }

    function clearHistory() {
        return set("history", []);
    }

    /* ========================================================
       CURRENT GAME
    ======================================================== */

    function saveGame(game) {
        if (!isObject(game)) return false;

        const data = load();

        data.game = mergeDefaults(
            data.game,
            game
        );

        data.game.savedAt = Date.now();

        return save(data);
    }

    function getSavedGame() {
        return get("game");
    }

    function clearSavedGame() {
        return set("game", clone(DEFAULT_DATA.game));
    }

    /* ========================================================
       TRAINING
    ======================================================== */

    function getTraining() {
        return get("training");
    }

    function saveTraining(training) {
        if (!isObject(training)) return false;

        const data = load();

        data.training = mergeDefaults(
            data.training,
            training
        );

        return save(data);
    }

    function completeLesson(lessonId) {
        if (!lessonId) return false;

        const data = load();

        if (!data.training.completedLessons.includes(lessonId)) {
            data.training.completedLessons.push(lessonId);
        }

        return save(data);
    }

    /* ========================================================
       PREFERENCES
    ======================================================== */

    function getPreferences() {
        return get("preferences");
    }

    function savePreferences(preferences) {
        if (!isObject(preferences)) return false;

        const data = load();

        data.preferences = mergeDefaults(
            data.preferences,
            preferences
        );

        return save(data);
    }

    /* ========================================================
       BACKUP / RESTORE
    ======================================================== */

    function exportData() {
        const data = load();

        return JSON.stringify(data, null, 2);
    }

    function importData(json) {
        try {
            const imported = JSON.parse(json);

            if (!isObject(imported)) {
                return false;
            }

            const restored = mergeDefaults(
                DEFAULT_DATA,
                imported
            );

            return save(restored);

        } catch (error) {
            console.error(
                "[ChessStorage] Import error:",
                error
            );

            return false;
        }
    }

    function downloadBackup() {
        const data = exportData();

        const blob = new Blob(
            [data],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "ChessArena-Backup.json";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    }

    /* ========================================================
       RESET
    ======================================================== */

    function reset() {
        const fresh = clone(DEFAULT_DATA);

        const success = save(fresh);

        if (success) {
            notify("reset", "تمت إعادة ضبط البيانات");
        }

        return success;
    }

    function clearAll() {
        try {
            localStorage.removeItem(CONFIG.STORAGE_KEY);
            localStorage.removeItem(CONFIG.BACKUP_KEY);

            cache = clone(DEFAULT_DATA);

            notify("reset", "تم مسح البيانات");

            return true;

        } catch (error) {
            console.error(error);
            return false;
        }
    }

    /* ========================================================
       PUBLIC API
    ======================================================== */

    const ChessStorage = Object.freeze({

        CONFIG,

        DEFAULT_DATA: clone(DEFAULT_DATA),

        load,
        save,

        get,
        set,
        remove,

        getSettings,
        saveSettings,

        getPlayer,
        savePlayer,

        getStatistics,
        saveStatistics,
        addGameResult,

        getHistory,
        addHistory,
        clearHistory,

        saveGame,
        getSavedGame,
        clearSavedGame,

        getTraining,
        saveTraining,
        completeLesson,

        getPreferences,
        savePreferences,

        exportData,
        importData,
        downloadBackup,

        reset,
        clearAll,

        isAvailable: storageAvailable

    });

    global.ChessStorage = ChessStorage;

    console.log(
        "%c CHESS ARENA STORAGE READY ",
        "background:#b58a50;color:#111;padding:8px;font-weight:bold;"
    );

})(window);