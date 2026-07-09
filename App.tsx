import { StatusBar, StyleSheet, View } from "react-native";

import { FlightHud } from "@/components/flight-hud";
import { WetlandDevOverlay } from "@/components/wetland-dev-overlay";
import { WetlandScene } from "@/components/wetland-scene";

export default function App() {
  return (
    <View style={styles.root}>
      <StatusBar hidden />
      <WetlandScene />
      <FlightHud />
      {__DEV__ ? <WetlandDevOverlay /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0D1C32",
  },
});
