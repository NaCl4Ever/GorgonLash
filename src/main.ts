import * as PIXI from 'pixi.js';

const app = new PIXI.Application({
    width: 800,
    height: 600,
    backgroundColor: 0x1099bb,
});

document.body.appendChild(app.view);

const text = new PIXI.Text('Hello, Pixi.js!', { fontSize: 36, fill: 0xffffff });
text.x = app.view.width / 2 - text.width / 2;
text.y = app.view.height / 2 - text.height / 2;
app.stage.addChild(text);