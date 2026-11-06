import { collection, doc, getDoc, getDocs, setDoc, addDoc, query, orderBy, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../firebase/config';
import type { Technique, UserProfile, JournalEntry, LibraryClip, LibraryWatchActivity } from '../types';

export const uploadImage = async (file: File, path: string): Promise<string> => {
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, file);
    return await getDownloadURL(storageRef);
};

export const deleteImage = async (url: string): Promise<void> => {
    try {
        const decodedUrl = decodeURIComponent(url);
        const startIndex = decodedUrl.indexOf('/o/') + 3;
        const endIndex = decodedUrl.indexOf('?');

        if (startIndex > 2 && endIndex > startIndex) {
            const filePath = decodedUrl.substring(startIndex, endIndex);
            const storageRef = ref(storage, filePath);
            await deleteObject(storageRef);
        }
    } catch (error) {
        console.error("Error deleting image from storage:", error);
    }
};

// Techniques
export const getTechniques = async (): Promise<Technique[]> => {
    const querySnapshot = await getDocs(collection(db, 'techniques'));
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Technique));
};

export const getTechniqueById = async (id: string): Promise<Technique | null> => {
    const docRef = doc(db, 'techniques', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Technique;
    }
    return null;
};

export const createTechnique = async (technique: Omit<Technique, 'id'>): Promise<string> => {
    const docRef = await addDoc(collection(db, 'techniques'), technique);
    return docRef.id;
};

export const updateTechnique = async (id: string, technique: Partial<Technique>): Promise<void> => {
    const docRef = doc(db, 'techniques', id);
    await setDoc(docRef, technique, { merge: true });
};

export const deleteTechnique = async (id: string): Promise<void> => {
    const tech = await getTechniqueById(id);
    const docRef = doc(db, 'techniques', id);
    await deleteDoc(docRef);

    if (tech && tech.images && tech.images.length > 0) {
        for (const url of tech.images) {
            if (url.includes('firebasestorage')) {
                await deleteImage(url);
            }
        }
    }
};

// User Profiles
export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
    const docRef = doc(db, 'users', uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { uid: docSnap.id, ...docSnap.data() } as UserProfile;
    }
    return null;
};

export const createUserProfile = async (uid: string, data: Partial<UserProfile>): Promise<void> => {
    await setDoc(doc(db, 'users', uid), data, { merge: true });
};

export const updateUserProfile = async (uid: string, data: Partial<UserProfile>): Promise<void> => {
    await setDoc(doc(db, 'users', uid), data, { merge: true });
};

// Library Clip Activity & Watch History
export const recordLibraryWatchActivity = async (
    userId: string,
    clip: LibraryClip
): Promise<LibraryWatchActivity[]> => {
    try {
        const userRef = doc(db, 'users', userId);
        const docSnap = await getDoc(userRef);
        const currentData = docSnap.exists() ? (docSnap.data() as UserProfile) : null;
        const currentHistory = currentData?.libraryHistory || [];

        const newEntry: LibraryWatchActivity = {
            id: `${clip.id}_${Date.now()}`,
            clipId: clip.id,
            title: clip.title,
            series: clip.series,
            module: clip.module,
            volume: clip.volume,
            instructor: clip.instructor,
            thumb: clip.thumb,
            duration: clip.duration,
            watchedAt: new Date().toISOString()
        };

        // Filter out prior entry of the same clip so it re-bumps to top of recent activity
        const filteredHistory = currentHistory.filter(item => item.clipId !== clip.id);
        const updatedHistory = [newEntry, ...filteredHistory].slice(0, 150);

        await setDoc(userRef, { libraryHistory: updatedHistory }, { merge: true });
        return updatedHistory;
    } catch (err) {
        console.error('Failed to record library watch activity:', err);
        return [];
    }
};

export const clearLibraryWatchHistory = async (userId: string): Promise<void> => {
    const userRef = doc(db, 'users', userId);
    await setDoc(userRef, { libraryHistory: [] }, { merge: true });
};

export const removeLibraryWatchHistoryItem = async (userId: string, clipId: string): Promise<LibraryWatchActivity[]> => {
    const userRef = doc(db, 'users', userId);
    const docSnap = await getDoc(userRef);
    const currentData = docSnap.exists() ? (docSnap.data() as UserProfile) : null;
    const currentHistory = currentData?.libraryHistory || [];
    const updatedHistory = currentHistory.filter(item => item.clipId !== clipId);
    await setDoc(userRef, { libraryHistory: updatedHistory }, { merge: true });
    return updatedHistory;
};

// Journal Entries
export const getJournalEntries = async (userId: string): Promise<JournalEntry[]> => {
    const entriesRef = collection(db, 'users', userId, 'journal');
    const q = query(entriesRef, orderBy('date', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as JournalEntry));
};

export const createJournalEntry = async (userId: string, entry: Omit<JournalEntry, 'id' | 'userId'>): Promise<string> => {
    const entriesRef = collection(db, 'users', userId, 'journal');
    const docRef = await addDoc(entriesRef, { ...entry, userId });
    return docRef.id;
};

export const updateJournalEntry = async (userId: string, entryId: string, data: Partial<JournalEntry>): Promise<void> => {
    const entryRef = doc(db, 'users', userId, 'journal', entryId);
    await setDoc(entryRef, data, { merge: true });
};

export const deleteJournalEntry = async (userId: string, entryId: string): Promise<void> => {
    const entryRef = doc(db, 'users', userId, 'journal', entryId);
    await deleteDoc(entryRef);
};
