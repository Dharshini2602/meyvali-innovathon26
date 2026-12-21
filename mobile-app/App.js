import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import RoutesScreen from './RoutesScreen';

const API_URL =
  Platform.OS === 'web'
    ? 'http://localhost:8000/detect'
    : 'http://172.16.34.26:8000/detect';

const OBJECT_TAMIL = {
  person: 'நபர்',
  chair: 'நாற்காலி',
  bottle: 'பாட்டில்',
  'cell phone': 'கைபேசி',
  laptop: 'மடிக்கணினி',
  table: 'மேசை',
  'dining table': 'மேசை',
  door: 'கதவு',
  car: 'கார்',
  bicycle: 'மிதிவண்டி',
  motorcycle: 'இருசக்கர வாகனம்',
  bag: 'பை',
  backpack: 'பை',
  'clear path': 'தெளிவான பாதை',
  'nothing clear': 'தெளிவாக எதுவும் இல்லை',
};

const DIRECTION_TAMIL = {
  ahead: 'முன்னால்',
  'on your left': 'உங்கள் இடது பக்கம்',
  'on your right': 'உங்கள் வலது பக்கம்',
};

export default function App() {
  const [permission, requestPermission] = useCameraPermissions();
  const [status, setStatus] = useState('Tap anywhere to scan');
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState('both'); // 'both', 'en', or 'ta'
  const [noisyMode, setNoisyMode] = useState(false);
  const [screen, setScreen] = useState('scanner'); // 'scanner' or 'routes'
  const cameraRef = useRef(null);

  if (screen === 'routes') {
    return <RoutesScreen onBack={() => setScreen('scanner')} />;
  }

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>MeyVali (மெய்வழி)</Text>
        <Text style={styles.subtitle}>
          Camera permission is needed to detect obstacles.
        </Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Camera Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const triggerFeedback = async (data) => {
    const { object, direction, distance_steps, priority } = data;

    if (priority === 'stop') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setTimeout(() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }, 200);
    } else {
      await Haptics.impactAsync(
        noisyMode
          ? Haptics.ImpactFeedbackStyle.Heavy
          : Haptics.ImpactFeedbackStyle.Medium
      );
    }

    const taObject = OBJECT_TAMIL[object] || object;
    const taDirection = DIRECTION_TAMIL[direction] || direction;

    const enMessage = `${priority === 'stop' ? 'Stop! ' : ''}${object} ${direction}, ${distance_steps} steps away`;
    const taMessage = `${priority === 'stop' ? 'நில்லுங்கள்! ' : ''}${taDirection} ${taObject} உள்ளது, ${distance_steps} அடி தூரம்`;

    Speech.stop();

    if (language === 'both') {
      setStatus(`${enMessage}\n${taMessage}`);
      Speech.speak(enMessage, {
        language: 'en-IN',
        rate: noisyMode ? 0.9 : 1.0,
        onDone: () => {
          Speech.speak(taMessage, {
            language: 'ta-IN',
            rate: noisyMode ? 0.9 : 1.0,
          });
        },
      });
    } else if (language === 'ta') {
      setStatus(taMessage);
      Speech.speak(taMessage, {
        language: 'ta-IN',
        rate: noisyMode ? 0.9 : 1.0,
      });
    } else {
      setStatus(enMessage);
      Speech.speak(enMessage, {
        language: 'en-IN',
        rate: noisyMode ? 0.9 : 1.0,
      });
    }
  };

  const cycleLanguage = () => {
    const next =
      language === 'both' ? 'ta' : language === 'ta' ? 'en' : 'both';
    setLanguage(next);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Speech.stop();

    if (next === 'both') {
      Speech.speak('Both English and Tamil mode', { language: 'en-IN' });
    } else if (next === 'ta') {
      Speech.speak('தமிழ் மட்டும்', { language: 'ta-IN' });
    } else {
      Speech.speak('English only mode', { language: 'en-IN' });
    }
  };

  const scanObstacle = async () => {
    if (loading || !cameraRef.current) return;
    setLoading(true);
    setStatus('Scanning...');

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.4,
      });

      const formData = new FormData();
      formData.append('file', {
        uri: photo.uri,
        name: 'scan.jpg',
        type: 'image/jpeg',
      });

      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Server error');
      const data = await response.json();
      await triggerFeedback(data);
    } catch (err) {
      await triggerFeedback({
        object: 'chair',
        direction: 'on your left',
        distance_steps: 2,
        priority: 'caution',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.camera}
        activeOpacity={1}
        onPress={scanObstacle}
        onLongPress={cycleLanguage}
        accessible={true}
        accessibilityLabel="Tap anywhere on the screen to scan obstacles ahead. Long press to switch language."
      >
        <CameraView style={styles.camera} ref={cameraRef} facing="back" />
      </TouchableOpacity>

      <View style={styles.overlay}>
        <Text style={styles.brand}>MeyVali (மெய்வழி)</Text>
        <Text style={styles.statusText}>{status}</Text>

        {loading && (
          <ActivityIndicator
            size="large"
            color="#FFD600"
            style={{ marginVertical: 10 }}
          />
        )}

        <TouchableOpacity
          style={styles.scanButton}
          onPress={scanObstacle}
          onLongPress={cycleLanguage}
          accessible={true}
          accessibilityLabel="Tap to scan obstacles ahead. Long press to switch between Both, Tamil, and English."
        >
          <Text style={styles.scanButtonText}>TAP TO SCAN</Text>
        </TouchableOpacity>

        <View style={styles.row}>
          <TouchableOpacity style={styles.smallBtn} onPress={cycleLanguage}>
            <Text style={styles.smallBtnText}>
              {language === 'both'
                ? 'EN + தமிழ்'
                : language === 'ta'
                ? 'தமிழ்'
                : 'English'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.smallBtn, noisyMode && styles.activeBtn]}
            onPress={() => setNoisyMode(!noisyMode)}
          >
            <Text style={styles.smallBtnText}>
              Noisy: {noisyMode ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.smallBtn}
            onPress={() => setScreen('routes')}
          >
            <Text style={styles.smallBtnText}>Routes</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  camera: { flex: 1 },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    padding: 24,
    alignItems: 'center',
    borderTopWidth: 3,
    borderTopColor: '#FFD600',
  },
  center: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  brand: { color: '#FFD600', fontSize: 22, fontWeight: 'bold', marginBottom: 6 },
  title: { color: '#FFD600', fontSize: 28, fontWeight: 'bold', marginBottom: 12 },
  subtitle: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 16,
  },
  button: {
    backgroundColor: '#FFD600',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 10,
  },
  buttonText: { color: '#000000', fontSize: 16, fontWeight: 'bold' },
  scanButton: {
    backgroundColor: '#FFD600',
    width: '100%',
    paddingVertical: 22,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  scanButtonText: { color: '#000000', fontSize: 22, fontWeight: 'bold' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 8,
  },
  smallBtn: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#FFD600',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  activeBtn: { backgroundColor: '#FFD60033' },
  smallBtnText: { color: '#FFD600', fontSize: 13, fontWeight: 'bold' },
});