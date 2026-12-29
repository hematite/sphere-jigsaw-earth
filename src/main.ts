import { SphericalJigsawGame } from './game';
import { GameUI } from './ui';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #game-canvas element');
  }

  // Wait for bundled OFL fonts if available
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const game = new SphericalJigsawGame(canvas);
  new GameUI(game);
  await game.init();
}

void bootstrap();
