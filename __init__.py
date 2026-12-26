"""Starcut H3 studio with private timeline, sampling and Tela integration."""
import copy
import json
import logging
import secrets

from comfy_api.latest import io
from comfy_execution.graph_utils import GraphBuilder
from . import director_media as media
from .starcut_library import resolve_master
from .engine import INTERNAL_NODES, finite, timeline
from .engine import lora_plan

log = logging.getLogger("Starcut")
WEB_DIRECTORY = "./web"
STUDIO_TITLE = "星轨 · H3 导演台"
FPS = 24


def _state(raw, preset=None):
    s = json.loads(raw)
    if preset is not None:
        if preset.get("type") != "MINIMAX_H3_TIMELINE_PRESET":
            raise ValueError("请连接兼容的 H3 时间轴预设，或在项目菜单读取本地预设")
        s.update(width=preset["width"], height=preset["height"], timeline=copy.deepcopy(preset["timeline"]))
    w, h = int(s["width"]), int(s["height"])
    if min(w,h) < 32 or max(w,h) > 16384 or w % 32 or h % 32:
        raise ValueError("画布宽高须为 32 的整数倍。")
    t = s["timeline"]
    video_budget = s.get("videoRefBudget", t.get("videoRefBudget", "canvas"))
    if video_budget not in timeline.VIDEO_REF_BUDGETS:
        raise ValueError("参考视频分辨率请选择跟随画布、0.23、0.50 或 0.75 MP。")
    t["videoRefBudget"] = video_budget
    for clip in t.get("videoClips", []):
        if clip.get("referenceManual") is not True:
            clip.update(referenceWidth=w, referenceHeight=h)
    cfg = t["segmentConfig"]
    seg = cfg["segments"]
    if t.get("fps", FPS) != FPS or cfg.get("mode") != "timeline" or len(seg) != int(cfg["count"]) or not 1 <= len(seg) <= 64:
        raise ValueError("需要 24 fps 时间线，包含 1 到 64 个 GEN。")
    mode = s.get("mode", "all")
    if mode not in ("all", "retake", "shot"):
        raise ValueError("未知的出片方式。")
    i = int(s.get("target", 1)) - 1
    if mode != "all" and not 0 <= i < len(seg):
        raise ValueError("指定的 GEN 不存在。")
    if mode == "all" and any(x.get("locked") for x in seg):
        raise ValueError("存在已锁定的 GEN，请切换至局部返工或先解锁。")
    if mode != "all" and seg[i].get("locked"):
        raise ValueError("该 GEN 已锁定，请先解锁。")
    # Only the current segment must be written for a solo render or retake.
    prefix = str(t.get("globalPrompt","")).strip()
    for j, part in enumerate(seg):
        if mode != "all" and j != i:
            part["prompt"] = "[unselected]"
            continue
        local = str(part.get("prompt", "")).strip()
        part["prompt"] = (prefix + "\n" + local).strip() if s.get("prefix") else local or prefix
        if not part["prompt"]:
            raise ValueError(f"GEN {j+1} 缺少提示词，请填写本段或公共提示词。")
        for kind, limit in (("images", 9), ("audios", 3)):
            ids = part.get(kind, [])
            if len(ids) > limit or len(set(ids)) != len(ids):
                raise ValueError(f"GEN {j+1} 素材超限或重复。")
            if not set(ids).issubset({a["id"] for a in t.get(kind, [])}):
                raise ValueError(f"GEN {j+1} 找不到已分配的素材，请重新选择。")
    if s.get("sound") == "generate":
        for c in t.get("videoClips", []):
            c["hasAudio"] = False
        t["videoAudioEnabled"] = True
        for a in t.get("audios", []):
            if a.get("audioMode") == "locked":
                a["audioMode"] = "reference"
    return s, t, seg, mode, i, w, h


def _boundaries(s, seg, i):
    a, b = seg[i]["startFrame"], seg[i]["endFrame"]
    guard = int(s.get("guard", 5))
    if guard not in (1,5,22,39,56):
        raise ValueError("边界引导可选 1、5、22、39 或 56 帧。")
    left = max(guard, seg[i-1]["endFrame"]-a) if i else 0
    right = max(guard, b-seg[i+1]["startFrame"]) if i+1 < len(seg) else 0
    if left+right >= b-a:
        raise ValueError("当前段短于两侧保护区之和。请降低边界引导长度或检查重叠。")
    path = resolve_master(s.get("master", ""))
    total = int(seg[-1]["endFrame"])
    media.probe_video(path, int(s["width"]), int(s["height"]), total)
    return dict(master=s["master"], start=a, end=b, total=total, left=left, right=right,
                keep=bool(s.get("keepAudio", True)), blend=max(0,min(12,int(s.get("blend",0)))),
                stamp=[path.stat().st_mtime_ns, path.stat().st_size])


def _verified(spec):
    path = resolve_master(spec["master"])
    if [path.stat().st_mtime_ns, path.stat().st_size] != spec["stamp"]:
        raise ValueError("生成期间原片发生变化，请重新选择原片。")
    return path


def _inject(graph, encoder, spec, vae):
    """Use native positioned guides. They do not change Picture or Video ordinals."""
    g = GraphBuilder()
    anchor = g.node("StarcutH3Guide", positive=[encoder,0], latent=[encoder,1],
                    vae=vae, spec=json.dumps(spec, ensure_ascii=False))
    for entry in graph.values():
        for name, value in entry["inputs"].items():
            if isinstance(value, list) and value == [encoder,0]:
                entry["inputs"][name] = anchor.out(0)
    graph.update(g.finalize())


class StarcutH3Studio(io.ComfyNode):
    @classmethod
    def define_schema(cls):
        return io.Schema(node_id="StarcutH3Studio", display_name=STUDIO_TITLE,
            category="Starcut/H3", enable_expand=True,
            hidden=[io.Hidden.prompt, io.Hidden.unique_id],
            description="多段生成、单段试拍、原片双端约束返工。星轨内置独立 Tela 运行库，适配失败时回退到 ComfyUI 采样。",
            inputs=[io.Model.Input("model"), io.Clip.Input("clip"), io.Vae.Input("vae", display_name="视频 VAE"),
                    io.Vae.Input("audio_vae", display_name="音频 VAE"), io.Sampler.Input("sampler"),
                    io.Sigmas.Input("sigmas"),
                    io.Custom("MINIMAX_H3_TIMELINE_PRESET").Input("import_preset", optional=True,display_name="导入预设"),
                    io.String.Input("state", default="{}", multiline=True, dynamic_prompts=False)],
            outputs=[io.Latent.Output(display_name="末段 Latent"), io.Image.Output(display_name="成片画面"),
                     io.Audio.Output(display_name="成片声音"), io.String.Output(display_name="运行报告")])

    @classmethod
    def fingerprint_inputs(cls, state="{}", **kwargs):
        s = json.loads(state)
        if s.get("randomize", True):
            return float("nan")
        if s.get("mode") == "retake" and s.get("master"):
            return str(resolve_master(s["master"]).stat().st_mtime_ns)
        return state

    @classmethod
    def execute(cls, model, clip, vae, audio_vae, sampler, sigmas, state, import_preset=None):
        s, t, seg, mode, i, w, h = _state(state, import_preset)
        budget = s.get("telaVramBudget", "auto")
        if budget not in finite.VRAM_BUDGETS:
            raise ValueError("请选择有效的 Tela 显存预算。")
        reuse = s.get("telaReuse") is True
        model = lora_plan.prepare_model(model, getattr(cls.hidden, "prompt", None),
                                        getattr(cls.hidden, "unique_id", None),
                                        s.get("telaLoraModes", ""))
        # Neither the settings nor the verified LoRA list should leak into a
        # parallel branch of the workflow that shares the incoming model.
        model = model.clone()
        model.set_attachments("starcut_tela_options", {
            # Legacy "false" selected Director 0.5.18. The new runtime serves both paths.
            "native": True,
            "reblock": s.get("telaReblock", True) is True,
        })
        seconds = (seg[0]["endFrame"]-seg[0]["startFrame"])/FPS
        src = timeline._create_timeline_plan(json.dumps(t, ensure_ascii=False), w, h, seconds, None)
        plan = finite._prepare_timeline_segments(src)
        chosen = list(range(len(seg))) if mode == "all" else [i]
        repair = _boundaries(s, seg, i) if mode == "retake" else None
        if mode != "all":
            # Keep absolute reference times. Only the sampled output starts at local zero.
            plan.update(segment_count=1, segment_plans=[plan["segment_plans"][i]],
                        prompts=[plan["prompts"][i]], segment_overlaps=[0],
                        segment_lengths=[plan["segment_lengths"][i]],
                        target_output_frames=plan["segment_lengths"][i])
        seed = int(s.get("queuedSeed", secrets.randbits(52))) if s.get("randomize", True) else int(s.get("seed",0))
        if not 0 <= seed <= 2**53-1:
            raise ValueError("种子须在 0 至 9007199254740991 之间。")
        raw = finite.MiniMaxH3FiniteSegmentSampler.execute(model=model, clip=clip, vae=vae, audio_vae=audio_vae,
            finite_plan=plan, sampler=sampler, sigmas=sigmas, seed=seed,
            continue_audio_latent=bool(s.get("continuity", True)), ref_image_size=s.get("refSize","match"),
            tela_spark=bool(s.get("spark", True)), tela_vram_budget=budget, tela_reuse=reuse)
        graph = raw.expand
        latent, images, sound, _ = raw.result
        by_id = {x["id"]: x["file"] for x in t.get("images", [])}
        for number, pos in enumerate(chosen,1):
            part = seg[pos]
            length = part["endFrame"] - part["startFrame"]
            spec = dict(repair or {}, length=length)
            for key, side in (("head","left"),("tail","right")):
                if part.get(key) and not spec.get(side):
                    if part[key] not in by_id:
                        raise ValueError(f"GEN {pos+1} 缺少关键帧素材")
                    spec[key] = by_id[part[key]]
            if spec.get("left") or spec.get("right") or spec.get("head") or spec.get("tail"):
                enc = [k for k,v in graph.items() if k.endswith(".encode_"+str(number))
                       and v["class_type"] == "StarcutH3TimelineEncoder"]
                if len(enc) != 1:
                    raise RuntimeError("插件的采样图结构已变更，无法安全定位首尾帧。")
                _inject(graph, enc[0], spec, vae)
        g = GraphBuilder()
        note = "整片" if mode=="all" else ("原片返工" if repair else "单段试拍")
        report = f"{note}  ·  GEN {', '.join(str(x+1) for x in chosen)}  ·  {w}×{h}  ·  种子 {seed}"
        if s.get("sound") == "mute":
            sound = g.node("StarcutH3Mute", audio=sound).out(0)
        if repair:
            if repair["keep"] and s.get("sound") == "mute":
                raise ValueError("保留成片声音与静音冲突，请选择其一。")
            mix = g.node("StarcutH3Splice", images=images, audio=sound,
                         spec=json.dumps(repair, ensure_ascii=False))
            images, sound = mix.out(0), mix.out(1)
            report += f'  ·  仅替换 [{repair["start"]+repair["left"]}, {repair["end"]-repair["right"]}) 帧'
        graph.update(g.finalize())
        report += f"  ·  {len(sigmas)-1} 步  ·  采样帧 {plan['segment_lengths']}  ·  重叠 {plan['segment_overlaps']}"
        if t.get("videoClips"):
            label = "按轨道设置" if any(c.get("referenceManual") for c in t["videoClips"]) else "跟随画布"
            if t["videoRefBudget"] != "canvas":
                label = t["videoRefBudget"] + " MP"
            report += f"  ·  参考视频 {label}"
        if budget != "auto" or reuse:
            report += f"  ·  Tela 预算 {budget}"
            if any(v["inputs"].get("tela_group") for v in graph.values()):
                report += "  ·  已请求跨 GEN 复用"
            elif reuse:
                report += "  ·  本次采样不适用跨 GEN 复用"
        log.info("[Starcut] %s",report)
        return io.NodeOutput(latent,images,sound,report,expand=graph,ui={"starcut_report":[report],"starcut_seed":[seed]})


class StarcutH3Guide(io.ComfyNode):
    @classmethod
    def define_schema(cls):
        return io.Schema(node_id="StarcutH3Guide",category="Starcut/Internal",is_dev_only=True,
            inputs=[io.Conditioning.Input("positive"),io.Latent.Input("latent"),io.Vae.Input("vae"),io.String.Input("spec")],
            outputs=[io.Conditioning.Output()])
    @classmethod
    def execute(cls, positive, latent, vae, spec):
        from comfy_extras.nodes_minimax_h3 import MiniMaxH3AddGuide
        info = json.loads(spec)
        path = _verified(info) if info.get("master") else None
        for k,side in (("head","left"),("tail","right")):
            n = info.get(side,0)
            if n:
                start = info["start"] if k=="head" else info["end"]-n
                frames = media.read_window(path,start,start+n)
            elif info.get(k):
                frames = timeline._load_image(timeline._safe_input_path(info[k]))
                n = 1
            else:
                continue
            at = 0 if k=="head" else info["length"]-n
            positive = MiniMaxH3AddGuide.execute(positive,latent,at,vae=vae,image=frames)[0]
        return io.NodeOutput(positive)


class StarcutH3Splice(io.ComfyNode):
    @classmethod
    def define_schema(cls):
        return io.Schema(node_id="StarcutH3Splice",category="Starcut/Internal",is_dev_only=True,
            inputs=[io.Image.Input("images"),io.Audio.Input("audio"),io.String.Input("spec")],
            outputs=[io.Image.Output(),io.Audio.Output()])
    @classmethod
    def execute(cls, images, audio, spec):
        d = json.loads(spec)
        return io.NodeOutput(*media.replace_range(_verified(d),images,audio,d["start"],d["end"],
                            d["left"],d["right"],d["total"],d["keep"],d["blend"]))


class StarcutH3Mute(io.ComfyNode):
    @classmethod
    def define_schema(cls):
        return io.Schema(node_id="StarcutH3Mute",category="Starcut/Internal",is_dev_only=True,
                         inputs=[io.Audio.Input("audio")],outputs=[io.Audio.Output()])
    @classmethod
    def execute(cls,audio):
        return io.NodeOutput(dict(audio,waveform=audio["waveform"].new_zeros(audio["waveform"].shape)))


NODE_CLASS_MAPPINGS = {c.__name__: c for c in (StarcutH3Studio, StarcutH3Guide, StarcutH3Splice, StarcutH3Mute)}
NODE_CLASS_MAPPINGS.update(INTERNAL_NODES)
NODE_DISPLAY_NAME_MAPPINGS = {"StarcutH3Studio":STUDIO_TITLE}
