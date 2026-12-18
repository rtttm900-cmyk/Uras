/* ============================================================
   CHESS ARENA — TRAINING SYSTEM
   FILE: Training.js
   VERSION: 1.0.0

   FEATURES:
   - Chess basics
   - Piece movement lessons
   - Check and checkmate lessons
   - Special moves
   - Interactive quizzes
   - Training progress
   - Custom exercises

   DEPENDS ON:
   - Engine.js
   - Storage.js (optional)
   ============================================================ */

"use strict";

(function (global) {

    const VERSION = "1.0.0";
    const STORAGE_KEY = "chessArenaTraining";

    /* ==================== LESSONS ==================== */

    const LESSONS = [

        {
            id: "basics",
            title: "أساسيات الشطرنج",
            category: "البداية",
            level: 1,
            description: "تعرف على الرقعة والقطع والهدف من اللعبة.",
            content: [
                "تتكون رقعة الشطرنج من 64 مربعاً.",
                "تحتوي الرقعة على 8 صفوف و8 أعمدة.",
                "لكل لاعب 16 قطعة في بداية المباراة.",
                "الهدف هو وضع ملك الخصم في حالة كش مات."
            ],
            objectives: [
                "معرفة عدد مربعات الرقعة",
                "معرفة عدد قطع كل لاعب",
                "فهم الهدف من المباراة"
            ]
        },

        {
            id: "pawn",
            title: "حركة البيدق",
            category: "القطع",
            level: 1,
            description: "تعلم حركة البيدق والأخذ والترقية.",
            content: [
                "يتحرك البيدق مربعاً واحداً إلى الأمام.",
                "يمكنه التحرك مربعين في أول حركة له إذا كان الطريق خالياً.",
                "يأخذ قطع الخصم بشكل قطري.",
                "يمكن ترقية البيدق عند وصوله إلى آخر صف."
            ],
            objectives: [
                "فهم الحركة الأمامية",
                "فهم الأخذ القطري",
                "معرفة ترقية البيدق"
            ]
        },

        {
            id: "rook",
            title: "حركة القلعة",
            category: "القطع",
            level: 1,
            description: "تعلم حركة القلعة.",
            content: [
                "تتحرك القلعة أفقياً أو عمودياً.",
                "يمكنها التحرك عدة مربعات.",
                "لا تستطيع القفز فوق القطع.",
                "تأخذ قطعة الخصم إذا وصلت إلى مربعها."
            ],
            objectives: [
                "معرفة الحركة الأفقية",
                "معرفة الحركة العمودية",
                "فهم الأخذ بالقلعة"
            ]
        },

        {
            id: "knight",
            title: "حركة الحصان",
            category: "القطع",
            level: 1,
            description: "تعلم الحركة المميزة للحصان.",
            content: [
                "يتحرك الحصان على شكل حرف L.",
                "يتحرك مربعين في اتجاه ومربعاً واحداً جانبياً.",
                "الحصان يستطيع القفز فوق القطع.",
                "يأخذ قطعة الخصم الموجودة في مربع وصوله."
            ],
            objectives: [
                "فهم حركة L",
                "معرفة قدرة الحصان على القفز"
            ]
        },

        {
            id: "bishop",
            title: "حركة الفيل",
            category: "القطع",
            level: 1,
            description: "تعلم الحركة القطرية للفيل.",
            content: [
                "يتحرك الفيل بشكل قطري.",
                "يمكنه التحرك عدة مربعات.",
                "لا يستطيع القفز فوق القطع.",
                "يبقى الفيل على لون المربعات نفسه طوال المباراة."
            ],
            objectives: [
                "فهم الحركة القطرية",
                "معرفة أن الفيل لا يقفز"
            ]
        },

        {
            id: "queen",
            title: "حركة الوزير",
            category: "القطع",
            level: 1,
            description: "تعلم حركة أقوى قطعة من حيث التنقل.",
            content: [
                "يتحرك الوزير أفقياً وعمودياً وقطرياً.",
                "يمكنه التحرك عدة مربعات.",
                "لا يستطيع القفز فوق القطع.",
                "يجمع بين حركة القلعة والفيل."
            ],
            objectives: [
                "معرفة اتجاهات حركة الوزير",
                "فهم قوة الوزير"
            ]
        },

        {
            id: "king",
            title: "حركة الملك",
            category: "القطع",
            level: 1,
            description: "تعلم حركة الملك وأهميته.",
            content: [
                "يتحرك الملك مربعاً واحداً في أي اتجاه.",
                "الملك أهم قطعة في المباراة.",
                "يجب حماية الملك من تهديدات الخصم.",
                "في قواعد الشطرنج الرسمية لا يجوز نقل الملك إلى مربع مهدد."
            ],
            objectives: [
                "معرفة اتجاهات الملك",
                "فهم أهمية حماية الملك"
            ]
        },

        {
            id: "check",
            title: "ما هو الكش؟",
            category: "القواعد",
            level: 2,
            description: "تعلم معنى تهديد الملك.",
            content: [
                "الكش هو تهديد مباشر لملك الخصم.",
                "يجب التعامل مع الكش وفق قواعد اللعبة.",
                "يمكن إزالة الكش بتحريك الملك أو أخذ القطعة المهددة أو حجب الهجوم إذا كان ذلك ممكناً."
            ],
            objectives: [
                "معرفة معنى الكش",
                "معرفة طرق التعامل مع الكش"
            ]
        },

        {
            id: "checkmate",
            title: "ما هو الكش مات؟",
            category: "القواعد",
            level: 2,
            description: "تعلم كيف تنتهي المباراة بالكش مات.",
            content: [
                "الكش مات يعني أن الملك مهدد.",
                "لا توجد نقلة قانونية تنقذ الملك من التهديد.",
                "عند حدوث الكش مات تنتهي المباراة.",
                "الفوز يكون للاعب الذي حقق الكش مات."
            ],
            objectives: [
                "فهم معنى الكش مات",
                "التمييز بين الكش والكش مات"
            ]
        },

        {
            id: "castling",
            title: "التبييت",
            category: "الحركات الخاصة",
            level: 2,
            description: "تعلم حركة التبييت.",
            content: [
                "التبييت حركة خاصة بين الملك والقلعة.",
                "يتم تحريك الملك مربعين باتجاه القلعة.",
                "تنتقل القلعة إلى المربع المجاور للملك.",
                "له شروط خاصة تتعلق بحركة القطع ومربعات عبور الملك."
            ],
            objectives: [
                "معرفة حركة التبييت",
                "فهم شروط التبييت"
            ]
        },

        {
            id: "promotion",
            title: "ترقية البيدق",
            category: "الحركات الخاصة",
            level: 2,
            description: "تعلم ترقية البيدق.",
            content: [
                "عندما يصل البيدق إلى آخر صف تتم ترقيته.",
                "يمكن ترقيته إلى وزير أو قلعة أو فيل أو حصان.",
                "لا يمكن ترقيته إلى ملك."
            ],
            objectives: [
                "معرفة وقت الترقية",
                "معرفة القطع المتاحة للترقية"
            ]
        },

        {
            id: "enpassant",
            title: "الأخذ بالتجاوز",
            category: "الحركات الخاصة",
            level: 3,
            description: "تعلم قاعدة الأخذ بالتجاوز.",
            content: [
                "الأخذ بالتجاوز حركة خاصة بالبيادق.",
                "تحدث بعد تحرك بيدق الخصم مربعين من مكانه الأول.",
                "يجب تنفيذ الأخذ بالتجاوز مباشرة في النقلة التالية.",
                "توجد شروط خاصة لتطبيق هذه الحركة."
            ],
            objectives: [
                "فهم توقيت الأخذ بالتجاوز",
                "معرفة شروط الحركة"
            ]
        }

    ];

    /* ==================== QUIZZES ==================== */

    const QUIZZES = [

        {
            id: "q1",
            lessonId: "basics",
            question: "كم عدد مربعات رقعة الشطرنج؟",
            options: ["32", "64", "72", "100"],
            answer: 1,
            explanation: "الرقعة تتكون من 8 صفوف × 8 أعمدة = 64 مربعاً."
        },

        {
            id: "q2",
            lessonId: "basics",
            question: "كم قطعة يمتلك كل لاعب في بداية المباراة؟",
            options: ["8", "12", "16", "20"],
            answer: 2,
            explanation: "كل لاعب يبدأ المباراة بـ 16 قطعة."
        },

        {
            id: "q3",
            lessonId: "pawn",
            question: "كيف يأخذ البيدق قطع الخصم؟",
            options: [
                "أفقياً",
                "عمودياً",
                "قطرياً",
                "إلى الخلف"
            ],
            answer: 2,
            explanation: "البيدق يأخذ القطع بشكل قطري."
        },

        {
            id: "q4",
            lessonId: "knight",
            question: "كيف يتحرك الحصان؟",
            options: [
                "خط مستقيم",
                "شكل حرف L",
                "قطرياً فقط",
                "مربع واحد فقط"
            ],
            answer: 1,
            explanation: "الحصان يتحرك على شكل حرف L."
        },

        {
            id: "q5",
            lessonId: "bishop",
            question: "كيف يتحرك الفيل؟",
            options: [
                "أفقياً فقط",
                "عمودياً فقط",
                "قطرياً",
                "على شكل L"
            ],
            answer: 2,
            explanation: "الفيل يتحرك بشكل قطري."
        },

        {
            id: "q6",
            lessonId: "queen",
            question: "ما اتجاهات حركة الوزير؟",
            options: [
                "أفقياً فقط",
                "عمودياً فقط",
                "قطرياً فقط",
                "أفقياً وعمودياً وقطرياً"
            ],
            answer: 3,
            explanation: "الوزير يجمع بين حركة القلعة والفيل."
        },

        {
            id: "q7",
            lessonId: "king",
            question: "كم مربعاً يتحرك الملك في النقلة العادية؟",
            options: ["مربع واحد", "مربعان", "ثلاثة مربعات", "أربعة مربعات"],
            answer: 0,
            explanation: "الملك يتحرك مربعاً واحداً في أي اتجاه."
        },

        {
            id: "q8",
            lessonId: "check",
            question: "ماذا يعني الكش؟",
            options: [
                "تهديد الملك",
                "أخذ الوزير",
                "انتهاء المباراة دائماً",
                "التبييت"
            ],
            answer: 0,
            explanation: "الكش يعني وجود تهديد مباشر لملك اللاعب."
        },

        {
            id: "q9",
            lessonId: "checkmate",
            question: "متى يحدث الكش مات؟",
            options: [
                "عند أخذ بيدق",
                "عند تهديد الملك دون وجود نقلة قانونية للنجاة",
                "عند التبييت",
                "عند تحريك الوزير"
            ],
            answer: 1,
            explanation: "الكش مات يعني أن الملك في كش ولا توجد نقلة قانونية تزيل التهديد."
        },

        {
            id: "q10",
            lessonId: "promotion",
            question: "إلى ماذا يمكن ترقية البيدق؟",
            options: [
                "ملك فقط",
                "وزير أو قلعة أو فيل أو حصان",
                "بيدق آخر فقط",
                "لا يمكن ترقيته"
            ],
            answer: 1,
            explanation: "يمكن ترقية البيدق إلى وزير أو قلعة أو فيل أو حصان."
        },

        {
            id: "q11",
            lessonId: "castling",
            question: "ما القطعتان المشاركتان في التبييت؟",
            options: [
                "الملك والقلعة",
                "الوزير والفيل",
                "الحصان والبيدق",
                "الفيل والقلعة"
            ],
            answer: 0,
            explanation: "التبييت حركة خاصة بين الملك والقلعة."
        },

        {
            id: "q12",
            lessonId: "enpassant",
            question: "الأخذ بالتجاوز خاص بأي قطعة؟",
            options: [
                "الملك",
                "الوزير",
                "البيدق",
                "الحصان"
            ],
            answer: 2,
            explanation: "الأخذ بالتجاوز حركة خاصة بالبيادق."
        }

    ];

    /* ==================== PROGRESS ==================== */

    function createDefaultProgress() {
        return {
            completedLessons: [],
            completedQuizzes: [],
            correctAnswers: 0,
            wrongAnswers: 0,
            totalAttempts: 0,
            lastLesson: null,
            lessonScores: {},
            quizResults: {},
            updatedAt: null
        };
    }

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function loadProgress() {

        try {

            const raw = global.localStorage.getItem(STORAGE_KEY);

            if (!raw) return createDefaultProgress();

            const saved = JSON.parse(raw);

            return {
                ...createDefaultProgress(),
                ...saved
            };

        } catch (error) {
            console.warn("Training progress could not be loaded:", error);
            return createDefaultProgress();
        }
    }

    let progress = loadProgress();

    function saveProgress() {

        progress.updatedAt = new Date().toISOString();

        try {
            global.localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(progress)
            );

            return true;

        } catch (error) {
            console.warn("Training progress could not be saved:", error);
            return false;
        }
    }

    /* ==================== LESSON FUNCTIONS ==================== */

    function getLessons() {
        return clone(LESSONS);
    }

    function getLesson(id) {
        const lesson = LESSONS.find(item => item.id === id);
        return lesson ? clone(lesson) : null;
    }

    function getLessonsByCategory(category) {
        return clone(
            LESSONS.filter(item => item.category === category)
        );
    }

    function completeLesson(id, score = 100) {

        const lesson = LESSONS.find(item => item.id === id);

        if (!lesson) {
            return {
                ok: false,
                error: "الدرس غير موجود"
            };
        }

        if (!progress.completedLessons.includes(id)) {
            progress.completedLessons.push(id);
        }

        progress.lessonScores[id] = Math.max(
            0,
            Math.min(100, Number(score) || 0)
        );

        progress.lastLesson = id;

        saveProgress();

        return {
            ok: true,
            lessonId: id,
            score: progress.lessonScores[id],
            completed: true
        };
    }

    /* ==================== QUIZ FUNCTIONS ==================== */

    function getQuizzes(lessonId = null) {

        const list = lessonId
            ? QUIZZES.filter(item => item.lessonId === lessonId)
            : QUIZZES;

        return clone(
            list.map(item => ({
                id: item.id,
                lessonId: item.lessonId,
                question: item.question,
                options: item.options
            }))
        );
    }

    function getQuiz(id) {

        const quiz = QUIZZES.find(item => item.id === id);

        if (!quiz) return null;

        return {
            id: quiz.id,
            lessonId: quiz.lessonId,
            question: quiz.question,
            options: [...quiz.options]
        };
    }

    function submitAnswer(quizId, selectedAnswer) {

        const quiz = QUIZZES.find(item => item.id === quizId);

        if (!quiz) {
            return {
                ok: false,
                error: "السؤال غير موجود"
            };
        }

        const answer = Number(selectedAnswer);

        if (
            !Number.isInteger(answer) ||
            answer < 0 ||
            answer >= quiz.options.length
        ) {
            return {
                ok: false,
                error: "الإجابة المختارة غير صالحة"
            };
        }

        const correct = answer === quiz.answer;

        progress.totalAttempts++;

        if (correct) {
            progress.correctAnswers++;
        } else {
            progress.wrongAnswers++;
        }

        progress.quizResults[quizId] = {
            selectedAnswer: answer,
            correct,
            completedAt: new Date().toISOString()
        };

        if (!progress.completedQuizzes.includes(quizId)) {
            progress.completedQuizzes.push(quizId);
        }

        saveProgress();

        return {
            ok: true,
            correct,
            selectedAnswer: answer,
            correctAnswer: quiz.answer,
            explanation: quiz.explanation,
            message: correct ? "إجابة صحيحة" : "إجابة غير صحيحة"
        };
    }

    /* ==================== PROGRESS FUNCTIONS ==================== */

    function getProgress() {

        const totalLessons = LESSONS.length;
        const totalQuizzes = QUIZZES.length;

        const completedLessons = progress.completedLessons.length;
        const completedQuizzes = progress.completedQuizzes.length;

        return {
            lessons: {
                total: totalLessons,
                completed: completedLessons,
                percentage: Math.round(
                    completedLessons / totalLessons * 100
                )
            },

            quizzes: {
                total: totalQuizzes,
                completed: completedQuizzes,
                percentage: Math.round(
                    completedQuizzes / totalQuizzes * 100
                )
            },

            answers: {
                correct: progress.correctAnswers,
                wrong: progress.wrongAnswers,
                attempts: progress.totalAttempts
            },

            completedLessonIds: clone(progress.completedLessons),
            completedQuizIds: clone(progress.completedQuizzes),
            lastLesson: progress.lastLesson,
            lessonScores: { ...progress.lessonScores }
        };
    }

    function resetProgress() {

        progress = createDefaultProgress();

        saveProgress();

        return {
            ok: true,
            message: "تمت إعادة ضبط تقدم التدريب"
        };
    }

    /* ==================== CUSTOM EXERCISES ==================== */

    function getLegalMoves(state) {

        const engine = global.ChessEngine;

        if (
            !engine ||
            typeof engine.getLegalMoves !== "function"
        ) {
            return [];
        }

        return engine.getLegalMoves(state) || [];
    }

    function checkPosition(state) {

        if (
            !state ||
            !Array.isArray(state.board) ||
            state.board.length !== 8
        ) {
            return {
                ok: false,
                error: "حالة الرقعة غير صالحة"
            };
        }

        const engine = global.ChessEngine;

        if (!engine) {
            return {
                ok: false,
                error: "محرك الشطرنج غير متاح"
            };
        }

        const moves = getLegalMoves(state);

        const status =
            typeof engine.getStatus === "function"
                ? engine.getStatus(state)
                : null;

        return {
            ok: true,
            legalMoves: moves,
            legalMoveCount: moves.length,
            status
        };
    }

    function createExercise(state, description = "") {

        const result = checkPosition(state);

        if (!result.ok) return result;

        return {
            ok: true,
            description,
            position: JSON.parse(JSON.stringify(state)),
            legalMoveCount: result.legalMoveCount,
            createdAt: new Date().toISOString()
        };
    }

    function validateExerciseMove(state, move) {

        if (!state || !move) {
            return {
                ok: false,
                error: "بيانات التمرين غير مكتملة"
            };
        }

        const engine = global.ChessEngine;

        if (!engine || typeof engine.makeMove !== "function") {
            return {
                ok: false,
                error: "محرك الشطرنج غير متاح"
            };
        }

        const result = engine.makeMove(state, move);

        if (!result || !result.ok) {
            return {
                ok: true,
                correct: false,
                message: "هذه النقلة غير قانونية"
            };
        }

        return {
            ok: true,
            correct: true,
            move: result.move,
            status: result.status,
            message: "نقلة قانونية"
        };
    }

    /* ==================== PUBLIC API ==================== */

    const ChessTraining = {

        getVersion() {
            return VERSION;
        },

        getLessons,
        getLesson,
        getLessonsByCategory,
        completeLesson,

        getQuizzes,
        getQuiz,
        submitAnswer,

        getProgress,
        resetProgress,

        checkPosition,
        createExercise,
        validateExerciseMove,

        getCategories() {
            return [
                "البداية",
                "القطع",
                "القواعد",
                "الحركات الخاصة"
            ];
        },

        isAvailable() {
            return true;
        }

    };

    global.ChessTraining = ChessTraining;

})(window);
