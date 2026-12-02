# Cabeçalhos para colar na planilha

Cole cada linha na célula A1 da aba indicada (separado por tabulação, o Sheets distribui nas colunas).

**Candidaturas ativas**
```
Data	Empresa	Vaga	Status	Próxima ação	Prazo	Link	Observações	Etapa	Encontrada por	Valor pedido	Motivo da perda	Data (texto, para o painel)	Canal
```
Coluna M: fórmula de apoio que converte a data da coluna A em texto `AAAA-MM-DD`. Na célula M2, algo como
`=ARRAYFORMULA(IF(A2:A="","",TEXT(A2:A,"yyyy-mm-dd")))`. Não escreva nessa coluna.

**Todas as candidaturas**
```
Data	Empresa	Vaga	Local	Faixa	Fonte	Link	Status	Observações	Motivo se pulada	Encontrada por	Data (texto, para o painel)
```

**Pendências**
```
Tarefa	Empresa / vaga	Urgência	Facilidade	Tempo	Prazo	Responsável	Status	Link / observação
```
Status que o painel entende como aberta: começando com `Aberta` ou `Pendente`. Fechada: `Feita`, `Cancelada`.

**Linha do tempo**
```
Data	Empresa	Vaga	Evento	Etapa	Canal	Observação	Data da candidatura
```
Eventos: Resposta, Teste ou vídeo, Case, 1ª entrevista, 2ª entrevista, Entrevista final, Oferta, Recusa, Encerrada.
