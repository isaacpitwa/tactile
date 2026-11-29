// Tactile catalog for React Native: every component, live.
import { useEffect, useState } from "react";
import { BackHandler, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { typeSize, typeWeight, useTactileColors } from "@tactile/react-native";
import { catalog, type CatalogEntry } from "./src/catalog.g";
import { Demo } from "./src/demos";

export default function App() {
  const colors = useTactileColors();
  const [open, setOpen] = useState<CatalogEntry | null>(null);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!open) return false;
      setOpen(null);
      return true;
    });
    return () => sub.remove();
  }, [open]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.fill, { backgroundColor: colors.surface }]}>
        <StatusBar style="auto" />
        {open ? <DemoScreen entry={open} onBack={() => setOpen(null)} /> : <HomeScreen onOpen={setOpen} />}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function HomeScreen({ onOpen }: { onOpen: (entry: CatalogEntry) => void }) {
  const colors = useTactileColors();
  return (
    <FlatList
      data={catalog}
      keyExtractor={(e) => e.slug}
      ListHeaderComponent={<Text accessibilityRole="header" style={[styles.title, { color: colors.onSurface }]}>Tactile</Text>}
      renderItem={({ item }) => (
        <Pressable accessibilityRole="button" onPress={() => onOpen(item)} style={styles.row}>
          <Text style={[styles.category, { color: colors.onSurfaceMuted }]}>{item.category.toUpperCase()}</Text>
          <Text style={[styles.name, { color: colors.onSurface }]}>{item.name}</Text>
          <Text numberOfLines={2} style={{ color: colors.onSurfaceMuted, fontSize: typeSize.body }}>{item.description}</Text>
        </Pressable>
      )}
    />
  );
}

function DemoScreen({ entry, onBack }: { entry: CatalogEntry; onBack: () => void }) {
  const colors = useTactileColors();
  return (
    <ScrollView contentContainerStyle={styles.demo}>
      <Pressable accessibilityRole="button" onPress={onBack}>
        <Text style={{ color: colors.accent, fontSize: typeSize.body, fontWeight: typeWeight.semibold }}>‹ All components</Text>
      </Pressable>
      <Text accessibilityRole="header" style={[styles.title, styles.flush, { color: colors.onSurface }]}>{entry.name}</Text>
      <Text style={{ color: colors.onSurfaceMuted, fontSize: typeSize.body, lineHeight: 21 }}>{entry.description}</Text>
      <View style={styles.stage}>
        <Demo slug={entry.slug} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  title: { fontSize: typeSize.display, fontWeight: typeWeight.semibold, padding: 20 },
  flush: { paddingHorizontal: 0, paddingBottom: 8 },
  row: { paddingHorizontal: 20, paddingVertical: 12, gap: 2 },
  category: { fontSize: typeSize.caption, fontWeight: typeWeight.semibold },
  name: { fontSize: typeSize.title, fontWeight: typeWeight.semibold },
  demo: { padding: 20 },
  stage: { marginTop: 28 },
});
