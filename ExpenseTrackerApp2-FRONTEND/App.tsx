import React, {useEffect, useRef, useState} from 'react';
import {View, Dimensions} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import {NavigationContainer} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {AppProvider, useApp} from './src/context/AppContext';

import SplashScreen         from './src/screens/SplashScreen';
import SignUpScreen         from './src/screens/SignUpScreen';
import SignInScreen         from './src/screens/SignInScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import OnboardingScreen     from './src/screens/OnboardingScreen';
import MainTabs             from './src/screens/MainTabs';
import GoalsScreen          from './src/screens/GoalsScreen';
import LoadingScreen        from './src/screens/LoadingScreen';

const Stack = createStackNavigator();

// 'screen' (not 'window') deliberately — 'window' can exclude system UI
// space (status bar / gesture nav area) depending on device and config,
// which is exactly what left a sliver of the previous/next screen peeking
// through at one edge. This overlay needs genuine edge-to-edge coverage,
// unlike normal screen content, which is supposed to respect safe-area
// insets — 'screen' gives the true physical screen size regardless of
// what's reserved for system UI.
const {width: SCREEN_W, height: SCREEN_H} = Dimensions.get('screen');

// How long the flip-card overlay shows on every navigation change, and how
// fast the card cycles during that window. These are equal on purpose — the
// card completes exactly one full, clean rotation before the overlay hides,
// rather than being cut off mid-flip at a random point.
const TRANSITION_OVERLAY_MS = 900;

// Reads auth state AFTER AppProvider has mounted, so it can decide the
// initial route once — before that decision is made, we show a loading
// screen instead of always defaulting to Splash.
function RootNavigator() {
  const {state} = useApp();

  // Shows the flip-card overlay only when the TOP-LEVEL screen actually
  // changes — Splash/SignUp/SignIn/ForgotPassword/Onboarding/Main — not on
  // every state change tree-wide. Switching tabs inside Main updates nested
  // state that onStateChange still fires for, but the top-level route name
  // stays "Main" throughout, so comparing just that name is what excludes
  // tab switches without needing to touch MainTabs.js at all.
  const [showTransitionLoader, setShowTransitionLoader] = useState(false);
  const hideTimerRef = useRef(null);
  const lastTopRouteRef = useRef(null);

  const handleStateChange = (navState) => {
    if (!navState) return;
    const topRoute = navState.routes[navState.index]?.name;
    if (topRoute === lastTopRouteRef.current) return; // tab switch inside Main, or no real change
    lastTopRouteRef.current = topRoute;

    setShowTransitionLoader(true);
    clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setShowTransitionLoader(false);
    }, TRANSITION_OVERLAY_MS);
  };

  useEffect(() => () => clearTimeout(hideTimerRef.current), []);

  // Still checking AsyncStorage for a token / verifying it against the server
  if (state.isLoading) {
    return <LoadingScreen />;
  }

  // Stack.Navigator only reads initialRouteName on first mount, and this
  // component only mounts once isLoading is false — so by the time this
  // renders, state.user already reflects whether a valid session was restored.
  return (
    <View style={{flex: 1}}>
      <NavigationContainer onStateChange={handleStateChange}>
        <StatusBar style="light" translucent backgroundColor="transparent" />
        <Stack.Navigator
          initialRouteName={state.user ? 'Main' : 'Splash'}
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            cardStyle: {backgroundColor: 'transparent'},
          }}>
          <Stack.Screen name="Splash"          component={SplashScreen} />
          <Stack.Screen name="SignUp"          component={SignUpScreen} />
          <Stack.Screen name="SignIn"          component={SignInScreen} />
          <Stack.Screen name="ForgotPassword"  component={ForgotPasswordScreen} />
          <Stack.Screen name="Onboarding"      component={OnboardingScreen} />
          <Stack.Screen name="Main"            component={MainTabs} />
        </Stack.Navigator>
      </NavigationContainer>

      {/* Explicit pixel width/height (not top/left/right/bottom:0) — the
          previous two attempts at this (a wrapping View with
          absoluteFillObject, then passing absoluteFillObject as
          LoadingScreen's own style) each only got partway to full-screen
          coverage, which points at some layout-resolution quirk in how
          flex:1 was resolving against a relatively-positioned parent in
          this specific nested/conditional spot. Hardcoded pixel dimensions
          sidestep that ambiguity entirely instead of depending on it
          resolving correctly. */}
      {showTransitionLoader && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: SCREEN_W,
            height: SCREEN_H,
            elevation: 999,
            zIndex: 999,
          }}>
          <LoadingScreen cycleDuration={TRANSITION_OVERLAY_MS} style={{flex: 1}} loop={false} />
        </View>
      )}
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <SafeAreaProvider>
        <AppProvider>
          <RootNavigator />
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}