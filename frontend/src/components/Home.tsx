"use client";

import { useEffect, useRef } from "react";

const pine = "#183f35";
const paper = "#fff9e9";
const rust = "#c94d2d";

function Brand() {
  return <a className="pw-brand" href="#pw-top" aria-label="Prowider home">
    <svg width="34" height="36" viewBox="0 0 34 36" aria-hidden="true">
      <path fill={rust} d="M1 9 17 0l16 9-16 9zM1 12l14 8v16L1 28zM19 20l14-8v12l-14 8z" />
      <path stroke={paper} strokeWidth="3" d="m9 4 16 9v7" />
    </svg>Prowider
  </a>;
}

function Request() {
  return <a className="pw-request" href="/request-service">Request a service <span aria-hidden="true">→</span></a>;
}

// The street is drawn in layers so each can move independently of the text.
function Street() {
  return <svg className="pw-street" viewBox="0 0 1440 420" aria-hidden="true">
    <defs>
      <linearGradient id="pw-fade" x2="0%" y2="100%"><stop stopColor="black" /><stop offset=".34" stopColor="white" /></linearGradient>
      <mask id="pw-mask"><rect width="1440" height="420" fill="url(#pw-fade)" /></mask>
      <pattern id="pw-grain" width="160" height="160" patternUnits="userSpaceOnUse">
        <filter id="pw-paper"><feTurbulence baseFrequency=".65" numOctaves="3" stitchTiles="stitch" /></filter>
        <rect width="160" height="160" filter="url(#pw-paper)" opacity=".12" />
      </pattern>
      <g id="pw-tree">
        <path fill="#769063" d="M-56 0Q-87-32-52-65Q-64-109-21-119Q5-155 32-117Q67-104 57-70Q98-28 57 0Z" />
        <path fill="#486c4e" d="M-66 0Q-80-40-39-52Q-18-84 9-52Q44-84 57-54Q91-55 78 0" />
        <path stroke={pine} strokeWidth="5" fill="none" d="M0 5v-109M0-34l34-40M0-57l-28-27" />
      </g>
      <g id="pw-window">
        <path fill={paper} d="M-4-4h41v67H-4z" />
        <path fill="#31554c" d="M0 0h33v57H0z" />
        <path stroke="#e8d9bb" strokeWidth="3" d="M16 0v57M0 21h33" />
        <path stroke="#925039" strokeWidth="5" d="M-7 64h47" />
      </g>
      <g id="pw-wheel">
        <circle r="32" fill="#162e29" /><circle r="20" fill="#aeb7a1" />
        <circle r="15" fill={paper} /><circle r="7" fill={pine} />
        <path stroke={pine} strokeWidth="3" d="M0-10v-4M0 10v4M10 0h4M-10 0h-4" />
      </g>
    </defs>
    <g className="pw-distance">
      <circle cx="1072" cy="130" r="64" fill="#f4b562" />
      <path stroke={pine} strokeWidth="3" fill="none" strokeLinecap="round" d="M359 72q12-3 18 8 4-13 17-15m9-21q9-1 14 7 2-10 13-12m509 52q10-3 16 7 4-12 15-12" />
      <path fill="#e6dfc8" d="M0 240Q230 56 494 202T1000 170T1440 154V355H0Z" />
      {Array.from({ length: 32 }, (_, i) => {
        const y = 182 + (i * 71) % 94;
        return <g key={i} transform={`translate(${i * 49 - 30} ${y})`}>
          <path fill={i % 2 ? "#c3ccba" : "#d1d5c0"} d="M0 160V0h12v-10h23V0h22v160" />
          <path stroke="#f3eedb" strokeWidth="5" strokeDasharray="9 8" d="M12 10v68m14-68v68m14-68v68" />
        </g>;
      })}
    </g>
    <g className="pw-block">
      {[280, 375, 466, 545, 910, 990, 1085, 1170].map((x, i) => <use key={x} href="#pw-tree" transform={`translate(${x} 342) scale(${.64 + i % 3 * .23})`} />)}
      {[0, 1].map(side => <g key={side} transform={side ? "translate(1444 24) scale(-1.04 .93)" : "translate(0 0)"}>
        {[0, 1].map(n => <g key={n} transform={`translate(${n * 157 - 26} ${n * 88 + 15})`}>
          <rect width="159" height="326" fill={side === n ? "#df8965" : "#efc276"} />
          <path fill="#aa5940" d="M0 0h159v18H0zM0 102h159v7H0z" />
          <path fill={paper} d="M0-5h164V6H0zM0 96h162v7H0z" />
          {[0, 1, 2, 3].map(k => <use key={k} href="#pw-window" x={39 + k % 2 * 66} y={25 + Math.floor(k / 2) * 92} />)}
          <path fill={pine} d="M22 326V219h114v107" />
          <path stroke={paper} strokeWidth="4" d="M79 220v106" />
          {Array.from({ length: 8 }, (_, j) => <path key={j} transform={`translate(${j * 19 + 3} 198)`} fill={j % 2 ? paper : rust} d="M0 0h19v27a9.5 9.5 0 0 1-19 0Z" />)}
        </g>)}
        <use href="#pw-tree" transform="translate(187 345) scale(1.18)" />
        <path stroke={pine} strokeWidth="5" fill="none" d="M344 344V161q0-25 26-25h12" />
        <path fill={pine} d="M364 147q16-30 33 0z" />
      </g>)}
    </g>
    <path fill="#e4cfaa" d="M0 340h1440v80H0z" />
    <path fill="#b4b69a" d="M0 359h1440v61H0z" />
    <path stroke={paper} strokeWidth="5" strokeDasharray="110 80" d="M0 404h1440" />
    <g className="pw-truck">
      <ellipse cx="718" cy="376" rx="239" ry="10" fill={pine} opacity=".12" />
      <path fill={pine} d="M509 342h421v16H509z" />
      <rect x="502" y="153" width="306" height="186" rx="7" fill={pine} />
      <rect x="514" y="164" width="282" height="163" rx="3" fill="none" stroke="#94ab85" strokeWidth="2" />
      <path fill={rust} d="M815 208h70q13 0 20 14l32 66 15 4v58H815z" />
      <path fill="#f5ae74" d="M817 207h72l12 9h-84z" />
      <path fill="#c8dcd0" stroke={pine} strokeWidth="5" d="M833 228h56l28 58h-84z" />
      <path fill={pine} d="M875 228h5v58h-5zM832 298h18v5h-18zM928 340h34v15h-34z" />
      <path fill={paper} d="M939 306h13v16h-13zM503 308h10v18h-10z" />
      <text x="655" y="262" textAnchor="middle" fontFamily="Georgia,serif" fontSize="61" letterSpacing="-3" fill={paper}>Prowider</text>
      <use href="#pw-wheel" x="581" y="347" /><use href="#pw-wheel" x="882" y="347" />
    </g>
    <rect y="0" width="1440" height="420" mask="url(#pw-mask)" fill="url(#pw-grain)" style={{ mixBlendMode: "multiply" }} />
  </svg>;
}

const steps = [
  ["Tell us about your move.", "Choose a service and share your city, phone number and what you need moved."],
  ["We find three providers.", "We check who offers your service and has space for another enquiry. If a full match is unavailable, your request stays pending."],
  ["Compare your options.", "Matched providers can contact you directly. Compare prices, dates and what’s included before you choose."],
];

export default function Home() {
  const root = useRef<HTMLDivElement>(null);
  const story = useRef<HTMLElement>(null);

  useEffect(() => {
    const page = root.current!;
    const section = story.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    function paint() {
      frame = 0;
      const box = section.getBoundingClientRect();
      const travel = clamp(-page.getBoundingClientRect().top / window.innerHeight);
      const progress = clamp(-box.top / Math.max(1, box.height - window.innerHeight));
      page.style.setProperty("--drive", reduced.matches ? "0" : String(travel));
      section.style.setProperty("--route", String(reduced.matches ? 1 : clamp((progress - .12) * 2.2)));
      section.dataset.step = String(Math.min(2, Math.floor(progress * 3)));
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    paint();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    reduced.addEventListener("change", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      reduced.removeEventListener("change", queue);
    };
  }, []);

  return <div id="pw-top" ref={root}>
    <style>{css}</style>
    <header>
      <Brand />
      <nav aria-label="Main">
        <a href="#pw-how">How it works</a>
        <a href="/dashboard">Provider dashboard <span aria-hidden="true"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" style={{ display: "inline" }}><path d="M2 10 10 2M2 2h8v8" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg></span></a>
      </nav>
    </header>
    <main>
      <section className="pw-hero">
        <div className="pw-copy">
          <h1>One request<br /><em>Three movers</em></h1>
          <p>Tell us what you’re moving. We’ll share your enquiry with three providers so you can compare quotes.</p>
          <Request />
        </div>
        <Street />
      </section>
      <section id="pw-how" ref={story} aria-label="How it works">
        <div className="pw-pin">
          <div className="pw-steps">
            <h2>How it works</h2>
            {steps.map(([title, body], i) => <article key={title}>
              <b aria-hidden="true">{i + 1}</b>
              <div><h3>{title}</h3><p>{body}</p></div>
            </article>)}
          </div>
          <figure>
            <figcaption>Example match · Service 1</figcaption>
            <div className="pw-ticket">Your enquiry</div>
            <svg preserveAspectRatio="none" viewBox="0 0 360 130" aria-hidden="true">
              {[-120, 0, 120].map(x => <g key={x}>
                {[false, true].map(active => <path key={String(active)} d={`M180 0 C180 80 ${180 + x} 45 ${180 + x} 130`} pathLength="1" fill="none" stroke={active ? rust : "#bac5af"} strokeWidth="2" strokeDasharray="1" strokeDashoffset={active ? "calc(1 - var(--route, 0))" : 0} />)}
              </g>)}
            </svg>
            <div className="pw-results">{[1, 2, 3].map(id => <div key={id}>
              <span aria-hidden="true">✓</span>Provider {id}
            </div>)}</div>
          </figure>
        </div>
      </section>
      <section className="pw-end">
        <h2>Ready to <em>move?</em></h2>
        <Request />
      </section>
    </main>
    <footer><Brand /><a href="/test-tools">Testing panel <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" style={{ display: "inline" }}><path d="M2 10 10 2M2 2h8v8" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg></a><a href="#pw-top">Back to top ↑</a></footer>
  </div>;
}

const css = `
body:has(#pw-top){margin:0}
#pw-top{
  --ink:#183f35;--accent:#bd4527;--cream:#fff9e9;
  background:var(--cream);color:var(--ink);font:16px/1.5 Arial, sans-serif;
  overflow:clip;isolation:isolate;
}
#pw-top *{box-sizing:border-box}
#pw-top :is(h1,h2,h3,p,figure){margin:0}
#pw-top a{color:inherit;text-decoration:none}
#pw-top a:focus-visible{outline:3px solid #b05a23;outline-offset:6px}
#pw-top :is(header,footer,nav,.pw-brand,.pw-request){display:flex;align-items:center}
#pw-top :is(header,footer){width:min(90%,1400px);margin:auto;justify-content:space-between;min-height:88px}
#pw-top header{border-bottom:1px solid #183f352b}
#pw-top .pw-brand{gap:9px;font:bold 32px Georgia,serif;letter-spacing:-2px}
#pw-top nav,#pw-top footer{gap:clamp(18px,3vw,50px);font-size:15px;font-weight:600}
#pw-top nav a:hover,#pw-top footer a:hover{text-decoration:underline;text-underline-offset:5px}
#pw-top nav a:last-child{padding:10px 18px;border:1px solid;border-radius:32px}
#pw-top .pw-hero{text-align:center;position:relative;overflow:hidden}
#pw-top .pw-copy{position:relative;z-index:1;padding:clamp(44px,7vh,112px) 16px 0}
#pw-top :is(h1,h2){font:normal clamp(78px,8.65vw,155px)/.94 Georgia,'Times New Roman',serif;letter-spacing:-.065em}
#pw-top em{color:var(--accent);font-family:Georgia,'Times New Roman',serif;font-style:italic}
#pw-top p{color:#40594e;font-size:clamp(16px,1.3vw,21px);line-height:1.55}
#pw-top .pw-copy p{max-width:27em;margin:24px auto}
#pw-top .pw-request{background:var(--ink);color:white;gap:24px;padding:16px 25px;border-radius:40px;width:fit-content;margin:auto;font-weight:600;transition:background .25s}
#pw-top .pw-request span{font:24px/1 Arial;transition:transform .3s}
#pw-top .pw-request:hover{background:#285f4f}
#pw-top .pw-request:hover span{transform:translateX(5px)}
#pw-top .pw-street{display:block;width:100%;max-width:none;height:auto;margin-top:-8vw;position:relative;pointer-events:none}
#pw-top .pw-distance{transform:translateY(calc(var(--drive,0)*105px))}
#pw-top .pw-block{transform:translateX(calc(var(--drive,0)*-3px))}
#pw-top .pw-truck{transform:translateX(calc(var(--drive,0)*280px))}
#pw-how{height:235vh;background:#e7ebda}
#pw-top .pw-pin{position:sticky;top:0;min-height:100vh;display:grid;grid-template-columns:1fr 1fr;gap:7%;align-items:center;width:min(88%,1220px);margin:auto;padding:48px 0}
#pw-top h2{font-size:clamp(54px,5.6vw,96px);margin-bottom:36px}
#pw-top article{display:flex;gap:18px;padding:20px 0;border-top:1px solid #183f3533}
#pw-top article b,#pw-top .pw-results span{display:grid;place-items:center;border:1px solid;border-radius:50%;width:32px;height:32px;flex:none;transition:.3s}
#pw-top h3{font-size:clamp(20px,1.8vw,30px);line-height:1.3;letter-spacing:-.04em;font-weight:600}
#pw-top article p{margin-top:8px;font-size:16px;max-width:42ch}
#pw-how[data-step="0"] article:nth-of-type(1) b,
#pw-how[data-step="1"] article:nth-of-type(2) b,
#pw-how[data-step="2"] article:nth-of-type(3) b{background:var(--accent);color:white;border-color:transparent}
#pw-top figure{text-align:center}
#pw-top figcaption{font-size:14px;margin-bottom:25px}
#pw-top .pw-ticket{background:var(--ink);color:var(--cream);width:fit-content;padding:18px 32px;border-radius:12px;margin:auto;font:24px Georgia,serif}
#pw-top figure svg{width:100%;display:block}
#pw-top .pw-results{display:grid;grid-template-columns:repeat(3,1fr);font-weight:600;font-size:clamp(13px,1.3vw,18px)}
#pw-top .pw-results div{margin:0 4%;padding:20px 0;background:var(--cream);border-radius:12px}
#pw-top .pw-results span{margin:0 auto 10px;background:var(--accent);color:white;opacity:var(--route,0);transform:scale(var(--route,0))}
#pw-top .pw-end{padding:12vh 12px;text-align:center}
#pw-top footer{border-top:1px solid #183f3533}
#pw-top footer .pw-brand{margin-right:auto}
@media(max-width:800px){
  #pw-top .pw-pin{grid-template-columns:1fr;align-content:center;gap:24px;padding:30px 0}
  #pw-top article{padding:12px 0;gap:12px}
  #pw-top article p{font-size:14px;margin-top:4px}
  #pw-top h2{font-size:46px;margin-bottom:20px}
  #pw-top figure{width:min(100%,360px);margin:auto}
  #pw-top figcaption{margin-bottom:10px}
  #pw-top .pw-ticket{font-size:18px;padding:10px 18px}
  #pw-top .pw-results div{padding:10px 0}
  #pw-top figure svg{height:70px}
  #pw-top .pw-street{width:145%;margin:-4vw 0 0 -22.5%}
  #pw-top .pw-truck{transform:translateX(calc(var(--drive,0)*145px))}
}
@media(max-width:600px){
  #pw-top header{min-height:74px}
  #pw-top .pw-brand{font-size:25px;gap:5px}
  #pw-top .pw-brand svg{width:25px}
  #pw-top nav,#pw-top footer{font-size:12px;gap:12px}
  #pw-top nav a:first-child{display:none}
  #pw-top nav a:last-child{padding:9px 11px}
  #pw-top h1{font-size:15.2vw}
  #pw-top .pw-copy{padding-top:9svh}
  #pw-top .pw-copy p{max-width:330px;margin:22px auto}
  #pw-top .pw-street{width:174%;margin:3vh 0 0 -37%}
  #pw-top footer{flex-wrap:wrap;padding:18px 0}
  #pw-top footer .pw-brand{width:100%}
}
@media(max-height:790px) and (max-width:800px),(max-height:620px),(prefers-reduced-motion:reduce){
  #pw-how{height:auto}
  #pw-top .pw-pin{position:relative;min-height:0;padding:60px 0}
  #pw-top figure{--route:1}
}
@media(prefers-reduced-motion:reduce){
  #pw-top *{transition:none!important}
}
`;
