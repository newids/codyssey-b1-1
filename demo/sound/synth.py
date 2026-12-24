"""배경 음악과 효과음을 합성하는 도구. 외부 음원은 쓰지 않고, 난수 씨앗을 고정해 결과가 항상 같다.

음악은 F장조, 84 BPM이다. 효과음의 음 높이도 같은 5음 음계에서 골라 음악과 부딪히지 않게 한다.
"""

from functools import lru_cache

import numpy as np

RATE = 48000
BEAT = 60 / 84
BAR = BEAT * 4
SCALE = (72, 74, 77, 79, 81, 84, 86, 89, 91, 93, 96)  # F장조 5음 음계
CHORDS = ((41, (57, 60, 64, 65)), (38, (53, 57, 60, 65)), (46, (53, 57, 58, 62)), (36, (55, 58, 60, 64)))
LAYERS = ("pad", "keys", "bass", "brush", "bell")
PICKS = (0, 2, 3, 1, 2, 3, 1, 2)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def times(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def soften(wave, attack=0.004, release=0.02):
    """양 끝을 부드럽게 해서 딱 하는 잡음을 막는다."""
    t = np.arange(len(wave)) / RATE
    return wave * np.minimum(1, t / attack) * np.minimum(1, (t[-1] - t) / release)


def fft_size(length):
    return 2 ** int(np.ceil(np.log2(length)))


def band(noise, low, high):
    """잡음에서 low~high Hz 부근만 남긴다."""
    size = fft_size(len(noise))
    freq = np.fft.rfftfreq(size, 1 / RATE)
    shape = 1 / (1 + (low / np.maximum(freq, 1)) ** 4) / (1 + (freq / high) ** 4)
    return np.fft.irfft(np.fft.rfft(noise, size) * shape, size)[:len(noise)]


def glide(start, end, seconds, bend=1.0):
    """음 높이가 start에서 end로 미끄러지는 사인파"""
    p = np.linspace(0, 1, int(seconds * RATE)) ** bend
    return np.sin(2 * np.pi * np.cumsum(start * (end / start) ** p) / RATE)


@lru_cache(maxsize=None)
def bell(midi, seconds=1.6):
    t, f = times(seconds), hz(midi)
    return soften(np.sin(2 * np.pi * f * t + 0.9 * np.exp(-t * 9) * np.sin(2 * np.pi * f * 3 * t)) * np.exp(-t * 3.4))


@lru_cache(maxsize=None)
def electric_piano(midi, seconds=1.5):
    t, f = times(seconds), hz(midi)
    tine = 0.55 * np.exp(-t * 6) * np.sin(2 * np.pi * f * 2 * t)
    return soften(np.sin(2 * np.pi * f * t + tine) * np.exp(-t * 2.6), 0.006, 0.1)


@lru_cache(maxsize=None)
def pad_note(midi, seconds):
    t = times(seconds)
    wave = sum(np.sin(2 * np.pi * hz(midi) * k * (1 + d) * t + k + 90 * d) / k ** 2 for k in (1, 2, 3, 4) for d in (-0.002, 0.0018))
    return soften(wave, 0.9, 1.1)


def bass_note(midi):
    t, f = times(BAR * 0.45), hz(midi)
    return soften((np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 1.8), 0.01, 0.08)


def mixdown(length, notes):
    """[(시각, 소리, 크기, 좌우 위치 -1~1), ...]를 스테레오 한 줄로 더한다."""
    track = np.zeros((2, length))
    for at, wave, gain, pan in notes:
        start = int(at * RATE)
        wave = wave[:max(0, length - start)]
        angle = (pan + 1) * np.pi / 4
        track[0, start:start + len(wave)] += wave * gain * np.cos(angle)
        track[1, start:start + len(wave)] += wave * gain * np.sin(angle)
    return track


def reverb(track, rng, seconds, wet):
    t = times(seconds)
    size = fft_size(track.shape[1] + len(t))
    result = []
    for channel in track:
        room = band(rng.standard_normal(len(t)), 200, 4500) * np.exp(-t * 6 / seconds)
        room = room / np.sqrt(np.sum(room ** 2))
        tail = np.fft.irfft(np.fft.rfft(channel, size) * np.fft.rfft(room, size), size)[:len(channel)]
        result.append(channel + tail * wet)
    return np.array(result)


# ---------- 배경 음악 ----------

def bar_notes(bar, rng):
    """한 마디에 들어가는 음표를 악기별로 돌려준다."""
    start, (root, tones) = bar * BAR, CHORDS[bar % 4]
    offbeats = [(start + BEAT * (i + 0.5), soften(band(rng.standard_normal(int(0.09 * RATE)), 3500, 9000) * np.exp(-times(0.09) * 45), 0.004, 0.01)) for i in range(4)]
    return {
        "pad": [(start, pad_note(tone, BAR + 1.0), 0.08, (i - 1.5) * 0.4) for i, tone in enumerate(tones)],
        "keys": [(start + i * BEAT / 2, electric_piano(tones[pick] + 12), 0.10 if i % 4 == 0 else 0.065, 0.3 if i % 2 else -0.3) for i, pick in enumerate(PICKS)],
        "bass": [(start, bass_note(root), 0.32, 0), (start + BEAT * 2.5, bass_note(root), 0.2, 0)],
        "brush": [(at, wave, 0.10 if i % 2 else 0.06, 0.2) for i, (at, wave) in enumerate(offbeats)],
        "bell": [(start + BEAT * beat, bell(tones[pick] + 24), 0.07, side) for beat, pick, side in ((0, 3, -0.4), (1.5, 1, 0.4))] if bar % 2 == 0 else [],
    }


def layers(duration, rng):
    """악기별 소리. 울림까지 더한 [2, 길이] 배열이다."""
    length = int(duration * RATE)
    bars = [bar_notes(bar, rng) for bar in range(int(np.ceil(duration / BAR)))]
    dry = {name: mixdown(length, [note for bar in bars for note in bar[name] if note[0] < duration]) for name in LAYERS}
    return {name: reverb(track, rng, 2.2, 0.45) if name in ("pad", "keys", "bell") else track for name, track in dry.items()}


# ---------- 효과음 ----------

def noise_sweep(rng, seconds, low, high, peak):
    p = np.linspace(0, 1, int(seconds * RATE))
    dark, bright = (band(rng.standard_normal(len(p)), *edge) for edge in ((low, high), (high, high * 2.5)))
    shape = np.where(p < peak, (p / peak) ** 2, ((1 - p) / (1 - peak)) ** 1.5)
    return soften((dark * (1 - p * 0.5) + bright * p * 0.5) * shape)


def key_sound(rng):
    t = times(0.035)
    click = band(rng.standard_normal(len(t)), 1500 + 500 * rng.random(), 6000) * np.exp(-t * 170)
    return soften(click * 0.8 + 0.12 * np.sin(2 * np.pi * 210 * t) * np.exp(-t * 110), 0.0008, 0.005) * (0.35 + 0.15 * rng.random())


def thud_sound(rng, n):
    t = times(0.22)
    return soften(glide(160 + 7 * n, 72, 0.22, 0.4) * np.exp(-t * 19) + 0.2 * band(rng.standard_normal(len(t)), 300, 1600) * np.exp(-t * 60)) * 0.7


def make_effect(kind, n, rng):
    """효과음 하나를 만든다. n이 커질수록 음이 높다."""
    note = SCALE[n % len(SCALE)]
    makers = {
        "key": lambda: key_sound(rng),
        "thud": lambda: thud_sound(rng, n),
        "click": lambda: soften(np.sin(2 * np.pi * 1300 * times(0.05)) * np.exp(-times(0.05) * 110), 0.001) * 0.4,
        "ok": lambda: np.concatenate([soften(electric_piano(77, 0.1)), electric_piano(84, 0.7)]) * 0.34,
        "error": lambda: np.concatenate([soften(electric_piano(58, 0.14)), electric_piano(53, 0.5)]) * 0.55,
        "pop": lambda: soften(glide(hz(note) * 0.35, hz(note) * 0.5, 0.11, 0.6) * np.exp(-times(0.11) * 24)) * 0.5,
        "chime": lambda: bell(note) * 0.3,
        "shimmer": lambda: mixdown(int(2.2 * RATE), [(i * 0.07, bell(m), 0.24, -1) for i, m in enumerate(SCALE[:8])])[0],
        "move": lambda: noise_sweep(rng, 0.4, 500, 1800, 0.4) * 0.8,
        "whoosh": lambda: noise_sweep(rng, 0.85, 250, 1500, 0.45) * 1.3,
    }
    return makers[kind]()
