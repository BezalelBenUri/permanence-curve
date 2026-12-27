import { useLanguage } from "./text";

const PAPER = "https://periodicos.furg.br/vetor/article/view/185";
const FILTER = "https://files.abrhidro.org.br/Eventos/Trabalhos/149/ABRH240.pdf";
const PAPER_TITLE = "O nível médio do mar: uma realidade física ou um critério de engenharia?";

export function Guide() {
  return useLanguage() === "pt" ? <Portuguese /> : <English />;
}

function English() {
  return (
    <article className="method">
      <h1>One average does not show how high the sea gets, or how often</h1>
      <div className="columns">
        <section>
          <h2>The problem</h2>
          <p>
            A quay, a drain or a sea wall is often planned around mean sea level. But wind and storms can hold the sea well
            above it for days. The average hides that.
          </p>
          <h2>The idea</h2>
          <p>
            Claudio Freitas Neves of COPPE/UFRJ proposed the permanence curve as a guide for engineers in{" "}
            <a href={PAPER} lang="pt">{PAPER_TITLE}</a> (2005). It shows the share of time the sea stays above any height.
            His example covered about one year at one place. This app draws it for whole decades, along the coast of Brazil.
          </p>
        </section>
        <section>
          <h2>The steps</h2>
          <ol>
            <li><strong>Collect</strong> hourly sea levels from the University of Hawaii Sea Level Center.</li>
            <li><strong>Check</strong> each file, and mark sudden jumps between years.</li>
            <li>
              <strong>Remove the daily tide</strong> with a Thompson filter, using the settings of{" "}
              <a href={FILTER}>Kalil and Neves</a>.
            </li>
            <li><strong>Count</strong>, for each decade, the share of hours above every height.</li>
          </ol>
          <h2>The limits</h2>
          <ul>
            <li>It does not prove that the sea is rising. If the land sinks, the sea appears to rise.</li>
            <li>Each gauge has its own zero, so heights in metres cannot be compared between gauges.</li>
            <li>The records cover different years, so the whole-coast view mixes periods.</li>
            <li>Tide and waves come on top of these heights. Not for navigation or design use.</li>
          </ul>
        </section>
      </div>
      <p className="note">Map outline: Natural Earth. Built by Augustus Inyang.</p>
    </article>
  );
}

function Portuguese() {
  return (
    <article className="method">
      <h1>Uma única média não mostra até onde o mar sobe, nem com que frequência</h1>
      <div className="columns">
        <section>
          <h2>O problema</h2>
          <p>
            Um cais, um sistema de drenagem ou um muro costeiro costuma ser planejado a partir do nível médio do mar. Mas o
            vento e as tempestades podem manter o mar bem acima dele por vários dias. A média esconde isso.
          </p>
          <h2>A ideia</h2>
          <p>
            Claudio Freitas Neves, da COPPE/UFRJ, propôs a curva de permanência como guia para engenheiros em{" "}
            <a href={PAPER}>{PAPER_TITLE}</a> (2005). Ela mostra a parcela do tempo em que o mar fica acima de cada altura. O
            exemplo dele cobria cerca de um ano em um só lugar. Este aplicativo traça a curva para décadas inteiras, ao longo
            da costa do Brasil.
          </p>
        </section>
        <section>
          <h2>As etapas</h2>
          <ol>
            <li><strong>Coletar</strong> os níveis horários do mar do University of Hawaii Sea Level Center.</li>
            <li><strong>Verificar</strong> cada arquivo e marcar saltos repentinos entre anos.</li>
            <li>
              <strong>Remover a maré diária</strong> com um filtro de Thompson, com os parâmetros de{" "}
              <a href={FILTER}>Kalil e Neves</a>.
            </li>
            <li><strong>Contar</strong>, em cada década, a parcela das horas acima de cada altura.</li>
          </ol>
          <h2>Os limites</h2>
          <ul>
            <li>Não prova que o mar está subindo. Se a terra afunda, o mar parece subir.</li>
            <li>Cada marégrafo tem seu próprio zero, por isso as alturas em metros não podem ser comparadas entre eles.</li>
            <li>Os registros cobrem anos diferentes, por isso a visão de toda a costa mistura períodos.</li>
            <li>A maré e as ondas se somam a estas alturas. Não usar para navegação nem para projeto.</li>
          </ul>
        </section>
      </div>
      <p className="note">Contorno do mapa: Natural Earth. Desenvolvido por Augustus Inyang.</p>
    </article>
  );
}
