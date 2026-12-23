---
name: rotinas-automaticas
description: Deixa a busca de emprego rodando sozinha em horários fixos - cria duas tarefas agendadas (checar retornos duas vezes por dia e rodada de candidaturas nos dias úteis) com teto semanal, data de término e regras de segurança. Use quando o usuário disser "deixa isso automático", "roda todo dia", "agenda a rodada", "rotina de candidaturas", "checa meus processos de manhã e à noite", "pausa as rotinas".
---

# Rotinas automáticas

Duas tarefas agendadas. Só crie depois que a pasta `busca/` existir e o usuário tiver acompanhado
**pelo menos uma rodada manual** do começo ao fim: a rotina repete o que os critérios mandam, inclusive os erros.

| Tarefa | Quando (sugestão) | O que faz | Modelo do prompt |
|---|---|---|---|
| `checar-retornos` | todo dia, 08:00 e 18:00 | lê e-mail e LinkedIn, atualiza a planilha, resume | `modelos/checar-retornos.md` |
| `rodada-de-candidaturas` | dias úteis, 10:30 | busca, filtra, envia até o teto, registra | `modelos/rodada-de-candidaturas.md` |

Uma rodada por dia costuma bastar: vagas novas boas são poucas, e duas rodadas repetem quase a mesma lista.

## Como criar
1. Pergunte: horários, teto de envios por rodada e por semana, e **data de término** (toda rotina tem uma).
2. Preencha os `<...>` dos modelos e mostre o texto final ao usuário.
3. Crie as tarefas no app do Claude (aba Code): peça "cria uma tarefa agendada local" ou use
   **Scheduled** (ou **Routines**) → **New task** → **Only on this computer**, com a pasta do projeto onde está `busca/`.
   Dois horários por dia no modo Custom: `0 8,18 * * *`. Dias úteis às 10:30: `30 10 * * 1-5`.
4. Clique em **Run now** uma vez com o usuário por perto, para aprovar as permissões que a tarefa vai pedir.

## O que o usuário precisa saber
- Tarefa local só roda com **o app aberto e o computador acordado**. Se perder o horário, roda uma vez quando voltar.
- Precisa do Chrome aberto, com a extensão conectada e as contas logadas. Tarefa na nuvem não serve: não enxerga o
  seu navegador nem a pasta `busca/`.
- Cada rodada gasta do limite do seu plano. Se o limite acabar no meio, a rodada para: confira a planilha na próxima.
- A mesma tarefa **nunca** fica ligada em dois computadores: enviaria em dobro.

## Regras das rotinas
- Valem todas as regras de `busca/regras.md`. Sem ninguém olhando, dúvida vira **pendência**, nunca envio.
- Antes de enviar, reler a planilha: o usuário (ou outra rodada) pode ter enviado a mesma vaga há uma hora.
- Zero envios é resultado aceitável. Nunca afrouxar critério para "bater a meta".
- Para pausar: desligue a tarefa na página dela. Não apague; assim o histórico fica.
