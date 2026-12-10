# Mudanças que estão só no site da Cloudflare (para levar à Netlify um dia)

O último deploy feito na Netlify (`claude/beautiful-ritchie-deumqg`) foi o do commit `7cd17a9` (13/11);
depois disso os créditos acabaram. Os commits `847e61f` e `3eef3ff` estão na branch da Netlify, mas
nunca foram publicados lá. O resto da tabela existe só na branch `cloudflare-pages`.

| Data | Commit / arquivo | O que é | Leva para a Netlify? |
|---|---|---|---|
| 13/11 | `847e61f`, `3eef3ff` | Lei seca: várias leis por questão, artigos por assunto, destaque, LC 116, Lei 8.429, Lei 14.133, assuntos fracos | Já estão na branch; falta só um deploy |
| 14/11 | `454963f` | Anotações na Lei seca (usa a função `functions/api/lei-anotacoes.js` e o banco D1 da Cloudflare) | **Não sem adaptar**: a Netlify não tem D1 |
| 16/11 | `127ddfe` | Sublinhado ⟪ ⟫ das questões de Português | Sim |
| 21/11 | `2026-11-21-fila-pular-pincel.patch` | Fila de Matemática/Estatística/RL, ordem de Civil/Empresarial, ⏭ Pular sem loop, grifo do pincel preso ao texto | Sim (só `js/app.js`, `js/variante.js`, `index.html`, `sw.js`) |
| 28/11 | `2026-11-28-erro-condicional.patch` | Erro condicional: 2 irmãs por erro; a original só volta se errar alguma irmã (ou na checagem de 30 dias); 2º erro sai da revisão; irmãs até 30% do dia | Sim (só `js/app.js`, `sw.js`; aplicar depois do patch de 21/11) |
| 28/11 | `2026-11-28-balanceamento-afo.patch` | Taxa de erro sem "esticar" (multiplicador 0,5×–1,5×); irmãs não contam na cota de inéditas; teto diário por disciplina (2× a fatia, mín. 4); AFO no pré-edital (peso 4) | Sim (`js/app.js`, `js/perfil.js`, `sw.js`; depois do patch de erro condicional). Dados: despausar Economia e reativar as questões de AFO também no navegador da Netlify |
| 28/11 | `2026-11-28-afo-guia.patch` | Relevância dos assuntos de AFO pelo % de cobrança fiscal do guia de estudo (40% neutro + 60% guia); custos no piso | Sim (`js/app.js`, `sw.js`; depois do patch de balanceamento) |
| 28/11 | `2026-11-28-pular-disciplina.patch` | ⏭ Pular adia a disciplina inteira por 3 h (vai para o fim da fila, também ao remontar) e a vaga vai para outra disciplina | Sim (`js/app.js`, `sw.js`; depois do patch da AFO pelo guia) |
| 30/11 | `2026-11-30-distribuicao.patch` | Pesos novos do pré-edital (soma 100; Reforma, Constitucional e Administrativo separados; ICMS/leg. estadual 8); 1 irmã por erro, até 20% do dia inteiro, 1 por assunto/dia, sem irmã em assunto recuperado (3 das 4 últimas certas); erro recente (10 últimas); 1 em 3 inéditas de assunto nunca visto; limite por assunto proporcional (2–3); teto de fatia 3 nas revisões; variantes/IA de reforma como inéditas (1 por original/dia) | Sim (`js/app.js`, `sw.js`; depois do patch do Pular). Dados: despausar "Legislação Tributária dos Estados e do DF" também no navegador da Netlify |
| 01/12 | `2026-12-01-piso-disciplinas.patch` | Piso diário por disciplina (75% da fatia do peso, fora manutenção); reposição de vagas cortadas vaga a vaga pelo déficit; ⏭ em inédita repõe pela disciplina mais atrás da meta | Sim (`js/app.js`, `sw.js`; depois do patch de 30/11) |
| 04/12 | `js/caixinhas.js` | Caixinhas completadas: +4.109 questões do perfil pré-edital SEFAZ (1.331 caixinhas novas; índices antigos intactos) | Sim: basta copiar `js/caixinhas.js` da `cloudflare-pages` e subir o cache do `sw.js` |
| 04/12 | `2026-12-04-itens-romanos.patch` | Itens I, II, III (e 1, 2, 3) em linhas separadas também quando o negrito vem com o ponto fora (`**II**.`) ou com espaço dentro (`**II. **Texto`); some o `</strong>` solto que aparecia em ~270 enunciados | Sim (`js/app.js`, `sw.js`) |
| 05/12 | `2026-12-05-toque-foco-movimento.patch` | Só CSS: efeitos de mouse só em tela com mouse (no celular grudavam); botão afunda ao apertar; anel de foco azul para Tab; respeita "reduzir movimento"; cinza secundário mais escuro no tema claro (contraste 5:1); rótulos de avaliação maiores no celular; `ontouchstart` no `<body>` para o iPhone mostrar o toque | Sim (`css/style.css`, `index.html`, `sw.js`) |
| 07/12 | `2026-12-07-tabela-italico-valor-solto.patch` | Tabela em markdown: `*itálico*` e `***negrito itálico***` nas células sem asterisco cru; rótulo com o valor na linha de baixo ("(=) Resultado líquido" / "**9.100**") continua dentro do quadro (#790545) | Sim (`js/app.js`, `sw.js`) |
| 09/12 | `2026-12-09-pesos-trib-const-adm.patch` | Perfil SEFAZ: Dir. Tributário 16 → 11,2 (−30%); Constitucional 4 → 6,88 e Administrativo 4 → 5,92 (60/40 dos pontos tirados); contagem de inéditas redistribuída uma vez (v3) | Sim (`js/app.js`, `sw.js`) |
| 10/12 | `2026-12-10-sua-semana.patch` | Tela “Sua semana”: placar por disciplina semana a semana (com ⚑ nas mudanças de regra), assuntos que parecem resolvidos/pioraram/pedem teoria/nunca vistos, 1 decisão por semana com Sim/Não e leitura do estrategista (Claude, 1 chamada por semana). Ajustes que a decisão liga, todos desligados por padrão: memória longa do erro com check-up 🩺 de assunto recuperado (45 dias sem aparecer; 4 respostas espaçadas; 3 certas dobram o prazo para 90 e 180), mais assuntos novos numa disciplina por 14 dias, aviso de teoria da semana | Sim (`index.html`, `js/app.js`, `js/perfil.js`, `js/semana.js`, `sw.js`; depois do patch de 09/12). A leitura usa a função `/api/claude`, que a Netlify também tem |

## Como aplicar na Netlify

1. Fazer a Netlify ficar igual à Cloudflare nos arquivos do site (`index.html`, `js/`, `css/`, `leis/`),
   **sem** levar `functions/`, `_headers` nem o leitor de anotações, que dependem da Cloudflare.
   O jeito mais seguro é copiar esses arquivos da branch `cloudflare-pages` e tirar a linha
   `<script src="js/lei-anotacoes.js">` do `index.html`.
2. Na ordem da tabela, o patch de 21/11 entra por cima (`git apply ...patch`); se o contexto não bater,
   aplicar à mão: as mudanças estão comentadas no código com "(21/11)".
3. Subir o número do cache em `sw.js` (`questia-vNN`) acima do que estiver no ar.
4. Publicar só com crédito disponível na Netlify e com autorização do Anderson.
