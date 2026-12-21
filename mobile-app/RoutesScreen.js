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
        'Walk straight 60 meters along the smooth ramp path.',
        'Turn right at the tactile paving near the library.',
        'Continue 90 meters past the elevator lobby.',
        'Auditorium entrance is on your left with a step-free ramp.',
      ],
      steps_ta: [
        'சாய்வுப் பாதையில் நேராக 60 மீட்டர் நடக்கவும்.',
        'நூலகம் அருகே வலது பக்கம் திரும்பவும்.',
        'லிப்ட் பகுதியைத் தாண்டி 90 மீட்டர் செல்லவும்.',
        'ஆடிட்டோரியம் நுழைவாயில் உங்கள் இடது பக்கம் உள்ளது.',
      ],
      hazards: ['No stairs', 'Shaded path', 'Tactile tiles available'],
    },
    shortest: {
      distance_m: 120,
      steps: [
        'Walk straight 50 meters to the central stairs.',
        'Climb 18 steps to the upper courtyard.',
        'Turn left and walk 70 meters to the Auditorium.',
      ],
      steps_ta: [
        'மையப் படிக்கட்டுகள் வரை நேராக 50 மீட்டர் நடக்கவும்.',
        '18 படிகள் ஏறி மேல் முற்றத்திற்குச் செல்லவும்.',
        'இடது பக்கம் திரும்பி 70 மீட்டர் நடக்கவும்.',
      ],
      hazards: ['18 stairs', 'Uneven paving near courtyard'],
    },
  },
];

export default function RoutesScreen({ onBack }) {
  const [mode, setMode] = useState('accessible'); // 'accessible' or 'shortest'
  const [reported, setReported] = useState(false);

  const route = FALLBACK_ROUTES[0];
  const active = route[mode];

  const speakRoute = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Speech.stop();
    const enText = `${mode} route from ${route.from} to ${route.to}. ${active.distance_m} meters. ${active.steps.join(' ')}`;
    const taText = active.steps_ta.join(' ');

    Speech.speak(enText, {
      language: 'en-IN',
      onDone: () => Speech.speak(taText, { language: 'ta-IN' }),
    });
  };

  const reportHazard = () => {
    setReported(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Speech.stop();
    Speech.speak('Hazard reported ahead. Thank you for helping keep MeyVali safe.', {
      language: 'en-IN',
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>MeyVali Routes</Text>
      <Text style={styles.subtitle}>
        {route.from} → {route.to}
      </Text>

      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'accessible' && styles.activeBtn]}
          onPress={() => setMode('accessible')}
        >
          <Text style={styles.modeText}>Accessible</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeBtn, mode === 'shortest' && styles.activeBtn]}
          onPress={() => setMode('shortest')}
        >
          <Text style={styles.modeText}>Shortest</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.card}>
        <Text style={styles.distance}>{active.distance_m} meters</Text>
        {active.steps.map((step, i) => (
          <Text key={i} style={styles.step}>
            {i + 1}. {step}
          </Text>
        ))}
        <Text style={styles.hazardLabel}>Notes:</Text>
        {active.hazards.map((h, i) => (
          <Text key={i} style={styles.hazard}>
            • {h}
          </Text>
        ))}
      </ScrollView>

      <TouchableOpacity style={styles.primaryBtn} onPress={speakRoute}>
        <Text style={styles.primaryText}>READ ROUTE (EN + தமிழ்)</Text>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000', padding: 20, paddingTop: 50 },
  title: { color: '#FFD600', fontSize: 26, fontWeight: 'bold', textAlign: 'center' },
  subtitle: { color: '#FFFFFF', fontSize: 16, textAlign: 'center', marginBottom: 16 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  modeBtn: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#FFD600',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  activeBtn: { backgroundColor: '#FFD60033' },
  modeText: { color: '#FFD600', fontSize: 16, fontWeight: 'bold' },
  card: {
    flex: 1,
    backgroundColor: '#111111',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FFD600',
    marginBottom: 14,
  },
  distance: { color: '#FFD600', fontSize: 20, fontWeight: 'bold', marginBottom: 10 },
  step: { color: '#FFFFFF', fontSize: 16, marginBottom: 10, lineHeight: 22 },
  hazardLabel: { color: '#FFD600', fontSize: 16, fontWeight: 'bold', marginTop: 8 },
  hazard: { color: '#CCCCCC', fontSize: 14, marginTop: 4 },
  primaryBtn: {
    backgroundColor: '#FFD600',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryText: { color: '#000000', fontSize: 18, fontWeight: 'bold' },
  dangerBtn: {
    borderWidth: 2,
    borderColor: '#FF5252',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  dangerText: { color: '#FF5252', fontSize: 16, fontWeight: 'bold' },
  backBtn: {
    borderWidth: 2,
    borderColor: '#FFD600',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  backText: { color: '#FFD600', fontSize: 16, fontWeight: 'bold' },
});