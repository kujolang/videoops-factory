"""Create the original music and transition effects with no external samples."""
import math
import random
import struct
import subprocess
import tempfile
import wave
from pathlib import Path

RATE = 24000
DURATION = 38
OUTPUT = Path(__file__).resolve().parent / "film" / "assets"
CHORDS = (
    (55.00, 110.00, 130.81, 164.81, 246.94),
    (43.65, 130.81, 164.81, 174.61, 220.00),
    (65.41, 130.81, 146.83, 196.00, 261.63),
    (49.00, 98.00, 146.83, 174.61, 220.00),
)
CUES = (4.05, 7.7, 12.85, 13.57, 19.06, 23.8, 30.58)
TAU = math.tau


def music(time, side):
    bar = min(int(time / 4.8), 7)
    beat = time - bar * 4.8
    fade = min(time / 1.1, 1, (DURATION - time) / 1.5)
    pad = 0.0
    for index, note in enumerate(CHORDS[bar % 4]):
        sway = 0.88 + 0.12 * math.sin(TAU * (0.31 * time + index * 0.14))
        drift = note * (1 + side * (index + 1) * 0.00013)
        pad += math.sin(TAU * drift * time) * sway / (1 + index * 0.25)
    note = CHORDS[bar % 4][2 + int(beat / 0.6) % 3] * 2
    pulse = beat % 0.6
    keys = math.sin(TAU * note * pulse) * (1 - math.exp(-pulse * 130)) * math.exp(-pulse * 10)
    chord_fade = min(beat * 6, (4.8 - beat) * 6, 1.0)
    return fade * (0.010 * pad * chord_fade + 0.014 * keys)


def effects(time, rng):
    cue = next((start for start in CUES if 0 <= time - start < 0.47), None)
    if cue is None:
        return 0.0
    age = time - cue
    swell = math.sin(math.pi * age / 0.47) ** 2
    glide = math.sin(TAU * (160 * age - 48 * age * age))
    tick = math.sin(TAU * 760 * age) * min(age * 300, 1) * math.exp(-age * 60)
    return swell * (0.025 * glide + 0.017 * rng.uniform(-1, 1)) + 0.027 * tick


def export(name, samples):
    with tempfile.TemporaryDirectory() as temp:
        source = Path(temp) / "track.wav"
        with wave.open(str(source), "wb") as file:
            file.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
            data = bytearray()
            for index in range(RATE * DURATION):
                left, right = samples(index / RATE)
                data.extend(struct.pack("<hh", round(left * 32767), round(right * 32767)))
            file.writeframes(data)
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-y", "-i", str(source), "-c:a", "aac",
             "-ar", "48000", "-b:a", "128k", str(OUTPUT / (name + ".m4a"))],
            check=True,
        )


def stereo_effects(time, rng):
    sample = effects(time, rng)
    return sample * 0.9, sample


if __name__ == "__main__":
    noise = random.Random(126)
    export("score", lambda time: (music(time, -1), music(time, 1)))
    export("effects", lambda time: stereo_effects(time, noise))
