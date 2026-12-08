import type { MarkedStatus } from '../types';

export const updateMarkedStatusMap = (
    currentMap: Record<string, MarkedStatus> | undefined,
    itemId: string,
    statusUpdate: Partial<MarkedStatus>
): Record<string, MarkedStatus> => {
    const currentStatus = currentMap?.[itemId] || {};
    const updatedStatus: MarkedStatus = { ...currentStatus, ...statusUpdate };

    const isEmpty =
        !updatedStatus.favorite &&
        !updatedStatus.learning &&
        !updatedStatus.toLearn &&
        !updatedStatus.skillLevel &&
        (!updatedStatus.notes || updatedStatus.notes.trim() === '');

    const updatedMap = { ...(currentMap || {}) };
    if (isEmpty) {
        delete updatedMap[itemId];
    } else {
        updatedMap[itemId] = updatedStatus;
    }
    return updatedMap;
};
