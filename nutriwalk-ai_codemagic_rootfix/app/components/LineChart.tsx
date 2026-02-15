import React from "react";
import { View } from "react-native";
import Svg, { Polyline, Line, Text as SvgText, Circle } from "react-native-svg";

type Props = {
  values: number[];
  width?: number;
  height?: number;
  showDots?: boolean;
};

export default function LineChart({ values, width = 320, height = 140, showDots = true }: Props) {
  if (!values.length) return <View />;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = 12;

  const range = max - min || 1;

  const pts = values.map((v, i) => {
    const x = pad + (i * (width - pad * 2)) / Math.max(1, values.length - 1);
    const y = height - pad - ((v - min) * (height - pad * 2)) / range;
    return { x, y, v };
  });

  const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      <Line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="#999" />
      <Line x1={pad} y1={pad} x2={pad} y2={height - pad} stroke="#999" />

      <Polyline points={poly} fill="none" stroke="#000" strokeWidth={2} />

      {showDots
        ? pts.map((p, idx) => <Circle key={idx} cx={p.x} cy={p.y} r={2.5} fill="#000" />)
        : null}

      <SvgText x={pad} y={pad - 2} fontSize="10">
        {max.toFixed(1)}
      </SvgText>
      <SvgText x={pad} y={height - 2} fontSize="10">
        {min.toFixed(1)}
      </SvgText>
    </Svg>
  );
}
