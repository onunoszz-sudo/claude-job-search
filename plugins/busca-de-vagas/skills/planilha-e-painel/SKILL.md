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
- Datas em formato `AAAA-MM-DD` (evita o Sheets confundir dia e mês).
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
`painel/index.html` é uma página única que lê a planilha pelo endereço público de leitura do Google
(gviz). Mostra números gerais, quantos avançaram, processos ativos com filtro, pendências e funil.
1. Na planilha: Compartilhar → "Qualquer pessoa com o link pode ver". **Pense antes**: o painel só
   mostra o que está na planilha, e por isso a planilha não deve ter dados pessoais.
2. Em `painel/index.html`, troque `COLE_AQUI_O_ID_DA_PLANILHA` pelo ID (o trecho entre `/d/` e `/edit` do endereço).
3. Abra o arquivo no navegador, ou publique de graça (Cloudflare Pages, Netlify, GitHub Pages).
   Se não quiser deixar a planilha com link público, não use o painel: peça ao Claude um resumo dos
   números na conversa (o painel só lê planilhas com link público).
4. Crie também as abas **Análise das vagas** e **Projeções**, vazias (só uma linha de cabeçalho). O painel tenta ler as duas e mostra aviso se não existirem.
5. Na aba **Pendências**, escreva `Você` na coluna Responsável para tarefas suas e `Claude` para o que ele está aguardando. O painel separa as duas listas por isso.
6. Etapas e contagens do painel seguem a coluna **Etapa**; mantenha-a atualizada depois de cada call.
