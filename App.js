import { useEffect, useState } from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ActivityIndicator, View } from 'react-native'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db, registrationSettled } from './src/services/firebase'
import { Ionicons } from '@expo/vector-icons'
import * as Font from 'expo-font'
import HomeScreen from './src/screens/HomeScreen'
import SearchScreen from './src/screens/SearchScreen'
import AlertsScreen from './src/screens/AlertsScreen'
import ProfileScreen from './src/screens/ProfileScreen'
import ContractorDashboardScreen from './src/screens/ContractorDashboardScreen'
import ContractorJobsScreen from './src/screens/ContractorJobsScreen'
import ContractorPayoutsScreen from './src/screens/ContractorPayoutsScreen'
import ContractorProfileScreen from './src/screens/ContractorProfileScreen'
import NotificationSettingsScreen from './src/screens/NotificationSettingsScreen'
import LoginScreen from './src/screens/auth/LoginScreen'
import OfflineBanner from './src/components/OfflineBanner'
import { setupNotificationListeners } from './src/utils/notifications'

const Tab   = createBottomTabNavigator()
const Stack = createNativeStackNavigator()
const AMBER = '#E07B2A'
const MUTED = '#7B8FA6'

const tabBarStyle = {
  backgroundColor: '#0A1628',
  borderTopColor: 'rgba(255,255,255,0.07)',
}

function ContractorTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarStyle, tabBarActiveTintColor: AMBER, tabBarInactiveTintColor: MUTED }}>
      <Tab.Screen name="Leads"   component={ContractorDashboardScreen} options={{ tabBarIcon: ({ color, size }) => <Ionicons name="list" size={size} color={color} /> }} />
      <Tab.Screen name="Jobs"    component={ContractorJobsScreen}      options={{ tabBarIcon: ({ color, size }) => <Ionicons name="hammer" size={size} color={color} /> }} />
      <Tab.Screen name="Payouts" component={ContractorPayoutsScreen}   options={{ tabBarIcon: ({ color, size }) => <Ionicons name="cash" size={size} color={color} /> }} />
      <Tab.Screen name="Profile" component={ContractorProfileScreen}   options={{ tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} /> }} />
    </Tab.Navigator>
  )
}

function HomeownerTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarStyle, tabBarActiveTintColor: AMBER, tabBarInactiveTintColor: MUTED }}>
      <Tab.Screen name="Home"    component={HomeScreen}    options={{ tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} /> }} />
      <Tab.Screen name="Search"  component={SearchScreen}  options={{ tabBarIcon: ({ color, size }) => <Ionicons name="search" size={size} color={color} /> }} />
      <Tab.Screen name="Alerts"  component={AlertsScreen}  options={{ tabBarIcon: ({ color, size }) => <Ionicons name="thunderstorm" size={size} color={color} /> }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} /> }} />
    </Tab.Navigator>
  )
}

export default function App() {
  const [user,        setUser]        = useState(undefined)
  const [userType,    setUserType]    = useState(null)
  const [navRef,      setNavRef]      = useState(null)
  const [fontsLoaded, setFontsLoaded] = useState(false)

  useEffect(() => {
    Font.loadAsync(Ionicons.font).then(() => setFontsLoaded(true))
  }, [])

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async u => {
      if (u) {
        await registrationSettled()
        if (!auth.currentUser) return // sign-up failed and was undone
        setUser(u)
        const contractorSnap = await getDoc(doc(db, 'contractors', u.uid))
        setUserType(contractorSnap.exists() ? 'contractor' : 'homeowner')
      } else {
        setUser(null)
        setUserType(null)
      }
    })
    return unsub
  }, [])

  useEffect(() => {
    const cleanup = setupNotificationListeners((screen) => {
      if (navRef) navRef.navigate(screen)
    })
    return cleanup
  }, [navRef])

  if (!fontsLoaded || user === undefined || (user && !userType)) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0F1F35', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={AMBER} size="large" />
      </View>
    )
  }

  if (!user) {
    return (
      <SafeAreaProvider>
        <LoginScreen />
      </SafeAreaProvider>
    )
  }

  return (
    <SafeAreaProvider>
      <OfflineBanner />
      <NavigationContainer ref={ref => setNavRef(ref)}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen
            name="Tabs"
            component={userType === 'contractor' ? ContractorTabs : HomeownerTabs}
          />
          <Stack.Screen
            name="NotificationSettings"
            component={NotificationSettingsScreen}
            options={{ presentation: 'modal' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  )
}
