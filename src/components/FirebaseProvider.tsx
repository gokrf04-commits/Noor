import React, { createContext, useContext, useState, useEffect } from "react";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, User as FirebaseUser, onAuthStateChanged } from "firebase/auth";
import { getFirestore, doc, setDoc, getDoc, collection, query, getDocs, deleteDoc, updateDoc } from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import { UserProfile, DailyWorship, Bookmark, TasbeehStats } from "../types";

interface FirebaseContextType {
  isFirebaseAvailable: boolean;
  user: UserProfile | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  // Data actions (seamlessly routing to Firestore or LocalStorage)
  getDailyWorship: (date: string) => Promise<DailyWorship>;
  saveDailyWorship: (date: string, data: Partial<DailyWorship>) => Promise<void>;
  getBookmarks: () => Promise<Bookmark[]>;
  addBookmark: (bookmark: Omit<Bookmark, "addedAt">) => Promise<void>;
  removeBookmark: (id: string) => Promise<void>;
  getTasbeehStats: () => Promise<TasbeehStats[]>;
  saveTasbeehCount: (date: string, count: number) => Promise<void>;
  updateStreak: () => Promise<number>;
}

const FirebaseContext = createContext<FirebaseContextType | undefined>(undefined);

// Determine if Firebase config is populated
const isFirebaseConfigured = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

let app: any = null;
let auth: any = null;
let db: any = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId || "(default)");
    auth = getAuth(app);
  } catch (error) {
    console.error("Firebase initialization failed:", error);
  }
}

// Helper to check if database connection is alive
async function checkDbConnection() {
  if (!db) return;
  try {
    // Attempt standard fast ping
    const testRef = doc(db, "test", "connection");
    await getDoc(testRef);
  } catch (error: any) {
    if (error?.message?.includes("client is offline")) {
      console.warn("Firestore client is offline, using offline cached values.");
    }
  }
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Load offline simulation user profile if Firebase is not active
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      // Offline mode user
      const savedUser = localStorage.getItem("noor_profile");
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      } else {
        const defaultProfile: UserProfile = {
          uid: "local_user",
          displayName: "زائر الكريم",
          email: null,
          photoURL: null,
          joinedAt: new Date().toISOString(),
          streaks: 0,
          lastWorshipDate: null,
        };
        setUser(defaultProfile);
        localStorage.setItem("noor_profile", JSON.stringify(defaultProfile));
      }
      setLoading(false);
      return;
    }

    // Check actual Firestore connection
    checkDbConnection();

    // Setup active state listener
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      setLoading(true);
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, "users", firebaseUser.uid);
          const userSnap = await getDoc(userDocRef);

          if (userSnap.exists()) {
            setUser(userSnap.data() as UserProfile);
          } else {
            // Create profile
            const newProfile: UserProfile = {
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName || "عبد الله",
              email: firebaseUser.email,
              photoURL: firebaseUser.photoURL,
              joinedAt: new Date().toISOString(),
              streaks: 1,
              lastWorshipDate: new Date().toISOString().split("T")[0],
            };
            await setDoc(userDocRef, newProfile);
            setUser(newProfile);
          }
        } catch (err) {
          console.error("Error setting up user profile from Firestore:", err);
          // Fallback to basic session object
          setUser({
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || "عبد الله",
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL,
            joinedAt: new Date().toISOString(),
            streaks: 1,
            lastWorshipDate: null,
          });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth) {
      // Local demo mock login
      const demoUser: UserProfile = {
        uid: "demo_logged_in",
        displayName: "عبد الرحمن",
        email: "demo@nooralmuslim.com",
        photoURL: null,
        joinedAt: new Date().toISOString(),
        streaks: 3,
        lastWorshipDate: new Date().toISOString().split("T")[0],
      };
      setUser(demoUser);
      localStorage.setItem("noor_profile", JSON.stringify(demoUser));
      return;
    }

    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login Error:", error);
      throw error;
    }
  };

  const logout = async () => {
    if (!isFirebaseConfigured || !auth) {
      // Reset local simulation
      const defaultProfile: UserProfile = {
        uid: "local_user",
        displayName: "زائر الكريم",
        email: null,
        photoURL: null,
        joinedAt: new Date().toISOString(),
        streaks: 0,
        lastWorshipDate: null,
      };
      setUser(defaultProfile);
      localStorage.setItem("noor_profile", JSON.stringify(defaultProfile));
      return;
    }

    try {
      await signOut(auth);
      setUser(null);
    } catch (error) {
      console.error("Signout Error:", error);
    }
  };

  // Safe error logging as required by Firebase specification
  const reportError = (error: unknown, op: string, path: string) => {
    const errorDetails = {
      error: error instanceof Error ? error.message : String(error),
      operationType: op,
      path: path,
      authInfo: {
        userId: user?.uid,
        email: user?.email,
      },
    };
    console.error("Firestore Policy Error Context:", JSON.stringify(errorDetails));
  };

  // 1. Get Daily Worship
  const getDailyWorship = async (date: string): Promise<DailyWorship> => {
    const defaultWorship: DailyWorship = {
      date,
      prayers: { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false },
      quranPages: 0,
      tasbeehCount: 0,
      azkarCompleted: { morning: false, evening: false, sleep: false },
    };

    if (!isFirebaseConfigured || !db || !user || user.uid === "local_user") {
      // Read local
      const stored = localStorage.getItem(`worship_${date}`);
      return stored ? JSON.parse(stored) : defaultWorship;
    }

    const path = `users/${user.uid}/worship/${date}`;
    try {
      const docRef = doc(db, "users", user.uid, "worship", date);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as DailyWorship;
      }
      return defaultWorship;
    } catch (err) {
      reportError(err, "get", path);
      // fallback local
      const stored = localStorage.getItem(`worship_${date}`);
      return stored ? JSON.parse(stored) : defaultWorship;
    }
  };

  // 2. Save Daily Worship
  const saveDailyWorship = async (date: string, partialData: Partial<DailyWorship>): Promise<void> => {
    // Complete values
    const current = await getDailyWorship(date);
    const updated: DailyWorship = {
      ...current,
      ...partialData,
      prayers: { ...current.prayers, ...partialData.prayers },
      azkarCompleted: { ...current.azkarCompleted, ...partialData.azkarCompleted },
    };

    // Store local
    localStorage.setItem(`worship_${date}`, JSON.stringify(updated));

    if (!isFirebaseConfigured || !db || !user || user.uid === "local_user") {
      return;
    }

    const path = `users/${user.uid}/worship/${date}`;
    try {
      const docRef = doc(db, "users", user.uid, "worship", date);
      await setDoc(docRef, updated);
    } catch (err) {
      reportError(err, "write", path);
    }
  };

  // 3. Get Bookmarks
  const getBookmarks = async (): Promise<Bookmark[]> => {
    if (!isFirebaseConfigured || !db || !user || user.uid === "local_user") {
      const stored = localStorage.getItem("noor_bookmarks");
      return stored ? JSON.parse(stored) : [];
    }

    const path = `users/${user.uid}/bookmarks`;
    try {
      const colRef = collection(db, "users", user.uid, "bookmarks");
      const snap = await getDocs(colRef);
      const bookmarks: Bookmark[] = [];
      snap.forEach((doc) => {
        bookmarks.push(doc.data() as Bookmark);
      });
      return bookmarks;
    } catch (err) {
      reportError(err, "list", path);
      const stored = localStorage.getItem("noor_bookmarks");
      return stored ? JSON.parse(stored) : [];
    }
  };

  // 4. Add Bookmark
  const addBookmark = async (bookmark: Omit<Bookmark, "addedAt">): Promise<void> => {
    const fullBookmark: Bookmark = {
      ...bookmark,
      addedAt: new Date().toISOString(),
    };

    // Save local
    const bookmarks = await getBookmarks();
    if (!bookmarks.some((b) => b.surahNumber === bookmark.surahNumber && b.ayahNumber === bookmark.ayahNumber)) {
      const updated = [...bookmarks, fullBookmark];
      localStorage.setItem("noor_bookmarks", JSON.stringify(updated));

      if (isFirebaseConfigured && db && user && user.uid !== "local_user") {
        const path = `users/${user.uid}/bookmarks/${bookmark.id}`;
        try {
          const docRef = doc(db, "users", user.uid, "bookmarks", bookmark.id);
          await setDoc(docRef, fullBookmark);
        } catch (err) {
          reportError(err, "write", path);
        }
      }
    }
  };

  // 5. Remove Bookmark
  const removeBookmark = async (id: string): Promise<void> => {
    const bookmarks = await getBookmarks();
    const updated = bookmarks.filter((b) => b.id !== id);
    localStorage.setItem("noor_bookmarks", JSON.stringify(updated));

    if (isFirebaseConfigured && db && user && user.uid !== "local_user") {
      const path = `users/${user.uid}/bookmarks/${id}`;
      try {
        const docRef = doc(db, "users", user.uid, "bookmarks", id);
        await deleteDoc(docRef);
      } catch (err) {
        reportError(err, "delete", path);
      }
    }
  };

  // 6. Get Tasbeeh Stats
  const getTasbeehStats = async (): Promise<TasbeehStats[]> => {
    if (!isFirebaseConfigured || !db || !user || user.uid === "local_user") {
      const stored = localStorage.getItem("noor_tasbeeh_stats");
      return stored ? JSON.parse(stored) : [];
    }

    const path = `users/${user.uid}/tasbeeh_stats`;
    try {
      const colRef = collection(db, "users", user.uid, "tasbeeh_stats");
      const snap = await getDocs(colRef);
      const stats: TasbeehStats[] = [];
      snap.forEach((doc) => {
        stats.push(doc.data() as TasbeehStats);
      });
      return stats.sort((a, b) => a.date.localeCompare(b.date));
    } catch (err) {
      reportError(err, "list", path);
      const stored = localStorage.getItem("noor_tasbeeh_stats");
      return stored ? JSON.parse(stored) : [];
    }
  };

  // 7. Save Tasbeeh Count
  const saveTasbeehCount = async (date: string, count: number): Promise<void> => {
    // Store in stats
    const stats = await getTasbeehStats();
    const existingIndex = stats.findIndex((s) => s.date === date);
    let updatedStats = [...stats];

    if (existingIndex >= 0) {
      updatedStats[existingIndex].count = count;
    } else {
      updatedStats.push({ date, count });
    }
    localStorage.setItem("noor_tasbeeh_stats", JSON.stringify(updatedStats));

    // Also update daily worship tracker
    await saveDailyWorship(date, { tasbeehCount: count });

    if (isFirebaseConfigured && db && user && user.uid !== "local_user") {
      const path = `users/${user.uid}/tasbeeh_stats/${date}`;
      try {
        const docRef = doc(db, "users", user.uid, "tasbeeh_stats", date);
        await setDoc(docRef, { date, count });
      } catch (err) {
        reportError(err, "write", path);
      }
    }
  };

  // 8. Update Streak
  const updateStreak = async (): Promise<number> => {
    if (!user) return 0;
    const todayStr = new Date().toISOString().split("T")[0];

    // Check if streak was already logged today
    if (user.lastWorshipDate === todayStr) {
      return user.streaks;
    }

    let newStreak = user.streaks;

    if (user.lastWorshipDate) {
      const lastDate = new Date(user.lastWorshipDate);
      const today = new Date(todayStr);
      const diffTime = Math.abs(today.getTime() - lastDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        newStreak += 1;
      } else if (diffDays > 1) {
        newStreak = 1; // broken streak
      }
    } else {
      newStreak = 1;
    }

    const updatedProfile: UserProfile = {
      ...user,
      streaks: newStreak,
      lastWorshipDate: todayStr,
    };

    setUser(updatedProfile);

    if (!isFirebaseConfigured || !db || user.uid === "local_user") {
      localStorage.setItem("noor_profile", JSON.stringify(updatedProfile));
    } else {
      const path = `users/${user.uid}`;
      try {
        const docRef = doc(db, "users", user.uid);
        await updateDoc(docRef, {
          streaks: newStreak,
          lastWorshipDate: todayStr,
        });
      } catch (err) {
        reportError(err, "write", path);
      }
    }

    return newStreak;
  };

  return (
    <FirebaseContext.Provider
      value={{
        isFirebaseAvailable: isFirebaseConfigured,
        user,
        loading,
        signInWithGoogle,
        logout,
        getDailyWorship,
        saveDailyWorship,
        getBookmarks,
        addBookmark,
        removeBookmark,
        getTasbeehStats,
        saveTasbeehCount,
        updateStreak,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (context === undefined) {
    throw new Error("useFirebase must be used within a FirebaseProvider");
  }
  return context;
};
