---
name: perfil-de-busca
description: Onboarding da busca de emprego - entrevista o usuário e cria a pasta busca/ com perfil (fatos e números oficiais), critérios (cargos, piso de pagamento, o que fica de fora), banco de respostas e regras de conduta. Todas as outras skills leem esses arquivos. Use quando o usuário disser "vamos montar minha busca de vagas", "configurar o perfil", "meus critérios de vaga", "primeira vez usando a busca de emprego", "mudou meu piso de salário" ou quando outra skill não achar a pasta busca/.
---

# Perfil de busca

Tudo que as outras skills precisam saber sobre você fica em **uma pasta `busca/` no seu projeto**
(nunca neste repositório). Esta skill cria e mantém essa pasta.

## Quando rodar
- Primeira vez: cria os 4 arquivos a partir de `modelos/`.
- Depois: quando o piso de pagamento, os cargos aceitos ou os números oficiais mudarem.
  Registre a data da mudança no próprio arquivo.

## Como conduzir
Faça as perguntas em blocos de 3 a 5, uma conversa curta, sem formulário gigante. Não invente nada:
campo que o usuário não souber fica como `A PREENCHER` e as skills avisam quando precisarem dele.

**Bloco 1: quem é você**
- Nome para formulários, e-mail e telefone **para formulários** (nunca vão para planilha), cidade e fuso.
- Links: LinkedIn, portfólio, vídeo ou áudio de apresentação (se tiver), caminho do currículo em PDF.
- Idiomas e nível, escolaridade, disponibilidade para começar, tipo de contrato aceito (CLT, PJ, contractor).

**Bloco 2: o que você faz**
- Cargo-alvo exato (a mesma palavra que aparece nos anúncios) e variações aceitas.
- Anos de experiência, ferramentas, tamanho das contas ou do trabalho que já tocou.
- 2 a 4 **casos com números reais** (antes → depois, período, o seu papel). Estes viram os
  "números oficiais": todas as respostas repetem as mesmas palavras e valores. Número solto em
  entrevista diferente da candidatura é o que mais derruba credibilidade.
- O que você **não** sabe ou nunca fez (lacunas honestas, com a ponte "o mais perto que tenho é...").

**Bloco 3: o que você aceita**
- Piso de pagamento mensal em dólar (e em reais, se quiser), meta de pagamento, e quantas horas por semana.
- Cargos que aceita e os que não aceita (gestão? vendas? cargo de entrada?).
- Fuso, regime (remoto, híbrido), países aceitos, idioma da vaga.
- Setores que quer, setores que evita.
- Quantas candidaturas por semana (qualidade acima de volume: comece com 10).

**Bloco 4: conduta**
- Candidaturas dentro dos critérios podem ser enviadas sem pedir OK? (padrão: sim)
- E-mails e mensagens para pessoas: sempre com OK (padrão e recomendação).
- Contas, senhas, CAPTCHA, documentos oficiais: sempre com você (nunca com o Claude).

## O que sai
`busca/perfil.md`, `busca/criterios.md`, `busca/respostas.md`, `busca/regras.md`, mais
`busca/candidaturas.csv` se você não for usar Google Sheets (veja `planilha-e-painel`).
Mostre os arquivos ao usuário e peça correções antes de seguir. Depois ofereça, nesta ordem: montar a planilha
(`planilha-e-painel`), fazer a primeira rodada juntos (`rodada-de-candidaturas`) e só então automatizar
(`rotinas-automaticas`).

## Regras
- Dados pessoais só em `busca/` e só em formulário. Nunca em planilha, painel ou repositório.
- Números oficiais mudam só por decisão do usuário, nunca porque uma resposta ficou melhor com outro número.
- Se o usuário contou um número diferente numa conversa, avise e peça para escolher o oficial.
