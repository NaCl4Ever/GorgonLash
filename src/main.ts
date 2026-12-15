import { Application, Text } from 'pixi.js';

async function main(): Promise<void> {
  const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;

  const app = new Application();
  await app.init({
    canvas,
    width: 800,
    height: 600,
    background: 0x1099bb,
  });

  const text = new Text({
    text: 'Hello, Pixi.js!',
    style: { fontSize: 36, fill: 0xffffff },
  });
  text.x = app.screen.width / 2 - text.width / 2;
  text.y = app.screen.height / 2 - text.height / 2;
  app.stage.addChild(text);
}

void main();
