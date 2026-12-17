/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { QuizSet, GameMode, PlayerProfile } from './types';
import { DEFAULT_QUIZ_SETS } from './data/defaultBankSoal';
import { USER_CREATED_QUIZZES } from './data/userCreatedQuizzes';
import { decodeQuizzesFromSyncUrl } from './utils/cloudSync';
import { Navbar } from './components/Navbar';
import { BankSoalExplorer } from './components/BankSoalExplorer/BankSoalExplorer';
import { QuizPlayer } from './components/QuizPlayer/QuizPlayer';
import { WordMazeGame } from './components/WordMaze/WordMazeGame';
import { MemoryMatchGame } from './components/MemoryMatch/MemoryMatchGame';
import { SpinWheelGame } from './components/SpinWheel/SpinWheelGame';
import { TwoPlayerDuel } from './components/TwoPlayerDuel/TwoPlayerDuel';
import { WorksheetGenerator } from './components/WorksheetGenerator/WorksheetGenerator';
import { QuestionCreator } from './components/QuestionCreator/QuestionCreator';
import { ProfileModal } from './components/ProfileModal';
import { StudentQuizPortal } from './components/StudentQuizPortal/StudentQuizPortal';
import { AdminDashboard } from './components/AdminDashboard/AdminDashboard';
import { GoogleSearchPublicationModal } from './components/common/GoogleSearchPublicationModal';
import { sounds } from './utils/audio';
import {
  decodeQuizFromCode,
  fetchServerQuizzes,
  saveQuizToServer,
  syncCustomQuizzesToServer,
  deleteServerQuiz,
} from './utils/shareQuiz';
import {
  testFirestoreConnection,
  seedQuizzesIfEmpty,
  subscribeToFirestoreQuizzes,
  saveQuizToFirestore,
  deleteQuizFromFirestore,
} from './firebase';
import { Language, getLanguage, toggleLanguage, subscribeLanguage } from './utils/i18n';
import { Theme, getTheme, toggleTheme, subscribeTheme } from './utils/theme';
import { normalizeQuizQuestions } from './utils/questionKeySync';

const OBSOLETE_DUMMY_IDS = new Set([
  'sains-tata-surya',
  'matematika-sd-smp',
  'ips-sejarah-indonesia',
  'informatika-logika',
  'bahasa-inggris-dasar',
]);

function getQuizUpdatedTimestamp(q: QuizSet): number {
  if (q.updatedAt) {
    const parsed = Date.parse(q.updatedAt);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return 0;
}

function deduplicateQuizzes(...lists: (QuizSet[] | undefined | null)[]): QuizSet[] {
  const map = new Map<string, QuizSet>();
  for (const list of lists) {
    if (Array.isArray(list)) {
      for (const rawQ of list) {
        if (rawQ && rawQ.id && !OBSOLETE_DUMMY_IDS.has(rawQ.id)) {
          const q = normalizeQuizQuestions(rawQ);
          const existing = map.get(q.id);
          if (!existing) {
            map.set(q.id, q);
          } else {
            const incomingTs = getQuizUpdatedTimestamp(q);
            const existingTs = getQuizUpdatedTimestamp(existing);
            if (incomingTs > existingTs) {
              map.set(q.id, q);
            }
          }
        }
      }
    }
  }
  return Array.from(map.values());
}

const INITIAL_PROFILE: PlayerProfile = {
  name: 'Bintang Pelajar',
  avatar: '🚀',
  xp: 1250,
  level: 3,
  coins: 140,
  stats: {
    gamesPlayed: 12,
    correctAnswers: 58,
    totalScore: 48500,
    streakHigh: 8,
  },
  badges: [
    {
      id: 'b-start',
      name: 'Langkah Pertama',
      description: 'Menyelesaikan kuis pertama di EduZone',
      icon: '🌱',
      unlockedAt: '2026-09-01',
    },
    {
      id: 'b-streak5',
      name: 'Streak Berapi',
      description: 'Menjawab 5 pertanyaan berturut-turut tanpa salah',
      icon: '🔥',
      unlockedAt: '2026-09-10',
    },
    {
      id: 'b-polymath',
      name: 'Penjelajah 4 Format',
      description: 'Menguasai Pilgan, Benar/Salah, Isian, dan Menjodohkan',
      icon: '🧠',
      unlockedAt: '2026-09-15',
    },
    {
      id: 'b-astronomy',
      name: 'Penjelajah Kosmos',
      description: 'Sempurna pada paket IPA & Tata Surya',
      icon: '🪐',
      unlockedAt: '2026-09-20',
    },
  ],
};

export default function App() {
  const [deletedQuizIds, setDeletedQuizIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('wayground_deleted_quiz_ids');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return [];
  });

  const [cloudSyncToast, setCloudSyncToast] = useState<string | null>(null);
  const [isGooglePubModalOpen, setIsGooglePubModalOpen] = useState<boolean>(false);

  const [quizSets, setQuizSets] = useState<QuizSet[]>(() => {
    let deletedSet = new Set<string>();
    const savedDeleted = localStorage.getItem('wayground_deleted_quiz_ids');
    if (savedDeleted) {
      try {
        const parsed = JSON.parse(savedDeleted);
        if (Array.isArray(parsed)) deletedSet = new Set(parsed);
      } catch (e) {}
    }

    const saved = localStorage.getItem('wayground_custom_quizzes');
    let localCustom: QuizSet[] = [];
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          localCustom = parsed;
        }
      } catch (e) {}
    }
    // Priority: 1. Local edits on this device, 2. USER_CREATED_QUIZZES (synced cloud seed), 3. Defaults
    const initialList = deduplicateQuizzes(localCustom, USER_CREATED_QUIZZES, DEFAULT_QUIZ_SETS);
    return initialList.filter((q) => !deletedSet.has(q.id));
  });

  const [activeTab, setActiveTab] = useState<'bank-soal' | 'creator' | 'admin'>('bank-soal');
  const [activeGame, setActiveGame] = useState<{ quiz: QuizSet; mode: GameMode } | null>(null);
  const [studentSharedQuiz, setStudentSharedQuiz] = useState<QuizSet | null>(null);
  const [quizToEditInAdmin, setQuizToEditInAdmin] = useState<QuizSet | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(sounds.isEnabled());
  const [timerEnabled, setTimerEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('wayground_timer_enabled');
    return saved !== null ? saved === 'true' : true;
  });
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>(() => {
    const saved = localStorage.getItem('wayground_profile');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return INITIAL_PROFILE;
      }
    }
    return INITIAL_PROFILE;
  });

  useEffect(() => {
    localStorage.setItem('wayground_profile', JSON.stringify(playerProfile));
  }, [playerProfile]);

  useEffect(() => {
    localStorage.setItem('wayground_timer_enabled', String(timerEnabled));
  }, [timerEnabled]);

  const [language, setLanguageState] = useState<Language>(() => getLanguage());
  const [theme, setThemeState] = useState<Theme>(() => getTheme());

  useEffect(() => {
    const unsubLang = subscribeLanguage(setLanguageState);
    const unsubTheme = subscribeTheme(setThemeState);
    return () => {
      unsubLang();
      unsubTheme();
    };
  }, []);

  const handleToggleLanguage = () => {
    const next = toggleLanguage();
    setLanguageState(next);
  };

  const handleToggleTheme = () => {
    const next = toggleTheme();
    setThemeState(next);
  };

  const handleToggleTimer = () => {
    setTimerEnabled((prev) => !prev);
    sounds.playClick();
  };

  // Initial Sync from URL params and Server Storage
  useEffect(() => {
    // 1. Check for URL query params: ?shareQuiz=... or ?quizId=... &mode=... &student=...
    const urlParams = new URLSearchParams(window.location.search);
    const shareQuizParam = urlParams.get('shareQuiz');
    const quizIdParam = urlParams.get('quizId');
    const syncParam = urlParams.get('sync');
    const modeParam = urlParams.get('mode') as GameMode | null;

    if (syncParam) {
      const decodedList = decodeQuizzesFromSyncUrl(syncParam);
      if (decodedList && decodedList.length > 0) {
        setQuizSets((prev) => {
          const merged = deduplicateQuizzes(decodedList, prev, USER_CREATED_QUIZZES, DEFAULT_QUIZ_SETS);
          const customOnly = merged.filter((q) => q.isCustom);
          localStorage.setItem('wayground_custom_quizzes', JSON.stringify(customOnly));
          return merged;
        });
        setCloudSyncToast(`Berhasil menyinkronkan ${decodedList.length} paket soal ke perangkat ini!`);
        sounds.playSuccess();
        setTimeout(() => setCloudSyncToast(null), 6000);
        try {
          window.history.replaceState({}, document.title, window.location.pathname);
        } catch {}
      }
    } else if (shareQuizParam) {
      const decoded = decodeQuizFromCode(shareQuizParam);
      if (decoded) {
        decoded.isCustom = true;
        setQuizSets((prev) => {
          const updated = deduplicateQuizzes([decoded], prev, USER_CREATED_QUIZZES, DEFAULT_QUIZ_SETS);
          const customOnly = updated.filter((q) => q.isCustom);
          localStorage.setItem('wayground_custom_quizzes', JSON.stringify(customOnly));
          return updated;
        });

        // Save decoded quiz to server storage as well
        saveQuizToServer(decoded);

        // Lock student view to ONLY this shared quiz
        setStudentSharedQuiz(decoded);

        if (modeParam) {
          setActiveGame({ quiz: decoded, mode: modeParam });
        }

        sounds.playSuccess();
      }
    } else if (quizIdParam) {
      const existing = quizSets.find((q) => q.id === quizIdParam);
      if (existing) {
        setStudentSharedQuiz(existing);
        if (modeParam) {
          setActiveGame({ quiz: existing, mode: modeParam });
        }
      } else {
        fetchServerQuizzes()
          .then((serverQuizzes) => {
            const found = serverQuizzes.find((q) => q.id === quizIdParam);
            if (found) {
              setStudentSharedQuiz(found);
              if (modeParam) {
                setActiveGame({ quiz: found, mode: modeParam });
              }
            }
          })
          .catch(() => {});
      }
    }

    // 2. Fetch quizzes stored on server and merge with localStorage and DEFAULT_QUIZ_SETS
    fetchServerQuizzes().then((serverQuizzes) => {
      let currentDeleted = new Set<string>();
      const savedDeleted = localStorage.getItem('wayground_deleted_quiz_ids');
      if (savedDeleted) {
        try {
          const parsed = JSON.parse(savedDeleted);
          if (Array.isArray(parsed)) currentDeleted = new Set(parsed);
        } catch (e) {}
      }

      if (serverQuizzes && serverQuizzes.length > 0) {
        setQuizSets((prev) => {
          const merged = deduplicateQuizzes(prev, serverQuizzes, USER_CREATED_QUIZZES, DEFAULT_QUIZ_SETS);
          const filtered = merged.filter((q) => !currentDeleted.has(q.id));
          const customOnly = filtered.filter((q) => q.isCustom);
          localStorage.setItem('wayground_custom_quizzes', JSON.stringify(customOnly));
          return filtered;
        });
      } else {
        // Ensure client-side merge with embedded USER_CREATED_QUIZZES if server has no new items
        setQuizSets((prev) => {
          const merged = deduplicateQuizzes(prev, USER_CREATED_QUIZZES, DEFAULT_QUIZ_SETS);
          const filtered = merged.filter((q) => !currentDeleted.has(q.id));
          const customOnly = filtered.filter((q) => q.isCustom);
          localStorage.setItem('wayground_custom_quizzes', JSON.stringify(customOnly));
          return filtered;
        });
      }

      // Also ensure any existing local custom quizzes are synced back to server
      const localCustom = localStorage.getItem('wayground_custom_quizzes');
      if (localCustom) {
        try {
          const parsed = JSON.parse(localCustom);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const valid = parsed.filter((q: any) => !currentDeleted.has(q.id));
            syncCustomQuizzesToServer(valid);
          }
        } catch {
          // Ignore
        }
      }
    }).catch(() => {
      // Offline fallback: merge local with built-in USER_CREATED_QUIZZES
      const savedDeleted = localStorage.getItem('wayground_deleted_quiz_ids');
      let currentDeleted = new Set<string>();
      if (savedDeleted) {
        try {
          const parsed = JSON.parse(savedDeleted);
          if (Array.isArray(parsed)) currentDeleted = new Set(parsed);
        } catch {}
      }
      setQuizSets((prev) => {
        const merged = deduplicateQuizzes(prev, USER_CREATED_QUIZZES, DEFAULT_QUIZ_SETS);
        const filtered = merged.filter((q) => !currentDeleted.has(q.id));
        const customOnly = filtered.filter((q) => q.isCustom);
        localStorage.setItem('wayground_custom_quizzes', JSON.stringify(customOnly));
        return filtered;
      });
    });

    // 3. Connect to Firebase Firestore for Realtime Cross-Device Synchronization
    testFirestoreConnection();
    seedQuizzesIfEmpty(USER_CREATED_QUIZZES).catch(() => {});

    const unsubscribeFirestore = subscribeToFirestoreQuizzes((firestoreQuizzes) => {
      let currentDeleted = new Set<string>();
      const savedDeleted = localStorage.getItem('wayground_deleted_quiz_ids');
      if (savedDeleted) {
        try {
          const parsed = JSON.parse(savedDeleted);
          if (Array.isArray(parsed)) currentDeleted = new Set(parsed);
        } catch {}
      }

      if (firestoreQuizzes && firestoreQuizzes.length > 0) {
        setQuizSets((prev) => {
          const merged = deduplicateQuizzes(prev, firestoreQuizzes, USER_CREATED_QUIZZES, DEFAULT_QUIZ_SETS);
          const filtered = merged.filter((q) => !currentDeleted.has(q.id));
          const customOnly = filtered.filter((q) => q.isCustom);
          localStorage.setItem('wayground_custom_quizzes', JSON.stringify(customOnly));
          return filtered;
        });
      }
    });

    return () => {
      unsubscribeFirestore();
    };
  }, []);

  const handleToggleSound = () => {
    const newState = sounds.toggle();
    setSoundEnabled(newState);
  };

  const handleSelectGame = (quiz: QuizSet, mode: GameMode) => {
    setActiveGame({ quiz, mode });
  };

  const handleSaveQuiz = (newQuiz: QuizSet) => {
    const normalizedQuiz = normalizeQuizQuestions({
      ...newQuiz,
      isCustom: true,
      updatedAt: new Date().toISOString(),
    });

    // Un-delete if this quiz ID was previously deleted
    setDeletedQuizIds((prev) => {
      const updatedDeleted = prev.filter((dId) => dId !== normalizedQuiz.id);
      localStorage.setItem('wayground_deleted_quiz_ids', JSON.stringify(updatedDeleted));
      return updatedDeleted;
    });

    setQuizSets((prev) => {
      const existingIdx = prev.findIndex((q) => q.id === normalizedQuiz.id);
      let updated: QuizSet[];
      if (existingIdx >= 0) {
        updated = [...prev];
        updated[existingIdx] = normalizedQuiz;
      } else {
        updated = [normalizedQuiz, ...prev];
      }
      const customOnly = updated.filter((q) => q.isCustom);
      localStorage.setItem('wayground_custom_quizzes', JSON.stringify(customOnly));
      return updated;
    });

    // Persist to server backend & Firebase Firestore real-time cloud
    saveQuizToServer(normalizedQuiz);
    saveQuizToFirestore(normalizedQuiz);

    if (activeTab === 'creator') {
      setActiveTab('bank-soal');
    }
    sounds.playWin();
  };

  const handleImportQuiz = (quiz: QuizSet) => {
    const normalizedQuiz = normalizeQuizQuestions({
      ...quiz,
      isCustom: true,
      updatedAt: quiz.updatedAt || new Date().toISOString(),
    });

    // Un-delete if previously marked as deleted
    setDeletedQuizIds((prev) => {
      const updatedDeleted = prev.filter((dId) => dId !== normalizedQuiz.id);
      localStorage.setItem('wayground_deleted_quiz_ids', JSON.stringify(updatedDeleted));
      return updatedDeleted;
    });

    setQuizSets((prev) => {
      const existingIdx = prev.findIndex((q) => q.id === normalizedQuiz.id);
      let updated: QuizSet[];
      if (existingIdx >= 0) {
        updated = [...prev];
        updated[existingIdx] = normalizedQuiz;
      } else {
        updated = [normalizedQuiz, ...prev];
      }
      const customOnly = updated.filter((q) => q.isCustom);
      localStorage.setItem('wayground_custom_quizzes', JSON.stringify(customOnly));
      return updated;
    });

    saveQuizToServer(normalizedQuiz);
    saveQuizToFirestore(normalizedQuiz);
  };

  const handleImportMultiple = (quizzes: QuizSet[]) => {
    const nowIso = new Date().toISOString();
    const tagged = quizzes.map((q) =>
      normalizeQuizQuestions({
        ...q,
        isCustom: true,
        updatedAt: q.updatedAt || nowIso,
      })
    );
    const importedIds = new Set(tagged.map((q) => q.id));

    // Un-delete any of the imported quizzes
    setDeletedQuizIds((prev) => {
      const updatedDeleted = prev.filter((dId) => !importedIds.has(dId));
      localStorage.setItem('wayground_deleted_quiz_ids', JSON.stringify(updatedDeleted));
      return updatedDeleted;
    });

    setQuizSets((prev) => {
      const updated = deduplicateQuizzes(tagged, prev, DEFAULT_QUIZ_SETS);
      const customOnly = updated.filter((q) => q.isCustom);
      localStorage.setItem('wayground_custom_quizzes', JSON.stringify(customOnly));
      syncCustomQuizzesToServer(customOnly);
      return updated;
    });

    tagged.forEach((q) => saveQuizToFirestore(q));
  };

  const handleDeleteQuiz = (id: string) => {
    sounds.playClick();

    // 1. Mark ID in deletedQuizIds to persist removal permanently
    setDeletedQuizIds((prev) => {
      const nextDeleted = Array.from(new Set([...prev, id]));
      localStorage.setItem('wayground_deleted_quiz_ids', JSON.stringify(nextDeleted));
      return nextDeleted;
    });

    // 2. Remove immediately from state and localStorage
    setQuizSets((prev) => {
      const filtered = prev.filter((q) => q.id !== id);
      const customOnly = filtered.filter((q) => q.isCustom);
      localStorage.setItem('wayground_custom_quizzes', JSON.stringify(customOnly));
      return filtered;
    });

    // 3. Delete on server backend and Firebase Firestore
    deleteServerQuiz(id);
    deleteQuizFromFirestore(id);
  };

  const handleEarnReward = (xpEarned: number, coinsEarned: number) => {
    setPlayerProfile((prev) => {
      const newXp = prev.xp + xpEarned;
      const newCoins = prev.coins + coinsEarned;
      const newLevel = Math.floor(newXp / 1000) + 1;

      if (newLevel > prev.level) {
        setTimeout(() => sounds.playWin(), 500);
      }

      return {
        ...prev,
        xp: newXp,
        coins: newCoins,
        level: newLevel,
        stats: {
          ...prev.stats,
          gamesPlayed: prev.stats.gamesPlayed + 1,
          totalScore: prev.stats.totalScore + xpEarned * 10,
        },
      };
    });
  };

  // STUDENT VIEW ONLY (when link is shared to a student)
  if (studentSharedQuiz && !activeGame) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
        <StudentQuizPortal
          quiz={studentSharedQuiz}
          onSelectGame={handleSelectGame}
          playerProfile={playerProfile}
          onOpenProfile={() => setIsProfileOpen(true)}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          timerEnabled={timerEnabled}
          onToggleTimer={handleToggleTimer}
          onExitStudentMode={() => {
            setStudentSharedQuiz(null);
            window.history.replaceState({}, document.title, window.location.pathname);
          }}
        />

        {isProfileOpen && (
          <ProfileModal
            profile={playerProfile}
            onClose={() => setIsProfileOpen(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col font-sans transition-colors duration-200 selection:bg-indigo-500 selection:text-white ${
        theme === 'light'
          ? 'bg-slate-100 text-slate-800 light'
          : 'bg-slate-950 text-slate-100 dark'
      }`}
    >
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setActiveGame(null);
        }}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        timerEnabled={timerEnabled}
        onToggleTimer={handleToggleTimer}
        playerProfile={playerProfile}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenGooglePub={() => setIsGooglePubModalOpen(true)}
        onHomeClick={() => {
          setActiveGame(null);
          setActiveTab('bank-soal');
        }}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Cloud Sync Toast Notification */}
      {cloudSyncToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md w-full px-4 animate-in fade-in slide-in-from-top-4">
          <div className="p-4 rounded-2xl bg-emerald-950/95 border-2 border-emerald-500 text-emerald-200 font-black text-xs sm:text-sm shadow-2xl flex items-center justify-between gap-3 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0 font-black text-base">
                ✓
              </span>
              <span>{cloudSyncToast}</span>
            </div>
            <button
              type="button"
              onClick={() => setCloudSyncToast(null)}
              className="text-emerald-400 hover:text-white p-1 rounded-lg cursor-pointer font-bold"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 pb-12">
        {/* If in active game mode */}
        {activeGame ? (
          <div>
            {activeGame.mode === 'kuis-kilat' && (
              <QuizPlayer
                quizSet={activeGame.quiz}
                onBack={() => setActiveGame(null)}
                onOpenWorksheet={(quiz) => setActiveGame({ quiz, mode: 'cetak-lks' })}
                onEarnReward={handleEarnReward}
                timerEnabled={timerEnabled}
                onToggleTimer={handleToggleTimer}
              />
            )}

            {activeGame.mode === 'labirin-kata' && (
              <WordMazeGame
                quizSet={activeGame.quiz}
                onBack={() => setActiveGame(null)}
                onEarnReward={handleEarnReward}
              />
            )}

            {activeGame.mode === 'kartu-cocok' && (
              <MemoryMatchGame
                quizSet={activeGame.quiz}
                onBack={() => setActiveGame(null)}
                onEarnReward={handleEarnReward}
                timerEnabled={timerEnabled}
                onToggleTimer={handleToggleTimer}
              />
            )}

            {activeGame.mode === 'roda-putar' && (
              <SpinWheelGame
                quizSet={activeGame.quiz}
                onBack={() => setActiveGame(null)}
                onEarnReward={handleEarnReward}
              />
            )}

            {activeGame.mode === 'duel-teman' && (
              <TwoPlayerDuel
                quizSet={activeGame.quiz}
                onBack={() => setActiveGame(null)}
              />
            )}

            {activeGame.mode === 'cetak-lks' && (
              <WorksheetGenerator
                quizSet={activeGame.quiz}
                onBack={() => setActiveGame(null)}
              />
            )}
          </div>
        ) : (
          /* Tab navigation views */
          <div>
            {activeTab === 'bank-soal' && (
              <BankSoalExplorer
                quizSets={quizSets}
                onSelectGame={handleSelectGame}
                onCreateNew={() => setActiveTab('creator')}
                onImportQuiz={handleImportQuiz}
                onImportMultiple={handleImportMultiple}
                onSaveQuiz={handleSaveQuiz}
                onDeleteQuiz={handleDeleteQuiz}
                onEditQuiz={(quiz) => {
                  setQuizToEditInAdmin(quiz);
                  setActiveTab('admin');
                }}
                timerEnabled={timerEnabled}
                onToggleTimer={handleToggleTimer}
              />
            )}

            {activeTab === 'creator' && (
              <QuestionCreator
                onSaveQuiz={handleSaveQuiz}
                onCancel={() => setActiveTab('bank-soal')}
              />
            )}

            {activeTab === 'admin' && (
              <AdminDashboard
                quizSets={quizSets}
                initialEditingQuiz={quizToEditInAdmin}
                onClearInitialQuiz={() => setQuizToEditInAdmin(null)}
                onSaveQuiz={handleSaveQuiz}
                onDeleteQuiz={handleDeleteQuiz}
                onCreateNewQuiz={() => setActiveTab('creator')}
                onSelectGame={handleSelectGame}
                onOpenWorksheet={(quiz) => setActiveGame({ quiz, mode: 'cetak-lks' })}
              />
            )}
          </div>
        )}
      </main>

      {/* Profile Dialog */}
      {isProfileOpen && (
        <ProfileModal
          profile={playerProfile}
          onClose={() => setIsProfileOpen(false)}
        />
      )}

      {/* Google Search Publication & SEO Modal */}
      <GoogleSearchPublicationModal
        isOpen={isGooglePubModalOpen}
        onClose={() => setIsGooglePubModalOpen(false)}
      />
    </div>
  );
}
