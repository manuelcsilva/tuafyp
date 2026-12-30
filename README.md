# Teu Wrapped

Um site em React, TypeScript e Vite que lê um export do TikTok e cria cartões com estatísticas. O ZIP/JSON é processado no browser e não é enviado para um servidor.

## Arrancar o site

```bash
pnpm install
pnpm dev
```

## Como o código está organizado

```text
src/
├── components/
│   ├── ui/button.tsx       # Botão reutilizável no estilo shadcn do Focus
│   ├── UploadForm.tsx      # Escolha do ficheiro, estado e erros
│   ├── ExportTutorial.tsx  # Guia de export com screenshots otimizados
│   └── WrappedStory.tsx    # Stories 9:16, resumo e partilha/download
├── lib/
│   ├── tiktokExport.ts     # Abre o JSON ou encontra-o dentro do ZIP
│   └── calculateWrapped.ts # Lê as secções e calcula as métricas
├── types/tiktok.ts        # Tipos dos resultados que a interface recebe
├── i18n/translations.ts   # Dicionário tipado de textos PT-PT e EN
├── App.tsx                # Junta a página de entrada e o Wrapped
└── main.tsx               # Ponto de entrada do React
```

O caminho principal dos dados é:

```text
Ficheiro → readTikTokExport → calculateWrapped → WrappedStory → imagem PNG
```

`readTikTokExport` só trata de ler o ficheiro. `calculateWrapped` só trata de estatísticas. Assim, a interface não precisa de conhecer a estrutura interna do export para mostrar os cartões.

## Tutorial e partilha

O guia da página inicial usa os oito prints em `public/tutorial`. Os originais ficam em `assets/tutorial` para edição local; o `.gitignore` mantém esses originais fora do GitHub e deixa as versões otimizadas do site incluídas.

A pasta `exemplo` também fica local: contém um export pessoal e não deve ser publicado no GitHub.

Cada cartão usa proporção 9:16. O último reúne os números principais num único resumo. Em telemóveis compatíveis, **Partilhar no telemóvel** abre o menu nativo de partilha; se TikTok aparecer, a pessoa escolhe a app e continua para Story dentro do TikTok. **Guardar imagem** fica disponível como alternativa.

## Traduções

Os textos da interface ficam em `src/i18n/translations.ts`. Para adicionar um idioma, cria uma entrada seguindo o tipo `Locale` e completa as mesmas chaves. A lista `tutorialSteps` mantém títulos e instruções de cada passo juntos. A escolha de idioma no cabeçalho também atualiza o atributo `lang`, o título e a descrição da página.

No leitor, os cartões avançam sozinhos, o toque nas metades do ecrã volta/avança e manter o dedo pressionado pausa o temporizador. Há também botões de pausa e navegação para teclado e pessoas que preferem movimento reduzido.

## Como é calculado o tempo

O histórico guarda momentos em que um vídeo foi visto, não a duração exata de cada sessão. O Wrapped ordena esses momentos, soma cada intervalo até ao máximo de 5 minutos e ignora intervalos acima de 30 minutos. O resultado é apresentado como estimativa.

As estatísticas usam o ano mais recente que aparece em visualizações, gostos ou mensagens. O cartão de conversa conta mensagens por conversa nesse ano, sem mostrar o texto das mensagens.

As estatísticas adicionais agrupam as visualizações por dia, mês e hora local, calculam dias ativos, sequências consecutivas e visualizações entre a meia-noite e as 06:00.

A música é uma faixa ambiente original sintetizada no browser com Web Audio depois de a pessoa carregar no botão de música. Não há ficheiro de áudio nem pedido de rede; o botão desliga a faixa.

Antes de publicar, troca o placeholder `https://teu-dominio.pt` em `src/config/site.ts` pelo domínio público. Esse valor alimenta o URL do resumo PNG, o canonical e os dados estruturados WebSite.

## Pesquisa Google

A landing page tem título e descrição com a expressão “TikTok Wrapped”, texto explicativo visível, `robots.txt` e dados estruturados `WebSite` para sugerir TuaFYP como nome do site. Depois de publicar no domínio final, verifica-o no Google Search Console e pede a indexação da página inicial. A posição e o nome que aparecem na pesquisa são decididos pelo Google e não podem ser garantidos pelo código.

## Privacidade e anúncios

O ficheiro fica apenas em memória no browser e não é guardado em `localStorage`. O espaço de publicidade é só uma reserva visual: não há rede de anúncios nem script de tracking configurado.
