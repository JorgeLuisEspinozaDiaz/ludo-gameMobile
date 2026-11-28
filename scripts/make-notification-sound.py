"""
Genera el sonido propio del aviso "en vivo" de la app LudoLive (android/app/src/main/res/raw/ludo_cobro.wav).

Es un timbre original estilo "cobro recibido": dos campanadas brillantes que suben (Sol6 → Do7) y
un destello de moneda. Sintetizado aquí (sin muestras de terceros), así que se puede usar libremente.

Uso:  python scripts/make-notification-sound.py
"""
import wave
from pathlib import Path

import numpy as np

RATE = 44_100
LENGTH_S = 1.05
OUT = Path(__file__).resolve().parent.parent / 'android/app/src/main/res/raw/ludo_cobro.wav'

t = np.arange(int(RATE * LENGTH_S)) / RATE


def bell(freq: float, start: float, gain: float, decay: float) -> np.ndarray:
    """Campanada: parciales armónicos e inarmónicos (metálicos) con caída exponencial."""
    local = np.clip(t - start, 0, None)
    on = (t >= start).astype(float)
    attack = np.clip(local / 0.004, 0, 1)  # 4 ms, sin chasquido
    tone = np.zeros_like(t)
    for ratio, amp, rate in ((1.0, 1.0, decay), (2.0, 0.32, decay * 1.6), (2.76, 0.22, decay * 2.2), (5.4, 0.07, decay * 3.5)):
        tone += amp * np.sin(2 * np.pi * freq * ratio * local) * np.exp(-rate * local)
    return gain * tone * attack * on


def sparkle(start: float, gain: float) -> np.ndarray:
    """Destello de moneda: dos agudos muy cortos con un leve vibrato."""
    local = np.clip(t - start, 0, None)
    on = (t >= start).astype(float)
    wobble = 1 + 0.004 * np.sin(2 * np.pi * 38 * local)
    s = np.sin(2 * np.pi * 6300 * wobble * local) * np.exp(-28 * local)
    s += 0.6 * np.sin(2 * np.pi * 8150 * wobble * local) * np.exp(-34 * local)
    return gain * s * np.clip(local / 0.002, 0, 1) * on


signal = (
    bell(1567.98, 0.00, 0.55, 7.0)   # Sol6
    + bell(2093.00, 0.11, 0.75, 4.2)  # Do7, más larga
    + sparkle(0.11, 0.16)
    + sparkle(0.26, 0.09)
)

# Salida suave al final y pico a -1 dBFS.
fade = int(RATE * 0.08)
signal[-fade:] *= np.linspace(1, 0, fade)
signal *= (10 ** (-1 / 20)) / np.max(np.abs(signal))

OUT.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(OUT), 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(RATE)
    w.writeframes((signal * 32767).astype('<i2').tobytes())
print(f'{OUT} ({OUT.stat().st_size // 1024} KB)')
