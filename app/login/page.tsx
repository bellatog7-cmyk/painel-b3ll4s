'use client';

import { FormEvent, useEffect, useState } from 'react';

export default function LoginPage() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(pointer: fine)').matches === false || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const trail = document.createElement('span');
    trail.className = 'cursor-trail';
    trail.setAttribute('aria-hidden', 'true');
    const dots = Array.from({ length: 5 }, (_, index) => {
      const element = document.createElement('i');
      element.className = `cursor-trail-dot trail-dot-${index + 1}`;
      trail.append(element);
      return { element, x: 0, y: 0 };
    });
    document.body.append(trail);

    let pointerX = 0;
    let pointerY = 0;
    let frame = 0;
    let initialized = false;
    const animate = () => {
      let moving = false;
      dots.forEach((dot, index) => {
        const target = index === 0 ? { x: pointerX, y: pointerY } : dots[index - 1];
        const easing = index === 0 ? 0.58 : 0.32;
        dot.x += (target.x - dot.x) * easing;
        dot.y += (target.y - dot.y) * easing;
        dot.element.style.transform = `translate3d(${dot.x}px,${dot.y}px,0) translate(-50%,-50%)`;
        if (Math.abs(target.x - dot.x) > 0.35 || Math.abs(target.y - dot.y) > 0.35) moving = true;
      });
      frame = moving ? window.requestAnimationFrame(animate) : 0;
    };
    const onMove = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!initialized) {
        dots.forEach(dot => { dot.x = pointerX; dot.y = pointerY; });
        initialized = true;
      }
      trail.classList.add('is-visible');
      if (!frame) frame = window.requestAnimationFrame(animate);
    };
    const onOver = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest('button,a,input,label')) trail.classList.add('is-interactive');
    };
    const onOut = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest('button,a,input,label')) trail.classList.remove('is-interactive');
    };
    const onLeave = () => trail.classList.remove('is-visible');

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', onOver);
    document.addEventListener('pointerout', onOut);
    document.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
      document.removeEventListener('pointerleave', onLeave);
      if (frame) window.cancelAnimationFrame(frame);
      trail.remove();
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: form.get('username'), password: form.get('password') }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || 'Não foi possível entrar.');
        setBusy(false);
        return;
      }
      const requested = new URLSearchParams(window.location.search).get('next') || '/';
      window.location.assign(requested.startsWith('/') && !requested.startsWith('//') ? requested : '/');
    } catch {
      setError('Não foi possível conectar ao servidor.');
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="login-title">
        <img className="auth-logo" src="/assets/mask-logo.png" alt="Símbolo do Painel B3LL4S" />
        <div className="auth-brand">PAINEL B3LL4S</div>
        <h1 id="login-title">Acesse sua conta</h1>
        <p className="auth-sub">Entre com seu usuário e sua senha.</p>
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="username">USUÁRIO</label>
            <input id="username" name="username" autoComplete="username" required maxLength={32} autoFocus />
          </div>
          <div className="field">
            <label htmlFor="password">SENHA</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={128} />
          </div>
          <button className="primary" disabled={busy}>{busy ? 'Acessando…' : 'Entrar no painel'}</button>
          <p className="message" role="status" aria-live="polite">{error}</p>
        </form>
      </section>
    </main>
  );
}
