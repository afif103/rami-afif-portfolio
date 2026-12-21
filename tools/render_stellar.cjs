// Optional utility. The finished poster is checked in, so the website needs no build.
const {createCanvas}=require('@napi-rs/canvas');
const {paintCore}=require('../public/assets/core-art.js');
const canvas=createCanvas(620,620);
paintCore(canvas.getContext('2d'),620,.71);
require('node:fs').writeFileSync(require('node:path').join(__dirname,'../public/assets/stellar.webp'),canvas.toBuffer('image/webp',94));
