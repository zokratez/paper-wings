import { StatusBar, StyleSheet, Text, View } from "react-native";

import { FlightScene } from "@/components/flight-scene";
import { useFrameStats } from "@/state/frame-stats";

export default function App() {
  const fps = useFrameStats((state) => state.fps);

  return (
    <View style={styles.root}>
      <StatusBar hidden />
      <FlightScene />
      {__DEV__ ? (
        <View pointerEvents="none" style={styles.fpsBadge}>
          <Text style={styles.fpsLabel}>{fps} fps</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#79C1AF",
  },
  fpsBadge: {
    position: "absolute",
    top: 14,
    right: 14,
    borderRadius: 8,
    backgroundColor: "rgba(43, 43, 51, 0.72)",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  fpsLabel: {
    color: "#F4EFE3",
    fontSize: 13,
    fontVariant: ["tabular-nums"],
    fontWeight: "700",
  },
});
