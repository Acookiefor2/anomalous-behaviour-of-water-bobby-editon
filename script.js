// bobby fischer
// a game about why ice floats

var canvas = document.getElementById("game");
var ctx = canvas.getContext("2d");
var slider = document.getElementById("airSlider");
var airLabel = document.getElementById("airLabel");
var controls = document.getElementById("controls");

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

// his full title, shows when you hover on him
var bobbyTitle = "WORLD CHESS CHAMP AND SUPER GM THE MAN WHO TOOK THE SOVEIT CHESS MACHINE BY HIMSELF THE MAN WHO MADE HIS OWN CHESS THE MAN WHO STUDIED LIKE AN ENGINE BOBBY FISCHER";
var bobbyX = 400;
var bobbyY = 484;
var bobbyW = 150;
var bobbyH = 46;
var bobbyGoingRight = false;
var bobbyAlive = true; // for now
var bobbyTime = 0; // only for the bobbing up and down

// sounds
// click, switch and thunk are all me hitting my couch with a bottle
// heater and wind are both my fan
var soundButton = document.getElementById("soundButton");
var soundOn = true;
var crackSound = new Audio("sounds/crack.wav");
var thunkSound = new Audio("sounds/thunk.wav");
var checkmateSound = new Audio("sounds/checkmate.wav");
var clickSound = new Audio("sounds/click.wav");
var switchSound = new Audio("sounds/switch.wav");
var splashSound = new Audio("sounds/splash.wav");
var winSound = new Audio("sounds/win.wav");
clickSound.volume = 0.6;
switchSound.volume = 0.6;
splashSound.volume = 0.6;
winSound.volume = 0.9;
var spaceSound = new Audio("sounds/button.wav"); // me pressing my actual space bar
spaceSound.volume = 0.8;
// these two keep going round and round until i stop them
var windSound = new Audio("sounds/wind.wav");
var heaterSound = new Audio("sounds/heater.wav");
windSound.loop = true;
heaterSound.loop = true;
heaterSound.volume = 0.6;
crackSound.volume = 0.5;
thunkSound.volume = 0.5;
checkmateSound.volume = 0.9;
var nextCrack = 0; // how much ice there has to be for the next crack

// the lake at the start
var lakePic = new Image();
lakePic.src = "art/lake.png";
var finPic = new Image();
finPic.src = "art/fin.png";
var finX = 480;
var finY = 270;
var finGoingRight = false;

// loose bits of ice
var icePic = new Image();
icePic.src = "art/ice.png";

// real water ones, they just float so they always stay in the same place
var floatingChunks = [
  { x: 85, w: 95, mirror: false },
  { x: 230, w: 70, mirror: true },
  { x: 355, w: 120, mirror: false },
  { x: 540, w: 65, mirror: true },
  { x: 665, w: 110, mirror: true }
];

// boring liquid ones, these get added and deleted while its freezing
var sinkingChunks = [];
var chunkTimer = 0;
var chunkTime = 0; // for the bobbing. bobby has his own one

// where the mouse is on the canvas
var mouseX = -100;
var mouseY = -100;

// the switch under the pond
var switchX = 270;
var switchY = 551;
var switchW = 360;
var switchH = 41;

// where the player is
var chapter = 0;
var part = 0; // every chapter is cut into parts. part 0 is always the first one
var partTime = 0; // seconds since this part started
var guess = 0; // which answer they clicked, 1 2 or 3
var sliderLocked = true;

// chapter 5 stuff
var maxFuel = 20;
var fuel = 20;
var winterLeft = 60;
var losses = 0;
var heaterHeld = false; // are they holding it
var heaterOn = false; // is it actually on. not the same thing if theres no fuel

// all the buttons on the screen right now. gets emptied and filled every frame
var buttons = [];

// the last line of the game
var endLine = "Ice floats, so Bobby lives. He is still angry.";

// how bumpy the edge of the ice is, i just typed random numbers
var bumps = [0, 5, -3, 6, 2, -5, 4, -2, 7, 1, -4, 3, 0];

var lastTime = 0;

slider.value = 15; // firefox remembers where the slider was when you refresh

slider.addEventListener("input", function () {
  air = Number(slider.value); // its a string if you dont do this
});


function playSound(sound) {
  if (soundOn == false) {
    return;
  }
  // back to the start or it wont play again while its still playing
  sound.currentTime = 0;
  sound.play().catch(function () {
    // browser said no. its only a sound its fine
  });
}

// for the looping ones. you can call it every frame and it wont start twice
function loopSound(sound, shouldPlay) {
  if (shouldPlay == true && soundOn == true) {
    if (sound.paused == true) {
      sound.play().catch(function () {
        // same as before
      });
    }
  } else if (sound.paused == false) {
    sound.pause();
  }
}

function updateLoopSounds() {
  // wind when its below 0, louder when its colder
  if (air < 0 && pondIsRunning()) {
    windSound.volume = 0.08 + 0.3 * (-air / 20);
    loopSound(windSound, true);
  } else {
    loopSound(windSound, false);
  }

  loopSound(heaterSound, heaterOn);
}

// or it keeps blowing wind at you from another tab
document.addEventListener("visibilitychange", function () {
  if (document.hidden) {
    windSound.pause();
    heaterSound.pause();
  }
});

soundButton.addEventListener("click", function () {
  if (soundOn == true) {
    soundOn = false;
    soundButton.textContent = "Sound: off";
  } else {
    soundOn = true;
    soundButton.textContent = "Sound: on";
  }
  // if you dont do this the space bar presses it again when you use the heater
  soundButton.blur();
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

  // crack every time it grows a bit more
  if (ice == 0) {
    nextCrack = 0;
  } else if (ice > nextCrack) {
    playSound(crackSound);
    nextCrack = ice + 0.1;
  }
}


function resetPond(startTemp) {
  topT = startTemp;
  bottomT = startTemp;
  ice = 0;
  nextCrack = 0;
  bobbyAlive = true; // welcome back
  sinkingChunks = [];
  chunkTimer = 0;
}


function addSinkingChunk() {
  var w = 60 + Math.random() * 90; // 60 to 150
  var h = w * 0.45;
  var chunk = {
    x: pondLeft + 10 + Math.random() * (760 - w),
    y: pondTop - 10,
    w: w,
    h: h,
    speed: 40,
    landed: false,
    mirror: Math.random() < 0.5
  };
  sinkingChunks.push(chunk);
}

function updateChunks(dt) {
  chunkTime = chunkTime + dt;

  if (isWeird == true) {
    return; // floating ones dont need anything
  }

  // make new ones while its freezing. not at the end, theres no space
  if (air < 0 && ice > 0 && ice < 0.8) {
    chunkTimer = chunkTimer - dt;
    if (chunkTimer <= 0 && sinkingChunks.length < 5) {
      addSinkingChunk();
      chunkTimer = 0.5;
    }
  }

  var pileTop = pondBottom - 420 * ice;

  // backwards because deleting stuff while going forwards skips some
  for (var i = sinkingChunks.length - 1; i >= 0; i--) {
    var c = sinkingChunks[i];

    if (c.landed == false) {
      c.speed = c.speed + 200 * dt;
      if (c.speed > 260) {
        c.speed = 260;
      }
      c.y = c.y + c.speed * dt;

      if (c.y + c.h > pileTop + 8) {
        c.y = pileTop + 8 - c.h;
        c.landed = true;
        // not when he just died, that bit is meant to be silent
        if (bobbyAlive == true) {
          playSound(thunkSound);
        }
      }
    } else {
      // if the pile melts go down with it
      if (c.y + c.h < pileTop + 8) {
        c.y = pileTop + 8 - c.h;
      }
      // the pile grew over it so nobody can see it anymore, or it all melted
      if (c.y > pileTop + 8 || ice <= 0) {
        sinkingChunks.splice(i, 1);
      }
    }
  }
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
      // chapter 4 waits 2 seconds first
      if (chapter != 4) {
        playSound(checkmateSound);
      }
    }
  } else {
    // float up to the top and stay there
    var floatY = pondTop - 9; // any higher and the text box chops his head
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

  // click anywhere to go in
  if (chapter == 0) {
    goInTheLake();
    return;
  }

  // did they click a button
  for (var i = 0; i < buttons.length; i++) {
    var b = buttons[i];
    if (mouseIsIn(b.x, b.y, b.w, b.h)) {
      buttonClicked(b.name);
      return;
    }
  }

  // the heater goes in the same place as the switch, theyre never there together
  if (chapter == 5 && part == 1 && mouseIsIn(switchX, switchY, switchW, switchH)) {
    pressHeater();
  }

  if (switchWorks() && mouseIsIn(switchX, switchY, switchW, switchH)) {
    playSound(switchSound);
    if (isWeird == true) {
      isWeird = false;
    } else {
      isWeird = true;
    }

    // start again or you get ice from the wrong liquid
    if (chapter == 4) {
      resetPond(10);
      goToPart(1);
    } else {
      resetPond(15);
    }
  }
});

function pressHeater() {
  // holding space sends this loads of times, only the first one makes a noise
  if (heaterHeld == false) {
    playSound(spaceSound);
  }
  heaterHeld = true;
}

// letting go of the heater. its on window so it still works if the mouse moved off it
window.addEventListener("pointerup", function () {
  heaterHeld = false;
});
window.addEventListener("pointercancel", function () {
  heaterHeld = false;
});
// holding your finger down on a phone opens a menu, no thanks
canvas.addEventListener("contextmenu", function (event) {
  event.preventDefault();
});
window.addEventListener("blur", function () {
  heaterHeld = false;
});
document.addEventListener("keyup", function (event) {
  if (event.key == " ") {
    heaterHeld = false;
  }
});

// space for the heater, enter for next and 1 2 3 for the questions
document.addEventListener("keydown", function (event) {
  if (event.key == " " && chapter == 5) {
    event.preventDefault(); // space scrolls the page if you dont do this
    if (part == 1) {
      pressHeater();
    }
  }
  if (event.repeat) {
    return;
  }
  if (event.key == "Enter" && chapter == 0) {
    goInTheLake();
  } else if (event.key == "Enter" && buttons.length == 1) {
    buttonClicked(buttons[0].name);
  } else if (event.key == "1") {
    pressAnswer("answer1");
  } else if (event.key == "2") {
    pressAnswer("answer2");
  } else if (event.key == "3") {
    pressAnswer("answer3");
  }
});

function pressAnswer(name) {
  for (var i = 0; i < buttons.length; i++) {
    if (buttons[i].name == name) {
      buttonClicked(name);
      return;
    }
  }
}


// ---------- CHAPTERS ----------

function goToPart(number) {
  part = number;
  partTime = 0;
}

function goInTheLake() {
  // part 1 is zooming in, dont start it twice
  if (part == 0) {
    goToPart(1);
    playSound(splashSound);
  }
}

function goToChapter(number) {
  chapter = number;
  goToPart(0);
  guess = 0;
  isWeird = true;
  slider.min = -20;

  // no slider on the lake, it gives it away
  if (chapter == 0) {
    controls.style.visibility = "hidden";
  } else {
    controls.style.visibility = "visible";
  }

  if (chapter == 0 || chapter == 1) {
    air = 15;
    resetPond(15);
    sliderLocked = true;
  } else if (chapter == 2) {
    air = 15;
    resetPond(15);
    slider.min = 0; // no ice yet, thats chapter 3
    sliderLocked = false;
  } else if (chapter == 3) {
    air = 10;
    resetPond(10);
    sliderLocked = true;
  } else if (chapter == 4) {
    air = 10;
    resetPond(10);
    sliderLocked = true;
  } else if (chapter == 5) {
    air = 10;
    resetPond(10);
    isWeird = false;
    sliderLocked = true;
    losses = 0;
  } else if (chapter == 6) {
    air = 10;
    resetPond(10);
    sliderLocked = true;
  } else if (chapter == 7) {
    air = 15;
    resetPond(15);
    sliderLocked = false;
  }

  slider.value = air;
}

function startRematch() {
  resetPond(10);
  isWeird = false;
  if (losses >= 2) {
    maxFuel = 25; // ok fine have some more
  } else {
    maxFuel = 20;
  }
  fuel = maxFuel;
  winterLeft = 60;
  heaterHeld = false;
  heaterOn = false;
  air = -15;
  goToPart(1);
}

function buttonClicked(name) {
  buttons = []; // so you cant click it twice
  playSound(clickSound);

  if (name == "answer1" || name == "answer2" || name == "answer3") {
    if (name == "answer1") {
      guess = 1;
    } else if (name == "answer2") {
      guess = 2;
    } else {
      guess = 3;
    }
    // all the questions go to the part after them
    goToPart(part + 1);
  } else if (name == "reset") {
    air = 15;
    slider.value = 15;
    resetPond(15);
  } else if (name == "rematch") {
    startRematch();
  } else if (name == "again") {
    goToChapter(0);
  } else if (name == "next") {
    if (chapter == 1) {
      if (part == 0) {
        goToPart(1);
      } else {
        goToChapter(2);
      }
    } else if (chapter == 2) {
      goToChapter(3);
    } else if (chapter == 3) {
      goToChapter(4);
    } else if (chapter == 4) {
      goToChapter(5);
    } else if (chapter == 5) {
      if (part == 3) {
        // same winter again but with real water
        isWeird = true;
        resetPond(10);
        air = -15;
        goToPart(4);
      } else {
        goToChapter(6);
      }
    } else if (chapter == 6) {
      if (part == 0) {
        goToPart(1);
      } else if (part == 1) {
        goToPart(2);
      } else {
        goToChapter(7);
      }
    }
  }
}

// is the switch on the screen
function switchShows() {
  if (chapter == 4 || chapter == 7) {
    return true;
  }
  return false;
}

// can you actually click it
function switchWorks() {
  if (chapter == 7) {
    return true;
  } else if (chapter == 4 && part == 0) {
    return true;
  }
  return false;
}

// the pond stops while there are questions
function pondIsRunning() {
  if (chapter == 1) {
    return true;
  } else if (chapter == 2 && part == 0) {
    return true;
  } else if (chapter == 3 && part > 0) {
    return true;
  } else if (chapter == 4 && part == 2) {
    return true;
  } else if (chapter == 5 && (part == 1 || part == 4)) {
    return true;
  } else if (chapter == 7) {
    return true;
  } else {
    return false;
  }
}

// slides the air down to -15 by itself
function makeItWinter(dt) {
  air = air - 12.5 * dt;
  if (air < -15) {
    air = -15;
  }
}

function updateChapter(dt) {
  partTime = partTime + dt;

  if (chapter == 0) {
    if (part == 0) {
      // the fin swims side to side
      if (finGoingRight == true) {
        finX = finX + 50 * dt;
      } else {
        finX = finX - 50 * dt;
      }
      if (finX < 230) {
        finGoingRight = true;
      } else if (finX > 660) {
        finGoingRight = false;
      }
    } else if (partTime > 0.9) {
      goToChapter(1);
    }
  } else if (chapter == 2) {
    if (part == 0 && topT < 3) {
      goToPart(1);
      sliderLocked = true;
    }
  } else if (chapter == 3) {
    if (part == 1) {
      makeItWinter(dt);
      if (partTime > 30) {
        goToPart(2);
      }
    }
  } else if (chapter == 4) {
    if (part == 2) {
      makeItWinter(dt);
      if (bobbyAlive == false) {
        goToPart(3);
      }
    } else if (part == 3) {
      // 2 seconds of nothing. let them think about what they did
      if (partTime > 2) {
        goToPart(4);
        playSound(checkmateSound);
      }
    }
  } else if (chapter == 5) {
    if (part == 1) {
      // the heater
      if (heaterHeld == true && fuel > 0) {
        heaterOn = true;
        air = 15;
        fuel = fuel - dt;
        if (fuel < 0) {
          fuel = 0;
        }
      } else {
        heaterOn = false;
        air = -15;
      }

      winterLeft = winterLeft - dt;

      if (bobbyAlive == false) {
        losses = losses + 1;
        heaterOn = false;
        goToPart(2);
      } else if (winterLeft <= 0) {
        winterLeft = 0;
        heaterOn = false;
        playSound(winSound);
        goToPart(3);
      }
    } else if (part == 4) {
      // the whole 60 second winter in 10 seconds, so the pond has to go 6 times
      // it already goes once in gameLoop so this is the other 5
      for (var i = 0; i < 5; i++) {
        updatePond(dt);
      }
      if (partTime > 10) {
        goToPart(5);
      }
    }
  }
}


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

function drawOneChunk(x, y, w, h, mirror) {
  if (mirror == true) {
    ctx.save();
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    ctx.drawImage(icePic, 0, 0, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(icePic, x, y, w, h);
  }
}

function drawChunks() {
  if (ice <= 0) {
    return;
  }

  var i;
  if (isWeird == true) {
    // they start tiny and get to full size
    var size = ice / 0.03;
    if (size > 1) {
      size = 1;
    }
    // they go down a bit as the sheet gets thicker so it covers them
    var down = 420 * ice * 0.4;
    if (down > 14) {
      down = 14;
    }

    for (i = 0; i < floatingChunks.length; i++) {
      var f = floatingChunks[i];
      var w = f.w * size;
      var h = w * 0.45;
      var bob = Math.sin(chunkTime * 2 + i * 2) * 2;
      drawOneChunk(f.x + (f.w - w) / 2, pondTop - 11 + down + bob, w, h, f.mirror);
    }
  } else {
    for (i = 0; i < sinkingChunks.length; i++) {
      var c = sinkingChunks[i];
      drawOneChunk(c.x, c.y, c.w, c.h, c.mirror);
    }
  }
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

// canvas cant do new lines by itself so this chops the text up
// set the font before you call it or it measures the wrong thing
function splitIntoLines(text, maxWidth) {
  var words = text.split(" ");
  var lines = [];
  var line = "";
  for (var i = 0; i < words.length; i++) {
    var test = "";
    if (line == "") {
      test = words[i];
    } else {
      test = line + " " + words[i];
    }

    if (ctx.measureText(test).width > maxWidth && line != "") {
      lines.push(line);
      line = words[i];
    } else {
      line = test;
    }
  }
  lines.push(line);
  return lines;
}

// shows his title when the mouse is on him. he has a lot of title
function drawBobbyTitle() {
  if (mouseIsIn(bobbyX, bobbyY, bobbyW, bobbyH) == false) {
    return;
  }

  ctx.font = "bold 20px 'Comic Sans MS', 'Comic Neue', cursive";
  var lines = splitIntoLines(bobbyTitle, 430);
  var w = 460;
  var h = lines.length * 27 + 22;
  var x = bobbyX + bobbyW / 2 - w / 2;
  var y = bobbyY - h - 14;

  // keep it on the screen
  if (x < 8) {
    x = 8;
  } else if (x + w > 892) {
    x = 892 - w;
  }
  // no space above him, put it under him
  if (y < 8) {
    y = bobbyY + bobbyH + 14;
  }

  ctx.fillStyle = "white";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "black";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "black";
  ctx.textAlign = "center";
  for (var i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x + w / 2, y + 31 + i * 27);
  }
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


// ---------- TEXT AND BUTTONS ----------

function drawBox(x, y, w, h) {
  ctx.fillStyle = "white";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "black";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeRect(x, y, w, h);
}

// draws a button AND adds it to the list so it can be clicked
function drawButton(name, text, x, y, w, h) {
  buttons.push({ name: name, x: x, y: y, w: w, h: h });

  if (mouseIsIn(x, y, w, h)) {
    ctx.fillStyle = "#ffb27a";
  } else {
    ctx.fillStyle = "#ff7f27";
  }
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "black";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = "black";
  ctx.font = "bold 20px 'Comic Sans MS', 'Comic Neue', cursive";
  ctx.textAlign = "center";
  ctx.fillText(text, x + w / 2, y + h / 2 + 7);
}

// the box in the sky. hasNext is if it gets a next button
function drawStory(text, hasNext) {
  drawBox(60, 9, 780, 96);

  var textWidth = 745;
  if (hasNext == true) {
    textWidth = 615;
  }

  ctx.font = "20px 'Comic Sans MS', 'Comic Neue', cursive";
  var lines = splitIntoLines(text, textWidth);
  ctx.fillStyle = "black";
  ctx.textAlign = "left";
  // so its in the middle if theres only 1 or 2 lines
  var startY = 64 - (lines.length - 1) * 13;
  for (var i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], 78, startY + i * 26);
  }

  if (hasNext == true) {
    drawButton("next", "Next", 712, 34, 110, 46);
  }
}

// answer3 can be "" if there are only 2
function drawQuestion(question, answer1, answer2, answer3) {
  var h = 190;
  if (answer3 != "") {
    h = 248;
  }
  drawBox(345, 190, 475, h); // on the right or it covers the temperatures

  ctx.fillStyle = "black";
  ctx.font = "bold 24px 'Comic Sans MS', 'Comic Neue', cursive";
  ctx.textAlign = "center";
  ctx.fillText(question, 582, 234);

  drawButton("answer1", answer1, 370, 256, 425, 46);
  drawButton("answer2", answer2, 370, 314, 425, 46);
  if (answer3 != "") {
    drawButton("answer3", answer3, 370, 372, 425, 46);
  }
}

// points left. it wiggles so people look at it
function drawArrow(x, y) {
  x = x + Math.sin(bobbyTime * 5) * 6;
  ctx.strokeStyle = "black";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // black one then a smaller orange one on top
  for (var i = 0; i < 2; i++) {
    if (i == 0) {
      ctx.strokeStyle = "black";
      ctx.lineWidth = 15;
    } else {
      ctx.strokeStyle = "#ff7f27";
      ctx.lineWidth = 7;
    }
    ctx.beginPath();
    ctx.moveTo(x + 75, y);
    ctx.lineTo(x, y);
    ctx.moveTo(x + 22, y - 18);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 22, y + 18);
    ctx.stroke();
  }
}


// ---------- WHAT EACH CHAPTER SAYS ----------
// this is so long. im sorry

function drawLake() {
  ctx.fillStyle = "#22b14c";
  ctx.fillRect(0, 0, 900, 600);

  ctx.save();

  // zoom into the fin after they click
  // move to the fin, make it bigger, move back. dont ask
  if (part == 1) {
    var zoom = 1 + partTime * partTime * 6;
    ctx.translate(finX + 21, finY + 40);
    ctx.scale(zoom, zoom);
    ctx.translate(-(finX + 21), -(finY + 40));
  }

  // the picture is a different shape to the screen so a bit gets cut off the top and bottom
  ctx.drawImage(lakePic, 0, -62, 900, 724);

  var y = finY + Math.sin(bobbyTime * 2) * 3;

  // fin is the size i drew it, 43 x 55. it goes blurry if you stretch it
  if (finGoingRight == true) {
    ctx.save();
    ctx.translate(finX + 43, y);
    ctx.scale(-1, 1);
    ctx.drawImage(finPic, 0, 0, 43, 55);
    ctx.restore();
  } else {
    ctx.drawImage(finPic, finX, y, 43, 55);
  }

  // little waves next to it
  var wave = Math.sin(bobbyTime * 3) * 4;
  ctx.strokeStyle = "#8f97ee";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(finX - 20 - wave, finY + 54);
  ctx.lineTo(finX + 4, finY + 58);
  ctx.lineTo(finX + 38, finY + 58);
  ctx.lineTo(finX + 63 + wave, finY + 54);
  ctx.moveTo(finX - 6 - wave, finY + 69);
  ctx.lineTo(finX + 48 + wave, finY + 69);
  ctx.stroke();

  ctx.restore();

  if (part == 0) {
    drawBox(285, 535, 330, 46);
    ctx.fillStyle = "black";
    ctx.font = "bold 20px 'Comic Sans MS', 'Comic Neue', cursive";
    ctx.textAlign = "center";
    ctx.fillText("Is that a shark? Click it", 450, 565);
  }
}

function drawChapter1() {
  if (part == 0) {
    drawStory("Not a shark. This is Bobby. He lives at the bottom of this pond and he is furious about it.", true);
  } else {
    drawStory("The pond has two temperatures, one for the top half and one for the bottom half. Watch them both. Bobby only cares about the bottom one.", true);
    drawArrow(345, 160);
    drawArrow(395, 428);
  }
}

function drawChapter2() {
  if (part == 0) {
    if (topT < 3.9) {
      drawStory("Hang on. The bottom stopped and the top is still going.", false);
    } else if (air >= 3 && topT - air < 1) {
      drawStory("That's as cold as it gets with the air like this. Drag it lower. The top has to get under 3°C.", false);
    } else if (topT < 14) {
      drawStory("Both numbers go down together. The cold water at the top is heavier, so it sinks and mixes everything up.", false);
    } else {
      drawStory("Your turn. Drag the slider under the pond to make the air colder. Get the TOP under 3°C.", false);
    }
  } else if (part == 1) {
    drawStory("The bottom is stuck at 4°C but the top kept going.", false);
    drawQuestion("Why did the bottom stop?", "Bobby is keeping it warm", "Water is heaviest at 4°C", "The bottom half gave up");
  } else {
    if (guess == 1) {
      drawStory("He wishes. Water is heaviest at 4°C, so anything colder than that floats. The cold stays at the top and can't get to him.", true);
    } else if (guess == 2) {
      drawStory("Yes. Water is heaviest at 4°C, so anything colder than that floats. The cold stays at the top and can't get to Bobby.", true);
    } else {
      drawStory("It didn't give up. Water is heaviest at 4°C, so anything colder than that floats. The cold stays at the top.", true);
    }
  }
}

function drawChapter3() {
  if (part == 0) {
    drawStory("Winter is coming. The air is about to go down to -15°C and you can't stop it.", false);
    drawQuestion("Where does the ice start?", "Top", "Bottom", "");
  } else if (part == 1) {
    if (ice == 0) {
      if (topT < 3.9) {
        drawStory("There it is again. The bottom stopped at 4°C and the top is on its own now.", false);
      } else {
        drawStory("Winter. The slider is locked for 30 seconds. Nothing you can do, just watch.", false);
      }
    } else if (ice < 0.12) {
      drawStory("Ice. At the top, because that's where the coldest water is.", false);
    } else if (ice < 0.33) {
      drawStory("It's growing slower now. The ice is a blanket. The thicker it gets, the harder it is for the cold to get through.", false);
    } else {
      drawStory("Down at the bottom it's still 4°C. Bobby is fine. He has not said thank you.", false);
    }
  } else {
    if (guess == 1) {
      drawStory("You said top and it was the top. The coldest water floats, so it freezes first, and then the ice floats too. Bobby is alive and not grateful.", true);
    } else {
      drawStory("You said bottom. It was the top. The coldest water floats, so that's where it freezes, and the ice stays up there. Bobby expected better from you.", true);
    }
  }
}

function drawChapter4() {
  if (part == 0) {
    drawStory("Water is weird. Most liquids just get heavier and heavier as they get colder, and then they freeze and sink. Flip the switch to get one of those.", false);
    drawArrow(650, 571);
  } else if (part == 1) {
    drawStory("This is the boring liquid. It's about to get the exact same winter as before.", false);
    drawQuestion("Will Bobby be fine?", "Yes", "No", "");
  } else if (part == 2) {
    // chess board is 8 squares so he gets 8
    var squares = Math.ceil((0.85 - ice) / 0.85 * 8);

    if (ice == 0) {
      if (topT < 3.9) {
        drawStory("It went straight past 4. The bottom is getting just as cold as the top.", false);
      } else {
        drawStory("Same winter. Both halves are going down together again.", false);
      }
    } else if (ice < 0.25) {
      drawStory("The ice is sinking. It's heavier than the liquid, so it goes to the bottom, where Bobby lives. Squares left: " + squares, false);
    } else if (ice < 0.6) {
      drawStory("No blanket at the top this time, so it doesn't slow down. Squares left: " + squares, false);
    } else {
      drawStory("He's running out of pond. Squares left: " + squares, false);
    }
  } else if (part == 3) {
    // nothing. on purpose
  } else {
    if (guess == 1) {
      drawStory("Checkmate. You said he'd be fine. The ice sank, piled up and left him nowhere to go. That's what happens in a boring liquid.", true);
    } else {
      drawStory("Checkmate. You said he wouldn't be fine and you let it happen anyway. The ice sank, piled up and left him nowhere to go.", true);
    }
  }
}

// one bar. full is how much it can have
function drawBar(name, amount, full, colour, y) {
  ctx.fillStyle = "black";
  ctx.font = "bold 20px 'Comic Sans MS', 'Comic Neue', cursive";
  ctx.textAlign = "left";
  ctx.fillText(name, 80, y + 19);

  ctx.fillStyle = "#dddddd";
  ctx.fillRect(170, y, 580, 25);
  ctx.fillStyle = colour;
  ctx.fillRect(170, y, 580 * amount / full, 25);
  ctx.strokeStyle = "black";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeRect(170, y, 580, 25);

  ctx.fillStyle = "black";
  ctx.fillText(Math.ceil(amount) + "s", 768, y + 19);
}

function drawHeaterButton() {
  var text = "";
  if (part != 1) {
    ctx.fillStyle = "#a9a9a9";
    text = "Heater (not needed)";
  } else if (fuel <= 0) {
    ctx.fillStyle = "#a9a9a9";
    text = "Out of fuel";
  } else if (heaterOn == true) {
    ctx.fillStyle = "#ffd23f";
    text = "HEATING";
  } else {
    ctx.fillStyle = "#ff7f27";
    text = "Hold to heat (or space)";
  }
  ctx.fillRect(switchX, switchY, switchW, switchH);
  ctx.strokeStyle = "black";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeRect(switchX, switchY, switchW, switchH);

  ctx.fillStyle = "black";
  ctx.font = "bold 20px 'Comic Sans MS', 'Comic Neue', cursive";
  ctx.textAlign = "center";
  ctx.fillText(text, switchX + switchW / 2, switchY + 27);
}

// wiggly lines going down into the water when the heater is on
function drawHeat() {
  ctx.strokeStyle = "#ff7f27";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  // starts at 3 because the first ones go through the temperature
  for (var i = 3; i < 9; i++) {
    var x = 100 + i * 87;
    ctx.beginPath();
    for (var j = 0; j < 9; j++) {
      ctx.lineTo(x + Math.sin(j * 1.3 - bobbyTime * 9) * 6, 129 + j * 6);
    }
    ctx.stroke();
  }
}

function drawChapter5() {
  if (part == 0) {
    drawStory("Rematch. Still the boring liquid, but you get a heater. 20 seconds of fuel for 60 seconds of winter. Hold the button or the space bar.", false);
    drawBox(345, 190, 475, 170);
    ctx.fillStyle = "black";
    ctx.font = "bold 24px 'Comic Sans MS', 'Comic Neue', cursive";
    ctx.textAlign = "center";
    ctx.fillText("Keep Bobby alive for 60 seconds", 582, 240);
    drawButton("rematch", "Start", 482, 276, 200, 50);
  } else if (part == 1) {
    drawBox(60, 9, 780, 96);
    drawBar("Fuel", fuel, maxFuel, "#ff7f27", 22);
    drawBar("Winter", winterLeft, 60, "#7fb8e6", 62);
    if (heaterOn == true) {
      drawHeat();
    }
    drawHeaterButton();
  } else if (part == 2) {
    // wait a second first or they click rematch by accident
    if (partTime > 1) {
      if (losses == 2) {
        drawStory("Checkmate again. Fine, have 25 seconds of fuel this time. Wait for the ice, then heat in short bursts.", false);
      } else if (fuel > 3) {
        drawStory("Checkmate. You still had " + Math.floor(fuel) + " seconds of fuel. It doesn't help him if you don't use it.", false);
      } else {
        drawStory("Checkmate. You ran out of fuel. Don't hold it down the whole time. Wait for the ice, then heat in short bursts.", false);
      }
      drawButton("rematch", "Rematch", 482, 276, 200, 50);
    }
  } else if (part == 3) {
    drawStory("He lived. You had to babysit a heater for a whole minute though. Now watch the same winter with real water. You don't get to touch the heater.", true);
    drawHeaterButton();
  } else if (part == 4) {
    drawStory("Real water. The same 60 second winter, but 6 times faster so you don't have to sit through it.", false);
    drawHeaterButton();
  } else {
    drawStory("He's fine without you. Real water does that job all winter, for free.", true);
    drawHeaterButton();
  }
}

function drawChapter7() {
  drawStory(endLine + " It's your pond now. Real life isn't this simple: this has two layers of water and a 30 second winter, and real shallow ponds can freeze solid.", false);
  drawButton("again", "Start again", 95, 551, 150, 41);
  drawButton("reset", "Reset", 655, 551, 110, 41);
}


// ---------- CHAPTER 6, THE DOTS ----------

var waterDots = []; // normal water
var coldDots = []; // water under 4 degrees, has 1 hexagon in it
var iceDots = [];

// i might not be able to explain some of this i am so sorry
// all three of them have 32 dots, i counted
function makeDots() {
  var i;
  var row;
  var col;

  // water, just rows but every dot is pushed a random bit
  for (i = 0; i < 32; i++) {
    row = Math.floor(i / 8);
    col = i % 8;
    waterDots.push({
      x: 26 + col * 45 + Math.random() * 10 - 5,
      y: 314 - row * 41 + Math.random() * 10 - 5
    });
  }

  // cold water. the hexagon goes first and then the rest goes around it
  for (i = 0; i < 6; i++) {
    var angle = i * Math.PI / 3 + Math.PI / 6;
    coldDots.push({ x: 185 + Math.cos(angle) * 48, y: 215 + Math.sin(angle) * 48 });
  }
  row = 0;
  while (coldDots.length < 32) {
    for (col = 0; col < 8; col++) {
      var x = 26 + col * 45;
      var y = 314 - row * 41;
      var far = Math.sqrt((x - 185) * (x - 185) + (y - 215) * (y - 215));
      // leave a hole for the hexagon
      if (far > 76 && coldDots.length < 32) {
        coldDots.push({ x: x + Math.random() * 8 - 4, y: y + Math.random() * 8 - 4 });
      }
    }
    row = row + 1;
  }

  // ice, this makes the hexagons. 48 is how far apart they are
  // every other row is moved sideways. drew this on paper like 5 times
  for (row = 0; row < 4; row++) {
    for (col = 0; col < 4; col++) {
      var iceX = 40 + col * 83;
      if (row % 2 == 1) {
        iceX = iceX + 41.5;
      }
      var iceY = 38 + row * 72;
      iceDots.push({ x: iceX, y: iceY });
      iceDots.push({ x: iceX, y: iceY + 48 });
    }
  }
}
makeDots();

// howMuch is how much they shake
// firstLines is how many dots get lines between them
function drawDots(dots, boxX, boxY, howMuch, firstLines) {
  var i;
  var j;

  // lines between dots that are next to each other
  ctx.strokeStyle = "black";
  ctx.lineWidth = 4;
  for (i = 0; i < firstLines; i++) {
    for (j = i + 1; j < firstLines; j++) {
      var dx = dots[i].x - dots[j].x;
      var dy = dots[i].y - dots[j].y;
      var far = Math.sqrt(dx * dx + dy * dy);
      if (far < 52) {
        ctx.beginPath();
        ctx.moveTo(boxX + dots[i].x, boxY + dots[i].y);
        ctx.lineTo(boxX + dots[j].x, boxY + dots[j].y);
        ctx.stroke();
      }
    }
  }

  for (i = 0; i < dots.length; i++) {
    var shake = howMuch;
    if (i < firstLines) {
      shake = 0; // locked in
    }
    var x = boxX + dots[i].x + Math.sin(bobbyTime * 4 + i * 5) * shake;
    var y = boxY + dots[i].y + Math.cos(bobbyTime * 5 + i * 3) * shake;
    ctx.fillStyle = "#3f48cc";
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "black";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
}

function drawChapter6() {
  ctx.fillStyle = "#97d9f5";
  ctx.fillRect(0, 0, 900, 600);

  drawBox(60, 135, 370, 345);
  drawBox(470, 135, 370, 345);

  if (part == 0) {
    drawStory("Water molecules hold on to each other. In normal water it's a mess. They're packed close and they never stop moving.", true);
  } else if (part == 1) {
    drawStory("In ice they lock into a pattern, and the pattern has gaps. It's the same number of dots, but ice takes up about 9% more room.", true);
  } else {
    drawStory("Below 4°C water already starts building the pattern, so it gets bigger before it even freezes. Bigger but not heavier, so it floats.", true);
  }

  var leftName = "Water";
  if (part == 2) {
    leftName = "Water below 4°C";
    drawDots(coldDots, 60, 135, 2, 6);
  } else {
    drawDots(waterDots, 60, 135, 3, 0);
  }

  ctx.fillStyle = "black";
  ctx.textAlign = "center";
  if (part == 0) {
    ctx.font = "bold 90px 'Comic Sans MS', 'Comic Neue', cursive";
    ctx.fillText("?", 655, 340);
  } else {
    drawDots(iceDots, 470, 135, 0, 32);
  }

  ctx.fillStyle = "black";
  ctx.textAlign = "center";
  ctx.font = "bold 26px 'Comic Sans MS', 'Comic Neue', cursive";
  ctx.fillText(leftName, 245, 516);
  if (part > 0) {
    ctx.fillText("Ice", 655, 516);
    ctx.font = "18px 'Comic Sans MS', 'Comic Neue', cursive";
    ctx.fillText("The gaps are drawn way bigger than they really are, or you wouldn't see them.", 450, 566);
  }
}


// ---------- DRAW EVERYTHING ----------

function draw() {
  buttons = [];

  if (chapter == 0) {
    drawLake();
  } else if (chapter == 6) {
    drawChapter6();
  } else {
    // order matters, later things go on top
    drawSky();
    drawGround();
    drawWater();
    drawChunks(); // before the big ice so it can cover them
    if (isWeird == true) {
      drawIceSheet();
    } else {
      drawIcePile();
    }
    drawPondOutline();
    drawBobby();

    // no text at all when he just died
    if (chapter == 4 && part == 3) {
      // shhh
    } else {
      drawTemperatures();
    }

    if (switchShows()) {
      drawSwitch();
    }

    if (chapter == 1) {
      drawChapter1();
    } else if (chapter == 2) {
      drawChapter2();
    } else if (chapter == 3) {
      drawChapter3();
    } else if (chapter == 4) {
      drawChapter4();
    } else if (chapter == 5) {
      drawChapter5();
    } else if (chapter == 7) {
      drawChapter7();
    }

    if (chapter == 4 && part == 3) {
      // still shhh
    } else {
      drawBobbyTitle();
    }
  }

  // little hand when you can click something
  var hand = false;
  if (chapter == 0) {
    hand = true;
  }
  for (var i = 0; i < buttons.length; i++) {
    if (mouseIsIn(buttons[i].x, buttons[i].y, buttons[i].w, buttons[i].h)) {
      hand = true;
    }
  }
  if (switchWorks() && mouseIsIn(switchX, switchY, switchW, switchH)) {
    hand = true;
  }
  if (chapter == 5 && part == 1 && mouseIsIn(switchX, switchY, switchW, switchH)) {
    hand = true;
  }
  if (hand == true) {
    canvas.style.cursor = "pointer";
  } else {
    canvas.style.cursor = "default";
  }

  // the slider
  slider.disabled = sliderLocked;
  if (sliderLocked == true) {
    slider.value = air;
    airLabel.textContent = "Air: " + Math.round(air) + "°C";
  } else {
    airLabel.textContent = "Air: " + air + "°C";
  }
}

function gameLoop(now) {
  // now is in milliseconds
  var dt = (now - lastTime) / 1000;
  lastTime = now;

  // if you switch tabs dt gets huge and the pond goes insane
  if (dt > 0.05) {
    dt = 0.05;
  }

  updateChapter(dt);
  if (pondIsRunning()) {
    updatePond(dt);
  }
  updateChunks(dt);
  updateBobby(dt);
  updateLoopSounds();
  draw();
  requestAnimationFrame(gameLoop);
}

goToChapter(0);
requestAnimationFrame(gameLoop);
