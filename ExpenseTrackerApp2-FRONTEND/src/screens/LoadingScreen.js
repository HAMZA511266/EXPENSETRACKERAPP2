import React, {useEffect, useRef} from 'react';
import {View, Text, StyleSheet, Animated, Easing} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {useApp} from '../context/AppContext';
import {GradientBackground} from '../utils/ThemeComponents';

// Shown for the brief moment AppContext is checking AsyncStorage for a saved
// JWT and, if found, verifying it against the server before deciding whether
// to land on Splash (no session) or Main (valid session restored).
//
// The card is a true 3D flip (front/back as two separate layers with
// backfaceVisibility:'hidden'), not a rotation trick on a single layer — that
// matters because past 90 degrees a single layer would show its own content
// mirrored, which reads as broken rather than as a card turning over.
// Both faces share one driving value, so the two little "hops" line up
// exactly with the two moments the card is edge-on mid-turn (90° and 270°),
// which is what makes the jump feel connected to the turn rather than a
// separate bounce layered on top.
const CARD_W = 116;
const CARD_H = 74;

export default function LoadingScreen({cycleDuration = 2200, style, loop = true}) {
  const {state} = useApp();
  const isDark = state.isDarkMode;

  const primary    = isDark ? '#A3E635' : '#7C3AED';
  const cardBg     = isDark ? '#0f1117' : 'rgba(255,255,255,0.26)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(17,17,17,0.08)';
  const textCol    = isDark ? 'rgba(255,255,255,0.95)' : 'rgba(20,16,14,0.88)';
  const numCol     = isDark ? 'rgba(255,255,255,0.55)' : 'rgba(20,16,14,0.45)';
  const labelCol   = isDark ? 'rgba(255,255,255,0.55)' : 'rgba(20,16,14,0.55)';
  const shadowCol  = isDark ? '#000000' : 'rgba(17,17,17,0.35)';

  const cycle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timing = Animated.timing(cycle, {
      toValue: 1,
      duration: cycleDuration,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    });
    // App-launch case: unknown duration, so keep spinning continuously.
    // Transition-overlay case: fixed duration, plays the flip exactly once,
    // landing on the back face right as the overlay itself disappears —
    // not a full 360° that would spin back around to the front again.
    const animation = loop ? Animated.loop(timing) : timing;
    animation.start();
    return () => animation.stop();
  }, []);

  // One shared driver for both faces' rotation and the jump — front and
  // back are the same physical card, so they must always agree on angle.
  // Looping: back starts 180° ahead so it faces away while front faces us,
  // and the pair completes a full 360° (front → back → front) each cycle.
  // One-shot: front only travels 0°→180° (ending edge-on/facing away) while
  // back travels 180°→360° (ending facing us) — the flip stops with the
  // back face showing, instead of continuing on around to the front again.
  const frontRotateY = cycle.interpolate({
    inputRange:  [0, 1],
    outputRange: loop ? ['0deg', '360deg'] : ['0deg', '180deg'],
  });
  const backRotateY = cycle.interpolate({
    inputRange:  [0, 1],
    outputRange: loop ? ['180deg', '540deg'] : ['180deg', '360deg'],
  });

  // Looping: peaks at 0.25 and 0.75 — the two instants the card is edge-on
  // (90°/270°) within a full 360°. One-shot: only one such instant exists
  // (90° into a 180° flip), at the midpoint.
  const jumpY = cycle.interpolate({
    inputRange:  loop ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1],
    outputRange: loop ? [0, -20,  0,   -20,  0] : [0, -20, 0],
  });

  // A touch of squash on the same beat(s) keeps the edge-on instant from
  // reading as the card simply vanishing.
  const scaleX = cycle.interpolate({
    inputRange:  loop ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1],
    outputRange: loop ? [1, 0.72, 1,   0.72, 1] : [1, 0.72, 1],
  });

  return (
    <GradientBackground isDarkMode={isDark} style={style}>
      <View style={styles.center}>
        <View style={styles.flipStage}>
          {/* FRONT face */}
          <Animated.View
            style={[
              styles.face,
              {
                backgroundColor: cardBg,
                borderColor: cardBorder,
                shadowColor: shadowCol,
                transform: [
                  {perspective: 1000},
                  {translateY: jumpY},
                  {scaleX},
                  {rotateY: frontRotateY},
                ],
              },
            ]}>
            <View style={styles.faceRow}>
              <View style={styles.chip} />
              <View style={styles.logoRow}>
                <View style={[styles.logoDot, {backgroundColor: primary}]} />
                <Text style={[styles.logoTxt, {color: textCol}]}>SpendWise</Text>
              </View>
            </View>
            <Text style={[styles.cardNum, {color: numCol}]}>{'•••• •••• •••• 4291'}</Text>
          </Animated.View>

          {/* BACK face — offset 180° from the front, so exactly one of the
              two is ever actually visible at a time. */}
          <Animated.View
            style={[
              styles.face,
              styles.faceBack,
              {
                backgroundColor: cardBg,
                borderColor: cardBorder,
                shadowColor: shadowCol,
                transform: [
                  {perspective: 1000},
                  {translateY: jumpY},
                  {scaleX},
                  {rotateY: backRotateY},
                ],
              },
            ]}>
            <View style={[styles.monogramRing, {borderColor: primary}]}>
              <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M4 17L7 9l4 6 4-11 5 13"
                  stroke={primary}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          </Animated.View>
        </View>

        <Text style={[styles.label, {color: labelCol}]}>Loading SpendWise...</Text>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  center:    {flex: 1, alignItems: 'center', justifyContent: 'center'},
  flipStage: {width: CARD_W, height: CARD_H, marginBottom: 22},
  face: {
    position: 'absolute',
    width: CARD_W, height: CARD_H,
    borderRadius: 14, borderWidth: 1,
    padding: 12,
    justifyContent: 'space-between',
    backfaceVisibility: 'hidden',
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.25, shadowRadius: 10,
    elevation: 6,
  },
  faceBack:    {alignItems: 'center', justifyContent: 'center', paddingVertical: 0},
  faceRow:     {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  chip:        {width: 16, height: 12, borderRadius: 3, backgroundColor: '#d4a84b'},
  logoRow:     {flexDirection: 'row', alignItems: 'center', gap: 4},
  logoDot:     {width: 5, height: 5, borderRadius: 2.5},
  logoTxt:     {fontSize: 9, fontWeight: '700', letterSpacing: 0.6},
  cardNum:     {fontSize: 10, letterSpacing: 1.4},
  monogramRing:{
    width: 40, height: 40, borderRadius: 20, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  label: {fontSize: 13, fontWeight: '600'},
});