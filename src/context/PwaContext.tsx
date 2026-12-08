import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaContextType {
    isInstallable: boolean;
    install: () => Promise<void>;
}

const PwaContext = createContext<PwaContextType | undefined>(undefined);

// Capture beforeinstallprompt if it fires before React mounts
let earlyDeferredPrompt: BeforeInstallPromptEvent | null = null;

if (typeof window !== 'undefined') {
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        earlyDeferredPrompt = e as BeforeInstallPromptEvent;
    });
}

export const PwaProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(earlyDeferredPrompt);
    const [isInstallable, setIsInstallable] = useState(Boolean(earlyDeferredPrompt));

    useEffect(() => {
        const handleBeforeInstall = (e: Event) => {
            e.preventDefault();
            const promptEvent = e as BeforeInstallPromptEvent;
            earlyDeferredPrompt = promptEvent;
            setDeferredPrompt(promptEvent);
            setIsInstallable(true);
        };

        const handleAppInstalled = () => {
            earlyDeferredPrompt = null;
            setDeferredPrompt(null);
            setIsInstallable(false);
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstall);
        window.addEventListener('appinstalled', handleAppInstalled);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
            window.removeEventListener('appinstalled', handleAppInstalled);
        };
    }, []);

    const install = async () => {
        if (!deferredPrompt) {
            return;
        }
        await deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        // A BeforeInstallPromptEvent can only be used once
        earlyDeferredPrompt = null;
        setDeferredPrompt(null);
        setIsInstallable(false);
    };

    return (
        <PwaContext.Provider value={{ isInstallable, install }}>
            {children}
        </PwaContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const usePwa = () => {
    const context = useContext(PwaContext);
    if (context === undefined) {
        throw new Error('usePwa must be used within a PwaProvider');
    }
    return context;
};
