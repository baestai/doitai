import { Composition } from "remotion";
import { ViralShort } from "./ViralShort";

export const RemotionRoot = () => {
  return (
    <Composition
      id="ViralShort"
      component={ViralShort}
      durationInFrames={360}
      fps={30}
      height={1920}
      width={1080}
    />
  );
};
