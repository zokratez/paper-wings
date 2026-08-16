import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  GestureResponderEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { CHALLENGE_GOALS, REGIONS } from "@/content/catalog";
import { useFlightState } from "@/state/flight-state";
import { useAppFlow } from "@/state/app-flow";

const MAX_ROLL = 1.3;
const MAX_PITCH = 1;

export function FlightHud({ regionId }: { regionId: string }) {
  const { height: screenHeight, width: screenWidth } = useWindowDimensions();
  const portrait = screenHeight > screenWidth;
  const [briefingVisible, setBriefingVisible] = useState(true);
  const launched = useFlightState((state) => state.launched);
  const landed = useFlightState((state) => state.landed);
  const distance = useFlightState((state) => state.distance);
  const flightTime = useFlightState((state) => state.flightTime);
  const paused = useFlightState((state) => state.paused);
  const ringCount = useFlightState((state) => state.ringCount);
  const thermalCount = useFlightState((state) => state.thermalCount);
  const thermalChain = useFlightState((state) => state.thermalChain);
  const nextRingDistance = useFlightState((state) => state.nextRingDistance);
  const nextRingAngle = useFlightState((state) => state.nextRingAngle);
  const nextRingOffscreen = useFlightState((state) => state.nextRingOffscreen);
  const nearbyLandmark = useFlightState((state) => state.nearbyLandmark);
  const launch = useFlightState((state) => state.launch);
  const setInput = useFlightState((state) => state.setInput);
  const togglePause = useFlightState((state) => state.togglePause);
  const recordFlight = useAppFlow((state) => state.recordFlight);
  const challengeTier = useAppFlow((state) => state.selectedChallengeTier);
  const completedFlightCount = useAppFlow((state) => state.completedFlightCount);
  const submitted = useRef(false);
  const previousFeedback = useRef({ rings: 0, thermals: 0 });
  const ringPlayer = useAudioPlayer(require("../../art/audio/ring-chime.wav"));
  const thermalPlayer = useAudioPlayer(require("../../art/audio/thermal-chime.wav"));
  const region = REGIONS.find((entry) => entry.id === regionId) ?? REGIONS[0];
  const goals = CHALLENGE_GOALS[challengeTier];

  useEffect(() => {
    if (ringCount > previousFeedback.current.rings) {
      void ringPlayer.seekTo(0).then(() => ringPlayer.play());
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    previousFeedback.current.rings = ringCount;
  }, [ringCount, ringPlayer]);

  useEffect(() => {
    if (thermalCount > previousFeedback.current.thermals) {
      void thermalPlayer.seekTo(0).then(() => thermalPlayer.play());
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    previousFeedback.current.thermals = thermalCount;
  }, [thermalCount, thermalPlayer]);

  useEffect(() => {
    if (!landed) {
      submitted.current = false;
      return;
    }
    if (submitted.current) {
      return;
    }
    submitted.current = true;
    void recordFlight({
      distance,
      rings: ringCount,
      thermalChain,
      time: flightTime,
    });
  }, [distance, flightTime, landed, recordFlight, ringCount, thermalChain]);

  const updateInput = (event: GestureResponderEvent, dx: number, dy: number) => {
    setInput({
      roll: Math.max(-MAX_ROLL, Math.min(MAX_ROLL, (dx / Math.max(screenWidth * 0.32, 120)) * MAX_ROLL)),
      pitch: Math.max(-MAX_PITCH, Math.min(MAX_PITCH, (-dy / Math.max(screenHeight * 0.28, 110)) * MAX_PITCH)),
    });
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => launched && !paused,
        onMoveShouldSetPanResponder: () => launched && !paused,
        onPanResponderGrant: (event) => updateInput(event, 0, 0),
        onPanResponderMove: (event, gesture) => updateInput(event, gesture.dx, gesture.dy),
        onPanResponderRelease: () => setInput({ roll: 0, pitch: 0 }),
        onPanResponderTerminate: () => setInput({ roll: 0, pitch: 0 }),
      }),
    [launched, paused, setInput],
  );

  const launchResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !launched && !briefingVisible,
        onMoveShouldSetPanResponder: () => !launched && !briefingVisible,
        onPanResponderRelease: (_, gesture) => {
          if (Math.abs(gesture.dx) > 28 || Math.abs(gesture.dy) > 28) {
            launch();
          }
        },
      }),
    [briefingVisible, launch, launched],
  );

  return (
    <View pointerEvents="box-none" style={styles.root}>
      <View {...responder.panHandlers} style={styles.touchZone} />
      {briefingVisible ? (
        <View style={[styles.briefingCard, portrait ? styles.briefingCardPortrait : null]}>
          <Text style={styles.briefingEyebrow}>INSPIRED BY</Text>
          <Text style={styles.briefingPlace}>{region.inspiredBy}</Text>
          <Text style={styles.briefingFact}>{region.kidFact}</Text>
          <View style={styles.goalRow}>
            <Text style={styles.goalText}>Fly {goals.distance} m</Text>
            <Text style={styles.goalText}>Cross {goals.rings} rings</Text>
            <Text style={styles.goalText}>Ride {goals.thermalChain} thermals</Text>
          </View>
          <Text style={styles.targetTime}>Course target: {goals.targetTime} seconds</Text>
          <Pressable onPress={() => setBriefingVisible(false)} style={styles.readyButton}>
            <Text style={styles.readyButtonText}>See the course</Text>
          </Pressable>
        </View>
      ) : !launched && !landed ? (
        <Pressable
          {...launchResponder.panHandlers}
          accessibilityLabel="Launch plane"
          onPress={launch}
          style={[styles.launchGestureZone, portrait ? styles.launchGestureZonePortrait : null]}
        >
          <Text style={styles.launchHint}>Pull back and release</Text>
        </Pressable>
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
      </View>
      {launched && nextRingDistance !== null ? (
        <View style={[styles.nextRingChip, portrait ? styles.nextRingChipPortrait : null]}>
          <Text style={styles.nextRingText}>Next ring {Math.round(nextRingDistance)}m</Text>
        </View>
      ) : null}
      {launched && nextRingOffscreen ? (
        <View
          pointerEvents="none"
          style={[
            styles.edgeArrow,
            {
              left: screenWidth / 2 + Math.cos(nextRingAngle) * Math.min(screenWidth * 0.38, 300) - 20,
              top: screenHeight / 2 - Math.sin(nextRingAngle) * Math.min(screenHeight * 0.33, 180) - 20,
              transform: [{ rotate: `${Math.PI / 2 - nextRingAngle}rad` }],
            },
          ]}
        >
          <Text style={styles.edgeArrowText}>↑</Text>
        </View>
      ) : null}
      {launched && completedFlightCount < 3 && flightTime < 12 ? (
        <View pointerEvents="none" style={styles.coachHint}>
          <Text style={styles.coachHintText}>
            {flightTime < 4 ? "Drag up to climb · down to dive" : flightTime < 8 ? "Drag left or right to bank" : "Follow the golden trail"}
          </Text>
        </View>
      ) : null}
      {launched && nearbyLandmark ? (
        <View pointerEvents="none" style={styles.landmarkFact}>
          <Text style={styles.landmarkName}>{nearbyLandmark.name}</Text>
          <Text style={styles.landmarkFactText}>{nearbyLandmark.fact}</Text>
        </View>
      ) : null}
      <Pressable accessibilityLabel="Pause" onPress={togglePause} style={styles.pauseButton}>
        <Text style={styles.pauseText}>{paused ? "▶" : "Ⅱ"}</Text>
      </Pressable>
      {paused ? (
        <View style={styles.pauseMenu}>
          <Text style={styles.pauseTitle}>Paused</Text>
          <Pressable onPress={togglePause} style={styles.pauseAction}>
            <Text style={styles.pauseActionText}>Resume</Text>
          </Pressable>
          <Pressable
            onPress={() => recordFlight({ distance, rings: ringCount, thermalChain, time: flightTime })}
            style={styles.pauseActionSecondary}
          >
            <Text style={styles.pauseActionText}>End flight</Text>
          </Pressable>
        </View>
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
    ...StyleSheet.absoluteFillObject,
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
  launchGestureZonePortrait: {
    bottom: 132,
    left: "12%",
    right: "12%",
    top: 154,
  },
  launchHint: {
    color: "#FFF2D5",
    fontSize: 16,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  briefingCard: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: "rgba(244, 239, 227, 0.94)",
    borderColor: "rgba(255, 242, 213, 0.72)",
    borderRadius: 8,
    borderWidth: 1,
    gap: 7,
    marginTop: 42,
    maxWidth: 540,
    paddingHorizontal: 20,
    paddingVertical: 14,
    width: "72%",
  },
  briefingCardPortrait: {
    marginTop: 82,
    paddingHorizontal: 14,
    width: "90%",
  },
  briefingEyebrow: {
    color: "#A44331",
    fontSize: 9,
    fontWeight: "900",
  },
  briefingPlace: {
    color: "#24343B",
    fontSize: 20,
    fontWeight: "900",
    textAlign: "center",
  },
  briefingFact: {
    color: "#4B5D62",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  goalRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    justifyContent: "center",
  },
  goalText: {
    backgroundColor: "#DCE9E2",
    borderRadius: 8,
    color: "#24343B",
    fontSize: 11,
    fontWeight: "900",
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  readyButton: {
    backgroundColor: "#B03A2E",
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  targetTime: {
    color: "#A44331",
    fontSize: 10,
    fontWeight: "900",
  },
  readyButtonText: {
    color: "#FFF2D5",
    fontSize: 13,
    fontWeight: "900",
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
  pauseButton: {
    alignItems: "center",
    backgroundColor: "rgba(11, 22, 35, 0.62)",
    borderColor: "rgba(255, 244, 220, 0.28)",
    borderRadius: 8,
    borderWidth: 1,
    height: 34,
    justifyContent: "center",
    position: "absolute",
    right: 16,
    top: 18,
    width: 34,
  },
  nextRingChip: {
    alignSelf: "center",
    backgroundColor: "rgba(11, 22, 35, 0.7)",
    borderColor: "rgba(246, 189, 85, 0.72)",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    position: "absolute",
    top: 18,
  },
  nextRingText: {
    color: "#FFF2D5",
    fontSize: 12,
    fontWeight: "900",
  },
  nextRingChipPortrait: {
    top: 72,
  },
  edgeArrow: {
    alignItems: "center",
    backgroundColor: "rgba(246, 189, 85, 0.9)",
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    position: "absolute",
    width: 40,
  },
  edgeArrowText: {
    color: "#241D17",
    fontSize: 24,
    fontWeight: "900",
    lineHeight: 27,
  },
  coachHint: {
    alignSelf: "center",
    backgroundColor: "rgba(244, 239, 227, 0.92)",
    borderRadius: 8,
    bottom: 26,
    paddingHorizontal: 16,
    paddingVertical: 9,
    position: "absolute",
  },
  coachHintText: {
    color: "#2B2B33",
    fontSize: 13,
    fontWeight: "900",
    textAlign: "center",
  },
  landmarkFact: {
    alignSelf: "center",
    backgroundColor: "rgba(244, 239, 227, 0.94)",
    borderColor: "rgba(176, 58, 46, 0.3)",
    borderRadius: 8,
    borderWidth: 1,
    bottom: 68,
    maxWidth: 360,
    paddingHorizontal: 14,
    paddingVertical: 9,
    position: "absolute",
    width: "70%",
  },
  landmarkName: {
    color: "#B03A2E",
    fontSize: 11,
    fontWeight: "900",
    textAlign: "center",
  },
  landmarkFactText: {
    color: "#2B2B33",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 2,
    textAlign: "center",
  },
  pauseText: {
    color: "#FFF2D5",
    fontSize: 14,
    fontWeight: "900",
  },
  pauseMenu: {
    alignItems: "stretch",
    alignSelf: "center",
    backgroundColor: "rgba(11, 22, 35, 0.9)",
    borderColor: "rgba(255, 244, 220, 0.3)",
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    marginTop: 72,
    padding: 14,
    width: 180,
  },
  pauseTitle: {
    color: "#FFF2D5",
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },
  pauseAction: {
    alignItems: "center",
    backgroundColor: "#F6BD55",
    borderRadius: 8,
    paddingVertical: 8,
  },
  pauseActionSecondary: {
    alignItems: "center",
    backgroundColor: "#F4EFE3",
    borderRadius: 8,
    paddingVertical: 8,
  },
  pauseActionText: {
    color: "#241D17",
    fontSize: 12,
    fontWeight: "900",
  },
});
