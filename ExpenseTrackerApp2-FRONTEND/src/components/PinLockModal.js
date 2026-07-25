import React, {useState, useEffect, useRef} from 'react';
import {View, Text, TouchableOpacity, StyleSheet, Modal, Animated} from 'react-native';
import {setPinLock, verifyPinLock} from '../utils/pinLock';

const KEYS = ['1','2','3','4','5','6','7','8','9','', '0','⌫'];

// mode="setup"  — create a new PIN, then confirm it, then saves and calls onSuccess()
// mode="verify" — enter the existing PIN; onSuccess() only fires once it matches
export default function PinLockModal({visible, mode = 'verify', isDark = true, onClose, onSuccess}) {
  const [stage, setStage]     = useState('enter'); // 'enter' | 'confirm' (setup only)
  const [pin, setPin]         = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [error, setError]     = useState('');
  const shakeX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setStage('enter');
      setPin('');
      setFirstPin('');
      setError('');
    }
  }, [visible]);

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeX, {toValue: 8,  duration: 50, useNativeDriver: true}),
      Animated.timing(shakeX, {toValue: -8, duration: 50, useNativeDriver: true}),
      Animated.timing(shakeX, {toValue: 8,  duration: 50, useNativeDriver: true}),
      Animated.timing(shakeX, {toValue: 0,  duration: 50, useNativeDriver: true}),
    ]).start();
  };

  const handleComplete = async (fullPin) => {
    if (mode === 'verify') {
      const ok = await verifyPinLock(fullPin);
      if (ok) {
        onSuccess();
      } else {
        setError('Incorrect PIN');
        shake();
        setTimeout(() => setPin(''), 300);
      }
      return;
    }

    // mode === 'setup'
    if (stage === 'enter') {
      setFirstPin(fullPin);
      setPin('');
      setStage('confirm');
      return;
    }
    // stage === 'confirm'
    if (fullPin === firstPin) {
      await setPinLock(fullPin);
      onSuccess();
    } else {
      setError("PINs don't match — try again");
      shake();
      setTimeout(() => { setPin(''); setFirstPin(''); setStage('enter'); }, 400);
    }
  };

  const press = (key) => {
    if (key === '') return;
    setError('');
    if (key === '⌫') { setPin(p => p.slice(0, -1)); return; }
    if (pin.length >= 4) return;
    const next = pin + key;
    setPin(next);
    if (next.length === 4) {
      setTimeout(() => handleComplete(next), 150);
    }
  };

  const bg       = isDark ? '#0F0F18' : '#FFFFFF';
  const titleCol = isDark ? '#F1F5F9' : '#0F172A';
  const subCol   = isDark ? 'rgba(255,255,255,0.45)' : '#64748B';
  const keyBg    = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
  const keyTxt   = isDark ? '#F1F5F9' : '#0F172A';
  const dotEmpty = isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)';
  const dotFull  = isDark ? '#A3E635' : '#6366F1';
  const errCol   = '#F87171';
  const cancelCol= isDark ? 'rgba(255,255,255,0.40)' : '#94A3B8';

  const title = mode === 'verify'
    ? 'Enter Your PIN'
    : stage === 'enter' ? 'Create a PIN' : 'Confirm Your PIN';
  const subtitle = mode === 'verify'
    ? 'Required before exporting your data'
    : stage === 'enter' ? 'Choose a 4-digit PIN to protect exports' : 'Enter it once more to confirm';

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={[s.overlay, {backgroundColor: isDark ? 'rgba(0,0,0,0.75)' : 'rgba(0,0,0,0.55)'}]}>
        <View style={[s.card, {backgroundColor: bg}]}>
          <Text style={[s.title, {color: titleCol}]}>{title}</Text>
          <Text style={[s.subtitle, {color: subCol}]}>{subtitle}</Text>

          <Animated.View style={[s.dotsRow, {transform: [{translateX: shakeX}]}]}>
            {[0, 1, 2, 3].map(i => (
              <View key={i} style={[s.dot, {
                backgroundColor: i < pin.length ? dotFull : 'transparent',
                borderColor: i < pin.length ? dotFull : dotEmpty,
              }]}/>
            ))}
          </Animated.View>

          <Text style={[s.err, {color: errCol, opacity: error ? 1 : 0}]}>{error || ' '}</Text>

          <View style={s.pad}>
            {KEYS.map((key, i) => (
              <TouchableOpacity
                key={i}
                style={[s.key, key === '' && {opacity: 0}]}
                onPress={() => press(key)}
                disabled={key === ''}
                activeOpacity={0.6}>
                <Text style={[s.keyTxt, {color: keyTxt}]}>{key}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={s.cancelBtn} onPress={onClose} activeOpacity={0.7}>
            <Text style={[s.cancelTxt, {color: cancelCol}]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  card:    {width: '84%', borderRadius: 24, paddingVertical: 28, paddingHorizontal: 20, alignItems: 'center'},
  title:   {fontSize: 18, fontWeight: '800', marginBottom: 4, textAlign: 'center'},
  subtitle:{fontSize: 12.5, textAlign: 'center', marginBottom: 20, paddingHorizontal: 8},

  dotsRow: {flexDirection: 'row', gap: 14, marginBottom: 8},
  dot:     {width: 14, height: 14, borderRadius: 7, borderWidth: 1.5},

  err:     {fontSize: 12, fontWeight: '600', marginBottom: 14},

  pad:     {flexDirection: 'row', flexWrap: 'wrap', width: 240, justifyContent: 'center'},
  key:     {width: 72, height: 60, alignItems: 'center', justifyContent: 'center'},
  keyTxt:  {fontSize: 22, fontWeight: '600'},

  cancelBtn: {marginTop: 12, height: 36, alignItems: 'center', justifyContent: 'center'},
  cancelTxt: {fontSize: 14, fontWeight: '600'},
});
