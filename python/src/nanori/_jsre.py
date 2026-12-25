"""The few places where JavaScript and Python read a text or work out a number differently."""

from __future__ import annotations

import struct

# What JavaScript's \s and trim() take as space. Python's own list differs:
# it has U+001C to U+001F and U+0085, and not U+FEFF.
SPACE = "\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"
TRIM = "".join(
    ["\t\n\v\f\r \u00a0\u1680", "".join(map(chr, range(0x2000, 0x200B))), "\u2028\u2029\u202f\u205f\u3000\ufeff"]
)


def trim(text: str) -> str:
    return text.strip(TRIM)


def utf16_key(text: str) -> bytes:
    """Sorts as JavaScript compares strings, by UTF-16 code unit."""
    return text.encode("utf-16-be", "surrogatepass")


def utf16_length(text: str) -> int:
    return len(text) + sum(1 for ch in text if ch > "\uffff")


_LN2_HI, _LN2_LO = 6.93147180369123816490e-01, 1.90821492927058770002e-10
_LP = (
    6.666666666666735130e-01, 3.999999999940941908e-01, 2.857142874366239149e-01, 2.222219843214978396e-01,
    1.818357216161805012e-01, 1.531383769920937332e-01, 1.479819860511658591e-01,
)  # fmt: skip


def log1p(x: int) -> float:
    """Math.log1p of a count, to the last bit: JavaScript uses fdlibm, and math.log1p is the system's own."""
    if x == 0:
        return 0.0
    u = 1.0 + x
    bits: int = struct.unpack("<q", struct.pack("<d", u))[0]
    high, low = bits >> 32, bits & 0xFFFFFFFF
    k = (high >> 20) - 1023
    c = (1.0 - (u - x) if k > 0 else x - (u - 1.0)) / u
    high &= 0x000FFFFF
    if high < 0x6A09E:
        exponent = 0x3FF00000
    else:
        exponent = 0x3FE00000
        k += 1
    u = float(struct.unpack("<d", struct.pack("<q", (high | exponent) << 32 | low))[0])
    if exponent == 0x3FE00000:
        high = (0x00100000 - high) >> 2
    f = u - 1.0
    hfsq = 0.5 * f * f
    if high == 0:
        if f == 0:
            return k * _LN2_HI + (c + k * _LN2_LO)
        r = hfsq * (1.0 - 0.66666666666666666 * f)
        return f - r if k == 0 else k * _LN2_HI - ((r - (k * _LN2_LO + c)) - f)
    s = f / (2.0 + f)
    z = s * s
    lp1, lp2, lp3, lp4, lp5, lp6, lp7 = _LP
    r = z * (lp1 + z * (lp2 + z * (lp3 + z * (lp4 + z * (lp5 + z * (lp6 + z * lp7))))))
    if k == 0:
        return f - (hfsq - s * (hfsq + r))
    return k * _LN2_HI - ((hfsq - (s * (hfsq + r) + (k * _LN2_LO + c))) - f)
