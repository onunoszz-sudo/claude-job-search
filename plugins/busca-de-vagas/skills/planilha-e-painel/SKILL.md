---
name: planilha-e-painel
description: Estrutura da planilha de candidaturas (abas, colunas, etapas 1 a 6, regra de processo parado) e o painel web opcional que lê essa planilha. Use quando o usuário disser "monta minha planilha de candidaturas", "registra essa candidatura", "atualiza o painel", "quero ver quantas candidaturas avançaram", ou quando outra skill precisar registrar ou ler o andamento.
---

# Planilha e painel

A planilha é a memória da busca. Duas opções: **Google Sheets** (recomendado, com o conector do Google
Sheets) ou **CSV local** em `busca/candidaturas.csv` com as mesmas colunas.

## Abas
| Aba | Para quê |
|---|---|
| **Candidaturas ativas** | uma linha por processo (empresa + vaga). É a aba principal |
| **Todas as candidaturas** | histórico de tudo que foi avaliado: enviadas, puladas (com o motivo), pendentes |
| **Pendências** | tarefas do usuário (vídeo, teste, CAPTCHA, conta, decisão) e o que o Claude está aguardando |
| **Linha do tempo** | uma linha por evento (resposta, teste, 1ª entrevista, oferta, recusa...) |

Colunas e modelo completo: `modelos/colunas.md`. Para criar a planilha, abra um Google Sheets novo,
crie as 4 abas e cole os cabeçalhos do modelo.

## Candidaturas ativas (colunas)
A Data · B Empresa · C Vaga · D Status · E Próxima ação · F Prazo · G Link · H Observações · I Etapa ·
J Encontrada por · K Valor pedido · L Motivo da perda · M (coluna de apoio, não escrever) · N Canal.

- **Etapa (coluna I):** `Candidatada`, `1` teste ou vídeo, `2` 2º teste ou case, `3` 1ª entrevista,
  `4` 2ª entrevista, `5` entrevista final, `6` oferta, `Recusada`, `Encerrada`, `Pausada`, `Sem retorno`.
- **Status (coluna D):** sempre com data: "Enviada 12/11", "Entrevista feita 18/11", "Recusada 20/11".
- **Valor pedido (coluna K):** comece com `INFORMADO:` (já disse à empresa; repetir igual) ou `A SUGERIR:` (ainda
  não disse). Sempre com horas por semana e valor mensal.
- **Canal (coluna N):** `Direto` (empresa-cliente), `Recrutadora` (intermediadora que anuncia vagas de vários clientes), `Volume`
  (plataformas que recebem muitas candidaturas). Serve para saber de onde vêm as conversas.
- Datas em formato `AAAA-MM-DD`, com a coluna em texto sem formatação (evita o Sheets confundir dia e mês).
- Recusa precisa da palavra "Recusada" na Etapa ou no Motivo; senão o painel conta como "Sem retorno".
- Não escreva "etapa final" ou "entrevista final" se ela não aconteceu: o painel lê esse texto.
- Mesma vaga em duas linhas: escreva "Duplicada" no Status da segunda e limpe a Etapa dela.
- Preencher o Motivo da perda (coluna L) encerra o processo no painel.
- Nunca coloque telefone, e-mail pessoal ou documentos na planilha.

## Registrar uma candidatura
1. Adicione uma linha em **Candidaturas ativas** (append nas colunas A a L, depois a coluna N da nova linha).
2. Adicione a vaga em **Todas as candidaturas** se ainda não estiver.
3. Se virou tarefa do usuário, adicione em **Pendências**.
4. Ao registrar um evento, adicione uma linha em **Linha do tempo**.

## Regra de processo parado
Processo sem nenhuma data nova nos últimos **15 dias** (data da candidatura ou datas escritas em Status,
Próxima ação ou Prazo) e sem compromisso futuro vira **Sem retorno**. Se a empresa responder, escreva o novo
status com data e o processo reabre.

## Painel (opcional)
A pasta `painel/` é um site pequeno, feito para o celular, que lê a planilha pelo endereço público de leitura do
Google (gviz). Três abas: **Hoje** (números do período, o que precisa de você, processos ativos, próximas datas,
meta da semana), **Processos** (ativos, esperando, encerrados, com busca) e **Funil** (conversão por etapa, por
canal e tempo médio).
1. Na planilha: Compartilhar → "Qualquer pessoa com o link pode ver". **Pense antes**: o painel só
   mostra o que está na planilha, e por isso a planilha não deve ter dados pessoais.
2. Copie a pasta `painel/` para o seu projeto. No começo de `app.js`, troque `COLE_AQUI_O_ID_DA_PLANILHA` pelo ID (o trecho entre `/d/` e `/edit` do endereço)
   e ajuste `META_SEMANA`.
3. Abra `index.html` no navegador, ou publique a pasta de graça (Cloudflare Pages, Netlify, GitHub Pages) e adicione à
   tela inicial do celular. O arquivo `_headers` pede aos buscadores para não indexar (vale no Cloudflare e no Netlify),
   mas quem tiver o link consegue abrir.
   Se não quiser deixar a planilha com link público, não use o painel: peça ao Claude um resumo dos
   números na conversa (o painel só lê planilhas com link público).
4. Logos são opcionais: salve a imagem em `painel/logos/` e registre em `LOGOS`, no `app.js`. Sem logo, aparece a inicial.
   Ao mudar qualquer arquivo de um painel já publicado, troque o nome do cache em `sw.js`; senão o celular segura a versão antiga.
5. Na aba **Pendências**, escreva `Você` na coluna Responsável para tarefas suas e `Claude` para o que ele está aguardando. O painel só mostra as que não
   são do Claude. Marque `Feita` ao resolver, senão a lista envelhece.
6. Etapas e contagens do painel seguem a coluna **Etapa**; mantenha-a atualizada depois de cada call.
