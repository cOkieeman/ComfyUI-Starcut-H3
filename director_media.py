"""Read and repair a constant-rate 24 fps H3 master. All intervals are [start, end)."""

from fractions import Fraction

import numpy as np
import torch

FPS = 24


def _av():
    try:
        import av
    except ImportError as exc:
        raise RuntimeError("局部返工需要当前 ComfyUI Python 环境中的 PyAV（av）。") from exc
    return av


def _video(container, width=None, height=None, total=None):
    if not container.streams.video:
        raise ValueError("原片没有视频轨道。")
    v = container.streams.video[0]
    if v.average_rate is not None and v.average_rate != FPS:
        raise ValueError(f"原片必须是恒定 24 fps，读取到 {v.average_rate} fps。")
    if width is not None and (v.width, v.height) != (width, height):
        raise ValueError(f"原片为 {v.width}×{v.height}，当前工作流要求 {width}×{height}。")
    if total is not None and v.frames and v.frames != total:
        raise ValueError(f"原片为 {v.frames} 帧，时间线要求 {total} 帧。请核对所选原片和分段。")
    return v


def _frames(container, video, width, height):
    # Check presentation order as well as the average. A VFR file can average 24 fps.
    origin = None
    for i, frame in enumerate(container.decode(video)):
        if (frame.width, frame.height) != (width, height):
            raise ValueError(f"原片第 {i + 1} 帧分辨率不匹配。")
        if frame.pts is None or not frame.time_base:
            raise ValueError("原片缺少视频时间戳，无法核对接缝。")
        stamp = frame.pts * frame.time_base
        if origin is None:
            origin = stamp
        # Matroska can round 24 fps timestamps to the nearest millisecond.
        tolerance = min(frame.time_base, Fraction(1, 1000))
        if abs(stamp - origin - Fraction(i, FPS)) > tolerance:
            raise ValueError(f"原片第 {i + 1} 帧偏离 24 fps 时间线，请使用未变速的原始成片。")
        yield i, frame


def probe_video(path: str, width: int, height: int, total: int) -> None:
    if min(width, height, total) <= 0:
        raise ValueError("原片尺寸和总帧数必须为正。")
    with _av().open(str(path), mode="r") as src:
        v = _video(src, width, height, total)
        count = sum(1 for _ in _frames(src, v, width, height))
        if count != total:
            raise ValueError(f"原片实际解码 {count} 帧，时间线要求 {total} 帧。")


def _decode_into(dst, frame):
    np.multiply(frame.to_ndarray(format="rgb24"), np.float32(1 / 255), out=dst)


def read_window(path, start, end):
    if not 0 <= start < end:
        raise ValueError("无效的读取区间。")
    with _av().open(str(path), mode="r") as src:
        v = _video(src)
        if v.frames and end > v.frames:
            raise ValueError("读取区间超出原片。")
        buf = np.empty((end - start, v.height, v.width, 3), dtype=np.float32)
        # Sequential decode also handles GOPs with reordered frames and nonzero initial PTS.
        for i, frame in _frames(src, v, v.width, v.height):
            if i >= start:
                _decode_into(buf[i - start], frame)
            if i + 1 == end:
                return torch.from_numpy(buf)
    raise ValueError("原片缺帧，不能读取指定区间。")


def _samples(frames, rate):
    return round(Fraction(frames * rate, FPS))


def _source_audio(path, total, generated):
    av = _av()
    with av.open(str(path), mode="r") as src:
        if not src.streams.audio:
            rate = int((generated or {}).get("sample_rate") or 44100)
            wave = (generated or {}).get("waveform")
            channels = 1 if wave is not None and wave.shape[-2] == 1 else 2
            return np.zeros((channels, _samples(total, rate)), np.float32), rate
        stream = src.streams.audio[0]
        rate = int(stream.sample_rate or 44100)
        channels = 1 if stream.channels == 1 else 2
        layout = "mono" if channels == 1 else "stereo"
        converter = av.AudioResampler(format="fltp", layout=layout, rate=rate)
        out = np.zeros((channels, _samples(total, rate)), np.float32)
        v = src.streams.video[0]
        zero = (v.start_time or 0) * v.time_base
        cursor = 0

        def write(frame):
            nonlocal cursor
            if frame.pts is not None and frame.time_base:
                cursor = round((frame.pts * frame.time_base - zero) * rate)
            lo, hi = max(0, cursor), min(out.shape[1], cursor + frame.samples)
            if hi > lo:
                out[:, lo:hi] = frame.to_ndarray()[:, lo - cursor:hi - cursor]
            cursor += frame.samples

        for packet in src.decode(stream):
            for frame in converter.resample(packet):
                write(frame)
        for frame in converter.resample(None):
            write(frame)
        return out, rate


def _new_sound(audio, rate, channels):
    wave = audio["waveform"].detach().to(device="cpu", dtype=torch.float32)
    if wave.ndim != 3 or wave.shape[0] != 1 or wave.shape[1] not in (1, 2):
        raise ValueError("返工音频应为单个片段的单声道或立体声 AUDIO。")
    src_rate = int(audio["sample_rate"])
    if src_rate <= 0:
        raise ValueError("返工音频采样率必须为正。")
    data = wave[0].contiguous().numpy()
    if channels == 1 and data.shape[0] == 2:
        data = data.mean(axis=0, keepdims=True)
    elif channels == 2 and data.shape[0] == 1:
        data = np.repeat(data, 2, axis=0)
    if rate == src_rate or not data.shape[1]:
        return data
    av = _av()
    layout = "mono" if channels == 1 else "stereo"
    frame = av.AudioFrame.from_ndarray(data, format="fltp", layout=layout)
    frame.sample_rate = src_rate
    converter = av.AudioResampler(format="fltp", layout=layout, rate=rate)
    blocks = converter.resample(frame) + converter.resample(None)
    return np.concatenate([b.to_ndarray() for b in blocks], axis=1) if blocks else data[:, :0]


def _mix_sound(path, audio, start, lo, hi, total, keep):
    out, rate = _source_audio(path, total, audio)
    if not keep and audio is not None:
        data = _new_sound(audio, rate, out.shape[0])
        a, b = _samples(lo, rate), _samples(hi, rate)
        offset = a - _samples(start, rate)
        target = out[:, a:b]
        length = min(b - a, max(0, data.shape[1] - offset))
        # Only mix inside the replaced interval. Leave all protected audio bit-identical
        # to the decoded master, including any source tail beyond a short generated track.
        if length > 0:
            fade = min(round(rate * 0.020), length // 2)
            gain = np.ones(length, np.float32)
            if fade:
                ramp = np.linspace(0, 1, fade, dtype=np.float32)
                if a > 0:
                    gain[:fade] = ramp
                if a + length < out.shape[1]:
                    gain[-fade:] = ramp[::-1]
            target[:, :length] *= 1 - gain
            target[:, :length] += data[:, offset:offset + length] * gain
    return {"sample_rate": rate, "waveform": torch.from_numpy(out).unsqueeze(0)}


def replace_range(path, images, audio, start, end, left, right, total, keep_audio, blend):
    """Splice one complete regenerated window, retaining both protected guide regions."""
    if not 0 <= start < end <= total or min(left, right, blend) < 0:
        raise ValueError("无效的返工位置、重叠长度或羽化帧数。")
    lo, hi = start + left, end - right
    if lo >= hi:
        raise ValueError("重叠帧覆盖整段，没有可替换的画面。")
    if images.ndim != 4 or images.shape[0] != end - start or images.shape[-1] != 3:
        raise ValueError(f"返工画面必须包含 {end - start} 帧 RGB 图像。")
    _, height, width, _ = images.shape
    edges = int(lo > 0) + int(hi < total)
    fade = min(int(blend), (hi - lo) // max(1, edges))
    with _av().open(str(path), mode="r") as src:
        v = _video(src, width, height, total)
        # One full CPU destination; no stacked frame list, torch.cat or full-size clone.
        out = np.empty((total, height, width, 3), dtype=np.float32)
        count = 0
        for i, frame in _frames(src, v, width, height):
            count = i + 1
            if count > total:
                raise ValueError("原片帧数超过当前时间线。")
            if i < lo or i >= hi:
                _decode_into(out[i], frame)
                continue
            new = images[i - start].detach().to(device="cpu", dtype=torch.float32).numpy()
            distance = min(i - lo if lo else fade, hi - i - 1 if hi < total else fade)
            if distance >= fade:
                np.copyto(out[i], new)
            else:
                weight = np.float32((distance + 1) / (fade + 1))
                _decode_into(out[i], frame)
                out[i] *= 1 - weight
                out[i] += weight * new
        if count != total:
            raise ValueError(f"原片实际解码 {count} 帧，时间线要求 {total} 帧。")
    sound = _mix_sound(path, audio, start, lo, hi, total, keep_audio)
    return torch.from_numpy(out), sound
