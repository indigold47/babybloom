import React, { useState, useEffect } from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import { Colors } from '@/constants/colors';

interface VoiceInputButtonProps {
  onTranscript: (text: string) => void;
  onStart?: () => void;
  onStop?: () => void;
}

export function VoiceInputButton({
  onTranscript,
  onStart,
  onStop,
}: VoiceInputButtonProps) {
  const [isRecording, setIsRecording] = useState(false);

  useSpeechRecognitionEvent('start', () => setIsRecording(true));
  useSpeechRecognitionEvent('end', () => {
    setIsRecording(false);
    onStop?.();
  });
  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results?.[0]?.transcript;
    if (text && event.isFinal) {
      onTranscript(text);
    }
  });
  useSpeechRecognitionEvent('error', (event) => {
    setIsRecording(false);
    onStop?.();
    Alert.alert(
      'Speech recognition failed',
      event.message ?? 'Please try again or type your entry.'
    );
  });

  // Safety: make sure recognition stops if the component unmounts mid-recording.
  useEffect(() => {
    return () => {
      if (isRecording) {
        ExpoSpeechRecognitionModule.stop();
      }
    };
  }, [isRecording]);

  const handleStart = async () => {
    try {
      const result =
        await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!result.granted) {
        Alert.alert(
          'Permission required',
          'Please allow microphone and speech recognition access in Settings to dictate entries.'
        );
        return;
      }
      onStart?.();
      ExpoSpeechRecognitionModule.start({
        lang: 'en-US',
        interimResults: false,
        continuous: true,
      });
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      Alert.alert('Could not start recording', 'Please try again.');
    }
  };

  const handleStop = () => {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch (err) {
      console.error('Failed to stop speech recognition:', err);
    }
  };

  const handlePress = () => {
    if (isRecording) handleStop();
    else handleStart();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.7}
      style={[styles.button, isRecording && styles.buttonActive]}
    >
      {isRecording ? (
        <ActivityIndicator color={Colors.textOnPrimary} />
      ) : (
        <Ionicons name="mic" size={22} color={Colors.primary} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: {
    backgroundColor: Colors.error,
    borderColor: Colors.error,
  },
});
