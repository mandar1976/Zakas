import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

const projectId = firebaseConfig?.projectId;
const hasValidConfig = Boolean(projectId && projectId !== 'remixed-project-id');

if (hasValidConfig && !getApps().length) {
  initializeApp({ projectId });
}

const adminAuthInstance: Auth | null = hasValidConfig ? getAuth() : null;

export async function getAdminAuth(): Promise<Auth | null> {
  return adminAuthInstance;
}

export const adminAuth = adminAuthInstance;
