<p align="center">
  <img src="public/raivolt-logo.png" alt="Logo do Raivolt" width="450">
</p>

<p align="center">
  <strong>Um jogo multiplayer inspirado nos clássicos de arena com cargas, visual pixelado e partidas rápidas para até quatro jogadores.</strong>
</p>

---

## 🎮 Sobre o Projeto

O **Raivolt** é um protótipo de jogo online em tempo real. Crie uma sala, compartilhe o código com seus amigos e dispute para ser o último sobrevivente.

As vagas livres são preenchidas automaticamente por **bots inteligentes** capazes de navegar pelo mapa, destruir caixas, fugir de descargas e enfrentar outros jogadores.

### ⚙️ Arquitetura de Rede
* **Servidor Autoritativo:** O servidor controla a partida por completo e valida movimentos, colisões, cargas e descargas para evitar trapaças.
* **Previsão no Cliente (Client-side Prediction):** O cliente usa previsão visual limitada para manter o personagem responsivo e sem atrasos, sem perder a sincronização online.

---

## ✨ Principais Recursos

- 🌐 **Salas Online:** Criação de partidas privadas com código compartilhável.
- 🤖 **Bots Avançados:** IA com planejamento de rotas, previsão de descargas e fuga segura.
- 🎲 **Mapas Randômicos:** Arena e distribuição de caixas geradas aleatoriamente a cada rodada.
- 🧱 **Mecânicas Clássicas:** Movimento pixel-perfeito de casa em casa (estilo 16 bits) e reação em cadeia de cargas.
- 🎨 **Pixel Art:** Personagens, arenas, menus, contagem regressiva e telas de vitória totalmente animados.
- 📱 **Controles Híbridos:** Suporte completo para teclado e dispositivos com tela sensível ao toque.
- 🔌 **Tempo Real:** Comunicação via WebSocket usando arquitetura autoritativa.
- ⏱️ **Dois Modos:** Raivolt clássico (1:30, sem itens) e Raivolt Overdrive (3:00, power-ups e Sudden Death).
- 💥 **Dez Power-ups:** Alcance elétrico, Carga, Patins, Controle Remoto, Luva, Chute, Passagem de Carga, Passagem de Bloco, Colete e Alta Tensão.
- ⏭️ **Introdução flexível:** Pule a apresentação imediatamente ou reveja-a pelo menu principal.
- ⚡ **Movimento responsivo:** Predição, reconciliação e renderização revisadas para reduzir travamentos sem abrir mão do servidor autoritativo.

---

## 🕹️ Controles

| Ação | Teclado | Telas Touch |
| :--- | :--- | :--- |
| **Movimentar** | `WASD` ou Setas Direcionais | Direcional na Tela |
| **Colocar Carga** | `Espaço` | Botão Virtual |
| **Detonar Carga Remota** | `E` | Botão Remoto |
| **Arremessar com a Luva** | `Q` | Botão Luva |

> **Objetivo:** Sobreviver às descargas, eliminar seus oponentes e ser o último jogador vivo na arena!

---

## 🛠️ Tecnologias Utilizadas

- **Linguagem:** JavaScript moderno com módulos ES.
- **Backend:** Node.js, Express e biblioteca `ws` (WebSockets).
- **Frontend:** HTML5 Canvas 2D para renderização de alta performance.
- **Ferramental:** Vite para desenvolvimento ágil e build de produção.
- **Testes:** Módulo nativo `node:test` (sem dependências externas de teste).

---

## 🚀 Como Executar Localmente

### Pré-requisitos
* Node.js `22.13` ou superior.
* pnpm `11` ou superior.

### 1. Clonar e Instalar
```bash
# Clone o repositório
git clone https://github.com/luasoftempower/bomberman-challenge.git

# Acesse a pasta do projeto
cd bomberman-challenge

# Instale as dependências
pnpm install
```

### 2. Iniciar em Modo de Desenvolvimento
```bash
pnpm dev
```
Após iniciar, abra **[http://localhost:3000](http://localhost:3000)** no seu navegador.

---

## 🐳 Executando com Docker

Se preferir rodar o projeto em um ambiente isolado via Docker, utilize os comandos abaixo:

```bash
# Construir a imagem do container
docker build -t raivolt .

# Executar o container
docker run --rm -p 3000:3000 -e PUBLIC_ORIGIN=http://localhost:3000 raivolt
```

---

## Pontuação e rankings

Cada bloco destruído pela sua bomba vale 10 pontos, cada power-up coletado vale 25 e cada rival eliminado pela sua bomba vale 100. A classificação de fim de partida inclui humanos e bots e ordena pelos pontos da rodada. O último sobrevivente continua vencendo a partida e ganhando o troféu.

O ranking global no rodapé mostra os cinco melhores recordes individuais. Cada recorde é a maior pontuação que o jogador fez em uma única partida. Para participar, informe o mesmo e-mail ao criar ou entrar em uma sala, em qualquer navegador. Jogadores sem e-mail continuam participando do ranking local da rodada.

O servidor usa HMAC do e-mail normalizado para identificar recordes sem armazenar o endereço. Configure `LEADERBOARD_SECRET` com um segredo aleatório forte e mantenha o mesmo valor entre reinícios e implantações; trocar o segredo impede a associação com os recordes já salvos. Gere um valor com `node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('hex'))"`. O ranking público exibe o apelido usado na partida do recorde. O e-mail não é confirmado, então o ranking é casual e não comprova a identidade do jogador.

O ranking global começa com quatro entradas demonstrativas marcadas como “Exemplo”. Elas saem da lista à medida que pontuações maiores ocupam as cinco vagas.

O servidor grava o ranking em `data/leaderboard.sqlite`. Em produção, configure `LEADERBOARD_DIR` para apontar para um diretório gravável em um volume persistente, fora dos diretórios públicos. No Render, o plano gratuito usa armazenamento efêmero e perde os dados locais quando o serviço reinicia ou é reimplantado.

## 🧪 Testes e Build de Produção

### Rodar Testes Automatizados
```bash
pnpm test
```

### Gerar e Executar o Build de Produção
```bash
# Compilar o frontend e preparar os arquivos
pnpm build

# Iniciar o servidor de produção
pnpm start
```

> 💡 O projeto já inclui um arquivo `render.yaml` pronto para implantação automática na plataforma **Render**.

---

## 📂 Estrutura do Projeto

```text
├── client/          # Interface, controles, Canvas e animações visuais
├── public/          # Assets estáticos (logos, avatares e sprites)
├── server/          # Servidor HTTP, WebSocket e gerenciamento de salas
├── shared/          # Regras de negócio, constantes e a IA dos bots
└── test/            # Suíte de testes (salas, física, cargas e IA)
```

---

## 🌐 Idiomas (ST-16)

O jogador pode alternar entre **Português e Inglês** sem recarregar a página ou reiniciar a partida. O controle aparece na abertura, no menu principal, no lobby, na partida e no resultado.

A ideia é deixar essa escolha fácil de encontrar: no computador, basta clicar no idioma ao lado do nome; no celular, a opção fica dentro de um menu pequeno para ocupar menos espaço. A troca muda os textos da interface, mas mantém o que o jogador já digitou.

- **Desktop (acima de 680px):** um botão arredondado em formato de pill mostra a bandeira e o nome do idioma atual, **Português** ou **English**. Um clique alterna o idioma diretamente.
- **Mobile (até 680px):** o botão quadrado de três traços abre um painel compacto com a opção de idioma. As linhas se transformam em X ao abrir.
- **Bandeiras em pixel art:** Brasil para Português e Estados Unidos para Inglês, mantendo a identidade visual do jogo.
- **Preferência persistida:** o idioma escolhido é salvo na chave `blast-language` do `localStorage` e recuperado nas próximas visitas.
- **Atualização imediata:** textos, dicas e rótulos acessíveis acompanham a troca; nomes de jogadores, códigos de sala e valores digitados são preservados.
- **Navegação por teclado:** no mobile, Esc fecha o painel e devolve o foco ao botão. As opções ocultas não recebem foco. Ao alternar entre os tamanhos de tela, o painel fecha e o foco passa ao controle visível, se estava no menu.

### Organização do código

Os dicionários e a lógica de tradução continuam separados da interface. A página inicial foi dividida em componentes menores, com HTML indentado, para facilitar a leitura e a manutenção.

| Arquivo | Responsabilidade |
| --- | --- |
| `client/i18n/pt.js` e `client/i18n/en.js` | Textos dos dois idiomas, identificados pelas mesmas chaves. |
| `client/i18n/index.js` | Tradução, atualização dos textos e persistência da preferência. |
| `client/settings-menu.js` | Pill do desktop, menu mobile e eventos de abertura e fechamento. |
| `client/settings-menu.css` | Aparência dos controles, animações e regras responsivas. |
| `client/components/landing.js` | Composição da página inicial: cabeçalho, perfil, formulário de sala, arte e rodapé. |
| `client/components/menu-intro.js` | Marcação da abertura e sequência das animações. |
| `client/components/brand.js` | Logo reutilizado nas telas. |
| `client/utils/html.js` | Escape de caracteres especiais antes da inserção de valores no HTML. |
| `client/utils/format-time.js` | Formatação do tempo da partida. |
| `client/main.js` | Integração dos componentes com os eventos, as salas e o estado do jogo. |

O mesmo conteúdo do botão de criar sala é reutilizado na montagem inicial e na recuperação após um erro. O utilitário de escape de HTML também é compartilhado, evitando duplicação entre a interface e as traduções.

Veja o [guia do sistema de idiomas](client/i18n/README.md) para entender o fluxo e adicionar traduções.

Os [prints comentados da ST-16](docs/evidencias/st-16/README.md) mostram como a página inicial, o perfil, a abertura e o controle de idioma foram organizados. Os arquivos também têm comentários em português explicando as decisões e o papel de cada parte.

### Como conferir os ajustes

1. Execute `pnpm dev` e abra [localhost:3000](http://localhost:3000).
2. Na página inicial, digite um nome e um código de sala. No desktop, clique na pill e confira a troca dos textos sem alteração dos campos.
3. Use a visualização responsiva do navegador com largura de 390px. Abra o menu de três traços e alterne o idioma pelo painel.
4. Recarregue a página e confira se o idioma escolhido foi mantido.
5. Crie uma sala e verifique a troca no lobby, preservando o nome do jogador e o código da sala.

Na validação local dos ajustes da revisão, os **55 testes automatizados passaram**, o **build de produção foi concluído** e os fluxos de desktop, mobile, teclado e criação de sala foram conferidos no navegador. O teste de chaves de tradução também verifica os componentes extraídos.

## ⏭️ Introdução e estabilidade (ST-18)

A ST-18 adiciona o atalho **Pular intro**, a opção **Rever intro**, impede que
personagens eliminados continuem respondendo à predição local e otimiza o ciclo
de renderização, reconciliação e atualização do HUD. Também corrige o deslocamento
da página ao sair do lobby para a partida.

Consulte o [README visual da ST-18](docs/evidencias/st-18/README.md) para ver os
prints, a explicação técnica, os testes automatizados e o roteiro de validação
manual.

## 📈 Estado Atual e Contribuições

Este projeto é um **protótipo jogável em desenvolvimento ativo**. Sugestões, relatórios de bugs, testes de estresse e contribuições via Pull Requests são extremamente bem-vindos!

---

## 📄 Licença

Consulte o arquivo [LICENSE](LICENSE) para conhecer os termos de uso e direitos autorais do projeto.

## Identidade visual e release

Consulte o [guia de identidade e checklist de marca](docs/ST-19-identidade.md) antes de cada release pública.
