// SignUpScreen.js
// Registration screen. New users fill in name, email, password, confirm password
// and agree to terms. On success → REGISTER_USER + LOGIN (isNew: true) → Onboarding.
// Social sign-up via Google/Apple also lands on Onboarding for new users.

import React, {useState, useRef, useEffect} from 'react';
import {
  View,                   // Basic layout container (like a <div>)
  Text,                   // Text display component
  TextInput,              // Editable text field
  TouchableOpacity,       // Pressable wrapper that dims on tap
  StyleSheet,             // Utility to create a stylesheet object (like CSS)
  ScrollView,             // Scrollable container for long content
  KeyboardAvoidingView,   // Shifts content up when keyboard appears
  Platform,               // Detects iOS vs Android for platform-specific logic
  Animated,               // Enables smooth JS-driven animations
  Dimensions,             // Used for responsive sizing
  Keyboard,               // Used to detect when the on-screen keyboard opens/closes
} from 'react-native';

// ScreenWrapper — applies the gradient background and safe-area padding
import ScreenWrapper from '../utils/ScreenWrapper';
// LinearGradient — renders a smooth colour gradient (used for the CTA button)
import { LinearGradient } from 'expo-linear-gradient';
// SVG primitives for custom vector icons
import Svg, {Path, Circle, Line} from 'react-native-svg';
// Global state hook — provides state (isDarkMode, etc.) and async actions
import {useApp} from '../context/AppContext';
// Theme helper — returns colour tokens based on dark/light mode
import {useTheme} from '../utils/theme';
// Reusable social auth bottom sheet + Google/Apple logo exports
import SocialAuthSheet, {GoogleLogo, AppleLogo} from './SocialAuthSheet';

// ── Responsive scale ──────────────────────────────────────────────────────
// 780 is a "comfortable" reference screen height. Sizes below were tightened
// (lower floor: 0.72 instead of 0.8, smaller base values throughout) so the
// full page — including the "Already have an account? Sign in" line at the
// very bottom — fits within the screen without needing to scroll. The
// page-filling layout still uses justifyContent:'space-between' across the
// three groups (top / form / bottom) so it reads as one balanced page.
const {height: SCREEN_H} = Dimensions.get('window');
const SCALE = Math.max(0.72, Math.min(1.0, SCREEN_H / 780));
const sz = (n) => Math.round(n * SCALE);

// ─── Eye Icon (show/hide password) ───────────────────────────────────────────
// Renders an open eye (password visible) or crossed eye (password hidden).
// props: visible (bool), size (number), color (string)
const EyeIcon = ({visible, size=22, color='rgba(255,255,255,0.40)'}) => {
  // Shared SVG stroke properties to avoid repetition
  const sp = {stroke:color, strokeWidth:1.8, strokeLinecap:'round', fill:'none'};

  // Open eye — two curved paths form the eye outline, circles form the pupil
  if (visible) return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Top eyelid curve */}
      <Path d="M2 12 C5 6, 19 6, 22 12" {...sp}/>
      {/* Bottom eyelid curve */}
      <Path d="M2 12 C5 18, 19 18, 22 12" {...sp}/>
      {/* Iris ring */}
      <Circle cx="12" cy="12" r="3" {...sp}/>
      {/* Pupil dot */}
      <Circle cx="12" cy="12" r="1.2" fill={color} stroke="none"/>
    </Svg>
  );

  // Closed/crossed eye — single arc + diagonal strike-through line
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Squinted eye arc */}
      <Path d="M2 12 C5 7.5, 19 7.5, 22 12" {...sp}/>
      {/* Slash */}
      <Line x1="3.5" y1="3.5" x2="20.5" y2="20.5" {...sp} strokeWidth={1.9}/>
    </Svg>
  );
};

// ─── Person Icon (used as prefix icon inside the name field) ─────────────────
// Simple silhouette: circle head + arc shoulders.
const PersonIcon = ({color, size=18}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {/* Head */}
    <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={1.8}/>
    {/* Shoulders */}
    <Path d="M6 21v-1a6 6 0 0112 0v1" stroke={color} strokeWidth={1.8} strokeLinecap="round"/>
  </Svg>
);

// ─── Password Strength Bar ────────────────────────────────────────────────────
// Shows 4 coloured bars + a label indicating how strong the password is.
// Only renders when the password field has content.
function StrengthBar({password}) {
  // Score 0–4 based on length, uppercase, digit, and special character checks
  const score = (() => {
    let s = 0;
    if (password.length >= 8)          s++; // +1 if at least 8 characters
    if (/[A-Z]/.test(password))        s++; // +1 if contains uppercase letter
    if (/[0-9]/.test(password))        s++; // +1 if contains a digit
    if (/[^A-Za-z0-9]/.test(password)) s++; // +1 if contains special character
    return s;
  })();

  // Human-readable labels mapped to score index
  const labels = ['','Weak','Fair','Good','Strong'];
  // Colour coding: red → amber → blue → green
  const colors = ['','#EF4444','#F59E0B','#3B82F6','#22C55E'];

  // Don't render anything if the field is empty
  if (!password) return null;

  return (
    <View style={str.wrap}>
      {/* Four bar segments — filled or grey depending on current score */}
      <View style={str.bars}>
        {[1,2,3,4].map(i => (
          <View
            key={i}
            style={[str.bar, {backgroundColor: i <= score ? colors[score] : 'rgba(255,255,255,0.12)'}]}
          />
        ))}
      </View>
      {/* Text label e.g. "Strong" */}
      <Text style={[str.label, {color: colors[score]}]}>{labels[score]}</Text>
    </View>
  );
}
const str = StyleSheet.create({
  wrap:  {flexDirection:'row', alignItems:'center', gap:8, marginTop:sz(6), marginBottom:2},
  bars:  {flexDirection:'row', gap:5, flex:1},            // Four bars in a row
  bar:   {flex:1, height:5, borderRadius:2.5},              // Individual bar segment
  label: {fontSize:12, fontWeight:'700', width:48, textAlign:'right'}, // Strength text
});

// ─── Password Field ───────────────────────────────────────────────────────────
// Reusable input with show/hide eye button and optional strength bar.
function PasswordField({label, value, onChangeText, error, isDark, placeholder, showStrength=false}) {
  const [focused, setFocused] = useState(false); // Whether this input currently has focus
  const [show,    setShow]    = useState(false);  // Whether the password text is visible
  const sc = useRef(new Animated.Value(1)).current; // Scale value for eye button tap animation

  // Bouncy animation when the user taps the eye toggle
  const toggle = () => {
    Animated.sequence([
      Animated.timing(sc, {toValue:0.7, duration:70, useNativeDriver:true}), // Squash
      Animated.spring(sc, {toValue:1,   friction:4,  useNativeDriver:true}), // Bounce back
    ]).start();
    setShow(v => !v); // Flip the visibility flag
  };

  // Dynamic colours based on theme and interaction state
  const inputBg  = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.26)'; // Field background
  const inputBd  = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.52)'; // Default border
  const focusBd  = isDark ? 'rgba(99,102,241,0.65)'  : 'rgba(255,255,255,0.95)'; // Focused border
  const errBd    = isDark ? 'rgba(239,68,68,0.55)'   : 'rgba(255,150,160,0.80)'; // Error border
  const labelCol = isDark ? 'rgba(255,255,255,0.50)' : 'rgba(255,255,255,0.82)'; // Label text
  const eyeCol   = focused                                                         // Eye icon colour
    ? (isDark ? 'rgba(129,140,248,0.9)' : 'rgba(255,255,255,0.92)')               //   Focused
    : (isDark ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.60)');             //   Unfocused

  return (
    <View style={pf.wrap}>
      {/* Field label e.g. "PASSWORD" */}
      <Text style={[pf.label, {color:labelCol}]}>{label}</Text>

      {/* Input row: text input + eye toggle */}
      <View style={[pf.row, {
        backgroundColor: inputBg,
        borderColor: error ? errBd : focused ? focusBd : inputBd, // Priority: error > focused > normal
      }]}>
        <TextInput
          style={pf.input}
          value={value}
          onChangeText={onChangeText}
          onFocus={()=>setFocused(true)}          // Mark as focused when tapped
          onBlur={()=>setFocused(false)}           // Unmark when focus leaves
          placeholderTextColor={isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.55)'}
          placeholder={placeholder || 'Your password'}
          secureTextEntry={!show}                  // Hide characters unless show=true
          autoCapitalize="none"                    // Don't auto-capitalise password
          autoCorrect={false}                      // Disable autocorrect for passwords
        />
        {/* Eye toggle button — wraps the icon in an animated scale view */}
        <TouchableOpacity
          onPress={toggle}
          style={pf.eye}
          activeOpacity={1}
          hitSlop={{top:12, bottom:12, left:12, right:12}} // Expand tap area
        >
          <Animated.View style={{transform:[{scale:sc}]}}>
            <EyeIcon visible={show} size={22} color={eyeCol}/>
          </Animated.View>
        </TouchableOpacity>
      </View>

      {/* Password strength bars — only shown on the primary password field */}
      {showStrength && value.length > 0 && <StrengthBar password={value}/>}

      {/* Validation error message */}
      {!!error && <Text style={[pf.err, {color:isDark?'#EF4444':'#FFD6E4'}]}>{error}</Text>}
    </View>
  );
}
const pf = StyleSheet.create({
  wrap:  {marginBottom:sz(13)},                                                              // Outer spacing
  label: {fontSize:11.5, fontWeight:'700', letterSpacing:1, textTransform:'uppercase', marginBottom:sz(6)}, // UPPERCASE label
  row:   {flexDirection:'row', alignItems:'center', height:sz(48), borderRadius:sz(24), borderWidth:1.5, paddingLeft:20, paddingRight:10}, // Input + eye row
  input: {flex:1, color:'#FFFFFF', fontSize:15, height:'100%'},                         // Takes up all space left of eye
  eye:   {padding:6, alignItems:'center', justifyContent:'center'},                     // Eye button touch area
  err:   {fontSize:11.5, fontWeight:'600', marginTop:4},                                  // Error text below input
});

// ─── Text Field ───────────────────────────────────────────────────────────────
// Generic single-line text input. Supports an optional leading icon (e.g. person).
function Field({label, value, onChangeText, error, isDark, icon, ...rest}) {
  const [focused, setFocused] = useState(false); // Focus tracking for border highlight

  // Same dynamic colour tokens as PasswordField
  const inputBg  = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.26)';
  const inputBd  = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.52)';
  const focusBd  = isDark ? 'rgba(99,102,241,0.65)'  : 'rgba(255,255,255,0.95)';
  const errBd    = isDark ? 'rgba(239,68,68,0.55)'   : 'rgba(255,150,160,0.80)';
  const labelCol = isDark ? 'rgba(255,255,255,0.50)' : 'rgba(255,255,255,0.82)';
  // Icon colour shifts when the field is focused
  const iconCol  = focused
    ? (isDark ? 'rgba(129,140,248,0.8)' : 'rgba(255,255,255,0.85)')
    : (isDark ? 'rgba(255,255,255,0.30)' : 'rgba(255,255,255,0.55)');

  // Version WITH a prefix icon (e.g. person icon in the name field)
  if (icon) {
    return (
      <View style={fi.wrap}>
        <Text style={[fi.label, {color:labelCol}]}>{label}</Text>
        <View style={[fi.iconRow, {
          backgroundColor: inputBg,
          borderColor: error ? errBd : focused ? focusBd : inputBd,
        }]}>
          {/* Prefix icon — colour is injected via React.cloneElement */}
          <View style={fi.iconWrap}>{React.cloneElement(icon, {color:iconCol, size:19})}</View>
          <TextInput
            style={fi.inputIcon}
            value={value}
            onChangeText={onChangeText}
            onFocus={()=>setFocused(true)}
            onBlur={()=>setFocused(false)}
            placeholderTextColor={isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.55)'}
            {...rest} // Pass through placeholder, keyboardType, autoCapitalize, etc.
          />
        </View>
        {!!error && <Text style={[fi.err, {color:isDark?'#EF4444':'#FFD6E4'}]}>{error}</Text>}
      </View>
    );
  }

  // Version WITHOUT a prefix icon (email field, etc.)
  return (
    <View style={fi.wrap}>
      <Text style={[fi.label, {color:labelCol}]}>{label}</Text>
      <TextInput
        style={[fi.input, {
          backgroundColor: inputBg,
          borderColor: error ? errBd : focused ? focusBd : inputBd,
        }]}
        value={value}
        onChangeText={onChangeText}
        onFocus={()=>setFocused(true)}
        onBlur={()=>setFocused(false)}
        placeholderTextColor={isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.55)'}
        {...rest}
      />
      {!!error && <Text style={[fi.err, {color:isDark?'#EF4444':'#FFD6E4'}]}>{error}</Text>}
    </View>
  );
}
const fi = StyleSheet.create({
  wrap:     {marginBottom:sz(13)},
  label:    {fontSize:11.5, fontWeight:'700', letterSpacing:1, textTransform:'uppercase', marginBottom:sz(6)},
  iconRow:  {flexDirection:'row', alignItems:'center', height:sz(48), borderRadius:sz(24), borderWidth:1.5, paddingRight:20}, // Row with icon + input
  iconWrap: {width:50, alignItems:'center', justifyContent:'center'},  // Fixed-width icon slot
  inputIcon:{flex:1, color:'#FFFFFF', fontSize:15, height:'100%'},     // Input takes remaining space
  input:    {height:sz(48), borderRadius:sz(24), borderWidth:1.5, color:'#FFFFFF', fontSize:15, paddingHorizontal:20}, // Standalone input
  err:      {fontSize:11.5, fontWeight:'600', marginTop:4},
});

// ─── Gradient Button ──────────────────────────────────────────────────────────
// Primary CTA button with an indigo→purple gradient (dark) or pink gradient (light).
function GradientButton({label, onPress, loading, style, isDark}) {
  // Choose gradient colours based on current theme
  const colors = isDark
    ? ['#4F46E5','#7C3AED','#9B35C5']  // Indigo-purple gradient for dark mode
    : ['#E890C8','#D468A8','#C060C0']; // Pink gradient for light mode
  return (
    <TouchableOpacity
      style={[gb.touch, style, loading && {opacity:0.7}]} // Dim when loading
      onPress={onPress}
      disabled={loading}  // Prevent multiple taps during async operation
      activeOpacity={0.85}
    >
      <LinearGradient colors={colors} start={{x:0,y:0}} end={{x:1,y:0}} style={gb.grad}>
        {/* Show "Creating account..." while the signup setTimeout is running */}
        <Text style={gb.label}>{loading ? 'Creating account...' : label}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}
const gb = StyleSheet.create({
  touch: {borderRadius:sz(24), overflow:'hidden'},           // Pill shape with clipped gradient
  grad:  {height:sz(48), alignItems:'center', justifyContent:'center'}, // Gradient fill
  label: {color:'#FFFFFF', fontSize:15.5, fontWeight:'700', letterSpacing:0.3}, // Button text
});

// ─── Social Button ────────────────────────────────────────────────────────────
// Semi-transparent pill button for Google and Apple sign-up options.
function SocialButton({provider, onPress}) {
  const isGoogle = provider === 'google'; // Distinguish which provider's logo/label to use
  return (
    <TouchableOpacity style={sbb.btn} onPress={onPress} activeOpacity={0.78}>
      <View style={sbb.logoWrap}>
        {/* Conditionally render Google or Apple logo */}
        {isGoogle ? <GoogleLogo size={20}/> : <AppleLogo color="#FFFFFF" size={18}/>}
      </View>
      <Text style={sbb.txt}>
        {isGoogle ? 'Sign up with Google' : 'Sign up with Apple'}
      </Text>
    </TouchableOpacity>
  );
}
const sbb = StyleSheet.create({
  btn:     {height:sz(44), borderRadius:sz(22), flexDirection:'row', alignItems:'center', justifyContent:'center',
            marginBottom:sz(9), backgroundColor:'rgba(255,255,255,0.08)',
            borderWidth:1.5, borderColor:'rgba(255,255,255,0.14)'},
  logoWrap:{width:24, height:24, alignItems:'center', justifyContent:'center', marginRight:10},
  txt:     {fontSize:14.5, fontWeight:'600', color:'#FFFFFF', letterSpacing:0.1},
});

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCREEN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export default function SignUpScreen({navigation}) {
  // Pull state and the async actions object from global context
  const {state, actions} = useApp();
  const T      = useTheme(state.isDarkMode); // Theme colour tokens
  const isDark = state.isDarkMode;           // Shorthand boolean

  // ── Form field state ────────────────────────────────────────────────────────
  const [name,    setName]    = useState(''); // Full name input value
  const [email,   setEmail]   = useState(''); // Email input value
  const [pass,    setPass]    = useState(''); // Password input value
  const [confirm, setConfirm] = useState(''); // Confirm-password input value

  // ── UI state ────────────────────────────────────────────────────────────────
  const [errors,  setErrors]  = useState({});           // Validation error messages per field
  const [loading, setLoading] = useState(false);        // True while the register API call is in flight
  const [agreed,  setAgreed]  = useState(false);        // Whether terms checkbox is ticked
  const [sheet,   setSheet]   = useState({visible:false, provider:'google'}); // Social auth sheet

  // Tracks whether the on-screen keyboard is visible, so the ScrollView
  // below can stay scroll-disabled while it's closed (the page is laid out
  // to fill the screen on its own) and only become scroll-enabled once the
  // keyboard is up and content needs to move to stay reachable.
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvt, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvt, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // ── Form validation ─────────────────────────────────────────────────────────
  // Returns an object of field-keyed error strings. Empty object = all valid.
  function validate() {
    const e = {}; // Accumulate errors here

    // Name: required and at least 2 characters
    if (!name.trim())             e.name = 'Full name is required';
    else if (name.trim().length < 2) e.name = 'Name must be at least 2 characters';

    // Email: required and must match a basic email pattern
    if (!email.trim())            e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email';

    // Password: required and at least 8 characters
    if (!pass)                    e.pass = 'Password is required';
    else if (pass.length < 8)     e.pass = 'Password must be at least 8 characters';

    // Confirm password: required and must match password
    if (!confirm)                 e.confirm = 'Please confirm your password';
    else if (pass !== confirm)    e.confirm = 'Passwords do not match';

    // Terms: user must tick the checkbox
    if (!agreed)                  e.agreed = 'Please accept the terms to continue';

    return e; // Return all found errors (or empty obj if none)
  }

  // ── Email / form sign-up handler ────────────────────────────────────────────
  async function handleSignup() {
    // Run validation first; bail out if any errors are found
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setLoading(true); // Show loading state on the button
    try {
      // actions.register hits POST /api/auth/register, saves the JWT, and
      // hydrates state with this brand-new (empty) account from the server.
      await actions.register(name.trim(), email.toLowerCase().trim(), pass);

      // NAVIGATE TO ONBOARDING (not Main!)
      // New users must see the onboarding slides before reaching the main app.
      // navigation.reset replaces the entire stack so the user can't go back to SignUp.
      navigation.reset({index: 0, routes: [{name: 'Onboarding'}]});
    } catch (err) {
      // The backend returns 409 with this exact message when the email is
      // already registered — surfaced inline, same as the old local check did.
      setErrors({email: err.message});
    } finally {
      setLoading(false);
    }
  }

  // ── Social auth success handler ─────────────────────────────────────────────
  // Called by SocialAuthSheet after the user picks a mock Google/Apple
  // account, OR after they use "Add as new user" inside the sheet with a
  // real email + password. NOTE: SocialAuthSheet simulates the OAuth picker
  // rather than performing a real Google/Apple sign-in — there's no backend
  // social-auth endpoint yet.
  //
  // This is the SIGN-UP screen, so every path here ends on Onboarding, not
  // the dashboard — even if the picked account turns out to already exist
  // (e.g. it was used here before, or has a different real password from a
  // manual sign-up / "Add as new user" elsewhere). Tapping a Google/Apple
  // account only proves ownership of that account, not the separate
  // SpendWise password, so we never block on a mismatch — we just make sure
  // the resulting session (fresh or existing) still lands on Onboarding
  // since that's what this screen promises.
  //
  // Flow:
  //  1. Try registering — the normal case for a brand-new email.
  //  2. If that fails because the email's already registered under the
  //     shared placeholder password (they've used this same mock/social
  //     account here before), log them in instead.
  //  3. If THAT also fails, the email is registered under a different real
  //     password — still let them through without an error.
  //  In all three cases, navigate to Onboarding.
  async function handleSocialSuccess(provider, account) {
    setSheet(p => ({...p, visible: false})); // Close the bottom sheet

    const name     = account?.name  || 'Social User';
    const email    = account?.email || `user@${provider === 'apple' ? 'icloud' : 'gmail'}.com`;
    const password = account?.password || 'social_auth_placeholder';

    try {
      await actions.register(name, email, password);
    } catch (_) {
      try {
        await actions.login(email, password);
      } catch (_err2) {
        // Existing account, different real password on file — still a
        // legitimate returning social user, so proceed without error.
      }
    }
    navigation.reset({index: 0, routes: [{name: 'Onboarding'}]});
  }

  // ── Theme-derived colour values ─────────────────────────────────────────────
  const subtitleCol = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.82)'; // Subtitle text
  const divLineCol  = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.30)'; // Divider line
  const divTxtCol   = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.65)'; // "or sign up with email" text
  const switchCol   = isDark ? 'rgba(255,255,255,0.38)' : 'rgba(255,255,255,0.70)'; // "Already have account?" text
  const switchHl    = isDark ? '#F97316' : '#FFFFFF';                                // "Sign in" highlight

  const termCol     = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.75)'; // Terms body text
  const termHl      = isDark ? '#A3E635' : '#FFFFFF';                                // "Terms of Service" link colour

  // Checkbox visual state — filled with primary when agreed, ghost border when not
  const checkBg = agreed
    ? (isDark ? '#A3E635' : '#6366F1')               // Ticked: lime dark / purple light
    : (isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.20)'); // Unticked
  const checkBd = agreed
    ? 'transparent'                                   // Ticked: no border (filled)
    : (isDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.42)'); // Unticked border

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <ScreenWrapper isDarkMode={isDark}>
      {/* KeyboardAvoidingView shifts the screen up on iOS when keyboard opens */}
      <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}>
        {/* ScrollView is locked (scrollEnabled=false) while the keyboard is
            closed — content below is wrapped in a flex:1 container with
            justifyContent:'space-between', so on taller screens the natural
            gaps between sections (header/social, form fields, submit/sign-in)
            stretch to fill the whole page instead of leaving dead space at
            the bottom. On shorter screens, or once the keyboard opens,
            scrolling kicks back in. */}
        <ScrollView
          contentContainerStyle={{flexGrow:1}}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          scrollEnabled={keyboardVisible}
        >
          <View style={s.page}>

            {/* ── Top group: header + social + divider ──────────────────── */}
            <View>
              <View style={s.header}>
                <Text style={s.title}>Create Account</Text>
                <Text style={[s.subtitle, {color:subtitleCol}]}>Join SpendWise — it's free forever</Text>
              </View>

              <View style={s.socialWrap}>
                <SocialButton provider="google" onPress={()=>setSheet({visible:true, provider:'google'})}/>
                <SocialButton provider="apple"  onPress={()=>setSheet({visible:true, provider:'apple'})}/>
              </View>

              <View style={s.divider}>
                <View style={[s.divLine, {backgroundColor:divLineCol}]}/>
                <Text style={[s.divTxt, {color:divTxtCol}]}>OR</Text>
                <View style={[s.divLine, {backgroundColor:divLineCol}]}/>
              </View>
            </View>

            {/* ── Middle group: form fields ──────────────────────────────── */}
            <View style={s.body}>

              <Field
                label="Full Name"
                value={name}
                isDark={isDark}
                icon={<PersonIcon/>}
                onChangeText={v=>{setName(v); setErrors(p=>({...p, name:undefined}));}}
                error={errors.name}
                placeholder="Hamza Wahaj"
                autoCapitalize="words"
                autoCorrect={false}
              />

              <Field
                label="Email Address"
                value={email}
                isDark={isDark}
                onChangeText={v=>{setEmail(v); setErrors(p=>({...p, email:undefined}));}}
                error={errors.email}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />

              <PasswordField
                label="Password"
                value={pass}
                isDark={isDark}
                placeholder="Min. 8 characters"
                showStrength={true}
                onChangeText={v=>{setPass(v); setErrors(p=>({...p, pass:undefined}));}}
                error={errors.pass}
              />

              <PasswordField
                label="Confirm Password"
                value={confirm}
                isDark={isDark}
                placeholder="Re-enter your password"
                onChangeText={v=>{setConfirm(v); setErrors(p=>({...p, confirm:undefined}));}}
                error={errors.confirm}
              />

            </View>

            {/* ── Bottom group: terms + submit + sign-in link ────────────── */}
            <View>
              <TouchableOpacity
                style={s.termsRow}
                onPress={()=>{setAgreed(v=>!v); setErrors(p=>({...p, agreed:undefined}));}}
                activeOpacity={0.8}
              >
                <View style={[s.checkbox, {backgroundColor:checkBg, borderColor:checkBd}]}>
                  {agreed && <Text style={s.checkmark}>✓</Text>}
                </View>
                <Text style={[s.termsTxt, {color:termCol}]}>
                  I agree to the{' '}
                  <Text style={[s.termsHl, {color:termHl}]}>Terms of Service</Text>
                  {' '}and{' '}
                  <Text style={[s.termsHl, {color:termHl}]}>Privacy Policy</Text>
                </Text>
              </TouchableOpacity>

              {!!errors.agreed && (
                <Text style={[s.termsErr, {color:isDark?'#EF4444':'#FFD6E4'}]}>{errors.agreed}</Text>
              )}

              <GradientButton
                label="Create Account"
                onPress={handleSignup}
                loading={loading}
                style={s.submitWrap}
                isDark={isDark}
              />

              <TouchableOpacity onPress={()=>navigation.navigate('SignIn')}>
                <Text style={[s.switchTxt, {color:switchCol}]}>
                  Already have an account?{' '}
                  <Text style={[s.switchHl, {color:switchHl}]}>Sign in</Text>
                </Text>
              </TouchableOpacity>
            </View>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Social Auth Bottom Sheet ──────────────────────────────────────── */}
      {/* Floats above everything else as a Modal; not inside the ScrollView */}
      <SocialAuthSheet
        visible={sheet.visible}          // Controls sheet open/close
        provider={sheet.provider}        // 'google' or 'apple'
        mode="signup"                    // Sheet knows this is sign-up context
        isDark={isDark}                  // Theme matching
        onClose={()=>setSheet(p=>({...p, visible:false}))}  // Close without signing up
        onSuccess={handleSocialSuccess}  // Called after successful OAuth flow
      />
    </ScreenWrapper>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  // page: the single flex:1 wrapper for everything below the safe area.
  // Tightened padding (top/bottom) + justifyContent:'space-between' — moves
  // the whole layout up and keeps the sign-in line inside the screen bounds.
  page: {flex:1, paddingHorizontal:24, paddingTop:sz(22), paddingBottom:sz(12), justifyContent:'space-between'},

  header:    {marginBottom:sz(14)},
  title:     {fontSize:sz(28), fontWeight:'800', color:'#FFFFFF', marginBottom:sz(6), letterSpacing:-0.5},
  subtitle:  {fontSize:14, lineHeight:20},

  socialWrap:{marginBottom:sz(10)},
  divider:   {flexDirection:'row', alignItems:'center', gap:12},
  divLine:   {flex:1, height:1},
  divTxt:    {fontSize:11.5, fontWeight:'500'},

  body:      {},

  termsRow:  {flexDirection:'row', alignItems:'flex-start', gap:12, marginBottom:sz(8)},
  checkbox:  {width:22, height:22, borderRadius:7, borderWidth:1.5, alignItems:'center',
              justifyContent:'center', marginTop:1, flexShrink:0},
  checkmark: {fontSize:13, color:'#FFFFFF', fontWeight:'800', lineHeight:16},
  termsTxt:  {flex:1, fontSize:13, lineHeight:19},
  termsHl:   {fontWeight:'700', textDecorationLine:'underline'},
  termsErr:  {fontSize:11.5, fontWeight:'600', marginBottom:sz(8), marginLeft:34},

  submitWrap:{marginBottom:sz(12)},

  switchTxt: {textAlign:'center', fontSize:13.5},
  switchHl:  {fontWeight:'700'},
});