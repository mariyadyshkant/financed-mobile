import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, useColorScheme, View } from "react-native";
import { BarChart } from "react-native-gifted-charts";

import { api } from "@/api";
import { Colors, Spacing, ThemeColor } from "@/constants/theme";

type ThemePalette = Record<ThemeColor, string>;

type Transaction = {
  id: number;
  date: string;
  description: string;
  amount: number;
  category: string;
};

type CategoriesResponse = { categories: string[]; colors: Record<string, string> };

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function DashboardScreen() {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme === "dark" ? "dark" : "light"];

  const [transactions, setTransactions] = useState<Transaction[] | null>(null);
  const [categoryColors, setCategoryColors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const month = currentMonth();
      const [txs, cats] = await Promise.all([
        api.get<Transaction[]>(`/api/transactions?month=${month}`),
        api.get<CategoriesResponse>("/api/categories"),
      ]);
      setTransactions(txs);
      setCategoryColors(cats.colors);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore di rete");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator color={theme.accent} />
      </View>
    );
  }

  const txs = transactions ?? [];
  const income = txs.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0);
  const expenses = txs.filter((t) => t.amount < 0).reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const balance = income - expenses;

  const byCategory = new Map<string, number>();
  for (const t of txs) {
    if (t.amount >= 0) continue;
    byCategory.set(t.category, (byCategory.get(t.category) ?? 0) + Math.abs(t.amount));
  }
  const chartData = [...byCategory.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([category, value]) => ({
      value,
      label: category,
      frontColor: categoryColors[category] ?? theme.accent,
    }));

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={theme.accent} />}
    >
      <Text style={[styles.heading, { color: theme.text }]}>Dashboard</Text>
      <Text style={[styles.subheading, { color: theme.textSecondary }]}>{currentMonth()}</Text>

      {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}

      <View style={styles.kpiRow}>
        <KpiTile label="Entrate" value={income} color={theme.success} theme={theme} />
        <KpiTile label="Spese" value={expenses} color={theme.danger} theme={theme} />
        <KpiTile label="Saldo" value={balance} color={balance >= 0 ? theme.success : theme.danger} theme={theme} />
      </View>

      <Text style={[styles.sectionTitle, { color: theme.text }]}>Spese per categoria</Text>
      {chartData.length === 0 ? (
        <Text style={{ color: theme.textMuted }}>Nessuna spesa questo mese.</Text>
      ) : (
        <View style={[styles.chartCard, { backgroundColor: theme.backgroundElement }]}>
          <BarChart
            data={chartData}
            horizontal
            barWidth={18}
            spacing={16}
            barBorderRadius={4}
            hideRules
            xAxisThickness={0}
            yAxisThickness={0}
            noOfSections={3}
            labelWidth={90}
            yAxisTextStyle={{ color: theme.textSecondary, fontSize: 11 }}
            xAxisLabelTextStyle={{ color: theme.textSecondary, fontSize: 11 }}
          />
        </View>
      )}
    </ScrollView>
  );
}

function KpiTile({
  label,
  value,
  color,
  theme,
}: {
  label: string;
  value: number;
  color: string;
  theme: ThemePalette;
}) {
  return (
    <View style={[styles.kpiTile, { backgroundColor: theme.backgroundElement }]}>
      <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>{label}</Text>
      <Text style={[styles.kpiValue, { color }]}>€{value.toFixed(2)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: Spacing.four, paddingBottom: Spacing.six, gap: Spacing.two },
  heading: { fontSize: 28, fontWeight: "700" },
  subheading: { fontSize: 14, marginBottom: Spacing.three },
  error: { fontSize: 13, marginBottom: Spacing.two },
  kpiRow: { flexDirection: "row", gap: Spacing.two, marginBottom: Spacing.four },
  kpiTile: { flex: 1, borderRadius: 12, padding: Spacing.three, gap: 4 },
  kpiLabel: { fontSize: 12, fontWeight: "600" },
  kpiValue: { fontSize: 16, fontWeight: "700" },
  sectionTitle: { fontSize: 18, fontWeight: "600", marginBottom: Spacing.two },
  chartCard: { borderRadius: 12, padding: Spacing.three, paddingVertical: Spacing.four },
});
