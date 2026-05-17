import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Image } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getAuth, sendPasswordResetEmail } from 'firebase/auth'
import { loginUser, registerUser } from '../../services/firebase'

const NAVY='#0F1F35',AMBER='#E07B2A',AMBER2='#F59E0B',GREEN='#10B981',MUTED='#7B8FA6',WHITE='#FAFAFA'
const ACCOUNT_TYPES = ['Homeowner', 'Contractor']

function BridgeLogo() {
  return (
    <View style={{ alignItems: 'center', marginBottom: 8 }}>
      <Image source={require('../../../assets/bridge-logo.png')} style={{ width: 80, height: 80 }} resizeMode="contain" />
    </View>
  )
}

export default function LoginScreen() {
  const [mode, setMode]               = useState('login')
  const [accountType, setAccountType] = useState('Homeowner')
  const [form, setForm]               = useState({ name: '', email: '', password: '', phone: '', address: '', zip: '', company: '', serviceArea: '' })
  const [resetEmail, setResetEmail]   = useState('')
  const [loading, setLoading]         = useState(false)
  const [error, setError]             = useState('')
  const [resetSent, setResetSent]     = useState(false)

  function update(field, value) { setForm(f => ({ ...f, [field]: value })) }
  function switchMode(m) { setMode(m); setError(''); setResetSent(false) }

  async function handleSubmit() {
    setError(''); setLoading(true)
    try {
      if (mode === 'login') {
        await loginUser(form.email, form.password)
      } else {
        await registerUser(accountType === 'Contractor' ? 'contractor' : 'homeowner', form)
      }
    } catch (e) {
      setError(e.message.replace('Firebase: ', '').replace(/\(auth.*\)/, '').trim())
    } finally { setLoading(false) }
  }

  async function handleForgotPassword() {
    if (!resetEmail) { setError('Please enter your email address.'); return }
    setError(''); setLoading(true)
    try {
      await sendPasswordResetEmail(getAuth(), resetEmail)
      setResetSent(true)
    } catch (e) {
      setError(e.code === 'auth/user-not-found' ? 'No account found with that email.' : e.code === 'auth/invalid-email' ? 'Please enter a valid email address.' : 'Something went wrong. Please try again.')
    } finally { setLoading(false) }
  }

  const isContractor = accountType === 'Contractor' && mode === 'signup'

  if (mode === 'forgot') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: NAVY }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
            <BridgeLogo />
            <Text style={s.tagline}>Bridging the gap between doubt and clarity.</Text>
            {resetSent ? (
              <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                <Text style={{ fontSize: 48, marginBottom: 16 }}>📧</Text>
                <Text style={s.forgotTitle}>Check your inbox</Text>
                <Text style={s.forgotBody}>We sent a reset link to <Text style={{ color: WHITE, fontWeight: '700' }}>{resetEmail}</Text>.{'\n'}Check your spam folder if you don't see it.</Text>
                <TouchableOpacity style={[s.submitBtn, { marginTop: 28, width: '100%' }]} onPress={() => switchMode('login')} activeOpacity={0.8}>
                  <Text style={s.submitText}>Back to Sign In</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <Text style={s.forgotTitle}>Reset your password</Text>
                <Text style={s.forgotBody}>Enter your email and we'll send you a reset link.</Text>
                <TextInput style={s.input} placeholder="Email" placeholderTextColor={MUTED} value={resetEmail} onChangeText={setResetEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
                {error ? <Text style={s.error}>{error}</Text> : null}
                <TouchableOpacity style={s.submitBtn} onPress={handleForgotPassword} disabled={loading} activeOpacity={0.8}>
                  {loading ? <ActivityIndicator color={WHITE} /> : <Text style={s.submitText}>Send Reset Link →</Text>}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => switchMode('login')} style={{ marginTop: 20, alignItems: 'center' }}>
                  <Text style={{ color: MUTED, fontSize: 13 }}>← Back to Sign In</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: NAVY }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
          <BridgeLogo />
          <Text style={s.tagline}>Bridging the gap between doubt and clarity.</Text>
          <View style={s.toggle}>
            <TouchableOpacity style={[s.tBtn, mode === 'login' && s.tBtnOn]} onPress={() => switchMode('login')} activeOpacity={0.8}>
              <Text style={[s.tBtnText, mode === 'login' && s.tBtnTextOn]}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.tBtn, mode === 'signup' && s.tBtnOn]} onPress={() => switchMode('signup')} activeOpacity={0.8}>
              <Text style={[s.tBtnText, mode === 'signup' && s.tBtnTextOn]}>Create Account</Text>
            </TouchableOpacity>
          </View>
          {mode === 'signup' && (
            <View style={s.typeRow}>
              {ACCOUNT_TYPES.map(t => (
                <TouchableOpacity key={t} style={[s.typeBtn, accountType === t && s.typeBtnOn]} onPress={() => setAccountType(t)} activeOpacity={0.8}>
                  <Text style={[s.typeBtnText, accountType === t && s.typeBtnTextOn]}>{t === 'Homeowner' ? '🏠 Homeowner' : '🔨 Contractor'}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {isContractor && (
            <View style={s.contractorBanner}>
              <Text style={s.contractorBannerTitle}>Contractor Account</Text>
              <Text style={s.contractorBannerBody}>Create your account below to access the Bridge contractor dashboard. To unlock lead responses, complete your background check and subscription at bridgeverified.com after signing up.</Text>
            </View>
          )}
          {mode === 'signup' && <TextInput style={s.input} placeholder="Full Name" placeholderTextColor={MUTED} value={form.name} onChangeText={v => update('name', v)} />}
          <TextInput style={s.input} placeholder="Email" placeholderTextColor={MUTED} value={form.email} onChangeText={v => update('email', v)} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
          <TextInput style={s.input} placeholder="Password" placeholderTextColor={MUTED} value={form.password} onChangeText={v => update('password', v)} secureTextEntry autoComplete="current-password" textContentType="password" />
          {mode === 'login' && (
            <TouchableOpacity onPress={() => switchMode('forgot')} style={{ alignSelf: 'flex-end', marginTop: -4, marginBottom: 12 }}>
              <Text style={{ color: AMBER2, fontSize: 13, fontWeight: '600' }}>Forgot password?</Text>
            </TouchableOpacity>
          )}
          {mode === 'signup' && accountType === 'Homeowner' && (
            <>
              <TextInput style={s.input} placeholder="Phone" placeholderTextColor={MUTED} value={form.phone} onChangeText={v => update('phone', v)} keyboardType="phone-pad" />
              <TextInput style={s.input} placeholder="Property Address" placeholderTextColor={MUTED} value={form.address} onChangeText={v => update('address', v)} autoComplete="street-address" textContentType="streetAddressLine1" />
              <TextInput style={s.input} placeholder="ZIP Code" placeholderTextColor={MUTED} value={form.zip} onChangeText={v => update('zip', v)} keyboardType="numeric" />
            </>
          )}
          {isContractor && (
            <>
              <TextInput style={s.input} placeholder="Company Name" placeholderTextColor={MUTED} value={form.company} onChangeText={v => update('company', v)} />
              <TextInput style={s.input} placeholder="Phone" placeholderTextColor={MUTED} value={form.phone} onChangeText={v => update('phone', v)} keyboardType="phone-pad" />
              <TextInput style={s.input} placeholder="Service Area (e.g. San Antonio, TX)" placeholderTextColor={MUTED} value={form.serviceArea} onChangeText={v => update('serviceArea', v)} />
            </>
          )}
          {error ? <Text style={s.error}>{error}</Text> : null}
          {isContractor && <Text style={s.tos}>By creating an account you agree to Bridge's Terms of Service, including the requirement that all leads originating from Bridge be processed through the platform. View terms at bridgeverified.com/terms</Text>}
          <TouchableOpacity style={s.submitBtn} onPress={handleSubmit} disabled={loading} activeOpacity={0.8}>
            {loading ? <ActivityIndicator color={WHITE} /> : <Text style={s.submitText}>{mode === 'login' ? 'Sign In →' : 'Create Account →'}</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  wrap:                  { flexGrow: 1, padding: 28, justifyContent: 'center' },
  tagline:               { fontSize: 13, color: MUTED, textAlign: 'center', marginBottom: 32 },
  toggle:                { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 4, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  tBtn:                  { flex: 1, padding: 10, borderRadius: 9, alignItems: 'center' },
  tBtnOn:                { backgroundColor: AMBER },
  tBtnText:              { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.45)' },
  tBtnTextOn:            { color: WHITE },
  typeRow:               { flexDirection: 'row', gap: 10, marginBottom: 16 },
  typeBtn:               { flex: 1, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: 12, alignItems: 'center' },
  typeBtnOn:             { borderColor: AMBER, backgroundColor: 'rgba(224,123,42,0.1)' },
  typeBtnText:           { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.45)' },
  typeBtnTextOn:         { color: AMBER2 },
  contractorBanner:      { backgroundColor: 'rgba(16,185,129,0.08)', borderWidth: 1, borderColor: 'rgba(16,185,129,0.25)', borderRadius: 12, padding: 14, marginBottom: 16 },
  contractorBannerTitle: { fontSize: 13, fontWeight: '700', color: GREEN, marginBottom: 6 },
  contractorBannerBody:  { fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 18 },
  input:                 { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 14, fontSize: 14, color: WHITE, marginBottom: 12 },
  error:                 { fontSize: 13, color: '#FCA5A5', marginBottom: 12, textAlign: 'center' },
  submitBtn:             { backgroundColor: AMBER, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 4 },
  submitText:            { color: WHITE, fontWeight: '800', fontSize: 15 },
  tos:                   { fontSize: 11, color: 'rgba(255,255,255,0.35)', textAlign: 'center', lineHeight: 16, marginBottom: 12 },
  forgotTitle:           { fontSize: 22, fontWeight: '700', color: WHITE, textAlign: 'center', marginBottom: 10 },
  forgotBody:            { fontSize: 14, color: 'rgba(255,255,255,0.5)', textAlign: 'center', lineHeight: 22, marginBottom: 24 },
})
