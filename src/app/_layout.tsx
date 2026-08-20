import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter, useSegments } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, useColorScheme, View } from "react-native";

import { getConnection } from "@/api";
import { Colors } from "@/constants/theme";

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const segments = useSegments();
  const [checking, setChecking] = useState(true);
  const theme = Colors[colorScheme === "dark" ? "dark" : "light"];

  useEffect(() => {
    getConnection().then((conn) => {
      const onConnectScreen = segments[0] === "connect";
      if (!conn && !onConnectScreen) {
        router.replace("/connect");
      } else if (conn && onConnectScreen) {
        router.replace("/(tabs)");
      }
      setChecking(false);
    });
    // Controlliamo solo all'avvio: la navigazione dopo il salvataggio della
    // connessione è gestita esplicitamente dalla schermata Connetti stessa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (checking) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.background }}>
        <ActivityIndicator color={theme.accent} />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}
