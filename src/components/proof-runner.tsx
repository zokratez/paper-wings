import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";

import { WetlandScene } from "@/components/wetland-scene";
import { FlightHud } from "@/components/flight-hud";
import { PLANES, REGIONS } from "@/content/catalog";
import { useAppFlow } from "@/state/app-flow";
import { useFlightState } from "@/state/flight-state";
import { useWetlandControls, WeatherState } from "@/state/wetland-controls";

export type ProofMode = "m1-flight" | "wetland-ab" | "m2-wetland" | "m3-m4";

const TIMES = {
  golden: 0.72,
  noon: 0.5,
  dusk: 0.86,
  rain: 0.72,
};

export function ProofRunner({ mode }: { mode: Exclude<ProofMode, "m3-m4"> }) {
  if (mode === "m1-flight") {
    return <M1FlightProof />;
  }

  if (mode === "wetland-ab") {
    return <WetlandAbProof />;
  }

  return <M2WetlandProof />;
}

export function ProofFlowDirector({ mode }: { mode: ProofMode | null }) {
  const go = useAppFlow((state) => state.go);
  const showIntro = useAppFlow((state) => state.showIntro);
  const skipIntro = useAppFlow((state) => state.skipIntro);
  const selectPlane = useAppFlow((state) => state.selectPlane);
  const selectRegion = useAppFlow((state) => state.selectRegion);
  const recordFlight = useAppFlow((state) => state.recordFlight);
  const launch = useFlightState((state) => state.launch);
  const setInput = useFlightState((state) => state.setInput);
  const setSunOverride = useWetlandControls((state) => state.setSunOverride);
  const setWeather = useWetlandControls((state) => state.setWeather);

  useEffect(() => {
    if (mode !== "m3-m4") {
      return;
    }

    showIntro();
    const timers = [
      setTimeout(() => skipIntro(), 3600),
      setTimeout(() => go("hub"), 5200),
      setTimeout(() => go("planeSelect"), 7400),
      setTimeout(() => selectPlane("classic_dart"), 8200),
      setTimeout(() => go("foldCards"), 9600),
      setTimeout(() => selectPlane("nakamura_lock"), 13800),
      setTimeout(() => go("foldCards"), 14600),
      setTimeout(() => go("regionSelect"), 18800),
      setTimeout(() => selectRegion("wetland_dawn"), 19800),
      setTimeout(() => go("flight"), 20800),
      setTimeout(() => launch(), 22000),
      setTimeout(() => setInput({ roll: -0.95, pitch: 0.42 }), 23500),
      setTimeout(() => setInput({ roll: 0.9, pitch: -0.22 }), 25500),
      setTimeout(() => recordFlight({ distance: 92, time: 18.4 }), 28500),
      setTimeout(() => go("progress"), 31000),
      setTimeout(() => go("regionSelect"), 34200),
      setTimeout(() => selectRegion("patchwork_valley"), 35000),
      setTimeout(() => go("flight"), 36200),
      setTimeout(() => setSunOverride(TIMES.golden), 36300),
      setTimeout(() => setWeather("clear"), 36300),
      setTimeout(() => launch(), 37100),
      setTimeout(() => go("regionSelect"), 41000),
      setTimeout(() => selectRegion("canyon_dusk"), 41800),
      setTimeout(() => go("flight"), 43000),
      setTimeout(() => setSunOverride(TIMES.dusk), 43100),
      setTimeout(() => launch(), 43800),
      setTimeout(() => go("regionSelect"), 47600),
      setTimeout(() => selectRegion("blossom_overlook"), 48400),
      setTimeout(() => go("flight"), 49600),
      setTimeout(() => setSunOverride(TIMES.noon), 49700),
      setTimeout(() => launch(), 50400),
    ];

    return () => timers.forEach(clearTimeout);
  }, [
    go,
    launch,
    mode,
    recordFlight,
    selectPlane,
    selectRegion,
    setInput,
    setSunOverride,
    setWeather,
    showIntro,
    skipIntro,
  ]);

  if (mode !== "m3-m4") {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.proofTag}>
      <Text style={styles.proofText}>M3/M4 proof autoplay</Text>
    </View>
  );
}

function M1FlightProof() {
  const launch = useFlightState((state) => state.launch);
  const setInput = useFlightState((state) => state.setInput);
  const setSunOverride = useWetlandControls((state) => state.setSunOverride);
  const setWeather = useWetlandControls((state) => state.setWeather);

  useEffect(() => {
    setSunOverride(TIMES.golden);
    setWeather("clear");
    launch();
    const timers = [
      setTimeout(() => setInput({ roll: -1.2, pitch: 0.38 }), 2000),
      setTimeout(() => setInput({ roll: 1.2, pitch: -0.22 }), 7200),
      setTimeout(() => setInput({ roll: -0.55, pitch: 0.85 }), 12400),
      setTimeout(() => setInput({ roll: 0.32, pitch: 0.5 }), 18000),
      setTimeout(() => setInput({ roll: 0, pitch: 0.2 }), 25000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [launch, setInput, setSunOverride, setWeather]);

  return (
    <View style={styles.root}>
      <WetlandScene planeId="classic_dart" regionId="wetland_dawn" />
      <FlightHud />
      <ProofCaption title="M1 Flight Core" detail="Launch, bank left/right, pitch changes, thermal route" />
    </View>
  );
}

function WetlandAbProof() {
  const setMode = useWetlandControls((state) => state.setMode);
  const setSunOverride = useWetlandControls((state) => state.setSunOverride);
  const setWeather = useWetlandControls((state) => state.setWeather);

  useEffect(() => {
    const steps: Array<[number, "A" | "B", number, WeatherState, string]> = [
      [0, "A", TIMES.golden, "clear", "A golden"],
      [4500, "B", TIMES.golden, "clear", "B golden"],
      [9000, "A", TIMES.noon, "clear", "A noon"],
      [13500, "B", TIMES.noon, "clear", "B noon"],
      [18000, "A", TIMES.dusk, "clear", "A dusk"],
      [22500, "B", TIMES.dusk, "clear", "B dusk"],
      [27000, "A", TIMES.rain, "rain", "A rain"],
      [31500, "B", TIMES.rain, "rain", "B rain"],
    ];
    const timers = steps.map(([delay, mode, sunT, weather]) =>
      setTimeout(() => {
        setMode(mode);
        setSunOverride(sunT);
        setWeather(weather);
      }, delay),
    );
    return () => timers.forEach(clearTimeout);
  }, [setMode, setSunOverride, setWeather]);

  return (
    <View style={styles.root}>
      <WetlandScene regionId="wetland_dawn" />
      <ProofCaption title="Wetland A/B" detail="Mode A vs Mode B at golden, noon, dusk, rain" />
    </View>
  );
}

function M2WetlandProof() {
  const launch = useFlightState((state) => state.launch);
  const setInput = useFlightState((state) => state.setInput);
  const setMode = useWetlandControls((state) => state.setMode);
  const setSunOverride = useWetlandControls((state) => state.setSunOverride);
  const setWeather = useWetlandControls((state) => state.setWeather);

  useEffect(() => {
    setMode("A");
    const timers = [
      setTimeout(() => {
        setSunOverride(TIMES.golden);
        setWeather("clear");
      }, 0),
      setTimeout(() => setSunOverride(TIMES.noon), 5200),
      setTimeout(() => setSunOverride(TIMES.dusk), 10400),
      setTimeout(() => {
        setSunOverride(TIMES.rain);
        setWeather("rain");
      }, 15600),
      setTimeout(() => {
        setWeather("clear");
        setSunOverride(TIMES.golden);
        launch();
      }, 21400),
      setTimeout(() => setInput({ roll: 0.55, pitch: 0.3 }), 23600),
    ];
    return () => timers.forEach(clearTimeout);
  }, [launch, setInput, setMode, setSunOverride, setWeather]);

  return (
    <View style={styles.root}>
      <WetlandScene planeId={PLANES[0].id} regionId={REGIONS[0].id} />
      <FlightHud />
      <ProofCaption title="M2 Wetland Art" detail="Light, weather, crane pass, motes, parallax, plane in frame" />
    </View>
  );
}

function ProofCaption({ detail, title }: { detail: string; title: string }) {
  return (
    <View pointerEvents="none" style={styles.caption}>
      <Text style={styles.captionTitle}>{title}</Text>
      <Text style={styles.captionDetail}>{detail}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0D1C32",
  },
  caption: {
    backgroundColor: "rgba(11, 22, 35, 0.7)",
    borderColor: "rgba(255, 244, 220, 0.28)",
    borderRadius: 8,
    borderWidth: 1,
    left: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
    position: "absolute",
    top: 16,
  },
  captionTitle: {
    color: "#FFF2D5",
    fontSize: 14,
    fontWeight: "900",
  },
  captionDetail: {
    color: "#BFD8CF",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 2,
  },
  proofTag: {
    backgroundColor: "rgba(176, 58, 46, 0.86)",
    borderRadius: 8,
    bottom: 14,
    left: 14,
    paddingHorizontal: 10,
    paddingVertical: 7,
    position: "absolute",
  },
  proofText: {
    color: "#F4EFE3",
    fontSize: 11,
    fontWeight: "900",
  },
});
