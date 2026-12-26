# 星轨 H3 组件来源与许可

**Tela**　Copyright © 2026 ScrapeGraphAI Inc. (d/b/a Sfumato AI)。本版使用 [Tela 0.5.20](tela_runtime/v0.5.20)，附 [Business Source License 1.1](tela_runtime/v0.5.20/LICENSE) 和 [第三方声明](tela_runtime/v0.5.20/THIRD_PARTY_NOTICES.txt)。请保留这些文件。

2026-12-15 的星轨正式版在 Python 侧适配动态遮罩与 SelfLift 阶段交接，保留官方运行库。旧版的 `engine/tela_handoff.patch` 仅作为原始来源记录保留，不能直接应用于 0.5.20。SelfLift 阶段切换修复参考 [TimelineDirector 917cd74](https://github.com/Songssx/ComfyUI-MiniMaxH3-TimelineDirector/commit/917cd746a51ade7afdb4068154b3ad4a6d3bbe9a)。

**分段、媒体和采样后端**　`engine/` 源自石兄松（Songssx）的 [ComfyUI-MiniMaxH3-TimelineDirector](https://github.com/Songssx/ComfyUI-MiniMaxH3-TimelineDirector) 本机 0.8.0 版，附 [GNU GPL v3](engine/LICENSE)、原始源码中的署名和 `engine/tela_handoff.patch`。2026-12-12 的星轨版修改包括私有节点 ID、独立接口、单采与二采加载路径、兼容性检查和日志。该目录包含这些修改的 Python 源码。

**SelfLift 和延续算法**　详见 [SelfLift 来源声明](engine/selflift_runtime/NOTICE.md) 及 [Drift-Control AV 代码说明](engine/drift_control_av.py)。

**界面**　星轨独立实现了时间轴、分段返工和监看界面。分组、首尾帧和选择运行的交互参考了 [AIMixer 导演台](https://github.com/AIMixer/ComfyUI_MiniMaxH3_Director)。

本包包含运行库随附的校准数据和分词器。生成用的模型、用户参考素材和成片均未打包。
