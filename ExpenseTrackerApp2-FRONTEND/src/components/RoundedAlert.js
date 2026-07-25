import React, {useState} from 'react';
import {View, Text, Modal, TouchableOpacity, StyleSheet} from 'react-native';

// ─── Rounded, theme-aware replacement for the native Alert.alert ─────────────
// Matches the card used across ProfileScreen: rounded corners, dark/light
// background, accent-colored action text.
export function RoundedAlert({visible, icon, title, message, buttons, isDark}) {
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
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: {width: 0, height: 10},
    elevation: 12,
  },
  icon:    {fontSize: 34, textAlign: 'center', marginBottom: 8},
  title:   {fontSize: 17, fontWeight: '800', textAlign: 'center', marginBottom: 6},
  message: {fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 22},
  divider: {height: 1, marginHorizontal: -22},
  btnRow:  {flexDirection: 'row'},
  btn:     {flex: 1, paddingVertical: 15, alignItems: 'center', justifyContent: 'center'},
  btnText: {fontSize: 15, fontWeight: '600'},
});

// ─── Hook that drives the custom alert ───────────────────────────────────────
// Usage: const [showAlert, alertNode] = useAlert(isDark);
//        showAlert({icon, title, message, buttons});
//        return <>...{alertNode}</>
export function useAlert(isDark) {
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