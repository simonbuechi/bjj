import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getJournalEntries, getTechniques } from '../services/db';
import { useAuth } from '../context/AuthContext';
import type { JournalEntry } from '../types';

type EnrichedJournalEntry = Omit<JournalEntry, 'techniqueIds'> & {
    techniques: string[];
};

const UserJournalAPI = () => {
    const { userId } = useParams<{ userId: string }>();
    const { currentUser } = useAuth();
    const [data, setData] = useState<EnrichedJournalEntry[] | null>(null);
    const [fetchError, setFetchError] = useState<string | null>(null);

    const validationError = !userId
        ? 'User ID is required'
        : !currentUser || currentUser.uid !== userId
            ? 'Forbidden: you can only access your own journal log'
            : null;

    useEffect(() => {
        if (validationError || !userId) return;

        let isMounted = true;
        Promise.all([getJournalEntries(userId), getTechniques()])
            .then(([entries, techniques]) => {
                if (!isMounted) return;
                const techniquesMap = new Map(techniques.map((t) => [t.id, t.name]));

                const enrichedEntries: EnrichedJournalEntry[] = entries.map((entry) => {
                    const { techniqueIds, ...rest } = entry;
                    return {
                        ...rest,
                        techniques: techniqueIds ? techniqueIds.map((id) => techniquesMap.get(id) || id) : [],
                    };
                });

                setData(enrichedEntries);
            })
            .catch((err: unknown) => {
                if (!isMounted) return;
                const msg = err instanceof Error ? err.message : 'Failed to fetch journal entries';
                setFetchError(msg);
            });

        return () => {
            isMounted = false;
        };
    }, [userId, validationError]);

    const error = validationError || fetchError;

    if (error) {
        return <pre style={{ margin: 0, padding: 16 }}>{JSON.stringify({ error }, null, 2)}</pre>;
    }

    if (!data) {
        return <pre style={{ margin: 0, padding: 16 }}>{JSON.stringify({ loading: true }, null, 2)}</pre>;
    }

    return <pre style={{ margin: 0, padding: 16 }}>{JSON.stringify(data, null, 2)}</pre>;
};

export default UserJournalAPI;
