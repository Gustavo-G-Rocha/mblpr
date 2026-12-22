import { filtrarCidades, normalizar } from '../lib/busca';
import { regiao } from '../data/regioes';
import { aoMudarCidade, carregarCidades, guardarCidade, type CidadeNoMapa } from './cidade';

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
      lista.querySelectorAll('[role="option"]').forEach((li, k) => li.setAttribute('aria-selected', String(k === i)));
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
      this.dispatchEvent(new CustomEvent('escolheu', { bubbles: true, detail: cidade }));
    };
    const buscar = async () => {
      const termo = campo.value;
      limpar.hidden = !termo;
      if (!normalizar(termo)) return fechar();
      opcoes = filtrarCidades(await carregarCidades(), termo, 5);
      if (termo !== campo.value) return; // a pessoa já digitou outra coisa
      lista.replaceChildren(...(opcoes.length ? opcoes.map((c, i) => {
        const li = document.createElement('li');
        li.id = `${campo.id}-${i}`;
        li.role = 'option';
        li.dataset.i = String(i);
        const nome = document.createElement('b'), onde = document.createElement('span');
        nome.textContent = c.n;
        onde.textContent = regiao(c.r)?.nome ?? '';
        li.append(nome, onde);
        return li;
      }) : [Object.assign(document.createElement('li'), { className: 'nada', textContent: 'Nenhuma cidade do Paraná com esse nome. Confira a grafia.' })]));
      const abriu = lista.hidden;
      lista.hidden = false;
      if (abriu) lista.scrollIntoView({ block: 'nearest' }); // perto do fim da tela, a lista abriria fora de vista
      campo.setAttribute('aria-expanded', String(opcoes.length > 0));
      marcar(opcoes.length ? 0 : -1);
      aviso.textContent = opcoes.length ? `${opcoes.length} ${opcoes.length === 1 ? 'cidade encontrada' : 'cidades encontradas'}.` : 'Nenhuma cidade encontrada.';
    };

    aoMudarCidade((cidade) => {
      if (document.activeElement === campo && cidade?.n !== campo.value && cidade) return;
      campo.value = cidade?.n ?? '';
      medir();
      limpar.hidden = !cidade;
    });
    campo.addEventListener('focus', () => {
      void carregarCidades();
      if (campo.value) campo.select();
      // com o teclado aberto sobra pouca tela: leva o campo para o topo
      if (matchMedia('(pointer: coarse)').matches) setTimeout(() => this.scrollIntoView({ block: 'start' }), 120);
    });
    campo.addEventListener('input', () => void buscar());
    campo.addEventListener('blur', () => {
      const igual = opcoes.find((c) => normalizar(c.n) === normalizar(campo.value));
      if (igual && campo.getAttribute('aria-expanded') === 'true') escolher(igual);
      else fechar();
    });
    campo.addEventListener('keydown', (e) => {
      const aberta = campo.getAttribute('aria-expanded') === 'true';
      if (e.key === 'Escape' && !lista.hidden) { e.preventDefault(); fechar(); }
      else if (e.key === 'Enter' && aberta && opcoes[ativa]) { e.preventDefault(); escolher(opcoes[ativa]); }
      else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && aberta) {
        e.preventDefault();
        marcar((ativa + (e.key === 'ArrowDown' ? 1 : -1) + opcoes.length) % opcoes.length);
      } else if (e.key === 'ArrowDown' && campo.value) { e.preventDefault(); void buscar(); }
    });
    lista.addEventListener('pointerdown', (e) => e.preventDefault()); // não tira o foco do campo antes do clique
    lista.addEventListener('click', (e) => {
      const li = (e.target as Element).closest<HTMLElement>('[role="option"]');
      const cidade = li && opcoes[Number(li.dataset.i)];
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
