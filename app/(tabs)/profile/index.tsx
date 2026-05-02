import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Application from 'expo-application';
import { useAuthStore } from '@/stores/authStore';
import { useBabyStore } from '@/stores/babyStore';
import { ActiveBabyCard } from '@/components/features/ActiveBabyCard';
import { BabySwitcher } from '@/components/features/BabySwitcher';
import { SettingRow } from '@/components/features/SettingRow';
import { PremiumBanner } from '@/components/features/PremiumBanner';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

type Units = 'imperial' | 'metric';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuthStore();
  const { babies, activeBaby, activeBabyId, setActiveBaby, updateBaby } =
    useBabyStore();

  const units: Units = (activeBaby?.preferred_units as Units) ?? 'imperial';

  const handleUnitsChange = async (next: Units) => {
    if (!activeBaby || next === units) return;
    await updateBaby(activeBaby.id, { preferred_units: next });
  };

  const handleSignOut = () => {
    Alert.alert('Sign out?', 'You can sign back in at any time.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
        },
      },
    ]);
  };

  const handleFeedback = () => {
    Linking.openURL(
      'mailto:hello@babybloom.app?subject=BabyBloom%20Feedback'
    ).catch(() => {
      Alert.alert('Could not open mail app', 'Please email hello@babybloom.app');
    });
  };

  const handleRate = () => {
    // MVP: placeholder. Post-launch: use StoreReview.requestReview()
    Alert.alert('Rate the App', 'Thanks! The store listing opens once the app is live.');
  };

  const handlePrivacy = () => {
    Linking.openURL('https://babybloom.app/privacy').catch(() => {});
  };

  const handleTerms = () => {
    Linking.openURL('https://babybloom.app/terms').catch(() => {});
  };

  const handleChangePassword = () => {
    Alert.alert(
      'Change password',
      'Password reset link will be sent to your email.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send',
          onPress: () => {
            // MVP: placeholder. Post-launch: supabase.auth.resetPasswordForEmail
            Alert.alert('Check your email', 'A reset link has been sent.');
          },
        },
      ]
    );
  };

  const version = `${Application.nativeApplicationVersion ?? '1.0.0'} (${
    Application.nativeBuildVersion ?? '1'
  })`;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.header}>Profile</Text>

        {babies.length > 1 && (
          <BabySwitcher
            babies={babies}
            activeBabyId={activeBabyId}
            onSelect={setActiveBaby}
            onAddAnother={() => router.push('/(onboarding)/baby-profile')}
          />
        )}

        {activeBaby && (
          <ActiveBabyCard
            baby={activeBaby}
            onEdit={() => router.push('/(tabs)/profile/edit-baby')}
          />
        )}

        {babies.length <= 1 && (
          <View style={styles.addAnotherWrap}>
            <SettingRow
              icon="person-add-outline"
              label="Add Another Child"
              onPress={() => router.push('/(onboarding)/baby-profile')}
            />
          </View>
        )}

        <PremiumBanner
          onPress={() => router.push('/(tabs)/profile/paywall')}
        />

        <Section title="PREFERENCES">
          <View style={styles.unitsRow}>
            <Text style={styles.unitsLabel}>Units</Text>
            <View style={styles.unitsControl}>
              <SegmentedControl<Units>
                options={[
                  { label: 'Imperial', value: 'imperial' },
                  { label: 'Metric', value: 'metric' },
                ]}
                value={units}
                onChange={handleUnitsChange}
              />
            </View>
          </View>
          <SettingRow
            icon="refresh-outline"
            label="Daily refreshes"
            value="3/day (free)"
          />
        </Section>

        <Section title="ACCOUNT">
          <SettingRow
            icon="mail-outline"
            label="Email"
            value={user?.email ?? '—'}
          />
          <SettingRow
            icon="key-outline"
            label="Change Password"
            onPress={handleChangePassword}
          />
          <SettingRow
            icon="log-out-outline"
            label="Sign Out"
            onPress={handleSignOut}
            destructive
          />
        </Section>

        <Section title="ABOUT">
          <SettingRow icon="information-circle-outline" label="Version" value={version} />
          <SettingRow icon="star-outline" label="Rate the App" onPress={handleRate} />
          <SettingRow icon="chatbox-outline" label="Send Feedback" onPress={handleFeedback} />
          <SettingRow
            icon="shield-checkmark-outline"
            label="Privacy Policy"
            onPress={handlePrivacy}
          />
          <SettingRow
            icon="document-text-outline"
            label="Terms of Service"
            onPress={handleTerms}
          />
        </Section>

        <Text style={styles.footer}>
          Made with 💛 for tiny humans.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 48,
  },
  header: {
    ...Typography.h1,
    color: Colors.text,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  addAnotherWrap: {
    borderRadius: 12,
    overflow: 'hidden',
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '700',
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  sectionContent: {
    borderRadius: 12,
    overflow: 'hidden',
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  unitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: Colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.borderLight,
  },
  unitsLabel: {
    ...Typography.body,
    color: Colors.text,
    flex: 1,
  },
  unitsControl: {
    width: 180,
  },
  footer: {
    ...Typography.caption,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: 16,
  },
});
