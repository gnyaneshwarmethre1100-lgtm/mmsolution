/**
 * Advanced PWA Installation Engine
 * Handles beforeinstallprompt capture, iOS Safari Add-to-Home-Screen workflows,
 * in-app browser detection, and instant 1-click home screen installation.
 */

export interface PWAInstallState {
  isInstalled: boolean;
  isDownloadedOrInstalled: boolean;
  canPrompt: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isInAppBrowser: boolean;
  isStandalone: boolean;
}

type InstallListener = (state: PWAInstallState) => void;

class PWAInstallerManager {
  private deferredPrompt: any = null;
  private listeners: Set<InstallListener> = new Set();
  private isInstalled: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.init();
    }
  }

  private init() {
    this.checkStandalone();

    // Listen for beforeinstallprompt
    window.addEventListener('beforeinstallprompt', (e: Event) => {
      e.preventDefault();
      this.deferredPrompt = e;
      (window as any).__pwaInstallPrompt = e;
      this.notify();
    });

    // Check if previously captured on window
    if ((window as any).__pwaInstallPrompt) {
      this.deferredPrompt = (window as any).__pwaInstallPrompt;
    }

    // Listen for appinstalled
    window.addEventListener('appinstalled', () => {
      this.markAppDownloaded('pwa');
      this.deferredPrompt = null;
      (window as any).__pwaInstallPrompt = null;
    });

    // Listen to display-mode changes
    if (window.matchMedia) {
      const match = window.matchMedia('(display-mode: standalone)');
      if (match.addEventListener) {
        match.addEventListener('change', (e) => {
          if (e.matches) {
            this.markAppDownloaded('pwa');
          }
        });
      }
    }
  }

  public checkStandalone(): boolean {
    if (typeof window === 'undefined') return false;
    const isStandalone = 
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as any).standalone === true ||
      document.referrer.includes('android-app://');
    
    this.isInstalled = isStandalone;
    return isStandalone;
  }

  public isAppDownloadedOrInstalled(): boolean {
    if (typeof window === 'undefined') return false;
    return this.checkStandalone();
  }

  public markAppDownloaded(source: 'pwa' | 'apk' | 'manual' = 'pwa') {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('mm_last_download_action', source);
        localStorage.setItem('mm_last_download_time', Date.now().toString());
      } catch (e) {}
    }
    this.notify();
  }

  public getState(): PWAInstallState {
    if (typeof window === 'undefined') {
      return {
        isInstalled: false,
        isDownloadedOrInstalled: false,
        canPrompt: false,
        isIOS: false,
        isAndroid: false,
        isInAppBrowser: false,
        isStandalone: false,
      };
    }

    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    const isAndroid = /Android/.test(ua);
    const isInAppBrowser = /(Instagram|FBAN|FBAV|Line|WhatsApp|Snapchat|Telegram|TikTok|Twitter|MicroMessenger)/i.test(ua);
    const isStandalone = this.checkStandalone();
    const canPrompt = Boolean(this.deferredPrompt);

    return {
      isInstalled: isStandalone,
      isDownloadedOrInstalled: isStandalone,
      canPrompt,
      isIOS,
      isAndroid,
      isInAppBrowser,
      isStandalone,
    };
  }

  public subscribe(listener: InstallListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    const state = this.getState();
    this.listeners.forEach((listener) => {
      try {
        listener(state);
      } catch (err) {
        console.warn('PWA subscriber notification error:', err);
      }
    });
  }

  public async promptInstall(): Promise<'accepted' | 'dismissed' | 'manual_needed' | 'already_installed'> {
    // Check if browser native prompt is captured and ready
    if (this.deferredPrompt) {
      try {
        this.deferredPrompt.prompt();
        const choiceResult = await this.deferredPrompt.userChoice;
        if (choiceResult.outcome === 'accepted') {
          this.markAppDownloaded('pwa');
          this.deferredPrompt = null;
          (window as any).__pwaInstallPrompt = null;
          return 'accepted';
        } else {
          return 'dismissed';
        }
      } catch (err) {
        console.warn('Error invoking beforeinstallprompt:', err);
        return 'manual_needed';
      }
    }

    return 'manual_needed';
  }
}

export const pwaInstaller = new PWAInstallerManager();
