const canvas=document.getElementById("gameCanvas");
const ctx=canvas.getContext("2d");
const menu=document.getElementById("menu"),gameOver=document.getElementById("gameOver"),paused=document.getElementById("paused"),pauseBtn=document.getElementById("pauseBtn");
let currentLevel="easy",running=false,isPaused=false,animationId;
let score=0,distance=0,speed=0,roadOffset=0,spawnTimer=0,enemies=[];
const levels={easy:{speed:4,maxSpeed:7,spawn:95},medium:{speed:6,maxSpeed:10,spawn:70},hard:{speed:8,maxSpeed:14,spawn:48}};
const player={x:250,y:570,width:38,height:75};
const keys={};
document.addEventListener("keydown",e=>{const key=e.key.toLowerCase();if(["arrowleft","arrowright","arrowup","arrowdown"," "].includes(key))e.preventDefault();keys[key]=true;if(key==="escape"&&running)togglePause()});
document.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
function mobileControl(id,key){const btn=document.getElementById(id);btn.addEventListener("pointerdown",e=>{e.preventDefault();keys[key]=true});["pointerup","pointerleave","pointercancel"].forEach(ev=>btn.addEventListener(ev,()=>keys[key]=false))}
mobileControl("leftBtn","arrowleft");mobileControl("rightBtn","arrowright");mobileControl("brakeBtn","arrowdown");
function drawRoad(){ctx.fillStyle="#286b36";ctx.fillRect(0,0,500,700);ctx.fillStyle="#292929";ctx.fillRect(75,0,350,700);ctx.fillStyle="#eee";ctx.fillRect(75,0,8,700);ctx.fillRect(417,0,8,700);ctx.strokeStyle="#fff";ctx.lineWidth=4;ctx.setLineDash([35,30]);ctx.lineDashOffset=-roadOffset;ctx.beginPath();ctx.moveTo(205,0);ctx.lineTo(205,700);ctx.moveTo(295,0);ctx.lineTo(295,700);ctx.stroke();ctx.setLineDash([])}
function drawBike(x,y,color){ctx.save();ctx.translate(x,y);ctx.fillStyle="#080808";ctx.fillRect(-14,-32,28,17);ctx.fillRect(-14,20,28,17);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,-38);ctx.lineTo(15,-12);ctx.lineTo(11,27);ctx.lineTo(0,38);ctx.lineTo(-11,27);ctx.lineTo(-15,-12);ctx.closePath();ctx.fill();ctx.fillStyle="#161616";ctx.fillRect(-9,-12,18,28);ctx.fillStyle="#fff7a0";ctx.fillRect(-6,-34,12,7);ctx.fillStyle="#f5f5f5";ctx.beginPath();ctx.arc(0,-4,8,0,Math.PI*2);ctx.fill();ctx.restore()}
function spawnEnemy(){const lane=[165,250,335][Math.floor(Math.random()*3)];enemies.push({x:lane,y:-90,color:["#e53935","#2196f3","#f5a623","#9c27b0"][Math.floor(Math.random()*4)]})}
function collision(a,b){return Math.abs(a.x-b.x)<29&&Math.abs(a.y-b.y)<55}
function update(){if(!running||isPaused)return;const config=levels[currentLevel];if(keys.arrowup||keys.w)speed=Math.min(speed+.12,config.maxSpeed);else if(keys.arrowdown||keys.s)speed=Math.max(speed-.18,2);else speed=Math.min(config.speed,speed+.04);if(keys.arrowleft||keys.a)player.x-=5;if(keys.arrowright||keys.d)player.x+=5;player.x=Math.max(105,Math.min(395,player.x));roadOffset=(roadOffset+speed)%65;distance+=speed*.05;score+=Math.floor(speed/4);spawnTimer++;if(spawnTimer>=config.spawn){spawnEnemy();spawnTimer=0}for(const enemy of enemies){enemy.y+=speed*1.15;if(collision(player,enemy))endGame()}enemies=enemies.filter(e=>e.y<780);document.getElementById("score").textContent=score;document.getElementById("distance").textContent=Math.floor(distance)+" m";document.getElementById("speed").textContent=Math.floor(speed*20)+" km/h"}
function draw(){ctx.clearRect(0,0,500,700);drawRoad();enemies.forEach(e=>drawBike(e.x,e.y,e.color));drawBike(player.x,player.y,"#00e676")}
function gameLoop(){if(!running||isPaused)return;update();draw();if(running&&!isPaused)animationId=requestAnimationFrame(gameLoop)}
function startGame(level){cancelAnimationFrame(animationId);currentLevel=level;score=0;distance=0;speed=levels[level].speed;roadOffset=0;spawnTimer=0;enemies=[];player.x=250;isPaused=false;running=true;menu.classList.add("hidden");gameOver.classList.add("hidden");paused.classList.add("hidden");pauseBtn.classList.remove("hidden");gameLoop()}
function endGame(){running=false;cancelAnimationFrame(animationId);document.getElementById("finalScore").textContent="Score: "+score+" | Distance: "+Math.floor(distance)+" m";gameOver.classList.remove("hidden");pauseBtn.classList.add("hidden")}
function togglePause(){if(!running)return;isPaused=!isPaused;if(isPaused){paused.classList.remove("hidden");cancelAnimationFrame(animationId)}else{paused.classList.add("hidden");gameLoop()}}
function showMenu(){running=false;isPaused=false;cancelAnimationFrame(animationId);menu.classList.remove("hidden");gameOver.classList.add("hidden");paused.classList.add("hidden");pauseBtn.classList.add("hidden");draw()}
drawRoad();drawBike(player.x,player.y,"#00e676");
