import { Fragment, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Svg, {
    Circle,
    Line,
    Polyline,
    Rect,
    Text as SvgText,
} from "react-native-svg";

import type { AngleSample, Rep } from "@/analysis/rep-detection";
import { linearScale, toPolylineSegments } from "@/lib/chart-math";

// Fixed angle axis so charts are comparable across recordings and clients
const ANGLE_DOMAIN: [number, number] = [30, 180];
const GRID_ANGLES = [60, 90, 120, 150, 180];
const TIME_TICK_SECONDS = 5;
const PAD = { left: 34, right: 8, top: 8, bottom: 20 };

const COLORS = {
  line: "#10b981",
  grid: "#1f2a37",
  label: "#8b95a5",
  repBand: "rgba(16, 185, 129, 0.10)",
  bottom: "#f59e0b",
};

interface AngleChartProps {
  series: readonly AngleSample[];
  reps: readonly Rep[];
  height?: number;
}

/** Knee angle over time, with shaded rep bands and markers at each rep's bottom. */
export function AngleChart({ series, reps, height = 200 }: AngleChartProps) {
  // SVG needs an explicit pixel width; measure the container once laid out
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) =>
    setWidth(e.nativeEvent.layout.width);

  const tEnd = series.length > 0 ? series[series.length - 1].t : 0;
  const plotRight = Math.max(width - PAD.right, PAD.left);
  const plotBottom = height - PAD.bottom;

  const x = linearScale([0, Math.max(tEnd, 1)], [PAD.left, plotRight]);
  const y = linearScale(ANGLE_DOMAIN, [plotBottom, PAD.top]);

  const segments = width > 0 ? toPolylineSegments(series, x, y) : [];

  const timeTicks: number[] = [];
  for (let s = 0; s * 1000 <= tEnd; s += TIME_TICK_SECONDS) timeTicks.push(s);

  return (
    <View onLayout={onLayout} style={{ height }}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {/* Rep bands (behind everything) */}
          {reps.map((rep) => (
            <Rect
              key={`band-${rep.startT}`}
              x={x(rep.startT)}
              y={PAD.top}
              width={Math.max(x(rep.endT) - x(rep.startT), 1)}
              height={plotBottom - PAD.top}
              fill={COLORS.repBand}
            />
          ))}

          {/* Horizontal grid + angle labels */}
          {GRID_ANGLES.map((angle) => (
            <Fragment key={`grid-${angle}`}>
              <Line
                x1={PAD.left}
                x2={plotRight}
                y1={y(angle)}
                y2={y(angle)}
                stroke={COLORS.grid}
                strokeWidth={1}
              />
              <SvgText
                x={PAD.left - 6}
                y={y(angle) + 4}
                fontSize={10}
                fill={COLORS.label}
                textAnchor="end"
              >
                {`${angle}°`}
              </SvgText>
            </Fragment>
          ))}

          {/* Time labels */}
          {timeTicks.map((s) => (
            <SvgText
              key={`tick-${s}`}
              x={x(s * 1000)}
              y={height - 4}
              fontSize={10}
              fill={COLORS.label}
              textAnchor="middle"
            >
              {`${s}s`}
            </SvgText>
          ))}

          {/* Angle signal, broken at gaps */}
          {segments.map((points, i) => (
            <Polyline
              key={`seg-${i}`}
              points={points}
              fill="none"
              stroke={COLORS.line}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}

          {/* Rep bottoms */}
          {reps.map((rep) => (
            <Circle
              key={`bottom-${rep.bottomT}`}
              cx={x(rep.bottomT)}
              cy={y(rep.minAngle)}
              r={4}
              fill={COLORS.bottom}
            />
          ))}
        </Svg>
      )}
    </View>
  );
}
