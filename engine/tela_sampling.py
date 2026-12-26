"""Adapt TimelineDirector's dynamic masks and SelfLift boundary to packed Tela requests."""
import logging
import math
import numpy as np
import torch


def _render(engine, request, tag, run):
    video, audio, _, _ = run(engine, request, tag)
    for name, result in (("video", video), ("audio", audio)):
        if result.size != request[name].numel():
            raise RuntimeError(f"Tela {tag} returned an unexpected {name} latent length")
        if not np.isfinite(result).all():
            raise RuntimeError(f"Tela {tag} returned non-finite {name} latent values")
    return video, audio


def sample(engine, request, tag, run):
    # Preserve the original request so that a failed parked engine can be retried.
    r = request.copy()
    weights = r.pop("director_weights", None)
    prefix = int(r.pop("director_prefix", 0))
    sigmas = r["sigmas"]
    count = sigmas.numel() - 1
    low = tag == "selflift-low"
    if count < 1 or sigmas.ndim != 1 or not torch.isfinite(sigmas).all():
        raise ValueError("Invalid Tela sigma schedule")
    if prefix < 0 or bool(prefix) != (weights is not None):
        raise ValueError("Incomplete dynamic mask schedule")
    logging.info("[Starcut Tela] 0.5.20 %s prefix=%s steps=%s", tag, prefix, count)
    if not low and not prefix:
        engine.stage_warmup(0.2)
        v, a = _render(engine, r, tag, run)
        return v, a, None, None
    if bytes(request["sampler"].tolist()) != b"euler":
        raise ValueError("Dynamic continuation and SelfLift require Euler")
    scale = float(r["audio_scale"])
    if not math.isfinite(scale) or scale <= 0:
        raise ValueError("Invalid Tela audio scale")
    if prefix:
        if (weights.shape != (count, prefix) or not torch.isfinite(weights).all()
                or (weights < 0).any() or (weights > 1).any()
                or prefix >= r["video"].shape[1] or r["mask_video"].shape != r["video"].shape):
            raise ValueError("Invalid dynamic mask dimensions or weights")
        r["mask_video"] = r["mask_video"].clone()
    try:
        for i in range(count):
            # One packed Euler interval per step. Keep the normal stage warmup
            # count even when the native call only sees a one-step schedule.
            engine.stage_warmup(1.0 if i < math.ceil(count*0.2) else 0.0)
            engine.stage_progress = (i+1, count)
            r["sigmas"] = sigmas[i:i+2].clone()
            if prefix:
                r["mask_video"][:, :prefix] = weights[i].reshape(1, prefix, 1, 1)
                logging.debug("[Starcut Tela] %s step=%d weights=%s", tag, i+1, weights[i].tolist())
            boundary = low and i+1 == count
            if boundary:
                # A terminal Euler update to zero returns x0. Feed both x0
                # and the pre-update state to the existing SelfLift transition.
                r["sigmas"][-1] = 0
                before = np.concatenate([r[k].numpy().ravel() for k in ("video", "audio")])
            v, a = _render(engine, r, tag, run)
            # The DLL returns normalized audio. The next packed input and the
            # SelfLift transition both use diffusion-space audio.
            if boundary:
                return v, a, before, np.concatenate([v, a * scale])
            if i+1 < count:
                r["video"] = torch.from_numpy(v).view_as(request["video"])
                r["audio"] = torch.from_numpy(a * scale).view_as(request["audio"])
        return v, a, None, None
    finally:
        engine.stage_progress = None
