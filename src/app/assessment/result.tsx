import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Share, Text, View } from "react-native";

import { AngleChart } from "@/components/angle-chart";
import { Screen } from "@/components/screen";
import { StatCard } from "@/components/stat-card";
import { formatAnalysisReport } from "@/lib/analysis-report";
import {
    formatDegrees,
    formatSeconds,
    formatSignedDegrees,
} from "@/lib/format";
import { getCurrentSession } from "@/store/recording-session";

export default function AssessmentResult() {
  const router = useRouter();
  // Read once on mount: the session does not change while this screen is open
  const [session] = useState(getCurrentSession);

  if (session == null) {
    return (
      <Screen scrollable={false}>
        <View className="flex-1 items-center justify-center">
          <Text className="mb-6 text-base text-muted">
            No recording to show.
          </Text>
          <Pressable
            onPress={() => router.back()}
            className="rounded-2xl bg-accent px-6 py-3"
          >
            <Text className="font-semibold text-accent-foreground">Back</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const { recording, analysis } = session;
  const durationSec = recording.durationMs / 1000;
  const fps = durationSec > 0 ? recording.frames.length / durationSec : 0;

  const shareReport = () => {
    Share.share({
      title: "RepCheck report",
      message: formatAnalysisReport(recording, analysis),
    }).catch((e) => console.error("share failed:", e));
  };

  return (
    <Screen>
      {/* Header */}
      <View className="mb-6 pt-2">
        <Text className="text-sm font-medium text-muted">Squat analysis</Text>
        <Text className="mt-0.5 text-2xl font-bold text-foreground">
          {analysis.reps.length} {analysis.reps.length === 1 ? "rep" : "reps"}
        </Text>
        <Text className="mt-1 text-sm text-muted">
          {analysis.side == null
            ? "No knee was reliably visible"
            : `Measured on the ${analysis.side} side`}
        </Text>
      </View>

      {/* Summary stats */}
      <View className="flex-row gap-3">
        <StatCard label="Avg depth" value={formatDegrees(analysis.avgDepth)} />
        <StatCard
          label="Depth spread"
          value={formatDegrees(analysis.depthSpread)}
        />
      </View>
      <View className="mt-3 flex-row gap-3">
        <StatCard
          label="Avg descent"
          value={formatSeconds(analysis.avgDescentMs)}
        />
        <StatCard
          label="Avg ascent"
          value={formatSeconds(analysis.avgAscentMs)}
        />
      </View>
      <View className="mt-3 flex-row gap-3">
        <StatCard
          label="Trunk − shin"
          value={formatSignedDegrees(analysis.avgTrunkShinDiff)}
        />
      </View>

      {/* Angle over time */}
      {analysis.angleSeries.length > 0 && (
        <View className="mt-6 rounded-2xl border border-border bg-surface px-2 py-3">
          <Text className="mb-2 px-2 text-xs font-semibold uppercase text-muted">
            {analysis.side} knee angle
          </Text>
          <AngleChart series={analysis.angleSeries} reps={analysis.reps} />
        </View>
      )}

      {/* Per-rep list */}
      <View className="mt-6">
        <Text className="mb-3 text-base font-semibold text-foreground">
          Reps
        </Text>
        {analysis.reps.length === 0 ? (
          <Text className="text-sm text-muted">
            No complete reps detected. Make sure your whole body, including
            feet, is in frame and that you return to standing between reps.
          </Text>
        ) : (
          <View className="gap-2">
            {analysis.reps.map((rep) => (
              <View
                key={rep.index}
                className="rounded-2xl border border-border bg-surface px-4 py-3"
              >
                <View className="flex-row items-center justify-between">
                  <Text className="font-semibold text-foreground">
                    Rep {rep.index}
                  </Text>
                  <Text className="text-sm text-muted">
                    {formatDegrees(rep.minAngle)} · ↓{" "}
                    {formatSeconds(rep.descentMs)} · ↑{" "}
                    {formatSeconds(rep.ascentMs)}
                  </Text>
                </View>
                <Text className="mt-1 text-sm text-muted">
                  Trunk {formatDegrees(rep.trunkLean)} · Shin{" "}
                  {formatDegrees(rep.shinAngle)} · Diff{" "}
                  {formatSignedDegrees(rep.trunkShinDiff)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Capture quality */}
      <View className="mt-6 rounded-2xl border border-border bg-surface px-4 py-3">
        <Text className="mb-1 text-xs font-semibold uppercase text-muted">
          Capture quality
        </Text>
        <Text className="text-sm text-foreground">
          {recording.frames.length} frames · {durationSec.toFixed(1)} s · ~
          {fps.toFixed(0)} fps
        </Text>
        <Text className="text-sm text-foreground">
          {(analysis.validFrameRatio * 100).toFixed(0)}% frames with a valid
          knee angle · {recording.cameraPosition} camera
        </Text>
      </View>

      {/* Actions */}
      <Pressable
        onPress={shareReport}
        className="mt-6 items-center rounded-2xl border border-border bg-surface py-4"
      >
        <Text className="font-semibold text-foreground">Share report</Text>
      </Pressable>
      <View className="mt-3 flex-row gap-3">
        <Pressable
          onPress={() => router.replace("/assessment/new")}
          className="flex-1 items-center rounded-2xl border border-border bg-surface py-4"
        >
          <Text className="font-semibold text-foreground">Record again</Text>
        </Pressable>
        <Pressable
          onPress={() => router.back()}
          className="flex-1 items-center rounded-2xl bg-accent py-4"
        >
          <Text className="font-semibold text-accent-foreground">Done</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
