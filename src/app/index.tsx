import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import {
  addExpense,
  getFilteredExpenses,
  updateExpense,
  deleteExpense,
  getFilteredTotal,
} from '../db/database';

const CATEGORIES = ['Food', 'Transport', 'Bills', 'Other'];
const FILTER_OPTIONS = ['All', ...CATEGORIES];

export default function ExpenseTrackerScreen() {
  const db = useSQLiteContext();

  // List & summary state
  const [expenses, setExpenses] = useState<
    {
      id: number;
      title: string;
      amount: number;
      category: string;
      date: string;
    }[]
  >([]);
  const [total, setTotal] = useState(0);

  // Form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');

  // Filter & Search state
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Load filtered data from SQLite
  const loadData = useCallback(async () => {
    const data = await getFilteredExpenses(db, selectedFilter, searchQuery);
    const sum = await getFilteredTotal(db, selectedFilter, searchQuery);
    setExpenses(data);
    setTotal(sum);
  }, [db, selectedFilter, searchQuery]);

  // Reload whenever filter or search changes
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reset form back to "Add" mode
  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAmount('');
    setCategory('Food');
  };

  // Handle Add or Update
  const handleSave = async () => {
    const parsedAmount = parseFloat(amount);
    if (!title.trim() || isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid title and amount.');
      return;
    }

    if (editingId != null) {
      await updateExpense(db, editingId, title.trim(), parsedAmount, category);
    } else {
      await addExpense(db, title.trim(), parsedAmount, category);
    }

    resetForm();
    await loadData();
  };

  // Populate form when tapping a card to edit
  const handleStartEdit = (item: {
    id: number;
    title: string;
    amount: number;
    category: string;
  }) => {
    setEditingId(item.id);
    setTitle(item.title);
    setAmount(item.amount.toString());
    setCategory(item.category);
  };

  // Handle Delete
  const handleDelete = async (id: number) => {
    await deleteExpense(db, id);
    if (editingId === id) {
      resetForm();
    }
    await loadData();
  };

  return (
    <View style={styles.container}>
      {/* Total Summary Card */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>
          {selectedFilter === 'All' ? 'Total Spent' : `${selectedFilter} Total`}
        </Text>
        <Text style={styles.summaryAmount}>Rs. {total.toFixed(2)}</Text>
      </View>

      {/* Add/Edit Form */}
      <View style={styles.form}>
        <Text style={styles.formTitle}>
          {editingId !== null ? 'Edit Expense' : 'New Expense'}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Expense title (Lunch)"
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={styles.input}
          placeholder="Amount (450)"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />

        {/* Form Category Selector */}
        <View style={styles.categoryRow}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, category === cat && styles.chipActive]}
              onPress={() => setCategory(cat)}
            >
              <Text
                style={[
                  styles.chipText,
                  category === cat && styles.chipTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.formButtonRow}>
          <TouchableOpacity
            style={[
              styles.addButton,
              editingId != null && styles.updateButton,
            ]}
            onPress={handleSave}
          >
            <Text style={styles.addButtonText}>
              {editingId != null ? 'Update Expense' : '+ Add Expense'}
            </Text>
          </TouchableOpacity>

          {editingId != null && (
            <TouchableOpacity style={styles.cancelButton} onPress={resetForm}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Search Bar */}
      <TextInput
        style={styles.searchInput}
        placeholder="Search expenses by title..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {/* Category Filter Bar */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {FILTER_OPTIONS.map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterChip,
                selectedFilter === filter && styles.filterChipActive,
              ]}
              onPress={() => setSelectedFilter(filter)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedFilter === filter && styles.filterChipTextActive,
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Expense List */}
      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No matching expenses found.</Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.card,
              editingId === item.id && styles.cardEditing,
            ]}
            onPress={() => handleStartEdit(item)}
            activeOpacity={0.7}
          >
            <View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardMeta}>
                {item.category} · {item.date}
              </Text>
            </View>

            <View style={styles.cardRight}>
              <Text style={styles.cardAmount}>
                Rs. {item.amount.toFixed(2)}
              </Text>
              <TouchableOpacity onPress={() => handleDelete(item.id)}>
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
    padding: 16,
  },
  summaryCard: {
    backgroundColor: '#1e2736',
    borderRadius: 12,
    padding: 18,
    marginBottom: 14,
  },
  summaryLabel: {
    color: '#9aa5b4',
    fontSize: 13,
    marginBottom: 4,
  },
  summaryAmount: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: 'bold',
  },
  form: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  formTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  chipActive: {
    backgroundColor: '#2563eb',
  },
  chipText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '500',
  },
  chipTextActive: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  formButtonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  addButton: {
    flex: 1,
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  updateButton: {
    backgroundColor: '#059669',
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  cancelButton: {
    backgroundColor: '#e5e7eb',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: 'bold',
  },
  searchInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 10,
  },
  filterContainer: {
    marginBottom: 12,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#e5e7eb',
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: '#111827',
  },
  filterChipText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6b7280',
    marginTop: 30,
    fontSize: 14,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardEditing: {
    backgroundColor: '#ecfdf5',
    borderColor: '#10b981',
    borderWidth: 1.5,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  cardMeta: {
    fontSize: 12,
    color: '#6b7280',
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  cardAmount: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  deleteText: {
    fontSize: 12,
    color: '#ef4444',
    fontWeight: '600',
  },
});
