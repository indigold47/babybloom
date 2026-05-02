import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMealStore } from '@/stores/mealStore';
import { GrocerySection as GrocerySectionComponent } from '@/components/features/GrocerySection';
import { AddItemSheet } from '@/components/features/AddItemSheet';
import { Button } from '@/components/ui/Button';
import { getGrocerySections, GrocerySection } from '@/services/groceryAggregation';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function GroceryListScreen() {
  const router = useRouter();
  const [addSheetVisible, setAddSheetVisible] = useState(false);
  const { groceryList, toggleGroceryItem, addGroceryItem } = useMealStore();

  const handleAddItem = useCallback(
    (name: string, section: string) => {
      addGroceryItem(name, section as GrocerySection);
    },
    [addGroceryItem]
  );

  if (!groceryList) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Grocery List</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={styles.emptyText}>
            Generate a meal plan first to see your grocery list.
          </Text>
        </View>
      </View>
    );
  }

  const items = groceryList.items;
  const sections = getGrocerySections(items);
  const totalItems = items.length;
  const checkedItems = items.filter((i) => i.checked).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Grocery List</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${totalItems > 0 ? (checkedItems / totalItems) * 100 : 0}%` },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {checkedItems} of {totalItems} items
        </Text>
      </View>

      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {(() => {
          let runningIndex = 0;
          return sections.map((section) => {
            const sectionItems = items.filter((i) => i.section === section);
            const startIndex = runningIndex;
            runningIndex += sectionItems.length;
            return (
              <GrocerySectionComponent
                key={section}
                section={section}
                items={sectionItems}
                startIndex={startIndex}
                onToggle={toggleGroceryItem}
              />
            );
          });
        })()}
      </ScrollView>

      <View style={styles.addButtonContainer}>
        <Button
          title="Add Item"
          onPress={() => setAddSheetVisible(true)}
          variant="secondary"
        />
      </View>

      <AddItemSheet
        visible={addSheetVisible}
        onAdd={handleAddItem}
        onClose={() => setAddSheetVisible(false)}
      />
    </View>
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
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  backIcon: {
    fontSize: 24,
    color: Colors.primary,
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.text,
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 32,
  },
  progressContainer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  progressBar: {
    height: 6,
    backgroundColor: Colors.borderLight,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.success,
    borderRadius: 3,
  },
  progressText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'right',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  addButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
});
