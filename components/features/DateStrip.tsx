import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { format, startOfWeek, addDays, isToday, isSameDay } from 'date-fns';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface DateStripProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
}

export function DateStrip({ selectedDate, onDateSelect }: DateStripProps) {
  const scrollRef = useRef<ScrollView>(null);

  // Show current week (Mon-Sun)
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  useEffect(() => {
    // Scroll to today on mount
    const todayIndex = days.findIndex((d) => isToday(d));
    if (todayIndex > 0 && scrollRef.current) {
      scrollRef.current.scrollTo({ x: todayIndex * 60 - 100, animated: false });
    }
  }, []);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {days.map((day) => {
        const selected = isSameDay(day, selectedDate);
        const today = isToday(day);

        return (
          <TouchableOpacity
            key={day.toISOString()}
            onPress={() => onDateSelect(day)}
            activeOpacity={0.7}
            style={[
              styles.dayButton,
              selected && styles.dayButtonSelected,
              today && !selected && styles.dayButtonToday,
            ]}
          >
            <Text
              style={[
                styles.dayLabel,
                selected && styles.dayLabelSelected,
              ]}
            >
              {format(day, 'EEE')}
            </Text>
            <Text
              style={[
                styles.dayNumber,
                selected && styles.dayNumberSelected,
              ]}
            >
              {format(day, 'd')}
            </Text>
            {today && <View style={[styles.todayDot, selected && styles.todayDotSelected]} />}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  dayButton: {
    width: 52,
    height: 72,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    marginRight: 8,
  },
  dayButtonSelected: {
    backgroundColor: Colors.primary,
  },
  dayButtonToday: {
    borderWidth: 2,
    borderColor: Colors.primaryLight,
  },
  dayLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  dayLabelSelected: {
    color: Colors.textOnPrimary,
  },
  dayNumber: {
    ...Typography.h3,
    color: Colors.text,
  },
  dayNumberSelected: {
    color: Colors.textOnPrimary,
  },
  todayDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.primary,
    marginTop: 4,
  },
  todayDotSelected: {
    backgroundColor: Colors.textOnPrimary,
  },
});
