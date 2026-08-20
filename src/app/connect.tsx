import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from "react-native";

import { saveConnection, testConnection } from "@/api";
import { Colors, Spacing } from "@/constants/theme";

export default function ConnectScreen() {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme === "dark" ? "dark" : "light"];
  const router = useRouter();

  const [url, setUrl] = useState("");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleConnect() {
    if (!url.trim() || !token.trim()) {
      setError("Inserisci URL e token.");
      return;
    }
    setBusy(true);
    setError("");
    const ok = await testConnection(url, token);
    setBusy(false);
    if (!ok) {
      setError("Impossibile connettersi. Controlla URL e token.");
      return;
    }
    await saveConnection(url, token);
    router.replace("/(tabs)");
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>FinanceD</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Connetti l'app al tuo backend FinanceD hosted (es. Fly.io).
        </Text>

        <Text style={[styles.label, { color: theme.textSecondary }]}>URL del backend</Text>
        <TextInput
          style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.backgroundElement }]}
          placeholder="https://financed-backend.fly.dev"
          placeholderTextColor={theme.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          value={url}
          onChangeText={setUrl}
        />

        <Text style={[styles.label, { color: theme.textSecondary }]}>Token di accesso</Text>
        <TextInput
          style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.backgroundElement }]}
          placeholder="Token generato con openssl rand -hex 32"
          placeholderTextColor={theme.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          value={token}
          onChangeText={setToken}
        />

        {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}

        <Pressable
          style={[styles.button, { backgroundColor: theme.accent, opacity: busy ? 0.7 : 1 }]}
          onPress={handleConnect}
          disabled={busy}
        >
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Connetti</Text>}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, justifyContent: "center", paddingHorizontal: Spacing.four, gap: Spacing.two },
  title: { fontSize: 32, fontWeight: "700", marginBottom: Spacing.one },
  subtitle: { fontSize: 15, marginBottom: Spacing.four },
  label: { fontSize: 13, fontWeight: "600", marginTop: Spacing.three },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 15,
  },
  error: { fontSize: 13, marginTop: Spacing.two },
  button: {
    marginTop: Spacing.five,
    paddingVertical: Spacing.three,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
