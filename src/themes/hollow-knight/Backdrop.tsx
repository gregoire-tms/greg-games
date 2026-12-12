/**
 * Le fond des pages Hollow Knight : une nuit bleutée, de la brume qui dérive et
 * des particules de lumière qui montent lentement. Tout en CSS (voir
 * globals.css, « Thème Hollow Knight ») ; rien ne bouge si le joueur a demandé
 * moins d'animations.
 */

/** Un nombre entre 0 et 1, toujours le même pour une graine donnée (pas de hasard au rendu serveur). */
function noise(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const MOTES = Array.from({ length: 28 }, (_, i) => ({
  left: noise(i + 1) * 100,
  size: 2 + noise(i + 101) * 3,
  duration: 18 + noise(i + 201) * 20,
  delay: -noise(i + 301) * 38,
  drift: (noise(i + 401) - 0.5) * 80,
}));

export function HollowKnightBackdrop() {
  return (
    <div aria-hidden className="hk-backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="hk-fog hk-fog-a" />
      <div className="hk-fog hk-fog-b" />
      {MOTES.map((m, i) => (
        <span
          key={i}
          className="hk-mote"
          style={
            {
              left: `${m.left}%`,
              width: m.size,
              height: m.size,
              animationDuration: `${m.duration}s`,
              animationDelay: `${m.delay}s`,
              "--drift": `${m.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
      <div className="hk-vignette" />
    </div>
  );
}
