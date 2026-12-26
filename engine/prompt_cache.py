"""Disk cache for stock ComfyUI H3 Qwen conditioning in Starcut.

The cache boundary is after tokenization (including the actual visual input)
and before attaching any request-specific VAE data, guides or masks.
"""

from __future__ import annotations

import hashlib
import json
import logging
import os
from pathlib import Path
import re
import sys
import tempfile
import weakref

import torch
from safetensors import safe_open
from safetensors.torch import save_file


log = logging.getLogger(__name__)
_MAX_ENTRY = 256 * 1024**2
_MAX_BYTES = 2 * 1024**3
_MAX_COUNT = 64
_ENTRY = re.compile(r"[a-f0-9]{64}\.safetensors")
_LOADED_WEIGHTS = weakref.WeakKeyDictionary()


def _json_default(value):
    if isinstance(value, torch.Tensor):
        if value.device.type != "cpu" or value.layout != torch.strided:
            raise ValueError("unsupported tensor")
        # Hash actual post-resize pixels, frame pairs and tensor embeddings in
        # place, including bfloat16 via a byte view. Never persist raw inputs.
        data = value.detach().contiguous().reshape(-1).view(torch.uint8).numpy()
        return ["tensor", str(value.dtype), list(value.shape), hashlib.sha256(data).hexdigest()]
    if isinstance(value, (torch.device, torch.dtype)):
        return [type(value).__name__, str(value)]
    raise TypeError("unknown encoder option")


def _digest(value):
    encoded = json.dumps(value, allow_nan=False, default=_json_default,
                         sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def _model_stamp(path):
    # The encoder may be tens of GB. Use the actual checkpoint identity,
    # size, nanosecond timestamps and sampled contents, not the display name.
    path = Path(path).resolve(strict=True)
    info = path.stat()
    with path.open("rb") as source:
        digest = hashlib.sha256(source.read(65536))
        if info.st_size > 65536:
            source.seek(max(65536, info.st_size - 65536))
            digest.update(source.read(65536))
    return (str(path), info.st_dev, info.st_ino, info.st_size,
            info.st_mtime_ns, info.st_ctime_ns, digest.hexdigest())


def _key(clip, tokens):
    from comfy import model_management, sd
    from comfy.text_encoders import minimax

    # Only reuse unmodified, deterministic ComfyUI CLIPLoader outputs.
    # Model-only LoRAs do not change the text encoder; CLIP LoRAs do.
    patcher = clip.patcher
    if (type(clip) is not sd.CLIP or type(clip.tokenizer) is not minimax.MiniMaxH3Tokenizer
            or not isinstance(clip.cond_stage_model, minimax.MiniMaxH3TEModel)
            or model_management.intermediate_device().type != "cpu"
            or clip.use_clip_schedule or clip.apply_hooks_to_conds
            or patcher.patches or patcher.hook_patches or patcher.forced_hooks
            or patcher.weight_wrapper_patches or patcher.injections
            or any(patcher.wrappers.values()) or any(patcher.callbacks.values())
            or set(patcher.object_patches) - {"manual_cast_dtype"}
            or patcher.model_options != {"transformer_options": {}}
            or "encode_from_tokens_scheduled" in vars(clip)
            or "encode_from_tokens" in vars(clip)):
        return None
    init = patcher.cached_patcher_init
    if not init or init[0] is not sd.load_clip_model_patcher:
        return None
    paths, _, clip_type, options = init[1]
    if not paths or options.get("custom_operations") is not None:
        return None
    weights = tuple(_model_stamp(p) for p in paths)
    # A file can be replaced while a live CLIPLoader still holds the old
    # weights. Do not label that encoder's output as belonging to the new file.
    if _LOADED_WEIGHTS.setdefault(clip.cond_stage_model, weights) != weights:
        return None
    # Invalidate when Comfy's encoder code or numerical settings change.
    modules = (sd, minimax, *(sys.modules[name] for name in (
        "comfy.sd1_clip", "comfy.text_encoders.qwen3vl", "comfy.text_encoders.qwen_vl")))
    return _digest({
        "schema": 1, "weights": weights,
        "source": [_model_stamp(m.__file__) for m in modules],
        "torch": torch.__version__, "precision": torch.get_float32_matmul_precision(),
        "device": patcher.load_device, "loader": str(clip_type), "options": options,
        "dtypes": sorted(map(str, clip.cond_stage_model.dtypes)),
        "cast": patcher.object_patches, "layer": clip.layer_idx,
        "tokenizer": clip.tokenizer_options, "tokens": tokens,
    })


def _valid(tensors):
    if set(tensors) not in ({"cond", "minimax_token_tags"},
                            {"cond", "minimax_token_tags", "pooled_output"}):
        return False
    if any(not isinstance(t, torch.Tensor) or t.device.type != "cpu"
           for t in tensors.values()):
        return False
    cond, tags = tensors["cond"], tensors["minimax_token_tags"]
    return (cond.is_floating_point() and cond.ndim == 3 and cond.shape[0] == 1
            and cond.shape[-1] == 5120 and cond.shape[1] > 0
            and tags.dtype == torch.long and tags.shape == (cond.shape[1],)
            and sum(t.nbytes for t in tensors.values()) < _MAX_ENTRY - 4096)


def _read(path):
    if not path.is_file() or path.is_symlink() or path.stat().st_size > _MAX_ENTRY:
        return None
    with safe_open(str(path), framework="pt", device="cpu") as data:
        meta = data.metadata() or {}
        if meta.get("key") != path.stem:
            return None
        tensors = {k: data.get_tensor(k) for k in data.keys()}
        if not _valid(tensors) or meta.get("checksum") != _digest(tensors):
            return None
        # Do not hold a mapped cache file open through sampling on Windows.
        tensors = {k: v.clone() for k, v in tensors.items()}
    os.utime(path, None)
    cond = tensors.pop("cond")
    tensors.setdefault("pooled_output", None)
    return [[cond, tensors]]


def _prune(root):
    entries = []
    for path in root.iterdir():
        if _ENTRY.fullmatch(path.name) and not path.is_symlink() and path.is_file():
            info = path.stat()
            entries.append((info.st_mtime_ns, path, info.st_size))
    total = 0
    for index, (_, path, size) in enumerate(sorted(entries, reverse=True)):
        total += size
        if total > _MAX_BYTES or index >= _MAX_COUNT:
            path.unlink(missing_ok=True)


def _write(path, conditioning):
    if len(conditioning) != 1:
        return False
    cond, extra = conditioning[0]
    if set(extra) != {"minimax_token_tags", "pooled_output"}:
        return False
    tensors = {"cond": cond, **{k: v for k, v in extra.items() if v is not None}}
    if not _valid(tensors):
        return False
    tensors = {k: t.detach().contiguous() for k, t in tensors.items()}
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, suffix=".tmp", delete=False) as tmp:
        staging = Path(tmp.name)
    try:
        save_file(tensors, str(staging), metadata={"key": path.stem, "checksum": _digest(tensors)})
        os.replace(staging, path)
    finally:
        staging.unlink(missing_ok=True)
    _prune(path.parent)
    return True


def encode_h3_prompt(clip, tokens):
    directory = os.environ.get("STARCUT_CACHE_DIR")
    enabled = os.environ.get("STARCUT_PROMPT_CACHE", "1").strip().lower()
    if enabled not in ("1", "true", "on", "yes") or (directory is not None and not directory.strip()):
        return clip.encode_from_tokens_scheduled(tokens)

    path = None
    try:
        if directory is None:
            import folder_paths
            directory = folder_paths.get_system_user_directory("starcut")
        key = _key(clip, tokens)
        if key is None:
            log.info("[Starcut PromptCache] bypass: unverified or patched encoder")
        else:
            path = Path(directory) / "h3-prompts-v1" / (key + ".safetensors")
            hit = _read(path)
            if hit is not None:
                log.info("[Starcut PromptCache] hit %s", key[:12])
                return hit
            log.info("[Starcut PromptCache] miss %s", key[:12])
    except Exception as exc:
        log.warning("[Starcut PromptCache] read skipped (%s)", type(exc).__name__)

    # Never retry or hide the encoder's own exceptions.
    conditioning = clip.encode_from_tokens_scheduled(tokens)
    if path is not None:
        try:
            saved = _write(path, conditioning)
            log.info("[Starcut PromptCache] %s %s", "stored" if saved else "skip output", key[:12])
        except Exception as exc:
            log.warning("[Starcut PromptCache] write skipped (%s)", type(exc).__name__)
    return conditioning
