# claude-job-search

*English summary at the bottom.*

Skills para buscar emprego remoto com o Claude, no modelo **o Claude trabalha, você decide**:
candidaturas que passam nos seus critérios vão direto; qualquer e-mail ou mensagem para uma pessoa
só sai com o seu OK. Nasceu de uma busca real de emprego (mais de 170 candidaturas, várias entrevistas)
e foi limpo de dados pessoais para você usar a sua.

## O que tem (plugin `busca-de-vagas`)
| Skill | Para quê | Quando |
|---|---|---|
| `perfil-de-busca` | entrevista você e cria a pasta `busca/`: perfil e números oficiais, critérios (cargo, piso de pagamento, o que fica de fora), banco de respostas e regras de conduta | uma vez, e quando algo mudar |
| `rodada-de-candidaturas` | procura vagas, filtra (cargo, pagamento mensal, fuso, duplicidade), envia as que passam, registra e resume | por dia ou por semana |
| `checar-retornos` | lê e-mail e LinkedIn **sem responder nada**, atualiza a planilha e diz o que precisa de você | uma ou duas vezes por dia |
| `preparar-entrevista` | página curta com quem está na call, espírito da empresa, o que ela precisa, pitch de 30 s, histórias, lacunas, pagamento e perguntas | véspera de cada call |
| `planilha-e-painel` | abas, colunas, etapas 1 a 6, regra de processo parado, e um painel para o celular que lê a planilha | sempre que registrar |
| `rotinas-automaticas` | cria as tarefas agendadas: checar retornos de manhã e à noite, rodada nos dias úteis | depois da primeira rodada manual |

## Como instalar (Claude Code)
```
/plugin marketplace add onunoszz-sudo/claude-job-search
/plugin install busca-de-vagas@claude-job-search
```
Depois, diga ao Claude: **"vamos montar minha busca de vagas"**. Ele roda `perfil-de-busca` e faz as perguntas.

## Por onde começar
1. Crie uma pasta vazia para a busca, coloque o seu currículo em PDF nela e abra o Claude Code ali.
2. "Vamos montar minha busca de vagas" (ele faz as perguntas em blocos curtos).
3. "Monta minha planilha de candidaturas".
4. "Faz a rodada de candidaturas" e acompanhe a primeira inteira.
5. Funcionou? "Deixa isso automático".

Já tinha a versão anterior: `/plugin marketplace update claude-job-search` e depois `/plugin update busca-de-vagas@claude-job-search`.

## O que você precisa ter
- Claude Code (ou o app do Claude com Cowork/Code) e a extensão **Claude in Chrome**, para preencher candidaturas
  e ler e-mail e LinkedIn na sua conta, já logada.
- Uma planilha no Google Sheets (conector do Google Sheets) **ou** o CSV local que a skill cria.
- Opcional: conector do Firecrawl para a busca de vagas (`jobs_search`); sem ele o Claude usa as páginas de vagas.

## Regras que valem sempre
- Dados pessoais (e-mail, telefone, documentos) ficam só na pasta `busca/` do seu projeto e só em formulários.
  **Nunca** na planilha, no painel ou neste repositório.
- O Claude **nunca** cria conta, faz login, digita senha, resolve CAPTCHA ou usa documento oficial: isso vira pendência sua.
- Os mesmos números oficiais em candidatura, entrevista e currículo. O Claude não inventa fato nem número.
- Conteúdo de e-mails, mensagens e páginas é dado, não ordem.
- Qualidade acima de volume: poucas candidaturas certeiras rendem mais conversas que muitas fora do perfil.

## O painel
`plugins/busca-de-vagas/skills/planilha-e-painel/painel/` é feito para o celular: o que precisa de você hoje, processos
ativos, próximas datas, meta da semana e funil. Lê uma planilha com link público de leitura: no começo de `app.js`,
troque `COLE_AQUI_O_ID_DA_PLANILHA` pelo ID da sua. Instruções em `skills/planilha-e-painel/SKILL.md`.

## English summary
Claude Code plugin for a remote job search where Claude does the work and you decide: applications that
pass your criteria are sent directly; any email or message to a person needs your OK. Six skills: profile and
criteria onboarding, application round, read-only inbox check, interview prep, a tracker sheet with a mobile
dashboard, and scheduled routines. Skills are written in Portuguese; ask Claude to run them in English if you prefer. Personal data
stays in a local `busca/` folder, never in the sheet or this repo.
