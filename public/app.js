(() => {
  // --- PARTE 1: EFEITOS VISUAIS (MANTIDOS DO SEU CÓDIGO) ---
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

  // --- PARTE 2: FUNÇÃO PARA LER A SUA CONSULTA ---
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

      // Para Nome e CPF, queremos pegar o do PROPRIETÁRIO (o primeiro que aparecer)
      if (chave === 'CPF/CNPJ' || chave === 'NOME') {
        if (!dados[chave]) dados[chave] = valor;
      } else {
        dados[chave] = valor;
      }
    });
    return dados;
  }

  // --- PARTE 3: GERADOR DO PDF ---
  async function gerarPdfCrlv(dados, exercicio, dataEmissao) {
    try {
      const { PDFDocument, StandardFonts, rgb } = PDFLib;
      
      // Busca o PDF em branco que está na mesma pasta
      const urlTemplate = '/crlv-template.pdf';
      const response = await fetch(urlTemplate);
      if (!response.ok) throw new Error('PDF não encontrado.');
      
      const pdfBytes = await response.arrayBuffer();
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const page = pdfDoc.getPages()[0];
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

      // Função auxiliar para desenhar o texto
      const desenhar = (texto, x, y, size = 10) => {
        if(!texto || texto === 'SEM INFORMAÇÃO') return; // Pula campos vazios ou "SEM INFORMAÇÃO"
        page.drawText(String(texto), { x, y, size, font, color: rgb(0, 0, 0) });
      };

      // --- MAPEAMENTO DOS CAMPOS ---
      // ATENÇÃO: VOCÊ VAI PRECISAR AJUSTAR OS NÚMEROS (X e Y) ABAIXO
      // Use o seu PDF em branco como referência para saber onde cada texto deve ficar.
      
      // Coluna Esquerda (Exemplos iniciais)
      desenhar(dados['RENAVAM'], 50, 750);
      desenhar(dados['PLACA'], 50, 720);
      desenhar(exercicio, 200, 720); // Exercício
      desenhar(dados['ANO - FABRICAÇÃO'], 50, 690);
      desenhar(dados['ANO - MODELO'], 200, 690);
      desenhar(dados['MARCA/MODELO'], 50, 600);
      desenhar(dados['ESPECIE'], 50, 570);
      desenhar(dados['CHASSI'], 50, 540);
      desenhar(dados['COR'], 50, 510);
      desenhar(dados['COMBUSTIVEL'], 200, 510);

      // Coluna Direita (Exemplos iniciais)
      desenhar('PARTICULAR', 450, 750); // Categoria (fixo por enquanto)
      desenhar(dados['QUANTIDADE DE PASSAGEIROS'], 600, 750);
      desenhar(dados['POTENCIA'], 450, 720);
      desenhar(dados['CILINDRADAS'], 550, 720);
      desenhar(dados['NÚM. MOTOR'], 450, 690);
      desenhar(dados['CARROCERIA'], 450, 660);
      desenhar(dados['NOME'], 450, 600);
      desenhar(dados['CPF/CNPJ'], 600, 600);
      desenhar(dados['MUNICIPIO'], 450, 570);
      desenhar(dataEmissao, 600, 570);

      // Salva o PDF final
      const pdfBytesFinal = await pdfDoc.save();
      return new Blob([pdfBytesFinal], { type: 'application/pdf' });

    } catch (error) {
      console.error(error);
      alert("Erro: Certifique-se de que o arquivo 'crlv-template.pdf' está na mesma pasta deste projeto.");
      return null;
    }
  }

  // --- PARTE 4: AÇÃO DO BOTÃO GERAR ---
  const form = document.querySelector('#generator-form');
  const message = document.querySelector('#form-message');
  const dateInput = document.querySelector('#issue-date');

  if (form) {
    const now = new Date();
    document.querySelector('#exercise').value = String(now.getFullYear());
    
    // Configura a data de hoje
    const localToday = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    dateInput.value = localToday;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      message.textContent = 'Gerando documento, aguarde...';

      const consultaTexto = document.querySelector('#consultation').value;
      const exercicio = document.querySelector('#exercise').value.trim();
      const dataEmissao = new Date(`${dateInput.value}T12:00:00`).toLocaleDateString('pt-BR');

      if (!consultaTexto.trim()) {
        message.textContent = 'Cole os dados da consulta primeiro.';
        return;
      }

      // Extrai os dados do texto
      const dadosExtraidos = extrairDadosConsulta(consultaTexto);
      
      // Gera o PDF
      const pdfBlob = await gerarPdfCrlv(dadosExtraidos, exercicio, dataEmissao);
      
      if (pdfBlob) {
        // Abre o PDF em uma nova aba
        const url = URL.createObjectURL(pdfBlob);
        window.open(url, '_blank');
        message.textContent = 'Documento gerado com sucesso!';
        
        // Limpa a memória após 2 minutos
        setTimeout(() => URL.revokeObjectURL(url), 120000);
      } else {
        message.textContent = 'Falha ao gerar o PDF.';
      }
    });
  }
})();