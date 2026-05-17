import { useState, useEffect } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Linking } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { auth, db } from '../services/firebase'
import { registerForPushNotifications } from '../utils/notifications'

const NAVY='#0F1F35',NAVY2='#162840',AMBER='#E07B2A',AMBER2='#F59E0B',GREEN='#10B981',MUTED='#7B8FA6',WHITE='#FAFAFA'

const TOGGLES = [
  { key: 'weather',   icon: 'thunderstorm',    label: 'Weather Alerts',    desc: 'Storms, hail, and severe weather in your ZIP' },
  { key: 'messenger', icon: 'chatbubbles',      label: 'Messenger',         desc: 'New messages from contractors or homeowners' },
  { key: 'financial', icon: 'cash',             label: 'Financial Updates', desc: 'Changes to estimates, invoices, or worksheets' },
]

export default function NotificationSettingsScreen({ navigation }) {
  const user = auth.currentUser
  const [prefs,    setPrefs]    = useState({ weather: true, messenger: true, financial: true })
  const [zip,      setZip]      = useState('')
  const [zipSaved, setZipSaved] = useState(false)
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    if (!user) return
    // Try homeowners first, then contractors
    getDoc(doc(db, 'homeowners', user.uid)).then(snap => {
      if (snap.exists()) {
        const d = snap.data()
        setPrefs(d.notification_prefs ?? { weather: true, messenger: true, financial: true })
        setZip(d.zip ?? '')
      } else {
        getDoc(doc(db, 'contractors', user.uid)).then(snap2 => {
          if (snap2.exists()) {
            const d = snap2.data()
            setPrefs(d.notification_prefs ?? { weather: true, messenger: true, financial: true })
          }
        })
      }
      setLoading(false)
    })
  }, [])

  async function togglePref(key) {
    const next = { ...prefs, [key]: !prefs[key] }
    setPrefs(next)

    // Request push permission on first enable
    if (next[key]) {
      const token = await registerForPushNotifications(user?.uid)
      if (!token) {
        Alert.alert(
          'Notifications Blocked',
          'Please enable notifications for Bridge in your device settings.',
          [{ text: 'Open Settings', onPress: () => Linking.openSettings() }, { text: 'Cancel', style: 'cancel' }]
        )
      }
    }

    // Save to Firestore
    try {
      const homeSnap = await getDoc(doc(db, 'homeowners', user.uid))
      const collection = homeSnap.exists() ? 'homeowners' : 'contractors'
      await updateDoc(doc(db, collection, user.uid), { notification_prefs: next })
    } catch (e) { console.error('Failed to save prefs:', e) }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: NAVY }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24, gap: 12 }}>
          {navigation && (
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="chevron-back" size={24} color={WHITE} />
            </TouchableOpacity>
          )}
          <Text style={s.heading}>Notification Settings</Text>
        </View>

        {/* Notification toggles */}
        <View style={s.card}>
          {TOGGLES.map((t, i, arr) => (
            <View key={t.key} style={[s.row, i === arr.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={s.iconWrap}>
                <Ionicons name={t.icon} size={18} color={AMBER2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.rowLabel}>{t.label}</Text>
                <Text style={s.rowDesc}>{t.desc}</Text>
              </View>
              <TouchableOpacity
                onPress={() => togglePref(t.key)}
                style={[s.toggle, prefs[t.key] && s.toggleOn]}
                activeOpacity={0.8}
              >
                <View style={[s.thumb, prefs[t.key] && s.thumbOn]} />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <Text style={s.note}>
          Push notifications require the Bridge app to be installed and notifications to be enabled in your device settings.
        </Text>

        <TouchableOpacity
          style={s.settingsBtn}
          onPress={() => Linking.openSettings()}
          activeOpacity={0.8}
        >
          <Ionicons name="settings-outline" size={16} color={AMBER2} style={{ marginRight: 8 }} />
          <Text style={s.settingsBtnText}>Open Device Notification Settings</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  heading:      { fontSize: 22, fontWeight: '700', color: WHITE },
  card:         { backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 16, overflow: 'hidden', marginBottom: 16 },
  row:          { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)', gap: 12 },
  iconWrap:     { width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(224,123,42,0.12)', alignItems: 'center', justifyContent: 'center' },
  rowLabel:     { fontSize: 14, fontWeight: '700', color: WHITE, marginBottom: 2 },
  rowDesc:      { fontSize: 12, color: MUTED, lineHeight: 17 },
  toggle:       { width: 48, height: 28, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.12)', justifyContent: 'center', paddingHorizontal: 3 },
  toggleOn:     { backgroundColor: AMBER },
  thumb:        { width: 22, height: 22, borderRadius: 11, backgroundColor: WHITE, alignSelf: 'flex-start' },
  thumbOn:      { alignSelf: 'flex-end' },
  note:         { fontSize: 12, color: 'rgba(255,255,255,0.3)', lineHeight: 18, marginBottom: 16 },
  settingsBtn:  { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(224,123,42,0.1)', borderWidth: 1, borderColor: 'rgba(224,123,42,0.25)', borderRadius: 12, padding: 14, justifyContent: 'center' },
  settingsBtnText: { fontSize: 14, fontWeight: '600', color: AMBER2 },
})
