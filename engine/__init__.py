"""Starcut's private H3 implementation. See ../NOTICE.md for origins."""
from . import minimax_h3_timeline_director as timeline
from . import minimax_h3_finite_segments as finite
from . import preset_nodes  # Register the two Starcut-local preset endpoints.
from .selflift_runtime import SelfLiftH3Sampler

# ComfyUI executes expanded nodes by ID even if the outer sampler was called
# directly. Every non-core instruction must refer to a Starcut implementation.
INTERNAL_NODES = {
    "StarcutH3TimelineEncoder": timeline.MiniMaxH3TimelineEncoder,
    "StarcutH3TimelineSelfLiftSampler": SelfLiftH3Sampler,
    "StarcutH3InternalSampler": finite.MiniMaxH3InternalSampler,
    "StarcutH3FiniteLatentContinuation": finite.MiniMaxH3FiniteLatentContinuation,
    "StarcutH3FiniteSegmentFinalize": finite.MiniMaxH3FiniteSegmentFinalize,
    "StarcutH3FiniteAudioTrimTail": finite.MiniMaxH3FiniteAudioTrimTail,
    "StarcutH3FiniteOutputTrim": finite.MiniMaxH3FiniteOutputTrim,
    "StarcutH3LockedAudioSlice": finite.MiniMaxH3LockedAudioSlice,
    "StarcutH3SilentAudioSlice": finite.MiniMaxH3SilentAudioSlice,
    "StarcutH3LockAudioLatent": finite.MiniMaxH3LockAudioLatent,
    "StarcutH3LockedAudioMaster": finite.MiniMaxH3LockedAudioMaster,
    "StarcutH3SilentAudioMaster": finite.MiniMaxH3SilentAudioMaster,
}
