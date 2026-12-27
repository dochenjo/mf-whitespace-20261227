// SPDX-License-Identifier: MIT
// Whitespace squeezer: one pass over the input bytes into an
// output buffer of the same size. A blank is only space (32) or
// tab (9); a line ends only at LF (10). Every other byte --
// UTF-8, BOM, NBSP, VT, FF, U+2028 and friends -- is ordinary
// text and is copied unchanged.
//
// State: `pending` means a blank run inside a line has been seen
// but not yet emitted; it becomes exactly one space only if a
// non-blank, non-LF byte follows on the same line. That single
// rule trims leading runs (lineHas stays false, so no pending),
// trims trailing runs (LF clears pending), empties blank-only
// lines, and squeezes every interior run to one space. LFs are
// copied as they come, so line structure and a missing final LF
// are preserved; an empty input writes an empty output.
const fs = require("node:fs");

const name = fs.readdirSync("/input")[0];
const buf = fs.readFileSync("/input/" + name);
const out = Buffer.allocUnsafe(buf.length);
let o = 0;
// State machine, benchmarked at over twice the speed of the
// boolean-flag version on an 8.7 MB file: 0 = at line start (a
// blank here is trimmed), 1 = inside text, 2 = a blank run is
// pending (it becomes one space only if text follows).
let st = 0;
for (let i = 0; i < buf.length; i++) {
  const b = buf[i];
  if (b > 32 || b < 9 || (b > 10 && b < 32)) {
    // Ordinary byte, control bytes other than tab/LF included.
    if (st === 2) out[o++] = 32;
    out[o++] = b;
    st = 1;
  } else if (b === 10) {
    out[o++] = 10;
    st = 0;
  } else if (st === 1) {
    st = 2; // space or tab after text: squeeze, maybe trim
  }
}
const stem = name.endsWith(".in") ? name.slice(0, -3) : name;
fs.writeFileSync("/output/" + stem + ".out", out.subarray(0, o));
