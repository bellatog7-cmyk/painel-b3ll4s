(() => {
  // Função auxiliar para evitar erros de HTML
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  // --- PARTE 1: EFEITOS VISUAIS ---
  if (window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const cursorTrail = document.createElement('span');
    cursorTrail.className = 'cursor-trail';
    cursorTrail.setAttribute('aria-hidden', 'true');
    const trailDots = Array.from({ length: 5 }, (_, index) => {
      const dot = document.createElement('i');
      dot.className = `cursor-trail-dot trail-dot-${index + 1}`;
      cursorTrail.append(dot);
      return { element: dot, x: 0, y: 0 };
    });
    document.body.append(cursorTrail);
    let pointerX = 0; let pointerY = 0; let trailFrame = 0;
    const animateCursorTrail = () => {
      let isMoving = false;
      trailDots.forEach((dot, index) => {
        const target = index === 0 ? { x: pointerX, y: pointerY } : trailDots[index - 1];
        const easing = index === 0 ? 0.58 : 0.32;
        dot.x += (target.x - dot.x) * easing; dot.y += (target.y - dot.y) * easing;
        dot.element.style.transform = `translate3d(${dot.x}px,${dot.y}px,0) translate(-50%,-50%)`;
        if (Math.abs(target.x - dot.x) > 0.35 || Math.abs(target.y - dot.y) > 0.35) isMoving = true;
      });
      trailFrame = isMoving ? window.requestAnimationFrame(animateCursorTrail) : 0;
    };
    window.addEventListener('pointermove', event => {
      pointerX = event.clientX; pointerY = event.clientY;
      cursorTrail.classList.add('is-visible');
      if (!trailFrame) trailFrame = window.requestAnimationFrame(animateCursorTrail);
    }, { passive: true });
    document.addEventListener('pointerover', event => {
      if (event.target instanceof Element && event.target.closest('button,a,input,textarea,label,select')) cursorTrail.classList.add('is-interactive');
    });
    document.addEventListener('pointerout', event => {
      if (event.target instanceof Element && event.target.closest('button,a,input,textarea,label,select')) cursorTrail.classList.remove('is-interactive');
    });
    document.addEventListener('pointerleave', () => cursorTrail.classList.remove('is-visible'));
  }

  // --- PARTE 2: LÓGICA DOS MÓDULOS (MENU LATERAL) ---
  const modules = {
    crlv: 'Emitir CRLV',
    'crlv-verde': 'Emitir CRLV (VERDE)',
    dut: 'Emitir Recibo (DUT)',
    atpve: 'Emitir ATPV-e',
    'cnh-nova': 'Emitir CNH (NOVA)',
    'cnh-antiga': 'Emitir CNH (ANTIGA)',
    'crv-cdt': 'Emitir CRV CDT'
  };
  const requestedModule = new URLSearchParams(window.location.search).get('mod') || 'crlv';
  const currentModule = Object.prototype.hasOwnProperty.call(modules, requestedModule) ? requestedModule : 'crlv';
  
  document.querySelectorAll('.module-link').forEach(link => {
    if (link.dataset.module === currentModule) link.setAttribute('aria-current', 'page');
    link.addEventListener('click', () => document.body.classList.remove('sidebar-open'));
  });

  // Desenha a tela de acordo com o módulo
  if (currentModule === 'atpve') {
    document.querySelector('#main-content').innerHTML = `
      <section class="intro"><h1>Emitir ATPV-e</h1></section>
      <form id="atpve-form" autocomplete="off">
        <section class="card atpve-card">
          <div class="card-heading"><div><h2>Consulta do vendedor</h2></div></div>
          <label for="seller-consultation">Consulta completa do vendedor</label>
          <textarea id="seller-consultation" rows="7" required></textarea>
        </section>
        <section class="card atpve-card">
          <div class="card-heading"><div><h2>Dados do comprador</h2></div></div>
          <div class="atpve-fields">
            <div class="field"><label for="buyer-name">Nome</label><input id="buyer-name" autocomplete="off" required></div>
            <div class="field"><label for="buyer-cpf">CPF</label><input id="buyer-cpf" autocomplete="off" inputmode="numeric" required></div>
            <div class="field"><label for="buyer-email">E-mail</label><input id="buyer-email" type="email" autocomplete="off"></div>
            <div class="field"><label for="buyer-cep">CEP</label><input id="buyer-cep" autocomplete="off" inputmode="numeric"></div>
            <div class="field"><label for="buyer-city-state">Cidade/Estado</label><input id="buyer-city-state" autocomplete="off" required></div>
            <div class="field"><label for="buyer-street-number">Rua/Número</label><input id="buyer-street-number" autocomplete="off" required></div>
            <div class="field"><label for="buyer-district">Bairro</label><input id="buyer-district" autocomplete="off" required></div>
            <div class="field"><label for="vehicle-mileage">Quilometragem</label><input id="vehicle-mileage" autocomplete="off" inputmode="numeric"></div>
            <div class="field"><label for="vehicle-value">Valor do veículo</label><input id="vehicle-value" autocomplete="off" inputmode="decimal"></div>
            <label class="atpve-check"><input id="seller-gov-signature" type="checkbox"><span>Assinatura do vendedor GOV</span></label>
          </div>
        </section>
        <div class="form-actions"><span id="atpve-message" role="status"></span><button class="primary-button" type="submit">Gerar Documento</button></div>
      </form>`;
  } else if (currentModule !== 'crlv') {
    // Tela para os outros módulos (DUT, CNH, etc.)
    document.querySelector('#main-content').innerHTML = `<section class="intro"><h1>${escapeHtml(modules[currentModule])}</h1></section><section class="card module-placeholder"><h2>Módulo em preparação</h2><p>Este módulo será configurado em uma etapa própria. O gerador de demonstração CRLV já está disponível.</p><a href="?mod=crlv">← Voltar ao módulo CRLV</a></section>`;
  }

  // --- PARTE 3: FUNÇÃO PARA LER A SUA CONSULTA ---
  function extrairDadosConsulta(texto) {
    const dados = {};
    const linhas = texto.split(/\r?\n/);
    const limpar = (str) => str.replace(/[•*]/g, '').trim();

    linhas.forEach(linha => {
      const limpa = limpar(linha);
      if (!limpa) return;
      const indexDoisPontos = limpa.indexOf(':');
      if (indexDoisPontos === -1) return;
      const chave = limpa.substring(0, indexDoisPontos).trim().toUpperCase();
      const valor = limpa.substring(indexDoisPontos + 1).trim();
      if (!chave || !valor) return;

      if (chave === 'CPF/CNPJ' || chave === 'NOME') {
        if (!dados[chave]) dados[chave] = valor;
      } else {
        dados[chave] = valor;
      }
    });
    return dados;
  }

  // --- PARTE 4: GERADOR DO PDF (CRLV) ---
  async function gerarPdfCrlv(dados, exercicio, dataEmissao) {
    try {
      const { PDFDocument, StandardFonts, rgb } = PDFLib;
      const urlTemplate = '/crlv-template.pdf';
      const response = await fetch(urlTemplate);
      if (!response.ok) throw new Error('PDF não encontrado.');
      
      const pdfBytes = await response.arrayBuffer();
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const page = pdfDoc.getPages()[0];
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

      const desenhar = (texto, x, y, size = 10) => {
        if(!texto || texto === 'SEM INFORMAÇÃO') return; 
        page.drawText(String(texto), { x, y, size, font, color: rgb(0, 0, 0) });
      };

      // --- COLUNA ESQUERDA ---
      // --- COLUNA ESQUERDA ---
      // (Diminuí 8 pontos no Y para a base do texto encostar na linha)
      desenhar(dados['RENAVAM'], 31, 733); 
      desenhar(dados['PLACA'], 31, 706);   // 840 - 128 = 712 - 8
      desenhar(exercicio, 104, 706);       // 840 - 127 = 713 - 8
      
      desenhar(dados['ANO - FABRICAÇÃO'], 33, 681); // 840 - 154 = 686 - 8
      desenhar(dados['ANO - MODELO'], 103, 681);    // 840 - 154 = 686 - 8
      
      // O Número do CRV deixei de fora, pois não vem na consulta
      
      // Pulando o Código de Segurança para não sobrescrever o ***
      
      desenhar(dados['MARCA/MODELO'], 32, 543); // 840 - 289 = 551 (tirei 8 para assentar na linha)   
      desenhar(dados['CHASSI'], 133, 475);      // 840 - 255 = 585 (tirei 8 para assentar na linha)
      
      desenhar(dados['COR'], 32, 438);          // 840 - 394 = 446 - 8
      desenhar(dados['COMBUSTIVEL'], 103, 438); // 840 - 394 = 446 - 8

      // --- COLUNA DIREITA ---
      desenhar('PARTICULAR', 318, 757); // 840 - 183 = 657 - 8
      // 1. Desenha um quadrado branco para apagar a sujeira original do PDF
      page.drawRectangle({
        x: 510, // Posição X de onde começa o quadrado
        y: 735, // Posição Y de onde começa o quadrado
        width: 30, // Largura do quadrado
        height: 25, // Altura do quadrado
        color: rgb(1, 1, 1), // Cor branca
      });

      // 2. Desenha o texto que você quer por cima do quadrado branco
      desenhar('.', 520, 745); // Ajuste o X e Y para o ponto ficar no lugar certo
      
 desenhar(`${dados['POTENCIA'] || ''} / ${dados['CILINDRADAS'] || ''}`, 318, 720);
      
      desenhar(dados['NÚM. MOTOR'], 316, 695);  // 840 - 141 = 699 - 8
      desenhar(dados['CARROCERIA'], 315, 666);  // 840 - 166 = 674 - 8
      
      desenhar(dados['NOME'], 315, 613);        // 840 - 219 = 621 - 8
      desenhar(dados['CPF/CNPJ'], 464, 613);    // 840 - 222 = 618 - 8
      
      desenhar(dados['MUNICIPIO'], 315, 579);   // 840 - 253 = 587 - 8
      desenhar(dataEmissao, 511, 580);          // 840 - 252 = 588 - 8   

      const pdfBytesFinal = await pdfDoc.save();
      return new Blob([pdfBytesFinal], { type: 'application/pdf' });

    } catch (error) {
      console.error(error);
      alert("Erro: Certifique-se de que o arquivo 'crlv-template.pdf' está na pasta public.");
      return null;
    }
  }

  // --- PARTE 5: FUNÇÃO DO ATPV-e (DEMO) ---
  function renderAtpveDemo(data) {
    const rows = (obj) => Object.entries(obj).map(([k, v]) => `<div class="data-cell"><span>${escapeHtml(k)}</span><strong>${escapeHtml(v || '—')}</strong></div>`).join('');
    return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Resumo ATPV-e</title><style>body{font-family:Arial;padding:40px;color:#333}.grid{display:grid;grid-template-columns:1fr 1fr;border:1px solid #ccc}.data-cell{padding:10px;border:1px solid #ccc;font-size:12px}.data-cell span{display:block;font-size:10px;color:#666;margin-bottom:5px}</style></head><body><h1>Simulação ATPV-e</h1><div class="grid">${rows(data)}</div><script>window.print()</script></body></html>`;
  }

  // --- PARTE 6: EVENTOS DOS FORMULÁRIOS ---
  const form = document.querySelector('#generator-form');
  const message = document.querySelector('#form-message');
  const dateInput = document.querySelector('#issue-date');

  if (form) {
    const now = new Date();
    document.querySelector('#exercise').value = String(now.getFullYear());
    dateInput.value = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      message.textContent = 'Gerando PDF...';
      const consultaTexto = document.querySelector('#consultation').value;
      const exercicio = document.querySelector('#exercise').value.trim();
      const dataEmissao = new Date(`${dateInput.value}T12:00:00`).toLocaleDateString('pt-BR');

      if (!consultaTexto.trim()) { message.textContent = 'Cole a consulta.'; return; }

      const dados = extrairDadosConsulta(consultaTexto);
      const pdfBlob = await gerarPdfCrlv(dados, exercicio, dataEmissao);
      
      if (pdfBlob) {
        const url = URL.createObjectURL(pdfBlob);
        window.open(url, '_blank');
        message.textContent = 'Documento gerado!';
        setTimeout(() => URL.revokeObjectURL(url), 120000);
      }
    });
  }

  const atpveForm = document.querySelector('#atpve-form');
  if (atpveForm) atpveForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = { Nome: document.querySelector('#buyer-name').value, CPF: document.querySelector('#buyer-cpf').value };
    const html = renderAtpveDemo(data);
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    window.open(url, '_blank');
  });
})();
