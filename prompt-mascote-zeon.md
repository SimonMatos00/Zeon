# Tarefa: adicionar o mascote animado da Zeon que acompanha a rolagem da página

Você vai trabalhar no front-end do site da Zeon (`FrontEnd/`): **React 19 + Vite 6 + GSAP 3.15** (o GSAP já está instalado; use `ScrollTrigger` e `MotionPathPlugin`, que vêm no próprio pacote `gsap`. **Não instale outras bibliotecas de animação.**). Os comentários do código do projeto são em português: siga o mesmo padrão.

Junto com este prompt vou anexar **a imagem do mascote**. Se ela não estiver anexada, **pare e me peça a imagem** antes de começar.

---

## 1. Preparar a imagem do mascote

1. Salve a imagem em `FrontEnd/src/assets/mascote.webp` (ou `.png` se precisar de transparência sem perda). Se a imagem tiver fundo, **remova o fundo** (o mascote precisa ficar com fundo transparente sobre o tema escuro e o claro).
2. Crie **uma versão em contorno (SVG)** do mascote: os traços principais da silhueta e os detalhes internos (olhos, contornos e partes do corpo), em `<path>`s com `stroke` e sem preenchimento. Essa versão é usada só na animação de "formação". Ela pode ser simplificada, mas tem que ser reconhecível e encaixar exatamente por cima da imagem real (mesmo `viewBox` e proporção).
3. Como só existe uma imagem, a sensação de movimento (voo, pouso, respiração) deve vir de transformações: inclinar no sentido da curva, leve `scaleY`/`scaleX` (squash & stretch) no pouso, flutuação suave quando parado e, se o desenho permitir, um piscar ou um balanço de alguma parte isolada no SVG.

## 2. O percurso (use os elementos reais da página)

Estrutura atual (em `src/App.jsx`, dentro de `<main>`): `HeroVideo` → `AboutSection` (`#sobre-nos`) → `Portfolio` (`#servicos`) → `ContactSection` (`#contato`).

**Etapa 1: formação ao lado do "Sobre nós"**
- Ponto de partida: **à direita do texto do "Sobre nós"**, no primeiro bloco `#sobre-nos .about-us-text .about-us-block` (o texto tem `max-width: 920px` dentro de um container de 1440px, então sobra espaço à direita no desktop).
- Quando esse bloco entra na tela (ele ganha a classe `is-revealed`, ou use um ScrollTrigger equivalente), o mascote **se forma a partir de pequenos traços**: fragmentos curtos de linha surgem espalhados, convergem e "desenham" o contorno SVG (`stroke-dasharray`/`stroke-dashoffset`). Em seguida, a imagem real aparece por dentro do contorno (fade e leve brilho) e o contorno se dissolve. Duração em torno de 1,5 a 2,5 s. Essa formação toca **uma vez** (não é atrelada ao scroll).

**Etapa 2: descida ondulada junto com o usuário**
- Depois de formado, o mascote **desce a página acompanhando a rolagem** (ScrollTrigger com `scrub`, suave, por exemplo `scrub: 1`), num caminho **ondulado** (curva em S / senoide), passando pelo "O que fazemos" (`.about-us-block--late`).
- Ele inclina o corpo conforme a direção da curva. Se o usuário rolar para cima, tudo volta de forma natural (reverso do scrub).

**Etapa 3: passar por trás do bloco "Quem está por trás da Zeon"**
- O bloco é `#sobre-nos .about-us-orbit` (componente `TeamOrbit`, carrossel de ponta a ponta da tela).
- O mascote entra pela borda de cima desse bloco, fica **escondido atrás dele** enquanto atravessa e reaparece pela borda de baixo. Isso precisa ser um efeito real de profundidade (camadas/z-index), não só sumir com opacidade. Atenção: o `TeamOrbit` usa `z-index` internos (`.orbit-bg` com `z-index: -1` e outros elementos com 1 a 4) e tem degradês nas bordas (`edgeFade`). Garanta que a mudança de camadas **não quebre o visual do carrossel** nem os cliques nele.

**Etapa 4: pouso em cima de "Design Gráfico"**
- Ele continua descendo ondulado (passa pelo manifesto `.about-us-quote` e pela abertura de `#servicos`) e **pousa em cima do título "Design Gráfico"**: `#portfolio-design .portfolio-category-head h3`.
- Pouso: desacelera, faz um pequeno squash & stretch e depois fica parado "respirando" (flutuação mínima). A partir daí ele **fica preso ao título**: rola junto com a página como se estivesse sentado nele.

**Etapa 5: volta no "Tem um projeto em mente?"**
- Quando o usuário chega à seção de contato (`#contato`), o mascote **volta surgindo pela esquerda** da tela (entra de fora do viewport, voando em curva) e **pousa em cima do bloco onde o usuário escreve a ideia**.
- O alvo depende do login (veja `ContactSection.jsx`):
  - **logado:** o formulário `#contato .idea` (depois de enviar, ele vira `.idea.idea--sent`; o mascote continua pousado nele);
  - **visitante (não logado):** esse bloco não existe; nesse caso, pouse em cima do botão **"Fale agora"** (`#contato .contact-cta`).
- O alvo muda quando a pessoa faz login ou logout: recalcule a posição nessa hora.
- Essa entrada pode tocar uma vez ao chegar na seção (com ScrollTrigger `toggleActions`) e reverter (sair pela esquerda) se o usuário rolar de volta para cima. Escolha o que ficar mais natural e explique a escolha.

## 3. Requisitos técnicos

- Crie um componente `src/components/MascotGuide.jsx` + `MascotGuide.css` e monte-o em `App.jsx` **só depois da cena de entrada** (`inSite` verdadeiro) e **com a intro já terminada** (`!playing`), assim como o `CursorDot`. Não pode aparecer por cima do `EntryScene` nem da `IntroAnimation`.
- **Posições sempre calculadas a partir dos elementos reais** (`getBoundingClientRect` + `scrollY`), **nunca com pixels fixos**. O conteúdo da página carrega da API depois de montar (`useSiteContent`, `useTeam`, `usePortfolio`), então as alturas mudam: use um `ResizeObserver` (no `main` ou no `body`) que chama `ScrollTrigger.refresh()` com debounce, e recalcule também em `resize` e na troca de tema.
- Deixe no topo do arquivo um **objeto de configuração** com os pontos do percurso (seletor + deslocamento x/y + âncora), a amplitude e a frequência da onda, o tamanho do mascote e as durações. Assim eu ajusto sem mexer na lógica.
- Anime **só `transform` e `opacity`**, com `will-change` apenas durante o movimento. Nada de mexer em `top`/`left` a cada frame. Mantenha os 60 fps.
- O mascote é decorativo: `pointer-events: none`, `aria-hidden="true"`. Ele não pode bloquear cliques nem seleção de texto, e não pode cobrir o texto que o usuário está lendo (no desktop, mantenha-o na margem direita durante a descida).
- Camadas: o mascote fica **abaixo do cabeçalho fixo** (`.header`, `z-index: 10`) e do `CursorDot` (`z-index: 1000`), e **acima** do conteúdo normal, exceto no trecho em que passa por trás do `.about-us-orbit`.
- O site tem `overflow-x: clip` em `.portfolio` e o `body` não pode ganhar rolagem horizontal: a entrada pela esquerda não pode criar barra de rolagem lateral.
- **Temas claro e escuro** (`data-theme` no `<html>`): o mascote e qualquer sombra ou brilho têm que ficar bons nos dois.
- **Responsivo:** no celular (< 768px) não há margem à direita do texto. Reduza o mascote, use uma onda de amplitude menor que não passe por cima dos parágrafos, ou, se não houver espaço, faça só os pousos (Design Gráfico e contato) com uma transição simples. Explique o que escolheu.
- **`prefers-reduced-motion: reduce`:** sem percurso nem formação animada. O mascote só aparece parado (fade) nos pontos de pouso.
- Limpe tudo ao desmontar (`gsap.context()` + `ctx.revert()`, observers e listeners), e não deixe ScrollTriggers duplicados no StrictMode do React.
- Não altere o comportamento das seções existentes (reveal, typewriter, TeamOrbit, vitrines do portfólio, formulário de contato). A página `/admin` não deve carregar o mascote.

## 4. Entrega

1. Implemente e rode `npm run dev` para testar de verdade no navegador: os dois temas, logado e deslogado, rolando para baixo e para cima, redimensionando a janela, desktop e celular.
2. Rode `npm run build` e garanta que não há erros.
3. No final, me diga quais arquivos criou ou alterou, como trocar a imagem do mascote no futuro, onde ajustar o percurso (o objeto de configuração) e qualquer limitação que tenha encontrado.
