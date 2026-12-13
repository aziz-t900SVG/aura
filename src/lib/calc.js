/**
 * Tiny arithmetic evaluator for the dashboard calculator.
 * Supports + - * / % ^ , parentheses, unary minus and a few functions.
 * Written as a shunting-yard parser so no user input is ever passed to eval().
 */

const FUNCTIONS = {
  sqrt: Math.sqrt,
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  ln: Math.log,
  log: Math.log10,
  abs: Math.abs,
};

const PRECEDENCE = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, '^': 3, u: 4 };

function tokenize(input) {
  const tokens = [];
  let i = 0;
  const src = input.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');

  while (i < src.length) {
    const ch = src[i];

    if (/[0-9.]/.test(ch)) {
      let number = '';
      while (i < src.length && /[0-9.]/.test(src[i])) number += src[i++];
      if ((number.match(/\./g) || []).length > 1) throw new Error('Malformed number');
      tokens.push({ type: 'number', value: Number(number) });
      continue;
    }

    if (/[a-z]/i.test(ch)) {
      let name = '';
      while (i < src.length && /[a-z]/i.test(src[i])) name += src[i++];
      if (!FUNCTIONS[name]) throw new Error(`Unknown function: ${name}`);
      tokens.push({ type: 'function', value: name });
      continue;
    }

    if (ch in PRECEDENCE) {
      tokens.push({ type: 'operator', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(' || ch === ')' || ch === ',') {
      tokens.push({ type: ch });
      i += 1;
      continue;
    }

    throw new Error(`Unexpected character: ${ch}`);
  }
  return tokens;
}

export function evaluate(expression) {
  if (!expression || !expression.trim()) return null;
  const tokens = tokenize(expression);
  if (tokens.length === 0) return null;

  const output = [];
  const stack = [];
  let previous = null;

  for (const token of tokens) {
    if (token.type === 'number') {
      output.push(token);
    } else if (token.type === 'function') {
      stack.push(token);
    } else if (token.type === 'operator') {
      const unary = !previous || previous.type === 'operator' || previous.type === '(' || previous.type === ',';
      const op = unary && (token.value === '-' || token.value === '+') ? { type: 'operator', value: 'u', sign: token.value } : token;
      if (op.value === 'u') {
        stack.push(op);
      } else {
        while (stack.length) {
          const top = stack[stack.length - 1];
          if (top.type === 'operator' && PRECEDENCE[top.value] >= PRECEDENCE[op.value] && op.value !== '^') {
            output.push(stack.pop());
          } else break;
        }
        stack.push(op);
      }
    } else if (token.type === '(') {
      stack.push(token);
    } else if (token.type === ')') {
      while (stack.length && stack[stack.length - 1].type !== '(') output.push(stack.pop());
      if (!stack.length) throw new Error('Unbalanced parentheses');
      stack.pop();
      if (stack.length && stack[stack.length - 1].type === 'function') output.push(stack.pop());
    } else if (token.type === ',') {
      while (stack.length && stack[stack.length - 1].type !== '(') output.push(stack.pop());
    }
    previous = token;
  }

  while (stack.length) {
    const top = stack.pop();
    if (top.type === '(') throw new Error('Unbalanced parentheses');
    output.push(top);
  }

  const values = [];
  for (const token of output) {
    if (token.type === 'number') {
      values.push(token.value);
    } else if (token.type === 'operator') {
      if (token.value === 'u') {
        const value = values.pop();
        if (value === undefined) throw new Error('Incomplete expression');
        values.push(token.sign === '-' ? -value : value);
        continue;
      }
      const b = values.pop();
      const a = values.pop();
      if (a === undefined || b === undefined) throw new Error('Incomplete expression');
      switch (token.value) {
        case '+': values.push(a + b); break;
        case '-': values.push(a - b); break;
        case '*': values.push(a * b); break;
        case '/': values.push(a / b); break;
        case '%': values.push(a % b); break;
        case '^': values.push(a ** b); break;
        default: throw new Error('Unsupported operator');
      }
    } else if (token.type === 'function') {
      const value = values.pop();
      if (value === undefined) throw new Error('Incomplete expression');
      values.push(FUNCTIONS[token.value](value));
    }
  }

  if (values.length !== 1 || !Number.isFinite(values[0])) throw new Error('Not a finite result');
  return values[0];
}

export function formatNumber(value) {
  if (value === null || value === undefined) return '0';
  const rounded = Math.abs(value) < 1e-10 ? 0 : value;
  if (Number.isInteger(rounded)) return String(rounded);
  return String(Number(rounded.toPrecision(12)));
}
