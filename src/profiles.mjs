import { formats } from "./plan.mjs";
import { revision } from "./bloodshot.mjs";

export function profiles() {
  const browser = {
    formats: Object.keys(formats),
    visualAssets: ["image", "video"],
    clientPacks: true,
    requires: ["HyperFrames", "Chrome", "FFmpeg"],
  };
  const native = {
    formats: ["16:9"],
    visualAssets: [],
    clientPacks: false,
    pack: "harbor",
    wholeMilliseconds: true,
    worker: "disconnected Linux x86-64",
    revision,
    requires: ["Docker", "Bloodshot", "Blood", "FFmpeg"],
  };
  return {
    formats,
    engines: ["auto", "hyperframes", "bloodshot", "hybrid"],
    fps: [24, 30],
    defaultEngine: "hyperframes",
    limits: {
      maxSeconds: 180,
      maxScenes: 60,
      maxAssets: 64,
      audio: "one premixed narration track or silence",
      captions: ["srt", "vtt"],
    },
    profiles: {
      hyperframes: browser,
      bloodshot: { ...native, title: "plain Latin, up to 26 characters" },
      hybrid: {
        ...native,
        requires: [...new Set([...native.requires, ...browser.requires])],
        plate: "opaque",
        titles: "browser",
      },
    },
    approval: "independent exact-candidate review",
  };
}
