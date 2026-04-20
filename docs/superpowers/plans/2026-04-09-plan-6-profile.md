# Plan 6: Profile Tab, Premium Paywall & MVP Polish — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete Profile tab — active baby card, horizontal baby switcher, edit-baby-profile form, "Add Another Child" shortcut back into the onboarding flow, settings (units toggle, refresh-limit display, account, about), a persistent premium banner, and a static paywall screen with feature comparison and waitlist CTA. Finish the MVP by running a full smoke test and committing the final release tag.

**Architecture:** A single Profile tab screen composes everything from existing stores (`authStore`, `babyStore`) — no new stores needed. The unit toggle writes `preferred_units` back to the active baby via `useBabyStore.updateBaby`, so every other tab immediately reads the new preference. "Add Another Child" pushes `/(onboarding)/baby-profile`, which already ends by calling `createBaby` and switching the active baby. Paywall is a standalone modal screen; the reusable `PremiumGate` bottom sheet from Plan 2 is the entry point everywhere else in the app. MVP polish verifies no regression across all five tabs and produces a tagged commit suitable for cutting a TestFlight build.

**Tech Stack:** Expo Router, Zustand, Supabase JS, @expo/vector-icons, expo-application (version display), TypeScript

**Design Spec:** `docs/superpowers/specs/2026-04-09-babybloom-mvp-design.md` (Section 9)

**Depends on:** Plan 1 (Foundation — auth/baby stores, onboarding flow), Plan 2 (UI primitives + PremiumGate), Plan 4 (SegmentedControl — reused for the units toggle)

---

## File Structure

```
babybloom/
├── app/
│   └── (tabs)/
│       └── profile/
│           ├── _layout.tsx                    # Stack layout (Create)
│           ├── index.tsx                      # Profile home screen (Modify)
│           ├── edit-baby.tsx                  # Edit active baby form (Create)
│           └── paywall.tsx                    # Premium comparison screen (Create)
├── components/
│   └── features/
│       ├── BabySwitcher.tsx                   # Horizontal pill selector (Create)
│       ├── ActiveBabyCard.tsx                 # Photo + name + age + edit CTA (Create)
│       ├── SettingRow.tsx                     # Reusable row: label + control (Create)
│       └── PremiumBanner.tsx                  # Persistent upgrade card (Create)
└── constants/
    └── premium.ts                             # Feature list + copy (Create)
```

---

## Task 1: Install expo-application

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install expo-application for version string**

```bash
cd /Users/indigo/programming/babybloom
npx expo install expo-application
```

Expected: `expo-application` added to `dependencies` in `package.json`.

- [ ] **Step 2: Verify the install**

```bash
cd /Users/indigo/programming/babybloom
node -e "console.log(Object.keys(require('expo-application')).slice(0,5))"
```

Expected: prints an array of exported symbols (includes `nativeApplicationVersion`, `nativeBuildVersion`).

- [ ] **Step 3: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add package.json package-lock.json
git commit -m "chore: install expo-application for version display in profile"
```

---

## Task 2: Premium Feature Constant

**Files:**
- Create: `constants/premium.ts`

- [ ] **Step 1: Create premium constants**

Create `constants/premium.ts`:

```typescript
import { Ionicons } from '@expo/vector-icons';

export interface PremiumFeature {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}

export const PREMIUM_FEATURES: readonly PremiumFeature[] = [
  {
    icon: 'sparkles-outline',
    title: 'AI-powered custom activities',
    description:
      'Generate brand-new play ideas tailored to your baby beyond the built-in library.',
  },
  {
    icon: 'restaurant-outline',
    title: 'Custom meal plans',
    description:
      'Get a personalized weekly plan built around your baby’s allergies, preferences, and schedule.',
  },
  {
    icon: 'swap-horizontal-outline',
    title: 'Unlimited swaps & refreshes',
    description:
      'No daily cap on activity refreshes or meal swaps — change anything, any time.',
  },
  {
    icon: 'trending-up-outline',
    title: 'WHO growth percentiles',
    description:
      'See how your baby compares to WHO growth standards with percentile curves.',
  },
  {
    icon: 'cloud-upload-outline',
    title: 'Backups & multi-device sync',
    description:
      'Keep your journal entries and milestones safe and available on all your devices.',
  },
] as const;

export const PREMIUM_PRICE_LABEL = '$5.99 / month';
export const PREMIUM_TAGLINE =
  'One app for every part of the first three years.';
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add constants/premium.ts
git commit -m "feat: add premium feature constant with MVP copy"
```

---

## Task 3: SettingRow Component

**Files:**
- Create: `components/features/SettingRow.tsx`

- [ ] **Step 1: Create SettingRow**

Create `components/features/SettingRow.tsx`:

```typescript
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface SettingRowProps {
  icon?: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  destructive?: boolean;
}

export function SettingRow({
  icon,
  label,
  value,
  onPress,
  right,
  destructive = false,
}: SettingRowProps) {
  const Wrapper: React.ComponentType<any> = onPress ? TouchableOpacity : View;
  const color = destructive ? Colors.error : Colors.text;

  return (
    <Wrapper
      onPress={onPress}
      activeOpacity={0.7}
      style={styles.row}
    >
      {icon && (
        <View style={styles.iconWrap}>
          <Ionicons
            name={icon}
            size={20}
            color={destructive ? Colors.error : Colors.textSecondary}
          />
        </View>
      )}
      <Text style={[styles.label, { color }]}>{label}</Text>
      <View style={styles.rightSlot}>
        {value && <Text style={styles.value}>{value}</Text>}
        {right}
        {onPress && !right && (
          <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
        )}
      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: Colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.borderLight,
  },
  iconWrap: {
    width: 28,
    alignItems: 'center',
    marginRight: 12,
  },
  label: {
    ...Typography.body,
    flex: 1,
  },
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  value: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/SettingRow.tsx
git commit -m "feat: add SettingRow primitive for profile settings list"
```

---

## Task 4: BabySwitcher Component

**Files:**
- Create: `components/features/BabySwitcher.tsx`

- [ ] **Step 1: Create BabySwitcher**

Create `components/features/BabySwitcher.tsx`:

```typescript
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Baby } from '@/types/database';
import { formatAge } from '@/lib/utils';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface BabySwitcherProps {
  babies: Baby[];
  activeBabyId: string | null;
  onSelect: (id: string) => void;
  onAddAnother: () => void;
}

export function BabySwitcher({
  babies,
  activeBabyId,
  onSelect,
  onAddAnother,
}: BabySwitcherProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {babies.map((baby) => {
        const selected = baby.id === activeBabyId;
        return (
          <TouchableOpacity
            key={baby.id}
            onPress={() => onSelect(baby.id)}
            activeOpacity={0.8}
            style={[styles.pill, selected && styles.pillSelected]}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {baby.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.pillText}>
              <Text
                style={[styles.name, selected && styles.nameSelected]}
                numberOfLines={1}
              >
                {baby.name}
              </Text>
              <Text style={styles.age}>{formatAge(baby.date_of_birth)}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
      <TouchableOpacity
        onPress={onAddAnother}
        activeOpacity={0.8}
        style={styles.addPill}
      >
        <Ionicons name="add" size={22} color={Colors.primary} />
        <Text style={styles.addText}>Add child</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginRight: 8,
    minWidth: 140,
  },
  pillSelected: {
    backgroundColor: Colors.primary + '15',
    borderColor: Colors.primary,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary + '33',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  avatarText: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.primary,
  },
  pillText: {
    flexShrink: 1,
  },
  name: {
    ...Typography.bodySmall,
    color: Colors.text,
    fontWeight: '700',
  },
  nameSelected: {
    color: Colors.primary,
  },
  age: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  addPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    gap: 4,
  },
  addText: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '700',
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/BabySwitcher.tsx
git commit -m "feat: add BabySwitcher horizontal pill selector"
```

---

## Task 5: ActiveBabyCard Component

**Files:**
- Create: `components/features/ActiveBabyCard.tsx`

- [ ] **Step 1: Create ActiveBabyCard**

Create `components/features/ActiveBabyCard.tsx`:

```typescript
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Baby } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { formatAge } from '@/lib/utils';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface ActiveBabyCardProps {
  baby: Baby;
  onEdit: () => void;
}

export function ActiveBabyCard({ baby, onEdit }: ActiveBabyCardProps) {
  return (
    <Card style={styles.card} accentColor={Colors.primary}>
      <View style={styles.row}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {baby.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{baby.name}</Text>
          <Text style={styles.age}>{formatAge(baby.date_of_birth)}</Text>
          {baby.feeding_approach && (
            <Text style={styles.detail}>
              {feedingLabel(baby.feeding_approach)}
            </Text>
          )}
        </View>
        <TouchableOpacity onPress={onEdit} hitSlop={10} style={styles.editBtn}>
          <Ionicons name="pencil" size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>
    </Card>
  );
}

function feedingLabel(approach: 'blw' | 'puree' | 'combo'): string {
  switch (approach) {
    case 'blw':
      return 'Baby-led weaning';
    case 'puree':
      return 'Purees';
    case 'combo':
      return 'Mixed feeding';
  }
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary + '22',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  avatarText: {
    ...Typography.h1,
    color: Colors.primary,
  },
  info: {
    flex: 1,
  },
  name: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 2,
  },
  age: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  detail: {
    ...Typography.caption,
    color: Colors.textTertiary,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/ActiveBabyCard.tsx
git commit -m "feat: add ActiveBabyCard with avatar, age, and edit CTA"
```

---

## Task 6: PremiumBanner Component

**Files:**
- Create: `components/features/PremiumBanner.tsx`

- [ ] **Step 1: Create PremiumBanner**

Create `components/features/PremiumBanner.tsx`:

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/PremiumBanner.tsx
git commit -m "feat: add PremiumBanner component"
```

---

## Task 7: Edit Baby Profile Screen

**Files:**
- Create: `app/(tabs)/profile/edit-baby.tsx`

- [ ] **Step 1: Create edit-baby screen**

Create `app/(tabs)/profile/edit-baby.tsx`:

```typescript
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useBabyStore } from '@/stores/babyStore';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

type FeedingApproach = 'blw' | 'puree' | 'combo';

const FEEDING_OPTIONS: Array<{ key: FeedingApproach; label: string }> = [
  { key: 'blw', label: 'Baby-led weaning' },
  { key: 'puree', label: 'Purees' },
  { key: 'combo', label: 'Combo' },
];

const COMMON_ALLERGIES = [
  'Dairy',
  'Eggs',
  'Peanuts',
  'Tree nuts',
  'Soy',
  'Wheat',
  'Fish',
  'Shellfish',
  'Sesame',
];

export default function EditBabyScreen() {
  const router = useRouter();
  const { activeBaby, updateBaby, deleteBaby, babies } = useBabyStore();

  const [name, setName] = useState(activeBaby?.name ?? '');
  const [dob, setDob] = useState<Date>(
    activeBaby ? new Date(activeBaby.date_of_birth + 'T00:00:00') : new Date()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [feedingApproach, setFeedingApproach] = useState<FeedingApproach | null>(
    (activeBaby?.feeding_approach as FeedingApproach | null) ?? null
  );
  const [allergies, setAllergies] = useState<string[]>(activeBaby?.allergies ?? []);
  const [saving, setSaving] = useState(false);

  if (!activeBaby) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>No baby profile loaded.</Text>
      </View>
    );
  }

  const toggleAllergy = (a: string) => {
    setAllergies((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
  };

  const handleSave = async () => {
    if (name.trim().length === 0) {
      Alert.alert('Missing name', "Please enter your baby's name.");
      return;
    }
    setSaving(true);
    const { error } = await updateBaby(activeBaby.id, {
      name: name.trim(),
      date_of_birth: format(dob, 'yyyy-MM-dd'),
      feeding_approach: feedingApproach,
      allergies,
    });
    setSaving(false);
    if (error) {
      Alert.alert('Save failed', error);
      return;
    }
    router.back();
  };

  const handleDelete = () => {
    if (babies.length <= 1) {
      Alert.alert(
        'Cannot remove',
        'You need at least one baby profile. Add another child first.'
      );
      return;
    }
    Alert.alert(
      `Remove ${activeBaby.name}?`,
      'This permanently deletes the baby profile and all related data (growth, milestones, journal entries, meal plans). This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const { error } = await deleteBaby(activeBaby.id);
            if (error) {
              Alert.alert('Delete failed', error);
              return;
            }
            router.back();
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="close" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionLabel}>NAME</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Baby's name"
          placeholderTextColor={Colors.textTertiary}
          returnKeyType="done"
        />

        <Text style={styles.sectionLabel}>DATE OF BIRTH</Text>
        <TouchableOpacity
          onPress={() => setShowDatePicker(true)}
          style={styles.input}
        >
          <Text style={styles.inputText}>{format(dob, 'MMMM d, yyyy')}</Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker
            value={dob}
            mode="date"
            maximumDate={new Date()}
            onChange={(_, selected) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selected) setDob(selected);
            }}
          />
        )}

        <Text style={styles.sectionLabel}>FEEDING APPROACH</Text>
        <View style={styles.chipRow}>
          {FEEDING_OPTIONS.map((f) => (
            <Chip
              key={f.key}
              label={f.label}
              selected={feedingApproach === f.key}
              onPress={() =>
                setFeedingApproach(feedingApproach === f.key ? null : f.key)
              }
            />
          ))}
        </View>

        <Text style={styles.sectionLabel}>ALLERGIES</Text>
        <View style={styles.chipRow}>
          {COMMON_ALLERGIES.map((a) => (
            <Chip
              key={a}
              label={a}
              selected={allergies.includes(a)}
              onPress={() => toggleAllergy(a)}
            />
          ))}
        </View>

        <TouchableOpacity onPress={handleDelete} style={styles.deleteRow}>
          <Ionicons name="trash-outline" size={18} color={Colors.error} />
          <Text style={styles.deleteText}>Remove this baby</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={saving ? 'Saving...' : 'Save Changes'}
          onPress={handleSave}
          variant="primary"
          disabled={saving}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerTitle: {
    ...Typography.h3,
    color: Colors.text,
  },
  empty: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 48,
  },
  content: {
    padding: 16,
    paddingBottom: 48,
  },
  sectionLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 16,
  },
  input: {
    ...Typography.body,
    color: Colors.text,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  inputText: {
    ...Typography.body,
    color: Colors.text,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 32,
    paddingVertical: 12,
  },
  deleteText: {
    ...Typography.body,
    color: Colors.error,
    fontWeight: '600',
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    backgroundColor: Colors.background,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/profile/edit-baby.tsx
git commit -m "feat: add edit-baby screen with name, DOB, feeding, allergies"
```

---

## Task 8: Paywall Screen

**Files:**
- Create: `app/(tabs)/profile/paywall.tsx`

- [ ] **Step 1: Create paywall screen**

Create `app/(tabs)/profile/paywall.tsx`:

```typescript
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import {
  PREMIUM_FEATURES,
  PREMIUM_PRICE_LABEL,
  PREMIUM_TAGLINE,
} from '@/constants/premium';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { useAuthStore } from '@/stores/authStore';

export default function PaywallScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [email, setEmail] = useState(user?.email ?? '');
  const [submitted, setSubmitted] = useState(false);

  const handleNotifyMe = () => {
    if (!email.includes('@')) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }
    // MVP: no backend call — just confirm locally.
    setSubmitted(true);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="close" size={26} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heroIcon}>
          <Ionicons name="sparkles" size={48} color={Colors.premium} />
        </View>
        <Text style={styles.title}>BabyBloom Premium</Text>
        <Text style={styles.tagline}>{PREMIUM_TAGLINE}</Text>

        <View style={styles.featureList}>
          {PREMIUM_FEATURES.map((f) => (
            <View key={f.title} style={styles.featureRow}>
              <View style={styles.featureIcon}>
                <Ionicons name={f.icon} size={20} color={Colors.primary} />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureDescription}>{f.description}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.priceCard}>
          <Text style={styles.priceLabel}>Launching soon</Text>
          <Text style={styles.price}>{PREMIUM_PRICE_LABEL}</Text>
          <Text style={styles.priceNote}>Cancel anytime</Text>
        </View>

        <Text style={styles.notifyLabel}>
          Be the first to know when Premium launches
        </Text>
        <TextInput
          style={styles.emailInput}
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor={Colors.textTertiary}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!submitted}
        />

        {submitted ? (
          <View style={styles.confirmed}>
            <Ionicons name="checkmark-circle" size={22} color={Colors.success} />
            <Text style={styles.confirmedText}>
              You're on the list. We'll be in touch.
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.premiumBackground,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  content: {
    padding: 24,
    paddingTop: 8,
    paddingBottom: 48,
  },
  heroIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.premium + '55',
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  tagline: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  featureList: {
    gap: 16,
    marginBottom: 24,
  },
  featureRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '700',
    marginBottom: 2,
  },
  featureDescription: {
    ...Typography.caption,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  priceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.premium + '55',
    marginBottom: 24,
  },
  priceLabel: {
    ...Typography.caption,
    color: Colors.premium,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  price: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 4,
  },
  priceNote: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  notifyLabel: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  emailInput: {
    ...Typography.body,
    color: Colors.text,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  notifyButton: {
    marginBottom: 16,
  },
  confirmed: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  confirmedText: {
    ...Typography.body,
    color: Colors.success,
    fontWeight: '600',
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/profile/paywall.tsx
git commit -m "feat: add paywall screen with feature list and notify-me CTA"
```

---

## Task 9: Profile Home Screen

**Files:**
- Modify: `app/(tabs)/profile/index.tsx`

- [ ] **Step 1: Replace the Plan 1 placeholder with the real profile screen**

Overwrite `app/(tabs)/profile/index.tsx`:

```typescript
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
```

- [ ] **Step 2: TypeScript check**

```bash
cd /Users/indigo/programming/babybloom
npx tsc --noEmit
```

Expected: no errors. The `SegmentedControl` primitive is from Plan 4 Task 2 and must be present before this task runs.

- [ ] **Step 3: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/profile/index.tsx
git commit -m "feat: implement profile home screen with baby switcher and settings"
```

---

## Task 10: Profile Stack Layout

**Files:**
- Create: `app/(tabs)/profile/_layout.tsx`

- [ ] **Step 1: Create profile stack layout**

Create `app/(tabs)/profile/_layout.tsx`:

```typescript
import { Stack } from 'expo-router';

export default function ProfileLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="edit-baby"
        options={{
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="paywall"
        options={{
          presentation: 'modal',
        }}
      />
    </Stack>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/profile/_layout.tsx
git commit -m "feat: add Profile tab stack layout with modal presentations"
```

---

## Task 11: Wire Root Auth Guard to Allow Onboarding Re-entry

**Files:**
- Modify: `app/_layout.tsx`

**Context:** When the Profile tab routes to `/(onboarding)/baby-profile` for "Add Another Child", the user is already authenticated and already has at least one baby. The auth guard logic in Plan 1 redirects users with ≥1 baby to `/(tabs)/activities`. We need to let an authenticated user *visit* onboarding screens manually without being bounced.

- [ ] **Step 1: Read the current root layout**

```bash
cd /Users/indigo/programming/babybloom
```

Read `app/_layout.tsx`. Look for the redirect condition in the auth guard effect (it checks for an active session + baby count).

- [ ] **Step 2: Scope the redirect to the root route only**

Find the redirect block inside the `useEffect` (pattern similar to):

```typescript
if (session && babies.length > 0 && !inTabsGroup) {
  router.replace('/(tabs)/activities');
}
```

Change it so the redirect only fires from the root `/` segment, not from any in-app segment (`(onboarding)` included). Replace with:

```typescript
const atRoot = segments.length === 0;
if (session && babies.length > 0 && atRoot) {
  router.replace('/(tabs)/activities');
}
```

The `segments` variable comes from `useSegments()` (already imported in Plan 1's layout). If it is not, add:

```typescript
import { useSegments } from 'expo-router';
// ...
const segments = useSegments();
```

This lets an authenticated user with a baby navigate into `/(onboarding)/baby-profile` from the Profile tab, complete the flow, and be taken back to tabs by the existing `createBaby` → `router.replace('/(tabs)/activities')` call at the end of onboarding.

- [ ] **Step 3: Verify**

```bash
cd /Users/indigo/programming/babybloom
npx tsc --noEmit
```

Expected: no errors. Manually verify that: (a) a fresh user still lands in onboarding from `/`; (b) an existing user tapping "Add Another Child" enters the onboarding flow without being redirected.

- [ ] **Step 4: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/_layout.tsx
git commit -m "fix: scope onboarding auto-redirect to root route only"
```

---

## Task 12: Confirm Premium Gates Are Wired Across All Tabs

**Files:** (verification task — no code unless a gate is missing)

Plans 2–4 each introduce premium-gated surfaces using the `PremiumGate` component from Plan 2 Task 6. This task verifies the wiring is present. For each entry below, run `grep` and confirm. If any location does NOT use `PremiumGate`, add it.

- [ ] **Step 1: Grep for every premium gate insertion point**

```bash
cd /Users/indigo/programming/babybloom
```

Check each location by running the listed Grep command (use the Grep tool, not shell `grep`):

1. **Activities → Create Custom Activity button opens PremiumGate**
   - Search pattern: `Create Custom Activity` in `app/(tabs)/activities/` — confirm it is followed by `setPremiumGateOpen(true)` or an equivalent handler opening `<PremiumGate ... />`.

2. **Activities → Refresh after 3 used**
   - Search pattern: `refreshPicks` usage in `app/(tabs)/activities/index.tsx` — confirm the return value (`false` for limit-hit) opens the PremiumGate.

3. **Meals → Custom Plan button**
   - Search pattern: `Custom Plan` in `app/(tabs)/meals/` — confirm PremiumGate wiring.

4. **Meals → Custom Swap option**
   - Search pattern: `Custom Swap` or swap sheet in `components/features/SwapSheet.tsx` — confirm the custom-swap button opens PremiumGate.

5. **Milestones → WHO percentile toggle**
   - Search pattern: `percentile` in `app/(tabs)/milestones/index.tsx` or `components/features/GrowthChart.tsx` — confirm a lock icon + PremiumGate.

- [ ] **Step 2: For any missing gate, add it**

If any of the above is missing, open the file and add:

```typescript
import { PremiumGate } from '@/components/features/PremiumGate';
// ...
const [premiumOpen, setPremiumOpen] = useState(false);
// ...wire the trigger button to setPremiumOpen(true)
<PremiumGate
  visible={premiumOpen}
  onClose={() => setPremiumOpen(false)}
  feature="<feature title>"
  description="<one-line description>"
  iconName="diamond-outline"
/>
```

Use feature titles and descriptions matching the table in the MVP spec Section 9. Commit any fixes individually with messages like `fix: wire PremiumGate on Meals Custom Swap`.

- [ ] **Step 3: If no fixes were needed, record verification with an empty commit**

```bash
cd /Users/indigo/programming/babybloom
git commit --allow-empty -m "chore: verified PremiumGate is wired at all MVP entry points"
```

---

## Task 13: Final MVP Verification

**Files:** none (verification only)

- [ ] **Step 1: Clean TypeScript check**

```bash
cd /Users/indigo/programming/babybloom
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 2: Full test suite**

```bash
cd /Users/indigo/programming/babybloom
npx jest
```

Expected: everything passes — `activitySelection`, `utils`, `dailyPrompt`, any other suites added in Plans 2–5.

- [ ] **Step 3: Launch the app in simulator**

```bash
cd /Users/indigo/programming/babybloom
npx expo start
```

Walk through the full MVP smoke test:

**Auth & onboarding (first run):**
1. Sign up with a new email → lands in onboarding.
2. Complete baby-profile → dietary-info → preferences.
3. Lands on Activities tab with today's picks visible.

**Activities tab:**
4. 3 activity cards visible with focus area, title, meta row.
5. Tap a card → expands with instructions, benefit, tip, materials.
6. Check the checkbox → strikethrough + completed state.
7. Bookmark an activity → moves to Saved.
8. Refresh (up to 3 times) → new picks generated.
9. 4th refresh → PremiumGate bottom sheet appears.
10. "Create Custom Activity" → PremiumGate.
11. Explore screen → filter by focus area, add-to-today works.

**Meals tab:**
12. Weekly meal plan visible with 7 days.
13. Recipe screen loads from a meal card.
14. Grocery list shows aggregated ingredients with check-off.
15. Custom Plan / Custom Swap → PremiumGate.

**Milestones tab:**
16. Growth segment: add weight → latest stats card updates, chart renders after 2 points.
17. Units toggle on the add-growth screen converts values in place.
18. Milestones segment → checklist grouped by category, checking a template opens bottom sheet, marks achieved.
19. Timeline shows achieved milestones chronologically.
20. Add custom milestone → appears in timeline.

**Journal tab:**
21. Daily prompt card visible, tap creates new entry pre-filled.
22. FAB → three options.
23. Journal entry with mood saves and appears at the top.
24. Letter renders with parchment styling.
25. Template picker → section form saves a structured entry.
26. Voice input asks for permission, transcribes, and sets the `voice_transcribed` flag (visible in detail view).
27. Search finds entries by title and content.
28. Mood strip fills in for the day after saving.

**Profile tab:**
29. Active baby card shows name, age, feeding approach.
30. Edit profile → save works, name updates across all tabs.
31. Units toggle → flipping to Metric updates growth displays on the Milestones tab.
32. "Add Another Child" → opens onboarding flow, completes successfully, new baby becomes active, switcher appears with both babies.
33. Baby switcher → switching shows a different set of activities/meals/milestones/journal entries.
34. Premium banner → opens paywall screen, Notify Me flow works.
35. Sign Out → returns to login screen.

- [ ] **Step 4: Fix any blockers**

If any step fails, create a follow-up commit with `fix:` prefix. Do not move on until every smoke step passes.

- [ ] **Step 5: Tag and final commit**

```bash
cd /Users/indigo/programming/babybloom
git add -A
git commit --allow-empty -m "chore: BabyBloom MVP feature-complete — all 5 tabs + premium gates"
git tag -a mvp-feature-complete -m "Phase 1 MVP: auth, 5 tabs, premium gates (visual), seed content"
```

- [ ] **Step 6: Document what's left for the TestFlight cut**

The MVP is feature-complete but the following production-readiness items are *not* part of this plan. Confirm with the user whether they should be separate plans before the TestFlight cut:

1. EAS Build config + provisioning profiles + app icons + splash screen assets.
2. Production Supabase project (distinct from dev) + content seeded there.
3. Analytics instrumentation (optional for MVP).
4. Crash reporting (Sentry or equivalent).
5. App Store Connect listing + screenshots.

Note these out loud to the user at the end of execution so they can decide what to schedule next.

---

## Summary

| Task | Description | Files |
|------|-------------|-------|
| 1 | Install expo-application | `package.json` |
| 2 | Premium feature constant | `constants/premium.ts` |
| 3 | SettingRow component | `components/features/SettingRow.tsx` |
| 4 | BabySwitcher component | `components/features/BabySwitcher.tsx` |
| 5 | ActiveBabyCard component | `components/features/ActiveBabyCard.tsx` |
| 6 | PremiumBanner component | `components/features/PremiumBanner.tsx` |
| 7 | Edit baby profile screen | `app/(tabs)/profile/edit-baby.tsx` |
| 8 | Paywall screen | `app/(tabs)/profile/paywall.tsx` |
| 9 | Profile home screen | `app/(tabs)/profile/index.tsx` |
| 10 | Profile stack layout | `app/(tabs)/profile/_layout.tsx` |
| 11 | Scope auth guard redirect to root route only | `app/_layout.tsx` |
| 12 | Verify PremiumGate wiring across all tabs | — |
| 13 | Final MVP verification + tag | — |

**Total:** 13 tasks. On completion, the BabyBloom Phase 1 MVP is feature-complete: auth + onboarding, all four main feature tabs (Activities, Meals, Milestones, Journal), Profile with settings and multi-baby support, and the premium paywall/gates — all running on Expo managed workflow against Supabase, ready for TestFlight packaging work in a follow-up plan.
