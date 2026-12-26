"""Tela 0.5.20 ABI 5 for Starcut single and two-stage packed H3 requests."""
from __future__ import annotations

import ctypes as ct
import logging
from pathlib import Path
from . import tela_handoff as bridge

LIB = Path(__file__).resolve().parents[1] / "tela_runtime" / "v0.5.20" / "bin" / "tela.dll"
_DLL = None


class _Progress(ct.Structure):
    # Only the stable prefix through is_spark is read. It describes the selected
    # attention variant for the render, not the individual sparse step count.
    _fields_ = [(n, ct.c_int) for n in (
        "stage step steps block blocks frames width height video_t video_h video_w "
        "packed_rows resident_blocks total_blocks is_spark").split()]


_CALLBACK = ct.CFUNCTYPE(None, ct.c_void_p, ct.POINTER(_Progress))


def load():
    global _DLL
    if _DLL is not None:
        return _DLL
    if LIB.resolve(strict=True) != LIB:
        raise OSError("Invalid path for the bundled Tela runtime")
    # Keep CUDA dependencies next to the library. Do not edit PATH.
    dll = ct.CDLL(str(LIB))
    if bridge._mapped_path(dll) != LIB:
        raise OSError("The mapped Tela library belongs to another installation")
    P, I, S, B = ct.c_void_p, ct.c_int, ct.c_size_t, ct.c_char_p
    signatures = {
        "abi_version": (ct.c_uint32, []),
        "inputs_bytes": (S, []), "outputs_bytes": (S, []),
        "progress_event_bytes": (S, []),
        "open": (P, [ct.POINTER(B), I]), "error": (B, [P]), "close": (None, [P]),
        "free_vram": (I, [P]),
        "set": (I, [P, ct.POINTER(B), I]),
        "render": (I, [P, ct.POINTER(bridge._Inputs), ct.POINTER(bridge._Outputs)]),
        "set_progress": (None, [P, _CALLBACK, P]),
        "get_audio_latent": (I, [P, ct.POINTER(bridge._Floats), ct.POINTER(S),
                                 ct.POINTER(I), ct.POINTER(I)]),
    }
    for name, (restype, args) in signatures.items():
        fn = getattr(dll, "tela_" + name, None)
        if fn is None:
            raise OSError(f"Missing Tela 0.5.20 symbol tela_{name}")
        fn.restype, fn.argtypes = restype, args
    if (dll.tela_abi_version() != 5 or dll.tela_inputs_bytes() != ct.sizeof(bridge._Inputs)
            or dll.tela_outputs_bytes() != ct.sizeof(bridge._Outputs)
            or dll.tela_progress_event_bytes() < ct.sizeof(_Progress)):
        raise OSError("Incompatible Tela ABI. Refusing to execute")
    logging.info("[Starcut Tela] Tela 0.5.20 ABI 5 loaded %s", LIB)
    _DLL = dll
    return dll


def encoded_options(options, spark, budget):
    pairs = [(k, options[k]) for k in ("checkpoint", "preview", "sampler")]
    pairs.extend([("audio", "generate" if options.get("has_audio") else "none"),
                  ("decode", "off"), ("lora", "none")])
    for spec in options.get("loras", ()):
        pairs.append(("lora", spec))
    pairs.append(("spark", "on" if spark else "off"))
    if spark:
        pairs.append(("spark-reblock-reuse", "on" if options.get("reblock", True) else "off"))
    if budget not in bridge.VRAM_BUDGETS:
        raise ValueError("Invalid VRAM budget")
    if budget != "auto":
        pairs.append(("vram-budget", budget))
    # The 0.5.20 host planner uses auto budgeting unless explicitly overridden.
    return [f"{k}={v}".encode("utf-8") for k, v in pairs]


class Engine:
    official = True

    def __init__(self, options, spark, budget):
        self._live_preview = None
        self.stage_progress = None
        self.dll = load()
        encoded = encoded_options(options, spark, budget)
        self.saved_options, self.spark, self.warmup = encoded, spark, 0.2
        self.handle = self.dll.tela_open((ct.c_char_p * len(encoded))(*encoded), len(encoded))
        if not self.handle:
            raise self.error("open")
        try:
            self._callback = _CALLBACK(self._progress)
            self.dll.tela_set_progress(self.handle, self._callback, None)
        except BaseException:
            self.close()
            raise
        logging.info("[Starcut Tela] engine=0.5.20 Spark requested=%s reblock=%s VRAM=%s RAM=auto LoRA=%s",
                     spark, options.get("reblock", True) if spark else "n/a", budget,
                     bridge.describe_loras(options))

    def error(self, action):
        detail = self.dll.tela_error(self.handle) or b"unknown Tela error"
        return RuntimeError("Tela 0.5.20 " + action + " " + detail.decode("utf-8", "replace"))

    def stage_warmup(self, warmup):
        if not self.spark or self.warmup == warmup:
            return
        encoded = self.saved_options + [f"spark-warmup={warmup}".encode()]
        if self.dll.tela_set(self.handle, (ct.c_char_p * len(encoded))(*encoded), len(encoded)):
            raise self.error("warmup")
        self.warmup = warmup
        logging.info("[Starcut Tela] Spark warmup=%s", warmup)

    def _progress(self, context, event):
        if event and event.contents.stage in (2, 3, 4):
            self.spark_selected = bool(event.contents.is_spark)
            self.rows = max(self.rows, event.contents.packed_rows)
            if event.contents.stage == 4 and self._live_preview is not None:
                self._live_preview.on_pointer(context, event)

    def free_vram(self):
        return bool(self.handle) and self.dll.tela_free_vram(self.handle) == 0

    def close(self):
        if self.handle:
            self.dll.tela_close(self.handle)
            self.handle = None
        self._callback = None

    def render(self, request):
        if not self.handle:
            raise RuntimeError("Tela engine closed")
        self.spark_selected = None
        self.rows = 0
        inputs = bridge._Inputs(request=str(request).encode("utf-8"))
        out = bridge._Outputs()
        if self.dll.tela_render(self.handle, ct.byref(inputs), ct.byref(out)):
            raise self.error("render")
        ptr, size, dims, rank = bridge._Floats(), ct.c_size_t(), (ct.c_int * 4)(), ct.c_int()
        if self.dll.tela_get_audio_latent(self.handle, ct.byref(ptr), ct.byref(size), dims, ct.byref(rank)):
            raise self.error("get_audio_latent")
        if size.value and (rank.value != 3 or tuple(dims[:2]) != (32, 2) or dims[2] * 64 != size.value):
            raise RuntimeError("Unexpected audio latent layout from Tela 0.5.20")
        logging.info("[Starcut Tela] 0.5.20 Spark mode=%s packed_rows=%s steps=%d sample=%.1fms",
                     self.spark_selected, self.rows or "unknown", out.steps, out.sample)
        if self.spark_selected and 0 < self.rows < 12288:
            logging.warning("[Starcut Tela] Rows below the 0.5.20 Spark default of 12288. "
                            "Dense attention. Enabling Spark alone does not guarantee sparse steps.")
        # This ABI already normalizes the audio. Do not apply audio_scale again.
        return bridge._copy(out.video, out.video_size), bridge._copy(ptr, size.value), None, None
