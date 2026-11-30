"use strict";

const assert = require("node:assert/strict");
const {match} = require("../js/chronburg-answer-sets.js");

const cases = [
  ["2; -1; -3", "-3;-1;2", "number_set", true],
  ["2;-3", "-3;-1;2", "number_set", false],
  ["2;;-3", "-3;2", "number_set", false],
  ["0,5", "1/2", "number", true],
  ["−1,25", "-5/4", "number", true],
  ["\\frac{3}{7}", "3/7", "number", true],
  ["1/0", "1", "number", false],
  ["", "0", "number", false],
  ["3 1 2", "312", "digits", true],
  ["3;1;2", "312", "digits", true],
  ["2 1 3", "312", "digits", false],
  ["312.0", "312", "digits", false],
  ["\\frac{3\\pi}{2};-π", "-pi;3pi/2", "pi_set", true],
  ["-π;3π/4", "-pi;3pi/2", "pi_set", false],
  ["√12+2;2-\\sqrt{12}", "2-2√3;2+2√3", "radical_set", true],
  ["2+2√3", "2-2√3;2+2√3", "radical_set", false],
  ["{(3;1);(-2;4)}", "(-2;4);(3;1)", "pair_set", true],
  ["(4;-2);(3;1)", "(-2;4);(3;1)", "pair_set", false],
  ["[2;4)∪[4;6]", "[2;6]", "interval", true],
  ["[2;4)∪(4;6]", "[2;6]", "interval", false],
  ["(7;+inf) U [2;3)", "[2;3)∪(7;+∞)", "interval", true],
  ["[2;3]∪(7;+∞)", "[2;3)∪(7;+∞)", "interval", false],
  ["[-∞;3)", "(-∞;3)", "interval", false],
  ["πk", "pi*n", "trig_general", true],
  ["2πn;π+2πn", "πn", "trig_general", true],
  ["2πn", "πn", "trig_general", false],
  ["π/6+2πn;5π/6+2πn", "5π/6+2πk;π/6+2πk", "trig_general", true],
  ["(-1)^nπ/6+πn", "π/6+2πn;5π/6+2πn", "trig_general", true],
  ["x=±π/4+2πk, k∈ℤ", "π/4+2πk;-π/4+2πk", "trig_general", true],
  ["π/6+2πn", "π/6+2πn;5π/6+2πn", "trig_general", false],
  ["πn²", "πn", "trig_general", false],
  ["2sin(x)(cos(x)-1/2)", "sin(x)(2cos(x)-1)", "product", true],
  ["sin(2x)-sin(x)", "sin(x)(2cos(x)-1)", "product", false],
  ["sin(2x)-sin(x)", "sin(x)(2cos(x)-1)", "expression", true],
  ["1-sin(x)^2", "cos(x)^2", "expression", true],
  ["1-sin²x", "cos^2(x)", "expression", true],
  ["0=3t²-12", "t^2-4=0", "equation", true],
  ["(t-2)(t+2)=0", "t^2-4=0", "equation", true],
  ["t^2=4t", "t^2-4=0", "equation", false],
  ["sin(x)/cos(x)", "1", "expression", false],
  ["eval(2)", "2", "expression", false],
];

for (const [input, answer, answer_type, expected] of cases) {
  assert.equal(match(input, {answer, answer_type}), expected, input);
}
console.log("PASS: " + cases.length + " answer checks");
