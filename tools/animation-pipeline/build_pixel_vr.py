"""Replace Pixel's booth clips in a local licensed GLB with the owner's motion archive."""

import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import numpy as np

from build_plugplay_rehearsal import JOINTS
from retarget_world import GLB, add_clip, retarget, save, worlds


CLIPS = (
    "BananaF", "CowgirlF", "DoggypumpF", "DoubleactF1", "FingerspankF",
    "LayBF", "RideF", "RodeoF", "RublegF", "ScrewF", "SkyF", "SpreadF", "TeddyF",
)
JOINTS = {**JOINTS, "LeftToeBase": "toes_01.l", "RightToeBase": "toes_01.r"}

# Estimate the skin below each joint when finding support on the mattress.
SUPPORT = {
    "Hips": .09, "Spine": .09, "Spine1": .09, "Spine2": .09,
    "Head": .09, "LeftShoulder": .05, "RightShoulder": .05,
}
for side in ("Left", "Right"):
    for bone, depth in (("Arm", .04), ("ForeArm", .035), ("Hand", .025),
                        ("UpLeg", .075), ("Leg", .055), ("Foot", .035), ("ToeBase", .02)):
        SUPPORT[side + bone] = depth


def build(archive, source, output):
    model = GLB(source)
    model.j["animations"] = [
        a for a in model.j["animations"] if not a["name"].startswith(("sz-", "pixel-vr-"))
    ]
    hips = model.byname["mixamorig:Hips"]
    endpoints = {}
    with TemporaryDirectory() as folder, ZipFile(archive) as files:
        donor_file = Path(folder) / "motion.glb"
        for name in CLIPS:
            donor_file.write_bytes(files.read(name + ".glb"))
            donor = GLB(donor_file)
            label = "pixel-vr-" + name.lower()
            times, tracks = retarget(donor, "Scene", model, JOINTS, fps=30,
                                     inplace=False, ground=False, loopblend=0)
            translation = tracks[(hips, "translation")]
            # The source has unrelated stage coordinates for each take. Keep
            # the movement within the take and center its overall footprint.
            translation[:, [0, 2]] -= np.median(translation[:, [0, 2]], axis=0)
            data_size = len(model.bin)
            accessor_count = len(model.j["accessors"])
            view_count = len(model.j["bufferViews"])
            add_clip(model, label, times, tracks)
            world = worlds(model, times, label)
            points = np.stack([world[model.byname["mixamorig:" + k]][0] for k in SUPPORT], axis=1)
            thickness = np.array(list(SUPPORT.values()))
            contact = (points[:, :, 1] - thickness).min(axis=1)
            center = (points[:, :, [0, 2]].max(axis=(0, 1)) +
                      points[:, :, [0, 2]].min(axis=(0, 1))) / 2
            translation[:, [0, 2]] -= center
            # Keep the original vertical motion wherever it clears the bed.
            # Smooth the correction to avoid tracking individual keyframe noise.
            base = np.percentile(contact, 15)
            correction = np.maximum(base - contact, 0)
            window = np.ones(9) / 9
            translation[:, 1] += np.convolve(np.pad(correction, 4, mode="edge"), window, "valid") - base
            model.j["animations"].pop()
            del model.bin[data_size:]
            del model.j["accessors"][accessor_count:]
            del model.j["bufferViews"][view_count:]
            add_clip(model, label, times, tracks)
            points[:, :, [0, 2]] -= center
            points[:, :, 1] += (translation[:, 1] - world[hips][0][:, 1])[:, None]
            endpoints[name] = (points[0], points[-1])
            print(f"{name:14} {times[-1]:6.2f}s  footprint {np.ptp(points[:, :, [0, 2]], axis=(0, 1)).round(2)}")
    for name, (_, end) in endpoints.items():
        best = sorted((np.linalg.norm(end - start), other)
                      for other, (start, _) in endpoints.items() if other != name)
        print(name, "->", ", ".join(f"{other} ({score:.2f})" for score, other in best[:4]))
    save(model, output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    build(args.archive, args.source, args.output)
