import { describe, it, expect } from "vitest";
import { isRescue, routeTracks, type MediabunnyPlayer, type EngineRescue } from "../mediabunnyPlayer";

// Phase-3 routing is runtime-driven (the engine attempt IS the probe), so the
// real coverage lives in the battery's engine-smoke section. This pins the
// one pure piece: the discriminator VideoPanel branches on.
describe("isRescue", () => {
  it("discriminates rescue verdicts from players", () => {
    const verdicts: EngineRescue[] = [
      { rescue: "undecodable" },
      { rescue: "hdr" },
      { rescue: "error" },
    ];
    for (const v of verdicts) expect(isRescue(v)).toBe(true);
    expect(isRescue({ duration: 5, currentTime: () => 0 } as unknown as MediabunnyPlayer)).toBe(false);
  });
});

describe("routeTracks", () => {
  const base = { hasVideo: true, videoDecodable: true, hasAudio: true, audioDecodable: true, elementCanPlay: true };

  it("keeps fully decodable files on the engine", () => {
    expect(routeTracks(base)).toBeNull();
  });

  it("keeps audio-less video on the engine", () => {
    expect(routeTracks({ ...base, hasAudio: false, audioDecodable: false })).toBeNull();
  });

  it("rescues decodable video with undecodable audio to the element (#52: AAC on WKWebView)", () => {
    expect(routeTracks({ ...base, audioDecodable: false })).toBe("audio-undecodable");
  });

  it("plays silent on the engine when the element can't play the file either", () => {
    expect(routeTracks({ ...base, audioDecodable: false, elementCanPlay: false })).toBeNull();
  });

  it("rescues when nothing decodes", () => {
    expect(routeTracks({ ...base, videoDecodable: false, audioDecodable: false })).toBe("undecodable");
    expect(routeTracks({ ...base, hasVideo: false, videoDecodable: false, audioDecodable: false })).toBe("undecodable");
  });

  it("keeps decodable audio with undecodable video on the engine (audio-only playback)", () => {
    expect(routeTracks({ ...base, videoDecodable: false })).toBeNull();
  });
});
