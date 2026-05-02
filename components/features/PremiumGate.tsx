import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface PremiumGateProps {
  visible: boolean;
  onClose: () => void;
  feature: string;
  description: string;
  iconName?: keyof typeof Ionicons.glyphMap;
}

export function PremiumGate({
  visible,
  onClose,
  feature,
  description,
  iconName = 'diamond-outline',
}: PremiumGateProps) {
  const [notified, setNotified] = useState(false);

  const handleNotifyMe = () => {
    // For MVP, just show confirmation. Phase 2 will store interest flag.
    setNotified(true);
  };

  const handleClose = () => {
    setNotified(false);
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={handleClose}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name={iconName} size={48} color={Colors.premium} />
        </View>

        <Text style={styles.title}>{feature}</Text>
        <Text style={styles.description}>{description}</Text>

        <View style={styles.premiumBanner}>
          <Ionicons name="star" size={18} color={Colors.premium} />
          <Text style={styles.premiumText}>Coming with BabyBloom Premium</Text>
        </View>

        {notified ? (
          <View style={styles.confirmedContainer}>
            <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
            <Text style={styles.confirmedText}>
              We'll let you know when it's available!
            </Text>
          </View>
        ) : (
          <Button
            title="Notify Me"
            onPress={handleNotifyMe}
            variant="primary"
            style={styles.notifyButton}
          />
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.premiumBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    ...Typography.h2,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  premiumBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.premiumBackground,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 24,
    gap: 8,
  },
  premiumText: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.premium,
  },
  notifyButton: {
    width: '100%',
  },
  confirmedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  confirmedText: {
    ...Typography.body,
    color: Colors.success,
    fontWeight: '600',
  },
});
