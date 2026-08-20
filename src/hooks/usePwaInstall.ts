import { useState, useEffect } from 'react';
import { pwaInstaller, PWAInstallState } from '../lib/pwaInstaller';

export function usePwaInstall() {
  const [state, setState] = useState<PWAInstallState>(pwaInstaller.getState());
  const [guideModalOpen, setGuideModalOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = pwaInstaller.subscribe((newState) => {
      setState(newState);
    });
    return unsubscribe;
  }, []);

  const install = async (): Promise<'accepted' | 'dismissed' | 'manual_needed' | 'already_installed'> => {
    const result = await pwaInstaller.promptInstall();
    if (result === 'manual_needed') {
      setGuideModalOpen(true);
    }
    return result;
  };

  const markDownloaded = (source: 'pwa' | 'apk' | 'manual' = 'apk') => {
    pwaInstaller.markAppDownloaded(source);
  };

  return {
    ...state,
    install,
    markDownloaded,
    guideModalOpen,
    setGuideModalOpen,
  };
}
