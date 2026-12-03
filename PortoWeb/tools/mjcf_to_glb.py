"""Convert a robot MJCF (or URDF that MuJoCo can load) into a jointed, low-detail GLB.

Each MuJoCo body becomes a glTF node. A body with a hinge joint gets a child node
named "J:<joint>" sitting on the joint axis; rotating that node about the axis stored
in the sidecar JSON moves the limb exactly as the simulator would.

Usage: python tools/mjcf_to_glb.py <model.xml> <out.glb> [--root BODY] [--tris N]

Write the raw output to models-src/<name>.glb (git-ignored, never shipped). The sidecar
<name>.joints.json is written next to it; it and the Draco-compressed .opt.glb go in public/models/:
  python tools/mjcf_to_glb.py robot.xml models-src/fiamv1.glb
  npx gltf-transform draco models-src/fiamv1.glb public/models/fiamv1.opt.glb
  mv models-src/fiamv1.joints.json public/models/
"""
import argparse
import json
import sys

import fast_simplification
import mujoco
import numpy as np
import trimesh
from trimesh.transformations import quaternion_matrix, translation_matrix


def tf(pos, quat):
    m = quaternion_matrix(quat)  # MuJoCo and trimesh both use (w, x, y, z)
    m[:3, 3] = pos
    return m


def subtree(model, root):
    keep = {root}
    for b in range(model.nbody):
        p = b
        while p > 0 and p not in keep:
            p = model.body_parentid[p]
        if p in keep:
            keep.add(b)
    return sorted(keep)


def mesh_of(model, gid):
    mid = model.geom_dataid[gid]
    va, vn = model.mesh_vertadr[mid], model.mesh_vertnum[mid]
    fa, fn = model.mesh_faceadr[mid], model.mesh_facenum[mid]
    return model.mesh_vert[va:va + vn].astype(np.float32), model.mesh_face[fa:fa + fn].astype(np.int64)


def colour(model, gid):
    mat = model.geom_matid[gid]
    rgba = model.mat_rgba[mat] if mat >= 0 else model.geom_rgba[gid]
    return (np.clip(rgba, 0, 1) * 255).astype(np.uint8)


def is_visual(model, gid):
    # Visual geoms don't collide; fall back to all mesh geoms if a model marks none that way.
    return model.geom_contype[gid] == 0 and model.geom_conaffinity[gid] == 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("xml")
    ap.add_argument("out")
    ap.add_argument("--root", help="body name to export (default: first child of world)")
    ap.add_argument("--tris", type=int, default=40000, help="triangle budget for the whole robot")
    a = ap.parse_args()

    # Actuators don't affect geometry, and some (dcmotor) won't compile on newer MuJoCo.
    spec = mujoco.MjSpec.from_file(a.xml)
    for item in list(spec.actuators) + list(spec.keys):
        spec.delete(item)
    model = spec.compile()
    root = mujoco.mj_name2id(model, mujoco.mjtObj.mjOBJ_BODY, a.root) if a.root else 1
    if root < 0:
        sys.exit(f"body {a.root!r} not found")
    bodies = subtree(model, root)
    name = lambda obj, i: mujoco.mj_id2name(model, obj, i) or f"{obj.name}_{i}"

    geoms = [g for g in range(model.ngeom)
             if model.geom_bodyid[g] in bodies and model.geom_type[g] == mujoco.mjtGeom.mjGEOM_MESH]
    visual = [g for g in geoms if is_visual(model, g)] or geoms
    total = sum(model.mesh_facenum[model.geom_dataid[g]] for g in visual)
    ratio = min(1.0, a.tris / max(total, 1))

    scene = trimesh.Scene()
    content = {}  # body id -> node name that children / geoms attach to
    joints = []
    for b in bodies:
        bname = name(mujoco.mjtObj.mjOBJ_BODY, b)
        parent = "world" if b == root else content[model.body_parentid[b]]
        scene.graph.update(frame_to=bname, frame_from=parent,
                           matrix=np.eye(4) if b == root else tf(model.body_pos[b], model.body_quat[b]))
        attach = bname
        for j in range(model.body_jntadr[b], model.body_jntadr[b] + model.body_jntnum[b]):
            if model.jnt_type[j] != mujoco.mjtJoint.mjJNT_HINGE:
                continue  # free joint = root pose, driven directly
            jname = name(mujoco.mjtObj.mjOBJ_JOINT, j)
            pivot, inner = f"J:{jname}", f"J:{jname}:body"
            scene.graph.update(frame_to=pivot, frame_from=attach, matrix=translation_matrix(model.jnt_pos[j]))
            scene.graph.update(frame_to=inner, frame_from=pivot, matrix=translation_matrix(-model.jnt_pos[j]))
            joints.append({
                "name": jname, "node": pivot, "axis": model.jnt_axis[j].round(6).tolist(),
                "range": model.jnt_range[j].round(6).tolist() if model.jnt_limited[j] else None,
                "qpos0": float(model.qpos0[model.jnt_qposadr[j]]),
            })
            attach = inner
        content[b] = attach

    kept = 0
    for g in visual:
        v, f = mesh_of(model, g)
        if ratio < 1.0 and len(f) > 200:
            v, f = fast_simplification.simplify(v, f, target_reduction=1.0 - ratio)
        m = trimesh.Trimesh(v, f, process=False)
        m.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(
            baseColorFactor=colour(model, g), metallicFactor=0.4, roughnessFactor=0.55))
        kept += len(m.faces)
        gname = name(mujoco.mjtObj.mjOBJ_GEOM, g)
        scene.add_geometry(m, node_name=f"G:{gname}", geom_name=gname,
                           parent_node_name=content[model.geom_bodyid[g]],
                           transform=tf(model.geom_pos[g], model.geom_quat[g]))

    scene.export(a.out)
    meta = {"source": a.xml.split("/")[-1], "root": name(mujoco.mjtObj.mjOBJ_BODY, root),
            "up": "z", "triangles": kept, "joints": joints}
    with open(a.out.rsplit(".", 1)[0] + ".joints.json", "w") as fh:
        json.dump(meta, fh, indent=1)
    print(f"{a.out}: {len(bodies)} bodies, {len(joints)} hinge joints, {len(visual)} meshes, "
          f"{total} -> {kept} triangles")


if __name__ == "__main__":
    main()
