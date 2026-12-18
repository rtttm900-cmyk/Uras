/* ============================================================
   CHESS ARENA — SOUND SYSTEM
   FILE: Sound.js
   VERSION: 1.0.0

   FEATURES:
   - Move sound
   - Capture sound
   - Check sound
   - Checkmate sound
   - Castling sound
   - Promotion sound
   - Button sound
   - Volume control
   - Mute / Unmute
   - Custom sound support

   DEPENDS ON:
   - None
   ============================================================ */

"use strict";

(function (global) {

    /* ==================== CONFIG ==================== */

    const VERSION = "1.0.0";
    const STORAGE_KEY = "chessArenaSoundSettings";

    const DEFAULT_SETTINGS = {
        enabled: true,
        volume: 0.45,
        effects: {
            move: true,
            capture: true,
            check: true,
            checkmate: true,
            castle: true,
            promotion: true,
            button: true,
            gameStart: true,
            gameEnd: true,
            notification: true
        }
    };

    /* ==================== AUDIO ENGINE ==================== */

    let audioContext = null;
    let masterGain = null;
    let initialized = false;

    const customSounds = new Map();

    /* ==================== HELPERS ==================== */

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, Number(value) || 0));
    }

    function loadSettings() {

        try {

            const saved = global.localStorage.getItem(STORAGE_KEY);

            if (!saved) return clone(DEFAULT_SETTINGS);

            const parsed = JSON.parse(saved);

            return {
                ...clone(DEFAULT_SETTINGS),
                ...parsed,
                effects: {
                    ...clone(DEFAULT_SETTINGS.effects),
                    ...(parsed.effects || {})
                }
            };

        } catch (error) {
            console.warn("Sound settings could not be loaded:", error);
            return clone(DEFAULT_SETTINGS);
        }
    }

    let settings = loadSettings();

    function saveSettings() {

        try {

            global.localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(settings)
            );

            return true;

        } catch (error) {
            console.warn("Sound settings could not be saved:", error);
            return false;
        }
    }

    /* ==================== INITIALIZATION ==================== */

    function initialize() {

        const AudioContextClass =
            global.AudioContext ||
            global.webkitAudioContext;

        if (!AudioContextClass) {
            return {
                ok: false,
                error: "المتصفح لا يدعم تشغيل الصوت"
            };
        }

        try {

            if (!audioContext) {
                audioContext = new AudioContextClass();

                masterGain = audioContext.createGain();
                masterGain.gain.value = settings.volume;

                masterGain.connect(audioContext.destination);
            }

            if (audioContext.state === "suspended") {
                audioContext.resume();
            }

            initialized = true;

            return {
                ok: true,
                state: audioContext.state
            };

        } catch (error) {

            console.warn("Audio initialization failed:", error);

            return {
                ok: false,
                error: "تعذر تشغيل نظام الصوت"
            };
        }
    }

    function ensureAudio() {

        if (!audioContext || !masterGain) {
            return false;
        }

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        return true;
    }

    /* ==================== SOUND GENERATOR ==================== */

    function playTone(frequency, duration, options = {}) {

        if (!settings.enabled || !ensureAudio()) return false;

        const now = audioContext.currentTime;

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = options.type || "sine";

        oscillator.frequency.setValueAtTime(
            Math.max(20, Number(frequency) || 440),
            now
        );

        if (options.endFrequency) {
            oscillator.frequency.exponentialRampToValueAtTime(
                Math.max(20, options.endFrequency),
                now + duration
            );
        }

        const volume = clamp(
            options.volume === undefined ? 0.3 : options.volume,
            0,
            1
        );

        gain.gain.setValueAtTime(0.0001, now);

        gain.gain.exponentialRampToValueAtTime(
            Math.max(0.0001, volume),
            now + 0.015
        );

        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            now + Math.max(0.04, duration)
        );

        oscillator.connect(gain);
        gain.connect(masterGain);

        oscillator.start(now);
        oscillator.stop(now + duration + 0.03);

        return true;
    }

    function playSequence(notes, options = {}) {

        if (!settings.enabled || !ensureAudio()) return false;

        let delay = 0;

        for (const note of notes) {

            const frequency = note.frequency;
            const duration = note.duration || 0.12;

            global.setTimeout(() => {

                if (!settings.enabled) return;

                playTone(frequency, duration, {
                    type: note.type || options.type || "sine",
                    volume: note.volume === undefined
                        ? options.volume
                        : note.volume
                });

            }, delay);

            delay += note.delay === undefined
                ? 100
                : note.delay;
        }

        return true;
    }

    /* ==================== EFFECT CONTROL ==================== */

    function canPlay(effect) {

        return (
            settings.enabled &&
            settings.effects[effect] !== false
        );
    }

    function playEffect(effect) {

        if (!canPlay(effect)) return false;

        const customSound = customSounds.get(effect);

        if (customSound) {
            try {
                customSound();
                return true;
            } catch (error) {
                console.warn("Custom sound failed:", error);
            }
        }

        switch (effect) {

            case "move":
                return playTone(420, 0.07, {
                    type: "triangle",
                    volume: 0.22
                });

            case "capture":
                return playSequence([
                    { frequency: 300, duration: 0.09 },
                    { frequency: 190, duration: 0.12, delay: 70 }
                ], {
                    type: "triangle",
                    volume: 0.28
                });

            case "check":
                return playSequence([
                    { frequency: 520, duration: 0.1 },
                    { frequency: 660, duration: 0.12, delay: 110 }
                ], {
                    type: "sine",
                    volume: 0.28
                });

            case "checkmate":
                return playSequence([
                    { frequency: 660, duration: 0.16 },
                    { frequency: 520, duration: 0.16, delay: 170 },
                    { frequency: 390, duration: 0.25, delay: 170 }
                ], {
                    type: "triangle",
                    volume: 0.32
                });

            case "castle":
                return playSequence([
                    { frequency: 350, duration: 0.08 },
                    { frequency: 470, duration: 0.1, delay: 90 }
                ], {
                    type: "sine",
                    volume: 0.24
                });

            case "promotion":
                return playSequence([
                    { frequency: 440, duration: 0.1 },
                    { frequency: 554, duration: 0.1, delay: 100 },
                    { frequency: 659, duration: 0.18, delay: 100 }
                ], {
                    type: "sine",
                    volume: 0.3
                });

            case "button":
                return playTone(600, 0.035, {
                    type: "sine",
                    volume: 0.12
                });

            case "gameStart":
                return playSequence([
                    { frequency: 440, duration: 0.12 },
                    { frequency: 554, duration: 0.12, delay: 120 },
                    { frequency: 659, duration: 0.18, delay: 120 }
                ], {
                    type: "triangle",
                    volume: 0.25
                });

            case "gameEnd":
                return playSequence([
                    { frequency: 659, duration: 0.12 },
                    { frequency: 554, duration: 0.12, delay: 130 },
                    { frequency: 440, duration: 0.2, delay: 130 }
                ], {
                    type: "triangle",
                    volume: 0.25
                });

            case "notification":
                return playTone(740, 0.12, {
                    type: "sine",
                    volume: 0.2
                });

            default:
                return false;
        }
    }

    /* ==================== CUSTOM SOUNDS ==================== */

    function registerCustomSound(name, callback) {

        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof callback !== "function"
        ) {
            return {
                ok: false,
                error: "اسم الصوت أو الدالة غير صالح"
            };
        }

        customSounds.set(name, callback);

        return {
            ok: true,
            name
        };
    }

    function removeCustomSound(name) {

        return {
            ok: customSounds.delete(name)
        };
    }

    function registerAudioFile(name, url) {

        if (
            typeof name !== "string" ||
            typeof url !== "string" ||
            !url.trim()
        ) {
            return {
                ok: false,
                error: "بيانات الصوت غير صالحة"
            };
        }

        try {

            const audio = new Audio(url);
            audio.preload = "auto";

            registerCustomSound(name, () => {
                audio.currentTime = 0;
                audio.play().catch(() => {});
            });

            return {
                ok: true,
                name
            };

        } catch (error) {

            return {
                ok: false,
                error: "تعذر تحميل ملف الصوت"
            };
        }
    }

    /* ==================== SETTINGS ==================== */

    function setEnabled(enabled) {

        settings.enabled = Boolean(enabled);

        if (masterGain) {
            masterGain.gain.value = settings.enabled
                ? settings.volume
                : 0;
        }

        saveSettings();

        return settings.enabled;
    }

    function toggleMute() {
        return setEnabled(!settings.enabled);
    }

    function setVolume(volume) {

        settings.volume = clamp(volume, 0, 1);

        if (masterGain) {
            masterGain.gain.value = settings.enabled
                ? settings.volume
                : 0;
        }

        saveSettings();

        return settings.volume;
    }

    function setEffectEnabled(effect, enabled) {

        if (!(effect in settings.effects)) {
            return {
                ok: false,
                error: "المؤثر الصوتي غير معروف"
            };
        }

        settings.effects[effect] = Boolean(enabled);

        saveSettings();

        return {
            ok: true,
            effect,
            enabled: settings.effects[effect]
        };
    }

    function getSettings() {
        return clone(settings);
    }

    function resetSettings() {

        settings = clone(DEFAULT_SETTINGS);

        if (masterGain) {
            masterGain.gain.value = settings.volume;
        }

        saveSettings();

        return getSettings();
    }

    /* ==================== TEST ==================== */

    function testSound() {

        if (!initialized) {
            const result = initialize();

            if (!result.ok) return result;
        }

        return {
            ok: true,
            played: playSequence([
                { frequency: 440, duration: 0.12 },
                { frequency: 554, duration: 0.12, delay: 130 },
                { frequency: 659, duration: 0.16, delay: 130 }
            ], {
                volume: 0.25
            })
        };
    }

    /* ==================== PUBLIC API ==================== */

    const ChessSound = {

        getVersion() {
            return VERSION;
        },

        initialize,

        play(effect) {
            return playEffect(effect);
        },

        playMove() {
            return playEffect("move");
        },

        playCapture() {
            return playEffect("capture");
        },

        playCheck() {
            return playEffect("check");
        },

        playCheckmate() {
            return playEffect("checkmate");
        },

        playCastle() {
            return playEffect("castle");
        },

        playPromotion() {
            return playEffect("promotion");
        },

        playButton() {
            return playEffect("button");
        },

        playGameStart() {
            return playEffect("gameStart");
        },

        playGameEnd() {
            return playEffect("gameEnd");
        },

        playNotification() {
            return playEffect("notification");
        },

        registerCustomSound,
        removeCustomSound,
        registerAudioFile,

        setEnabled,
        toggleMute,
        setVolume,
        setEffectEnabled,

        getSettings,
        resetSettings,

        testSound,

        isInitialized() {
            return initialized;
        },

        isAvailable() {
            return !!(
                global.AudioContext ||
                global.webkitAudioContext
            );
        }

    };

    global.ChessSound = ChessSound;

})(window);