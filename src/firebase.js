import { initializeApp } from "firebase/app";
import { getDatabase, ref, set, push, onValue, update, remove } from "firebase/database";

const firebaseConfig = {
  apiKey:            "AIzaSyBnQW2sOAPtJS1bMCOIYC_6Bbvr09UBcMY",
  authDomain:        "fiesta-disfraces.firebaseapp.com",
  databaseURL:       "https://fiesta-disfraces-default-rtdb.firebaseio.com",
  projectId:         "fiesta-disfraces",
  storageBucket:     "fiesta-disfraces.firebasestorage.app",
  messagingSenderId: "8441867765",
  appId:             "1:8441867765:web:3e1e3bd6e4b185dce084bc",
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const dbRef = (path) => ref(db, path);
export { set, push, onValue, update, remove };