"use strict";

(function (root) {
  const EPS = 1e-8;
  const close = (a, b) => Math.abs(a - b) < EPS;

  function normalize(raw) {
    const superscripts = "⁰¹²³⁴⁵⁶⁷⁸⁹";
    return String(raw ?? "").toLowerCase()
      .replace(/[−–]/g, "-").replace(/[·×]/g, "*").replace(/÷/g, "/")
      .replace(/\\(?:left|right)/g, "").replace(/\\(?:cdot|times)/g, "*")
      .replace(/\\pi|π|рi/g, "pi").replace(/\\(sqrt|sin|cos)/g, "$1")
      .replace(/√/g, "sqrt")
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, digits => "^" + [...digits].map(digit => superscripts.indexOf(digit)).join(""))
      .replace(/\s+/g, "");
  }

  function formatMath(raw) {
    let text = normalize(raw);
    let previous;
    do {
      previous = text;
      text = text.replace(/\\(?:d|t)?frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))");
    } while (text !== previous);
    return text.replace(/([{}])/g, brace => brace === "{" ? "(" : ")").replace(/,/g, ".");
  }

  // A polynomial term uses one hexadecimal digit for each of x, t, sin x and cos x.
  const X = 1, T = 16, SIN = 256, COS = 4096;
  const value = n => new Map([[0, n]]);
  const variable = key => new Map([[key, 1]]);
  const degree = key => (key & 15) + ((key >> 4) & 15) + ((key >> 8) & 15) + (key >> 12);
  const constant = terms => terms.size === 0 ? 0 : terms.size === 1 ? terms.get(0) : undefined;

  function addTerm(terms, key, coefficient) {
    const sum = (terms.get(key) ?? 0) + coefficient;
    if (!Number.isFinite(sum)) throw new Error("Invalid coefficient");
    if (Math.abs(sum) < EPS / 100) terms.delete(key);
    else terms.set(key, sum);
  }

  function add(left, right, sign = 1) {
    const result = new Map(left);
    for (const [key, coefficient] of right) addTerm(result, key, coefficient * sign);
    return result;
  }

  function scale(terms, factor) {
    const result = new Map();
    for (const [key, coefficient] of terms) addTerm(result, key, coefficient * factor);
    return result;
  }

  function multiply(left, right) {
    const result = new Map();
    for (const [a, first] of left) {
      for (const [b, second] of right) {
        if (degree(a) + degree(b) > 8) throw new Error("Expression degree limit");
        addTerm(result, a + b, first * second);
      }
    }
    return result;
  }

  function power(base, exponent) {
    if (!Number.isInteger(exponent) || Math.abs(exponent) > 8) throw new Error("Invalid exponent");
    if (exponent < 0) {
      const scalar = constant(base);
      if (!scalar) throw new Error("Invalid reciprocal");
      return value(scalar ** exponent);
    }
    let result = value(1);
    for (let i = 0; i < exponent; i++) result = multiply(result, base);
    return result;
  }

  function trig(name, argument) {
    const frequency = argument.get(X) ?? 0;
    const phase = (argument.get(0) ?? 0) / (Math.PI / 2);
    if ([...argument.keys()].some(key => key !== X && key !== 0) ||
        !Number.isInteger(frequency) || Math.abs(frequency) > 4 || !close(phase, Math.round(phase))) {
      throw new Error("Unsupported trigonometric argument");
    }
    let sine = value(0), cosine = value(1);
    const sx = variable(SIN), cx = variable(COS);
    for (let i = 0; i < Math.abs(frequency); i++) {
      [sine, cosine] = [
        add(multiply(sine, cx), multiply(cosine, sx)),
        add(multiply(cosine, cx), multiply(sine, sx), -1)
      ];
    }
    if (frequency < 0) sine = scale(sine, -1);
    const quarter = ((Math.round(phase) % 4) + 4) % 4;
    return name === "sin"
      ? [sine, cosine, scale(sine, -1), scale(cosine, -1)][quarter]
      : [cosine, scale(sine, -1), scale(cosine, -1), sine][quarter];
  }

  function parseExpression(raw) {
    const input = formatMath(raw);
    if (!input || input.length > 320) throw new Error("Invalid expression length");
    const tokenPattern = /\d+(?:\.\d+)?|\.\d+|sqrt|sin|cos|pi|[xt()+*/^-]/y;
    const tokens = [];
    while (tokenPattern.lastIndex < input.length) {
      const token = tokenPattern.exec(input);
      if (!token) throw new Error("Invalid expression token");
      tokens.push(token[0]);
    }
    let pos = 0;
    function take(expected) {
      if (tokens[pos] !== expected) return false;
      pos++;
      return true;
    }
    const node = (terms, factors = 0) => ({terms, factors});

    function atom() {
      const current = tokens[pos++];
      if (current === "(") {
        const result = sum();
        if (!take(")")) throw new Error("Missing closing bracket");
        return result;
      }
      if (current === "x" || current === "t") return node(variable(current === "x" ? X : T));
      if (current === "pi") return node(value(Math.PI));
      if (current === "sqrt" || current === "sin" || current === "cos") {
        let functionExponent = 1;
        if (current !== "sqrt" && take("^")) {
          functionExponent = constant(atom().terms);
        }
        const argument = atom().terms;
        if (current !== "sqrt") return node(power(trig(current, argument), functionExponent));
        const scalar = constant(argument);
        if (scalar === undefined || scalar < 0) throw new Error("Invalid square root");
        return node(value(Math.sqrt(scalar)));
      }
      if (current !== undefined && /^\.?\d/.test(current)) return node(value(Number(current)));
      throw new Error("Expected expression");
    }

    function unary() {
      if (take("+")) return unary();
      if (take("-")) {
        const expr = unary();
        return node(scale(expr.terms, -1), expr.factors);
      }
      const base = atom();
      if (!take("^")) return base;
      const exponent = constant(unary().terms);
      return node(power(base.terms, exponent), exponent > 1 && constant(base.terms) === undefined ? exponent : 0);
    }

    function product() {
      let left = unary();
      while (pos < tokens.length) {
        const divide = take("/");
        if (!divide && !take("*") && !/^(?:\(|x|t|pi|sin|cos|sqrt)$/.test(tokens[pos] ?? "")) break;
        const right = unary();
        if (divide) {
          const scalar = constant(right.terms);
          if (!scalar) throw new Error("Invalid denominator");
          left = node(scale(left.terms, 1 / scalar), left.factors);
        } else {
          const factors = part => constant(part.terms) === undefined ? (part.factors || 1) : 0;
          left = node(multiply(left.terms, right.terms), factors(left) + factors(right));
        }
      }
      return left;
    }

    function sum() {
      let left = product();
      while (tokens[pos] === "+" || tokens[pos] === "-") {
        const sign = tokens[pos++] === "+" ? 1 : -1;
        left = node(add(left.terms, product().terms, sign));
      }
      return left;
    }

    const result = sum();
    if (pos !== tokens.length) throw new Error("Unexpected expression token");
    return result;
  }

  function canonical(terms) {
    const result = new Map();
    const reduce = (key, coefficient) => {
      if (((key >> 8) & 15) < 2) return addTerm(result, key, coefficient);
      reduce(key - 2 * SIN, coefficient);
      reduce(key - 2 * SIN + 2 * COS, -coefficient);
    };
    for (const [key, coefficient] of terms) reduce(key, coefficient);
    return result;
  }

  function expressionsEqual(left, right) {
    return [...add(canonical(left), canonical(right), -1).values()].every(coefficient => close(coefficient, 0));
  }

  function equation(raw) {
    const sides = String(raw).split("=");
    if (sides.length !== 2) throw new Error("Expected two sides");
    const terms = canonical(add(parseExpression(sides[0]).terms, parseExpression(sides[1]).terms, -1));
    const key = Math.max(...terms.keys());
    if (!Number.isFinite(key) || key === 0) throw new Error("Expected an equation");
    return scale(terms, 1 / terms.get(key));
  }

  function scalar(raw) {
    const n = constant(canonical(parseExpression(raw).terms));
    if (!Number.isFinite(n)) throw new Error("Expected a finite number");
    return n;
  }

  function number(raw) {
    const text = normalize(raw).replace(/,/g, ".");
    if (/^\+?-?\\(?:d|t)?frac\{[+-]?\d+(?:\.\d+)?\}\{[+-]?\d+(?:\.\d+)?\}$/.test(text)) return scalar(text);
    if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\/[+-]?(?:\d+(?:\.\d+)?|\.\d+))?$/.test(text)) return NaN;
    const [a, b = "1"] = text.split("/");
    return Number(b) === 0 ? NaN : Number(a) / Number(b);
  }

  function split(raw) {
    const text = String(raw ?? "").trim();
    const body = text.startsWith("{") && text.endsWith("}") ? text.slice(1, -1) : text;
    return body.split(";").map(part => part.trim());
  }

  function equalSet(a, b, equal) {
    return a.length > 0 && b.length > 0 &&
      a.every(value => b.some(other => equal(value, other))) &&
      b.every(value => a.some(other => equal(value, other)));
  }

  function pairs(raw) {
    const text = String(raw).trim().replace(/^\{|\}$/g, "");
    if (!/^\([^()]+\)(?:\s*[;,]\s*\([^()]+\))*$/.test(text)) throw new Error("Expected ordered pairs");
    return [...text.matchAll(/\(([^()]+)\)/g)].map(([, pair]) => {
      const coordinates = pair.includes(";") ? pair.split(";") : pair.split(",");
      if (coordinates.length !== 2) throw new Error("Expected two coordinates");
      return coordinates.map(scalar);
    });
  }

  function endpoint(raw) {
    const value = normalize(raw);
    if (/^[-+]?(?:∞|inf|infty|\\infty)$/.test(value)) return value[0] === "-" ? -Infinity : Infinity;
    return scalar(value);
  }

  function intervals(raw) {
    const text = String(raw).trim();
    if (["∅", "{}"].includes(text)) return [];
    const pieces = text.split(/\s*(?:∪|\\cup|\bcup\b|\s+U\s+|(?<=[)\]])\s*;)\s*/);
    const ranges = pieces.map(piece => {
      const left = piece.at(0), right = piece.at(-1);
      if (!["[", "("].includes(left) || !["]", ")"].includes(right)) throw new Error("Invalid interval");
      const body = piece.slice(1, -1);
      const ends = body.includes(";") ? body.split(";") : body.split(",");
      if (ends.length !== 2) throw new Error("Expected two endpoints");
      const [start, end] = ends.map(endpoint);
      const leftClosed = left === "[", rightClosed = right === "]";
      if (start > end || (!Number.isFinite(start) && leftClosed) || (!Number.isFinite(end) && rightClosed) ||
          start === end && !(leftClosed && rightClosed)) throw new Error("Invalid interval endpoints");
      return {start, end, leftClosed, rightClosed};
    });
    ranges.sort((a, b) => a.start - b.start || Number(b.leftClosed) - Number(a.leftClosed));
    const union = [];
    const equal = (a, b) => a === b || close(a, b);
    for (const range of ranges) {
      const previous = union.at(-1);
      if (!previous || range.start > previous.end && !equal(range.start, previous.end) ||
          equal(range.start, previous.end) && !previous.rightClosed && !range.leftClosed) {
        union.push(range);
      } else if (equal(range.end, previous.end)) {
        previous.rightClosed ||= range.rightClosed;
      } else if (range.end > previous.end) {
        previous.end = range.end;
        previous.rightClosed = range.rightClosed;
      }
    }
    return union;
  }

  function sameIntervals(left, right) {
    const a = intervals(left), b = intervals(right);
    const equal = (x, y) => x === y || close(x, y);
    return a.length === b.length && a.every((range, i) =>
      equal(range.start, b[i].start) && equal(range.end, b[i].end) &&
      range.leftClosed === b[i].leftClosed && range.rightClosed === b[i].rightClosed);
  }

  function parseFamilies(raw) {
    const text = String(raw ?? "")
      .replace(/[,;]\s*[knm]\s*(?:∈|in)\s*(?:Z|ℤ|\\mathbb\{Z\})\s*$/i, "");
    return split(text).flatMap(rawFamily => {
      const family = formatMath(rawFamily).replace(/^x=/, "").replace(/[knm]/g, "x");
      const choices = family.includes("±") ? [family.replace("±", "+"), family.replace("±", "-")] : [family];
      return choices.flatMap(choice => {
        const alternate = /\(-1\)\^\(?x\)?/;
        const parse = candidate => {
          const terms = parseExpression(candidate).terms;
          if ([...terms.keys()].some(key => key !== 0 && key !== X)) throw new Error("Expected a linear family");
          const step = (terms.get(X) ?? 0) / Math.PI;
          if (close(step, 0)) throw new Error("Expected a nonzero period");
          return [(terms.get(0) ?? 0) / Math.PI, step];
        };
        if (!alternate.test(choice)) return [parse(choice)];
        return [0, 1].map(parity => {
          const [offset, step] = parse(choice.replace(alternate, parity ? "(-1)*" : "1*"));
          return [offset + parity * step, 2 * step];
        });
      });
    });
  }

  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const lcm = (a, b) => (a / gcd(a, b)) * b;

  function sameFamilies(a, b) {
    let denominator = 1;
    for (const coefficient of [...a, ...b].flat()) {
      const divisor = Array.from({length: 96}, (_, i) => i + 1)
        .find(d => close(coefficient * d, Math.round(coefficient * d)));
      if (!divisor) return false;
      denominator = lcm(denominator, divisor);
      if (denominator > 10000) return false;
    }
    let period = 1;
    for (const [, step] of [...a, ...b]) {
      period = lcm(period, Math.abs(Math.round(step * denominator)));
      if (period > 100000) return false;
    }
    const residues = families => {
      const result = new Set();
      for (const [offset, step] of families) {
        const size = Math.abs(Math.round(step * denominator));
        const origin = ((Math.round(offset * denominator) % size) + size) % size;
        for (let i = origin; i < period; i += size) result.add(i);
      }
      return result;
    };
    const left = residues(a), right = residues(b);
    return left.size === right.size && [...left].every(value => right.has(value));
  }

  function match(raw, task) {
    const answer = task?.answer;
    if (!String(raw ?? "").trim() || String(raw).length > 640 || answer === undefined) return false;
    try {
      switch (task.answer_type || "number") {
        case "number": return close(number(raw), number(answer));
        case "digits": {
          const digits = String(raw).trim();
          return /^\d(?:\s*[,;]?\s*\d)*$/.test(digits) && digits.replace(/[\s,;]/g, "") === String(answer);
        }
        case "number_set":
        case "pi_set":
        case "radical_set":
          return equalSet(split(raw).map(scalar), split(answer).map(scalar), close);
        case "pair_set":
          return equalSet(pairs(raw), pairs(answer), (a, b) => a.every((value, i) => close(value, b[i])));
        case "interval": return sameIntervals(raw, answer);
        case "trig_general": return sameFamilies(parseFamilies(raw), parseFamilies(answer));
        case "expression":
        case "product": {
          const left = parseExpression(raw), right = parseExpression(answer);
          return (task.answer_type !== "product" || left.factors >= 2) && expressionsEqual(left.terms, right.terms);
        }
        case "equation": return expressionsEqual(equation(raw), equation(answer));
        default: return false;
      }
    } catch {
      return false;
    }
  }

  const api = {match, valid: task => match(task?.answer, task)};
  if (typeof module !== "undefined") module.exports = api;
  else root.ChronburgAnswers = api;
})(typeof window === "undefined" ? globalThis : window);
