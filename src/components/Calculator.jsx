import { useState } from 'react';
import { evaluate, formatNumber } from '../lib/calc.js';

const KEYS = [
  ['C', 'fn'], ['⌫', 'fn'], ['%', 'op'], ['÷', 'op'],
  ['7', ''], ['8', ''], ['9', ''], ['×', 'op'],
  ['4', ''], ['5', ''], ['6', ''], ['−', 'op'],
  ['1', ''], ['2', ''], ['3', ''], ['+', 'op'],
  ['0', ''], ['.', ''], ['(', 'op'], [')', 'op'],
];

export default function Calculator() {
  const [expression, setExpression] = useState('');
  const [value, setValue] = useState('0');
  const [error, setError] = useState(null);

  const compute = (input) => {
    try {
      const result = evaluate(input);
      setError(null);
      setValue(result === null ? '0' : formatNumber(result));
    } catch {
      setError('Invalid expression');
      setValue('—');
    }
  };

  const press = (key) => {
    if (key === 'C') {
      setExpression('');
      setValue('0');
      setError(null);
      return;
    }
    if (key === '⌫') {
      setExpression((current) => current.slice(0, -1));
      return;
    }
    if (key === '=') {
      compute(expression);
      return;
    }
    setExpression((current) => `${current}${key}`);
  };

  const handleKeyDown = (event) => {
    const map = { '*': '×', '/': '÷', '-': '−' };
    if (/^[0-9.()+%^]$/.test(event.key)) {
      event.preventDefault();
      setExpression((current) => current + event.key);
    } else if (map[event.key]) {
      event.preventDefault();
      setExpression((current) => current + map[event.key]);
    } else if (event.key === 'Enter' || event.key === '=') {
      event.preventDefault();
      compute(expression);
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      setExpression((current) => current.slice(0, -1));
    } else if (event.key === 'Escape') {
      setExpression('');
      setValue('0');
      setError(null);
    }
  };

  return (
    <div className="calc" onKeyDown={handleKeyDown} tabIndex={0} role="group" aria-label="Calculator">
      <div className="calc__display">
        <div className="calc__expr">{expression || '0'}</div>
        <div className="calc__value">{error || value}</div>
      </div>
      <div className="calc__keys">
        {KEYS.map(([key, kind]) => (
          <button
            key={key}
            type="button"
            className={`calc__key ${kind ? `calc__key--${kind}` : ''}`}
            onClick={() => press(key)}
          >
            {key}
          </button>
        ))}
        <button type="button" className="calc__key calc__key--eq" style={{ gridColumn: 'span 4' }} onClick={() => press('=')}>
          =
        </button>
      </div>
    </div>
  );
}
