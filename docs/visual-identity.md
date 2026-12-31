# Visual Identity

Documento da identidade visual do Habitat, extraída das telas EJS existentes e evoluída para o front React. A regra é simples: o React não inventa uma cara nova nem copia o EJS. Ele herda a identidade que já existe (logo, personagem, paleta, tom) e a aplica com sistema de componentes escalável.

## Conceito

Habitat, ecossistema de ensino. Aulas acolhedoras, aprendizagem investigativa e acompanhamento individual com a Prof.ª Rhuanna Luna. O visual é de boutique educacional: fundo quente claro, verde botânico profundo, detalhes em âmbar, e cores próprias por área do conhecimento. Acolhedor sem ser infantil, estruturado sem ser corporativo frio.

A logo carrega o território: a flor amarela é flor de mangue, referência aos manguezais da Região Metropolitana do Recife, onde vivem os alunos. O manguezal é o berçário da vida no estuário, lugar de raiz, proteção e crescimento, exatamente o papel do Habitat na aprendizagem. Toda evolução visual parte desse contexto: flor, folhas, raízes de mangue, caranguejo, garça, água de estuário e a cidade ao fundo. Nada de elemento genérico de educação sem raiz local.

## Marca

- Logo: `public/img/habitat-logo.png`, exibida a 44px com cantos arredondados, ao lado do nome "Habitat" e do subtítulo em caixa alta "Ecossistema de ensino".
- Personagem: `public/img/habitat-persona.png`. É a personagem do site e deve aparecer nos momentos de boas-vindas, estados vazios e telas públicas, nunca como enfeite repetido em toda tela de trabalho.
- Imagens de apoio: `habitat-hero.png` (página pública), `habitat-login.png` (login), `mangrove-flower.png` (detalhe botânico), `rhuanna-profile.png` (foto da professora).
- No React, as imagens moram em `web/public/img/` com os mesmos nomes, para a referência ser idêntica à do EJS.

### Kit derivado (30/12/2026, aguardando aprovação visual de Eduardo)

Gerado a partir da logo e da prancha da personagem, no mesmo estilo e paleta. Nomes definitivos para `web/public/img/`:

| Arquivo | O que é | Onde aplica |
|---|---|---|
| `habitat-symbol.webp` | Flor de mangue isolada, sem texto nem círculo | Menu, cabeçalho, detalhe em cartão |
| `habitat-icon.webp` | Flor simplificada sobre verde botânico | Favicon, ícone do PWA, atalho no celular |
| `mangrove-banner.webp` | Paisagem do manguezal com flor, caranguejos, garça e Recife ao fundo | Hero da página pública, topo do login |
| `mangrove-pattern.webp` | Estampa repetida de flores, folhas, caranguejos e ondas | Fundo sutil de seção, cartão de destaque, tela de sucesso |
| `persona-welcome.webp` | Personagem acenando com livros | Boas-vindas, estado vazio geral |
| `persona-celebrate.webp` | Personagem comemorando com confete | Sucesso ao enviar atividade, conquista |
| `persona-thinking.webp` | Personagem pensando, lâmpada acesa | Tira-dúvidas IA, estado de espera |
| `persona-reading.webp` | Personagem lendo sentada com livros ao lado | Estado vazio de materiais, leitura |

Regras de aplicação:

- Personagem e flor aparecem em momento de acolhimento, sucesso e espera. Nunca sobre botão de trabalho, nunca repetidas em tela de operação.
- Estampa sempre sutil, com texto legível por cima. Se competir com o conteúdo, sai.
- Banner é fundo de hero com título por cima em área de céu limpo, ou faixa decorativa sem texto.
- Ícone pequeno usa sempre a versão simplificada, nunca o selo completo com texto.

## Paleta

Tokens oficiais, vindos do `tailwind.config.js` do EJS:

| Token | Hex | Uso |
|---|---|---|
| `nature.botanic` | `#1E4D3B` | Cor primária: botões principais, destaques, avatar da professora |
| `nature.amber` | `#D8AC3D` | Acento: chamadas, bordas de destaque, botão âmbar |
| `languages.navy` | `#365B63` | Área de Linguagens, avatar do aluno |
| `humanities.terracotta` | `#A85F3B` | Área de Ciências Humanas |
| `boutique.bg` | `#FBF7EF` | Fundo geral das telas, quente, nunca branco puro |
| `boutique.text` | `#24362F` | Texto principal |

Cores de apoio recorrentes nas telas EJS, promovidas a token no React:

| Token proposto | Hex | Uso |
|---|---|---|
| `botanic.soft` | `#E1EDE6` | Fundo de etiqueta e selo de área |
| `amber.soft` | `#F6EFD9` | Fundo de aviso âmbar |
| `amber.ink` | `#8A6A14` | Texto sobre âmbar claro |
| `navy.soft` | `#E8EDF4` | Fundo de etiqueta de Linguagens |
| `terracotta.soft` | `#F6EAE4` | Fundo de etiqueta de Humanas |
| `danger.soft` | `#F6E1E1` | Fundo de erro |
| `danger.ink` | `#9B2C2C` | Texto de erro |

Regra: nenhuma cor solta em componente. Cor nova entra primeiro neste documento e no tema do Tailwind, depois na tela. Contraste mínimo AA em texto.

## Tipografia

- Inter: texto corrido, formulários, tabelas e navegação.
- Lexend: títulos e destaques. É a fonte de leitura desenhada para educação, e já é a segunda fonte do EJS.
- No React, ambas auto-hospedadas via Fontsource, sem depender de CDN.
- A Fraunces aplicada na primeira identidade do React sai: ela não faz parte da identidade do Habitat.

## Forma e componentes

- Cantos: `rounded-xl` é o padrão de cartão, botão e campo; `rounded-2xl` e `rounded-3xl` só em blocos grandes de destaque; `rounded-full` em avatar e etiqueta.
- Componentes base com nome e comportamento únicos: `btn-green` (ação primária), `btn-amber` (ação de destaque), `btn-outline` (ação secundária), `btn-icon`, `card`, `badge`, `nav-link` com estado ativo, campo de formulário com rótulo.
- No React, esses componentes vivem em `web/src/components/ui/` (base shadcn/ui vestida com os tokens acima) e `web/src/components/` (peças do Habitat: marca, personagem, estado vazio).
- Alvo de toque mínimo de 44px, foco visível por teclado, `prefers-reduced-motion` respeitado.

## Layout por papel

- Professora: menu lateral branco de 232px no PC com logo, navegação com ícone e cartão de perfil com iniciais em verde botânico; no celular, navegação compacta sem corte de item.
- Aluno: mesma casca, avatar em `languages.navy`, linguagem de tela voltada ao aluno ("Meus materiais", "Enviar material", "Meu progresso").
- Responsável: casca enxuta, foco na visão do aluno.
- Página pública: cabeçalho fixo translúcido, hero com a imagem oficial, seções Sobre, Disciplinas e Pesquisa UFPE, chamada para a Área do Aluno.
- Topo das telas internas: título, subtítulo curto, selo da área ("Área da professora" ou "Área do aluno") e ajuda pelo WhatsApp.

## Tom de texto

- Acolhedor e direto, sem infantilizar. "Sair com segurança", "Primeiro acesso? Cadastre-se", "Área do Aluno".
- Estado vazio nunca é tela em branco: personagem ou ícone, frase curta do que vai aparecer ali e, quando fizer sentido, a ação seguinte.

## Evolução, não cópia

O EJS é a referência de identidade, não o teto. O React evolui em: sistema de componentes reutilizável, estados de carregamento e erro padronizados, microinterações discretas, gráficos de acompanhamento e PWA. Toda evolução visual nova se registra neste documento antes de ir para a tela.

## Estado em 30/12/2026

- Identidade extraída das telas EJS e registrada neste documento.
- A primeira identidade aplicada no React (verde genérico, Fraunces, marca com broto) será substituída por esta.
- Próximos passos: tokens e componentes base no React, reaplicação em login, casca, início e agenda com validação visual, depois transcrição das telas restantes já no padrão.
