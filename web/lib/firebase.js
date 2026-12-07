import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseMode = Object.values(config).every(Boolean) ? "live"
  : Object.values(config).some(Boolean) ? "incomplete" : "demo";

let client;

export function firebaseClient() {
  if (!client) {
    const app = initializeApp(config);
    client = { auth: getAuth(app), database: getDatabase(app) };
  }
  return client;
}
