import { TextureLoader } from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createScene } from './scene';

gsap.registerPlugin(ScrollTrigger);

export function mount(track: HTMLElement, reduced: boolean, play: boolean, complete: () => void) {
  const canvas = track.querySelector('canvas')!;
  const heading = track.querySelector('h1')!;
  const state = { progress: 0, entrance: play ? 0 : 1 };
  let scene: ReturnType<typeof createScene> | undefined;
  let animation: gsap.core.Tween | undefined;
  let intro: gsap.core.Tween | undefined;
  let disposed = false;

  function draw() {
    const {progress: p, entrance} = state;
    track.classList.toggle('revealing', entrance > .54);
    scene?.draw(p, heading, entrance);
    heading.style.opacity = String(Math.max(0, 1 - p * 4));
    track.style.setProperty('--progress', String(p));
    track.style.setProperty('--entrance', String(entrance));
  }
  const resize = new ResizeObserver(draw);
  function skip() {
    if (disposed || state.entrance === 1) return;
    intro?.kill();
    state.entrance = 1;
    if (scene) draw();
    complete();
  }
  function cleanup() {
    if (disposed) return;
    disposed = true;
    intro?.kill();
    animation?.scrollTrigger?.kill();
    animation?.kill();
    resize.disconnect();
    scene?.dispose();
    scene = undefined;
    photo.dispose();
    track.classList.remove('immersive', 'ready');
    heading.style.removeProperty('opacity');
    canvas.removeEventListener('webglcontextlost', cleanup);
    complete();
  }
  const photo = new TextureLoader().load('/alpine.webp', () => {
    if (disposed) return;
    try {
      scene = createScene(canvas, photo);
      canvas.addEventListener('webglcontextlost', cleanup);
      if (!reduced) {
        track.classList.add('immersive');
        animation = gsap.to(state, {
          progress: 1,
          ease: 'none',
          onUpdate: () => {
            if (intro?.isActive() && state.progress > 0) intro.timeScale(6);
            draw();
          },
          scrollTrigger: {
            trigger: track,
            start: () => 'top top+=' + document.querySelector('header')!.offsetHeight,
            end: () => '+=' + (track.offsetHeight - canvas.parentElement!.offsetHeight),
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      }
      draw();
      track.classList.add('ready');
      resize.observe(canvas);
      resize.observe(heading);
      if (state.entrance < 1) {
        intro = gsap.to(state, {
          entrance: 1,
          duration: 2.65,
          ease: 'none',
          onUpdate: draw,
          onComplete: complete,
        });
      }
    } catch (error) {
      console.warn('Using the still bottle reference', error);
      cleanup();
    }
  }, undefined, cleanup);
  return {dispose: cleanup, skip};
}
