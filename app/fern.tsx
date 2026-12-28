import { useEffect, useRef } from "react";
export default function Fern() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.clearRect(0, 0, 540, 640);
    let seed = 138;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const frond = (
      left: number,
      base: number,
      k: number,
      slope: number,
      color: string,
    ) => {
      let x = 0,
        y = 0;
      c.fillStyle = color;
      for (let i = 0; i < 95000; i++) {
        const r = rnd();
        if (r < 0.01) [x, y] = [0, 0.16 * y];
        else if (r < 0.86)
          [x, y] = [0.85 * x + 0.04 * y, -0.04 * x + 0.85 * y + 1.6];
        else if (r < 0.93)
          [x, y] = [0.2 * x - 0.26 * y, 0.23 * x + 0.22 * y + 1.6];
        else [x, y] = [-0.15 * x + 0.28 * y, 0.26 * x + 0.24 * y + 0.44];
        const u = x - 0.25 * y + slope * y + 0.018 * y * y;
        c.fillRect(left + k * u, base - k * (y - slope * x), 1.4, 1.4);
      }
    };
    frond(165, 690, 48, -0.55, "rgba(150,200,176,.19)");
    frond(95, 690, 66, 0.23, "rgba(196,223,185,.28)");
    frond(194, 690, 43, 0.86, "rgba(155,212,188,.17)");
  }, []);
  return (
    <canvas
      ref={ref}
      width={540}
      height={640}
      aria-hidden="true"
      className="fern"
    />
  );
}
