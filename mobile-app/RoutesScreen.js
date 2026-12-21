import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';

const FALLBACK_ROUTES = [
  {
    id: 'main-gate-to-auditorium',
    from: 'Main Gate',
    to: 'Auditorium',
    accessible: {
      distance_m: 180,
      steps: [
        {
          arrow: '↑',
          en: 'Walk straight 60m along the smooth ramp path.',
          ta: 'சாய்வுப் பாதையில் நேராக 60 மீட்டர் நடக்கவும்.',
        },
        {
          arrow: '→',
          en: 'Turn right at the tactile paving near the library.',
          ta: 'நூலகம் அருகே வலது பக்கம் திரும்பவும்.',
        },
        {
          arrow: '↑',
          en: 'Continue 90m past the elevator lobby.',
          ta: 'லிப்ட் பகுதியைத் தாண்டி 90 மீட்டர் செல்லவும்.',
        },
        {
          arrow: '←',
          en: 'Auditorium entrance is on your left (step-free ramp).',
          ta: 'ஆடிட்டோரியம் நுழைவாயில் உங்கள் இடது பக்கம் உள்ளது.',
        },
      ],
      hazards: ['No stairs', 'Shaded path', 'Tactile tiles available'],
    },
    shortest: {
      distance_m: 120,
      steps: [
        {
          arrow: '↑',
          en: 'Walk straight 50m to the central stairs.',
          ta: 'மையப் படிக்கட்டுகள் வரை நேராக 50 மீட்டர் நடக்கவும்.',
        },
        {
          arrow: '▲',
          en: 'Climb 18 steps to the upper courtyard.',
          ta: '18 படிகள் ஏறி மேல் முற்றத்திற்குச் செல்லவும்.',
        },
        {
          arrow: '←',
          en: 'Turn left and walk 70m to the Auditorium.',
          ta: 'இடது பக்கம் திரும்பி 70 மீட்டர் நடக்கவும்.',
        },
      ],
      hazards: ['18 stairs', 'Uneven paving near courtyard'],
    },
  },
];

export default function RoutesScreen({ onBack }) {
  const [mode, setMode] = useState('accessible'); // 'accessible' or 'shortest'
  const [stepIndex, setStepIndex] = useState(0);
  const [largeText, setLargeText] = useState(true); // Low-vision default ON
  const [reported, setReported] = useState(false);

  const route = FALLBACK_ROUTES[0];
  const active = route[mode];
  const currentStep = active.steps[stepIndex];

  const speakStep = (stepObj, index) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Speech.stop();
    const enText = `Step ${index + 1} of ${active.steps.length}. ${stepObj.en}`;
    Speech.speak(enText, {
      language: 'en-IN',
      onDone: () => Speech.speak(stepObj.ta, { language: 'ta-IN' }),
    });
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setStepIndex(0);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const goNext = () => {
    const nextIdx = (stepIndex + 1) % active.steps.length;
    setStepIndex(nextIdx);
    speakStep(active.steps[nextIdx], nextIdx);
  };

  const goPrev = () => {
    const prevIdx = (stepIndex - 1 + active.steps.length) % active.steps.length;
    setStepIndex(prevIdx);
    speakStep(active.steps[prevIdx], prevIdx);
  };

  const reportHazard = () => {
    setReported(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Speech.stop();
    Speech.speak('Hazard reported ahead. Thank you for keeping MeyVali safe.', {
      language: 'en-IN',
    });
  };

  const fontSize = largeText ? 26 : 19;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>MeyVali Routes</Text>
      <Text style={styles.subtitle}>
        {route.from} → {route.to} • {active.distance_m}m
      </Text>

      {/* Mode + Text Size Controls */}
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'accessible' && styles.activeBtn]}
          onPress={() => switchMode('accessible')}
        >
          <Text style={styles.modeText}>Accessible</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeBtn, mode === 'shortest' && styles.activeBtn]}
          onPress={() => switchMode('shortest')}
        >
          <Text style={styles.modeText}>Shortest</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.sizeBtn}
          onPress={() => setLargeText(!largeText)}
        >
          <Text style={styles.modeText}>{largeText ? 'A-' : 'A+'}</Text>
        </TouchableOpacity>
      </View>

      {/* High-Contrast Low-Vision Step Card */}
      <View style={styles.stepCard}>
        <Text style={styles.stepCounter}>
          STEP {stepIndex + 1} OF {active.steps.length}
        </Text>
        <Text style={styles.bigArrow}>{currentStep.arrow}</Text>
        <Text style={[styles.stepEn, { fontSize }]}>{currentStep.en}</Text>
        <Text style={[styles.stepTa, { fontSize: fontSize - 3 }]}>
          {currentStep.ta}
        </Text>
      </View>

      {/* Big Prev / Next Step Buttons */}
      <View style={styles.row}>
        <TouchableOpacity style={styles.navBtn} onPress={goPrev}>
          <Text style={styles.navText}>← PREV</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={goNext}>
          <Text style={styles.navText}>NEXT →</Text>
        </TouchableOpacity>
      </View>

      {/* High-Contrast Accessibility Notes */}
      <View style={styles.notesBox}>
        {active.hazards.map((h, i) => (
          <Text
            key={i}
            style={[
              styles.noteText,
              mode === 'shortest' && styles.hazardText,
            ]}
          >
            {mode === 'shortest' ? '⚠ ' : '✓ '}
            {h}
          </Text>
        ))}
      </View>

      <TouchableOpacity
        style={styles.primaryBtn}
        onPress={() => speakStep(currentStep, stepIndex)}
      >
        <Text style={styles.primaryText}>READ STEP (EN + தமிழ்)</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.dangerBtn} onPress={reportHazard}>
        <Text style={styles.dangerText}>
          {reported ? 'HAZARD REPORTED' : 'REPORT HAZARD'}
        </Text>
      </TouchableOpacity>

      {onBack && (
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backText}>BACK TO SCANNER</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  content: { padding: 20, paddingTop: 36, paddingBottom: 40 },
  title: { color: '#FFD600', fontSize: 30, fontWeight: 'bold', textAlign: 'center' },
  subtitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
  },
  row: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  modeBtn: {
    flex: 1,
    borderWidth: 3,
    borderColor: '#FFD600',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  sizeBtn: {
    width: 68,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  activeBtn: { backgroundColor: '#FFD60033' },
  modeText: { color: '#FFD600', fontSize: 18, fontWeight: 'bold' },
  stepCard: {
    backgroundColor: '#111111',
    borderRadius: 16,
    padding: 24,
    borderWidth: 4,
    borderColor: '#FFD600',
    alignItems: 'center',
    marginBottom: 14,
  },
  stepCounter: {
    color: '#FFD600',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 6,
  },
  bigArrow: {
    color: '#FFD600',
    fontSize: 72,
    fontWeight: 'bold',
    marginVertical: 4,
  },
  stepEn: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  stepTa: {
    color: '#FFD600',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  navBtn: {
    flex: 1,
    backgroundColor: '#222222',
    borderWidth: 3,
    borderColor: '#FFD600',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  navText: { color: '#FFD600', fontSize: 20, fontWeight: 'bold' },
  notesBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 14,
  },
  noteText: { color: '#00E676', fontSize: 16, fontWeight: 'bold' },
  hazardText: { color: '#FF5252' },
  primaryBtn: {
    backgroundColor: '#FFD600',
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryText: { color: '#000000', fontSize: 20, fontWeight: 'bold' },
  dangerBtn: {
    borderWidth: 3,
    borderColor: '#FF5252',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  dangerText: { color: '#FF5252', fontSize: 18, fontWeight: 'bold' },
  backBtn: {
    borderWidth: 2,
    borderColor: '#FFD600',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  backText: { color: '#FFD600', fontSize: 18, fontWeight: 'bold' },
});