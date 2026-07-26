// EditProfileScreen.js
import React, {useState} from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Modal, KeyboardAvoidingView, Platform,
  Image, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import Svg, {Path, Circle, Line} from 'react-native-svg';
import ScreenWrapper from '../utils/ScreenWrapper';
import {useApp} from '../context/AppContext';
import {useTheme} from '../utils/theme';
import {BASE_ORIGIN} from '../api/api';

// ─── Rounded alert modal — same pattern used throughout the app (see ProfileScreen.js) ──
function RoundedAlert({visible, icon, title, message, buttons, isDark}) {
  if (!visible) return null;
  const bg      = isDark ? '#1A1A2E' : '#FFFFFF';
  const text    = isDark ? '#F1F5F9' : '#0F172A';
  const muted   = isDark ? '#94A3B8' : '#64748B';
  const divider = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.08)';
  const accent  = isDark ? '#A3E635' : '#6366F1';

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={alertS.overlay}>
        <View style={[alertS.card, {backgroundColor: bg}]}>
          {icon ? <Text style={alertS.icon}>{icon}</Text> : null}
          <Text style={[alertS.title, {color: text}]}>{title}</Text>
          {message ? (
            <Text style={[alertS.message, {color: muted}]}>{message}</Text>
          ) : null}
          <View style={[alertS.divider, {backgroundColor: divider}]} />
          <View style={alertS.btnRow}>
            {(buttons || []).map((btn, i) => (
              <TouchableOpacity
                key={i}
                style={[
                  alertS.btn,
                  i > 0 && {borderLeftWidth: 1, borderLeftColor: divider},
                ]}
                onPress={btn.onPress}
                activeOpacity={0.7}>
                <Text
                  style={[
                    alertS.btnText,
                    {color: btn.style === 'destructive' ? '#EF4444' : accent},
                    btn.style !== 'cancel' && {fontWeight: '800'},
                  ]}>
                  {btn.text}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const alertS = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '80%',
    borderRadius: 24,
    paddingTop: 28,
    paddingHorizontal: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 14},
    shadowOpacity: 0.28,
    shadowRadius: 28,
    elevation: 20,
  },
  icon:    {fontSize: 36, textAlign: 'center', marginBottom: 10},
  title:   {fontSize: 17, fontWeight: '800', textAlign: 'center', marginBottom: 6, letterSpacing: 0.1},
  message: {fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 4},
  divider: {height: 1, marginTop: 20, marginHorizontal: -22},
  btnRow:  {flexDirection: 'row'},
  btn:     {flex: 1, paddingVertical: 15, alignItems: 'center', justifyContent: 'center'},
  btnText: {fontSize: 15, fontWeight: '600'},
});

// ─── Hook that drives the custom alert ───────────────────────────────────────
function useAlert(isDark) {
  const [cfg, setCfg] = useState(null);

  function showAlert({icon, title, message, buttons}) {
    setCfg({
      icon,
      title,
      message,
      buttons: buttons || [{text: 'OK', style: 'default', onPress: null}],
    });
  }

  const alertNode = cfg ? (
    <RoundedAlert
      visible
      icon={cfg.icon}
      title={cfg.title}
      message={cfg.message}
      isDark={isDark}
      buttons={cfg.buttons.map(b => ({
        ...b,
        onPress: () => {
          setCfg(null);
          if (b.onPress) b.onPress();
        },
      }))}
    />
  ) : null;

  return [showAlert, alertNode];
}

// ─── SVG Icons ────────────────────────────────────────────────────────────────
const BackArrow = ({color}) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path d="M19 12H5" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"/>
    <Path d="M12 5L5 12L12 19" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const UserIcon = ({color, size=18}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" stroke={color} strokeWidth={1.8} strokeLinecap="round"/>
    <Circle cx="12" cy="7" r="4" stroke={color} strokeWidth={1.8}/>
  </Svg>
);

const MailIcon = ({color, size=18}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"
      stroke={color} strokeWidth={1.8} strokeLinecap="round"/>
    <Path d="M22 6l-10 7L2 6" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const PhoneIcon = ({color, size=18}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.79 19.79 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"
      stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const LocationIcon = ({color, size=18}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" stroke={color} strokeWidth={1.8} strokeLinecap="round"/>
    <Circle cx="12" cy="10" r="3" stroke={color} strokeWidth={1.8}/>
  </Svg>
);

const BriefcaseIcon = ({color, size=18}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Svg viewBox="0 0 24 24">
      <Path d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"
        stroke={color} strokeWidth={1.8} strokeLinecap="round"/>
      <Path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"
        stroke={color} strokeWidth={1.8} strokeLinecap="round"/>
    </Svg>
  </Svg>
);

const CameraIcon = ({color, size=22}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"
      stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"/>
    <Circle cx="12" cy="13" r="4" stroke={color} strokeWidth={1.8}/>
  </Svg>
);

// ─────────────────────────────────────────────────────────────────────────────
export default function EditProfileScreen({navigation, route}) {
  const {state, actions} = useApp();
  const T      = useTheme(state.isDarkMode);
  const isDark = state.isDarkMode;

  const [showAlert, alertNode] = useAlert(isDark);

  const [name,     setName]     = useState(state.user?.name     || '');
  const [email,    setEmail]    = useState(state.user?.email    || '');
  const [phone,    setPhone]    = useState(state.user?.phone    || '');
  const [location, setLocation] = useState(state.user?.location || '');
  const [bio,      setBio]      = useState(state.user?.bio      || '');
  const [focused,  setFocused]  = useState('');
  const [uploading, setUploading] = useState(false);

  // Glass-white input styling — matches the Field/PasswordField pattern used
  // on SignUpScreen, SignInScreen, and ForgotPasswordScreen.
  const inputBg   = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.26)';
  const inputBd   = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.52)';
  const focusBd   = isDark ? 'rgba(99,102,241,0.65)'  : 'rgba(255,255,255,0.95)';
  const labelCol  = isDark ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.82)';
  const textCol   = isDark ? '#F1F5F9'                : '#FFFFFF';
  const mutedCol  = isDark ? '#64748B'                : 'rgba(255,255,255,0.65)';

  async function handleChangePhoto() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showAlert({
        icon: '🔒',
        title: 'Permission Needed',
        message: 'SpendWise needs access to your photos to set a profile picture. You can allow this in your device settings.',
        buttons: [{text: 'OK', style: 'default'}],
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7, // downscaled before upload — a profile picture doesn't need full camera resolution
    });
    if (result.canceled || !result.assets?.length) return;

    setUploading(true);
    try {
      await actions.uploadAvatar(result.assets[0].uri);
      showAlert({
        icon: '✅',
        title: 'Photo Updated',
        message: 'Your profile picture has been changed.',
        buttons: [{text: 'OK', style: 'default'}],
      });
    } catch (err) {
      showAlert({
        icon: '⚠️',
        title: 'Upload Failed',
        message: err.message,
        buttons: [{text: 'OK', style: 'default'}],
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    if (!name.trim()) {
      showAlert({
        icon: '⚠️',
        title: 'Name Required',
        message: 'Please enter your full name.',
        buttons: [{text: 'OK', style: 'default'}],
      });
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAlert({
        icon: '⚠️',
        title: 'Invalid Email',
        message: 'Please enter a valid email address.',
        buttons: [{text: 'OK', style: 'default'}],
      });
      return;
    }
    try {
      // Hits PUT /api/users/profile — persists to MongoDB and updates local state
      await actions.updateProfile({
        name: name.trim(), email: email.trim(),
        phone: phone.trim(), location: location.trim(), bio: bio.trim(),
      });
      showAlert({
        icon: '✅',
        title: 'Profile Updated',
        message: 'Your information has been saved successfully.',
        buttons: [{text: 'OK', style: 'default', onPress: () => navigation.goBack()}],
      });
    } catch (err) {
      showAlert({
        icon: '⚠️',
        title: 'Could Not Save',
        message: err.message,
        buttons: [{text: 'OK', style: 'default'}],
      });
    }
  }

  return (
    <ScreenWrapper isDarkMode={isDark}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={[s.backBtn, {backgroundColor:T.card,borderColor:T.isDark?'rgba(255,255,255,0.12)':'rgba(0,0,0,0.10)'}]}
          onPress={() => navigation.goBack()} activeOpacity={0.75}>
          <BackArrow color={T.text} />
        </TouchableOpacity>
        <Text style={[s.title, {color:T.text}]}>Edit Profile</Text>
        <View style={{width:38}} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:40}}
          keyboardShouldPersistTaps="handled">

          {/* Avatar section */}
          <View style={s.avatarSection}>
            <View style={[s.avatarWrap, {backgroundColor:T.primary}]}>
              <View style={s.avatarClip}>
                {state.user?.avatar ? (
                  <Image
                    source={{uri: `${BASE_ORIGIN}${state.user.avatar}?t=${Date.now()}`}}
                    style={s.avatarImg}
                  />
                ) : (
                  <Text style={[s.avatarTxt, {color:isDark?'#0a0f00':'#FFFFFF'}]}>
                    {name.slice(0,2).toUpperCase() || 'SW'}
                  </Text>
                )}
                {uploading && (
                  <View style={s.avatarLoading}>
                    <ActivityIndicator color="#FFFFFF" />
                  </View>
                )}
              </View>
              {/* Camera overlay — sibling to avatarClip, not inside it, since
                  it deliberately sits partly outside the circle's edge and
                  would otherwise get cropped by avatarClip's overflow:hidden */}
              <TouchableOpacity style={[s.cameraBtn, {backgroundColor:isDark?'#0F0F18':'#FBF8F4'}]}
                onPress={handleChangePhoto}
                disabled={uploading}
                activeOpacity={0.85}>
                <CameraIcon color={isDark?'#A3E635':'#6366F1'} size={18} />
              </TouchableOpacity>
            </View>
            <Text style={[s.avatarHint, {color:mutedCol}]}>Tap camera to change photo</Text>
          </View>

          {/* Form fields */}
          <View style={s.form}>

            {/* Full Name */}
            <Text style={[s.label, {color:labelCol}]}>FULL NAME *</Text>
            <View style={[s.inputRow, {
              backgroundColor:inputBg,
              borderColor: focused==='name' ? focusBd : inputBd,
            }]}>
              <UserIcon color={focused==='name' ? T.primary : mutedCol} size={18}/>
              <TextInput
                style={[s.input, {color:textCol}]}
                value={name} onChangeText={setName}
                placeholder="Your full name"
                placeholderTextColor={mutedCol}
                onFocus={()=>setFocused('name')} onBlur={()=>setFocused('')}
                autoCapitalize="words"
              />
            </View>

            {/* Email */}
            <Text style={[s.label, {color:labelCol}]}>EMAIL ADDRESS</Text>
            <View style={[s.inputRow, {
              backgroundColor:inputBg,
              borderColor: focused==='email' ? focusBd : inputBd,
            }]}>
              <MailIcon color={focused==='email' ? T.primary : mutedCol} size={18}/>
              <TextInput
                style={[s.input, {color:textCol}]}
                value={email} onChangeText={setEmail}
                placeholder="your@email.com"
                placeholderTextColor={mutedCol}
                keyboardType="email-address"
                autoCapitalize="none"
                onFocus={()=>setFocused('email')} onBlur={()=>setFocused('')}
              />
            </View>

            {/* Phone */}
            <Text style={[s.label, {color:labelCol}]}>PHONE NUMBER</Text>
            <View style={[s.inputRow, {
              backgroundColor:inputBg,
              borderColor: focused==='phone' ? focusBd : inputBd,
            }]}>
              <PhoneIcon color={focused==='phone' ? T.primary : mutedCol} size={18}/>
              <TextInput
                style={[s.input, {color:textCol}]}
                value={phone} onChangeText={setPhone}
                placeholder="+92 300 0000000"
                placeholderTextColor={mutedCol}
                keyboardType="phone-pad"
                onFocus={()=>setFocused('phone')} onBlur={()=>setFocused('')}
              />
            </View>

            {/* Location */}
            <Text style={[s.label, {color:labelCol}]}>CITY / LOCATION</Text>
            <View style={[s.inputRow, {
              backgroundColor:inputBg,
              borderColor: focused==='location' ? focusBd : inputBd,
            }]}>
              <LocationIcon color={focused==='location' ? T.primary : mutedCol} size={18}/>
              <TextInput
                style={[s.input, {color:textCol}]}
                value={location} onChangeText={setLocation}
                placeholder="Peshawar, Pakistan"
                placeholderTextColor={mutedCol}
                onFocus={()=>setFocused('location')} onBlur={()=>setFocused('')}
              />
            </View>

            {/* Bio */}
            <Text style={[s.label, {color:labelCol}]}>SHORT BIO</Text>
            <View style={[s.inputRow, s.bioRow, {
              backgroundColor:inputBg,
              borderColor: focused==='bio' ? focusBd : inputBd,
              alignItems:'flex-start', paddingTop:12,
            }]}>
              <TextInput
                style={[s.input, {color:textCol, height:80}]}
                value={bio} onChangeText={setBio}
                placeholder="Tell us a bit about yourself..."
                placeholderTextColor={mutedCol}
                multiline numberOfLines={3}
                onFocus={()=>setFocused('bio')} onBlur={()=>setFocused('')}
              />
            </View>

            {/* Info row */}
            <View style={[s.infoBox, {backgroundColor:isDark?'rgba(163,230,53,0.06)':'rgba(99,102,241,0.06)',borderColor:isDark?'rgba(163,230,53,0.18)':'rgba(99,102,241,0.18)'}]}>
              <Text style={{fontSize:12,color:isDark?'rgba(163,230,53,0.80)':'#6366F1',lineHeight:18}}>
                Your personal information is stored securely on your device and never shared with third parties.
              </Text>
            </View>

            {/* Save button — gradient pill, same pattern used app-wide
                (indigo→purple in dark mode, pink→magenta in light mode) */}
            <TouchableOpacity style={{borderRadius:27,overflow:'hidden',marginBottom:12}} onPress={handleSave} activeOpacity={0.85}>
              <LinearGradient
                colors={isDark ? ['#4F46E5','#7C3AED','#9B35C5'] : ['#E890C8','#D468A8','#C060C0']}
                start={{x:0,y:0}} end={{x:1,y:0}}
                style={{height:54,alignItems:'center',justifyContent:'center'}}>
                <Text style={{color:'#FFFFFF',fontSize:16,fontWeight:'800'}}>Save Changes</Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* Cancel */}
            <TouchableOpacity
              style={{height:50,borderRadius:27,borderWidth:1.5,borderColor:isDark?'rgba(255,255,255,0.15)':'rgba(0,0,0,0.12)',alignItems:'center',justifyContent:'center'}}
              onPress={() => navigation.goBack()} activeOpacity={0.75}>
              <Text style={{fontSize:15,fontWeight:'700',color:mutedCol}}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Custom rounded alert — rendered above all other content */}
      {alertNode}
    </ScreenWrapper>
  );
}

const s = StyleSheet.create({
  header:      {flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingTop:8,paddingBottom:12},
  backBtn:     {width:38,height:38,borderRadius:12,borderWidth:1,alignItems:'center',justifyContent:'center'},
  title:       {fontSize:18,fontWeight:'800',letterSpacing:-0.3},
  avatarSection:{alignItems:'center',paddingVertical:20},
  avatarWrap:  {width:88,height:88,borderRadius:44,alignItems:'center',justifyContent:'center',marginBottom:10,position:'relative'},
  avatarClip:  {...StyleSheet.absoluteFillObject,borderRadius:44,overflow:'hidden',alignItems:'center',justifyContent:'center'},
  avatarImg:   {width:88,height:88,borderRadius:44},
  avatarLoading:{...StyleSheet.absoluteFillObject,backgroundColor:'rgba(0,0,0,0.45)',alignItems:'center',justifyContent:'center',borderRadius:44},
  avatarTxt:   {fontSize:30,fontWeight:'800'},
  cameraBtn:   {position:'absolute',bottom:-2,right:-2,width:32,height:32,borderRadius:16,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:'rgba(128,128,128,0.20)'},
  avatarHint:  {fontSize:12,fontWeight:'500'},
  form:        {paddingHorizontal:20},
  label:       {fontSize:10,fontWeight:'800',letterSpacing:1.2,textTransform:'uppercase',marginBottom:8},
  inputRow:    {flexDirection:'row',alignItems:'center',height:54,borderRadius:27,borderWidth:1.5,paddingHorizontal:18,gap:12,marginBottom:16},
  bioRow:      {height:'auto',borderRadius:16},
  input:       {flex:1,fontSize:15,height:'100%'},
  infoBox:     {borderRadius:14,borderWidth:1,padding:12,marginBottom:20},
});