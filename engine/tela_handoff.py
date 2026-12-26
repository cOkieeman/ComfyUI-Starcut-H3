# Starcut adaptation, 2026-12-12. Private graph IDs, routes or Tela integration.
# Based on TimelineDirector 0.8.0. See LICENSE and ../NOTICE.md.
"""Starcut packed H3 requests, eligibility and scoped engine reuse for Tela 0.5.20."""

from __future__ import annotations

import ctypes as ct
from contextlib import nullcontext
import logging
import os
import shutil
import tempfile
from pathlib import Path
from typing import Any

import numpy as np
import torch
from comfy_execution.progress import ProgressHandler, get_progress_state
from comfy_execution.utils import get_executing_context
from safetensors.torch import save_file

from . import lora_plan
from .drift_control_av import (
    DRIFT_CONTROL_TAPER_STEPS,
    matched_noise_ratio,
    temporal_prefix_weights,
)

_DRIFT_CONTROL_KEY = "minimax_h3_timeline_drift_control_av"
_SEGMENT_KINDS = ("text", "cond", "cond_audio", "ref_img", "ref_audio", "audio", "video")
_LOAD_WARNING = False
VRAM_BUDGETS = ["auto", "6gb", "8gb", "10gb", "11gb", "12gb", "16gb", "24gb", "32gb"]

_Floats = ct.POINTER(ct.c_float)


class _Inputs(ct.Structure):
    _fields_ = [
        (name, kind)
        for kind, names in (
            (ct.c_void_p, "guide"),
            (ct.c_int, "guide_frames guide_width guide_height"),
            (ct.c_float, "guide_fps"),
            (ct.c_void_p, "sheet"),
            (ct.c_int, "sheet_width sheet_height"),
            (ct.c_char_p, "prompt"),
            (ct.c_void_p, "audio"),
            (ct.c_int, "samples rate channels width height frames"),
            (ct.c_uint64, "seed"),
            (ct.c_char_p, "request"),
            (ct.c_void_p, "sheets"),
            (ct.c_int, "sheet_count"),
            (ct.c_char_p, "negative"),
            (ct.c_float, "cfg"),
            (ct.c_void_p, "guides"),
            (ct.c_int, "guide_count"),
            (ct.c_void_p, "audio_refs"),
            (ct.c_int, "audio_ref_count"),
        )
        for name in names.split()
    ]


class _Outputs(ct.Structure):
    _fields_ = [
        (name, kind)
        for kind, names in (
            (ct.c_void_p, "frames"),
            (ct.c_int, "frame_count width height"),
            (ct.c_void_p, "audio"),
            (ct.c_int, "audio_samples audio_rate"),
            (_Floats, "video"),
            (ct.c_size_t, "video_size"),
            (ct.c_int, "cache_hit"),
            (ct.c_double, "encode pack sample decode restore"),
            (ct.c_void_p, "step_times"),
            (ct.c_int, "steps"),
            (ct.c_size_t, "peak"),
        )
        for name in names.split()
    ]


def _copy(ptr, count: int) -> np.ndarray:
    if not count:
        return np.empty(0, dtype=np.float32)
    if not ptr:
        raise RuntimeError("Tela returned an empty pointer for a nonempty latent")
    return np.ctypeslib.as_array(ptr, shape=(count,)).copy()


def tela_disabled() -> bool:
    return os.environ.get("STARCUT_DISABLE_TELA", "0").strip().lower() in ("1", "true", "yes", "on")


def _mapped_path(dll: ct.CDLL) -> Path:
    """Check the loaded module, including when another plugin loaded tela.dll first."""
    if os.name != "nt":
        return Path(dll._name).resolve()
    resolve = ct.WinDLL("kernel32", use_last_error=True).GetModuleFileNameW
    resolve.argtypes = (ct.c_void_p, ct.c_wchar_p, ct.c_uint32)
    resolve.restype = ct.c_uint32
    out = ct.create_unicode_buffer(32768)
    n = resolve(dll._handle, out, len(out))
    if not n or n >= len(out):
        raise ct.WinError(ct.get_last_error())
    return Path(out.value).resolve()


def find_tela_library() -> Path | None:
    global _LOAD_WARNING
    if tela_disabled():
        return None
    try:
        from . import native_520
        native_520.load()
        return native_520.LIB
    except (OSError, RuntimeError) as exc:
        if not _LOAD_WARNING:
            logging.warning("[Starcut Tela] unavailable at %s: %s. Using ComfyUI.", native_520.LIB, exc)
            _LOAD_WARNING = True
        return None


def stage_options(model, checkpoint, sampler):
    specs = lora_plan.lora_specs(model)
    if specs is None:
        raise ValueError("Unverified or changed LoRA patches. Keeping ComfyUI model.")
    settings = getattr(model, "attachments", {}).get("starcut_tela_options", {})
    stat = Path(checkpoint).stat()
    return dict(checkpoint=checkpoint, checkpoint_stamp=(stat.st_size, stat.st_mtime_ns),
                preview="off", sampler=sampler, loras=specs, lora_key=lora_plan.lora_key(model),
                reblock=settings.get("reblock", True))


def describe_loras(options):
    return [Path(x.rsplit(":", 2)[0]).name + ":" + ":".join(x.rsplit(":", 2)[1:])
            for x in options.get("loras", ())]


def _resolve_sampler_name(sampler: Any) -> str | None:
    """Map a ComfyUI KSAMPLER to Tela's sampler name if identically supported."""
    import comfy.k_diffusion.sampling
    import comfy.samplers

    if not isinstance(sampler, comfy.samplers.KSAMPLER):
        return None
    fn = sampler.sampler_function
    extra = getattr(sampler, "extra_options", {}) or {}
    if fn is comfy.k_diffusion.sampling.sample_euler:
        if float(extra.get("s_churn", 0.0)) != 0.0:
            return None
        return "euler"
    if fn is comfy.k_diffusion.sampling.sample_dpmpp_2m:
        return "dpmpp_2m"
    if fn is comfy.k_diffusion.sampling.sample_res_multistep:
        if float(extra.get("eta", 0.0)) != 0.0:
            return None
        return "res_multistep"
    return None


def _extract_checkpoint_path(model: Any) -> str | None:
    cached = getattr(model, "cached_patcher_init", None)
    if not isinstance(cached, tuple) or len(cached) < 2:
        return None
    args = cached[1]
    if not isinstance(args, tuple) or not args:
        return None
    path = args[0]
    if not isinstance(path, (str, os.PathLike)):
        return None
    path_str = str(path)
    if not os.path.isfile(path_str) or not path_str.lower().endswith(".safetensors"):
        return None
    return path_str


def check_tela_eligibility(
    model: Any,
    positive: Any,
    sampler: Any,
    cfg: float = 1.0,
    *,
    highres_tiling: bool = False,
) -> tuple[str | None, str | None, str]:
    """Return ``(checkpoint_path, sampler_name, reason)`` for Tela eligibility.

    If ``checkpoint_path`` is ``None``, ``reason`` explains why sampling should
    fall back to ComfyUI's native PyTorch path.
    """
    if tela_disabled():
        return None, None, "disabled by STARCUT_DISABLE_TELA"
    if find_tela_library() is None:
        return None, None, "Tela 0.5.20 library missing or incompatible"
    if highres_tiling:
        return None, None, "highres_tiling is enabled"
    if abs(float(cfg) - 1.0) > 1e-6:
        return None, None, f"cfg={cfg} != 1.0"

    inner = getattr(model, "model", None)
    model_type = str(getattr(getattr(inner, "model_type", None), "name", ""))
    if inner is None or (inner.__class__.__name__ != "MiniMaxH3" and model_type != "FLOW_AV"):
        return None, None, "model is not MiniMaxH3"

    checkpoint = _extract_checkpoint_path(model)
    if checkpoint is None:
        return None, None, "model has no local .safetensors checkpoint path"

    if lora_plan.lora_specs(model) is None:
        return None, None, "unverified model patches or changed LoRA"
    if getattr(model, "object_patches", None):
        return None, None, "model has active object patches"

    options = getattr(model, "model_options", None) or {}
    for unsupported in (
        "model_function_wrapper",
        "sampler_cfg_function",
        "sampler_post_cfg_function",
        "sampler_pre_cfg_function",
    ):
        if options.get(unsupported):
            return None, None, f"model_options has {unsupported}"

    drift_state = options.get(_DRIFT_CONTROL_KEY)
    denoise_fn = options.get("denoise_mask_function")
    if denoise_fn is not None and getattr(denoise_fn, "__self__", None) is not drift_state:
        return None, None, "model has custom denoise_mask_function"

    wrappers = options.get("wrappers") or {}
    from comfy.patcher_extension import WrappersMP

    for group_key, group_map in wrappers.items():
        if not group_map:
            continue
        if group_key == WrappersMP.APPLY_MODEL and isinstance(group_map, dict):
            extra_keys = [k for k in group_map.keys() if k != _DRIFT_CONTROL_KEY]
            if not extra_keys:
                continue
        return None, None, f"model has unsupported wrappers ({group_key})"

    t_opts = options.get("transformer_options") or {}
    if t_opts.get("patches_replace") or t_opts.get("patches"):
        return None, None, "model has transformer_options patches"

    sampler_name = _resolve_sampler_name(sampler)
    if sampler_name is None:
        return None, None, "sampler is not supported by Tela bridge"

    if drift_state is not None and sampler_name != "euler":
        return None, None, "dynamic continuation requires Euler; preserving sampler history in ComfyUI"

    if not isinstance(positive, (list, tuple)) or len(positive) != 1:
        return None, None, "positive conditioning must have exactly 1 entry"
    text, metadata = positive[0]
    if not torch.is_tensor(text) or text.ndim != 3 or text.shape[0] != 1 or text.shape[-1] != 5120 or text.shape[1] < 1:
        return None, None, "positive conditioning is not MiniMax H3 text embeddings"
    if isinstance(metadata, dict):
        for key in ("mask", "area", "timestep_start", "timestep_end", "hooks"):
            if metadata.get(key) is not None:
                return None, None, f"conditioning metadata has unsupported key {key}"

    return checkpoint, sampler_name, "ok"


def can_use_tela_single_stage(model: Any, sampler: Any, sigmas: Any, *, report_spark_fallback: bool = False) -> bool:
    """Fast pre-check during graph expansion (before conditioning is encoded)."""
    def reject(reason: str) -> bool:
        if report_spark_fallback:
            logging.info("[Starcut Tela] Spark unavailable; using ComfyUI (%s)", reason)
        return False

    if tela_disabled() or find_tela_library() is None:
        return reject("Tela is disabled or the bundled Tela 0.5.20 library is unavailable")
    inner = getattr(model, "model", None)
    model_type = str(getattr(getattr(inner, "model_type", None), "name", ""))
    if inner is None or (inner.__class__.__name__ != "MiniMaxH3" and model_type != "FLOW_AV"):
        return reject("model is not MiniMax H3")
    if _extract_checkpoint_path(model) is None:
        return reject("local model checkpoint unavailable")
    if lora_plan.lora_specs(model) is None or getattr(model, "object_patches", None):
        return reject("model has active weight or object patches")
    if _resolve_sampler_name(sampler) is None:
        return reject("sampler is unsupported")
    if torch.is_tensor(sigmas) and (sigmas.numel() < 2 or float(sigmas.reshape(-1)[-1].item()) != 0.0):
        return reject("single-stage schedule must contain at least one step and end at zero")
    return True


def _condition_rows(latents: list[torch.Tensor], pack_fn, width: int, strength: float, seed: int) -> torch.Tensor:
    """Match ComfyUI MiniMaxH3Model._cond_video_rows / _cond_audio_rows."""
    rows = []
    for item in latents:
        tensor = item.detach().to(device="cpu", dtype=torch.float32)
        if pack_fn.__name__ == "patchify_video" and tensor.ndim == 4:
            tensor = tensor.unsqueeze(2)
        row = pack_fn(tensor)
        if strength < 1.0:
            rng = torch.Generator("cpu").manual_seed(int(seed))
            noise = torch.randn(row.shape, generator=rng, dtype=torch.float32)
            row = strength * row + (1.0 - strength) * noise
        rows.append(row)
    return torch.cat(rows, dim=0) if rows else torch.empty((0, width), dtype=torch.float32)


def _expand_mask(mask: torch.Tensor | None, target_shape: tuple[int, ...]) -> torch.Tensor:
    if mask is None:
        return torch.empty(0, dtype=torch.float32)
    m = mask.detach().to(device="cpu", dtype=torch.float32).clamp(0.0, 1.0)
    if m.ndim == len(target_shape) + 1 and m.shape[0] == 1:
        m = m[0]
    m = m.expand(target_shape).contiguous()
    return m


def build_director_request(
    *,
    video_start: torch.Tensor,
    video_clean: torch.Tensor,
    video_noise: torch.Tensor,
    audio_start: torch.Tensor | None,
    audio_clean: torch.Tensor | None,
    audio_noise: torch.Tensor | None,
    positive: list[tuple[torch.Tensor, dict[str, Any]]],
    sigmas: torch.Tensor,
    seed: int,
    sampler_name: str,
    video_shift: float,
    audio_shift: float,
    audio_scale: float,
    video_mask: torch.Tensor | None = None,
    audio_mask: torch.Tensor | None = None,
    drift_state: Any = None,
) -> dict[str, torch.Tensor]:
    """Pack a ComfyUI H3 sampling stage into Tela's safetensors request format."""
    from comfy.ldm.minimax.model import (
        AUDIO_COND_TIMESTEP,
        VISUAL_COND_TIMESTEP,
        PackedLayout,
        pack_audio,
        patchify_video,
    )

    text, metadata = positive[0]
    metadata = metadata or {}

    v_start = video_start[0].detach().to(device="cpu", dtype=torch.float32)
    v_clean = video_clean[0].detach().to(device="cpu", dtype=torch.float32)
    v_noise = video_noise[0].detach().to(device="cpu", dtype=torch.float32)
    t, h, w = v_clean.shape[1:]
    if h % 2 != 0 or w % 2 != 0:
        raise ValueError(f"Tela H3 requires even latent spatial dims, got {h}x{w}")

    if audio_clean is not None and audio_clean.numel() > 0:
        a_start = audio_start[0].detach().to(device="cpu", dtype=torch.float32)
        a_clean = audio_clean[0].detach().to(device="cpu", dtype=torch.float32)
        a_noise = (
            audio_noise[0].detach().to(device="cpu", dtype=torch.float32)
            if audio_noise is not None
            else torch.zeros_like(a_clean)
        )
    else:
        a_start = torch.empty((32, 2, 0), dtype=torch.float32)
        a_clean = torch.empty((32, 2, 0), dtype=torch.float32)
        a_noise = torch.empty((32, 2, 0), dtype=torch.float32)
        audio_scale = 1.0

    refs = metadata.get("minimax_refs") or []
    keyframes = metadata.get("minimax_keyframes") or []
    text_rows = int(text.shape[1])
    layout = PackedLayout(text_rows, t, h, w, int(a_clean.shape[-1]), keyframes=keyframes, refs=refs)

    visual_iters = {
        "cond": iter(item["latent"] for item in keyframes if item.get("latent") is not None),
        "ref_img": iter(item["latent"] for item in refs if item.get("latent") is not None),
    }
    audio_iters = {
        "cond_audio": iter(item["audio_latent"] for item in keyframes if item.get("audio_latent") is not None),
        "ref_audio": iter(item["audio_latent"] for item in refs if item.get("audio_latent") is not None),
    }
    visual_latents = [next(visual_iters[kind]) for _, _, kind in layout.segments if kind in visual_iters]
    audio_latents = [next(audio_iters[kind]) for _, _, kind in layout.segments if kind in audio_iters]

    grids = {
        "cond": iter(
            (item["latent"].shape[2] if item["latent"].ndim == 5 else 1, h // 2, w // 2)
            for item in keyframes
            if item.get("latent") is not None
        ),
        "ref_img": iter(
            (item.get("latent_t", 1), item["latent_h"] // 2, item["latent_w"] // 2)
            for item in refs
            if item["kind"] in ("image", "video", "video_audio")
        ),
        "video": iter(((t, h // 2, w // 2),)),
    }
    segments = [
        [start, end, _SEGMENT_KINDS.index(kind), *(next(grids[kind]) if kind in grids else (0, 0, 0))]
        for start, end, kind in layout.segments
        if kind != "audio" or start < end
    ]

    tags = metadata.get("minimax_token_tags")
    if tags is not None:
        tags_tensor = tags.detach().reshape(-1).to(device="cpu", dtype=torch.uint8)
    else:
        tags_tensor = torch.ones(text_rows, dtype=torch.uint8)

    visual_aug = float(metadata.get("minimax_visual_cond_noise_aug", VISUAL_COND_TIMESTEP))
    audio_aug = float(metadata.get("minimax_audio_cond_noise_aug", AUDIO_COND_TIMESTEP))

    sigmas_cpu = sigmas.detach().to(device="cpu", dtype=torch.float32).contiguous()
    steps = int(sigmas_cpu.numel()) - 1

    use_dynamic_drift = (
        drift_state is not None
        and not bool(getattr(drift_state, "selflift_hard_lock", False))
        and int(getattr(drift_state, "prefix_steps", 0)) > 0
    )

    if use_dynamic_drift:
        mask_v = _expand_mask(video_mask, tuple(v_clean.shape))
        if mask_v.numel() == 0:
            mask_v = torch.ones_like(v_clean)
    elif video_mask is not None and bool((video_mask < 1.0 - 1e-6).any()):
        mask_v = _expand_mask(video_mask, tuple(v_clean.shape))
    else:
        mask_v = torch.empty(0, dtype=torch.float32)

    if a_clean.numel() > 0 and audio_mask is not None and bool((audio_mask < 1.0 - 1e-6).any()):
        mask_a = _expand_mask(audio_mask, tuple(a_clean.shape))
    else:
        mask_a = torch.empty(0, dtype=torch.float32)

    request: dict[str, torch.Tensor] = {
        "segments": torch.tensor(segments, dtype=torch.int32),
        "positions": layout.position_ids.detach().to(device="cpu", dtype=torch.float64),
        "tags": tags_tensor,
        "text": text[0].detach().to(device="cpu", dtype=torch.bfloat16),
        "cond_video": _condition_rows(visual_latents, patchify_video, 96, visual_aug, int(seed)),
        "cond_audio": _condition_rows(audio_latents, pack_audio, 32, audio_aug, int(seed) + 1),
        "visual_aug": torch.tensor(visual_aug, dtype=torch.float32),
        "audio_aug": torch.tensor(audio_aug, dtype=torch.float32),
        "video": v_start,
        "clean_video": v_clean,
        "noise_video": v_noise,
        "mask_video": mask_v,
        "video_t": torch.tensor(t, dtype=torch.int32),
        "video_h": torch.tensor(h, dtype=torch.int32),
        "video_w": torch.tensor(w, dtype=torch.int32),
        "audio": a_start,
        "clean_audio": a_clean,
        "noise_audio": a_noise,
        "mask_audio": mask_a,
        "audio_t": torch.tensor(int(a_clean.shape[-1]), dtype=torch.int32),
        "audio_scale": torch.tensor(float(audio_scale), dtype=torch.float32),
        "step_noise_video": torch.empty((0, *v_clean.shape), dtype=torch.float32),
        "step_noise_audio": torch.empty((0, *a_clean.shape), dtype=torch.float32),
        "sigmas": sigmas_cpu,
        "sampler": torch.tensor(list(sampler_name.encode("ascii")), dtype=torch.uint8),
        "shift_video": torch.tensor(float(video_shift), dtype=torch.float32),
        "shift_audio": torch.tensor(float(audio_shift), dtype=torch.float32),
    }

    if use_dynamic_drift:
        prefix_steps = int(drift_state.prefix_steps)
        taper_steps = min(DRIFT_CONTROL_TAPER_STEPS, prefix_steps)
        base_weights = temporal_prefix_weights(prefix_steps, taper_steps)
        schedule = getattr(drift_state, "sigmas", None) or sigmas_cpu
        weight_rows = []
        for step in range(steps):
            ratio = matched_noise_ratio(float(sigmas_cpu[step].item()), schedule)
            weight_rows.append([float(w_val) * float(ratio) for w_val in base_weights])
        request["director_prefix"] = torch.tensor(prefix_steps, dtype=torch.int32)
        request["director_weights"] = torch.tensor(weight_rows, dtype=torch.float32)

    return {key: value.contiguous() for key, value in request.items()}


def unload_comfy_vram() -> None:
    import comfy.model_management

    comfy.model_management.unload_all_models()
    comfy.model_management.soft_empty_cache()


def run_packed_request(engine, request_tensors, tag="stage"):
    from .tela_sampling import sample
    return sample(engine, request_tensors, tag, _single_render)


def _single_render(
    engine: Any,
    request_tensors: dict[str, torch.Tensor],
    tag: str = "stage",
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Serialize ``request_tensors`` to a temporary safetensors file and run Tela."""
    import comfy.model_management
    import folder_paths

    comfy.model_management.throw_exception_if_processing_interrupted()
    temp_root = Path(folder_paths.get_temp_directory())
    temp_root.mkdir(parents=True, exist_ok=True)
    work_dir = Path(tempfile.mkdtemp(prefix=f"timeline-tela-{tag}-", dir=temp_root))
    try:
        req_path = work_dir / "request.safetensors"
        save_file(request_tensors, str(req_path))
        try:
            from .live_preview import step_previews
            previews = step_previews(engine, tag, get_executing_context(), get_progress_state())
        except Exception as exc:
            logging.warning("[Starcut Tela] Preview unavailable: %s", exc)
            previews = nullcontext()
        with previews:
            return engine.render(req_path)
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)


class _ParkedEngine(ProgressHandler):
    """ComfyUI calls reset on prompt exit, including cancellation between GENs."""

    def __init__(self, name, key, engine):
        super().__init__(name)
        self.disable()
        self.key = key
        self.engine = engine

    def reset(self):
        engine, self.engine = self.engine, None
        if engine is not None:
            try:
                engine.close()
            except OSError as exc:
                logging.warning("[Starcut Tela] engine cleanup failed: %s", exc)
                return
            logging.info("[Starcut Tela] engine=closed at prompt cleanup")


class GenSession:
    """Own one GEN's engine until all of its sampling stages have succeeded."""

    def __init__(self, group, last):
        ctx = get_executing_context() if group else None
        registry = get_progress_state() if ctx else None
        self.registry = registry if registry and registry.prompt_id == ctx.prompt_id else None
        self.node_id = ctx.node_id if ctx else None
        self.name = f"Starcut.Tela.{group}"
        self.last = last
        self.engine = None

    def render_first(self, library, options, request, *, spark, budget, tag):
        from . import native_520
        if tela_disabled() or Path(library) != native_520.LIB:
            raise RuntimeError("Starcut requires its own enabled Tela 0.5.20 library")
        lora_plan.validate_ref_request(options, request)
        options = dict(options, has_audio=bool(request["audio"].numel()))
        self.key = (native_520.LIB, tuple(sorted(options.items())), spark, budget)
        parked = self.registry.handlers.get(self.name) if self.registry else None
        if parked is not None:
            if parked.key == self.key:
                self.engine, parked.engine = parked.engine, None
            self.registry.unregister_handler(self.name)
        if self.engine is not None:
            logging.info("[Starcut Tela] engine=reused vram-budget=%s node=%s", budget, self.node_id)
            try:
                return run_packed_request(self.engine, request, tag=tag)
            except RuntimeError as exc:
                self.close()
                logging.warning("[Starcut Tela] reuse failed, reopening once: %s", exc)
        self.engine = native_520.Engine(options, spark, budget)
        return run_packed_request(self.engine, request, tag=tag)

    def park(self):
        # ComfyUI needs the GPU for the next GEN's Qwen and VAE encodes.
        if self.registry is None or self.last or self.engine is None:
            return
        try:
            released = self.engine.free_vram()
        except OSError as exc:
            logging.warning("[Starcut Tela] VRAM release failed, next GEN will reopen: %s", exc)
            return
        if released:
            self.registry.register_handler(_ParkedEngine(self.name, self.key, self.engine))
            self.engine = None
            logging.info("[Starcut Tela] engine=parked node=%s", self.node_id)
        else:
            logging.warning("[Starcut Tela] cannot release VRAM, next GEN will reopen")

    def close(self):
        if self.engine is not None:
            self.engine.close()
            self.engine = None
            if self.registry:
                logging.info("[Starcut Tela] engine=closed node=%s", self.node_id)


def _render_single(library, options, request, *, spark, budget, group, last):
    session = GenSession(group, last)
    try:
        video, audio, _, _ = session.render_first(library, options, request, spark=spark, budget=budget, tag="single")
        session.park()
        return video, audio
    finally:
        session.close()


def model_shifts_and_scale(model: Any, has_audio: bool) -> tuple[float, float, float]:
    ms = model.get_model_object("model_sampling")
    video_shift = float(getattr(ms, "shift", 12.0))
    audio_shift = getattr(ms, "audio_shift", None)
    if audio_shift is None:
        audio_shift_val = 3.0
        audio_scale = 1.0
    else:
        audio_shift_val = float(audio_shift)
        audio_scale = float(getattr(ms, "audio_scale", video_shift / audio_shift_val)) if has_audio else 1.0
    return video_shift, audio_shift_val, audio_scale


def sample_single_stage_tela(
    *,
    model: Any,
    positive: Any,
    latent_image: dict[str, Any],
    sampler: Any,
    sigmas: torch.Tensor,
    seed: int,
    cfg: float = 1.0,
    tela_spark: bool = False,
    tela_vram_budget: str = "auto",
    tela_group: str = "",
    tela_last: bool = True,
) -> dict[str, Any] | None:
    """Run one-stage MiniMax H3 sampling via Tela if eligible; return None to fall back."""
    import comfy.model_management
    import comfy.nested_tensor
    import comfy.sample
    import comfy.utils

    checkpoint, sampler_name, reason = check_tela_eligibility(model, positive, sampler, cfg=cfg)
    if checkpoint is None or sampler_name is None:
        logging.info("[Starcut Tela] single-stage fallback to ComfyUI (%s)", reason)
        return None

    sigmas_cpu = sigmas.detach().to(device="cpu", dtype=torch.float32).contiguous()
    if sigmas_cpu.numel() < 2 or float(sigmas_cpu[-1].item()) != 0.0:
        return None

    samples = comfy.sample.fix_empty_latent_channels(
        model,
        latent_image["samples"],
        latent_image.get("downscale_ratio_spacial", None),
        latent_image.get("downscale_ratio_temporal", None),
    )
    nested = getattr(samples, "is_nested", False)
    streams = list(samples.unbind()) if nested else [samples]
    video_raw = streams[0]
    audio_raw = streams[1] if len(streams) > 1 else None
    if video_raw.ndim != 5 or video_raw.shape[0] != 1 or video_raw.shape[1] != 24:
        return None
    if video_raw.shape[-2] % 2 != 0 or video_raw.shape[-1] % 2 != 0:
        return None

    raw_mask = latent_image.get("noise_mask")
    video_mask = None
    audio_mask = None
    if raw_mask is not None:
        if getattr(raw_mask, "is_nested", False):
            masks = list(raw_mask.unbind())
            video_mask = masks[0] if len(masks) > 0 else None
            audio_mask = masks[1] if len(masks) > 1 else None
        else:
            video_mask = raw_mask
        if video_mask is not None:
            if video_mask.ndim == 3:
                video_mask = video_mask[:, None, None]
            elif video_mask.ndim == 4:
                video_mask = video_mask[:, :, None]
            if tuple(video_mask.shape[-2:]) not in ((1, 1), tuple(video_raw.shape[-2:])):
                b_m, c_m, t_m = video_mask.shape[:3]
                video_mask = torch.nn.functional.interpolate(
                    video_mask.reshape(b_m * t_m, c_m, *video_mask.shape[-2:]).float(),
                    size=tuple(video_raw.shape[-2:]),
                    mode="bilinear",
                    align_corners=False,
                ).reshape(b_m, c_m, t_m, *video_raw.shape[-2:])

    latent_format = model.get_model_object("latent_format")
    video_shift, audio_shift, audio_scale = model_shifts_and_scale(model, has_audio=audio_raw is not None)
    video_clean = latent_format.process_in(video_raw.float())
    audio_clean = (
        latent_format.process_in(audio_raw.float()) * audio_scale
        if audio_raw is not None
        else None
    )

    packed_for_noise = (
        comfy.nested_tensor.NestedTensor([video_raw, audio_raw])
        if nested and audio_raw is not None
        else video_raw
    )
    noise = comfy.sample.prepare_noise(packed_for_noise, seed, latent_image.get("batch_index", None))
    noise_streams = list(noise.unbind()) if getattr(noise, "is_nested", False) else [noise]
    video_noise = noise_streams[0].float()
    audio_noise = noise_streams[1].float() if len(noise_streams) > 1 else None

    sigma0 = float(sigmas_cpu[0].item())
    video_start = torch.lerp(video_clean, video_noise, sigma0)
    audio_start = torch.lerp(audio_clean, audio_noise, sigma0) if audio_clean is not None else None

    drift_state = (getattr(model, "model_options", None) or {}).get(_DRIFT_CONTROL_KEY)
    request = build_director_request(
        video_start=video_start,
        video_clean=video_clean,
        video_noise=video_noise,
        audio_start=audio_start,
        audio_clean=audio_clean,
        audio_noise=audio_noise,
        positive=positive,
        sigmas=sigmas_cpu,
        seed=seed,
        sampler_name=sampler_name,
        video_shift=video_shift,
        audio_shift=audio_shift,
        audio_scale=audio_scale,
        video_mask=video_mask,
        audio_mask=audio_mask,
        drift_state=drift_state,
    )

    library = find_tela_library()
    assert library is not None
    total_steps = int(sigmas_cpu.numel()) - 1
    progress = comfy.utils.ProgressBar(total_steps)
    logging.info(
        "[Starcut Tela] single-stage start: steps=%d latent=%s sampler=%s drift=%s checkpoint=%s",
        total_steps,
        tuple(video_raw.shape),
        sampler_name,
        bool(drift_state is not None),
        Path(checkpoint).name,
    )

    unload_comfy_vram()
    try:
        options = stage_options(model, checkpoint, sampler_name)
        video_np, audio_np = _render_single(
            library, options, request, spark=tela_spark, budget=tela_vram_budget,
            group=tela_group, last=tela_last,
        )
    except comfy.model_management.InterruptProcessingException:
        raise
    except Exception as exc:
        if lora_plan.requires_native(model):
            raise RuntimeError(f"Ref 无法安全回退到 ComfyUI。{exc}") from exc
        logging.warning("[Starcut Tela] single-stage runtime fallback to ComfyUI: %s", exc)
        return None

    video_out = latent_format.process_out(torch.from_numpy(video_np).reshape(video_raw.shape))
    out_streams = [video_out]
    if audio_raw is not None:
        audio_tensor = torch.from_numpy(audio_np).reshape(audio_raw.shape)
        out_streams.append(latent_format.process_out(audio_tensor))
    out_packed = comfy.nested_tensor.NestedTensor(out_streams) if nested else out_streams[0]
    try:
        progress.update_absolute(total_steps, total_steps)
    except Exception:
        pass

    result = latent_image.copy()
    result["samples"] = out_packed.to(
        device=comfy.model_management.intermediate_device(),
        dtype=comfy.model_management.intermediate_dtype(),
    )
    logging.info("[Starcut Tela] single-stage complete")
    return result
