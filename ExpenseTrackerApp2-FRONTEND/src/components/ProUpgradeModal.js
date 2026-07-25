import React, {useState} from 'react';
import {View, Text, TouchableOpacity, StyleSheet, Modal, ActivityIndicator} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import {useApp} from '../context/AppContext';

const FEATURES = [
  {icon: '📤', text: 'Export reports as CSV & PDF'},
  {icon: '🤖', text: 'AI-powered spending insights'},
  {icon: '🔔', text: 'Advanced budget alerts & automation'},
  {icon: '🎯', text: 'Unlimited categories & custom goals'},
  {icon: '☁️', text: 'Multi-device sync & cloud backup'},
];

// Real Stripe Checkout, opened in an in-app browser rather than the native
// Stripe SDK — @stripe/stripe-react-native needs a custom dev build and
// won't run in Expo Go, the same constraint as Google/Apple sign-in earlier.
// Flow: create a Checkout Session -> open its URL -> when the browser closes,
// re-check /api/payments/status (the webhook usually beats the browser
// closing, but a couple of short retries cover the rare case it hasn't yet).
export default function ProUpgradeModal({visible, onClose, isDark, onUpgraded}) {
  const {state, actions} = useApp();
  const [yearly, setYearly] = useState(true);
  const [step, setStep] = useState('plans'); // 'plans' | 'opening' | 'confirming' | 'success' | 'declined' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  const MBG  = isDark ? '#0F0F18' : '#FFFFFF';
  const MTXT = isDark ? '#F1F5F9' : '#1A1412';
  const MMUT = isDark ? '#64748B' : '#7A6055';
  const HND  = isDark ? 'rgba(255,255,255,0.20)' : 'rgba(0,0,0,0.14)';
  const CBD  = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)';
  const accent = isDark ? '#A3E635' : '#6D28D9';

  // Prices are defined in PKR (the app's base currency, same convention used
  // in ProfileScreen's "1 PKR = X CODE" currency list) and converted through
  // the user's selected currency, defaulting to PKR when none is set yet.
  const sym  = state.currency?.symbol ?? 'Rs';
  const rate = state.currency?.rate   ?? 1;
  const MONTHLY_PKR = 199;
  const YEARLY_PKR  = 1499;
  const fmtPrice = (pkr) =>
    `${sym} ${Math.round(pkr * rate).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

  const reset = () => { setStep('plans'); setErrorMsg(''); };
  const close = () => { reset(); onClose(); };

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  const startCheckout = async () => {
    setStep('opening');
    setErrorMsg('');
    try {
      const tier = yearly ? 'yearly' : 'monthly';

      // Deep link back into the app the moment Stripe Checkout finishes,
      // instead of leaving the user stranded on Stripe's generic success
      // page (which on a dev/staging Checkout Session often resolves to a
      // bare localhost URL with nothing telling the user to go back).
      // The backend's Checkout Session needs `success_url` (and ideally
      // `cancel_url`) set to this exact redirect URI so Stripe hands control
      // back to the app — that's a server-side change in createCheckoutSession,
      // not something this screen can do alone.
      const redirectUrl = Linking.createURL('payment-complete');
      const {url} = await actions.createCheckoutSession(tier, redirectUrl);

      const result = await WebBrowser.openAuthSessionAsync(url, redirectUrl);

      // openAuthSessionAsync only checks that the browser redirected back to
      // redirectUrl's *base* — both success_url and cancel_url share that
      // base (just a different ?status= query param), so result.type is
      // 'success' for a real payment AND for a canceled/backed-out one.
      // Read the actual URL to tell them apart instead of trusting type alone.
      if (result.type !== 'success') {
        setStep('declined');
        return;
      }
      const canceled = result.url?.includes('status=cancel');
      if (canceled) {
        setStep('declined');
        return;
      }

      // We know this was a genuine completion attempt, not a cancel — but the
      // webhook (source of truth for isPro) may not have landed yet, so give
      // it a few short retries before concluding the payment didn't go through.
      setStep('confirming');
      let status = await actions.refreshProStatus();
      for (let i = 0; i < 3 && !status.isPro; i++) {
        await sleep(1200);
        status = await actions.refreshProStatus();
      }

      if (status.isPro) {
        setStep('success');
        setTimeout(() => { onUpgraded?.(); close(); }, 1400);
      } else {
        setStep('declined'); // webhook never confirmed it — payment didn't complete
      }
    } catch (err) {
      setErrorMsg(err.message || 'Something went wrong starting checkout.');
      setStep('error');
    }
  };

  const busy = step === 'opening' || step === 'confirming';

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={busy ? undefined : close}>
      <TouchableOpacity style={ov.overlay} activeOpacity={1} onPress={busy ? undefined : close}>
        <TouchableOpacity activeOpacity={1} onPress={() => {}}
          style={[ov.sheet, {backgroundColor: MBG, borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)', maxHeight: '94%'}]}>
          <View style={[ov.handle, {backgroundColor: HND}]}/>

          {step === 'plans' && (
            <View style={{alignItems: 'center', paddingHorizontal: 24, paddingBottom: 6}}>
              <Text style={{fontSize: 48, marginBottom: 8}}>👑</Text>
              <Text style={{fontSize: 22, fontWeight: '800', color: MTXT, marginBottom: 6}}>SpendWise Pro</Text>
              <Text style={{fontSize: 13, color: MMUT, textAlign: 'center', lineHeight: 19, marginBottom: 18}}>
                Unlock powerful features to take full control of your finances
              </Text>

              <View style={{width: '100%', marginBottom: 20}}>
                {FEATURES.map((f, i) => (
                  <View key={i} style={{flexDirection: 'row', alignItems: 'center', marginBottom: 11}}>
                    <View style={{width: 30, height: 30, borderRadius: 9, backgroundColor: isDark ? 'rgba(163,230,53,0.10)' : 'rgba(109,40,217,0.08)', alignItems: 'center', justifyContent: 'center', marginRight: 12, borderWidth: 1, borderColor: isDark ? 'rgba(163,230,53,0.20)' : 'rgba(109,40,217,0.14)'}}>
                      <Text style={{fontSize: 15}}>{f.icon}</Text>
                    </View>
                    <Text style={{fontSize: 13, color: MTXT, fontWeight: '600', flex: 1}}>{f.text}</Text>
                  </View>
                ))}
              </View>

              <View style={{flexDirection: 'row', width: '100%', gap: 10, marginBottom: 16}}>
                <TouchableOpacity
                  style={{flex: 1, borderRadius: 14, borderWidth: 2, padding: 14, alignItems: 'center',
                    backgroundColor: !yearly ? (isDark ? 'rgba(163,230,53,0.10)' : 'rgba(109,40,217,0.08)') : 'transparent',
                    borderColor: !yearly ? accent : CBD}}
                  onPress={() => setYearly(false)}>
                  <Text style={{fontSize: 10, fontWeight: '700', color: !yearly ? accent : MMUT, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4}}>Monthly</Text>
                  <Text style={{fontSize: 20, fontWeight: '800', color: MTXT}}>{fmtPrice(MONTHLY_PKR)}</Text>
                  <Text style={{fontSize: 11, color: MMUT}}>/ month</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{flex: 1, borderRadius: 14, borderWidth: 2, padding: 14, alignItems: 'center',
                    backgroundColor: yearly ? (isDark ? 'rgba(163,230,53,0.10)' : 'rgba(109,40,217,0.08)') : 'transparent',
                    borderColor: yearly ? accent : CBD}}
                  onPress={() => setYearly(true)}>
                  <Text style={{fontSize: 10, fontWeight: '700', color: yearly ? accent : MMUT, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4}}>Yearly</Text>
                  <Text style={{fontSize: 20, fontWeight: '800', color: MTXT}}>{fmtPrice(YEARLY_PKR)}</Text>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 5}}>
                    <Text style={{fontSize: 11, color: MMUT}}>/ year</Text>
                    <View style={{backgroundColor: isDark ? 'rgba(163,230,53,0.20)' : 'rgba(109,40,217,0.12)', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1}}>
                      <Text style={{fontSize: 10, fontWeight: '800', color: accent}}>Save 37%</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={{width: '100%', borderRadius: 14, overflow: 'hidden', marginBottom: 12}} onPress={startCheckout}>
                <LinearGradient colors={isDark ? ['#4F46E5', '#7C3AED', '#9B35C5'] : ['#E890C8', '#D468A8', '#C060C0']}
                  start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{height: 54, alignItems: 'center', justifyContent: 'center'}}>
                  <Text style={{fontSize: 16, fontWeight: '800', color: '#FFF'}}>Upgrade to Pro</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity style={{height: 40, alignItems: 'center', justifyContent: 'center'}} onPress={close}>
                <Text style={{fontSize: 13, fontWeight: '600', color: MMUT}}>Maybe later</Text>
              </TouchableOpacity>
            </View>
          )}

          {(step === 'opening' || step === 'confirming') && (
            <View style={{alignItems: 'center', paddingHorizontal: 24, paddingVertical: 40}}>
              <ActivityIndicator size="large" color={accent} style={{marginBottom: 16}}/>
              <Text style={{fontSize: 15, fontWeight: '700', color: MTXT, marginBottom: 6}}>
                {step === 'opening' ? 'Opening secure checkout…' : 'Confirming your payment…'}
              </Text>
              <Text style={{fontSize: 12, color: MMUT, textAlign: 'center'}}>
                {step === 'opening'
                  ? "You'll be taken to Stripe's secure checkout page."
                  : "This only takes a moment."}
              </Text>
            </View>
          )}

          {step === 'success' && (
            <View style={{alignItems: 'center', paddingHorizontal: 24, paddingVertical: 36}}>
              <View style={{width: 74, height: 74, borderRadius: 37, borderWidth: 2, borderColor: '#A3E635', backgroundColor: 'rgba(163,230,53,0.10)', alignItems: 'center', justifyContent: 'center', marginBottom: 16}}>
                <Text style={{fontSize: 34}}>🎉</Text>
              </View>
              <Text style={{fontSize: 19, fontWeight: '800', color: '#A3E635', marginBottom: 6}}>You're Pro!</Text>
              <Text style={{fontSize: 13, color: MMUT, textAlign: 'center'}}>All Pro features are unlocked now.</Text>
            </View>
          )}

          {step === 'declined' && (
            <View style={{alignItems: 'center', paddingHorizontal: 24, paddingVertical: 32}}>
              <View style={{width: 74, height: 74, borderRadius: 37, borderWidth: 2, borderColor: '#EF4444', backgroundColor: 'rgba(239,68,68,0.10)', alignItems: 'center', justifyContent: 'center', marginBottom: 16}}>
                <Text style={{fontSize: 34}}>✕</Text>
              </View>
              <Text style={{fontSize: 18, fontWeight: '800', color: '#EF4444', marginBottom: 6, textAlign: 'center'}}>Payment Unsuccessful</Text>
              <Text style={{fontSize: 13, color: MMUT, textAlign: 'center', lineHeight: 19, marginBottom: 22}}>
                We weren't able to turn you Pro — your card may have been declined, there wasn't enough balance, or checkout was canceled. No charge was made.
              </Text>
              <TouchableOpacity style={{width: '100%', borderRadius: 14, overflow: 'hidden', marginBottom: 10}} onPress={reset}>
                <LinearGradient colors={isDark ? ['#4F46E5', '#7C3AED', '#9B35C5'] : ['#E890C8', '#D468A8', '#C060C0']}
                  start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{height: 50, alignItems: 'center', justifyContent: 'center'}}>
                  <Text style={{fontSize: 15, fontWeight: '800', color: '#FFF'}}>Try Again</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity style={{height: 38, alignItems: 'center', justifyContent: 'center'}} onPress={close}>
                <Text style={{fontSize: 13, fontWeight: '600', color: MMUT}}>Maybe later</Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 'error' && (
            <View style={{alignItems: 'center', paddingHorizontal: 24, paddingVertical: 32}}>
              <Text style={{fontSize: 32, marginBottom: 12}}>⚠️</Text>
              <Text style={{fontSize: 16, fontWeight: '700', color: MTXT, marginBottom: 8}}>Couldn't start checkout</Text>
              <Text style={{fontSize: 12, color: MMUT, textAlign: 'center', marginBottom: 20}}>{errorMsg}</Text>
              <TouchableOpacity style={{paddingVertical: 12, paddingHorizontal: 28, borderRadius: 14, borderWidth: 1, borderColor: CBD, marginBottom: 8}} onPress={reset}>
                <Text style={{fontSize: 14, fontWeight: '700', color: MTXT}}>Try Again</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{height: 36, alignItems: 'center', justifyContent: 'center'}} onPress={close}>
                <Text style={{fontSize: 13, fontWeight: '600', color: MMUT}}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const ov = StyleSheet.create({
  overlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end'},
  sheet:   {borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, paddingTop: 10},
  handle:  {width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 18},
});