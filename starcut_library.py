"""Read-only project browser for the local Starcut H3 node."""

import asyncio
import heapq
import json
import os
from pathlib import Path, PureWindowsPath
import stat
import sys


_VIDEO = {".mp4", ".mov", ".webm", ".mkv"}
_BAD_PATH = "原片路径无效。请在 ComfyUI 的 input 或 output 目录中选择视频。"
_SAMPLERS = ("MiniMaxH3FiniteSegmentSampler", "MiniMaxH3FiniteSegmentVideoSampler")
_MAX_JSON = 8 * 1024 * 1024


def _root(kind):
    import folder_paths
    base = (folder_paths.get_input_directory() if kind == "input"
            else folder_paths.get_output_directory())
    root = Path(base).resolve(strict=True)
    if not root.is_dir():
        raise ValueError(_BAD_PATH)
    return root


def _link(info):
    # Windows directory junctions are reparse points, not necessarily symlinks.
    return (stat.S_ISLNK(info.st_mode) or
            bool(getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT))


def _valid_name(part):
    if (not part or part.endswith((" ", ".")) or any(c in part for c in '\\:<>|"?*')
            or any(ord(c) < 32 for c in part)):
        return False
    reserved = getattr(os.path, "isreserved", None)
    return not (reserved(part) if reserved else PureWindowsPath(part).is_reserved())


def _checked(root, parts):
    path = root
    for i, part in enumerate(parts):
        if not _valid_name(part):
            raise ValueError(_BAD_PATH)
        path = path / part
        info = path.lstat()
        if _link(info):
            raise ValueError(_BAD_PATH)
        if i == len(parts) - 1:
            if not stat.S_ISREG(info.st_mode) or info.st_nlink > 1:
                raise ValueError(_BAD_PATH)
        elif not stat.S_ISDIR(info.st_mode):
            raise ValueError(_BAD_PATH)
    resolved = path.resolve(strict=True)
    if not resolved.is_relative_to(root) or resolved.suffix.lower() not in _VIDEO:
        raise ValueError(_BAD_PATH)
    return resolved


def resolve_master(value: str) -> Path:
    """Resolve an existing video using the two explicitly allowed root names."""
    if not isinstance(value, str):
        raise ValueError(_BAD_PATH)
    kind, _, name = value.partition(":")
    if (kind not in ("input", "output") or not name or name.startswith("/")
            or "\\" in name or ":" in name or "\0" in name or Path(name).suffix.lower() not in _VIDEO):
        raise ValueError(_BAD_PATH)
    try:
        return _checked(_root(kind), name.split("/"))
    except (OSError, RuntimeError, ValueError) as exc:
        raise ValueError(_BAD_PATH) from exc


def _movie_entries(root):
    todo = [root]
    while todo:
        folder = todo.pop()
        try:
            if _link(folder.lstat()) or not folder.resolve(strict=True).is_relative_to(root):
                continue
            with os.scandir(folder) as entries:
                for item in entries:
                    try:
                        directory = item.is_dir(follow_symlinks=False)
                        if not directory and not item.name.lower().endswith(".mp4"):
                            continue
                        info = item.stat(follow_symlinks=False)
                        if _link(info) or not _valid_name(item.name):
                            continue
                        path = folder / item.name
                        if directory:
                            todo.append(path)
                        elif stat.S_ISREG(info.st_mode) and info.st_nlink <= 1:
                            # Win32 directory enumeration reports nlink=0. Recheck
                            # actual link counts only for the shortlisted movies.
                            yield info.st_mtime_ns, path.relative_to(root).as_posix()
                    except OSError:
                        continue
        except (OSError, RuntimeError):
            continue


def _upscalers():
    import folder_paths
    try:
        names = folder_paths.get_filename_list("latent_upscale_models")
    except (KeyError, OSError, AttributeError):
        return []
    from .engine.selflift_runtime.h3_upscaler import checkpoint_is_h3_compatible
    return [name for name in names if checkpoint_is_h3_compatible(name)]


def library_data():
    try:
        root = _root("output")
        latest = heapq.nlargest(60, _movie_entries(root))
    except (OSError, RuntimeError, ValueError):
        latest = []
    movies = []
    for stamp, name in latest:
        try:
            _checked(root, name.split("/"))
        except (OSError, RuntimeError, ValueError):
            continue
        movies.append({"path": "output:" + name, "name": name.rsplit("/", 1)[-1],
                       "mtime": stamp / 1e9})
    return {"movies": movies, "upscalers": _upscalers()}


def _object(value):
    if isinstance(value, str) and len(value) <= _MAX_JSON:
        try:
            value = json.loads(value)
        except (ValueError, RecursionError):
            return {}
    return value if isinstance(value, dict) else {}


def _legacy(timeline, settings, result, title):
    cfg = _object(timeline.get("segmentConfig"))
    segments = cfg.get("segments")
    if not isinstance(segments, list) or not segments:
        if not timeline.get("globalPrompt") or result["frames"] < 5:
            return None
        seg = {"startFrame": 0, "endFrame": result["frames"], "prompt": timeline["globalPrompt"]}
        for key in ("images", "audios"):
            assets = timeline.get(key) or []
            seg[key] = [x.setdefault("id", f"import-{key}-{i}") for i, x in enumerate(assets)
                        if isinstance(x, dict)]
        segments = [seg]
    if not all(isinstance(s, dict) and "startFrame" in s and "endFrame" in s for s in segments):
        return None
    cfg.update(mode="timeline", count=len(segments), segments=segments, activeIndex=0)
    timeline.update(version=10, segmentConfig=cfg)
    timeline.setdefault("fps", 24)
    timeline["selection"] = {"start": 0, "duration": segments[0]["endFrame"] / 24}
    seed = settings.get("seed", 0)
    if type(seed) is not int:
        seed = 0
    return {
        "version": 1, "title": title, "width": result["width"], "height": result["height"],
        "seed": seed, "randomize": False, "target": min(len(segments), 2),
        "keepAudio": True, "blend": 0, "guard": 5,
        "continuity": bool(settings.get("continue_audio_latent", True)),
        "spark": bool(settings.get("tela_spark", False)),
        "refSize": settings.get("ref_image_size", "match"), "timeline": timeline,
    }


def _extract_state(metadata, result, title):
    # Prefer executed prompt values. The UI's saved workflow can predate seed changes.
    prompt = _object(metadata.get("prompt"))
    graph = _object(metadata.get("workflow"))
    old, settings = [], {}
    for key, node in prompt.items():
        if not isinstance(node, dict):
            continue
        inputs = _object(node.get("inputs"))
        kind = node.get("class_type")
        if kind == "StarcutH3Studio":
            state = _object(inputs.get("state"))
            if isinstance(state.get("timeline"), dict):
                return state
        elif kind == "MiniMaxH3TimelinePlanner":
            old.append((str(key), inputs.get("timeline_data")))
        elif kind in _SAMPLERS:
            link = inputs.get("finite_plan")
            if isinstance(link, list) and link:
                settings[str(link[0])] = inputs
    sampler = {}
    for node in graph.get("nodes") or ():
        if not isinstance(node, dict):
            continue
        values = node.get("widgets_values")
        values = values if isinstance(values, list) else []
        named = _object(node.get("widgets_values_named"))
        kind = node.get("type")
        if kind == "StarcutH3Studio":
            state = _object(values[0] if values else named.get("state"))
            if isinstance(state.get("timeline"), dict):
                return state
        elif kind == "MiniMaxH3TimelinePlanner":
            old.append((str(node.get("id")), named.get("timeline_data") or
                        (values[3] if len(values) > 3 else None)))
        elif kind in _SAMPLERS:
            sampler = named or dict(zip(("seed", "control_after_generate", "continue_audio_latent",
                                         "ref_image_size", "tela_spark"), values))
    for key, raw in sorted(old, key=lambda row: row[0] not in settings):
        state = _legacy(_object(raw), settings.get(key, sampler), result, title)
        if state:
            return state
    return None


def read_project(value: str):
    import av
    path = resolve_master(value)
    # Open a local file only. Restrict the demuxer to the intended binary containers.
    fmt = "mov" if path.suffix.lower() in {".mov", ".mp4"} else "matroska"
    with path.open("rb") as f, av.open(f, mode="r", format=fmt) as container:
        if not container.streams.video:
            raise ValueError("原片没有视频轨道。")
        stream = container.streams.video[0]
        fps = float(stream.average_rate or stream.guessed_rate or 0)
        frames = int(stream.frames or 0)
        if not frames:
            # WebM/Matroska often lacks nb_frames. Demux without decoding pixels.
            frames = sum(1 for p in container.demux(stream) if p.size)
        result = {"width": stream.width, "height": stream.height,
                  "frames": frames, "fps": fps, "state": None}
        metadata = {k.lower(): v for k, v in container.metadata.items()}
    try:
        state = _extract_state(metadata, result, path.stem)
        if state:
            state.update(master=value, mode="all")
            json.dumps(state, allow_nan=False)
            result["state"] = state
    except (TypeError, ValueError, OverflowError, RecursionError):
        pass  # Non-project videos and malformed tags still have useful stream information.
    return result


def register_routes():
    """Permit metadata-only imports without booting ComfyUI or starting a server."""
    server = getattr(sys.modules.get("server"), "PromptServer", None)
    routes = getattr(getattr(server, "instance", None), "routes", None)
    if routes is None:
        return False
    if getattr(server.instance, "_starcut_library_registered", False):
        return True
    from aiohttp import web
    limits = asyncio.Semaphore(2)
    headers = {"Cache-Control": "no-store"}

    @routes.get("/starcut/v1/library")
    async def library(request):
        async with limits:
            return web.json_response(await asyncio.to_thread(library_data), headers=headers)

    @routes.get("/starcut/v1/project")
    async def project(request):
        try:
            async with limits:
                data = await asyncio.to_thread(read_project, request.query.get("path", ""))
            return web.json_response(data, headers=headers)
        except (ValueError, OSError, RuntimeError, OverflowError):
            return web.json_response({"error": "无法读取原片。请核对目录、视频格式和文件完整性。"},
                                     status=400, headers=headers)

    server.instance._starcut_library_registered = True
    return True


register_routes()
