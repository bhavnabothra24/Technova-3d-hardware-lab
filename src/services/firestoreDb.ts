import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  HARDWARE_COMPONENTS,
  LEARNING_TOPICS,
  getComponentById,
  type ComponentId,
} from '../data/hardwareData';
import {
  computeLearningStats,
  type ProgressRecord,
  type QuizHistoryRecord,
} from '../utils/quizLogic';
import { validateProfileInput } from '../utils/profileValidation';
import {
  normalizeAssemblySteps,
  normalizeQuizPayload,
  sanitizeDisplayName,
  timestampToIso,
} from '../utils/firestoreMappers';
import { getAuthProviderType, isValidPhotoUrl } from '../utils/authErrors';
import type { ChatHistoryItem, DashboardPayload } from './api';

const profileDocRef = (uid: string) => doc(db, 'users', uid);
const assemblyDocRef = (uid: string) => doc(db, 'users', uid, 'assembly', 'state');
const topicProgressCol = (uid: string) => collection(db, 'users', uid, 'topicProgress');
const quizResultsCol = (uid: string) => collection(db, 'users', uid, 'quizResults');
const recentComponentsCol = (uid: string) => collection(db, 'users', uid, 'recentComponents');
const chatHistoryCol = (uid: string) => collection(db, 'users', uid, 'chatHistory');

export interface UserProfileRecord {
  id: string;
  name: string;
  email: string;
  profilePhoto: string;
  provider: 'google' | 'password';
  sampleDemoActive: boolean;
  created_at: string;
  last_login: string;
  updated_at: string;
}

export async function ensureUserProfile(
  user: User,
  options?: { recordLogin?: boolean },
): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  const ref = profileDocRef(user.uid);
  const safeGooglePhoto = isValidPhotoUrl(user.photoURL);
  const detectedProvider = getAuthProviderType(
    (user.providerData ?? []).map((p) => p.providerId),
  );

  // Firestore rules strictly mandate email_verified == true for PII reads and writes.
  if (!user.emailVerified) {
    const nowIso = new Date().toISOString();
    return {
      id: user.uid,
      name: sanitizeDisplayName(user.displayName, user.email),
      email: (user.email ?? '').trim().slice(0, 120),
      profilePhoto: safeGooglePhoto,
      provider: detectedProvider,
      sampleDemoActive: false,
      created_at: nowIso,
      last_login: nowIso,
      updated_at: nowIso,
    };
  }

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const existingPhoto = isValidPhotoUrl(data.profilePhoto);
      const storedProvider = data.provider === 'google' || data.provider === 'password'
        ? data.provider
        : detectedProvider;
      let nextPhoto = existingPhoto;

      if (options?.recordLogin) {
        if (!existingPhoto && safeGooglePhoto) {
          nextPhoto = safeGooglePhoto;
          await updateDoc(ref, {
            lastLogin: serverTimestamp(),
            profilePhoto: safeGooglePhoto,
          });
        } else {
          await updateDoc(ref, {
            lastLogin: serverTimestamp(),
          });
        }
      }

      return {
        id: user.uid,
        name: String(data.fullName ?? sanitizeDisplayName(user.displayName, user.email)),
        email: String(data.email ?? user.email ?? ''),
        profilePhoto: nextPhoto,
        provider: storedProvider,
        sampleDemoActive: Boolean(data.sampleDemoActive),
        created_at: timestampToIso(data.createdAt),
        last_login: options?.recordLogin ? new Date().toISOString() : timestampToIso(data.lastLogin),
        updated_at: timestampToIso(data.updatedAt),
      };
    }

    const fullName = sanitizeDisplayName(user.displayName, user.email);
    const email = (user.email ?? '').trim().slice(0, 120);
    await setDoc(ref, {
      uid: user.uid,
      fullName,
      email,
      profilePhoto: safeGooglePhoto,
      provider: detectedProvider,
      sampleDemoActive: false,
      createdAt: serverTimestamp(),
      lastLogin: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const createdIso = new Date().toISOString();
    return {
      id: user.uid,
      name: fullName,
      email,
      profilePhoto: safeGooglePhoto,
      provider: detectedProvider,
      sampleDemoActive: false,
      created_at: createdIso,
      last_login: createdIso,
      updated_at: createdIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileInDb(
  uid: string,
  rawName: string,
  rawEmail: string,
  provider: 'google' | 'password' = 'password',
): Promise<UserProfileRecord> {
  const check = validateProfileInput(rawName, rawEmail);
  if (!check.valid) {
    throw new Error(check.errors.name || check.errors.email || 'Invalid profile input.');
  }

  const path = `users/${uid}`;
  const ref = profileDocRef(uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        fullName: check.name,
        email: check.email,
        profilePhoto: '',
        provider,
        sampleDemoActive: false,
        createdAt: serverTimestamp(),
        lastLogin: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const nowIso = new Date().toISOString();
      return {
        id: uid,
        name: check.name,
        email: check.email,
        profilePhoto: '',
        provider,
        sampleDemoActive: false,
        created_at: nowIso,
        last_login: nowIso,
        updated_at: nowIso,
      };
    }

    await updateDoc(ref, {
      fullName: check.name,
      email: check.email,
      updatedAt: serverTimestamp(),
    });

    const existing = snap.data();
    return {
      id: uid,
      name: check.name,
      email: check.email,
      profilePhoto: isValidPhotoUrl(existing.profilePhoto),
      provider: existing.provider === 'google' ? 'google' : 'password',
      sampleDemoActive: Boolean(existing.sampleDemoActive),
      created_at: timestampToIso(existing.createdAt),
      last_login: timestampToIso(existing.lastLogin),
      updated_at: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function buildEmptyDashboard(aiConfigured: boolean): DashboardPayload {
  const stats = computeLearningStats({
    totalComponents: HARDWARE_COMPONENTS.length,
    totalTopics: LEARNING_TOPICS.length,
    progressRecords: [],
    quizResults: [],
    assemblyCompletedSteps: 0,
    activityTimestamps: [],
  });

  const recommendedTopics = LEARNING_TOPICS.slice(0, 4).map((t) => ({
    ...t,
    completionStatus: 'not_started' as const,
  }));

  return {
    user: {
      id: 'guest',
      name: 'Guest Student',
      email: 'Sign in to sync your progress',
      created_at: new Date().toISOString(),
    },
    stats,
    recentComponents: [],
    recommendedTopics,
    quizHistory: [],
    progressRecords: [],
    assembly: { completedSteps: [], updatedAt: new Date().toISOString() },
    isSampleDataLoaded: false,
    aiConfigured,
  };
}

export async function loadDashboardFromDb(user: User, aiConfigured: boolean): Promise<DashboardPayload> {
  const uid = user.uid;
  const profile = await ensureUserProfile(user);

  let progressRecords: ProgressRecord[] = [];
  try {
    const q = query(topicProgressCol(uid), where('ownerId', '==', uid), limit(20));
    const snap = await getDocs(q);
    progressRecords = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          topic_id: String(data.topicId ?? d.id),
          completion_status: data.completionStatus as ProgressRecord['completion_status'],
          updated_at: timestampToIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/topicProgress`);
  }

  let quizHistory: QuizHistoryRecord[] = [];
  try {
    const q = query(quizResultsCol(uid), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    quizHistory = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          topic: String(data.topic ?? 'Hardware Quiz'),
          difficulty: String(data.difficulty ?? 'Beginner'),
          score: Number(data.score ?? 0),
          total_questions: Number(data.totalQuestions ?? 1),
          completed_at: timestampToIso(data.completedAt),
        };
      })
      .sort((a, b) => b.completed_at.localeCompare(a.completed_at));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/quizResults`);
  }

  let assembly = { completedSteps: [] as number[], updatedAt: new Date().toISOString() };
  try {
    const snap = await getDoc(assemblyDocRef(uid));
    if (snap.exists()) {
      const data = snap.data();
      assembly = {
        completedSteps: normalizeAssemblySteps(data.completedSteps),
        updatedAt: timestampToIso(data.updatedAt),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/assembly/state`);
  }

  let recentRows: Array<{ componentId: ComponentId; viewedAt: string }> = [];
  try {
    const q = query(recentComponentsCol(uid), where('ownerId', '==', uid), limit(10));
    const snap = await getDocs(q);
    recentRows = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          componentId: String(data.componentId ?? d.id) as ComponentId,
          viewedAt: timestampToIso(data.viewedAt),
        };
      })
      .sort((a, b) => b.viewedAt.localeCompare(a.viewedAt))
      .slice(0, 5);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/recentComponents`);
  }

  const stats = computeLearningStats({
    totalComponents: HARDWARE_COMPONENTS.length,
    totalTopics: LEARNING_TOPICS.length,
    progressRecords,
    quizResults: quizHistory,
    assemblyCompletedSteps: assembly.completedSteps.length,
    activityTimestamps: [
      ...recentRows.map((r) => r.viewedAt),
      assembly.completedSteps.length > 0 ? assembly.updatedAt : '',
    ].filter(Boolean),
  });

  const recentComponents = recentRows
    .map((r) => {
      const comp = getComponentById(r.componentId);
      return comp
        ? { id: comp.id, name: comp.shortName, category: comp.category, viewedAt: r.viewedAt }
        : null;
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const statusMap = new Map(progressRecords.map((p) => [p.topic_id, p.completion_status]));
  const recommendedTopics = LEARNING_TOPICS.map((t) => ({
    ...t,
    completionStatus: statusMap.get(t.id) ?? ('not_started' as const),
  }))
    .sort((a, b) => {
      const weight = (s: string) => (s === 'in_progress' ? 0 : s === 'not_started' ? 1 : 2);
      return weight(a.completionStatus) - weight(b.completionStatus);
    })
    .slice(0, 4);

  return {
    user: {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      created_at: profile.created_at,
    },
    stats,
    recentComponents,
    recommendedTopics,
    quizHistory,
    progressRecords,
    assembly,
    isSampleDataLoaded: profile.sampleDemoActive,
    aiConfigured,
  };
}

export async function recordComponentViewInDb(uid: string, componentId: ComponentId): Promise<void> {
  const path = `users/${uid}/recentComponents/${componentId}`;
  try {
    await setDoc(doc(recentComponentsCol(uid), componentId), {
      ownerId: uid,
      componentId,
      viewedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertTopicProgressInDb(
  uid: string,
  topicId: string,
  completionStatus: 'not_started' | 'in_progress' | 'completed',
): Promise<void> {
  const path = `users/${uid}/topicProgress/${topicId}`;
  try {
    await setDoc(doc(topicProgressCol(uid), topicId), {
      ownerId: uid,
      topicId,
      completionStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAssemblyProgressInDb(uid: string, completedSteps: number[]): Promise<void> {
  const cleanSteps = normalizeAssemblySteps(completedSteps);
  const path = `users/${uid}/assembly/state`;
  try {
    await setDoc(assemblyDocRef(uid), {
      ownerId: uid,
      completedSteps: cleanSteps,
      updatedAt: serverTimestamp(),
    });

    if (cleanSteps.length === 8) {
      await upsertTopicProgressInDb(uid, 'topic-assembly', 'completed');
    } else if (cleanSteps.length > 0) {
      await upsertTopicProgressInDb(uid, 'topic-assembly', 'in_progress');
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveQuizResultInDb(
  uid: string,
  params: {
    topic: string;
    difficulty: string;
    score: number;
    totalQuestions: number;
    isDemo?: boolean;
  },
): Promise<QuizHistoryRecord> {
  const normalized = normalizeQuizPayload(params);
  const path = `users/${uid}/quizResults`;
  try {
    const ref = await addDoc(quizResultsCol(uid), {
      ownerId: uid,
      topic: normalized.topic,
      difficulty: normalized.difficulty,
      score: normalized.score,
      totalQuestions: normalized.totalQuestions,
      isDemo: Boolean(params.isDemo),
      completedAt: serverTimestamp(),
    });
    return {
      id: ref.id,
      topic: normalized.topic,
      difficulty: normalized.difficulty,
      score: normalized.score,
      total_questions: normalized.totalQuestions,
      completed_at: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteQuizResultInDb(uid: string, quizId: string): Promise<void> {
  const path = `users/${uid}/quizResults/${quizId}`;
  try {
    await deleteDoc(doc(quizResultsCol(uid), quizId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getChatHistoryFromDb(uid: string): Promise<ChatHistoryItem[]> {
  const path = `users/${uid}/chatHistory`;
  try {
    const q = query(chatHistoryCol(uid), where('ownerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          question: String(data.question ?? ''),
          response: String(data.response ?? ''),
          is_demo: data.isDemo ? 1 : 0,
          created_at: timestampToIso(data.createdAt),
        };
      })
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveChatMessageInDb(
  uid: string,
  question: string,
  response: string,
  isDemo: boolean,
): Promise<ChatHistoryItem> {
  const cleanQuestion = question.trim().slice(0, 1000) || 'Hardware question';
  const cleanResponse = response.trim().slice(0, 12000) || 'No response available.';
  const path = `users/${uid}/chatHistory`;
  try {
    const ref = await addDoc(chatHistoryCol(uid), {
      ownerId: uid,
      question: cleanQuestion,
      response: cleanResponse,
      isDemo,
      createdAt: serverTimestamp(),
    });
    return {
      id: ref.id,
      question: cleanQuestion,
      response: cleanResponse,
      is_demo: isDemo ? 1 : 0,
      created_at: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteChatMessageInDb(uid: string, messageId: string): Promise<void> {
  const path = `users/${uid}/chatHistory/${messageId}`;
  try {
    await deleteDoc(doc(chatHistoryCol(uid), messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearChatHistoryInDb(uid: string): Promise<void> {
  const path = `users/${uid}/chatHistory`;
  try {
    const q = query(chatHistoryCol(uid), where('ownerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetUserProgressInDb(uid: string): Promise<void> {
  const path = `users/${uid}/progress-reset`;
  try {
    const [progSnap, quizSnap, recentSnap] = await Promise.all([
      getDocs(query(topicProgressCol(uid), where('ownerId', '==', uid), limit(30))),
      getDocs(query(quizResultsCol(uid), where('ownerId', '==', uid), limit(60))),
      getDocs(query(recentComponentsCol(uid), where('ownerId', '==', uid), limit(20))),
    ]);

    const batch = writeBatch(db);
    progSnap.docs.forEach((d) => batch.delete(d.ref));
    quizSnap.docs.forEach((d) => batch.delete(d.ref));
    recentSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.set(assemblyDocRef(uid), {
      ownerId: uid,
      completedSteps: [],
      updatedAt: serverTimestamp(),
    });
    batch.update(profileDocRef(uid), {
      sampleDemoActive: false,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Explicitly user-triggered demo seeding (strictly <= 10 docs in one batch).
 * Never called on mount or empty snapshots.
 */
export async function loadSampleDemoDataInDb(uid: string): Promise<void> {
  const path = `users/${uid}/sample-demo`;
  try {
    await resetUserProgressInDb(uid);

    const batch = writeBatch(db);

    const sampleProgress: Array<{ topicId: string; status: 'completed' | 'in_progress' }> = [
      { topicId: 'topic-cpu', status: 'completed' },
      { topicId: 'topic-memory', status: 'completed' },
      { topicId: 'topic-storage', status: 'completed' },
      { topicId: 'topic-motherboard', status: 'in_progress' },
    ];
    for (const p of sampleProgress) {
      batch.set(doc(topicProgressCol(uid), p.topicId), {
        ownerId: uid,
        topicId: p.topicId,
        completionStatus: p.status,
        updatedAt: serverTimestamp(),
      });
    }

    const sampleQuizzes = [
      { topic: 'CPU Architecture', difficulty: 'Beginner', score: 4, totalQuestions: 5 },
      { topic: 'RAM & Memory', difficulty: 'Beginner', score: 5, totalQuestions: 5 },
      { topic: 'Storage (SSD & HDD)', difficulty: 'Intermediate', score: 4, totalQuestions: 5 },
    ];
    for (const q of sampleQuizzes) {
      batch.set(doc(quizResultsCol(uid)), {
        ownerId: uid,
        topic: q.topic,
        difficulty: q.difficulty,
        score: q.score,
        totalQuestions: q.totalQuestions,
        isDemo: true,
        completedAt: serverTimestamp(),
      });
    }

    batch.set(assemblyDocRef(uid), {
      ownerId: uid,
      completedSteps: [1, 2, 3, 4, 5],
      updatedAt: serverTimestamp(),
    });

    const sampleRecent: ComponentId[] = ['cpu', 'ram'];
    for (const componentId of sampleRecent) {
      batch.set(doc(recentComponentsCol(uid), componentId), {
        ownerId: uid,
        componentId,
        viewedAt: serverTimestamp(),
      });
    }

    batch.update(profileDocRef(uid), {
      sampleDemoActive: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
