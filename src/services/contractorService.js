import { collection, doc, getDocs, query, where, orderBy, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase.js'

// Bridge's share of each job, by plan. Same rates as the website.
export const FEE_PERCENT = { verified: 8, pro: 5, elite: 3 }
export const feePercent = tier => FEE_PERCENT[tier] ?? FEE_PERCENT.verified

export const ALL_SERVICES = [
  'Insurance',
  'Retail',
  'Storm Repair',
  'Hail Damage',
  'Full Replace',
  'Gutters',
  'Inspections',
  'Windows',
  'Siding',
  'Insurance Claims',
]

export async function getVerifiedContractors(serviceFilter = null) {
  // The database refuses this search without both of the first two conditions.
  const conditions = [where('status', '==', 'active'), where('directory', '==', true)]
  if (serviceFilter && serviceFilter !== 'All') {
    conditions.push(where('services', 'array-contains', serviceFilter))
  }
  const snap = await getDocs(query(collection(db, 'contractors'), ...conditions))
  return snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.bgc_status === 'clear')
}

export async function updateContractorServices(uid, services) {
  await updateDoc(doc(db, 'contractors', uid), {
    services,
    updatedAt: serverTimestamp(),
  })
}

export async function getContractorLeads(contractorId) {
  const q = query(collection(db, 'leads'), where('contractorId', '==', contractorId), orderBy('createdAt', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function submitLeadRequest(contractor, user, form) {
  const name = user.displayName || 'Homeowner'
  await addDoc(collection(db, 'leads'), {
    contractorId: contractor.id,
    contractorName: contractor.company || 'Contractor',
    homeownerId: user.uid,
    // The website reads name, this app reads homeownerName.
    name,
    homeownerName: name,
    serviceType: form.serviceType,
    description: form.description.trim(),
    address: form.address.trim(),
    status: 'new',
    createdAt: serverTimestamp(),
  })
}

export async function updateLeadStatus(leadId, status) {
  await updateDoc(doc(db, 'leads', leadId), {
    status,
    updatedAt: serverTimestamp(),
  })
}
