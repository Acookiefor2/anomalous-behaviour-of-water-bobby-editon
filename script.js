// bobby fischer
// a game about why ice floats

var canvas = document.getElementById("game");
var ctx = canvas.getContext("2d");
var slider = document.getElementById("airSlider");
var airLabel = document.getElementById("airLabel");

// twice as many pixels but everything is still 900 x 600
// the text was blurry without this
canvas.width = 1800;
canvas.height = 1200;
ctx.scale(2, 2);

// the pond
var pondLeft = 60;
var pondRight = 840;
var pondTop = 120;
var pondBottom = 540;

// temperatures
var air = 15;
var topT = 15; // cant be called top, the browser already has one and it wins
var bottomT = 15;

var ice = 0; // how much of the pond is ice, 0 is none and 1 is all of it

// true is real water, false is the boring liquid
var isWeird = true;

// bobby
var bobbyPic = new Image();
bobbyPic.src = "art/bobby.png";
var bobbyDeadPic = new Image();
bobbyDeadPic.src = "art/bobby_dead.png";

var bobbyTitle = "bobby.png"; // his full title, shows when you hover on him
var bobbyX = 400;
var bobbyY = 484;
var bobbyW = 150;
var bobbyH = 46;
var bobbyGoingRight = false;
var bobbyAlive = true; // for now
var bobbyTime = 0; // only for the bobbing up and down

// where the mouse is on the canvas
var mouseX = -100;
var mouseY = -100;

// the switch under the pond
var switchX = 270;
var switchY = 551;
var switchW = 360;
var switchH = 41;

// how bumpy the edge of the ice is, i just typed random numbers
var bumps = [0, 5, -3, 6, 2, -5, 4, -2, 7, 1, -4, 3, 0];

var lastTime = 0;

slider.value = 15; // firefox remembers where the slider was when you refresh

slider.addEventListener("input", function () {
  air = Number(slider.value); // its a string if you dont do this
});


// how heavy water is at some temperature
// the numbers arent real weights, its just so i can compare two of them
// 4 gives 0 and everything else gives less than 0, so 4 always wins
function howHeavy(temp) {
  if (isWeird == false) {
    // boring liquid, colder is just heavier. the end
    return -temp;
  }
  var away = temp - 4;
  return -(away * away);
}

function updatePond(dt) {
  // the air only touches the top half
  // if theres ice on top the air cant get to the water at all
  // (boring ice is at the bottom so it doesnt block anything)
  if (ice > 0 && isWeird == true) {
    // do nothing
  } else {
    topT = topT + (air - topT) * 0.15 * dt;
  }

  if (topT < 0) {
    topT = 0;
  }

  // if the top is heavier it sinks and they mix
  // nothing in here tells the bottom to stop at 4. it just does. i checked
  var topHeavy = howHeavy(topT);
  var bottomHeavy = howHeavy(bottomT);
  if (topHeavy > bottomHeavy) {
    var average = (topT + bottomT) / 2;
    topT = average;
    bottomT = average;
  }

  // warm water stays on top so the bottom only heats up slowly
  if (topT > bottomT && ice == 0) {
    bottomT = bottomT + (topT - bottomT) * 0.05 * dt;
  }

  // freezing and melting
  if (isWeird == true) {
    if (air < 0 && topT <= 0.01) {
      // the thicker it is the slower it grows, because its a blanket
      // the - is there because air is negative and i need it not to be
      ice = ice + 0.004 * -air * dt / (1 + 8 * ice);
    } else if (air > 0) {
      ice = ice - 0.004 * air * dt;
    }
    // this is cheating but the pond cant freeze all the way or it kills the fish
    if (ice > 0.45) {
      ice = 0.45;
    }
  } else {
    // the whole pond has to get cold first, not just the top
    if (air < 0 && topT <= 0.01 && bottomT <= 0.05) {
      // no blanket so it never slows down
      ice = ice + 0.004 * -air * dt;
    } else if (air > 0) {
      // melts slower because its hiding at the bottom
      ice = ice - 0.001 * air * dt;
    }
    if (ice > 1) {
      ice = 1;
    }
  }

  if (ice < 0) {
    ice = 0;
  }
}


function resetPond(startTemp) {
  topT = startTemp;
  bottomT = startTemp;
  ice = 0;
  bobbyAlive = true; // welcome back
}


function updateBobby(dt) {
  bobbyTime = bobbyTime + dt;

  if (bobbyAlive == true) {
    // swim
    if (bobbyGoingRight == true) {
      bobbyX = bobbyX + 45 * dt;
    } else {
      bobbyX = bobbyX - 45 * dt;
    }

    // turn around at the walls
    if (bobbyX < pondLeft + 10) {
      bobbyX = pondLeft + 10;
      bobbyGoingRight = true;
    } else if (bobbyX + bobbyW > pondRight - 10) {
      bobbyX = pondRight - 10 - bobbyW;
      bobbyGoingRight = false;
    }

    // 10 above whatever hes standing on. swimming on. you know
    if (isWeird == true) {
      bobbyY = pondBottom - 10 - bobbyH;
    } else {
      bobbyY = pondBottom - 420 * ice - 10 - bobbyH;
    }

    // no more room
    if (ice >= 0.85) {
      bobbyAlive = false;
    }
  } else {
    // float up to the top and stay there
    var floatY = pondTop - 16;
    if (bobbyY > floatY) {
      bobbyY = bobbyY - 30 * dt;
    }
    if (bobbyY < floatY) {
      bobbyY = floatY;
    }
  }
}


// the canvas gets squished on small screens so the mouse has to get unsquished
// the 5 is the black border
function findMouse(event) {
  var box = canvas.getBoundingClientRect();
  mouseX = (event.clientX - box.left - 5) / (box.width - 10) * 900;
  mouseY = (event.clientY - box.top - 5) / (box.height - 10) * 600;
}

function mouseIsIn(x, y, w, h) {
  if (mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h) {
    return true;
  } else {
    return false;
  }
}

canvas.addEventListener("pointermove", function (event) {
  findMouse(event);
});

canvas.addEventListener("pointerdown", function (event) {
  findMouse(event);

  if (mouseIsIn(switchX, switchY, switchW, switchH)) {
    if (isWeird == true) {
      isWeird = false;
    } else {
      isWeird = true;
    }
    // start again or you get ice from the wrong liquid
    resetPond(15);
  }
});


// gives a colour between two colours. howFar is 0 to 1
function mixColour(r1, g1, b1, r2, g2, b2, howFar) {
  if (howFar < 0) {
    howFar = 0;
  }
  if (howFar > 1) {
    howFar = 1;
  }
  var r = Math.round(r1 + (r2 - r1) * howFar);
  var g = Math.round(g1 + (g2 - g1) * howFar);
  var b = Math.round(b1 + (b2 - b1) * howFar);
  return "rgb(" + r + "," + g + "," + b + ")";
}

// cold = dark blue, warm = light greenish
function waterColour(temp) {
  return mixColour(24, 44, 120, 125, 210, 190, temp / 20);
}


function drawSky() {
  // -20 is 0 and 20 is 1
  var howWarm = (air + 20) / 40;
  ctx.fillStyle = mixColour(158, 163, 172, 150, 217, 245, howWarm);
  ctx.fillRect(0, 0, 900, 600);
}

function drawGround() {
  ctx.fillStyle = "#22b14c";
  ctx.fillRect(0, pondTop, 900, 600 - pondTop);

  // line along the top of the grass
  ctx.strokeStyle = "black";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, pondTop - 3);
  ctx.lineTo(22, pondTop + 1);
  ctx.lineTo(pondLeft, pondTop);
  ctx.moveTo(pondRight, pondTop);
  ctx.lineTo(872, pondTop - 3);
  ctx.lineTo(900, pondTop + 1);
  ctx.stroke();

  drawGrass(28, 210);
  drawGrass(868, 330);
  drawGrass(30, 455);
  drawGrass(200, 584);
  drawGrass(690, 586);
}

// copied the grass from the lake drawing
function drawGrass(x, y) {
  ctx.strokeStyle = "#1c9540";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 17, y - 20);
  ctx.lineTo(x, y);
  ctx.lineTo(x + 1, y - 25);
  ctx.moveTo(x, y);
  ctx.lineTo(x + 19, y - 14);
  ctx.stroke();
}

function drawWater() {
  var g = ctx.createLinearGradient(0, pondTop, 0, pondBottom);
  g.addColorStop(0, waterColour(topT));
  g.addColorStop(0.3, waterColour(topT));
  g.addColorStop(0.7, waterColour(bottomT));
  g.addColorStop(1, waterColour(bottomT));
  ctx.fillStyle = g;
  ctx.fillRect(pondLeft, pondTop, pondRight - pondLeft, pondBottom - pondTop);
}

// the ice hangs down from the top
function drawIceSheet() {
  if (ice <= 0) {
    return;
  }

  var thick = (pondBottom - pondTop) * ice;

  // no big bumps when the ice is thin or it pokes out of the top
  var bumpSize = thick / 30;
  if (bumpSize > 1) {
    bumpSize = 1;
  }

  ctx.beginPath();
  ctx.moveTo(pondLeft, pondTop);
  for (var i = 0; i < bumps.length; i++) {
    // 65 because 780 / 12
    ctx.lineTo(pondLeft + i * 65, pondTop + thick + bumps[i] * bumpSize);
  }
  ctx.lineTo(pondRight, pondTop);
  ctx.closePath();
  ctx.fillStyle = "rgb(222, 246, 249)";
  ctx.fill();
  ctx.strokeStyle = "black";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.stroke();
}

// same thing but upside down, for the boring liquid
// yes its mostly copy pasted
function drawIcePile() {
  if (ice <= 0) {
    return;
  }

  var thick = (pondBottom - pondTop) * ice;

  var bumpSize = thick / 30;
  if (bumpSize > 1) {
    bumpSize = 1;
  }

  ctx.beginPath();
  ctx.moveTo(pondLeft, pondBottom);
  for (var i = 0; i < bumps.length; i++) {
    var y = pondBottom - thick + bumps[i] * bumpSize;
    if (y < pondTop) {
      y = pondTop; // or it sticks out of the pond
    }
    ctx.lineTo(pondLeft + i * 65, y);
  }
  ctx.lineTo(pondRight, pondBottom);
  ctx.closePath();
  ctx.fillStyle = "rgb(222, 246, 249)";
  ctx.fill();
  ctx.strokeStyle = "black";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.stroke();
}

function drawBobby() {
  var x = bobbyX;
  var y = bobbyY;
  var pic = bobbyPic;
  var flip = false;

  if (bobbyAlive == true) {
    // little bit of up and down so he doesnt look like a sticker
    y = y + Math.sin(bobbyTime * 2) * 3;

    // brrr
    if (bottomT < 2) {
      x = x + (Math.random() * 4 - 2);
      y = y + (Math.random() * 2 - 1);
    }

    // the drawing faces left
    if (bobbyGoingRight == true) {
      flip = true;
    }
  } else {
    pic = bobbyDeadPic;
    y = y + Math.sin(bobbyTime * 1.2) * 2;

    // this one faces right so its the other way around. took me ages
    if (bobbyGoingRight == false) {
      flip = true;
    }
  }

  if (flip == true) {
    ctx.save();
    ctx.translate(x + bobbyW, y);
    ctx.scale(-1, 1);
    ctx.drawImage(pic, 0, 0, bobbyW, bobbyH);
    ctx.restore();
  } else {
    ctx.drawImage(pic, x, y, bobbyW, bobbyH);
  }
}

// shows his title when the mouse is on him
function drawBobbyTitle() {
  if (mouseIsIn(bobbyX, bobbyY, bobbyW, bobbyH) == false) {
    return;
  }

  ctx.font = "bold 20px 'Comic Sans MS', 'Comic Neue', cursive";
  var w = ctx.measureText(bobbyTitle).width + 28;
  var x = bobbyX + bobbyW / 2 - w / 2;
  var y = bobbyY - 52;

  // keep it on the screen
  if (x < 8) {
    x = 8;
  } else if (x + w > 892) {
    x = 892 - w;
  }

  ctx.fillStyle = "white";
  ctx.fillRect(x, y, w, 38);
  ctx.strokeStyle = "black";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeRect(x, y, w, 38);
  ctx.fillStyle = "black";
  ctx.textAlign = "center";
  ctx.fillText(bobbyTitle, x + w / 2, y + 26);
}

// the sides are wonky on purpose
function drawPondOutline() {
  ctx.strokeStyle = "black";
  ctx.lineWidth = 6;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(pondLeft, pondTop - 2);
  ctx.lineTo(pondLeft - 2, 230);
  ctx.lineTo(pondLeft + 1, 390);
  ctx.lineTo(pondLeft - 1, pondBottom - 8);
  ctx.lineTo(pondLeft + 9, pondBottom + 1);
  ctx.lineTo(310, pondBottom - 1);
  ctx.lineTo(560, pondBottom + 2);
  ctx.lineTo(pondRight - 10, pondBottom);
  ctx.lineTo(pondRight + 1, pondBottom - 9);
  ctx.lineTo(pondRight - 1, 400);
  ctx.lineTo(pondRight + 2, 250);
  ctx.lineTo(pondRight, pondTop - 2);
  ctx.stroke();

  // thin line where the water starts
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pondLeft, pondTop);
  ctx.lineTo(pondRight, pondTop);
  ctx.stroke();
}

// white text with a black outline so you can read it on anything
function drawBigText(text, x, y) {
  ctx.font = "bold 34px 'Comic Sans MS', 'Comic Neue', cursive";
  ctx.textAlign = "left";
  ctx.lineJoin = "round";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "black";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = "white";
  ctx.fillText(text, x, y);
}

function drawTemperatures() {
  drawBigText("Top: " + topT.toFixed(1) + "°C", 84, 172);
  drawBigText("Bottom: " + bottomT.toFixed(1) + "°C", 84, 440);
}

function drawSwitch() {
  var half = switchW / 2;

  ctx.fillStyle = "white";
  ctx.fillRect(switchX, switchY, switchW, switchH);

  // orange on the side thats on
  ctx.fillStyle = "#ff7f27";
  if (isWeird == true) {
    ctx.fillRect(switchX, switchY, half, switchH);
  } else {
    ctx.fillRect(switchX + half, switchY, half, switchH);
  }

  ctx.strokeStyle = "black";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeRect(switchX, switchY, switchW, switchH);
  ctx.beginPath();
  ctx.moveTo(switchX + half, switchY);
  ctx.lineTo(switchX + half, switchY + switchH);
  ctx.stroke();

  ctx.fillStyle = "black";
  ctx.font = "bold 20px 'Comic Sans MS', 'Comic Neue', cursive";
  ctx.textAlign = "center";
  ctx.fillText("Real water", switchX + half / 2, switchY + 27);
  ctx.fillText("Boring liquid", switchX + half + half / 2, switchY + 27);
}


function draw() {
  // order matters, later things go on top
  drawSky();
  drawGround();
  drawWater();
  if (isWeird == true) {
    drawIceSheet();
  } else {
    drawIcePile();
  }
  drawPondOutline();
  drawBobby();
  drawTemperatures();
  drawSwitch();
  drawBobbyTitle();

  if (mouseIsIn(switchX, switchY, switchW, switchH)) {
    canvas.style.cursor = "pointer";
  } else {
    canvas.style.cursor = "default";
  }

  airLabel.textContent = "Air: " + air + "°C";
}

function gameLoop(now) {
  // now is in milliseconds
  var dt = (now - lastTime) / 1000;
  lastTime = now;

  // if you switch tabs dt gets huge and the pond goes insane
  if (dt > 0.05) {
    dt = 0.05;
  }

  updatePond(dt);
  updateBobby(dt);
  draw();
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
