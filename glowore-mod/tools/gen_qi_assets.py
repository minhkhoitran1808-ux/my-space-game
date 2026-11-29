#!/usr/bin/env python3
"""
Sinh ảnh và âm thanh của hệ thống hạt linh khí — port từ app tham chiếu (refs/qi-vfx):

  * Ảnh   : src/three/qiMaterials.ts   createRadialGlowTexture / createStarFlareTexture (canvas 2D)
  * Âm    : src/audio/qiAudioSpec.ts + qiAudio.ts (WebAudio: FM chuông, sub-bass, lọc nhiễu, echo hang động)

Đầu ra (chạy lại để tái tạo, kết quả đã được commit):
  src/client/resources/assets/glowore/textures/particle/qi_*.png        -> atlas particle của game
  src/client/resources/assets/glowore/sounds/qi/*.ogg  + sounds.json     -> SoundEvent glowore:qi.*

Chạy:  python3 tools/gen_qi_assets.py [--preview thư_mục]
Cần:   numpy, Pillow, ffmpeg (libvorbis).
Âm thanh được dựng lại sample-by-sample theo đồ thị WebAudio; hằng số giữ nguyên như bản TS.
"""
import argparse
import json
import math
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "src" / "client" / "resources" / "assets" / "glowore"
SR = 44100

# ====================================================================== ẢNH


def _ss_downsample(a, s):
    """Trung bình khối s×s (khử răng cưa)."""
    h, w = a.shape
    return a.reshape(h // s, s, w // s, s).mean(axis=(1, 3))


def _grid(size, ss):
    n = size * ss
    ax = (np.arange(n) + 0.5) / n * 2.0 - 1.0  # [-1, 1] theo bán kính c
    u, v = np.meshgrid(ax, ax)
    return u, v


def radial_glow(size=128, ss=4):
    """createRadialGlowTexture: gradient tròn trắng, dừng: 0→1.0, .18→.82, .45→.28, .75→.06, 1→0."""
    u, v = _grid(size, ss)
    r = np.hypot(u, v)
    a = np.interp(r, [0.0, 0.18, 0.45, 0.75, 1.0], [1.0, 0.82, 0.28, 0.06, 0.0], right=0.0)
    return _ss_downsample(a, ss)


def star_flare(size=128, ss=4):
    """createStarFlareTexture: tâm tròn mềm (bán kính 0.55c) + 2 tia sao 4 cánh (cong bậc hai, độ dày 0.055·size)."""
    u, v = _grid(size, ss)
    # tâm: dừng 0→1, .3→.55, 1→0 trên bán kính c*0.55
    rc = np.hypot(u, v) / 0.55
    a_center = np.interp(rc, [0.0, 0.3, 1.0], [1.0, 0.55, 0.0], right=0.0)

    L = 0.92
    half_thick = (0.055 * size / 2.0) / (size / 2.0)  # = 0.055 (đơn vị c): điểm giữa của Bézier bậc hai

    def spike(x, y):
        h = half_thick * (1.0 - (x / L) ** 2)
        inside = (np.abs(x) <= L) & (np.abs(y) <= np.maximum(h, 0.0))
        g = np.interp((x + L) / (2 * L), [0.0, 0.35, 0.5, 0.65, 1.0], [0.0, 0.45, 1.0, 0.45, 0.0])
        return np.where(inside, g, 0.0)

    a_h = spike(u, v)  # ngang
    a_v = spike(v, u)  # dọc
    a = 1.0 - (1.0 - a_center) * (1.0 - a_h) * (1.0 - a_v)  # source-over
    return _ss_downsample(a, ss)


def shock_ring(size=128, ss=4):
    """Vòng sốc (RingGeometry 0.14–0.22 → tỉ lệ trong/ngoài ≈ 0.64) có viền mềm."""
    u, v = _grid(size, ss)
    r = np.hypot(u, v)
    outer, inner, feather = 0.96, 0.62, 0.05
    a = np.clip((outer - r) / feather, 0, 1) * np.clip((r - inner) / feather, 0, 1)
    return _ss_downsample(a, ss)


def shard(size=64, ss=4):
    """Mảnh nổ: hình thoi sáng (OctahedronGeometry nhìn từ camera) + quầng mờ."""
    u, v = _grid(size, ss)
    d = np.abs(u) + np.abs(v)
    core = np.clip((0.66 - d) / 0.14, 0, 1)
    glow = 0.35 * np.exp(-(u * u + v * v) * 7.0)
    a = np.clip(np.maximum(core, glow), 0, 1)
    return _ss_downsample(a, ss)


def save_texture(name, alpha):
    """Ghi 2 biến thể.

    * ``qi_x``   — dùng với pha trộn CỘNG SÁNG: độ mờ nằm trong màu RGB (trắng × alpha), alpha = 1 toàn ảnh.
      Lý do: shader particle của game có ``if (color.a < 0.1) discard`` nên gradient alpha bị cắt cứng thành viền;
      màu tối dần về 0 ở rìa thì khi cộng sáng đóng góp 0 → rìa mượt, không viền.
    * ``qi_x_a`` — mã hóa bằng alpha (RGB trắng), cho trường hợp lùi về lớp trong suốt thường.
    """
    h, w = alpha.shape
    a8 = np.clip(np.round(alpha * 255), 0, 255).astype(np.uint8)
    out = RES / "textures" / "particle"
    out.mkdir(parents=True, exist_ok=True)

    add = np.zeros((h, w, 4), dtype=np.uint8)
    add[..., 0] = add[..., 1] = add[..., 2] = a8
    add[..., 3] = 255
    Image.fromarray(add, "RGBA").save(out / f"{name}.png", optimize=True)

    tr = np.zeros((h, w, 4), dtype=np.uint8)
    tr[..., :3] = 255
    tr[..., 3] = a8
    Image.fromarray(tr, "RGBA").save(out / f"{name}_a.png", optimize=True)


def make_textures():
    save_texture("qi_glow", radial_glow())
    save_texture("qi_star", star_flare())
    save_texture("qi_ring", shock_ring())
    save_texture("qi_shard", shard())


# ====================================================================== ÂM THANH
# Thông số: qiAudioSpec.ts (giữ nguyên số).
TIERS = {
    "white":  dict(notes=[587.33, 1174.66], sub=0, pull=(320, 920), fm=2.0, noise=0.06, decay=0.55),
    "green":  dict(notes=[659.25, 987.77], sub=110, pull=(280, 1080), fm=2.5, noise=0.1, decay=0.72),
    "blue":   dict(notes=[783.99, 1174.66, 1567.98], sub=98, pull=(340, 1420), fm=3.1, noise=0.14, decay=0.9),
    "purple": dict(notes=[440.0, 659.25, 880.0, 1318.51], sub=82.41, pull=(240, 1560), fm=3.5, noise=0.18, decay=1.15),  # 'violet' trong bản TS
    "orange": dict(notes=[293.66, 440.0, 587.33, 880.0, 1174.66], sub=65.41, pull=(180, 1780), fm=1.414, noise=0.34, decay=1.45),
}
REF_VOLUME = 0.72  # QiAudioEngine.volume mặc định
# Âm "kéo" của bản gốc rất nhỏ (đỉnh ≈ 1/10 âm "nổ") vì chỉ là tiếng gió rít + hài chỉ qua echo — nghe ổn ở app web nhưng gần như
# không nghe thấy trong Minecraft (âm vanilla to hơn nhiều). Bù cố định ×3 (KHÔNG có trong bản TS).
PULL_MAKEUP = 3.0


def auto(events, n):
    """Mô phỏng AudioParam: ('set'|'lin'|'exp', thời_gian_giây, giá_trị). Trước sự kiện đầu = giá trị đầu; sau sự kiện cuối giữ nguyên."""
    t = np.arange(n) / SR
    out = np.full(n, events[0][2], dtype=np.float64)
    for i in range(len(events) - 1):
        k0, t0, v0 = events[i]
        k1, t1, v1 = events[i + 1]
        m = (t >= t0) & (t < t1)
        if k1 == "set":
            out[m] = v0
        elif k1 == "lin":
            out[m] = v0 + (v1 - v0) * (t[m] - t0) / (t1 - t0)
        elif k1 == "exp":
            out[m] = v0 * (v1 / v0) ** ((t[m] - t0) / (t1 - t0))
    last = events[-1]
    out[t >= last[1]] = last[2]
    return out


def osc_sine(freq):
    """Dao động sin có tần số biến thiên (tích phân pha)."""
    return np.sin(2 * math.pi * np.cumsum(freq) / SR)


def make_noise(seed=20261129):
    """Bộ đệm nhiễu 2 giây của QiAudioEngine: lastOut=(lastOut+0.04·trắng)/1.04, ×2.8."""
    rng = np.random.default_rng(seed)
    white = rng.random(SR * 2) * 2 - 1
    out = np.empty_like(white)
    last = 0.0
    for i, w in enumerate(white):
        last = (last + 0.04 * w) / 1.04
        out[i] = last * 2.8
    return out


def biquad_coeffs(kind, f, q):
    """Hệ số theo công thức của chuẩn WebAudio (lowpass/highpass: Q tính bằng dB; bandpass: Q tuyến tính)."""
    w0 = 2 * math.pi * f / SR
    c, s = math.cos(w0), math.sin(w0)
    if kind == "bandpass":
        alpha = s / (2 * q)
        b = (alpha, 0.0, -alpha)
    else:
        alpha = s / (2 * 10 ** (q / 20.0))
        if kind == "lowpass":
            b = ((1 - c) / 2, 1 - c, (1 - c) / 2)
        else:  # highpass
            b = ((1 + c) / 2, -(1 + c), (1 + c) / 2)
    a0, a1, a2 = 1 + alpha, -2 * c, 1 - alpha
    return b[0] / a0, b[1] / a0, b[2] / a0, a1 / a0, a2 / a0


class Biquad:
    def __init__(self):
        self.x1 = self.x2 = self.y1 = self.y2 = 0.0

    def run(self, x, kind, freq, q, block=64):
        """freq: số hoặc mảng theo mẫu; hệ số cập nhật mỗi `block` mẫu."""
        y = np.empty_like(x)
        n = len(x)
        for s0 in range(0, n, block):
            f = float(freq[s0]) if hasattr(freq, "__len__") else float(freq)
            b0, b1, b2, a1, a2 = biquad_coeffs(kind, f, q)
            x1, x2, y1, y2 = self.x1, self.x2, self.y1, self.y2
            for i in range(s0, min(n, s0 + block)):
                xi = x[i]
                yi = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
                x2, x1 = x1, xi
                y2, y1 = y1, yi
                y[i] = yi
            self.x1, self.x2, self.y1, self.y2 = x1, x2, y1, y2
        return y


class Voice:
    """Một âm: tín hiệu khô (→ master) và tín hiệu gửi vào bus echo."""

    def __init__(self, seconds):
        self.n = int(seconds * SR)
        self.dry = np.zeros(self.n)
        self.send = np.zeros(self.n)

    def add(self, sig, start=0.0, to_master=True, to_delay=True):
        i = int(round(start * SR))
        m = min(len(sig), self.n - i)
        if m <= 0:
            return
        if to_master:
            self.dry[i:i + m] += sig[:m]
        if to_delay:
            self.send[i:i + m] += sig[:m]


def echo_bus(send):
    """Echo hang động: delayIn 0.34 → delay 0.21s ↔ (lowpass 2100Hz → feedback 0.28); đầu ra = sau lowpass."""
    D = int(round(0.21 * SR))
    n = len(send)
    src = send * 0.34
    d_in = np.zeros(n)
    filt = np.zeros(n)
    lp = Biquad()
    for k in range(0, n, D):
        end = min(n, k + D)
        d_out = d_in[k - D:end - D] if k >= D else np.zeros(end - k)
        if k >= D and len(d_out) < end - k:
            d_out = np.pad(d_out, (0, end - k - len(d_out)))
        f = lp.run(np.asarray(d_out, dtype=np.float64), "lowpass", 2100.0, 1.0)
        filt[k:end] = f
        d_in[k:end] = src[k:end] + 0.28 * f
    return filt


def finish(voice, tail_seconds=1.6):
    """Cộng echo, nhân master, cắt đuôi im lặng, fade ra 10ms."""
    pad = int(tail_seconds * SR)
    dry = np.concatenate([voice.dry, np.zeros(pad)])
    send = np.concatenate([voice.send, np.zeros(pad)])
    out = (dry + echo_bus(send)) * REF_VOLUME
    keep = np.nonzero(np.abs(out) > 2e-4)[0]
    out = out[: keep[-1] + 1] if len(keep) else out[:1]
    fade = min(len(out), int(0.01 * SR))
    out[-fade:] *= np.linspace(1, 0, fade)
    return out


def pull_sound(spec, noise):
    """playPullSound: nhiễu qua bandpass quét (Q 4.2) + hài sin đi lên chỉ qua echo."""
    dur = 0.42
    v = Voice(dur + 0.05)
    n = v.n
    sweep = auto([("set", 0, spec["pull"][0]), ("exp", dur, spec["pull"][1])], n)
    filtered = Biquad().run(noise[:n].copy(), "bandpass", sweep, 4.2)
    g = auto([("set", 0, 0.001), ("lin", 0.12, 0.14), ("exp", dur, 0.001)], n)
    v.add(filtered * g)
    start_note = spec["notes"][0] * 0.5
    f = auto([("set", 0, start_note), ("exp", dur, spec["notes"][0])], n)
    og = auto([("set", 0, 0.001), ("lin", 0.18, 0.06), ("exp", dur, 0.001)], n)
    v.add(osc_sine(f) * og, to_master=False)  # chỉ gửi vào delayInput
    return finish(v)


def burst_sound(name, spec, noise):
    """playBurstSound: sub-bass + cụm chuông FM + tia lửa (nhiễu highpass)."""
    notes = spec["notes"]
    v = Voice(spec["decay"] + len(notes) * 0.022 + 0.6)
    if spec["sub"] > 0:
        n = int(0.5 * SR)
        f = auto([("set", 0, spec["sub"] * 1.6), ("exp", 0.18, spec["sub"])], n)
        peak = 0.28 if name == "orange" else 0.16
        g = auto([("set", 0, 0.001), ("lin", 0.015, peak), ("exp", 0.45, 0.001)], n)
        v.add(osc_sine(f) * g, to_delay=False)  # subGain → master
    for idx, freq in enumerate(notes):
        onset = idx * 0.022
        note_dur = spec["decay"] * (1 - idx * 0.1)
        n = int((note_dur + 0.05) * SR)
        t = np.arange(n) / SR
        mod = np.sin(2 * math.pi * freq * spec["fm"] * t)
        mod_gain = auto([("set", 0, freq * 0.42), ("exp", note_dur * 0.65, 1.0)], n)
        carrier = np.sin(2 * math.pi * np.cumsum(freq + mod * mod_gain) / SR)
        peak = (0.12 if name == "orange" else 0.14) / math.sqrt(len(notes))
        env = auto([("set", 0, 0.001), ("lin", 0.012, peak), ("exp", note_dur, 0.0008)], n)
        v.add(carrier * env, start=onset)
    n = int(0.4 * SR)
    hp = Biquad().run(noise[:n].copy(), "highpass", 1400.0 if name == "orange" else 2800.0, 1.0)
    sg = auto([("set", 0, 0.001), ("lin", 0.02, spec["noise"] * 0.45), ("exp", 0.36, 0.001)], n)
    v.add(hp * sg)
    return finish(v)


def shift_sound(freqs):
    """playPoseShiftSound: hai nốt sin nối nhau cách 0.07s."""
    v = Voice(0.07 * len(freqs) + 0.5)
    for idx, f in enumerate(freqs):
        n = int(0.42 * SR)
        env = auto([("set", 0, 0.001), ("lin", 0.02, 0.065), ("exp", 0.38, 0.001)], n)
        v.add(np.sin(2 * math.pi * f * np.arange(n) / SR) * env, start=idx * 0.07)
    return finish(v)


def encode_ogg(samples, path):
    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes()
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
         "-c:a", "libvorbis", "-q:a", "5", str(path)],
        input=pcm, check=True)


def make_sounds(preview_dir=None):
    noise = make_noise()
    sounds = {}
    for name, spec in TIERS.items():
        sounds[f"pull_{name}"] = pull_sound(spec, noise)
        sounds[f"burst_{name}"] = burst_sound(name, spec, noise)
    for key in list(sounds):
        if key.startswith("pull_"):
            sounds[key] = sounds[key] * PULL_MAKEUP
    sounds["shift_start"] = shift_sound([440.0, 329.63])  # tư thế 'meditating' → bắt đầu tu luyện
    sounds["shift_stop"] = shift_sound([329.63, 587.33])  # tư thế 'standing'   → dừng tu luyện

    peak = max(float(np.max(np.abs(s))) for s in sounds.values())
    scale = 0.9 / peak  # cùng một hệ số cho mọi âm → giữ nguyên độ to tương đối của bản gốc
    print(f"Đỉnh lớn nhất trước chuẩn hóa: {peak:.3f} → hệ số {scale:.2f}")

    events = {}
    for key, s in sounds.items():
        s = s * scale
        encode_ogg(s, RES / "sounds" / "qi" / f"{key}.ogg")
        event = "qi." + key.replace("_", ".", 1)  # qi.pull.white, qi.burst.orange, qi.shift.start
        events[event] = {"sounds": [{"name": f"glowore:qi/{key}", "stream": False}]}
        print(f"  {key:14s} {len(s) / SR:5.2f}s  đỉnh {np.max(np.abs(s)):.2f}")
    (RES / "sounds.json").write_text(json.dumps(events, indent=2) + "\n", encoding="utf-8")

    if preview_dir:
        pd = Path(preview_dir)
        pd.mkdir(parents=True, exist_ok=True)
        gap = np.zeros(int(0.35 * SR))
        order = []
        for name in TIERS:
            order += [f"pull_{name}", f"burst_{name}"]
        order += ["shift_start", "shift_stop"]
        seq = np.concatenate([np.concatenate([sounds[k] * scale, gap]) for k in order])
        pcm = (np.clip(seq, -1, 1) * 32767).astype("<i2").tobytes()
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-c:a", "libvorbis", "-q:a", "5", str(pd / "qi_sounds_preview.ogg")], input=pcm, check=True)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-c:a", "libmp3lame", "-q:a", "3", str(pd / "qi_sounds_preview.mp3")], input=pcm, check=True)
        (pd / "qi_sounds_order.txt").write_text(
            "\n".join(f"{i * 0 + 1}. {k}" for i, k in enumerate(order)) + "\n", encoding="utf-8")
        np.save(pd / "sounds.npy", {k: v * scale for k, v in sounds.items()}, allow_pickle=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", help="thư mục ghi file nghe thử (không commit)")
    ap.add_argument("--textures-only", action="store_true")
    ap.add_argument("--sounds-only", action="store_true")
    args = ap.parse_args()
    if not args.sounds_only:
        make_textures()
        print("Đã ghi 8 texture (4 cộng sáng + 4 biến thể alpha).")
    if not args.textures_only:
        make_sounds(args.preview)
    return 0


if __name__ == "__main__":
    sys.exit(main())
