import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyDHxas_CgEAB5Imeg6Lf1GXHfYNIMZNGg4",
  authDomain: "city-meridian.firebaseapp.com",
  projectId: "city-meridian",
  storageBucket: "city-meridian.firebasestorage.app",
  messagingSenderId: "138260030329",
  appId: "1:138260030329:web:cad5fbb9d2f9626fa485a8"
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db   = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
})
export default app
