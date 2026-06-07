import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { clockWipe } from "@remotion/transitions/clock-wipe";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";

type Scene = {
  eyebrow: string;
  headline: string;
  body: string;
  color: string;
  accent: string;
};

const scenes: Scene[] = [
  {
    eyebrow: "0-3초 훅",
    headline: "이 숫자 그냥 넘기면 손해입니다",
    body: "건강검진표에서 대부분이 놓치는 신호를 바로 짚어드립니다.",
    color: "#101417",
    accent: "#e7ff5e",
  },
  {
    eyebrow: "반전",
    headline: "정상 범위도 안심 신호가 아닐 수 있습니다",
    body: "지난 결과와 비교했을 때 올라가는 속도가 더 중요합니다.",
    color: "#18111f",
    accent: "#ff5e8a",
  },
  {
    eyebrow: "체크리스트",
    headline: "혈압, 혈당, 콜레스테롤을 같이 보세요",
    body: "하나만 볼 때보다 세 숫자의 조합이 생활습관 경고등이 됩니다.",
    color: "#0f1720",
    accent: "#62d7ff",
  },
  {
    eyebrow: "저장 유도",
    headline: "검진표 받는 날 이 순서로 확인하세요",
    body: "저장해두고 병원 상담 전에 한 번만 다시 보세요.",
    color: "#15170d",
    accent: "#8fff6a",
  },
];

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

function useEase(start: number, end: number) {
  const frame = useCurrentFrame();

  return interpolate(frame, [start, end], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
}

function KineticBackground({ scene }: { scene: Scene }) {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, 90], [0, 1], clamp);
  const pulse = Math.sin(frame / 6) * 0.5 + 0.5;

  return (
    <AbsoluteFill
      style={{
        background: scene.color,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: -180,
          background: `radial-gradient(circle at ${28 + drift * 36}% ${18 + pulse * 20}%, ${scene.accent}66, transparent 28%),
            radial-gradient(circle at ${70 - drift * 28}% 72%, #ffffff1f, transparent 24%),
            linear-gradient(145deg, #000000, transparent 56%)`,
          filter: "blur(6px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
          backgroundSize: "54px 54px",
          opacity: 0.22,
          transform: `translateY(${(frame % 54) - 54}px)`,
        }}
      />
    </AbsoluteFill>
  );
}

function ScanLines() {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        background:
          "repeating-linear-gradient(0deg, transparent 0px, transparent 7px, rgba(255,255,255,0.08) 8px)",
        opacity: 0.12 + Math.sin(frame / 4) * 0.025,
        mixBlendMode: "screen",
      }}
    />
  );
}

function SceneCard({ scene, index }: { scene: Scene; index: number }) {
  const frame = useCurrentFrame();
  const enter = useEase(0, 24);
  const punch = interpolate(frame, [8, 18, 30], [0.94, 1.08, 1], {
    ...clamp,
    easing: Easing.bezier(0.34, 1.56, 0.64, 1),
  });
  const camera = interpolate(frame, [0, 90], [1.08, 1.18], clamp);
  const revealChars = Math.floor(interpolate(frame, [18, 58], [0, scene.body.length], clamp));
  const underline = interpolate(frame, [24, 42], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill>
      <KineticBackground scene={scene} />
      <ScanLines />
      <div
        style={{
          position: "absolute",
          inset: 72,
          border: `3px solid ${scene.accent}`,
          opacity: 0.25,
          transform: `scale(${camera}) rotate(${index % 2 === 0 ? -1.5 : 1.5}deg)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 72,
          right: 72,
          top: 154,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          opacity: enter,
          transform: `translateY(${interpolate(enter, [0, 1], [-24, 0])}px)`,
        }}
      >
        <div
          style={{
            border: `3px solid ${scene.accent}`,
            color: scene.accent,
            borderRadius: 999,
            padding: "16px 26px",
            fontSize: 34,
            fontWeight: 900,
          }}
        >
          {scene.eyebrow}
        </div>
        <div style={{ color: "#ffffff99", fontSize: 30, fontWeight: 800 }}>#{index + 1}</div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 72,
          right: 72,
          top: 420,
          transform: `scale(${punch}) translateX(${Math.sin(frame / 3) * 3}px)`,
          transformOrigin: "left center",
        }}
      >
        <h1
          style={{
            margin: 0,
            color: "#fff",
            fontSize: 118,
            lineHeight: 1.02,
            letterSpacing: 0,
            fontWeight: 950,
            textShadow: `0 12px 0 #000000, 0 0 42px ${scene.accent}55`,
          }}
        >
          {scene.headline}
        </h1>
        <div
          style={{
            width: `${underline * 88}%`,
            height: 20,
            marginTop: 32,
            background: scene.accent,
            boxShadow: `0 0 32px ${scene.accent}`,
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: 72,
          right: 72,
          bottom: 220,
          minHeight: 280,
          borderLeft: `10px solid ${scene.accent}`,
          background: "rgba(0,0,0,0.48)",
          padding: "38px 42px",
          color: "#fff",
          fontSize: 48,
          lineHeight: 1.32,
          fontWeight: 750,
        }}
      >
        {scene.body.slice(0, revealChars)}
        <span style={{ color: scene.accent }}>{frame % 18 < 9 ? "|" : ""}</span>
      </div>
      <div
        style={{
          position: "absolute",
          left: 72,
          right: 72,
          bottom: 82,
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 14,
        }}
      >
        {["확인", "비교", "저장"].map((item, itemIndex) => (
          <div
            key={item}
            style={{
              height: 76,
              display: "grid",
              placeItems: "center",
              background: itemIndex === index % 3 ? scene.accent : "#ffffff18",
              color: itemIndex === index % 3 ? "#070707" : "#ffffff",
              fontSize: 34,
              fontWeight: 900,
              borderRadius: 8,
            }}
          >
            {item}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
}

function LightFlash() {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 6, 22], [0, 0.72, 0], clamp);
  const x = interpolate(frame, [0, 22], [-280, 760], clamp);

  return (
    <AbsoluteFill style={{ opacity, mixBlendMode: "screen" }}>
      <div
        style={{
          width: 280,
          height: 2300,
          background: "linear-gradient(90deg, transparent, #fff, transparent)",
          transform: `translateX(${x}px) rotate(18deg)`,
          filter: "blur(8px)",
        }}
      />
    </AbsoluteFill>
  );
}

export const ViralShort = () => {
  const { fps } = useVideoConfig();
  const timing = linearTiming({ durationInFrames: Math.round(fps * 0.35) });

  return (
    <AbsoluteFill style={{ background: "#050505", fontFamily: "Arial, sans-serif" }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={96}>
          <SceneCard scene={scenes[0]} index={0} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: "from-left" })} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={96}>
          <SceneCard scene={scenes[1]} index={1} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={96}>
          <SceneCard scene={scenes[2]} index={2} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={clockWipe({ height: 1920, width: 1080 })} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={96}>
          <SceneCard scene={scenes[3]} index={3} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={timing} />
      </TransitionSeries>
      <Sequence from={84} durationInFrames={24}>
        <LightFlash />
      </Sequence>
      <Sequence from={174} durationInFrames={24}>
        <LightFlash />
      </Sequence>
      <Sequence from={264} durationInFrames={24}>
        <LightFlash />
      </Sequence>
    </AbsoluteFill>
  );
};
