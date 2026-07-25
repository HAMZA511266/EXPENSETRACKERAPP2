import React, {useState, useRef, useEffect} from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Animated, Modal, Dimensions, KeyboardAvoidingView, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {Path, Circle} from 'react-native-svg';

const {height: SCREEN_H} = Dimensions.get('window');
// Shrunk further per request — compact picker, not a screen-dominating sheet.
const SHEET_H = SCREEN_H * 0.38;

// ─── Fake accounts — both providers are UI-only mocks now ─────────────────────
// No real OAuth, no Firebase, no backend token verification at all. Tapping
// either button shows this picker, fakes a short verification delay, then
// hands back fake account info — the calling screen turns that into a real
// MongoDB user via the normal register/login actions with a placeholder
// password, exactly like the very first version of this whole flow.
// Same two accounts are used for both Google and Apple per request.
const MOCK_ACCOUNTS = {
  google: [
    {name: 'RAFAY KUNDI', email: 'hamzafazalkundi@gmail.com'},
    {name: 'ANAS KHAN',         email: 'anaskhan@gmail.com'},
  ],
  apple: [
    {name: 'RAFAY KUNDI', email: 'hamzafazalkundi@gmail.com'},
    {name: 'ANAS KHAN',         email: 'anaskhan@gmail.com'},
  ],
};

// ─── Google SVG ───────────────────────────────────────────────────────────────
export const GoogleLogo = ({size=20}) => (
  <Svg width={size} height={size} viewBox="0 0 48 48">
    <Path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34.5 6.5 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c10.9 0 20-8.9 20-20 0-1.3-.1-2.7-.4-3.9z"/>
    <Path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.8 19 13 24 13c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34.5 6.5 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
    <Path fill="#4CAF50" d="M24 44c5.2 0 9.9-1.9 13.5-5.1l-6.2-5.2C29.5 35.5 26.9 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 40 16.3 44 24 44z"/>
    <Path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.4 4.2-4.3 5.5l6.2 5.2C40.8 35.7 44 30.3 44 24c0-1.3-.1-2.7-.4-3.9z"/>
  </Svg>
);

// ─── Apple SVG ───────────────────────────────────────────────────────────────
export const AppleLogo = ({color='#FFFFFF', size=20}) => (
  <Svg width={size} height={size * 1.2} viewBox="0 0 814 1000">
    <Path fill={color} d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-37.5-155.5-127.4C46.3 790.3 0 694.1 0 601.4c0-151.2 98.8-230.9 195.7-230.9 61 0 111.5 40.2 149.7 40.2 36.3 0 93.7-42.5 162.3-42.5.9 0 1.8 0 2.7.1zM441.4 113.5C463.8 87.5 480.2 51.1 480.2 14.7c0-5.6-.4-11.2-1.2-16.7-36.1 1.3-79 24.1-104.4 52.1C354.6 75.7 336 112.5 336 149.5c0 6.1.8 12.3 1.2 14.3 2.3.4 6.1.6 9.9.6 32.4 0 72.9-21.8 94.3-50.9z"/>
  </Svg>
);

// ─── Check icon ───────────────────────────────────────────────────────────────
const CheckIcon = ({color='#A3E635', size=28}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 13l4 4L19 7" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

// ─── Eye / Eye-off (password visibility) — matches ForgotPasswordScreen's icons
const EyeIcon = ({color='#FFFFFF', size=18}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={2}/>
  </Svg>
);
const EyeOffIcon = ({color='#FFFFFF', size=18}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"
      stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
    <Path d="M1 1L23 23" stroke={color} strokeWidth={2} strokeLinecap="round"/>
  </Svg>
);

// ─── Avatar initial circle for the picker ─────────────────────────────────────
const AvatarCircle = ({name, color}) => (
  <View style={[ac.circle, {backgroundColor: color}]}>
    <Text style={ac.txt}>{name.charAt(0).toUpperCase()}</Text>
  </View>
);
const ac = StyleSheet.create({
  circle: {width:34, height:34, borderRadius:17, alignItems:'center', justifyContent:'center'},
  txt:    {color:'#FFF', fontSize:13, fontWeight:'700'},
});

// ─────────────────────────────────────────────────────────────────────────────
// Fully UI-only mock for BOTH providers — no Firebase, no real OAuth, no
// backend token verification. onSuccess(provider, account) hands back fake
// account info (optionally including a real `password` when "Add as new
// user" was used); the caller turns that into a real MongoDB/JWT session.
export default function SocialAuthSheet({visible, provider, mode='signin', isDark=true, onClose, onSuccess}) {
  const slideY    = useRef(new Animated.Value(SHEET_H)).current;
  const bgOpacity = useRef(new Animated.Value(0)).current;
  const [step, setStep] = useState('pick'); // 'pick' | 'newuser' | 'verifying' | 'success'

  // ── "Add as new user" form state ───────────────────────────────────────────
  const [newEmail,    setNewEmail]    = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPass,    setShowPass]    = useState(false);
  const [newUserErr,  setNewUserErr]  = useState('');

  const isGoogle       = provider === 'google';
  const isSignup       = mode === 'signup';
  const providerName   = isGoogle ? 'Google' : 'Apple';
  const providerLogoBg = isGoogle ? '#FFFFFF' : (isDark ? '#1C1C1E' : '#F1F5F9');
  const providerLogoBd = isGoogle ? '#E0E0E0' : (isDark ? '#3A3A3C' : '#CBD5E1');

  // ── Theme tokens ──────────────────────────────────────────────────────────
  const sheetBg       = isDark ? '#0F0F18'               : '#FFFFFF';
  const sheetBorder   = isDark ? 'rgba(255,255,255,0.09)': 'rgba(0,0,0,0.08)';
  const handleColor   = isDark ? 'rgba(255,255,255,0.20)': 'rgba(0,0,0,0.15)';
  const stateTitleCol = isDark ? '#F1F5F9'               : '#0F172A';
  const stateSubCol   = isDark ? 'rgba(255,255,255,0.38)': '#64748B';
  const cancelColor   = isDark ? 'rgba(255,255,255,0.30)': '#94A3B8';
  const successRingBd = '#A3E635';
  const successRingBg = 'rgba(163,230,53,0.08)';
  const pickItemBg    = isDark ? 'rgba(255,255,255,0.05)': 'rgba(0,0,0,0.03)';
  const pickItemBd    = isDark ? 'rgba(255,255,255,0.10)': 'rgba(0,0,0,0.08)';
  const inputBg       = isDark ? 'rgba(255,255,255,0.06)': 'rgba(0,0,0,0.04)';
  const inputBd       = isDark ? 'rgba(255,255,255,0.14)': 'rgba(0,0,0,0.12)';
  // Same app-wide gradient used by every other primary CTA (Sign In, Create
  // Account, Reset Password, etc.) — not a one-off flat color anymore.
  const ctaColors = isDark
    ? ['#4F46E5', '#7C3AED', '#9B35C5']
    : ['#E890C8', '#D468A8', '#C060C0'];

  const doClose = () => {
    Animated.parallel([
      Animated.timing(slideY,    {toValue:SHEET_H, duration:260, useNativeDriver:true}),
      Animated.timing(bgOpacity, {toValue:0,       duration:200, useNativeDriver:true}),
    ]).start(() => onClose());
  };

  const pickAccount = (account) => {
    setStep('verifying');
    setTimeout(() => {
      setStep('success');
      setTimeout(() => onSuccess(provider, account), 900);
    }, 950);
  };

  // Validates the "Add as new user" form, then runs through the same
  // verifying → success → onSuccess mechanism as picking a mock account,
  // but hands back a real, user-entered email + password instead.
  const submitNewUser = () => {
    const email = newEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNewUserErr('Enter a valid email'); return;
    }
    if (!newPassword || newPassword.length < 6) {
      setNewUserErr('Password must be at least 6 characters'); return;
    }
    setNewUserErr('');
    const derivedName = email.split('@')[0]
      .replace(/[._]+/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
    pickAccount({name: derivedName, email: email.toLowerCase(), password: newPassword});
  };

  // ── Animate in/out ────────────────────────────────────────────────────────
  useEffect(() => {
    if (visible) {
      setStep('pick');
      setNewEmail(''); setNewPassword(''); setShowPass(false); setNewUserErr('');
      Animated.parallel([
        Animated.spring(slideY,    {toValue:0,       friction:9, tension:70, useNativeDriver:true}),
        Animated.timing(bgOpacity, {toValue:1,       duration:280, useNativeDriver:true}),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideY,    {toValue:SHEET_H, duration:260, useNativeDriver:true}),
        Animated.timing(bgOpacity, {toValue:0,       duration:200, useNativeDriver:true}),
      ]).start();
    }
  }, [visible]);

  const accounts = MOCK_ACCOUNTS[provider] || [];

  // Picker and "add new user" steps are the same compact height; the
  // verifying/success states need even less room since they're just an
  // icon + two lines of text.
  const sheetHeight = (step === 'pick' || step === 'newuser') ? SHEET_H : SHEET_H * 0.72;

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={doClose}>
      <Animated.View style={[StyleSheet.absoluteFill, {backgroundColor:'rgba(0,0,0,0.60)', opacity:bgOpacity}]}>
        <TouchableOpacity
          style={{flex:1}}
          activeOpacity={1}
          onPress={step === 'verifying' ? undefined : doClose}
        />
      </Animated.View>

      <Animated.View style={[s.sheet, {
        height: sheetHeight,
        backgroundColor: sheetBg,
        borderColor:     sheetBorder,
        transform:       [{translateY: slideY}],
        shadowColor:     isDark ? 'transparent' : '#000',
        shadowOffset:    {width:0, height:-3},
        shadowOpacity:   isDark ? 0 : 0.10,
        shadowRadius:    16,
        elevation:       isDark ? 0 : 10,
      }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS==='ios' ? 'padding' : undefined}
          style={{width:'100%', flex:1, alignItems:'center'}}
        >
          <View style={[s.handle, {backgroundColor: handleColor}]}/>

          {/* ── STEP: pick an account ── */}
          {step === 'pick' && (
            <View style={{width:'100%', flex:1}}>
              <Text style={[s.pickTitle, {color: stateTitleCol}]}>Choose an account</Text>
              <Text style={[s.stateSub, {color: stateSubCol, marginBottom:10, textAlign:'left'}]}>
                to continue to SpendWise
              </Text>
              {accounts.map((acct, i) => (
                <TouchableOpacity
                  key={acct.email}
                  style={[s.pickItem, {backgroundColor: pickItemBg, borderColor: pickItemBd}]}
                  onPress={() => pickAccount(acct)}
                  activeOpacity={0.75}>
                  <AvatarCircle name={acct.name} color={i === 0 ? '#6366F1' : '#EC4899'}/>
                  <View style={{marginLeft:10, flex:1}}>
                    <Text style={[s.pickName, {color: stateTitleCol}]}>{acct.name}</Text>
                    <Text style={[s.pickEmail, {color: stateSubCol}]}>{acct.email}</Text>
                  </View>
                </TouchableOpacity>
              ))}

              <TouchableOpacity
                style={[s.newUserBtn, {borderColor: pickItemBd, backgroundColor: pickItemBg}]}
                onPress={() => setStep('newuser')}
                activeOpacity={0.75}>
                <Text style={[s.newUserTxt, {color: stateTitleCol}]}>+ Add as new user</Text>
              </TouchableOpacity>

              <TouchableOpacity style={s.cancelBtn} onPress={doClose} activeOpacity={0.7}>
                <Text style={[s.cancelTxt, {color: cancelColor}]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── STEP: add as new user (manual email + password) ── */}
          {step === 'newuser' && (
            <View style={{width:'100%', flex:1}}>
              <Text style={[s.pickTitle, {color: stateTitleCol}]}>Add new account</Text>
              <Text style={[s.stateSub, {color: stateSubCol, marginBottom:10, textAlign:'left'}]}>
                Continue to SpendWise with {providerName}
              </Text>

              <TextInput
                style={[s.input, {backgroundColor: inputBg, borderColor: inputBd, color: stateTitleCol}]}
                value={newEmail}
                onChangeText={t => {setNewEmail(t); setNewUserErr('');}}
                placeholder="Email address"
                placeholderTextColor={stateSubCol}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />

              <View style={[s.input, s.inputRow, {backgroundColor: inputBg, borderColor: inputBd, marginTop:8}]}>
                <TextInput
                  style={[s.inputFlex, {color: stateTitleCol}]}
                  value={newPassword}
                  onChangeText={t => {setNewPassword(t); setNewUserErr('');}}
                  placeholder="Password"
                  placeholderTextColor={stateSubCol}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  onPress={() => setShowPass(v => !v)}
                  hitSlop={{top:10,bottom:10,left:10,right:10}}
                  activeOpacity={0.7}>
                  {showPass ? <EyeIcon color={stateSubCol}/> : <EyeOffIcon color={stateSubCol}/>}
                </TouchableOpacity>
              </View>

              {!!newUserErr && <Text style={s.newUserErr}>{newUserErr}</Text>}

              <TouchableOpacity
                style={s.continueTouch}
                onPress={submitNewUser}
                activeOpacity={0.85}>
                <LinearGradient colors={ctaColors} start={{x:0,y:0}} end={{x:1,y:0}} style={s.continueGrad}>
                  <Text style={s.continueTxt}>Continue</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity style={s.cancelBtn} onPress={() => setStep('pick')} activeOpacity={0.7}>
                <Text style={[s.cancelTxt, {color: cancelColor}]}>Back</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── STEP: verifying ── */}
          {step === 'verifying' && (
            <View style={s.stateWrap}>
              <View style={[s.providerIconBox, {backgroundColor: providerLogoBg, borderColor: providerLogoBd, marginBottom: 14}]}>
                {isGoogle
                  ? <GoogleLogo size={22}/>
                  : <AppleLogo color={isDark ? '#FFFFFF' : '#0F172A'} size={17}/>
                }
              </View>
              <Text style={[s.stateTitle, {color: stateTitleCol}]}>
                {isSignup ? `Signing up with ${providerName}` : `Continuing with ${providerName}`}
              </Text>
              <Text style={[s.stateSub, {color: stateSubCol}]}>Verifying your account</Text>
            </View>
          )}

          {/* ── STEP: success ── */}
          {step === 'success' && (
            <View style={s.stateWrap}>
              <View style={[s.successRing, {borderColor: successRingBd, backgroundColor: successRingBg}]}>
                <CheckIcon color="#A3E635" size={26}/>
              </View>
              <Text style={[s.stateTitle, {color:'#A3E635'}]}>
                {isSignup ? 'Account Created!' : 'Verified!'}
              </Text>
              <Text style={[s.stateSub, {color: stateSubCol, marginTop:5}]}>
                {isSignup ? 'Setting up your SpendWise profile...' : 'Signing you in to SpendWise...'}
              </Text>
            </View>
          )}
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>
  );
}

const s = StyleSheet.create({
  sheet:          {position:'absolute',bottom:0,left:0,right:0,
                   borderTopLeftRadius:24,borderTopRightRadius:24,borderWidth:1,
                   paddingHorizontal:20,paddingBottom:14,paddingTop:6,alignItems:'center'},
  handle:         {width:32,height:4,borderRadius:2,marginBottom:10},

  providerIconBox:{width:44,height:44,borderRadius:13,borderWidth:1.5,
                   alignItems:'center',justifyContent:'center'},

  stateWrap:      {flex:1,alignItems:'center',justifyContent:'center',width:'100%'},
  stateTitle:     {fontSize:16,fontWeight:'700',marginBottom:5,letterSpacing:-0.2,textAlign:'center'},
  stateSub:       {fontSize:11.5,textAlign:'center',paddingHorizontal:8},
  successRing:    {width:58,height:58,borderRadius:29,borderWidth:2,
                   alignItems:'center',justifyContent:'center',marginBottom:12},

  pickTitle:      {fontSize:16,fontWeight:'800',marginBottom:2,textAlign:'left'},
  pickItem:       {flexDirection:'row',alignItems:'center',borderRadius:12,borderWidth:1,
                   padding:8,marginBottom:6},
  pickName:       {fontSize:13,fontWeight:'700'},
  pickEmail:      {fontSize:11,marginTop:1},

  newUserBtn:     {borderRadius:12,borderWidth:1,borderStyle:'dashed',
                   height:40,alignItems:'center',justifyContent:'center',marginTop:2,marginBottom:6},
  newUserTxt:     {fontSize:12.5,fontWeight:'700'},

  input:          {height:44,borderRadius:14,borderWidth:1.5,paddingHorizontal:16,fontSize:14},
  inputRow:       {flexDirection:'row',alignItems:'center'},
  inputFlex:      {flex:1,fontSize:14,height:'100%'},

  continueTouch:  {borderRadius:14,overflow:'hidden',marginTop:12},
  continueGrad:   {height:46,alignItems:'center',justifyContent:'center'},
  continueTxt:    {fontSize:14,fontWeight:'700',color:'#FFFFFF'},
  newUserErr:     {fontSize:11,fontWeight:'600',color:'#EF4444',marginTop:5},

  cancelBtn:      {height:30,alignItems:'center',justifyContent:'center',marginTop:4},
  cancelTxt:      {fontSize:13,fontWeight:'600'},
});