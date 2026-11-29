"""Bake the owner's PoleDance.zip routine onto a booth actor's humanoid GLB."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import numpy as np

from build_plugplay_rehearsal import pole_tracks
from retarget_world import GLB, add_clip, qinv, qrot, save, slerp, worlds


NAME = "low-quay-pole-routine"
FPS = 30
BLEND = 12
# The source takes share standing, kneeling and floor marks. Keep those
# positions together so the performer does not change marks in a blend.
ORDER = (
    "StripStand", "KickPole", "BackScratch", "No-FeetSPin", "BackBend",
    "GroundEffects", "FlipiingiT", "Kneels", "KneelStand", "CrawlDown",
    "RollerGround", "spin-to-descent", "ComeDown", "PullSpinUp",
)


def blend(first, second, path, amount):
    if path == "rotation":
        return slerp(first, second, amount)
    return first * (1 - amount) + second * amount


def assemble(target, archive):
    with ZipFile(archive) as files, TemporaryDirectory() as folder:
        source = Path(folder) / "take.glb"
        takes = {}
        for name in ORDER:
            if name == "spin-to-descent":
                continue
            source.write_bytes(files.read(name + ".glb"))
            _, takes[name] = pole_tracks(target, GLB(source), match_entry_height=False)

    spin = takes["No-FeetSPin"]
    descent = takes["ComeDown"]
    # ComeDown begins in the air. Find a close airborne spin pose before it
    # so the blend follows the pole upward before the descent starts.
    error = np.zeros(len(next(iter(spin.values()))))
    for key, values in spin.items():
        if key[1] == "translation":
            error += 8 * np.sum((values - descent[key][0]) ** 2, axis=1)
        else:
            error += 1 - np.clip(np.abs(values @ descent[key][0]), 0, 1)
    end = int(np.argmin(error[2 * BLEND:-BLEND])) + 2 * BLEND + 1
    takes["spin-to-descent"] = {key: values[:end] for key, values in spin.items()}

    combined = takes[ORDER[0]].copy()
    t = np.linspace(0, 1, BLEND)[:, None]
    weight = t * t * (3 - 2 * t)
    for name in ORDER[1:]:
        for key, values in combined.items():
            following = takes[name][key]
            transition = blend(values[-BLEND:], following[:BLEND], key[1], weight)
            combined[key] = np.concatenate((values[:-BLEND], transition, following[BLEND:]))
    for key, values in combined.items():
        values[-BLEND:] = blend(values[-BLEND:], values[:1], key[1], weight)
        if key[1] == "rotation":
            for i in range(1, len(values)):
                if values[i - 1] @ values[i] < 0:
                    values[i] *= -1
    return np.arange(len(next(iter(combined.values())))) / FPS, combined


def fit_booth(target, times, tracks):
    # Sample the retargeted skeleton in metres, then nudge the root only
    # where the new proportions send a joint past the booth floor or walls.
    data_size = len(target.bin)
    accessors = len(target.j["accessors"])
    views = len(target.j["bufferViews"])
    add_clip(target, NAME + "-fit", times, tracks)
    posed = worlds(target, times, NAME + "-fit")
    target.j["animations"].pop()
    del target.bin[data_size:]
    del target.j["accessors"][accessors:]
    del target.j["bufferViews"][views:]

    points = np.stack([posed[i][0] for i in target.j["skins"][0]["joints"]], axis=1)
    low, high = points.min(axis=1), points.max(axis=1)
    bounds = np.array([1.30, 0, 1.06])
    shift = np.zeros_like(low)
    for axis in (0, 2):
        lower, upper = -bounds[axis] - low[:, axis], bounds[axis] - high[:, axis]
        shift[:, axis] = np.where(lower > upper, (lower + upper) / 2, np.clip(0., lower, upper))
    shift[:, 1] = np.maximum(0, .015 - low[:, 1])
    # Ease into the adjustments over neighbouring frames, including the
    # loop seam. Keep the full upward correction where contact requires it.
    window = np.ones(9) / 9
    for axis in (0, 1, 2):
        smooth = np.convolve(np.pad(shift[:-1, axis], 4, mode="wrap"), window, "valid")
        smoothed = np.append(smooth, smooth[0])
        shift[:, axis] = np.maximum(shift[:, axis], smoothed) if axis == 1 else smoothed
    hips = target.byname["mixamorig:Hips"]
    _, parent_rotation, parent_scale = posed[target.parent[hips]]
    tracks[(hips, "translation")] += qrot(qinv(parent_rotation), shift) / parent_scale


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    target = GLB(args.target)
    times, tracks = assemble(target, args.archive)
    fit_booth(target, times, tracks)
    add_clip(target, NAME, times, tracks)
    save(target, args.output)
    print(f"{len(ORDER) - 1} source takes, {times[-1]:.1f} seconds, {len(tracks)} tracks")
