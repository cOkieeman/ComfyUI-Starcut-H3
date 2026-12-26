"""Step previews for Starcut's packed MiniMax H3 renders."""

import base64
from contextlib import contextmanager
import ctypes as ct
from io import BytesIO
import json
import logging
from pathlib import Path

import numpy as np
from PIL import Image

from comfy.latent_formats import MiniMaxH3Video


class ProgressEvent(ct.Structure):
    """Tela 0.5.20 ABI 5 progress event."""

    _fields_ = [
        (field, kind)
        for kind, fields in (
            (ct.c_int, "stage step steps block blocks frames width height video_t video_h video_w"),
            (ct.c_int, "packed_rows resident_blocks total_blocks is_spark"),
            (ct.c_float, "spark_topk"),
            (ct.c_int, "cc"),
            (ct.c_char_p, "gpu_name quant"),
            (ct.c_size_t, "vram_budget stream_bytes"),
            (ct.c_double, "stage_ms encode_ms dit_ms decode_ms"),
            (ct.POINTER(ct.c_float), "denoised"),
            (ct.c_int, "is_device"),
            (ct.c_void_p, "cuda_stream"),
            (ct.c_char_p, "label"),
            (ct.POINTER(ct.c_uint8), "decoded_rgb"),
            (ct.c_int, "decoded_w decoded_h latent_channels"),
            (ct.c_double, "step_tflops"),
        )
        for field in fields.split()
    ]


_STEP_X0 = 4
_DEVICE_TO_HOST = 2
_CHANNELS = MiniMaxH3Video.latent_channels
_RGB = np.asarray(MiniMaxH3Video.latent_rgb_factors, dtype=np.float32)
_BIAS = np.asarray(MiniMaxH3Video.latent_rgb_factors_bias, dtype=np.float32)


def _cuda_runtime(library):
    runtime = library.with_name("cudart64_12.dll")
    cuda = ct.CDLL(str(runtime))
    cuda.cudaMemcpy2DAsync.argtypes = (
        ct.c_void_p, ct.c_size_t, ct.c_void_p, ct.c_size_t,
        ct.c_size_t, ct.c_size_t, ct.c_int, ct.c_void_p,
    )
    cuda.cudaMemcpy2DAsync.restype = ct.c_int
    cuda.cudaStreamSynchronize.argtypes = (ct.c_void_p,)
    cuda.cudaStreamSynchronize.restype = ct.c_int
    return cuda


def _jpeg(frame):
    _, h, w = frame.shape
    rgb = frame.reshape(_CHANNELS, -1).T @ _RGB
    rgb += _BIAS
    rgb += 1.0
    rgb *= 127.5
    rgb.clip(0, 255, out=rgb)
    image = Image.fromarray(rgb.astype(np.uint8).reshape(h, w, 3))
    scale = 256 / max(w, h)
    size = (max(1, round(w * scale)), max(1, round(h * scale)))
    with BytesIO() as data:
        image.resize(size, Image.Resampling.BILINEAR).save(data, "JPEG", quality=82)
        return data.getvalue()


class LivePreview:
    def __init__(self, send, library_path):
        self.send = send
        self.library = Path(library_path)
        self.cuda = None
        self.failed = False

    def _middle_frame(self, event):
        t, h, w = event.video_t, event.video_h, event.video_w
        if (not event.denoised or event.latent_channels not in (0, _CHANNELS)
                or not (0 < t <= 4096 and 0 < h <= 1024 and 0 < w <= 1024)
                or event.is_device not in (0, 1)):
            raise ValueError("invalid H3 preview data")
        if not event.is_device:
            view = np.ctypeslib.as_array(event.denoised, shape=(_CHANNELS, t, h, w))
            return view[:, t // 2].copy()

        if self.cuda is None:
            self.cuda = _cuda_runtime(self.library)
        # Each channel is a row of t planes. Transfer only the middle plane.
        frame = np.empty((_CHANNELS, h, w), dtype=np.float32)
        plane = frame.strides[0]
        source = ct.cast(event.denoised, ct.c_void_p).value + (t // 2) * plane
        error = self.cuda.cudaMemcpy2DAsync(
            frame.ctypes.data, plane, source, t * plane, plane, _CHANNELS,
            _DEVICE_TO_HOST, event.cuda_stream,
        )
        # The engine owns the source and may overwrite it as soon as we return.
        sync_error = self.cuda.cudaStreamSynchronize(event.cuda_stream)
        if error or sync_error:
            raise RuntimeError(f"CUDA preview copy failed ({error or sync_error})")
        return frame

    def on_step(self, event):
        if self.failed or event.stage != _STEP_X0:
            return
        try:
            jpeg = _jpeg(self._middle_frame(event))
            self.send(jpeg, event.step + 1, event.steps)
        except Exception as exc:
            # Nothing from a preview consumer should escape the native callback.
            self.failed = True
            logging.warning("[Starcut Tela] Live preview disabled for this render: %s", exc)

    def on_pointer(self, context, pointer):
        if pointer:
            self.on_step(ct.cast(pointer, ct.POINTER(ProgressEvent)).contents)


def _for_render(engine, tag, ctx, registry):
    # Resolve all Comfy context here. Native callbacks may run on another thread.
    if not (ctx and registry and registry.prompt_id == ctx.prompt_id and registry.client_id):
        return None
    graph = registry.dynprompt
    owner = graph.get_real_node_id(ctx.node_id)
    studio = graph.get_node(owner)
    if studio.get("class_type") != "StarcutH3Studio":
        return None
    inputs = studio["inputs"]
    state = json.loads(inputs["state"])
    if state.get("telaPreview") is False:
        return None
    # Trials and retakes both expand to sample_1, whatever the selected GEN.
    gen = int(state["target"] if state.get("mode", "all") != "all"
              else ctx.node_id.rsplit("sample_", 1)[-1])
    size = engine.dll.tela_progress_event_bytes
    if size() != ct.sizeof(ProgressEvent):
        raise RuntimeError("incompatible Tela preview data")
    from server import PromptServer
    server, client = PromptServer.instance, registry.client_id
    info = dict(node=str(owner), prompt_id=ctx.prompt_id, gen=gen, stage=tag,
                engine="Tela 0.5.20")
    if "import_preset" not in inputs:
        info["count"] = state.get("timeline", {}).get("segmentConfig", {}).get("count")

    def send(jpeg, step, steps):
        if getattr(engine, "stage_progress", None):
            step, steps = engine.stage_progress
        image = "data:image/jpeg;base64," + base64.b64encode(jpeg).decode("ascii")
        server.send_sync("starcut.preview", dict(info, image=image, step=step, steps=steps), client)

    return LivePreview(send, engine.dll._name)


@contextmanager
def step_previews(engine, tag, ctx, registry):
    """Scope the receiver to one render, including when the engine spans GENs."""
    try:
        engine._live_preview = _for_render(engine, tag, ctx, registry)
    except Exception as exc:
        engine._live_preview = None
        logging.warning("[Starcut Tela] Preview unavailable: %s", exc)
    try:
        yield
    finally:
        engine._live_preview = None
