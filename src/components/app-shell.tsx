import { Asset } from "expo-asset";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  ImageBackground,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { FlightHud } from "@/components/flight-hud";
import { WetlandDevOverlay } from "@/components/wetland-dev-overlay";
import { WetlandScene } from "@/components/wetland-scene";
import { getProgressKey, useAppFlow } from "@/state/app-flow";
import { CHALLENGE_GOALS, ChallengeTier, PLANES, REGIONS } from "@/content/catalog";
import { useFlightState } from "@/state/flight-state";
import { useWetlandControls } from "@/state/wetland-controls";

const art = {
  wetland: require("../../art/concepts/wetland-dawn.png"),
  patchwork: require("../../art/concepts/patchwork-valley.png"),
  canyon: require("../../art/concepts/canyon-dusk.png"),
  blossom: require("../../art/concepts/blossom-overlook.png"),
  beat1: require("../../art/concepts/beat1-paper.png"),
  beat2: require("../../art/concepts/beat2-lineage.png"),
  logo: require("../../art/concepts/logotype.png"),
};

const foldArt: Record<string, number[]> = {
  classic_dart: [
    require("../../art/fold-cards/dart-1.png"),
    require("../../art/fold-cards/dart-2.png"),
    require("../../art/fold-cards/dart-3.png"),
    require("../../art/fold-cards/dart-4.png"),
    require("../../art/fold-cards/dart-5.png"),
  ],
  ring: [
    require("../../art/fold-cards/ring-1.png"),
    require("../../art/fold-cards/ring-2.png"),
    require("../../art/fold-cards/ring-3.png"),
    require("../../art/fold-cards/ring-4.png"),
  ],
  loop_plane: [
    require("../../art/fold-cards/loop-1.png"),
    require("../../art/fold-cards/loop-2.png"),
    require("../../art/fold-cards/loop-3.png"),
    require("../../art/fold-cards/loop-4.png"),
    require("../../art/fold-cards/loop-5.png"),
  ],
  nakamura_lock: [
    require("../../art/fold-cards/nakamura-1.png"),
    require("../../art/fold-cards/nakamura-2.png"),
    require("../../art/fold-cards/nakamura-3.png"),
    require("../../art/fold-cards/nakamura-4.png"),
    require("../../art/fold-cards/nakamura-5.png"),
    require("../../art/fold-cards/nakamura-6.png"),
  ],
  stealth_glider: [
    require("../../art/fold-cards/stealth-1.png"),
    require("../../art/fold-cards/stealth-2.png"),
    require("../../art/fold-cards/stealth-3.png"),
    require("../../art/fold-cards/stealth-4.png"),
    require("../../art/fold-cards/stealth-5.png"),
  ],
  light_spinner: [
    require("../../art/fold-cards/spinner-1.png"),
    require("../../art/fold-cards/spinner-2.png"),
    require("../../art/fold-cards/spinner-3.png"),
    require("../../art/fold-cards/spinner-4.png"),
    require("../../art/fold-cards/spinner-5.png"),
  ],
  canard: [
    require("../../art/fold-cards/canard-1.png"),
    require("../../art/fold-cards/canard-2.png"),
    require("../../art/fold-cards/canard-3.png"),
    require("../../art/fold-cards/canard-4.png"),
    require("../../art/fold-cards/canard-5.png"),
  ],
  bird: [
    require("../../art/fold-cards/bird-1.png"),
    require("../../art/fold-cards/bird-2.png"),
    require("../../art/fold-cards/bird-3.png"),
    require("../../art/fold-cards/bird-4.png"),
    require("../../art/fold-cards/bird-5.png"),
  ],
};

const PRELOAD_ASSETS = [...Object.values(art), ...Object.values(foldArt).flat()];

export function AppShell() {
  const hydrate = useAppFlow((state) => state.hydrate);
  const hydrated = useAppFlow((state) => state.hydrated);
  const screen = useAppFlow((state) => state.screen);
  const selectedPlaneId = useAppFlow((state) => state.selectedPlaneId);
  const selectedRegionId = useAppFlow((state) => state.selectedRegionId);
  const resetFlight = useFlightState((state) => state.reset);
  const [devHarnessVisible, setDevHarnessVisible] = useState(false);
  const [assetsReady, setAssetsReady] = useState(false);
  const { height: viewportHeight, width: viewportWidth } = useWindowDimensions();

  useEffect(() => {
    void Promise.all([hydrate(), Asset.loadAsync(PRELOAD_ASSETS)]).then(() => setAssetsReady(true));
  }, [hydrate]);

  useEffect(() => {
    if (screen === "flight") {
      resetFlight();
    }
  }, [resetFlight, screen]);

  if (!hydrated || !assetsReady) {
    return (
      <ImageBackground source={art.beat1} resizeMode="cover" style={styles.loading}>
        <Image resizeMode="contain" source={art.logo} style={styles.loadingLogo} />
      </ImageBackground>
    );
  }

  if (devHarnessVisible) {
    return (
      <View style={styles.root}>
        <WetlandScene cameraMode="tableau" regionId="wetland_dawn" />
        <WetlandDevOverlay />
      </View>
    );
  }

  if (screen === "flight") {
    const selectedRegion = REGIONS.find((region) => region.id === selectedRegionId) ?? REGIONS[0];
    return (
      <ImageBackground
        imageStyle={
          viewportWidth > viewportHeight
            ? { transform: [{ scale: 1.65 }, { translateX: -viewportWidth * 0.28 }] }
            : undefined
        }
        source={art[selectedRegion.concept]}
        resizeMode="cover"
        style={styles.root}
      >
        <WetlandScene planeId={selectedPlaneId} regionId={selectedRegionId} />
        <FlightHud regionId={selectedRegionId} />
      </ImageBackground>
    );
  }

  if (screen === "intro") {
    return (
      <View style={styles.root}><IntroSequence /></View>
    );
  }

  if (screen === "foldCards") {
    return <FoldCards />;
  }

  return (
    <ImageBackground source={art.wetland} resizeMode="cover" style={styles.root}>
      <View style={styles.scrim} />
      {screen === "hub" ? <Hub /> : null}
      {screen === "planeSelect" ? <PlaneSelect /> : null}
      {screen === "regionSelect" ? <RegionSelect /> : null}
      {screen === "summary" ? <Summary /> : null}
      {screen === "progress" ? <Progress /> : null}
      {screen === "settings" ? (
        <Settings onUnlockHarness={() => setDevHarnessVisible(true)} />
      ) : null}
    </ImageBackground>
  );
}

function IntroSequence() {
  const finishIntro = useAppFlow((state) => state.finishIntro);
  const skipIntro = useAppFlow((state) => state.skipIntro);
  const [beat, setBeat] = useState(0);
  const { height, width } = useWindowDimensions();
  const portrait = height > width;

  useEffect(() => {
    const timers = [
      setTimeout(() => setBeat(1), 6000),
      setTimeout(() => setBeat(2), 12000),
      setTimeout(() => setBeat(3), 20000),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <View style={styles.root}>
      {beat < 2 ? (
        <ImageBackground source={art.beat1} resizeMode="cover" style={styles.root}>
          <View style={styles.washiScrim} />
          {beat === 1 ? (
            <Image
              resizeMode="contain"
              source={art.beat2}
              style={[
                styles.lineageArt,
                portrait
                  ? { height: height * 0.64, top: height * 0.14, width: width * 0.96 }
                  : { height: height * 0.76, left: width * 0.17, top: height * 0.1, width: width * 0.66 },
              ]}
            />
          ) : null}
          <Pressable onPress={skipIntro} style={styles.skip}>
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
          <View style={[styles.introTitleBlock, portrait ? styles.introTitlePortrait : null]}>
            <Image resizeMode="contain" source={art.logo} style={styles.logo} />
            <View style={styles.seal}>
              <Text style={styles.sealText}>飛</Text>
            </View>
          </View>
          {beat === 0 ? <PaperFold beat={beat} /> : null}
          <View style={[styles.narrationCard, portrait ? styles.narrationCardPortrait : null]}>
            <Text style={styles.introCopy}>
              {beat === 0 ? "Long ago, paper learned to fly." : "Now, fold your own wings."}
            </Text>
          </View>
        </ImageBackground>
      ) : (
        <ImageBackground source={art.wetland} resizeMode="cover" style={styles.root}>
          <WetlandScene regionId="wetland_dawn" scriptedIntro />
          <View style={styles.introOverlay}>
            <Pressable onPress={skipIntro} style={styles.skip}>
              <Text style={styles.skipText}>Skip</Text>
            </Pressable>
            {beat === 3 ? (
              <View style={styles.beginCard}>
                <Text style={styles.beginTitle}>Ready for the first fold?</Text>
                <Pressable onPress={finishIntro} style={styles.primaryButton}>
                  <Text style={styles.primaryButtonText}>Begin</Text>
                </Pressable>
              </View>
            ) : null}
            {beat === 2 ? (
              <View style={[styles.narrationCard, portrait ? styles.narrationCardPortrait : null]}>
                <Text style={styles.introCopy}>Your painted world is waiting.</Text>
              </View>
            ) : null}
          </View>
        </ImageBackground>
      )}
    </View>
  );
}

function PaperFold({ beat }: { beat: number }) {
  return (
    <View style={styles.foldStage}>
      <View style={[styles.paperPoly, beat === 1 ? styles.paperCrane : null]} />
      <View style={[styles.paperWing, beat === 1 ? styles.paperWingOpen : null]} />
    </View>
  );
}

function Hub() {
  const go = useAppFlow((state) => state.go);
  return (
    <ScreenFrame title="Paper Wings World" subtitle="Fold real paper airplanes. Fly them over the real world.">
      <View style={styles.hubActions}>
        <ActionButton label="Fly" onPress={() => go("planeSelect")} />
        <ActionButton label="Progress" onPress={() => go("progress")} secondary />
        <ActionButton label="Settings" onPress={() => go("settings")} secondary />
      </View>
    </ScreenFrame>
  );
}

function PlaneSelect() {
  const selectedPlaneId = useAppFlow((state) => state.selectedPlaneId);
  const selectPlane = useAppFlow((state) => state.selectPlane);
  const go = useAppFlow((state) => state.go);

  return (
    <ScreenFrame title="Choose a plane" subtitle="Eight folds, eight flight personalities.">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroller}>
        {PLANES.map((plane) => (
          <Pressable
            key={plane.id}
            onPress={() => selectPlane(plane.id)}
            style={[styles.planeCard, selectedPlaneId === plane.id ? styles.selectedCard : null]}
          >
            <PlaneGlyph />
            <Text style={styles.cardTitle}>{plane.name}</Text>
            <Text style={styles.cardMeta}>{plane.difficulty}</Text>
            <Text style={styles.cardBody}>{plane.personality}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ActionButton label="Fold this plane" onPress={() => go("foldCards")} />
    </ScreenFrame>
  );
}

function FoldCards() {
  const go = useAppFlow((state) => state.go);
  const selectedPlaneId = useAppFlow((state) => state.selectedPlaneId);
  const plane = PLANES.find((entry) => entry.id === selectedPlaneId) ?? PLANES[0];
  const [step, setStep] = useState(0);
  const { height, width } = useWindowDimensions();
  const portrait = height > width;
  const lastStep = step === plane.folds.length - 1;
  const changeStep = (next: number) => setStep(Math.max(0, Math.min(plane.folds.length - 1, next)));
  const swipeResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 12,
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx < -42) changeStep(step + 1);
          if (gesture.dx > 42) changeStep(step - 1);
        },
      }),
    [step, plane.folds.length],
  );

  useEffect(() => setStep(0), [selectedPlaneId]);

  return (
    <ImageBackground source={art.beat1} resizeMode="cover" style={styles.foldScreen}>
      <View style={[styles.foldHeader, portrait ? styles.foldHeaderPortrait : null]}>
        <Text style={styles.foldScreenTitle}>Fold {plane.name}</Text>
        <Text style={styles.foldPaperPrompt}>Grab a regular sheet of paper — printer paper is perfect!</Text>
      </View>
      <View {...swipeResponder.panHandlers} style={styles.foldStepStage}>
        <Text style={styles.foldStepLabel}>STEP {step + 1} OF {plane.folds.length}</Text>
        <Image
          resizeMode="contain"
          source={foldArt[plane.id][step]}
          style={{
            height: portrait ? Math.min(height * 0.52, width * 1.02) : height * 0.54,
            width: portrait ? width - 24 : Math.min(width * 0.66, 760),
          }}
        />
        <Text style={[styles.foldInstruction, portrait ? styles.foldInstructionPortrait : null]}>
          {plane.folds[step]}
        </Text>
      </View>
      <View style={styles.foldDots}>
        {plane.folds.map((_, index) => (
          <View key={index} style={[styles.foldDot, index === step ? styles.foldDotActive : null]} />
        ))}
      </View>
      <View style={styles.foldNavigation}>
        <Pressable
          accessibilityLabel="Previous fold step"
          disabled={step === 0}
          onPress={() => changeStep(step - 1)}
          style={[styles.foldArrowButton, step === 0 ? styles.foldArrowDisabled : null]}
        >
          <Text style={styles.foldArrowText}>‹</Text>
        </Pressable>
        {lastStep ? (
          <ActionButton label="I folded it!" onPress={() => go("regionSelect")} />
        ) : (
          <Pressable accessibilityLabel="Next fold step" onPress={() => changeStep(step + 1)} style={styles.foldArrowButton}>
            <Text style={styles.foldArrowText}>›</Text>
          </Pressable>
        )}
      </View>
    </ImageBackground>
  );
}

function RegionSelect() {
  const selectedRegionId = useAppFlow((state) => state.selectedRegionId);
  const selectRegion = useAppFlow((state) => state.selectRegion);
  const go = useAppFlow((state) => state.go);
  const selectedChallengeTier = useAppFlow((state) => state.selectedChallengeTier);
  const selectChallengeTier = useAppFlow((state) => state.selectChallengeTier);
  const resetFlight = useFlightState((state) => state.reset);

  return (
    <ScreenFrame title="Choose a region" subtitle="Each painted world has a course to explore.">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroller}>
        {REGIONS.map((region) => (
          <Pressable
            key={region.id}
            onPress={() => selectRegion(region.id)}
            style={[styles.regionCard, selectedRegionId === region.id ? styles.selectedCard : null]}
          >
            <Image source={art[region.concept]} resizeMode="cover" style={styles.regionImage} />
            <Text style={styles.cardTitle}>{region.name}</Text>
            <Text style={styles.cardBody}>Inspired by {region.inspiredBy}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.tierRow}>
        {(["bronze", "silver", "gold"] as ChallengeTier[]).map((tier) => {
          const goals = CHALLENGE_GOALS[tier];
          return (
            <Pressable
              key={tier}
              onPress={() => selectChallengeTier(tier)}
              style={[styles.tierButton, selectedChallengeTier === tier ? styles.selectedTier : null]}
            >
              <Text style={styles.tierName}>{tier.toUpperCase()}</Text>
              <Text style={styles.tierMeta}>{goals.rings} rings · {goals.thermalChain} thermals</Text>
            </Pressable>
          );
        })}
      </View>
      <ActionButton
        label="Launch"
        onPress={() => {
          resetFlight();
          go("flight");
        }}
      />
    </ScreenFrame>
  );
}

function Summary() {
  const go = useAppFlow((state) => state.go);
  const lastFlight = useAppFlow((state) => state.lastFlight);
  const selectedPlaneId = useAppFlow((state) => state.selectedPlaneId);
  const selectedRegionId = useAppFlow((state) => state.selectedRegionId);
  const progress = useAppFlow((state) => state.progress);
  const selectedChallengeTier = useAppFlow((state) => state.selectedChallengeTier);
  const record = progress[getProgressKey(selectedPlaneId, selectedRegionId)];
  const region = REGIONS.find((entry) => entry.id === selectedRegionId) ?? REGIONS[0];
  const goals = CHALLENGE_GOALS[selectedChallengeTier];

  return (
    <ScreenFrame title="Flight summary" subtitle="The plane always comes home.">
      <View style={styles.summaryGrid}>
        <Metric label="Distance" value={`${Math.round(lastFlight?.distance ?? 0)} m`} />
        <Metric label="Time" value={`${(lastFlight?.time ?? 0).toFixed(1)} s`} />
        <Metric label="Rings" value={`${lastFlight?.rings ?? 0}/${goals.rings}`} />
        <Metric label="Thermals" value={`${lastFlight?.thermalChain ?? 0}/${goals.thermalChain}`} />
        <Metric label="Badge" value={(record?.badge ?? "none").toUpperCase()} />
      </View>
      <View style={styles.summaryNote}>
        <Text style={styles.summaryNoteTitle}>
          {lastFlight?.completedTier ? `${selectedChallengeTier.toUpperCase()} course complete` : "Your next flight can go farther"}
        </Text>
        <Text style={styles.summaryNoteText}>{region.craneFact}</Text>
      </View>
      <View style={styles.hubActions}>
        <ActionButton label="Fly again" onPress={() => go("regionSelect")} />
        <ActionButton label="Progress" onPress={() => go("progress")} secondary />
      </View>
    </ScreenFrame>
  );
}

function Progress() {
  const go = useAppFlow((state) => state.go);
  const progress = useAppFlow((state) => state.progress);

  return (
    <ScreenFrame title="Progress" subtitle="Bronze, silver, and gold for every plane and region.">
      <ScrollView style={styles.progressList}>
        {PLANES.map((plane) => (
          <View key={plane.id} style={styles.progressRow}>
            <Text style={styles.progressPlane}>{plane.name}</Text>
            <View style={styles.badgeRow}>
              {REGIONS.map((region) => {
                const badge = progress[getProgressKey(plane.id, region.id)]?.badge ?? "none";
                return (
                  <Text key={region.id} style={[styles.badge, styles[`badge_${badge}`]]}>
                    {badge === "none" ? "—" : badge[0].toUpperCase()}
                  </Text>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
      <ActionButton label="Back to hub" onPress={() => go("hub")} />
    </ScreenFrame>
  );
}

function Settings({ onUnlockHarness }: { onUnlockHarness: () => void }) {
  const go = useAppFlow((state) => state.go);
  const resetIntroForReplay = useAppFlow((state) => state.resetIntroForReplay);
  const useDeviceClock = useWetlandControls((state) => state.useDeviceClock);
  const setUseDeviceClock = useWetlandControls((state) => state.setUseDeviceClock);
  const versionTaps = useRef({ count: 0, lastTap: 0 });

  const tapVersion = () => {
    const now = Date.now();
    const count = now - versionTaps.current.lastTap < 700
      ? versionTaps.current.count + 1
      : 1;
    versionTaps.current = { count, lastTap: now };
    if (count === 3) {
      versionTaps.current = { count: 0, lastTap: 0 };
      onUnlockHarness();
    }
  };

  return (
    <ScreenFrame title="Settings" subtitle="Local-only. No accounts, ads, analytics, or permissions.">
      <View style={styles.hubActions}>
        <ActionButton label="Watch intro again" onPress={resetIntroForReplay} />
        <ActionButton label="Back to hub" onPress={() => go("hub")} secondary />
      </View>
      <View style={styles.settingRow}>
        <View>
          <Text style={styles.settingTitle}>Use device time</Text>
          <Text style={styles.settingCopy}>Match the sky to your local clock.</Text>
        </View>
        <Switch onValueChange={setUseDeviceClock} value={useDeviceClock} />
      </View>
      <Pressable accessibilityLabel="App version" onPress={tapVersion} style={styles.versionHitArea}>
        <Text style={styles.versionText}>Version 0.0.1</Text>
      </Pressable>
    </ScreenFrame>
  );
}

function ScreenFrame({
  children,
  subtitle,
  title,
}: {
  children: React.ReactNode;
  subtitle: string;
  title: string;
}) {
  const { height, width } = useWindowDimensions();
  const portrait = height > width;
  return (
    <View style={[styles.screenFrame, portrait ? styles.screenFramePortrait : styles.screenFrameLandscape]}>
      <View>
        <Text style={styles.screenTitle}>{title}</Text>
        <Text style={styles.screenSubtitle}>{subtitle}</Text>
      </View>
      {children}
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  secondary,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.actionButton, secondary ? styles.secondaryButton : null]}>
      <Text style={[styles.actionButtonText, secondary ? styles.secondaryButtonText : null]}>{label}</Text>
    </Pressable>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

function PlaneGlyph({ small }: { small?: boolean }) {
  return (
    <View style={[styles.glyph, small ? styles.glyphSmall : null]}>
      <View style={styles.glyphLeft} />
      <View style={styles.glyphRight} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0D1C32",
  },
  loading: {
    alignItems: "center",
    backgroundColor: "#F4EFE3",
    flex: 1,
    justifyContent: "center",
  },
  loadingLogo: {
    height: 120,
    width: "82%",
  },
  loadingText: {
    color: "#2B2B33",
    fontSize: 28,
    fontWeight: "900",
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 28, 36, 0.34)",
  },
  washiScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(244, 239, 227, 0.32)",
  },
  screenFrame: {
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  screenFramePortrait: {
    gap: 14,
    paddingHorizontal: 18,
    paddingTop: 72,
  },
  screenFrameLandscape: {
    gap: 8,
    paddingHorizontal: 22,
    paddingTop: 14,
  },
  screenTitle: {
    color: "#FFF2D5",
    fontSize: 24,
    fontWeight: "900",
  },
  screenSubtitle: {
    color: "#DCEBDF",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 2,
    maxWidth: 760,
  },
  hubActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  settingRow: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(244, 239, 227, 0.9)",
    borderRadius: 8,
    flexDirection: "row",
    gap: 20,
    justifyContent: "space-between",
    minWidth: 310,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  settingTitle: {
    color: "#2B2B33",
    fontSize: 14,
    fontWeight: "900",
  },
  settingCopy: {
    color: "#55616A",
    fontSize: 11,
    marginTop: 2,
  },
  versionHitArea: {
    alignSelf: "flex-start",
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  versionText: {
    color: "rgba(255, 242, 213, 0.58)",
    fontSize: 11,
    fontWeight: "700",
  },
  actionButton: {
    alignItems: "center",
    backgroundColor: "#F6BD55",
    borderColor: "#FFF2D5",
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 132,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  secondaryButton: {
    backgroundColor: "rgba(244, 239, 227, 0.88)",
    borderColor: "rgba(43, 43, 51, 0.18)",
  },
  actionButtonText: {
    color: "#241D17",
    fontSize: 15,
    fontWeight: "900",
  },
  secondaryButtonText: {
    color: "#2B2B33",
  },
  horizontalScroller: {
    flexGrow: 0,
  },
  tierRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tierButton: {
    backgroundColor: "rgba(244, 239, 227, 0.88)",
    borderColor: "rgba(43, 43, 51, 0.18)",
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 132,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  selectedTier: {
    backgroundColor: "#F6BD55",
    borderColor: "#FFF2D5",
    borderWidth: 2,
  },
  tierName: {
    color: "#2B2B33",
    fontSize: 11,
    fontWeight: "900",
  },
  tierMeta: {
    color: "#55616A",
    fontSize: 9,
    fontWeight: "700",
    marginTop: 2,
  },
  planeCard: {
    backgroundColor: "rgba(244, 239, 227, 0.92)",
    borderColor: "rgba(43, 43, 51, 0.16)",
    borderRadius: 8,
    borderWidth: 1,
    height: 165,
    marginRight: 12,
    padding: 14,
    width: 190,
  },
  regionCard: {
    backgroundColor: "rgba(244, 239, 227, 0.92)",
    borderColor: "rgba(43, 43, 51, 0.16)",
    borderRadius: 8,
    borderWidth: 1,
    height: 180,
    marginRight: 12,
    overflow: "hidden",
    width: 240,
  },
  selectedCard: {
    borderColor: "#F6BD55",
    borderWidth: 3,
  },
  regionImage: {
    height: 82,
    width: "100%",
  },
  cardTitle: {
    color: "#2B2B33",
    fontSize: 16,
    fontWeight: "900",
    marginHorizontal: 12,
    marginTop: 6,
  },
  cardMeta: {
    color: "#B03A2E",
    fontSize: 11,
    fontWeight: "900",
    marginHorizontal: 12,
    marginTop: 4,
    textTransform: "uppercase",
  },
  cardBody: {
    color: "#3A4248",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 15,
    marginHorizontal: 12,
    marginTop: 4,
  },
  foldCard: {
    backgroundColor: "rgba(244, 239, 227, 0.94)",
    borderColor: "rgba(43, 43, 51, 0.14)",
    borderRadius: 8,
    borderWidth: 1,
    height: 180,
    justifyContent: "space-between",
    marginRight: 12,
    padding: 10,
    width: 188,
  },
  foldStep: {
    color: "#B03A2E",
    fontSize: 22,
    fontWeight: "900",
  },
  foldArt: {
    alignSelf: "center",
    height: 95,
    width: 132,
  },
  foldMedia: {
    alignSelf: "center",
    height: 95,
    position: "relative",
    width: 132,
  },
  foldPoster: {
    ...StyleSheet.absoluteFillObject,
    height: 95,
    width: 132,
  },
  foldVideo: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0,
  },
  foldVideoReady: {
    opacity: 1,
  },
  foldText: {
    color: "#2B2B33",
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 18,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  metric: {
    backgroundColor: "rgba(11, 22, 35, 0.72)",
    borderColor: "rgba(255, 244, 220, 0.26)",
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 124,
    padding: 14,
  },
  metricLabel: {
    color: "#BFD8CF",
    fontSize: 11,
    fontWeight: "900",
  },
  metricValue: {
    color: "#FFF2D5",
    fontSize: 24,
    fontWeight: "900",
    marginTop: 2,
  },
  summaryNote: {
    backgroundColor: "rgba(244, 239, 227, 0.92)",
    borderRadius: 8,
    maxWidth: 560,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  summaryNoteTitle: {
    color: "#2B2B33",
    fontSize: 14,
    fontWeight: "900",
  },
  summaryNoteText: {
    color: "#55616A",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 3,
  },
  progressList: {
    maxHeight: 360,
  },
  progressRow: {
    alignItems: "center",
    backgroundColor: "rgba(244, 239, 227, 0.92)",
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  progressPlane: {
    color: "#2B2B33",
    fontSize: 15,
    fontWeight: "900",
  },
  badgeRow: {
    flexDirection: "row",
    gap: 6,
  },
  badge: {
    borderRadius: 8,
    color: "#2B2B33",
    fontSize: 12,
    fontWeight: "900",
    minWidth: 28,
    overflow: "hidden",
    paddingHorizontal: 6,
    paddingVertical: 4,
    textAlign: "center",
  },
  badge_none: {
    backgroundColor: "#D3D7D3",
  },
  badge_bronze: {
    backgroundColor: "#B9814D",
  },
  badge_silver: {
    backgroundColor: "#C9D4D8",
  },
  badge_gold: {
    backgroundColor: "#F6BD55",
  },
  introTitleBlock: {
    alignItems: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 46,
  },
  introTitlePortrait: {
    top: 70,
  },
  lineageArt: {
    position: "absolute",
  },
  logo: {
    height: 108,
    width: "82%",
  },
  seal: {
    alignItems: "center",
    backgroundColor: "#B03A2E",
    height: 42,
    justifyContent: "center",
    marginTop: -8,
    width: 42,
  },
  sealText: {
    color: "#F4EFE3",
    fontSize: 18,
    fontWeight: "900",
  },
  introCopy: {
    color: "#2B2B33",
    fontSize: 22,
    fontWeight: "900",
    lineHeight: 30,
    textAlign: "center",
  },
  narrationCard: {
    alignSelf: "center",
    backgroundColor: "rgba(255, 250, 238, 0.94)",
    borderColor: "rgba(43, 43, 51, 0.2)",
    borderRadius: 8,
    borderWidth: 1,
    bottom: 24,
    maxWidth: 560,
    paddingHorizontal: 24,
    paddingVertical: 14,
    position: "absolute",
    width: "62%",
  },
  narrationCardPortrait: {
    bottom: 54,
    width: "88%",
  },
  skip: {
    backgroundColor: "rgba(244, 239, 227, 0.86)",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    position: "absolute",
    right: 18,
    top: 18,
    zIndex: 5,
  },
  skipText: {
    color: "#2B2B33",
    fontSize: 13,
    fontWeight: "900",
  },
  foldStage: {
    bottom: 46,
    height: 170,
    left: 0,
    position: "absolute",
    right: 0,
  },
  paperPoly: {
    alignSelf: "center",
    backgroundColor: "#FFF8EA",
    borderColor: "rgba(43, 43, 51, 0.12)",
    borderRadius: 8,
    borderWidth: 1,
    height: 118,
    transform: [{ rotate: "-7deg" }],
    width: 168,
  },
  paperCrane: {
    height: 68,
    transform: [{ rotate: "8deg" }, { skewX: "-22deg" }],
    width: 150,
  },
  paperWing: {
    alignSelf: "center",
    backgroundColor: "rgba(255, 248, 234, 0.86)",
    height: 64,
    marginTop: -72,
    transform: [{ rotate: "16deg" }, { skewX: "28deg" }],
    width: 112,
  },
  paperWingOpen: {
    transform: [{ rotate: "-18deg" }, { skewX: "-34deg" }],
  },
  introOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  beginCard: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: "rgba(244, 239, 227, 0.92)",
    borderColor: "rgba(43, 43, 51, 0.18)",
    borderRadius: 8,
    borderWidth: 1,
    bottom: 34,
    gap: 12,
    padding: 18,
    position: "absolute",
    width: 340,
  },
  foldScreen: {
    backgroundColor: "#F4EFE3",
    flex: 1,
    paddingBottom: 14,
  },
  foldHeader: {
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  foldHeaderPortrait: {
    paddingTop: 64,
  },
  foldScreenTitle: {
    color: "#2B2B33",
    fontSize: 24,
    fontWeight: "900",
  },
  foldPaperPrompt: {
    color: "#55616A",
    fontSize: 13,
    fontWeight: "800",
    marginTop: 5,
    textAlign: "center",
  },
  foldStepStage: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  foldStepLabel: {
    color: "#B03A2E",
    fontSize: 11,
    fontWeight: "900",
    marginBottom: 2,
  },
  foldInstruction: {
    color: "#2B2B33",
    fontSize: 22,
    fontWeight: "900",
    marginTop: 4,
    textAlign: "center",
  },
  foldInstructionPortrait: {
    fontSize: 25,
    marginTop: 10,
  },
  foldDots: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    marginBottom: 10,
  },
  foldDot: {
    backgroundColor: "rgba(43, 43, 51, 0.22)",
    borderRadius: 5,
    height: 8,
    width: 8,
  },
  foldDotActive: {
    backgroundColor: "#B03A2E",
    width: 22,
  },
  foldNavigation: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 8,
    paddingHorizontal: 18,
  },
  foldArrowButton: {
    alignItems: "center",
    backgroundColor: "#F6BD55",
    borderColor: "rgba(43, 43, 51, 0.2)",
    borderRadius: 8,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 48,
  },
  foldArrowDisabled: {
    opacity: 0.28,
  },
  foldArrowText: {
    color: "#241D17",
    fontSize: 34,
    fontWeight: "700",
    lineHeight: 36,
  },
  beginTitle: {
    color: "#2B2B33",
    fontSize: 18,
    fontWeight: "900",
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: "#B03A2E",
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 11,
  },
  primaryButtonText: {
    color: "#F4EFE3",
    fontSize: 16,
    fontWeight: "900",
  },
  glyph: {
    height: 66,
    marginBottom: 6,
    width: 96,
  },
  glyphSmall: {
    transform: [{ scale: 0.72 }],
  },
  glyphLeft: {
    backgroundColor: "#F7F0DB",
    borderColor: "rgba(43, 43, 51, 0.14)",
    borderWidth: 1,
    height: 52,
    left: 32,
    position: "absolute",
    top: 6,
    transform: [{ rotate: "-24deg" }, { skewX: "-20deg" }],
    width: 42,
  },
  glyphRight: {
    backgroundColor: "#E5EFF1",
    borderColor: "rgba(43, 43, 51, 0.14)",
    borderWidth: 1,
    height: 52,
    left: 48,
    position: "absolute",
    top: 6,
    transform: [{ rotate: "24deg" }, { skewX: "20deg" }],
    width: 42,
  },
});
