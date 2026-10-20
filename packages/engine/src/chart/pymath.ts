/**
 * Python float semantics needed to reproduce reference/python bit-for-bit at
 * exact boundaries (V2). `a % b` and `a // b` in Python differ from JS for
 * negative operands, and CPython's float floor division is not Math.floor(a / b).
 */

/** Python `a % b` for floats: the result takes the sign of b. */
export function pyMod(a: number, b: number): number {
  let m = a % b;
  if (m !== 0 && m < 0 !== b < 0) m += b;
  return m === 0 ? 0 : m;
}

/** Python `a // b` for floats (CPython float_floor_div: fmod, then round the quotient). */
export function pyFloorDiv(a: number, b: number): number {
  let mod = a % b;
  let div = (a - mod) / b;
  if (mod !== 0 && b < 0 !== mod < 0) {
    mod += b;
    div -= 1;
  }
  if (div === 0) return 0;
  let floordiv = Math.floor(div);
  if (div - floordiv > 0.5) floordiv += 1;
  return floordiv;
}
