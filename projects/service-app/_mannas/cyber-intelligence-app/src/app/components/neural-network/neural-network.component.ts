import { Component, DestroyRef, ElementRef, afterNextRender, inject, viewChild } from '@angular/core';

interface NetNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: number;
}

interface Pulse {
  from: number;
  to: number;
  t: number;
  speed: number;
}

const LINK_DIST = 150;
const POINTER_DIST = 170;
const MAX_PULSES = 7;
const COLOR_VARS = ['--ci-cyan', '--ci-violet', '--ci-pink'];

/** Animated "AI network" background: drifting nodes, links between near ones, signals hopping along the links. */
@Component({
  selector: 'app-neural-network',
  templateUrl: './neural-network.component.html',
  styleUrl: './neural-network.component.scss',
  host: { 'aria-hidden': 'true' },
})
export class NeuralNetworkComponent {
  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  private ctx: CanvasRenderingContext2D | null = null;
  private width = 0;
  private height = 0;
  private nodes: NetNode[] = [];
  private pulses: Pulse[] = [];
  private colors: string[] = [];
  private pointer: { x: number; y: number } | null = null;
  private frameId = 0;
  private visible = true;
  private reducedMotion = false;
  private cleanups: (() => void)[] = [];

  constructor() {
    afterNextRender(() => this.start());
    inject(DestroyRef).onDestroy(() => {
      cancelAnimationFrame(this.frameId);
      this.cleanups.forEach((fn) => fn());
    });
  }

  private start(): void {
    const canvas = this.canvasRef().nativeElement;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) return;
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.readColors();

    const resize = new ResizeObserver(() => this.resize());
    resize.observe(canvas);

    const seen = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible) this.schedule();
    });
    seen.observe(canvas);

    // The theme service switches light/dark by setting data-theme on <html>.
    const theme = new MutationObserver(() => {
      this.readColors();
      if (this.reducedMotion) this.draw();
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    // The canvas sits behind the page content, so the pointer is tracked on the window.
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      this.pointer = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height ? { x, y } : null;
    };
    const onLeave = () => (this.pointer = null);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);

    this.cleanups.push(
      () => resize.disconnect(),
      () => seen.disconnect(),
      () => theme.disconnect(),
      () => window.removeEventListener('pointermove', onMove),
      () => document.documentElement.removeEventListener('pointerleave', onLeave),
    );
  }

  private readColors(): void {
    const style = getComputedStyle(document.documentElement);
    this.colors = COLOR_VARS.map((name) => style.getPropertyValue(name).trim() || '#8b5cf6');
  }

  private resize(): void {
    const canvas = this.canvasRef().nativeElement;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.width = canvas.clientWidth;
    this.height = canvas.clientHeight;
    canvas.width = Math.round(this.width * dpr);
    canvas.height = Math.round(this.height * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.max(40, Math.min(110, Math.round((this.width * this.height) / 6500)));
    if (count !== this.nodes.length) {
      this.nodes = Array.from({ length: count }, () => this.makeNode());
      this.pulses = [];
    }
    if (this.reducedMotion) this.draw();
    else this.schedule();
  }

  private makeNode(): NetNode {
    const hub = Math.random() < 0.12;
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: hub ? 3 + Math.random() * 1.5 : 1.2 + Math.random() * 1.2,
      color: Math.floor(Math.random() * COLOR_VARS.length),
    };
  }

  private schedule(): void {
    if (this.reducedMotion || this.frameId || !this.visible) return;
    this.frameId = requestAnimationFrame(() => {
      this.frameId = 0;
      this.step();
      this.draw();
      this.schedule();
    });
  }

  private step(): void {
    for (const n of this.nodes) {
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > this.width) n.vx *= -1;
      if (n.y < 0 || n.y > this.height) n.vy *= -1;
    }

    if (this.pulses.length < MAX_PULSES && Math.random() < 0.05) {
      const from = Math.floor(Math.random() * this.nodes.length);
      const to = this.randomNeighbour(from, -1);
      if (to >= 0) this.pulses.push({ from, to, t: 0, speed: 0.015 + Math.random() * 0.02 });
    }

    // A pulse that arrives usually hops on to a neighbour, so signals travel across the net.
    this.pulses = this.pulses.flatMap((p) => {
      p.t += p.speed;
      if (p.t < 1) return [p];
      const next = Math.random() < 0.7 ? this.randomNeighbour(p.to, p.from) : -1;
      return next >= 0 ? [{ from: p.to, to: next, t: 0, speed: p.speed }] : [];
    });
  }

  private randomNeighbour(index: number, except: number): number {
    const a = this.nodes[index];
    const near: number[] = [];
    this.nodes.forEach((b, i) => {
      if (i !== index && i !== except && Math.hypot(a.x - b.x, a.y - b.y) < LINK_DIST) near.push(i);
    });
    return near.length ? near[Math.floor(Math.random() * near.length)] : -1;
  }

  private draw(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.lineWidth = 1;

    for (let i = 0; i < this.nodes.length; i++) {
      const a = this.nodes[i];
      for (let j = i + 1; j < this.nodes.length; j++) {
        const b = this.nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d >= LINK_DIST) continue;
        ctx.globalAlpha = (1 - d / LINK_DIST) * 0.45;
        ctx.strokeStyle = this.colors[a.color];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    if (this.pointer) {
      const p = this.pointer;
      for (const n of this.nodes) {
        const d = Math.hypot(n.x - p.x, n.y - p.y);
        if (d >= POINTER_DIST) continue;
        ctx.globalAlpha = (1 - d / POINTER_DIST) * 0.6;
        ctx.strokeStyle = this.colors[0];
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(n.x, n.y);
        ctx.stroke();
      }
    }

    for (const n of this.nodes) {
      const color = this.colors[n.color];
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = n.r > 2.5 ? 14 : 0;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const p of this.pulses) {
      const a = this.nodes[p.from];
      const b = this.nodes[p.to];
      if (!a || !b) continue;
      const color = this.colors[b.color];
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(a.x + (b.x - a.x) * p.t, a.y + (b.y - a.y) * p.t, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}
