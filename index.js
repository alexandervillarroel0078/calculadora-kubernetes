const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

// ---- Página con botones (front ultra simple)
// ---- Página con UI de calculadora (front incrustado)
app.get('/', (_, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Calculadora (Microservicio)</title>
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <style>
    :root { --gap:10px; --btn:64px; --accent:#4f46e5; --bg:#0f172a; --panel:#111827; --text:#e5e7eb; }
    *{box-sizing:border-box} body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1220;font-family:system-ui,Segoe UI,Roboto,Arial}
    .wrap{width:min(360px,92vw);}
    .calc{background:var(--panel);border-radius:18px;padding:16px;box-shadow:0 10px 30px rgba(0,0,0,.35)}
    .screen{height:80px;background:#111827;border-radius:12px;color:var(--text);display:flex;align-items:end;justify-content:flex-end;padding:12px 14px;font-size:34px;letter-spacing:.5px;overflow:hidden}
    .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--gap);margin-top:14px}
    button{height:var(--btn);border:none;border-radius:14px;font-size:20px;cursor:pointer;background:#1f2937;color:#d1d5db;transition:.15s transform,.15s filter}
    button:active{transform:scale(.98)} .op{background:#374151} .eq{background:var(--accent);color:#fff}
    .wide{grid-column:span 2} .top{background:#0f172a;color:#93c5fd}
    .brand{color:#9ca3af;font-size:12px;text-align:center;margin-top:10px}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="calc">
      <div id="screen" class="screen">0</div>
      <div class="grid">
        <button class="top" data-action="ac">AC</button>
        <button class="top" data-action="neg">±</button>
        <button class="top" data-action="pct">%</button>
        <button class="op"  data-op="div">÷</button>

        <button data-n="7">7</button>
        <button data-n="8">8</button>
        <button data-n="9">9</button>
        <button class="op" data-op="mul">×</button>

        <button data-n="4">4</button>
        <button data-n="5">5</button>
        <button data-n="6">6</button>
        <button class="op" data-op="sub">−</button>

        <button data-n="1">1</button>
        <button data-n="2">2</button>
        <button data-n="3">3</button>
        <button class="op" data-op="sum">+</button>

        <button class="wide" data-n="0">0</button>
        <button data-action="dot">.</button>
        <button class="eq" data-action="eq">=</button>
      </div>
    </div>
 
  </div>

  <script>
    const screen = document.getElementById('screen');
    let a = null;            // operando A
    let op = null;           // operación elegida: sum|sub|mul|div
    let fresh = true;        // si true, el próximo dígito reemplaza el display

    function setDisplay(v){
      const s = (''+v);
      screen.textContent = s.length>14 ? Number(v).toPrecision(10) : s;
    }
    function current(){ return Number(screen.textContent.replace(',', '.')); }

    // input numérico
    document.querySelectorAll('[data-n]').forEach(b=>{
      b.addEventListener('click', ()=>{
        if (fresh || screen.textContent === '0') {
          setDisplay(b.dataset.n);
          fresh = false;
        } else {
          setDisplay(screen.textContent + b.dataset.n);
        }
      });
    });

    // punto decimal
    document.querySelector('[data-action="dot"]').addEventListener('click', ()=>{
      if (fresh) { setDisplay('0.'); fresh = false; return; }
      if (!screen.textContent.includes('.')) setDisplay(screen.textContent + '.');
    });

    // AC / ± / %
    document.querySelector('[data-action="ac"]').addEventListener('click', ()=>{
      a = null; op = null; setDisplay(0); fresh = true;
    });
    document.querySelector('[data-action="neg"]').addEventListener('click', ()=>{
      setDisplay(-current());
    });
    document.querySelector('[data-action="pct"]').addEventListener('click', ()=>{
      setDisplay(current() / 100);
    });

    // seleccionar operación
    document.querySelectorAll('.op').forEach(b=>{
      b.addEventListener('click', ()=>{
        a = current();
        op = b.dataset.op;       // sum / sub / mul / div
        fresh = true;
      });
    });

    // resolver (=) llamando a tu API
    document.querySelector('[data-action="eq"]').addEventListener('click', async ()=>{
      if (a === null || !op) return;
      const b = current();
      try {
        const res = await fetch(\`/\${op}?a=\${a}&b=\${b}\`);
        const data = await res.json();
        if (data?.error){ setDisplay(data.error); }
        else { setDisplay(data.result); }
        a = null; op = null; fresh = true;
      } catch (e) {
        setDisplay('Error');
      }
    });
  </script>
</body>
</html>
  `);
});


// ---- Endpoints de la API
app.get('/health', (_, res) => res.json({ status: 'ok' }));

app.get('/sum', (req, res) => {
  const a = Number(req.query.a), b = Number(req.query.b);
  if (Number.isNaN(a) || Number.isNaN(b)) return res.status(400).json({ error: 'a y b deben ser números' });
  res.json({ op: 'sum', a, b, result: a + b });
});

app.get('/sub', (req, res) => {
  const a = Number(req.query.a), b = Number(req.query.b);
  if (Number.isNaN(a) || Number.isNaN(b)) return res.status(400).json({ error: 'a y b deben ser números' });
  res.json({ op: 'sub', a, b, result: a - b });
});

app.get('/mul', (req, res) => {
  const a = Number(req.query.a), b = Number(req.query.b);
  if (Number.isNaN(a) || Number.isNaN(b)) return res.status(400).json({ error: 'a y b deben ser números' });
  res.json({ op: 'mul', a, b, result: a * b });
});

app.get('/div', (req, res) => {
  const a = Number(req.query.a), b = Number(req.query.b);
  if (Number.isNaN(a) || Number.isNaN(b)) return res.status(400).json({ error: 'a y b deben ser números' });
  if (b === 0) return res.status(400).json({ error: 'división por cero' });
  res.json({ op: 'div', a, b, result: a / b });
});

app.listen(PORT, () => console.log(`calc-svc listo en ${PORT}`));



// docker build -t calc-svc:1 .
// docker run -p 3001:3000 calc-svc:1