/* Küçük ve sınırlandırılmış bir JavaScript öğretim yorumlayıcısı.
   Oyuncunun yazdığı kod eval veya Function ile çalıştırılmaz. */
(function () {
  'use strict';

  function tokenize(source) {
    const tokens = [];
    let i = 0;
    while (i < source.length) {
      const ch = source[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (source.slice(i, i + 2) === '//') {
        while (i < source.length && source[i] !== '\n') i++;
        continue;
      }
      if (source.slice(i, i + 2) === '/*') {
        const end = source.indexOf('*/', i + 2);
        if (end < 0) throw new Error('Yorum satırını */ ile kapatmalısın.');
        i = end + 2; continue;
      }
      if (ch === '"' || ch === "'") {
        const quote = ch; let value = ''; i++;
        while (i < source.length && source[i] !== quote) {
          if (source[i] === '\\') {
            i++;
            if (i >= source.length) throw new Error('Metin tamamlanmamış.');
            const escaped = source[i];
            value += escaped === 'n' ? '\n' : escaped;
          } else value += source[i];
          i++;
        }
        if (source[i] !== quote) throw new Error('Metnin kapanış tırnağı eksik.');
        i++; tokens.push({ type: 'string', value }); continue;
      }
      const number = source.slice(i).match(/^\d+(?:\.\d+)?/);
      if (number) { tokens.push({ type: 'number', value: Number(number[0]) }); i += number[0].length; continue; }
      const identifier = source.slice(i).match(/^[a-zA-Z_$][a-zA-Z0-9_$]*/);
      if (identifier) { tokens.push({ type: 'id', value: identifier[0] }); i += identifier[0].length; continue; }
      const operator = ['===', '!==', '<=', '>=', '==', '!=', '++', '+=', '&&', '||'].find(op => source.startsWith(op, i));
      if (operator) { tokens.push({ type: 'symbol', value: operator }); i += operator.length; continue; }
      if ('(){}[];,.=<>+-*/!'.includes(ch)) { tokens.push({ type: 'symbol', value: ch }); i++; continue; }
      throw new Error('Tanınmayan karakter: ' + ch);
    }
    tokens.push({ type: 'end', value: '(son)' });
    return tokens;
  }

  function parse(source) {
    const tokens = tokenize(source);
    let position = 0;
    const peek = () => tokens[position];
    const take = () => tokens[position++];
    const accept = value => peek().value === value ? (take(), true) : false;
    const expect = value => {
      if (!accept(value)) throw new Error('“' + value + '” bekleniyordu; “' + peek().value + '” bulundu. Parantezleri ve noktalı virgülleri kontrol et.');
    };
    const identifier = () => {
      const t = take();
      if (t.type !== 'id') throw new Error('Burada bir değişken veya komut adı bekleniyor.');
      return t.value;
    };
    const precedence = { '||':1, '&&':2, '==':3, '===':3, '!=':3, '!==':3, '<':4, '>':4, '<=':4, '>=':4, '+':5, '-':5, '*':6, '/':6 };
    function expression(minimum = 0) {
      let left;
      const token = take();
      if (token.value === '!' || token.value === '-') left = { type:'unary', op:token.value, value:expression(7) };
      else if (token.value === '(') { left = expression(); expect(')'); }
      else if (token.type === 'number' || token.type === 'string') left = { type:'literal', value:token.value };
      else if (token.type === 'id') left = { type:'variable', name:token.value };
      else throw new Error('Bir değer veya koşul bekleniyor. Boş bıraktığın alanı kontrol et.');
      while (true) {
        if (accept('[')) { const index = expression(); expect(']'); left = { type:'index', target:left, index }; continue; }
        if (accept('.')) {
          const property = identifier();
          if (property !== 'length') throw new Error('Bu simülasyonda yalnızca .length özelliği kullanılabilir.');
          left = { type:'length', target:left }; continue;
        }
        const op = peek().value, rank = precedence[op];
        if (rank === undefined || rank < minimum) break;
        take(); left = { type:'binary', op, left, right:expression(rank + 1) };
      }
      return left;
    }
    function block() {
      expect('{'); const body = [];
      while (peek().value !== '}' && peek().type !== 'end') body.push(statement());
      expect('}'); return body;
    }
    function statement() {
      if (accept(';')) return { type:'empty' };
      if (accept('if')) {
        expect('('); const condition = expression(); expect(')');
        const yes = block(); let no = [];
        if (accept('else')) no = peek().value === 'if' ? [statement()] : block();
        return { type:'if', condition, yes, no };
      }
      if (accept('for')) {
        expect('('); accept('let') || accept('var');
        const name = identifier(); expect('='); const start = expression(); expect(';');
        const condition = expression(); expect(';'); const updateName = identifier();
        if (updateName !== name) throw new Error('Döngü sayacının adı başlangıçta ve artışta aynı olmalı.');
        let update = null, increment = false;
        if (accept('++')) increment = true;
        else if (accept('+=')) update = { type:'binary', op:'+', left:{type:'variable',name}, right:expression() };
        else { expect('='); update = expression(); }
        expect(')');
        return { type:'for', name, start, condition, increment, update, body:block() };
      }
      const name = identifier(); expect('('); const args = [];
      if (!accept(')')) {
        do { args.push(expression()); } while (accept(','));
        expect(')');
      }
      if (!accept(';') && peek().value !== '}' && peek().type !== 'end') expect(';');
      return { type:'call', name, args };
    }
    const program = [];
    while (peek().type !== 'end') program.push(statement());
    return program;
  }

  function contains(statements, type) {
    return statements.some(s => s.type === type || (s.type === 'if' && (contains(s.yes,type) || contains(s.no,type))) || (s.type === 'for' && contains(s.body,type)));
  }

  function execute(program, inputs) {
    const env = Object.assign(Object.create(null), inputs, { kanitSayisi:0 });
    const events = [];
    const allowed = ['engelle','izinVer','tara','karantinayaAl','kanitEkle','bildir'];
    let steps = 0;
    const tick = () => { if (++steps > 2500) throw new Error('Döngü çok fazla tekrar etti. Sayaç ve bitiş koşulunu kontrol et.'); };
    function value(node) {
      tick();
      if (node.type === 'literal') return node.value;
      if (node.type === 'variable') {
        if (node.name === 'true') return true;
        if (node.name === 'false') return false;
        if (!Object.prototype.hasOwnProperty.call(env, node.name)) throw new Error('“' + node.name + '” adında bir değişken bu görevde bulunmuyor.');
        return env[node.name];
      }
      if (node.type === 'index') {
        const target = value(node.target), index = value(node.index);
        if (!Array.isArray(target) || !Number.isInteger(index) || index < 0 || index >= target.length) throw new Error('Liste sırasını kontrol et. Geçerli aralığın dışında bir öğe istendi.');
        return target[index];
      }
      if (node.type === 'length') {
        const target = value(node.target);
        if (!Array.isArray(target) && typeof target !== 'string') throw new Error('.length yalnızca liste veya metinlerde kullanılabilir.');
        return target.length;
      }
      if (node.type === 'unary') return node.op === '!' ? !value(node.value) : -value(node.value);
      if (node.type === 'binary') {
        const a = value(node.left);
        if (node.op === '&&') return a && value(node.right);
        if (node.op === '||') return a || value(node.right);
        const b = value(node.right);
        switch (node.op) {
          case '==': case '===': return a === b;
          case '!=': case '!==': return a !== b;
          case '<': return a < b; case '>': return a > b;
          case '<=': return a <= b; case '>=': return a >= b;
          case '+': return a + b; case '-': return a - b;
          case '*': return a * b; case '/': return a / b;
        }
      }
      throw new Error('Bu ifade simülasyonda desteklenmiyor.');
    }
    function run(statements) {
      for (const s of statements) {
        tick();
        if (s.type === 'if') run(value(s.condition) ? s.yes : s.no);
        else if (s.type === 'for') {
          env[s.name] = value(s.start);
          while (value(s.condition)) {
            tick(); run(s.body);
            env[s.name] = s.increment ? env[s.name] + 1 : value(s.update);
          }
        } else if (s.type === 'call') {
          if (!allowed.includes(s.name)) throw new Error('“' + s.name + '” bu simülasyonda tanımlı bir komut değil.');
          const args = s.args.map(value);
          if (args.length > 1) throw new Error('Bu komut en fazla bir değer alır.');
          events.push([s.name, ...args]);
          if (s.name === 'kanitEkle') env.kanitSayisi++;
        }
      }
    }
    run(program); return events;
  }

  window.CodeLab = {
    check(source, level) {
      try {
        if (source.length > 8000) throw new Error('Kod çok uzun. Daha kısa bir çözüm dene.');
        const program = parse(source);
        for (const type of level.require || []) {
          if (!contains(program, type)) return { ok:false, message:'Bu görevde ' + type + ' yapısını kullanmalısın.' };
        }
        for (let i = 0; i < level.tests.length; i++) {
          const test = level.tests[i], actual = execute(program, test.inputs);
          if (JSON.stringify(actual) !== JSON.stringify(test.expected)) {
            const format = events => events.length ? events.map(e => e[0] + '(' + e.slice(1).join(', ') + ')').join(', ') : 'hiçbir işlem';
            const given = Object.keys(test.inputs).length ? Object.entries(test.inputs).map(([k,v]) => k + ' = ' + JSON.stringify(v)).join(', ') : 'başlangıç değerleri';
            return { ok:false, message:'Test ' + (i+1) + ': ' + given + ' için beklenen: ' + format(test.expected) + '. Kodunun yaptığı: ' + format(actual) + '.' };
          }
        }
        return { ok:true, message:level.tests.length + ' testin tamamı başarılı.' };
      } catch (error) { return { ok:false, message:error.message || 'Kod okunamadı. Sözdizimini kontrol et.' }; }
    }
  };
})();
