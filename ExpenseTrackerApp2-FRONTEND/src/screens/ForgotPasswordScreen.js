import React, {useState, useRef, useEffect} from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Animated, KeyboardAvoidingView, Platform,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {Path, Circle} from 'react-native-svg';
import {useApp} from '../context/AppContext';
import {useTheme} from '../utils/theme';
import {GradientBackground} from '../utils/ThemeComponents';

// ─── Eye / Eye-off icons (password visibility toggle) ─────────────────────────
const EyeIcon = ({color='#FFFFFF', size=19}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
      stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={2}/>
  </Svg>
);

const EyeOffIcon = ({color='#FFFFFF', size=19}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"
      stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
    <Path d="M1 1L23 23" stroke={color} strokeWidth={2} strokeLinecap="round"/>
  </Svg>
);

export default function ForgotPasswordScreen({navigation}) {
  const {state, actions} = useApp();
  const T       = useTheme(state.isDarkMode);
  const isDark  = state.isDarkMode;

  // step: 'form' (enter email) -> 'reset' (enter code + new password) -> 'done'
  const [step,    setStep]    = useState('form');
  const [email,   setEmail]   = useState('');
  const [code,    setCode]    = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState('');
  const [devPreviewUrl, setDevPreviewUrl] = useState(null);
  const [devCode, setDevCode] = useState(null);

  // Password visibility toggles — hidden by default, like any password field
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // ── Entrance animation ────────────────────────────────────────────────────
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(28)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  {toValue:1, duration:500, useNativeDriver:true}),
      Animated.timing(slideAnim, {toValue:0, duration:460, useNativeDriver:true}),
    ]).start();
  }, []);

  // ── Success animation ─────────────────────────────────────────────────────
  const successFade  = useRef(new Animated.Value(0)).current;
  const successSlide = useRef(new Animated.Value(20)).current;
  const showSuccess = () => {
    Animated.parallel([
      Animated.timing(successFade,  {toValue:1, duration:400, useNativeDriver:true}),
      Animated.timing(successSlide, {toValue:0, duration:380, useNativeDriver:true}),
    ]).start();
  };
  useEffect(() => { if (step !== 'form') showSuccess(); }, [step]);

  const validateEmail = () => {
    if (!email.trim())                              { setError('Email address is required'); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))   { setError('Enter a valid email address'); return false; }
    return true;
  };

  // Step 1: request a reset code
  const handleSend = async () => {
    setError('');
    if (!validateEmail()) return;
    setLoading(true);
    try {
      const res = await actions.forgotPassword(email.trim().toLowerCase());
      setDevPreviewUrl(res.devPreviewUrl || null);
      setDevCode(res.devCode || null);
      if (res.devCode) setCode(res.devCode); // dev convenience — auto-fill it
      setStep('reset');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: submit the code + new password
  const validateReset = () => {
    if (!code.trim() || code.trim().length !== 6) { setError('Enter the 6-digit code from your email'); return false; }
    if (!newPass || newPass.length < 8)            { setError('New password must be at least 8 characters'); return false; }
    if (newPass !== confirm)                       { setError('Passwords do not match'); return false; }
    return true;
  };

  const handleReset = async () => {
    setError('');
    if (!validateReset()) return;
    setLoading(true);
    try {
      await actions.resetPassword(email.trim().toLowerCase(), code.trim(), newPass);
      setStep('done');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Theme tokens ──────────────────────────────────────────────────────────
  const headCol     = isDark ? '#F1F5F9'                 : '#FFFFFF';
  const subCol      = isDark ? 'rgba(255,255,255,0.50)'  : 'rgba(255,255,255,0.80)';
  const labelCol    = isDark ? 'rgba(255,255,255,0.48)'  : 'rgba(255,255,255,0.76)';
  const inputBg     = isDark ? 'rgba(255,255,255,0.06)'  : 'rgba(255,255,255,0.22)';
  const inputBd     = isDark ? 'rgba(255,255,255,0.12)'  : 'rgba(255,255,255,0.52)';
  const inputFocBg  = isDark ? 'rgba(99,102,241,0.08)'  : 'rgba(255,255,255,0.34)';
  const inputFocBd  = isDark ? 'rgba(99,102,241,0.70)'  : 'rgba(255,255,255,0.95)';
  const placeholderC= isDark ? 'rgba(255,255,255,0.28)'  : 'rgba(255,255,255,0.52)';
  const inputTxt    = '#FFFFFF';
  const errCol      = isDark ? '#FCA5A5'                 : '#FFD6E4';
  const backLinkCol = isDark ? 'rgba(255,255,255,0.42)'  : 'rgba(255,255,255,0.68)';
  const divCol      = isDark ? 'rgba(255,255,255,0.08)'  : 'rgba(255,255,255,0.25)';
  const emailHlCol  = isDark ? '#818CF8'                 : '#FFFFFF';
  const resendBg    = isDark ? 'rgba(255,255,255,0.05)'  : 'rgba(255,255,255,0.18)';
  const resendBd    = isDark ? 'rgba(255,255,255,0.10)'  : 'rgba(255,255,255,0.45)';
  const ctaColors   = isDark
    ? ['#4F46E5','#7C3AED','#9B35C5']
    : ['#E890C8','#D468A8','#C860C0'];

  const inputStyle = (fieldKey) => [s.inputWrap, {
    backgroundColor: focused === fieldKey ? inputFocBg : inputBg,
    borderColor:     focused === fieldKey ? inputFocBd : inputBd,
  }];

  return (
    <GradientBackground isDarkMode={isDark}>
      <SafeAreaView style={s.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{flex:1}}>

          <Animated.View style={[s.content, {
            opacity:   fadeAnim,
            transform: [{translateY: slideAnim}],
          }]}>

            {/* ── STEP: request code ── */}
            {step === 'form' && (
              <>
                <View style={s.stepRow}>
                  <View style={[s.stepDot, {backgroundColor: isDark ? '#6366F1' : '#FFFFFF'}]}/>
                  <View style={[s.stepLine, {backgroundColor: divCol}]}/>
                  <View style={[s.stepDot, {backgroundColor: divCol}]}/>
                </View>

                <Text style={[s.eyebrow, {color: isDark ? '#818CF8' : 'rgba(255,255,255,0.75)'}]}>
                  ACCOUNT RECOVERY
                </Text>
                <Text style={[s.title, {color: headCol}]}>Forgot your{'\n'}password?</Text>
                <Text style={[s.subtitle, {color: subCol}]}>
                  Enter the email address linked to your SpendWise account and we'll send you a 6-digit reset code.
                </Text>

                <View style={[s.divider, {backgroundColor: divCol}]}/>

                <Text style={[s.label, {color: labelCol}]}>EMAIL ADDRESS</Text>
                <View style={inputStyle('email')}>
                  <TextInput
                    style={[s.input, {color: inputTxt}]}
                    value={email}
                    onChangeText={v => {setEmail(v); setError('');}}
                    onFocus={() => setFocused('email')}
                    onBlur={() => setFocused('')}
                    placeholder="you@example.com"
                    placeholderTextColor={placeholderC}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoFocus/>
                </View>
                {!!error && <Text style={[s.errTxt, {color: errCol}]}>{error}</Text>}

                <Text style={[s.secNote, {color: subCol}]}>
                  🔒  Code expires in 15 minutes · One-time use only
                </Text>

                <TouchableOpacity
                  style={[s.ctaWrap, loading && {opacity:0.72}]}
                  onPress={handleSend}
                  disabled={loading}
                  activeOpacity={0.85}>
                  <LinearGradient colors={ctaColors} start={{x:0,y:0}} end={{x:1,y:0}} style={s.ctaGrad}>
                    <Text style={s.ctaTxt}>{loading ? 'Sending...' : 'Send Reset Code'}</Text>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7}>
                  <Text style={[s.backLink, {color: backLinkCol}]}>← Back to Sign In</Text>
                </TouchableOpacity>
              </>
            )}

            {/* ── STEP: enter code + new password ── */}
            {step === 'reset' && (
              <Animated.View style={{opacity: successFade, transform: [{translateY: successSlide}]}}>
                <View style={s.stepRow}>
                  <View style={[s.stepDot, {backgroundColor: isDark ? '#A3E635' : '#FFFFFF'}]}/>
                  <View style={[s.stepLineActive, {backgroundColor: isDark ? '#A3E635' : 'rgba(255,255,255,0.70)'}]}/>
                  <View style={[s.stepDot, {backgroundColor: divCol}]}/>
                </View>

                <View style={[s.sentBadge, {
                  backgroundColor: isDark ? 'rgba(163,230,53,0.10)' : 'rgba(255,255,255,0.18)',
                  borderColor:     isDark ? 'rgba(163,230,53,0.30)' : 'rgba(255,255,255,0.45)',
                }]}>
                  <Text style={[s.sentBadgeTxt, {color: isDark ? '#A3E635' : '#FFFFFF'}]}>CODE SENT</Text>
                </View>

                <Text style={[s.title, {color: headCol}]}>Check your{'\n'}inbox</Text>
                <Text style={[s.subtitle, {color: subCol}]}>We sent a 6-digit code to:</Text>

                <View style={[s.emailCard, {
                  backgroundColor: isDark ? 'rgba(129,140,248,0.10)' : 'rgba(255,255,255,0.16)',
                  borderColor:     isDark ? 'rgba(129,140,248,0.28)' : 'rgba(255,255,255,0.40)',
                }]}>
                  <Text style={[s.emailHl, {color: emailHlCol}]}>{email}</Text>
                </View>

                {!!devCode && (
                  <View style={{backgroundColor: isDark ? 'rgba(163,230,53,0.10)' : 'rgba(255,255,255,0.20)', borderRadius: 14, borderWidth: 1, borderColor: isDark ? 'rgba(163,230,53,0.30)' : 'rgba(255,255,255,0.40)', padding: 14, marginTop: 10, alignItems:'center'}}>
                    <Text style={{fontSize: 11, color: subCol, marginBottom: 6, textAlign:'center'}}>
                      No email could be sent (dev mode) — here's your code directly:
                    </Text>
                    <Text style={{fontSize: 28, fontWeight:'800', letterSpacing: 6, color: isDark ? '#A3E635' : '#FFFFFF'}}>
                      {devCode}
                    </Text>
                  </View>
                )}
                {!!devPreviewUrl && (
                  <Text style={{fontSize:11, color: subCol, marginTop:10, textAlign:'center'}}>
                    Dev mode — no real SMTP configured. Open this in a browser to see the email:{'\n'}
                    <Text style={{color: emailHlCol}}>{devPreviewUrl}</Text>
                  </Text>
                )}

                <View style={[s.divider, {backgroundColor: divCol, marginTop:20}]}/>

                <Text style={[s.label, {color: labelCol}]}>6-DIGIT CODE</Text>
                <View style={inputStyle('code')}>
                  <TextInput
                    style={[s.input, {color: inputTxt, letterSpacing: 6, fontWeight:'700'}]}
                    value={code}
                    onChangeText={v => {setCode(v.replace(/[^0-9]/g,'').slice(0,6)); setError('');}}
                    onFocus={() => setFocused('code')}
                    onBlur={() => setFocused('')}
                    placeholder="123456"
                    placeholderTextColor={placeholderC}
                    keyboardType="number-pad"
                    maxLength={6}/>
                </View>

                <Text style={[s.label, {color: labelCol}]}>NEW PASSWORD</Text>
                <View style={[...inputStyle('newPass'), s.inputRow]}>
                  <TextInput
                    style={[s.input, s.inputFlex, {color: inputTxt}]}
                    value={newPass}
                    onChangeText={v => {setNewPass(v); setError('');}}
                    onFocus={() => setFocused('newPass')}
                    onBlur={() => setFocused('')}
                    placeholder="Min. 8 characters"
                    placeholderTextColor={placeholderC}
                    secureTextEntry={!showNewPass}
                    autoCapitalize="none"/>
                  <TouchableOpacity
                    onPress={() => setShowNewPass(v => !v)}
                    hitSlop={{top:10,bottom:10,left:10,right:10}}
                    style={s.eyeBtn}
                    activeOpacity={0.7}>
                    {showNewPass
                      ? <EyeIcon color={backLinkCol}/>
                      : <EyeOffIcon color={backLinkCol}/>}
                  </TouchableOpacity>
                </View>

                <Text style={[s.label, {color: labelCol}]}>CONFIRM PASSWORD</Text>
                <View style={[...inputStyle('confirm'), s.inputRow]}>
                  <TextInput
                    style={[s.input, s.inputFlex, {color: inputTxt}]}
                    value={confirm}
                    onChangeText={v => {setConfirm(v); setError('');}}
                    onFocus={() => setFocused('confirm')}
                    onBlur={() => setFocused('')}
                    placeholder="Re-enter new password"
                    placeholderTextColor={placeholderC}
                    secureTextEntry={!showConfirm}
                    autoCapitalize="none"/>
                  <TouchableOpacity
                    onPress={() => setShowConfirm(v => !v)}
                    hitSlop={{top:10,bottom:10,left:10,right:10}}
                    style={s.eyeBtn}
                    activeOpacity={0.7}>
                    {showConfirm
                      ? <EyeIcon color={backLinkCol}/>
                      : <EyeOffIcon color={backLinkCol}/>}
                  </TouchableOpacity>
                </View>

                {!!error && <Text style={[s.errTxt, {color: errCol}]}>{error}</Text>}

                <TouchableOpacity
                  style={[s.ctaWrap, {marginTop:10}, loading && {opacity:0.72}]}
                  onPress={handleReset}
                  disabled={loading}
                  activeOpacity={0.85}>
                  <LinearGradient colors={ctaColors} start={{x:0,y:0}} end={{x:1,y:0}} style={s.ctaGrad}>
                    <Text style={s.ctaTxt}>{loading ? 'Resetting...' : 'Reset Password'}</Text>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[s.resendBtn, {backgroundColor:resendBg, borderColor:resendBd}]}
                  onPress={handleSend}
                  disabled={loading}
                  activeOpacity={0.75}>
                  <Text style={[s.resendTxt, {color: headCol}]}>Didn't get a code? Send again</Text>
                </TouchableOpacity>
              </Animated.View>
            )}

            {/* ── STEP: done ── */}
            {step === 'done' && (
              <Animated.View style={{opacity: successFade, transform: [{translateY: successSlide}]}}>
                <View style={s.stepRow}>
                  <View style={[s.stepDot, {backgroundColor: isDark ? '#A3E635' : '#FFFFFF'}]}/>
                  <View style={[s.stepLineActive, {backgroundColor: isDark ? '#A3E635' : 'rgba(255,255,255,0.70)'}]}/>
                  <View style={[s.stepDot, {backgroundColor: isDark ? '#A3E635' : '#FFFFFF'}]}/>
                </View>

                <View style={[s.sentBadge, {
                  backgroundColor: isDark ? 'rgba(163,230,53,0.10)' : 'rgba(255,255,255,0.18)',
                  borderColor:     isDark ? 'rgba(163,230,53,0.30)' : 'rgba(255,255,255,0.45)',
                }]}>
                  <Text style={[s.sentBadgeTxt, {color: isDark ? '#A3E635' : '#FFFFFF'}]}>PASSWORD UPDATED</Text>
                </View>

                <Text style={[s.title, {color: headCol}]}>All set!</Text>
                <Text style={[s.subtitle, {color: subCol}]}>
                  Your password has been updated. Sign in with your new password to continue.
                </Text>

                <TouchableOpacity
                  style={[s.ctaWrap, {marginTop:16}]}
                  onPress={() => navigation.navigate('SignIn')}
                  activeOpacity={0.85}>
                  <LinearGradient colors={ctaColors} start={{x:0,y:0}} end={{x:1,y:0}} style={s.ctaGrad}>
                    <Text style={s.ctaTxt}>Back to Sign In</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const s = StyleSheet.create({
  safe:     {flex:1},
  content:  {flex:1, paddingHorizontal:24, paddingTop:12},

  stepRow:      {flexDirection:'row', alignItems:'center', gap:8, marginBottom:20},
  stepDot:      {width:8, height:8, borderRadius:4},
  stepLine:     {flex:1, height:2, borderRadius:1},
  stepLineActive:{flex:1, height:2, borderRadius:1},

  eyebrow:  {fontSize:10, fontWeight:'800', letterSpacing:1.5, marginBottom:10},
  title:    {fontSize:32, fontWeight:'800', letterSpacing:-0.5, lineHeight:40, marginBottom:12},
  subtitle: {fontSize:14, lineHeight:22, marginBottom:8},

  divider:  {height:1, borderRadius:1, marginBottom:22},

  label:    {fontSize:10, fontWeight:'800', letterSpacing:1.2, textTransform:'uppercase', marginBottom:10, marginTop:14},

  inputWrap:{
    height:54, borderRadius:27, borderWidth:1.5,
    paddingHorizontal:20, marginBottom:4,
    justifyContent:'center',
  },
  input:    {fontSize:15, height:'100%'},

  // Layout for password fields that also host the eye-icon toggle
  inputRow: {flexDirection:'row', alignItems:'center'},
  inputFlex:{flex:1},
  eyeBtn:   {paddingLeft:12, paddingVertical:4},

  errTxt:   {fontSize:12, fontWeight:'600', marginTop:8, marginLeft:4},

  secNote:  {fontSize:11, fontWeight:'500', marginTop:14, marginBottom:22, marginLeft:2},

  ctaWrap:  {borderRadius:27, overflow:'hidden', marginBottom:14},
  ctaGrad:  {height:54, alignItems:'center', justifyContent:'center'},
  ctaTxt:   {fontSize:16, fontWeight:'700', color:'#FFFFFF', letterSpacing:0.3},

  backLink: {textAlign:'center', fontSize:13, fontWeight:'600'},

  sentBadge:  {
    alignSelf:'flex-start', borderRadius:100, borderWidth:1,
    paddingVertical:5, paddingHorizontal:14, marginBottom:16,
  },
  sentBadgeTxt:{fontSize:10, fontWeight:'800', letterSpacing:1.4},

  emailCard:{
    borderRadius:14, borderWidth:1,
    paddingVertical:14, paddingHorizontal:18,
    alignItems:'center', marginBottom:4,
  },
  emailHl:  {fontSize:15, fontWeight:'700'},

  resendBtn:{
    height:50, borderRadius:14, borderWidth:1.5,
    alignItems:'center', justifyContent:'center',
    marginBottom:4,
  },
  resendTxt:{fontSize:14, fontWeight:'600'},
});
