import path from "node:path";
import fs from "node:fs/promises";
import { command } from "./process.mjs";
export const revision = "a08a238ef37841e9a03dfda31c40f7a56df5bb70";

// Blood interpolates dollar signs. Use a deliberately small literal alphabet.
export function film(plan, plate = false) {
  const { fps, width, height, frames, scenes } = plan;
  if (
    width !== 1920 ||
    height !== 1080 ||
    ![24, 30].includes(fps) ||
    !Number.isSafeInteger(frames) ||
    frames < 1 ||
    frames > fps * 180 ||
    (frames * 1000) % fps
  )
    throw Error("Native profile requires HD and integral milliseconds");
  const titles = plate
    ? ""
    : scenes
        .map((s, i) => {
          if (
            !/^[A-Za-z0-9 .,!?-]{1,26}$/.test(s.headline) ||
            ![s.first, s.end].every(Number.isSafeInteger) ||
            s.assetId
          )
            throw Error(
              "Native titles require 1–26 plain Latin characters and no footage",
            );
          return `            if t >= ${Math.round((s.first * 1e9) / fps)}u64 && t < ${Math.round((s.end * 1e9) / fps)}u64 {
                stage.type_line(mut v, "title${i}", "${s.headline}", 92.0, 186.0, bloodshot.TypeStyle.new(44.0, ui.FACE_REGULAR, PAPER))
            }`;
        })
        .join("\n");
  return `namespace bloodshot.vops

priv const NIGHT: ui.Color = ui.Color.srgb(12u8, 25u8, 38u8, 1.0)
priv const PAPER: ui.Color = ui.Color.srgb(246u8, 243u8, 227u8, 1.0)
priv const LIGHT: ui.Color = ui.Color.srgb(87u8, 224u8, 181u8, 1.0)

@derive(Copy)
pub struct Pulse { pub length: u64 }

impl bloodshot.Painter for Pulse {
    fn draw(r: Pulse, sample: bloodshot.Sample, mut stage: bloodshot.Stage, mut v: ui.View<bloodshot.PreviewMsg>) {
        let t = sample.t_ns
        let root = v.style(ui.Style { bg: .Some(NIGHT) })
        v.stack("root", ui.Box { style: root, w: ui.Sizing.Fill, h: ui.Sizing.Fill }) { mut v =>
            let k = bloodshot.ramp(t, 0u64, r.length)
            for i in 0..32 {
                let x = i.to_f32() * 24.0
                let h = 4.0 + 64.0 * bloodshot.ramp(t, bloodshot.ms(i * 70u64), bloodshot.ms(600))
                let ink = if x < k * 768.0 { LIGHT } else { PAPER }
                let _ = bloodshot.draw_panel_spec(mut v, "tick$i", ui.Rect.new(92.0 + x, 400.0 - h, 10.0, h), bloodshot.PanelSpec { fill: ink })
            }
${titles}
        }
    }
}

priv fn film() -> bloodshot.Scene<Pulse> needs { std.sys.Fs, bloodshot.TextHost } fails { bloodshot.Error } {
    let seq = bloodshot.Seq.new()
    let _ = seq.beat("Pulse")
    let end = bloodshot.ms(${(frames * 1000) / fps})
    seq.seek(end)
    bloodshot.Scene<Pulse> {
        title: "Pulse", duration_ns: end, tl: seq.compile_timeline()?
        spec: bloodshot.CanvasSpec { fps: bloodshot.Fps(${fps}u32), ..bloodshot.CanvasSpec.hd1080p60() }
        rig: Pulse { length: end }
        audio: []
    }
}

pub fn main() -> u8 {
    provide { bloodshot.FilmHost } {
        try { bloodshot.run_cli(film()?) } catch {
            e => { std.sys.Stdio.eprintln(e.detail); 1u8 }
        }
    }
}
`;
}

export async function native(plan, workspace) {
  const folder = path.join(workspace, "production/bloodshot");
  await fs.mkdir(folder, { recursive: true });
  const source = path.join(folder, "vops.blood");
  await fs.writeFile(source, film(plan, plan.engine === "hybrid"));
  const worker = process.env.VIDEOOPS_BLOODSHOT_CONTAINER;
  if (!/^[a-f0-9]{64}$/.test(worker || ""))
    throw Error(
      "Set VIDEOOPS_BLOODSHOT_CONTAINER to a prepared, disconnected container ID",
    );
  const opts = {
    inheritEnv: false,
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      DOCKER_CONTEXT: process.env.DOCKER_CONTEXT,
    },
  };
  const docker = (args, extra) =>
    command("docker", args, { ...opts, ...extra });
  const networks = await docker([
    "inspect",
    "--format",
    "{{json .NetworkSettings.Networks}}",
    worker,
  ]);
  if (Object.keys(JSON.parse(networks.out)).some((n) => n !== "none"))
    throw Error("Disconnect Bloodshot worker networking");
  const name = path.basename(workspace);
  if (!/^[a-zA-Z0-9-]+$/.test(name)) throw Error("Invalid workspace");
  const dest = "/film/target/" + name + ".mp4";
  const start = Date.now();
  const run =
    'test "$(cat REVISION)" = ' +
    revision +
    '; mkdir -p target; exec 9>target/production.lock; flock -n 9; cat > target/request.blood; cmp -s target/request.blood src/examples/flagship/vops.blood || cp target/request.blood src/examples/flagship/vops.blood; timeout 1500 bash scripts/bloodshot render vops "$1" --no-audio';
  const result = await docker(
    ["exec", "-i", "-w", "/film", worker, "bash", "-ec", run, "render", dest],
    { timeout: 1600000, allowNonzero: true, input: await fs.readFile(source) },
  );
  await fs.writeFile(
    path.join(folder, "build.json"),
    JSON.stringify({ revision, ms: Date.now() - start, ...result }),
  );
  if (result.code !== 0)
    throw Error(
      "Bloodshot build failed. Inspect production/bloodshot/build.json",
    );
  const picture = path.join(folder, "picture.mp4");
  const { out } = await docker(["exec", worker, "cat", dest], {
    binary: true,
    maxBytes: 128000000,
  });
  await fs.writeFile(picture, out, { flag: "wx" });
  await docker(["exec", worker, "rm", "--", dest]);
  return picture;
}
