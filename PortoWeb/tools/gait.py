"""Procedural walk cycles (tripod for hexapods, trot for quadrupeds) solved with IK on the MJCF.

The body stays put (the site moves the conveyor underneath, a treadmill), so one gait period
loops seamlessly. Output: root pose + every hinge joint per frame (see src/robot.js).

Usage: python tools/gait.py <robot.xml> <out.json> --legs lf,lc,lr,rf,rc,rr [--root robot]
           [--stride 0.08] [--lift 0.04] [--period 1.0] [--height 0.55] [--png out.png]
"""
import argparse
import json

import mujoco
import numpy as np

TRIPOD = {"lf": 0, "rc": 0, "lr": 0, "rf": 0.5, "lc": 0.5, "rr": 0.5}
TROT = {"fl": 0, "hr": 0, "fr": 0.5, "hl": 0.5}


def load(xml, root=None):
    spec = mujoco.MjSpec.from_file(xml)
    for item in list(spec.actuators) + list(spec.keys):
        spec.delete(item)
    if root:  # drop props/arena so only the robot (and the floor) remains
        for body in list(spec.worldbody.bodies):
            if body.name != root:
                spec.delete(body)
    return spec.compile()


def foot_point(model, body):
    """Tip of the lower leg: the visual vertex of that body farthest from its joint."""
    best, anchor = None, model.jnt_pos[model.body_jntadr[body]]
    for g in range(model.ngeom):
        if model.geom_bodyid[g] != body or model.geom_type[g] != mujoco.mjtGeom.mjGEOM_MESH:
            continue
        mid = model.geom_dataid[g]
        v = model.mesh_vert[model.mesh_vertadr[mid]:model.mesh_vertadr[mid] + model.mesh_vertnum[mid]]
        rot = np.zeros(9)
        mujoco.mju_quat2Mat(rot, model.geom_quat[g])
        v = v @ rot.reshape(3, 3).T + model.geom_pos[g]
        far = v[np.argmax(np.linalg.norm(v - anchor, axis=1))]
        if best is None or np.linalg.norm(far - anchor) > np.linalg.norm(best - anchor):
            best = far
    return best


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("xml"), ap.add_argument("out")
    ap.add_argument("--legs", required=True)
    ap.add_argument("--root")
    ap.add_argument("--stride", type=float, default=0.08)
    ap.add_argument("--lift", type=float, default=0.04)
    ap.add_argument("--period", type=float, default=1.0)
    ap.add_argument("--height", type=float, default=0.55, help="stance depth as a fraction of leg reach")
    ap.add_argument("--spread", type=float, default=0.6, help="stance radius as a fraction of leg reach")
    ap.add_argument("--knee", type=float, default=1.0, help="+1/-1: which way the knee bends in the IK seed")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--png")
    a = ap.parse_args()

    model = load(a.xml, a.root)
    data = mujoco.MjData(model)
    jid = lambda n: mujoco.mj_name2id(model, mujoco.mjtObj.mjOBJ_JOINT, n)
    legs = a.legs.split(",")
    phase = TRIPOD if len(legs) == 6 else TROT

    # Pin the free base at the origin so everything is solved in the body frame.
    free = [j for j in range(model.njnt) if model.jnt_type[j] == mujoco.mjtJoint.mjJNT_FREE]
    def pose(q):
        data.qpos[:] = q
        for j in free:
            adr = model.jnt_qposadr[j]
            data.qpos[adr:adr + 7] = [0, 0, 0, 1, 0, 0, 0]
        mujoco.mj_kinematics(model, data)
        mujoco.mj_comPos(model, data)  # mj_jac needs this

    q = model.qpos0.copy()
    pose(q)
    info = {}
    for leg in legs:
        js = [jid(f"{leg}_{p}_joint") for p in ("coxa", "femur", "tibia")]
        tibia = model.jnt_bodyid[js[2]]
        info[leg] = {"q": [model.jnt_qposadr[j] for j in js], "v": [model.jnt_dofadr[j] for j in js],
                     "body": tibia, "tip": foot_point(model, tibia),
                     "hip": data.xanchor[js[0]].copy()}
    tip_world = lambda L: data.xpos[info[L]["body"]] + data.xmat[info[L]["body"]].reshape(3, 3) @ info[L]["tip"]
    for leg in legs:
        info[leg]["reach"] = np.linalg.norm(tip_world(leg) - info[leg]["hip"])

    hips = {L: info[L]["hip"] for L in legs}
    where = (lambda L: L[1]) if len(legs) == 6 else (lambda L: L[0])  # lf/lr vs fl/hl naming
    front = np.mean([hips[L] for L in legs if where(L) == "f"], axis=0)
    back = np.mean([hips[L] for L in legs if where(L) in "rh"], axis=0)
    fwd = front - back
    fwd[2] = 0
    fwd /= np.linalg.norm(fwd)
    centre = np.mean(list(hips.values()), axis=0)
    down = np.array([0, 0, -1.0])
    reach = np.median([info[L]["reach"] for L in legs])

    stance = {}
    for L in legs:
        out = hips[L] - centre
        out[2] = 0
        if len(legs) == 4:  # quadrupeds stand with feet under the hips: spread sideways only
            out -= fwd * (out @ fwd)
        out /= np.linalg.norm(out)
        stance[L] = hips[L] + out * a.spread * reach + down * a.height * reach
    ground = min(s[2] for s in stance.values())
    for L in legs:
        stance[L][2] = ground  # all feet on one floor

    def solve(q, targets):
        jac = np.zeros((3, model.nv))
        for _ in range(60):
            pose(q)
            err_max = 0
            for L, tgt in targets.items():
                err = tgt - tip_world(L)
                err_max = max(err_max, np.linalg.norm(err))
                body = info[L]["body"]
                mujoco.mj_jac(model, data, jac, None, tip_world(L), body)
                J = jac[:, info[L]["v"]]
                dq = J.T @ np.linalg.solve(J @ J.T + 1e-4 * np.eye(3), err)
                for adr, d in zip(info[L]["q"], dq):
                    q[adr] += np.clip(d, -0.2, 0.2)
            if err_max < 1e-4:
                break
        return q, err_max

    # Seed with the knees bent so IK lands on the natural solution, then settle into stance.
    for L in legs:
        q[info[L]["q"][1]] += 0.3 * a.knee
        q[info[L]["q"][2]] -= 0.6 * a.knee
    q, err = solve(q, stance)

    hinge = [j for j in range(model.njnt) if model.jnt_type[j] == mujoco.mjtJoint.mjJNT_HINGE]
    names = [mujoco.mj_id2name(model, mujoco.mjtObj.mjOBJ_JOINT, j) for j in hinge]
    hq = [model.jnt_qposadr[j] for j in hinge]
    n = round(a.period * a.fps)
    frames, worst = [], err
    for i in range(n):
        t = i / n
        targets = {}
        for L in legs:
            p = (t + phase[L]) % 1.0
            if p < 0.5:  # swing: lift and move forward
                s = p / 0.5
                off = fwd * a.stride * (s - 0.5) + np.array([0, 0, a.lift * np.sin(np.pi * s)])
            else:        # stance: foot on the floor sliding back with the conveyor
                s = (p - 0.5) / 0.5
                off = fwd * a.stride * (0.5 - s)
            targets[L] = stance[L] + off
        q, err = solve(q, targets)
        worst = max(worst, err)
        frames.append([0, 0, round(-ground, 4), 1, 0, 0, 0, *np.round(q[hq], 4)])

    json.dump({"fps": a.fps, "up": "z", "loop": True,
               "layout": ["x", "y", "z", "qw", "qx", "qy", "qz", *names], "frames": frames},
              open(a.out, "w"), separators=(",", ":"))
    print(f"{a.out}: {len(legs)} legs, {n} frames, reach={reach:.3f} m, stand height={-ground:.3f} m, "
          f"worst IK error={worst * 1000:.1f} mm")

    if a.png:
        q[:] = 0
        q[hq] = frames[0][7:]
        pose(q)
        for j in free:
            data.qpos[model.jnt_qposadr[j] + 2] = -ground
        mujoco.mj_forward(model, data)
        r = mujoco.Renderer(model, 480, 640)
        imgs = []
        for az in (90, 0, 135):
            cam = mujoco.MjvCamera()
            cam.lookat[:] = [0, 0, -ground / 2]
            cam.distance, cam.azimuth, cam.elevation = reach * 5, az, -15
            r.update_scene(data, cam)
            imgs.append(r.render())
        import PIL.Image
        PIL.Image.fromarray(np.concatenate(imgs, axis=1)).save(a.png)


if __name__ == "__main__":
    main()
