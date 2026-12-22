# MBL Paraná

Site do núcleo do Paraná do Movimento Brasil Livre, feito para o celular: loja, Mail Club, apoio ao núcleo e um mapa em que cada cidade do estado é uma pedra de calçada e cada macrorregião tem um pino, que leva ao grupo de WhatsApp.

No ar em https://gustavo-g-rocha.github.io/mblpr/

É um site estático em [Astro](https://astro.build), sem servidor, sem banco de dados, sem cookies e sem rastreadores.

## O que o núcleo precisa preencher

Tudo fica em [`src/config/site.ts`](src/config/site.ts). O que está vazio não aparece no site, e nada é inventado no lugar.

| O quê | Campos | Enquanto está vazio |
| --- | --- | --- |
| Aprovação da coordenação | `site.aprovado` | Buscadores não mostram o site; o topo e o rodapé dizem que é versão de teste |
| Pix | `pix.chave`, `titular`, `cnpj`, `cidade` | A página Apoie diz que o Pix ainda não está ativo |
| WhatsApp | `contato.whatsapp` | As mensagens saem pelo Instagram |
| Quem mantém o site | `contato.responsavel` | O rodapé não diz quem mantém o site |
| Formulários em planilha | `contato.formulario`, `responsavel`, `contatoPrivacidade` | Nada é gravado: a pessoa recebe a mensagem pronta e envia ela mesma |
| Grupos de WhatsApp | `GRUPOS`, em [`integracoes/google-apps-script.gs`](integracoes/google-apps-script.gs), com os formulários em planilha ligados | O pino abre o formulário, e a pessoa envia o pedido pronto ao núcleo, que responde com o link |
| Mail Club | `mailClub.preco`, `itens`, `estreia`, `linkAssinatura`, `vendedor` | A página mostra a lista de interesse |
| Porta-vozes | `pessoas` | Estão só os que têm ficha em mbl.org.br |

Para gravar os formulários numa planilha do Google, siga o passo a passo no começo de [`integracoes/google-apps-script.gs`](integracoes/google-apps-script.gs). Os links dos grupos ficam lá, e não no site, porque o código do site é público: quem quisesse entraria sem preencher nada.

Na loja, quadrados coloridos fazem as vezes das fotos. Nomes, preços e links são os da loja oficial.

## Antes de divulgar

- [ ] A coordenação do Paraná aprovou o conteúdo e o uso da marca. Só então mude `site.aprovado` para `true`.
- [ ] A coordenação confirmou os cargos dos porta-vozes e decidiu se eles ficam no site: os dois foram candidatos pelo Missão em 2026.
- [ ] A coordenação decidiu se as peças com onça ficam na vitrine. A onça é também o símbolo do Partido Missão. Para tirar, ponha os endereços delas em `FORA`, em `scripts/atualizar-loja.mjs`, e rode `npm run loja`.
- [ ] `contato.responsavel` diz quem mantém o site, mesmo que os formulários não sejam ligados.
- [ ] Alguém simulou um Pix com a chave preenchida e conferiu, na tela do banco, o nome e o CNPJ de quem recebe.
- [ ] Cada grupo de WhatsApp tem quem modere, e o link de convite de cada região está em `GRUPOS`.
- [ ] Se os formulários foram ligados, existe um responsável pelos dados. Apoio a movimento político é dado sensível na LGPD.
- [ ] Um advogado viu os pontos que dependem de lei: propaganda eleitoral (Lei 9.504/97), termo de voluntariado (Lei 9.608/98), venda e doação.
- [ ] Um contador disse como registrar doação e assinatura.

O site não traz número de partido nem pedido de voto, e a vitrine deixa de fora as peças de campanha. A lista do que ficou fora, com o motivo, está no começo de [`scripts/atualizar-loja.mjs`](scripts/atualizar-loja.mjs).

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 22.23.4 ou mais novo.

```sh
npm install
npm run dev
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Abre o site em desenvolvimento |
| `npm run build` | Monta a versão final em `dist/` |
| `npm test` | Testa Pix, busca de cidade, mensagens, vitrine e planilha |
| `npm run test:site` | Testa o site montado no Chrome: telas, acessibilidade, formulários, Pix e animações. Se houver Firefox instalado, compara os dois |
| `npm run typecheck` | Confere os tipos |
| `npm run loja` | Atualiza produtos e preços a partir da loja oficial |
| `npm run arte` | Redesenha as ilustrações e o mapa |
| `npm run imagens` | Refaz os ícones e a imagem de compartilhamento |
| `npm run publicar` | Testa, monta e publica |

## Publicar

`npm run publicar` envia a pasta `dist/` para o branch `gh-pages`, de onde o GitHub Pages serve o site. O branch `main` guarda só o código.

Para usar um domínio próprio, crie `public/CNAME` com o domínio dentro, aponte o DNS para o GitHub Pages e publique com o endereço novo:

```sh
SITE_URL=https://seudominio.org.br npm run publicar
```

No PowerShell: `$env:SITE_URL='https://seudominio.org.br'; npm run publicar`.

O GitHub Pages não aceita loja com pagamento no próprio site. Se um dia a venda acontecer aqui dentro, mude a hospedagem.

## Onde está cada coisa

```
src/config/site.ts     dados do núcleo
src/pages/             uma página por arquivo
src/components/        peças: mapa, envelope, abas, Pix, provador
src/data/              cidades, regiões, produtos e textos do movimento
src/lib/               Pix, busca e mensagens (sem tela, cobertos por teste)
scripts/arte/          desenha tudo o que é pedra: chão, selos, gralha, araucária, letreiro
scripts/publicar.mjs   envia o site para o GitHub Pages
tests/                 testes
```

As ilustrações são geradas por código, inclusive os selos e adesivos do Mail Club. Se virarem produto, diga isso a quem comprar.

## Créditos

- Limites dos municípios: IBGE, simplificados.
- Fontes [Special Gothic Expanded One](https://fonts.google.com/specimen/Special+Gothic+Expanded+One) e [Figtree](https://fonts.google.com/specimen/Figtree), sob a SIL Open Font License. As licenças estão em [`public/licencas/`](public/licencas/).
- A marca MBL é do movimento e não está liberada para outro uso.
