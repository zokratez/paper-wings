import { useMemo, useState } from "react";
import {
  GestureResponderEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useFrameStats } from "@/state/frame-stats";
import {
  GOLDEN_HOUR_SUN_T,
  ReflectionMode,
  useWetlandControls,
  WeatherState,
} from "@/state/wetland-controls";

const WEATHER: WeatherState[] = ["clear", "overcast", "rain"];

export function WetlandDevOverlay() {
  const fps = useFrameStats((state) => state.fps);
  const drawCalls = useFrameStats((state) => state.drawCalls);
  const mode = useWetlandControls((state) => state.mode);
  const weather = useWetlandControls((state) => state.weather);
  const sunOverride = useWetlandControls((state) => state.sunOverride);
  const useDeviceClock = useWetlandControls((state) => state.useDeviceClock);
  const setMode = useWetlandControls((state) => state.setMode);
  const setWeather = useWetlandControls((state) => state.setWeather);
  const setSunOverride = useWetlandControls((state) => state.setSunOverride);
  const setUseDeviceClock = useWetlandControls((state) => state.setUseDeviceClock);
  const [trackWidth, setTrackWidth] = useState(1);

  const sliderValue = useDeviceClock ? getClockSunT() : (sunOverride ?? GOLDEN_HOUR_SUN_T);
  const label = useMemo(
    () => `${getTimeLabel(sliderValue)}${useDeviceClock ? " clock" : ""}`,
    [sliderValue, useDeviceClock],
  );

  const updateFromTouch = (event: GestureResponderEvent) => {
    const next = Math.max(0, Math.min(1, event.nativeEvent.locationX / trackWidth));
    setUseDeviceClock(false);
    setSunOverride(Number(next.toFixed(3)));
  };

  const sliderResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: updateFromTouch,
        onPanResponderMove: updateFromTouch,
      }),
    [setSunOverride, setUseDeviceClock, trackWidth],
  );

  return (
    <View pointerEvents="box-none" style={styles.wrap}>
      <View style={styles.panel}>
        <View style={styles.header}>
          <Text style={styles.title}>Wetland Test</Text>
          <Text style={styles.fps}>{fps} fps · {drawCalls} calls</Text>
        </View>

        <View style={styles.row}>
          {(["A", "B"] as ReflectionMode[]).map((nextMode) => (
            <Pressable
              key={nextMode}
              onPress={() => setMode(nextMode)}
              style={[styles.modeButton, mode === nextMode ? styles.active : null]}
            >
              <Text style={styles.buttonText}>Mode {nextMode}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sliderBlock}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Time</Text>
            <Text style={styles.value}>{label}</Text>
          </View>
          <View
            {...sliderResponder.panHandlers}
            onLayout={(event) => {
              setTrackWidth(event.nativeEvent.layout.width);
            }}
            style={styles.track}
          >
            <View style={[styles.trackFill, { width: `${sliderValue * 100}%` }]} />
            <View style={[styles.thumb, { left: `${sliderValue * 100}%` }]} />
          </View>
          <Pressable onPress={() => setUseDeviceClock(true)} style={styles.clockButton}>
            <Text style={styles.buttonText}>Device clock</Text>
          </Pressable>
        </View>

        <View style={styles.dial}>
          {WEATHER.map((nextWeather) => (
            <Pressable
              key={nextWeather}
              onPress={() => setWeather(nextWeather)}
              style={[
                styles.dialButton,
                weather === nextWeather ? styles.active : null,
              ]}
            >
              <Text style={styles.buttonText}>{nextWeather}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

function getClockSunT() {
  const now = new Date();
  return (now.getHours() * 60 + now.getMinutes()) / 1440;
}

function getTimeLabel(sunT: number) {
  if (sunT < 0.18 || sunT > 0.92) {
    return "night";
  }
  if (sunT < 0.34) {
    return "dawn";
  }
  if (sunT < 0.63) {
    return "noon";
  }
  if (sunT < 0.8) {
    return "golden";
  }
  return "dusk";
}

const styles = StyleSheet.create({
  wrap: {
    bottom: 20,
    left: 14,
    position: "absolute",
    right: 14,
  },
  panel: {
    backgroundColor: "rgba(11, 22, 35, 0.72)",
    borderColor: "rgba(255, 244, 220, 0.22)",
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 12,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  title: {
    color: "#FFF2D5",
    fontSize: 14,
    fontWeight: "800",
  },
  fps: {
    color: "#BFD8CF",
    fontSize: 12,
    fontVariant: ["tabular-nums"],
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    gap: 8,
  },
  modeButton: {
    alignItems: "center",
    borderColor: "rgba(255, 242, 213, 0.2)",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 8,
  },
  active: {
    backgroundColor: "rgba(246, 189, 85, 0.28)",
    borderColor: "rgba(246, 189, 85, 0.8)",
  },
  buttonText: {
    color: "#FFF2D5",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  sliderBlock: {
    gap: 8,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  label: {
    color: "#BFD8CF",
    fontSize: 12,
    fontWeight: "700",
  },
  value: {
    color: "#FFF2D5",
    fontSize: 12,
    fontWeight: "800",
  },
  track: {
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    borderRadius: 8,
    height: 18,
    justifyContent: "center",
    overflow: "hidden",
  },
  trackFill: {
    backgroundColor: "rgba(246, 189, 85, 0.62)",
    bottom: 0,
    left: 0,
    position: "absolute",
    top: 0,
  },
  thumb: {
    backgroundColor: "#FFF2D5",
    borderRadius: 9,
    height: 18,
    marginLeft: -9,
    position: "absolute",
    width: 18,
  },
  dial: {
    flexDirection: "row",
    gap: 8,
  },
  dialButton: {
    alignItems: "center",
    borderColor: "rgba(255, 242, 213, 0.2)",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 8,
  },
  clockButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderColor: "rgba(255, 242, 213, 0.2)",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
});
