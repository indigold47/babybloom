import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PREMIUM_PRICE_LABEL } from '@/constants/premium';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface PremiumBannerProps {
  onPress: () => void;
}

export function PremiumBanner({ onPress }: PremiumBannerProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={styles.banner}
    >
      <View style={styles.iconCircle}>
        <Ionicons name="sparkles" size={22} color={Colors.premium} />
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.title}>Unlock BabyBloom Premium</Text>
        <Text style={styles.subtitle}>
          AI activities, custom meal plans, and more · {PREMIUM_PRICE_LABEL}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.premium} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 14,
    borderRadius: 16,
    backgroundColor: Colors.premiumBackground,
    borderWidth: 1,
    borderColor: Colors.premium + '55',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: Colors.premium + '33',
  },
  textWrap: {
    flex: 1,
  },
  title: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '700',
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
