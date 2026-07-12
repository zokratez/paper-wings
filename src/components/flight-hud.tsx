import { useMemo } from "react";
import {
  GestureResponderEvent,
  Dimensions,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useFlightState } from "@/state/flight-state";
import { useAppFlow } from "@/state/app-flow";

const MAX_ROLL = 1.3;
const MAX_PITCH = 1;
const SCREEN_WIDTH = Dimensions.get("window").width;

export function FlightHud() {
  const launched = useFlightState((state) => state.launched);
  const distance = useFlightState((state) => state.distance);
  const flightTime = useFlightState((state) => state.flightTime);
  const thermal = useFlightState((state) => state.thermal);
  const launch = useFlightState((state) => state.launch);
  const setInput = useFlightState((state) => state.setInput);
  const recordFlight = useAppFlow((state) => state.recordFlight);

  const updateInput = (event: GestureResponderEvent, dx: number, dy: number) => {
    setInput({
      roll: Math.max(-MAX_ROLL, Math.min(MAX_ROLL, (dx / SCREEN_WIDTH) * 2.6)),
      pitch: Math.max(-MAX_PITCH, Math.min(MAX_PITCH, (-dy / SCREEN_WIDTH) * 2)),
    });
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => launched,
        onMoveShouldSetPanResponder: () => launched,
        onPanResponderGrant: (event) => updateInput(event, 0, 0),
        onPanResponderMove: (event, gesture) => updateInput(event, gesture.dx, gesture.dy),
        onPanResponderRelease: () => setInput({ roll: 0, pitch: 0 }),
        onPanResponderTerminate: () => setInput({ roll: 0, pitch: 0 }),
      }),
    [launched, setInput],
  );

  const launchResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !launched,
        onMoveShouldSetPanResponder: () => !launched,
        onPanResponderRelease: (_, gesture) => {
          if (Math.abs(gesture.dx) > 28 || Math.abs(gesture.dy) > 28) {
            launch();
          }
        },
      }),
    [launch, launched],
  );

  return (
    <View pointerEvents="box-none" style={styles.root}>
      <View {...responder.panHandlers} style={styles.touchZone} />
      {!launched ? (
        <View {...launchResponder.panHandlers} style={styles.launchGestureZone}>
          <Text style={styles.launchHint}>Pull back and release</Text>
        </View>
      ) : null}
      <View style={styles.chips}>
        <View style={styles.chip}>
          <Text style={styles.label}>DIST</Text>
          <Text style={styles.value}>{Math.round(distance)} m</Text>
        </View>
        <View style={styles.chip}>
          <Text style={styles.label}>TIME</Text>
          <Text style={styles.value}>{flightTime.toFixed(1)} s</Text>
        </View>
        {thermal ? (
          <View style={styles.thermalChip}>
            <Text style={styles.thermalText}>THERMAL</Text>
          </View>
        ) : null}
      </View>
      <Pressable onPress={launch} style={styles.launchButton}>
        <Text style={styles.launchText}>{launched ? "RELAUNCH" : "LAUNCH"}</Text>
      </Pressable>
      {launched ? (
        <Pressable
          onPress={() => recordFlight({ distance, time: flightTime })}
          style={styles.finishButton}
        >
          <Text style={styles.finishText}>SUMMARY</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  touchZone: {
    bottom: 260,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  launchGestureZone: {
    alignItems: "center",
    backgroundColor: "rgba(244, 239, 227, 0.18)",
    borderColor: "rgba(255, 242, 213, 0.42)",
    borderRadius: 8,
    borderWidth: 1,
    bottom: 96,
    justifyContent: "center",
    left: "32%",
    position: "absolute",
    right: "32%",
    top: 110,
  },
  launchHint: {
    color: "#FFF2D5",
    fontSize: 16,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  chips: {
    flexDirection: "row",
    gap: 8,
    left: 16,
    position: "absolute",
    top: 18,
  },
  chip: {
    backgroundColor: "rgba(11, 22, 35, 0.72)",
    borderColor: "rgba(255, 244, 220, 0.28)",
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 72,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  thermalChip: {
    alignSelf: "center",
    backgroundColor: "rgba(246, 189, 85, 0.22)",
    borderColor: "rgba(246, 189, 85, 0.7)",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  label: {
    color: "#BFD8CF",
    fontSize: 9,
    fontWeight: "800",
  },
  value: {
    color: "#FFF2D5",
    fontSize: 13,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
  },
  thermalText: {
    color: "#FFF2D5",
    fontSize: 10,
    fontWeight: "800",
  },
  launchButton: {
    backgroundColor: "rgba(246, 189, 85, 0.88)",
    borderColor: "#FFF2D5",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    position: "absolute",
    right: 16,
    top: 18,
  },
  finishButton: {
    backgroundColor: "rgba(244, 239, 227, 0.9)",
    borderColor: "#FFF2D5",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    position: "absolute",
    right: 16,
    top: 68,
  },
  finishText: {
    color: "#241D17",
    fontSize: 12,
    fontWeight: "900",
  },
  launchText: {
    color: "#241D17",
    fontSize: 12,
    fontWeight: "900",
  },
});
