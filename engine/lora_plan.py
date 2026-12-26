"""Prove that native Tela LoRAs account for the actual ComfyUI model patches.

Only inspect the submitted MODEL chain. A disconnected/bypassed widget, a custom
loader or an unexplained patch must never grant permission to drop model patches.
The original ModelPatcher, including all fallback weights, is left untouched.
"""

import logging
import math
import os
import re
from pathlib import Path


_ATTACHMENT = "starcut.verified_loras.v1"
_LOG = logging.getLogger("Starcut")
_PAIRS = (
    (".lora_B.weight", ".lora_A.weight", "LoRAAdapter"),
    (".lora_up.weight", ".lora_down.weight", "LoRAAdapter"),
    (".lora_B.default.weight", ".lora_A.default.weight", "LoRAAdapter"),
    (".lora_B", ".lora_A", "LoRAAdapter"),
    (".lora.up.weight", ".lora.down.weight", "LoRAAdapter"),
    ("_lora.up.weight", "_lora.down.weight", "LoRAAdapter"),
    (".lora_linear_layer.up.weight", ".lora_linear_layer.down.weight", "LoRAAdapter"),
    (".lokr_w1", ".lokr_w2", "LoKrAdapter"),
)


def _stamp(path):
    st = os.stat(path)
    return st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns


def _trace(model, prompt, current):
    import folder_paths

    if not isinstance(prompt, dict) or current is None:
        raise ValueError("missing execution prompt")
    nodes = []
    seen = set()
    while True:
        link = prompt[str(current)]["inputs"]["model"]
        if not isinstance(link, (list, tuple)) or len(link) != 2 or link[1] != 0:
            raise ValueError("MODEL is not a direct link")
        current = str(link[0])
        if current in seen:
            raise ValueError("cyclic MODEL chain")
        seen.add(current)
        node = prompt[current]
        args = node["inputs"]
        kind = node["class_type"]
        if kind == "UNETLoader":
            if not nodes:
                return []
            unet = folder_paths.get_full_path_or_raise("diffusion_models", args["unet_name"])
            if not os.path.samefile(unet, model.cached_patcher_init[1][0]):
                raise ValueError("MODEL checkpoint differs from submitted UNET")
            break
        if kind not in ("LoraLoader", "LoraLoaderModelOnly"):
            raise ValueError(f"unsupported MODEL source {kind}")
        strength = args["strength_model"]
        if type(strength) not in (int, float) or not math.isfinite(strength):
            raise ValueError("LoRA strength must be a finite literal")
        if strength == 0 and (kind == "LoraLoaderModelOnly" or args["strength_clip"] == 0):
            continue
        name = args["lora_name"]
        if not isinstance(name, str) or not name.lower().endswith(".safetensors"):
            raise ValueError("LoRA must be a local safetensors file")
        path = Path(folder_paths.get_full_path_or_raise("loras", name)).resolve(strict=True)
        nodes.append((path, float(strength)))
    return list(reversed(nodes))


def _targets(patches):
    aliases = {}
    for key in patches:
        if not key.startswith("diffusion_model."):
            raise ValueError(f"non-H3 patch {key}")
        base = key.removesuffix(".weight")
        short = base.removeprefix("diffusion_model.")
        for alias in (base, short, "lora_unet_" + short.replace(".", "_")):
            if aliases.setdefault(alias, key) != key:
                raise ValueError(f"ambiguous patch name {alias}")
    return aliases


def _verify_ref(path):
    """Check Tela 0.5.20 h3/ref_lora.cpp targets, not ordinary H3 adapters.

    Comfy's H3 loader may create *no* patches for CodecOPSD. Permit this
    exception only on explicit request, without waiving any live-patch checks.
    """
    from safetensors import safe_open

    dims = {"attn.to_q": (7168, 5376), "attn.to_k": (7168, 5376),
            "attn.to_v": (7168, 5376), "attn.to_out.0": (5376, 7168),
            "ff.net.0.proj": (28672, 5376), "ff.net.2": (5376, 14336)}
    stamp = _stamp(path)
    targets, used = set(), set()
    with safe_open(str(path), framework="pt", device="cpu") as sf:
        keys = set(sf.keys())
        for key in keys:
            for up, down, kind in _PAIRS:
                if key.endswith(up) and kind == "LoRAAdapter":
                    break
            else:
                continue
            base = key[:-len(up)]
            match = re.fullmatch(
                r"(?:(?:base_model|diffusion_model|model|transformer|unet)\.)*"
                r"transformer_blocks\.([0-9]|[1-4][0-9])\.(.+)", base)
            if not match or match[2] not in dims or match.groups() in targets:
                raise ValueError("Ref 仅支持 H3 CodecOPSD 参考专用 LoRA，普通 LoRA 请用 branch 或 fold。")
            targets.add(match.groups())
            a, b = sf.get_slice(key), sf.get_slice(base + down)
            shape_a, shape_b = a.get_shape(), b.get_shape()
            if (len(shape_a) != 2 or len(shape_b) != 2 or shape_a[1] <= 0 or
                    shape_a[1] != shape_b[0] or (shape_a[0], shape_b[1]) != dims[match[2]] or
                    any(x.get_dtype() not in {"F16", "BF16", "F32"} for x in (a, b))):
                raise ValueError(f"Ref 权重尺寸或类型不兼容 {base}")
            used.update((key, base + down))
            alpha = base + ".alpha"
            if alpha in keys and math.isfinite(sf.get_tensor(alpha).item()):
                used.add(alpha)
        if not targets or used != keys or stamp != _stamp(path):
            raise ValueError(f"文件不符合 H3 CodecOPSD 参考专用 LoRA 格式 {path.name}")
    return stamp


def _verify_file(path, strength, patches, aliases, counts):
    # mmap one LoRA at a time, comparing against the tensors already loaded by
    # Comfy. This also catches stale LoraLoader caches after replacing a file.
    import torch
    from safetensors import safe_open

    stamp = _stamp(path)
    with safe_open(str(path), framework="pt", device="cpu") as sf:
        keys = set(sf.keys())
        used = set()
        touched = set()
        for key in keys:
            for up, down, adapter_type in _PAIRS:
                if key.endswith(up):
                    break
            else:
                continue
            base = key[:-len(up)]
            target = aliases.get(base)
            if not target or target in touched:
                raise ValueError(f"missing or ambiguous target {base}")
            touched.add(target)
            i = counts.get(target, 0)
            row = patches[target][i]
            counts[target] = i + 1
            amount, adapter, scale, offset, transform = row
            if amount != strength or scale != 1 or offset is not None or transform is not None:
                raise ValueError(f"custom patch or wrong strength for {base}")
            if type(adapter).__name__ != adapter_type or not type(adapter).__module__.startswith("comfy.weight_adapter."):
                raise ValueError(f"unsupported adapter for {base}")
            a, b, alpha, *extra = adapter.weights
            if any(x is not None for x in extra):
                raise ValueError("unsupported decomposed/DoRA/reshape adapter")
            for file_key, loaded in ((key, a), (base + down, b)):
                src = sf.get_tensor(file_key)
                if (src.ndim != 2 or loaded.device.type != "cpu" or
                        src.dtype != loaded.dtype or not torch.equal(src, loaded)):
                    raise ValueError(f"weight differs from {file_key}")
                used.add(file_key)
            alpha_key = base + ".alpha"
            if alpha_key in keys:
                if alpha != sf.get_tensor(alpha_key).item() or not math.isfinite(alpha):
                    raise ValueError(f"alpha differs for {base}")
                used.add(alpha_key)
            elif alpha is not None:
                raise ValueError(f"unknown alpha for {base}")
        if not touched or used != keys:
            raise ValueError(f"{path.name} has unsupported or unaccounted weights")
    if stamp != _stamp(path):
        raise ValueError(f"{path.name} changed while loading")
    return stamp


def _signature(model):
    # ModelPatcher.clone() shallow-copies each list, retaining its immutable rows.
    # Also catch extra edits on an otherwise verified clone.
    return (getattr(model, "patches_uuid", None),
            tuple((k, tuple((id(r), id(r[1].weights)) for r in rows))
                  for k, rows in model.patches.items()))


def _unsupported(model):
    return any(getattr(model, attr, None) for attr in (
        "weight_wrapper_patches", "hook_patches", "forced_hooks", "injections",
    ))


def prepare_model(model, prompt, unique_id, modes=""):
    """Run once when building the studio graph. Fail closed to the original model."""
    choices = [x.strip().lower() or "branch" for x in modes.replace("，", ",").split(",")]
    ref = "ref" in choices
    try:
        nodes = _trace(model, prompt, unique_id)
    except Exception as exc:
        if ref:
            raise ValueError(f"Ref 需要直连原生 LoRA 节点，无法确认输入链。{exc}") from exc
        if getattr(model, "patches", None):
            _LOG.warning("[Starcut Tela] LoRA fallback to ComfyUI: %s", exc)
        return model
    if not nodes:
        return model
    if any(x not in {"branch", "fold", "ref"} for x in choices) or len(choices) > len(nodes):
        raise ValueError("LoRA 模式请按模型链顺序填写 branch、fold 或 ref，数量不能超过已连接的有效节点。")
    if not ref and not getattr(model, "patches", None):
        _LOG.warning("[Starcut Tela] No MODEL patches for %s. LoRA will not be applied. "
                     "Check the LoRA format and checkpoint.", [p.name for p, _ in nodes])
        return model
    try:
        if _unsupported(model):
            raise ValueError("custom model patches")
        aliases = _targets(model.patches)
        counts = {}
        entries = {}
        for i, (path, amount) in enumerate(nodes):
            mode = choices[i] if i < len(choices) else "branch"
            if mode == "ref":
                if amount <= 0:
                    raise ValueError("Ref 权重必须大于零。")
                stamp = _verify_ref(path)
            else:
                stamp = _verify_file(path, amount, model.patches, aliases, counts)
            if amount == 0:
                continue  # LoraLoader can emit zero-strength MODEL rows for CLIP-only use.
            file_id = stamp[:2] if stamp[1] else os.path.normcase(str(path))
            if file_id in entries:
                _LOG.warning("[Starcut Tela] Duplicate LoRA %s, last active entry wins in Tela", path.name)
                del entries[file_id]
            entries[file_id] = (str(path), amount, mode, stamp)
        if counts != {k: len(rows) for k, rows in model.patches.items()}:
            raise ValueError("MODEL has additional patches")
        if sum(entry[2] == "ref" for entry in entries.values()) > 1:
            raise ValueError("Tela 每次最多支持一个 Ref LoRA。")
        result = model.clone()
        result.set_attachments(_ATTACHMENT, (_signature(model), tuple(entries.values())))
        if lora_specs(result) is None:
            raise ValueError("model clone changed the patch set")
    except Exception as exc:
        if ref:
            raise ValueError(f"Ref 不能由 ComfyUI 普通采样替代。{exc}") from exc
        _LOG.warning("[Starcut Tela] LoRA fallback to ComfyUI: %s", exc)
        return model
    for path, amount, mode, _ in entries.values():
        _LOG.info("[Starcut Tela] verified LoRA %s weight=%s mode=%s", Path(path).name, amount, mode)
    return result


def lora_key(model):
    """Hashable cache identity. None means native sampling must not be used."""
    if _unsupported(model):
        return None
    try:
        plan = getattr(model, "attachments", {}).get(_ATTACHMENT)
        if plan is None:
            return None if getattr(model, "patches", None) else ()
        signature, entries = plan
        if signature != _signature(model):
            return None
        if any(_stamp(path) != stamp for path, _, _, stamp in entries):
            return None
        return entries
    except (OSError, AttributeError, IndexError, TypeError, ValueError):
        return None


def lora_specs(model):
    """One argument per repeated 'lora=' option, in active chain order."""
    key = lora_key(model)
    if key is None:
        return None
    return tuple(f"{path}:{strength}:{mode}" for path, strength, mode, _ in key)


def requires_native(model):
    """True even if the verified Ref file was subsequently replaced."""
    plan = getattr(model, "attachments", {}).get(_ATTACHMENT)
    return bool(plan and any(mode == "ref" for _, _, mode, _ in plan[1]))


def validate_ref_request(options, request):
    """The H3 reference branch needs ref_img rows in the packed layout."""
    if any(x.endswith(":ref") for x in options.get("loras", ())):
        if not any(int(row[2]) == 3 and int(row[1]) > int(row[0])
                   for row in request["segments"]):
            raise ValueError("Ref LoRA 要求本段有参考图或参考视频，只有首尾帧或音频不生效。")
