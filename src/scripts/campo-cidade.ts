import { filtrarCidades, normalizar } from '../lib/busca';
import { regiao } from '../data/regioes';
import { aoMudarCidade, carregarCidades, guardarCidade, lerCidade, type Cidade, type CidadeNoMapa } from './cidade';

/** Campo de busca de cidade no padrão combobox do ARIA. Sem JavaScript, é um campo de texto comum. */
class CampoCidade extends HTMLElement {
  connectedCallback() {
    const campo = this.querySelector('input')!;
    const lista = this.querySelector('ul')!;
    const aviso = this.querySelector('[role="status"]')!;
    const limpar = this.querySelector<HTMLButtonElement>('.limpar')!;
    let opcoes: CidadeNoMapa[] = [];
    let ativa = -1;

    // o envelope do Mail Club ajusta a letra ao tamanho do nome; se nem assim couber, troca pela letra mais estreita
    const medir = () => {
      campo.style.setProperty('--n', String(campo.value.length || 1));
      campo.classList.remove('justo');
      campo.classList.toggle('justo', campo.scrollWidth > campo.clientWidth);
    };
    void document.fonts.ready.then(medir);
    addEventListener('resize', medir);

    const marcar = (i: number) => {
      ativa = i;
      [...lista.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === i)));
      if (i >= 0) campo.setAttribute('aria-activedescendant', `${campo.id}-${i}`);
      else campo.removeAttribute('aria-activedescendant');
    };
    const fechar = () => {
      lista.hidden = true;
      campo.setAttribute('aria-expanded', 'false');
      marcar(-1);
    };
    const escolher = (cidade: CidadeNoMapa) => {
      campo.value = cidade.n;
      medir();
      fechar();
      aviso.textContent = `${cidade.n} escolhida.`;
      guardarCidade(cidade);
      navigator.vibrate?.(12);
      if (matchMedia('(pointer: coarse)').matches) campo.blur(); // fecha o teclado para mostrar o resultado
    };
    const linha = (tag: string, texto: string) => Object.assign(document.createElement(tag), { textContent: texto });
    const opcao = (c: CidadeNoMapa, i: number) => {
      const li = document.createElement('li');
      li.id = `${campo.id}-${i}`;
      li.setAttribute('role', 'option');
      li.append(linha('b', c.n), linha('span', regiao(c.r)?.nome ?? ''));
      return li;
    };
    const semOpcao = (texto: string) => {
      const li = linha('li', texto);
      li.className = 'nada';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-disabled', 'true');
      return li;
    };
    const buscar = async () => {
      const termo = campo.value;
      limpar.hidden = !termo;
      if (!normalizar(termo)) return fechar();
      const cidades = await carregarCidades().catch(() => null);
      if (termo !== campo.value || document.activeElement !== campo) return; // a pessoa já digitou outra coisa ou saiu do campo
      const achadas = cidades ? filtrarCidades(cidades, termo, 6) : [], mais = achadas.length > 5;
      opcoes = achadas.slice(0, 5);
      const falta = cidades ? 'Nenhuma cidade do Paraná com esse nome. Confira a grafia.' : 'A lista de cidades não carregou. Confira a internet e digite de novo.';
      lista.replaceChildren(...(opcoes.length ? opcoes.map(opcao) : [semOpcao(falta)]), ...(mais ? [semOpcao('Há mais cidades. Continue digitando.')] : []));
      const abriu = lista.hidden;
      lista.hidden = false;
      if (abriu) lista.scrollIntoView({ block: 'nearest' }); // perto do fim da tela, a lista abriria fora de vista
      campo.setAttribute('aria-expanded', String(opcoes.length > 0));
      marcar(opcoes.length ? 0 : -1);
      aviso.textContent = mais ? 'Estas são as 5 primeiras cidades. Continue digitando para ver outras.' : opcoes.length ? `${opcoes.length} ${opcoes.length === 1 ? 'cidade encontrada' : 'cidades encontradas'}.` : falta;
    };

    const mostrar = (cidade: Cidade | null) => {
      campo.value = cidade?.n ?? '';
      medir();
      limpar.hidden = !cidade;
    };
    const digitado = document.activeElement === campo && campo.value; // a pessoa começou antes de este script chegar
    aoMudarCidade(mostrar);
    if (digitado) { campo.value = digitado; void buscar(); }
    campo.form?.addEventListener('reset', () => setTimeout(() => mostrar(lerCidade())));
    campo.addEventListener('focus', () => {
      carregarCidades().catch(() => {}); // sem rede, a busca avisa
      if (campo.value) campo.select();
      // com o teclado aberto sobra pouca tela: leva o campo para o topo
      if (matchMedia('(pointer: coarse)').matches) setTimeout(() => this.scrollIntoView({ block: 'start' }), 120);
    });
    campo.addEventListener('input', () => void buscar());
    campo.addEventListener('blur', () => {
      // sair com uma cidade só na lista, ou com o nome inteiro digitado, vale como escolha
      const certa = opcoes.length === 1 ? opcoes[0] : opcoes.find((c) => normalizar(c.n) === normalizar(campo.value));
      if (certa && campo.getAttribute('aria-expanded') === 'true') return escolher(certa);
      fechar();
      if (!campo.value && lerCidade()) guardarCidade(null); // apagou o nome: o site não pode continuar com a cidade
    });
    campo.addEventListener('keydown', (e) => {
      const aberta = campo.getAttribute('aria-expanded') === 'true';
      if (e.key === 'Escape' && !lista.hidden) { e.preventDefault(); fechar(); }
      else if (e.key === 'Enter' && aberta && opcoes[ativa]) { e.preventDefault(); escolher(opcoes[ativa]); }
      else if (e.key === 'Tab' && aberta && opcoes[ativa]) escolher(opcoes[ativa]); // e o Tab segue para o próximo campo
      else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && aberta) {
        e.preventDefault();
        marcar((ativa + (e.key === 'ArrowDown' ? 1 : -1) + opcoes.length) % opcoes.length);
        lista.children[ativa].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowDown' && campo.value) { e.preventDefault(); void buscar(); }
    });
    for (const el of [lista, limpar]) el.addEventListener('pointerdown', (e) => e.preventDefault()); // não tira o foco do campo antes do clique
    lista.addEventListener('click', (e) => {
      const cidade = opcoes[[...lista.children].indexOf((e.target as Element).closest('li')!)];
      if (cidade) escolher(cidade);
    });
    limpar.addEventListener('click', () => {
      campo.value = '';
      limpar.hidden = true;
      fechar();
      guardarCidade(null);
      campo.focus();
    });
  }
}
if (!customElements.get('campo-cidade')) customElements.define('campo-cidade', CampoCidade);
