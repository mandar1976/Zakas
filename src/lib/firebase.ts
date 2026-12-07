import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const hasValidConfig = Boolean(
  firebaseConfig &&
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.projectId !== 'remixed-project-id'
);

const app = hasValidConfig
  ? getApps().length
    ? getApps()[0]
    : initializeApp(firebaseConfig)
  : null;

export const isFirebaseConfigured = hasValidConfig;
export const auth = app ? getAuth(app) : null;
export const googleAuthProvider = app ? new GoogleAuthProvider() : null;
if (googleAuthProvider) {
  googleAuthProvider.setCustomParameters({ prompt: 'select_account' });
}
