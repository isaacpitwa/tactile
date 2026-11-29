// Every component's demo, by slug. Add an entry here when a component is added.
import { type ReactElement, useState } from "react";
import { Text, View } from "react-native";
import { HoldButton, useTactileColors } from "@tactile/react-native";

function HoldButtonDemo() {
  const [confirms, setConfirms] = useState(0);
  const colors = useTactileColors();
  const confirmed = () => setConfirms((n) => n + 1);
  return (
    <View style={{ gap: 16 }}>
      <HoldButton label="Hold to delete account" confirmedLabel="Deleted" onConfirm={confirmed} />
      <HoldButton label="Hold to send $250" confirmedLabel="Sent" holdDurationMillis={2000} onConfirm={confirmed} />
      <HoldButton label="Unavailable" enabled={false} onConfirm={confirmed} />
      <Text style={{ color: colors.onSurfaceMuted, textAlign: "center" }}>
        Confirmed {confirms} {confirms === 1 ? "time" : "times"}
      </Text>
    </View>
  );
}

export const demos: Record<string, () => ReactElement> = {
  "hold-button": () => <HoldButtonDemo />,
};

export function Demo({ slug }: { slug: string }) {
  const render = demos[slug];
  return render ? render() : <Text>No demo for {slug} yet.</Text>;
}
