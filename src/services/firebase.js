import { initializeApp } from 'firebase/app'
import { getFirestore, doc, getDoc, writeBatch, serverTimestamp } from 'firebase/firestore'
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth'
import { announceApplication, removeApplication } from './application'

const firebaseConfig = {
  apiKey: "AIzaSyACIFSFiOUjxFpvHCCEhOvXNUkhqoD5oHE",
  authDomain: "bridge-verified.firebaseapp.com",
  projectId: "bridge-verified",
  storageBucket: "bridge-verified.firebasestorage.app",
  messagingSenderId: "461438301148",
  appId: "1:461438301148:web:7860aba630a67265e9d519"
}

const app = initializeApp(firebaseConfig)
export const db   = getFirestore(app)
export const auth = getAuth(app)

// Firebase signs a new person in before their profile is saved. App.js waits for this
// so that a new contractor never lands on the homeowner tabs.
let registration = Promise.resolve()
export const registrationSettled = () => registration

export function registerUser(type, formData) {
  const work = createAccount(type, formData)
  registration = work.catch(() => {})
  return work
}

async function createAccount(type, formData) {
  const { password, company, serviceArea } = formData
  const [email, name] = [formData.email.trim(), formData.name.trim()]
  const contact = { name, email, phone: formData.phone, address: formData.address, zip: formData.zip }
  const cred = await createUserWithEmailAndPassword(auth, email, password)
  const uid = cred.user.uid
  try {
    await updateProfile(cred.user, { displayName: name })
    const batch = writeBatch(db)
    if (type === 'contractor') {
      // Homeowners can list this record once approved, so contact details stay out of it.
      batch.set(doc(db, 'contractors', uid), {
        uid, type, company, serviceArea,
        signedUpAt: serverTimestamp(),
        status: 'pending_verification',
      })
      batch.set(doc(db, 'contractors', uid, 'private', 'contact'), contact)
    } else {
      batch.set(doc(db, 'homeowners', uid), {
        ...contact, uid, type,
        signedUpAt: serverTimestamp(),
        status: 'active',
      })
    }
    await batch.commit()
  } catch (err) {
    // Without a saved profile the account is unusable, and its email could not sign up again.
    await cred.user.delete().catch(() => {})
    throw err
  }
  // The account is saved either way; the website tries the alert again if this one fails.
  if (type === 'contractor') announceApplication(cred.user).catch(err => console.warn(err.message))
  return cred.user
}

export async function loginUser(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password)
  return cred.user
}

export async function logoutUser() {
  await signOut(auth)
}

export async function getUserProfile(uid) {
  const homeowner = await getDoc(doc(db, 'homeowners', uid))
  if (homeowner.exists()) return { ...homeowner.data(), _collection: 'homeowners' }
  const contractor = await getDoc(doc(db, 'contractors', uid))
  if (!contractor.exists()) return null
  const contact = await getDoc(doc(db, 'contractors', uid, 'private', 'contact'))
  return { ...contractor.data(), ...(contact.data() ?? {}), _collection: 'contractors' }
}

// Removes everything the person can delete themselves; the caller then deletes the sign-in.
export async function deleteProfile(uid, collectionName) {
  // Uploaded insurance and ID files go first: they cannot be removed once the account is gone.
  if (collectionName === 'contractors') await removeApplication(auth.currentUser)
  const batch = writeBatch(db)
  if (collectionName === 'contractors') {
    for (const name of ['contact', 'tax', 'documents', 'acculynx']) {
      batch.delete(doc(db, 'contractors', uid, 'private', name))
    }
  }
  batch.delete(doc(db, collectionName, uid))
  batch.delete(doc(db, 'users', uid))
  await batch.commit()
}
