import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from "react-native";

import { api } from "@/api";
import { Colors, Spacing } from "@/constants/theme";

type Transaction = {
  id: number;
  date: string;
  description: string;
  amount: number;
  category: string;
  note: string;
};

type CategoriesResponse = { categories: string[]; colors: Record<string, string> };

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function TransazioniScreen() {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme === "dark" ? "dark" : "light"];

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryColors, setCategoryColors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    try {
      const [txs, cats] = await Promise.all([
        api.get<Transaction[]>(`/api/transactions?month=${currentMonth()}`),
        api.get<CategoriesResponse>("/api/categories"),
      ]);
      setTransactions(txs);
      setCategories(cats.categories);
      setCategoryColors(cats.colors);
    } catch (err) {
      Alert.alert("Errore", err instanceof Error ? err.message : "Errore di rete");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (activeCategory && t.category !== activeCategory) return false;
      if (search && !t.description.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [transactions, activeCategory, search]);

  async function handleAdd() {
    const amountNum = parseFloat(amount.replace(",", "."));
    if (!description.trim() || Number.isNaN(amountNum) || !category) {
      setFormError("Compila descrizione, importo e categoria.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      await api.post("/api/transactions", {
        date: todayIso(),
        description: description.trim(),
        amount: amountNum,
        category,
        source: "manual",
        note: "",
      });
      setDescription("");
      setAmount("");
      setCategory(null);
      setFormOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Errore di rete");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator color={theme.accent} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: theme.text }]}>Transazioni</Text>
        <Pressable
          style={[styles.addButton, { backgroundColor: theme.accent }]}
          onPress={() => setFormOpen((v) => !v)}
        >
          <Text style={styles.addButtonText}>{formOpen ? "×" : "+"}</Text>
        </Pressable>
      </View>

      {formOpen && (
        <View style={[styles.form, { backgroundColor: theme.backgroundElement }]}>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.text }]}
            placeholder="Descrizione"
            placeholderTextColor={theme.textMuted}
            value={description}
            onChangeText={setDescription}
          />
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.text }]}
            placeholder="Importo (negativo per spese)"
            placeholderTextColor={theme.textMuted}
            keyboardType="numbers-and-punctuation"
            value={amount}
            onChangeText={setAmount}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {categories.map((c) => (
              <Pressable
                key={c}
                style={[
                  styles.chip,
                  {
                    backgroundColor: category === c ? (categoryColors[c] ?? theme.accent) : theme.backgroundSelected,
                  },
                ]}
                onPress={() => setCategory(c)}
              >
                <Text style={{ color: category === c ? "#fff" : theme.textSecondary, fontSize: 12 }}>{c}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {formError ? <Text style={[styles.error, { color: theme.danger }]}>{formError}</Text> : null}
          <Pressable
            style={[styles.saveButton, { backgroundColor: theme.accent, opacity: saving ? 0.7 : 1 }]}
            onPress={handleAdd}
            disabled={saving}
          >
            <Text style={styles.buttonText}>{saving ? "Salvataggio…" : "Aggiungi"}</Text>
          </Pressable>
        </View>
      )}

      <TextInput
        style={[styles.searchInput, { borderColor: theme.border, color: theme.text, backgroundColor: theme.backgroundElement }]}
        placeholder="Cerca…"
        placeholderTextColor={theme.textMuted}
        value={search}
        onChangeText={setSearch}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
        <Pressable
          style={[styles.chip, { backgroundColor: !activeCategory ? theme.accent : theme.backgroundSelected }]}
          onPress={() => setActiveCategory(null)}
        >
          <Text style={{ color: !activeCategory ? "#fff" : theme.textSecondary, fontSize: 12 }}>Tutte</Text>
        </Pressable>
        {categories.map((c) => (
          <Pressable
            key={c}
            style={[
              styles.chip,
              { backgroundColor: activeCategory === c ? (categoryColors[c] ?? theme.accent) : theme.backgroundSelected },
            ]}
            onPress={() => setActiveCategory(c)}
          >
            <Text style={{ color: activeCategory === c ? "#fff" : theme.textSecondary, fontSize: 12 }}>{c}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
            <View
              style={[styles.dot, { backgroundColor: categoryColors[item.category] ?? theme.accent }]}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{item.description}</Text>
              <Text style={[styles.rowSubtitle, { color: theme.textMuted }]}>
                {item.category} · {item.date}
              </Text>
            </View>
            <Text style={[styles.rowAmount, { color: item.amount >= 0 ? theme.success : theme.danger }]}>
              {item.amount >= 0 ? "+" : ""}
              €{item.amount.toFixed(2)}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: theme.textMuted }]}>Nessuna transazione trovata.</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: Spacing.four, paddingHorizontal: Spacing.four },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: Spacing.three },
  heading: { fontSize: 28, fontWeight: "700" },
  addButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  addButtonText: { color: "#fff", fontSize: 20, fontWeight: "600", marginTop: -2 },
  form: { borderRadius: 12, padding: Spacing.three, gap: Spacing.two, marginBottom: Spacing.three },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 14 },
  saveButton: { borderRadius: 8, paddingVertical: Spacing.two, alignItems: "center", marginTop: Spacing.one },
  buttonText: { color: "#fff", fontWeight: "600" },
  error: { fontSize: 12 },
  searchInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 14,
    marginBottom: Spacing.two,
  },
  chipRow: { flexGrow: 0, marginBottom: Spacing.two },
  chip: { paddingHorizontal: Spacing.three, paddingVertical: 6, borderRadius: 16, marginRight: Spacing.one },
  list: { paddingBottom: Spacing.six, gap: Spacing.one },
  row: { flexDirection: "row", alignItems: "center", borderRadius: 10, padding: Spacing.three, gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rowTitle: { fontSize: 14, fontWeight: "600" },
  rowSubtitle: { fontSize: 12, marginTop: 2 },
  rowAmount: { fontSize: 14, fontWeight: "700" },
  empty: { textAlign: "center", marginTop: Spacing.six },
});
