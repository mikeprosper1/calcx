/* ─────────────────────────────────────────
   CALCX — script.js
   ───────────────────────────────────────── */

(function () {
  'use strict';

  // ─── STATE ───────────────────────────────────────────────
  let displayVal   = '0';
  let expression   = '';
  let shouldReset  = false;
  let openBrackets = 0;
  let isDeg        = true;
  let history      = JSON.parse(localStorage.getItem('calcx-history') || '[]');

  // ─── DOM REFERENCES ──────────────────────────────────────
  const displayEl    = document.getElementById('display');
  const exprEl       = document.getElementById('expr');
  const histList     = document.getElementById('historyList');
  const histEmpty    = document.getElementById('historyEmpty');
  const themeBtn     = document.getElementById('themeBtn');
  const themeIcon    = document.getElementById('themeIcon');
  const degRadEl     = document.getElementById('degRad');
  const toastEl      = document.getElementById('toast');
  const clearHistBtn = document.getElementById('clearHistoryBtn');

  // ─── UTILITY: TOAST ──────────────────────────────────────
  function showToast(msg, duration = 2000) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), duration);
  }

  // ─── UTILITY: DISPLAY ────────────────────────────────────
  function setDisplay(val, err = false) {
    displayEl.textContent = val;
    displayEl.classList.toggle('error', err);
    displayEl.classList.remove('animate');
    void displayEl.offsetWidth; // reflow to restart animation
    displayEl.classList.add('animate');
  }

  function setExpr(val) {
    exprEl.textContent = val;
  }

  // ─── UTILITY: FORMAT NUMBER ──────────────────────────────
  function formatNumber(n) {
    if (!isFinite(n)) return n > 0 ? '∞' : '-∞';
    if (isNaN(n)) return 'Error';

    // Trim floating point noise
    let s = parseFloat(n.toPrecision(12)).toString();

    // Use scientific notation for very large or very small numbers
    if (Math.abs(n) > 1e15 || (Math.abs(n) < 1e-9 && n !== 0)) {
      s = n.toExponential(6);
    }
    return s;
  }

  // ─── UTILITY: DEGREES → RADIANS ──────────────────────────
  function toRad(angle) {
    return isDeg ? angle * Math.PI / 180 : angle;
  }

  // ─── UTILITY: ESCAPE HTML ────────────────────────────────
  function escHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // ─── SAFE EVALUATE ───────────────────────────────────────
  function safeEval(expr) {
    // Replace display symbols with valid JS operators
    let e = expr
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, '(' + Math.PI + ')')
      .replace(/e(?!\d)/g, '(' + Math.E + ')');

    // Only allow safe characters (numbers, operators, brackets, decimal, %)
    if (!/^[0-9+\-*/.()%\s]+$/.test(e)) {
      throw new Error('Invalid expression');
    }

    const result = Function('"use strict"; return (' + e + ')')();

    if (result === Infinity || result === -Infinity) {
      throw new Error('Division by zero');
    }
    if (isNaN(result)) {
      throw new Error('Invalid expression');
    }
    return result;
  }

  // ─── HISTORY: SAVE ───────────────────────────────────────
  function saveHistory(expr, result) {
    history.unshift({ expr, result, time: Date.now() });
    if (history.length > 50) history.pop(); // cap at 50 entries
    localStorage.setItem('calcx-history', JSON.stringify(history));
    renderHistory();
  }

  // ─── HISTORY: RENDER ─────────────────────────────────────
  function renderHistory() {
    histEmpty.style.display = history.length ? 'none' : 'flex';

    // Remove old items
    Array.from(histList.querySelectorAll('.history-item')).forEach(el => el.remove());

    history.forEach((item) => {
      const div = document.createElement('div');
      div.className = 'history-item';
      div.innerHTML = `
        <div class="history-expr">${escHtml(item.expr)}</div>
        <div class="history-result">${escHtml(item.result)}</div>
      `;
      // Click to restore this result to the display
      div.addEventListener('click', () => {
        displayVal = item.result;
        setDisplay(item.result);
        setExpr(item.expr + ' =');
        shouldReset = true;
        expression  = item.result;
      });
      histList.appendChild(div);
    });
  }

  // ─── HISTORY: CLEAR ──────────────────────────────────────
  clearHistBtn.addEventListener('click', () => {
    history = [];
    localStorage.removeItem('calcx-history');
    renderHistory();
    showToast('History cleared');
  });

  // ─── DEG / RAD TOGGLE ────────────────────────────────────
  degRadEl.addEventListener('click', () => {
    isDeg = !isDeg;
    degRadEl.textContent = isDeg ? 'DEG' : 'RAD';
    showToast(isDeg ? 'Degrees mode' : 'Radians mode');
  });

  // ─── THEME TOGGLE ────────────────────────────────────────
  const savedTheme = localStorage.getItem('calcx-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);

  themeBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next    = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('calcx-theme', next);
    updateThemeIcon(next);
  });

  function updateThemeIcon(theme) {
    if (theme === 'light') {
      themeIcon.innerHTML = `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="currentColor" stroke="none"/>`;
    } else {
      themeIcon.innerHTML = `
        <circle cx="12" cy="12" r="5"/>
        <line x1="12" y1="1"    x2="12" y2="3"/>
        <line x1="12" y1="21"   x2="12" y2="23"/>
        <line x1="4.22" y1="4.22"   x2="5.64" y2="5.64"/>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
        <line x1="1"  y1="12" x2="3"  y2="12"/>
        <line x1="21" y1="12" x2="23" y2="12"/>
        <line x1="4.22"  y1="19.78" x2="5.64"  y2="18.36"/>
        <line x1="18.36" y1="5.64"  x2="19.78" y2="4.22"/>
      `;
    }
  }

  // ─── CORE ACTION HANDLER ─────────────────────────────────
  function handleAction(action) {
    const digits = ['0','1','2','3','4','5','6','7','8','9'];
    const ops    = ['add','subtract','multiply','divide'];

    // ── Digit input ──────────────────────────────────────
    if (digits.includes(action)) {
      if (shouldReset) {
        displayVal  = action;
        expression  = action;
        shouldReset = false;
      } else {
        if (displayVal === '0' && action !== '.') {
          displayVal = action;
          expression = expression === '0' ? action : (expression + action);
        } else {
          if (displayVal.replace('-','').replace('.','').length >= 15) return;
          displayVal += action;
          expression += action;
        }
      }
      setDisplay(displayVal);
      setExpr(expression);
      return;
    }

    // ── Decimal point ────────────────────────────────────
    if (action === 'decimal') {
      if (shouldReset) {
        displayVal  = '0.';
        expression  = '0.';
        shouldReset = false;
      } else if (!displayVal.includes('.')) {
        displayVal += '.';
        expression += '.';
      }
      setDisplay(displayVal);
      setExpr(expression);
      return;
    }

    // ── Backspace ────────────────────────────────────────
    if (action === 'backspace') {
      if (shouldReset || expression.length === 0) return;
      const lastChar = expression.slice(-1);
      if (lastChar === '(') openBrackets = Math.max(0, openBrackets - 1);
      if (lastChar === ')') openBrackets++;
      expression = expression.slice(0, -1) || '0';
      const tokens = expression.match(/\d+\.?\d*$/) || ['0'];
      displayVal   = tokens[0];
      setDisplay(expression || '0');
      setExpr(expression);
      return;
    }

    // ── Clear (AC) ───────────────────────────────────────
    if (action === 'clear') {
      displayVal   = '0';
      expression   = '';
      shouldReset  = false;
      openBrackets = 0;
      setDisplay('0');
      setExpr('');
      return;
    }

    // ── Arithmetic operators ─────────────────────────────
    const opMap = { add: '+', subtract: '−', multiply: '×', divide: '÷' };
    if (ops.includes(action)) {
      shouldReset = false;
      expression  = expression.replace(/[+\-×÷−]$/, ''); // replace trailing op
      expression += opMap[action];
      setExpr(expression);
      displayVal = '0';
      return;
    }

    // ── Percentage ───────────────────────────────────────
    // Smart context-aware percentage (like a real calculator):
    //   Standalone:  9%        → 0.09
    //   After + / −: 50 + 10%  → 50 + 5   (10% OF the left operand)
    //   After × / ÷: 200 × 10% → 200 × 0.1 (simple divide by 100)
    if (action === 'percent') {
      if (!expression || shouldReset) return;

      // Match: [left side][operator][right number]
      // Operator can be +, −, ×, ÷ (display symbols)
      const match = expression.match(/^(.*?)([+\-×÷−])(\d+\.?\d*)$/);

      if (match) {
        const leftExpr  = match[1];               // everything before last operator
        const op        = match[2];               // the operator
        const rightVal  = parseFloat(match[3]);   // the number being %'d

        // Evaluate the left side to get its numeric value
        let leftVal;
        try {
          leftVal = safeEval(leftExpr.replace(/\^/g, '**'));
        } catch (e) {
          leftVal = parseFloat(leftExpr) || 0;
        }

        let percentVal;
        if (op === '+' || op === '−' || op === '-') {
          // 50 + 10%  → add 10% OF 50 = 5   → result: 55
          // 50 − 10%  → sub 10% OF 50 = 5   → result: 45
          percentVal = leftVal * (rightVal / 100);
        } else {
          // 200 × 10% → 200 × 0.10 = 20
          // 200 ÷ 10% → 200 ÷ 0.10 = 2000
          percentVal = rightVal / 100;
        }

        const formattedPct = formatNumber(percentVal);
        expression = leftExpr + op + formattedPct;
        displayVal = formattedPct;

      } else {
        // Standalone: 9% → 0.09
        const val = parseFloat(expression);
        if (isNaN(val)) return;
        const result      = val / 100;
        const formatted   = formatNumber(result);
        expression        = formatted;
        displayVal        = formatted;
        shouldReset       = true;
      }

      setDisplay(displayVal);
      setExpr(expression);
      return;
    }

    // ── Brackets ─────────────────────────────────────────
    if (action === 'bracket') {
      shouldReset = false;
      const last       = expression.slice(-1);
      const openCount  = (expression.match(/\(/g) || []).length;
      const closeCount = (expression.match(/\)/g) || []).length;
      if (openCount <= closeCount || last === '' || last === '(' || ['+','−','×','÷'].includes(last)) {
        expression += '(';
      } else {
        expression += ')';
      }
      setExpr(expression);
      return;
    }

    // ── Pi constant ──────────────────────────────────────
    if (action === 'pi') {
      if (shouldReset) { expression = 'π'; shouldReset = false; }
      else expression += 'π';
      displayVal = formatNumber(Math.PI);
      setDisplay(displayVal);
      setExpr(expression);
      return;
    }

    // ── Euler's number ───────────────────────────────────
    if (action === 'e') {
      if (shouldReset) { expression = 'e'; shouldReset = false; }
      else expression += 'e';
      displayVal = formatNumber(Math.E);
      setDisplay(displayVal);
      setExpr(expression);
      return;
    }

    // ── Power (xʸ) ───────────────────────────────────────
    if (action === 'pow') {
      shouldReset = false;
      expression += '^';
      setExpr(expression);
      return;
    }

    // ── Unary scientific functions ────────────────────────
    const unaryFns = { sin: true, cos: true, tan: true, log: true, ln: true, sqrt: true, square: true };
    if (unaryFns[action]) {
      const val = parseFloat(displayVal);
      if (isNaN(val)) { setDisplay('Error', true); return; }

      let result, exprStr;
      try {
        switch (action) {
          case 'sin':
            result  = Math.sin(toRad(val));
            exprStr = `sin(${val})`;
            break;
          case 'cos':
            result  = Math.cos(toRad(val));
            exprStr = `cos(${val})`;
            break;
          case 'tan':
            result  = Math.tan(toRad(val));
            exprStr = `tan(${val})`;
            break;
          case 'log':
            if (val <= 0) throw new Error('Domain error');
            result  = Math.log10(val);
            exprStr = `log(${val})`;
            break;
          case 'ln':
            if (val <= 0) throw new Error('Domain error');
            result  = Math.log(val);
            exprStr = `ln(${val})`;
            break;
          case 'sqrt':
            if (val < 0) throw new Error('Domain error');
            result  = Math.sqrt(val);
            exprStr = `√(${val})`;
            break;
          case 'square':
            result  = val * val;
            exprStr = `(${val})²`;
            break;
        }

        const formatted = formatNumber(result);
        saveHistory(exprStr, formatted);
        displayVal  = formatted;
        expression  = formatted;
        shouldReset = true;
        setDisplay(formatted);
        setExpr(exprStr + ' =');

      } catch (err) {
        setDisplay(err.message === 'Domain error' ? 'Domain Error' : 'Error', true);
        expression = '';
      }
      return;
    }

    // ── Equals ───────────────────────────────────────────
    if (action === 'equals') {
      if (!expression) return;
      const exprToEval = expression;

      try {
        // Convert ^ (power) to JS **
        const evalStr = exprToEval.replace(/\^/g, '**');
        const result  = safeEval(evalStr);
        const formatted = formatNumber(result);

        saveHistory(exprToEval, formatted);
        displayVal   = formatted;
        expression   = formatted;
        shouldReset  = true;
        openBrackets = 0;
        setDisplay(formatted);
        setExpr(exprToEval + ' =');

      } catch (err) {
        let msg = 'Error';
        if (err.message === 'Division by zero') msg = 'Div by Zero';
        else if (err.message === 'Invalid expression') msg = 'Syntax Error';
        setDisplay(msg, true);
        setExpr(exprToEval);
        shouldReset = false;
      }
      return;
    }
  }

  // ─── BUTTON CLICK EVENTS ─────────────────────────────────
  document.querySelectorAll('.btn[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      handleAction(btn.dataset.action);
      // Trigger flash animation
      btn.classList.remove('flash');
      void btn.offsetWidth;
      btn.classList.add('flash');
    });
  });

  // ─── KEYBOARD INPUT ──────────────────────────────────────
  const keyMap = {
    '0': '0', '1': '1', '2': '2', '3': '3', '4': '4',
    '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
    '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide',
    'Enter': 'equals', '=': 'equals',
    'Escape': 'clear', 'Delete': 'clear', 'Backspace': 'backspace',
    '.': 'decimal', '%': 'percent', '(': 'bracket', ')': 'bracket',
  };

  document.addEventListener('keydown', (e) => {
    const action = keyMap[e.key];
    if (!action) return;
    e.preventDefault();
    handleAction(action);

    // Flash the corresponding button on screen
    const btn = document.querySelector(`.btn[data-action="${action}"]`);
    if (btn) {
      btn.classList.remove('flash');
      void btn.offsetWidth;
      btn.classList.add('flash');
    }
  });

  // ─── INITIALISE ──────────────────────────────────────────
  renderHistory();

  // ─── THEME-COLOR SYNC ────────────────────────────────────
  // Keeps the Android browser toolbar colour in sync with dark/light mode
  function syncThemeColor(theme) {
    const meta = document.getElementById('themeMetaColor');
    if (meta) {
      meta.setAttribute('content', theme === 'light' ? '#f0f0f5' : '#0a0a0f');
    }
  }
  syncThemeColor(savedTheme);

  // Patch the existing theme toggle to also update the meta colour
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme');
    syncThemeColor(next); // runs after the main click handler has already changed the theme
  });

  // ─── SERVICE WORKER REGISTRATION ─────────────────────────
  // Registers sw.js so the app works offline and can be installed as a PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js')
        .then(() => console.log('[CALCX] Service worker registered — offline ready.'))
        .catch((err) => console.warn('[CALCX] Service worker failed:', err));
    });
  }

})();