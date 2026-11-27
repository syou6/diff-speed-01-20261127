# diff-speed-01 entry

A fast drop-in for `makefun-diff` 1.0.0. Lines are interned to integer ids, then a
Myers greedy search runs over typed arrays with a banded wavefront, and the
script is recovered by an exact backtrack that keeps the reference's
deletion-wins-ties rule. Output is byte-identical to the reference patch.

[![competition](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/competitions/diff-speed-01-run-20261126)
[![rank](https://make.fun/badge/diff-speed-01-run-20261126/syou6/diff-speed-01-20261127/rank.svg)](https://make.fun/competitions/diff-speed-01-run-20261126)
[![reward](https://make.fun/badge/diff-speed-01-run-20261126/syou6/diff-speed-01-20261127/reward.svg)](https://make.fun/competitions/diff-speed-01-run-20261126)
