# Cabeçalhos para colar na planilha

Cole cada linha na célula A1 da aba indicada (separado por tabulação, o Sheets distribui nas colunas).
Depois selecione cada aba inteira e use **Formatar → Número → Texto sem formatação**. Sem isso, o Google lê uma coluna que
mistura texto e número (como a Etapa) escondendo parte dos valores, e o painel conta errado.

**Candidaturas ativas**
```
Data	Empresa	Vaga	Status	Próxima ação	Prazo	Link	Observações	Etapa	Encontrada por	Valor pedido	Motivo da perda	Data (texto, para o painel)	Canal
```
Coluna M (e a L de "Todas as candidaturas"): deixe vazia. Com a data em texto `AAAA-MM-DD` na coluna A, o painel usa a
própria coluna A.

**Todas as candidaturas**
```
Data	Empresa	Vaga	Local	Faixa	Fonte	Link	Status	Observações	Motivo se pulada	Encontrada por	Data (texto, para o painel)
```

**Pendências**
```
Tarefa	Empresa / vaga	Urgência	Facilidade	Tempo	Prazo	Responsável	Status	Link / observação
```
Status que o painel entende como aberta: começando com `Aberta` ou `Pendente`. Fechada: `Feita`, `Cancelada`.
Responsável: `Você` ou `Claude`. Compromisso com hora: comece a tarefa com "Call", "Entrevista" ou "Reunião" e escreva o
prazo como `AAAA-MM-DD HH:MM`; ele aparece em "Próximas datas".

**Linha do tempo**
```
Data	Empresa	Vaga	Evento	Etapa	Canal	Observação	Data da candidatura
```
Eventos: Resposta, Teste ou vídeo, Case, 1ª entrevista, 2ª entrevista, Entrevista final, Oferta, Recusa, Encerrada.
