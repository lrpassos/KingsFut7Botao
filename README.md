<div align="center">

<img src="docs/banner.jpg" alt="Kings Fut7 Botão" width="100%">

<br><br>

### ☕ Cafezinho do Craque

Gostou do jogo? Pague um café por Pix, com o valor que quiser.

<img src="pix-qr.svg" width="180" alt="QR Code do Pix">

**Pix Copia e Cola:**

</div>

```text
00020126580014br.gov.bcb.pix01361d489809-2c6d-4cfd-b345-2b5568af098e5204000053039865802BR5925LUIZ ROGERIO P DOS SANTOS6014CRUZ DAS ALMAS62070503***6304EE59
```

<div align="center">

## [▶️ Jogar agora: kingsfut7botao.vercel.app](https://kingsfut7botao.vercel.app/)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge)
![JavaScript](https://img.shields.io/badge/JavaScript_puro-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

![Cartas](https://img.shields.io/badge/🃏_cartas_secretas-8-f0c04e?style=flat-square&labelColor=0a1626)
![Campos](https://img.shields.io/badge/🏟️_campos-8-35b6e6?style=flat-square&labelColor=0a1626)
![Times](https://img.shields.io/badge/👕_nomes_de_times-80-5be37d?style=flat-square&labelColor=0a1626)
![Dependências](https://img.shields.io/badge/📦_dependências-zero-ff8a1f?style=flat-square&labelColor=0a1626)

### Futebol de botão 7 contra 7, com cartas secretas, dado, bola em dobro e Matchball.

</div>

<br>

<img src="docs/partida.jpg" alt="Partida 7 contra 7 no campo preto" width="100%">

## ⚽ Como se joga

Puxe o botão para trás, como um estilingue, mire e solte. Seu time tem **até 3 toques** seguidos e, antes de chutar a gol, precisa avisar: **Prepare-se!** O adversário ganha 8 segundos para arrumar o goleiro.

> [!TIP]
> Quando a mira fica **vermelha**, o toque sai 20% mais forte. No **vermelho extremo**, 50%!

## ⏱️ A partida muda o tempo todo

```mermaid
flowchart TD
    A([0' · Começa 1×1<br>entra um por minuto]) --> B([5' · 7×7<br>cartas secretas])
    B --> C([17' · Bola em dobro<br>gol vale 2])
    C --> D([20' · O dado decide<br>1×1, 2×2 ou 3×3])
    D --> E([23' · 7×7<br>últimas cartas])
    E --> F{36' · Empate?}
    F -- Sim --> G([⚡ Shootouts])
    F -- Não --> H([👑 Matchball<br>até o minuto 41])
    H -- "Empatou no minuto 41" --> G
    style A fill:#35b6e6,color:#03202f
    style B fill:#24507a,color:#ffffff
    style C fill:#f0c04e,color:#1d1200
    style D fill:#6a22b8,color:#ffffff
    style E fill:#24507a,color:#ffffff
    style G fill:#c9182b,color:#ffffff
    style H fill:#12843f,color:#ffffff
```

Os minutos são do relógio do jogo. Na duração **Rápida**, são cerca de 3 minutos de bola rolando.

## 🃏 As 8 cartas secretas

Cada time recebe **3 cartas viradas para baixo**. Você só descobre qual é depois de virar, e ela vale na hora.

<img src="docs/cartas.jpg" alt="Uma carta virada e duas fechadas" width="100%">

| Carta | O que faz |
|---|---|
| ✌️ **Gol x2** | Seus gols valem 2 por 4 minutos |
| ⛔ **Suspensão** | O adversário perde 1 botão por 4 minutos |
| ⭐ **Jogador Estrela** | O botão brilha, toca 30% mais forte e o primeiro gol dele vale 2 |
| 🎯 **Pênalti** | Cobrança imediata |
| ⚡ **Shootout** | Você sai do meio-campo sozinho contra o goleiro |
| 🔄 **Pênalti Inverso** | O adversário cobra; se errar, o gol é seu |
| 👑 **Pênalti do Presidente** | Você cobra e depois o adversário responde. O nome do presidente é escolhido no menu; com 2 jogadores, cada time pode ter o seu |
| 🃏 **Coringa** | Escolha qualquer carta ou roube uma do adversário |

## 🏟️ Oito campos

<img src="docs/campos.jpg" alt="Os campos preto, verde, estádio, dourado, azul, roxo, vermelho e gelo" width="100%">

## 🏆 Campeonato

> 👕 **Antes de começar, escolha o seu time na primeira página**, no quadro **Seu time**. Depois toque em **🏆 Campeonato**: é com ele que você joga até o fim.

Oito times em 2 grupos, semifinal e final, cada jogo num campo diferente. Vitória vale **3 pontos**; nos shootouts, **2** para quem ganha e **1** para quem perde. O progresso fica salvo no aparelho.

<img src="docs/campeonato.jpg" alt="Tela do campeonato com os dois grupos" width="100%">

Os times são sorteados entre **80 nomes inventados**, com cores e desenho novos a cada sorteio.

## 📱 No celular

<img src="docs/celular.jpg" alt="Partida no celular em pé" width="230" align="right">

Funciona em pé ou deitado, no toque. Dá para jogar contra o computador, em 4 níveis, ou com 2 jogadores no mesmo aparelho.

**No computador, há atalhos:**

| Tecla | O que faz |
|:---:|---|
| <kbd>A</kbd> | Bola alta |
| <kbd>P</kbd> | Peteleco |
| <kbd>G</kbd> | Girar o goleiro |
| <kbd>V</kbd> | Posição do campo |
| <kbd>F</kbd> | Tela cheia |
| <kbd>Esc</kbd> | Pausar |

<br clear="right">

## 🛠️ Para quem gosta de código

Sem framework, sem compilação e sem biblioteca. **Rodar no computador:** baixe a pasta e dê dois cliques em `index.html`.

<details>
<summary><b>📁 Estrutura do projeto</b></summary>
<br>

| Arquivo | Função |
|---|---|
| `index.html` | Telas: menu, partida, cartas, dado, pausa e fim de jogo |
| `css/style.css`, `css/futuro.css` e `css/kings.css` | Visual base e as cores do Kings |
| `js/kings.js` | Fases, dado, cartas, cartões, shootouts e Matchball |
| `js/game.js` | Toques, faltas, bola parada, goleiro e controles |
| `js/campeonato.js` | Grupos, semifinal e final |
| `js/teams.js` | 80 nomes, sorteio, formações e camisa reserva |
| `js/physics.js` e `js/ai.js` | Física e computador |
| `js/render.js` | Desenho dos campos, botões e torcida |
| `js/audio.js` e `js/bateria.js` | Sons e bateria |
| `js/menu.js` | Menu |
| `js/presidente.js` | Nome dos presidentes |
| `js/cafe.js` e `pix-qr.svg` | Cafezinho do Craque (Pix) |
| `docs/` | Imagens deste README |

</details>

## 🤝 Entre para a torcida

O Kings Fut7 Botão é de graça, sem propaganda, e feito nas horas vagas por quem é apaixonado por futebol de botão. Se ele rendeu uma boa partida aí na sua casa, dá para ajudar o time a continuar em campo:

- ☕ **[Pague um cafezinho por Pix](#-cafezinho-do-craque)**, com o valor que quiser.
- 💬 **[Mande seu recado](https://forms.gle/ca8qq2F17KiicHVs6)**: ideia, elogio ou erro que apareceu. Não precisa de conta nem se identificar.
- 📣 **Chame um amigo para jogar**: é só mandar o link [kingsfut7botao.vercel.app](https://kingsfut7botao.vercel.app/).

Cada café vira carta nova, campo novo e menos bola na trave. **Valeu, craque!** 👑

---

<div align="center">

**Feito para quem cresceu jogando futebol de botão.** 💛

<sub>Projeto de fã, só para diversão. Times e nomes inventados, sem vínculo com ligas, clubes ou federações.</sub>

</div>
