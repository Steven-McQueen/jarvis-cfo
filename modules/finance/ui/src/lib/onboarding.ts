// Remembers whether the person has seen the welcome tour and the splash this session.
const WELCOMED_KEY = 'alphastream.welcomed';
const SPLASH_KEY = 'alphastream.splash-shown';

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export const hasSeenWelcome = () => safe(() => localStorage.getItem(WELCOMED_KEY) === '1', true);
export const markWelcomeSeen = () => safe(() => localStorage.setItem(WELCOMED_KEY, '1'), undefined);
export const splashShownThisSession = () => safe(() => sessionStorage.getItem(SPLASH_KEY) === '1', true);
export const markSplashShown = () => safe(() => sessionStorage.setItem(SPLASH_KEY, '1'), undefined);
