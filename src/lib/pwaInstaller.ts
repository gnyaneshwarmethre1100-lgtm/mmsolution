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
    
    if (isStandalone) {
      this.isInstalled = true;
    }
    return isStandalone;
  }

  public isAppDownloadedOrInstalled(): boolean {
    if (typeof window === 'undefined') return false;
    if (this.checkStandalone() || this.isInstalled) return true;
    try {
      if (
        localStorage.getItem('mm_app_installed_or_downloaded') === 'true' ||
        localStorage.getItem('pwa_installed') === 'true' ||
        localStorage.getItem('apk_downloaded') === 'true'
      ) {
        return true;
      }
    } catch (e) {}
    return false;
  }

  public markAppDownloaded(source: 'pwa' | 'apk' | 'manual' = 'pwa') {
    this.isInstalled = true;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('mm_app_installed_or_downloaded', 'true');
        if (source === 'pwa') localStorage.setItem('pwa_installed', 'true');
        if (source === 'apk') localStorage.setItem('apk_downloaded', 'true');
        localStorage.setItem('app_installed_time', Date.now().toString());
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
    const isDownloadedOrInstalled = this.isAppDownloadedOrInstalled();
    const canPrompt = Boolean(this.deferredPrompt) && !isDownloadedOrInstalled;

    return {
      isInstalled: this.isInstalled || isStandalone || isDownloadedOrInstalled,
      isDownloadedOrInstalled,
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
    if (this.isAppDownloadedOrInstalled()) {
      return 'already_installed';
    }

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
